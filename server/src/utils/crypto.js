import crypto from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const KEY_LENGTH = 32 // bytes

function getKey() {
  const raw = process.env.ENCRYPTION_KEY || ''
  if (raw.length < KEY_LENGTH) {
    // Pad or derive a 32-byte key
    return crypto.createHash('sha256').update(raw).digest()
  }
  return Buffer.from(raw.slice(0, KEY_LENGTH), 'utf8')
}

/**
 * Encrypt plaintext. Returns a colon-separated string: iv:authTag:ciphertext
 * (all base64). Returns '' if plaintext is empty.
 */
export function encrypt(plaintext) {
  if (!plaintext) return ''
  const key = getKey()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(':')
}

/**
 * Decrypt a value produced by encrypt(). Returns '' if value is empty or invalid.
 */
export function decrypt(value) {
  if (!value) return ''
  try {
    const [ivB64, authTagB64, encB64] = value.split(':')
    const key = getKey()
    const iv = Buffer.from(ivB64, 'base64')
    const authTag = Buffer.from(authTagB64, 'base64')
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
    decipher.setAuthTag(authTag)
    return Buffer.concat([decipher.update(Buffer.from(encB64, 'base64')), decipher.final()]).toString('utf8')
  } catch {
    return ''
  }
}
