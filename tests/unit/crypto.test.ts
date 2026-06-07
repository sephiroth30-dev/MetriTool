import { describe, it, expect, beforeAll } from 'vitest'

beforeAll(() => {
  process.env.ENCRYPTION_KEY = '0'.repeat(64)
})

describe('crypto roundtrip', () => {
  it('encrypts and decrypts correctly', async () => {
    const { encrypt, decrypt } = await import('../../src/lib/crypto')
    const original = 'my-secret-access-token-12345'
    const encrypted = encrypt(original)
    expect(encrypted).not.toBe(original)
    const decrypted = decrypt(encrypted)
    expect(decrypted).toBe(original)
  })
})
