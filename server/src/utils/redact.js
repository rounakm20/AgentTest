/**
 * Redact sensitive values from objects before logging.
 * Replaces values whose keys match sensitive patterns with '[REDACTED]'.
 */

const SENSITIVE_KEYS = /api[_-]?key|apikey|password|secret|token|authorization|auth/i

export function redact(obj, depth = 0) {
  if (depth > 5) return obj
  if (typeof obj !== 'object' || obj === null) return obj

  if (Array.isArray(obj)) return obj.map((v) => redact(v, depth + 1))

  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [
      k,
      SENSITIVE_KEYS.test(k) ? '[REDACTED]' : redact(v, depth + 1),
    ]),
  )
}

/**
 * Redact a raw string that might contain API keys in Authorization headers.
 */
export function redactString(str) {
  if (typeof str !== 'string') return str
  return str.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/g, 'Bearer [REDACTED]')
}
