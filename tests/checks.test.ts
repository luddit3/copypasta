import { describe, expect, it } from 'vitest'
import { findSecret, runChecks, similarTitle, slugify, safeHttpsUrl, worstLevel } from '../lib/checks'
import { hotScore } from '../lib/format'

describe('findSecret', () => {
  it.each([
    ['OPENAI_API_KEY=sk-proj-abcdefghijklmnopqrstuvwx', 'sk-'],
    ['key: sk-ant-api03-abcdefghijklmnopqrstuvwxyz', 'Anthropic'],
    ['AKIAABCDEFGHIJKLMNOP', 'AWS'],
    ['ghp_abcdefghijklmnopqrstuvwxyz0123456789', 'GitHub'],
    ['postgres://admin:hunter2@db.internal:5432/prod', 'URL'],
    ['-----BEGIN OPENSSH PRIVATE KEY-----', 'private key'],
    ['"password": "Sup3rS3cretValue1234"', 'hard-coded'],
  ])('flags %s', (text, label) => {
    expect(findSecret(text)).toContain(label)
  })

  it.each([
    '"args": ["-y", "@modelcontextprotocol/server-postgres", "${DATABASE_URL}"]',
    'API_KEY=${API_KEY}',
    'password: <your password here>',
    'Run `git diff` then read the callers.',
    'https://api.githubcopilot.com/mcp/',
  ])('allows %s', (text) => {
    expect(findSecret(text)).toBeNull()
  })
})

describe('runChecks', () => {
  const agent = '---\nname: x\ndescription: y\n---\n\n1\n2\n3\n4\n5'
  it('passes a clean agent', () => {
    expect(worstLevel(runChecks({ category: 'agents', body: agent }))).toBe('ok')
  })
  it('warns on missing frontmatter fields', () => {
    const c = runChecks({ category: 'skills', body: '---\nname: x\n---\na\nb\nc\nd\ne' })
    expect(c.find((x) => x.message.includes('missing description'))?.level).toBe('warn')
  })
  it('blocks secrets', () => {
    expect(worstLevel(runChecks({ category: 'harness', body: 'token = ghp_abcdefghijklmnopqrstuvwxyz0123456789' }))).toBe('block')
  })
  it('warns on wide-open shell permissions', () => {
    const c = runChecks({ category: 'harness', body: '{"permissions":{"allow":["Bash(*)"]}}' })
    expect(c.some((x) => x.message.includes('every shell command'))).toBe(true)
  })
})

describe('helpers', () => {
  it('slugifies', () => expect(slugify('CLAUDE.md for a pnpm monorepo!')).toBe('claudemd-for-a-pnpm-monorepo'))
  it('finds similar titles', () => {
    expect(similarTitle('CLAUDE.md for pnpm monorepos (shorter)', [{ title: 'CLAUDE.md for a pnpm monorepo' }])).toBeNull()
    expect(similarTitle('Shorter CLAUDE.md for pnpm monorepo', [{ title: 'CLAUDE.md for a pnpm monorepo' }])).not.toBeNull()
  })
  it('only accepts https links', () => {
    expect(safeHttpsUrl('javascript:alert(1)')).toBeNull()
    expect(safeHttpsUrl('https://github.com/a/b')).toBe('https://github.com/a/b')
  })
  it('ranks newer entries above older ones with equal points', () => {
    expect(hotScore(50, 2)).toBeGreaterThan(hotScore(50, 30))
  })
})
