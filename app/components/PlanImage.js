'use client'

import { useState } from 'react'

// Where the course itself is on the organisers' posters, as fractions of the
// picture. The rest is logos, sponsor bars and seasonal frames.
const WP_CROP = { left: 0.025, right: 0.975, top: 0.137, bottom: 0.778 }
export const OLC_CROP = { left: 0.045, right: 0.945, top: 0.145, bottom: 0.74 }
const POSTER_RATIO = [1.3, 1.43]

// Shows the course from an organiser's poster; a click opens the whole poster.
// Pictures of any other shape are shown uncropped, so nothing useful is cut off.
export default function PlanImage({ src, alt, title, crop = WP_CROP }) {
  const [size, setSize] = useState(null)
  const ratio = size ? size.w / size.h : 1.334
  const cropped = ratio >= POSTER_RATIO[0] && ratio <= POSTER_RATIO[1]
  const { left, right, top, bottom } = cropped ? crop : { left: 0, right: 1, top: 0, bottom: 1 }
  const w = right - left, h = bottom - top
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" title={title} style={{
      display: 'block', position: 'relative', overflow: 'hidden', background: '#fff', aspectRatio: (ratio * w) / h,
    }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy"
        ref={img => { if (img?.naturalWidth && !size) setSize({ w: img.naturalWidth, h: img.naturalHeight }) }}
        onLoad={e => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
        style={{ position: 'absolute', width: `${100 / w}%`, maxWidth: 'none', left: `${-100 * left / w}%`, top: `${-100 * top / h}%` }}
      />
    </a>
  )
}
