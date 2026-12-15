/** Cryptographically secure randomness via the Web Crypto API. Never Math.random(). */

function getCrypto(): Crypto {
  const c = globalThis.crypto
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error('Secure random numbers are not available in this browser.')
  }
  return c
}

/** Uniform integer in [0, max) using rejection sampling to avoid modulo bias. */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0) throw new RangeError('max must be a positive integer')
  if (max === 1) return 0
  const limit = Math.floor(0x1_0000_0000 / max) * max
  const buf = new Uint32Array(1)
  const c = getCrypto()
  for (;;) {
    c.getRandomValues(buf)
    if (buf[0] < limit) return buf[0] % max
  }
}

/** Fisher–Yates shuffle (returns a new array). */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function secureId(prefix = ''): string {
  const bytes = new Uint8Array(9)
  getCrypto().getRandomValues(bytes)
  const s = Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 12)
  return prefix ? `${prefix}_${s}` : s
}
