/** Stable festive avatar colours derived from an id. */
const PALETTE = [
  ['#164B38', '#E7F0EB'],
  ['#A83245', '#F7E4E7'],
  ['#9C7A2E', '#F6EEDC'],
  ['#2F6B55', '#E3EFE9'],
  ['#7A2A38', '#F3E3E6'],
  ['#5B6B3A', '#EDF0E2'],
  ['#8A5A2B', '#F4EADF'],
  ['#3E5F5A', '#E2ECEA'],
] as const

export function avatarColors(seed: string): { fg: string; bg: string } {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  const [fg, bg] = PALETTE[h % PALETTE.length]
  return { fg, bg }
}
