'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import Image from 'next/image'

interface PhotoCarouselProps {
  photos: string[]
  title: string
  /** 'card' = compact (fixed height), 'detail' = full hero */
  variant?: 'card' | 'detail'
}

const PLACEHOLDER = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjQ4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZThmMGViIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJJbnRlciIgZm9udC1zaXplPSIxNiIgZmlsbD0iIzVBNUE1QSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPk5vIHBob3RvPC90ZXh0Pjwvc3ZnPg=='

export function PhotoCarousel({ photos, title, variant = 'card' }: PhotoCarouselProps) {
  const [current, setCurrent] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const dragStart = useRef(0)
  const imgList = photos.length > 0 ? photos : [PLACEHOLDER]

  const prev = useCallback(() => {
    setCurrent(c => (c - 1 + imgList.length) % imgList.length)
  }, [imgList.length])

  const next = useCallback(() => {
    setCurrent(c => (c + 1) % imgList.length)
  }, [imgList.length])

  // Keyboard navigation when focused
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [prev, next])

  const handleDragStart = (x: number) => { setIsDragging(true); dragStart.current = x }
  const handleDragEnd = (x: number) => {
    setIsDragging(false)
    const delta = dragStart.current - x
    if (Math.abs(delta) > 50) { if (delta > 0) { next() } else { prev() } }
  }

  const heightClass = variant === 'detail' ? 'h-72 md:h-96' : 'h-52'

  return (
    <div
      className={`relative overflow-hidden rounded-t-2xl select-none group ${heightClass}`}
      onMouseDown={e => handleDragStart(e.clientX)}
      onMouseUp={e => handleDragEnd(e.clientX)}
      onTouchStart={e => handleDragStart(e.touches[0].clientX)}
      onTouchEnd={e => handleDragEnd(e.changedTouches[0].clientX)}
      aria-label={`Photo gallery for ${title}`}
    >
      {/* Images */}
      <div
        className="flex h-full transition-transform duration-300 ease-out will-change-transform"
        style={{ transform: `translateX(-${current * 100}%)`, cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        {imgList.map((src, i) => (
          <div key={i} className="relative w-full h-full shrink-0">
            <Image
              src={src}
              alt={`${title} — photo ${i + 1}`}
              fill
              className="object-cover"
              sizes={variant === 'detail' ? '(max-width: 768px) 100vw, 800px' : '(max-width: 640px) 100vw, 400px'}
              priority={i === 0}
            />
          </div>
        ))}
      </div>

      {/* Gradient overlay bottom */}
      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />

      {/* Navigation arrows — only show on hover for desktop, always on detail */}
      {imgList.length > 1 && (
        <>
          <button
            onClick={e => { e.preventDefault(); prev() }}
            className={`absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full
              bg-white/90 flex items-center justify-center shadow-md
              hover:bg-white transition-all duration-150
              ${variant === 'card' ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'}`}
            aria-label="Previous photo"
          >
            <svg className="w-4 h-4 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={e => { e.preventDefault(); next() }}
            className={`absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full
              bg-white/90 flex items-center justify-center shadow-md
              hover:bg-white transition-all duration-150
              ${variant === 'card' ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'}`}
            aria-label="Next photo"
          >
            <svg className="w-4 h-4 text-sac-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* Dot indicators */}
      {imgList.length > 1 && (
        <div className="absolute bottom-2 inset-x-0 flex items-center justify-center gap-1 z-10">
          {imgList.map((_, i) => (
            <button
              key={i}
              onClick={e => { e.preventDefault(); setCurrent(i) }}
              className={`rounded-full transition-all duration-200 ${
                i === current ? 'w-4 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/60'
              }`}
              aria-label={`Go to photo ${i + 1}`}
            />
          ))}
        </div>
      )}

      {/* Photo count badge */}
      <div className="absolute top-2 right-2 z-10 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full backdrop-blur-sm">
        {current + 1}/{imgList.length}
      </div>
    </div>
  )
}
