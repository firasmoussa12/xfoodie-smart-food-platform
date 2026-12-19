import { useState } from 'react'

// Affiche une photo avec un effet "skeleton" pendant le chargement ;
// si elle ne charge pas, un joli dégradé avec emoji prend le relais.
export default function FoodImage({ src, alt, emoji = '🍽️', className = '' }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-orange-200 via-rose-200 to-amber-100 text-6xl ${className}`}
      >
        {emoji}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`object-cover ${loaded ? '' : 'skeleton animate-shimmer'} ${className}`}
    />
  )
}
