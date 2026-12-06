// A curtain covers the page during the intro and during page transitions.
// Page entrance animations wait for it to rise instead of playing unseen.
let up = false
const listeners = new Set<() => void>()

export function raiseCurtain(): void {
  if (up) return
  up = true
  listeners.forEach((listener) => listener())
  listeners.clear()
}

// Called before a page transition so the next page holds its entrance.
export function lowerCurtain(): void {
  up = false
}

// Calls cb once the curtain is up (immediately if it already is).
// Returns an unsubscribe function.
export function onCurtainUp(cb: () => void): () => void {
  if (up) {
    cb()
    return () => {}
  }
  listeners.add(cb)
  return () => listeners.delete(cb)
}

// True from page load until the intro has handed over to the page. The intro
// lands its logo on the hero backdrop, so the backdrop skips its own entrance.
let introPlaying = true

export function isIntroPlaying(): boolean {
  return introPlaying
}

export function endIntro(): void {
  introPlaying = false
}
