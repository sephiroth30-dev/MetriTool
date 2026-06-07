const REDACTED_FIELDS = /accessToken|refreshToken|password/i

function redact(obj: unknown): unknown {
  if (typeof obj !== 'object' || obj === null) return obj
  return Object.fromEntries(
    Object.entries(obj as Record<string, unknown>).map(([k, v]) => [
      k,
      REDACTED_FIELDS.test(k) ? '[REDACTED]' : redact(v),
    ])
  )
}

export const logger = {
  info: (msg: string, ctx?: object) => console.log(JSON.stringify({ level: 'info', msg, ...(redact(ctx) as object) })),
  warn: (msg: string, ctx?: object) => console.warn(JSON.stringify({ level: 'warn', msg, ...(redact(ctx) as object) })),
  error: (msg: string, ctx?: object) => console.error(JSON.stringify({ level: 'error', msg, ...(redact(ctx) as object) })),
}
