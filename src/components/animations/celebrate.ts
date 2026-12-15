import confetti from 'canvas-confetti'

const COLORS = ['#A83245', '#D8B56D', '#164B38', '#FAF7F0', '#C95066', '#E5C98E']

function motionAllowed(): boolean {
  if (typeof window === 'undefined') return false
  if (document.documentElement.classList.contains('reduce-motion')) return false
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/** Festive confetti burst. Silently does nothing when motion is reduced or canvas is unavailable. */
export function celebrate(kind: 'burst' | 'cannons' | 'snow' = 'burst') {
  if (!motionAllowed()) return
  try {
    if (kind === 'burst') {
      confetti({ particleCount: 140, spread: 90, startVelocity: 42, origin: { y: 0.55 }, colors: COLORS, scalar: 1.05, disableForReducedMotion: true })
      setTimeout(() => confetti({ particleCount: 60, spread: 120, startVelocity: 28, origin: { y: 0.5 }, colors: COLORS, shapes: ['star'], scalar: 1.3, disableForReducedMotion: true }), 220)
    } else if (kind === 'cannons') {
      const end = Date.now() + 1400
      const frame = () => {
        confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: COLORS, disableForReducedMotion: true })
        confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: COLORS, disableForReducedMotion: true })
        if (Date.now() < end) requestAnimationFrame(frame)
      }
      frame()
    } else {
      confetti({ particleCount: 90, spread: 180, startVelocity: 18, gravity: 0.35, ticks: 400, origin: { y: 0 }, colors: ['#FFFFFF', '#FAF7F0', '#D8B56D'], shapes: ['circle'], scalar: 0.8, disableForReducedMotion: true })
    }
  } catch {
    /* canvas not available */
  }
}
