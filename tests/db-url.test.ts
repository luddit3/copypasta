import { describe, expect, it } from 'vitest'
import { cleanDatabaseUrl } from '../lib/db'

describe('cleanDatabaseUrl', () => {
  it('drops channel_binding and keeps sslmode', () => {
    const u = cleanDatabaseUrl('postgresql://u:p@ep-x-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require\n')
    expect(u).toBe('postgresql://u:p@ep-x-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require')
  })
  it('leaves plain URLs alone', () => {
    expect(cleanDatabaseUrl('postgres://u@localhost:5432/db')).toBe('postgres://u@localhost:5432/db')
  })
})
