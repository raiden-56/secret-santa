/** Text hygiene for user-provided content. React escapes everything we render
 * (we never inject raw HTML), so this only normalises input. */

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u2028\u2029\uFEFF]/g

export function cleanText(value: unknown, max = 500): string {
  if (typeof value !== 'string') return ''
  return value.replace(CONTROL, '').replace(/[ \t]+/g, ' ').trim().slice(0, max)
}

export function cleanMultiline(value: unknown, max = 2000): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(CONTROL, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
}

/** Returns a normalised http(s) URL, or null for anything else (javascript:, data:, …). */
export function safeUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const raw = value.trim()
  if (!raw || raw.length > 2048) return null
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null
    return url.toString()
  } catch {
    return null
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function normalizeName(name: string): string {
  return cleanText(name, 80).toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
}
