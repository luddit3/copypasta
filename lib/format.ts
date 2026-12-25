export function ago(d: Date | string | null): string {
  if (!d) return ''
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Hacker News style gravity. Used for the Hot sort (mirrors the SQL in lib/entries.ts). */
export const hotScore = (points: number, hoursOld: number) => (points - 1) / Math.pow(hoursOld + 2, 1.8)

/** "1 point", "2 points". */
export const plural = (n: number, word: string) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`
