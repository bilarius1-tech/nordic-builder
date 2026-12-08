type Props = {
  data: any
  resolveUrl?: (url: string) => string
}

export function SectionBackgroundMediaLayer({ data, resolveUrl }: Props) {
  const backgroundMode = String(data?.backgroundMode || '').trim()
  if (backgroundMode !== 'video') return null

  const rawSrc = String(data?.sectionBgVideoSrc || '').trim()
  if (!rawSrc) return null

  const src = resolveUrl ? resolveUrl(rawSrc) : rawSrc

  const rawPoster = String(data?.sectionBgVideoPoster || '').trim()
  const poster = rawPoster ? (resolveUrl ? resolveUrl(rawPoster) : rawPoster) : undefined
  const posterAlt = String(data?.sectionBgVideoPosterAlt || '').trim()

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {poster ? (
        <img
          src={poster}
          alt={posterAlt}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          data-nb-media-kind="image"
          data-nb-media-path="sectionBgVideoPoster"
        />
      ) : null}
      <video
        className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={poster}
        data-nb-media-kind="file"
        data-nb-media-path="sectionBgVideoSrc"
      >
        <source src={src} />
      </video>
    </div>
  )
}
