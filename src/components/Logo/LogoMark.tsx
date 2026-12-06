import { useId } from 'react'

interface LogoMarkProps {
  className?: string
  title?: string
}

// The four-peak Himalaya Organization mark, redrawn as strokes so each peak can
// be drawn on with stroke-dashoffset. Geometry is traced from the site's logo
// PNG (reference/images/logos); replace with the official vector when available.
export default function LogoMark({ className, title }: LogoMarkProps) {
  const clipId = useId()
  return (
    <svg
      data-logo-mark
      className={className}
      viewBox="0 0 441 171"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
    >
      <clipPath id={clipId}>
        <rect width="441" height="171" />
      </clipPath>
      <g clipPath={`url(#${clipId})`} strokeWidth="30" strokeMiterlimit="4">
        <path data-peak="blue" pathLength={1} stroke="var(--brand-blue)" d="M1.5 191 171 21.5 205 55.5" />
        <path data-peak="red" pathLength={1} stroke="var(--brand-red)" d="M100.5 191 270 21.5 326 77.5" />
        <path data-peak="sky" pathLength={1} stroke="var(--brand-sky)" d="M167.5 191 255 104.5 298 147.5" />
        <path data-peak="amber" pathLength={1} stroke="var(--brand-amber)" d="M267.5 191 353.5 105 439.5 191" />
      </g>
    </svg>
  )
}
