// Automatic checks run on every submission. "block" stops a submission from
// being saved at all, so secrets never reach the database.

export type CheckLevel = 'ok' | 'warn' | 'block'
export type Check = { level: CheckLevel; message: string }

const SECRET_PATTERNS: [RegExp, string][] = [
  [/\bsk-ant-[A-Za-z0-9_-]{20,}/, 'an Anthropic API key'],
  [/\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}/, 'an API key starting with sk-'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS access key'],
  [/\b(?:ghp|gho|ghs|ghu|ghr)_[A-Za-z0-9]{30,}/, 'a GitHub token'],
  [/\bgithub_pat_[A-Za-z0-9_]{30,}/, 'a GitHub token'],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/, 'a Slack token'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, 'a Google API key'],
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/, 'a private key'],
  [/\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@${}]+:[^\s@/${}]+@/i, 'a password inside a URL'],
  [
    /\b(?:api[_-]?key|secret|token|password|passwd)["']?\s*[:=]\s*["']?(?!\$\{|<|your|xxx|example|changeme)[A-Za-z0-9_\-/+=]{16,}/i,
    'a hard-coded secret',
  ],
]

export function findSecret(text: string): string | null {
  for (const [re, label] of SECRET_PATTERNS) if (re.test(text)) return label
  return null
}

export function frontmatter(text: string): string | null {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  return m ? m[1] : null
}

export function runChecks(input: { category: string; body: string }): Check[] {
  const out: Check[] = []
  const { category, body } = input

  const secret = findSecret(body)
  out.push(
    secret
      ? { level: 'block', message: `This looks like it contains ${secret}. Remove it (use an environment variable like \${API_KEY}) and submit again.` }
      : { level: 'ok', message: 'No API keys, tokens or passwords found.' },
  )

  if (category === 'agents' || category === 'skills') {
    const fm = frontmatter(body)
    const missing = ['name', 'description'].filter((k) => !fm || !new RegExp(`^${k}\\s*:`, 'm').test(fm))
    out.push(
      missing.length
        ? { level: 'warn', message: `Frontmatter is missing ${missing.join(' and ')}. The agent may never load it.` }
        : { level: 'ok', message: 'Frontmatter has a name and a description.' },
    )
  }

  if (/Bash\(\*\)|"Bash"\s*[\],]|--dangerously-skip-permissions/.test(body)) {
    out.push({ level: 'warn', message: 'Allows every shell command without asking. Readers may copy that blindly.' })
  }

  const lines = body.trim().split('\n').length
  out.push(
    lines < 6
      ? { level: 'warn', message: `Only ${lines} lines. Check it does something useful.` }
      : { level: 'ok', message: `${lines} lines, ${body.length.toLocaleString('en-US')} characters.` },
  )
  return out
}

export const worstLevel = (checks: Check[]): CheckLevel =>
  checks.some((c) => c.level === 'block') ? 'block' : checks.some((c) => c.level === 'warn') ? 'warn' : 'ok'

/** Titles sharing two or more longer words with an existing one. */
export function similarTitle(title: string, others: { title: string }[]) {
  const words = (s: string) => new Set(s.toLowerCase().split(/[^a-z0-9.]+/).filter((w) => w.length > 4))
  const mine = words(title)
  return others.find((o) => [...words(o.title)].filter((w) => mine.has(w)).length >= 2) ?? null
}

export function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, '-')
      .slice(0, 60)
      .replace(/-+$/, '') || 'entry'
  )
}

export function safeHttpsUrl(s: string): string | null {
  try {
    const u = new URL(s)
    return u.protocol === 'https:' ? u.toString() : null
  } catch {
    return null
  }
}
