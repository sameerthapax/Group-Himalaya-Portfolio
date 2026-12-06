import { Fragment } from 'react'

interface SplitTextProps {
  text: string
  // Words to set in the serif italic accent face.
  accent?: string[]
}

// Renders text as masked words so GSAP can slide each word up from behind its
// own clip. Animate the `[data-word]` elements. Screen readers get the plain text.
export default function SplitText({ text, accent = [] }: SplitTextProps) {
  const words = text.split(' ')
  return (
    <>
      <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
        {text}
      </span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <Fragment key={i}>
            <span className="split-mask">
              <span data-word className={accent.includes(word) ? 'split-word serif' : 'split-word'}>
                {word}
              </span>
            </span>
            {i < words.length - 1 ? ' ' : null}
          </Fragment>
        ))}
      </span>
    </>
  )
}
