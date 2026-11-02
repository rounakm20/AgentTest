import { URL } from 'url'
import net from 'net'

// Private / reserved IPv4 CIDR ranges to block
const BLOCKED_PATTERNS = [
  /^127\./,               // loopback
  /^10\./,                // RFC 1918
  /^172\.(1[6-9]|2\d|3[01])\./,  // RFC 1918
  /^192\.168\./,          // RFC 1918
  /^169\.254\./,          // link-local / AWS metadata
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,  // shared address space
  /^0\./,                 // this network
  /^::1$/,                // IPv6 loopback
  /^fc00:/i,              // IPv6 ULA
  /^fe80:/i,              // IPv6 link-local
]

const BLOCKED_HOSTNAMES = ['localhost', 'metadata.google.internal']

/**
 * Throw if the URL is not safe to call (SSRF guard).
 * @param {string} rawUrl
 */
export function assertSafeUrl(rawUrl) {
  if (process.env.ALLOW_LOCAL_TEST_AGENTS === 'true') {
    return
  }

  let parsed
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new Error('Invalid URL')
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http and https URLs are allowed')
  }

  const host = parsed.hostname.toLowerCase()

  if (BLOCKED_HOSTNAMES.includes(host)) {
    throw new Error(`Requests to "${host}" are not allowed`)
  }

  // If hostname is an IP address, check ranges
  if (net.isIP(host)) {
    for (const re of BLOCKED_PATTERNS) {
      if (re.test(host)) {
        throw new Error(`Requests to private/reserved IP ranges are not allowed`)
      }
    }
  }

  // Block hostnames that resolve to private IPs is done at network level in prod.
  // For dev, the URL-level check above is sufficient.
}
