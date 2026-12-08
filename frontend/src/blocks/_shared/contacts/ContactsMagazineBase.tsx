import { useEffect, useMemo, useState } from 'react'
import type { BlockRenderProps } from '@/types'
import { EditableText } from '@/components/EditableText/EditableText'
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { stopNavInEditor } from '@/utils/inlineEdit'
import { buildButtonOverrideStyle, buildTextOverrideStyle, getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'
import { buildMapEmbedUrl, buildMapOpenUrl, emailHref, normalizeLink, phoneHref } from './contactsUtils'
import NbIcon from '@components/UI/NbIcon'
import { useEditorStore } from '@/store/editorStore'

type SocialIcon = { icon?: string; style?: string; color?: string }

type SocialItem = {
  icon?: SocialIcon
  link?: { href?: string; target?: '_self' | '_blank' }
}

type ContactItem = { label?: string; value?: string }

type RequisiteItem = { label?: string; value?: string }

type OfficeItem = {
  id?: string
  title?: string
  address?: string
  note?: string
  lat?: number
  lng?: number
  phone?: string
  email?: string
  workHours?: string
  linkLabel?: string
  link?: unknown
}

type Variant = 'split' | 'stack' | 'map-card'

function iconParts(v: SocialIcon | undefined): { className: string; color: string } {
  const icon = (v?.icon || '').trim()
  const style = (v?.style || 'fas').trim()
  const color = (v?.color || '#0B1220').trim()
  return {
    className: icon ? `${style} ${icon}` : '',
    color,
  }
}

export function ContactsMagazineBase({ variant, ...props }: BlockRenderProps & { variant: Variant }) {
  const d: any = props.data || {}
  const l: any = (props as any)?.layout || {}
  const skin = useBlockSkinAuto(d)

  const elementOverrides = getElementOverridesMapByView(d?.overrides, (props as any)?.viewMode)
  const kickerOverrides = elementOverrides.kicker
  const titleOverrides = elementOverrides.title
  const subtitleOverrides = elementOverrides.subtitle
  const contactLabelOverrides = elementOverrides.contactLabel
  const contactValueOverrides = elementOverrides.contactValue
  const noteOverrides = elementOverrides.note
  const ctaButtonOverrides = elementOverrides.ctaButton
  const ctaButtonTextOverrides = elementOverrides.ctaButtonText
  const mapLinkOverrides = elementOverrides.mapLink
  const requisitesTitleOverrides = elementOverrides.requisitesTitle
  const requisiteLabelOverrides = elementOverrides.requisiteLabel
  const requisiteValueOverrides = elementOverrides.requisiteValue
  const requisitesNoteOverrides = elementOverrides.requisitesNote
  const officeCardTitleOverrides = elementOverrides.officeCardTitle
  const officeCardAddressOverrides = elementOverrides.officeCardAddress

  const canInlineEdit = !!(props as any)?.isSelected && typeof (props as any)?.onUpdate === 'function'
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const onUpdate = (patch: Record<string, any>) => {
    if (typeof (props as any)?.onUpdate === 'function') (props as any).onUpdate(patch)
  }

  const selectOverrideElement = (key: string) => (event: any) => {
    if (!props.blockId) return
    event?.stopPropagation?.()
    setOverrideElement(props.blockId, key)
  }

  const contentWidth = typeof l.contentWidth === 'number' ? `${l.contentWidth}${l.contentWidthUnit || 'px'}` : '1140px'
  const paddingTop = typeof l.paddingTop === 'number' ? l.paddingTop : 80
  const paddingRight = typeof l.paddingRight === 'number' ? l.paddingRight : 20
  const paddingBottom = typeof l.paddingBottom === 'number' ? l.paddingBottom : 80
  const paddingLeft = typeof l.paddingLeft === 'number' ? l.paddingLeft : 20
  const minHeight = typeof l.minHeight === 'number' ? l.minHeight : undefined

  const accent = String(d.accentColor || '#2C5F2D').trim() || '#2C5F2D'

  const mapProvider = String(d.mapProvider || 'yandex') as any
  const mapMode = String(d.mapMode || 'coords') as any
  const mapLat = typeof d.mapLat === 'number' ? d.mapLat : parseFloat(String(d.mapLat || ''))
  const mapLng = typeof d.mapLng === 'number' ? d.mapLng : parseFloat(String(d.mapLng || ''))
  const mapZoom = typeof d.mapZoom === 'number' ? d.mapZoom : parseInt(String(d.mapZoom || '16'), 10)
  const mapAddress = String(d.mapAddress || '').trim()
  const mapCustomUrl = String(d.mapCustomUrl || '').trim()
  const mapHeight = Math.max(240, Math.min(900, parseInt(String(d.mapHeight || '420'), 10) || 420))
  const mapRounded = d.mapRounded !== false
  const mapShadow = d.mapShadow !== false
  const mapOpenButton = d.mapOpenButton !== false
  const mapOpenLabel = String(d.mapOpenLabel || 'Открыть на карте').trim() || 'Открыть на карте'

  const offices: OfficeItem[] = Array.isArray(d.offices) ? d.offices : []
  const hasOffices = offices.length > 0
  const [activeOfficeId, setActiveOfficeId] = useState<string | null>(() => (offices[0]?.id ? String(offices[0].id) : null))

  useEffect(() => {
    if (!offices.length) return
    if (activeOfficeId && offices.some((o, idx) => String(o?.id ?? idx) === activeOfficeId)) return
    const firstId = offices[0]?.id ? String(offices[0].id) : '0'
    setActiveOfficeId(firstId)
  }, [offices, activeOfficeId])

  const activeOffice = useMemo(() => {
    if (!offices.length) return null
    if (activeOfficeId) {
      const hit = offices.find((o, idx) => String(o?.id ?? idx) === activeOfficeId)
      if (hit) return hit
    }
    return offices[0]
  }, [offices, activeOfficeId])

  const officeLat = typeof activeOffice?.lat === 'number' ? activeOffice?.lat : parseFloat(String(activeOffice?.lat || ''))
  const officeLng = typeof activeOffice?.lng === 'number' ? activeOffice?.lng : parseFloat(String(activeOffice?.lng || ''))
  const officeAddress = String(activeOffice?.address || '').trim()
  const activeMapMode = (Number.isFinite(officeLat) && Number.isFinite(officeLng))
    ? 'coords'
    : (officeAddress ? 'address' : mapMode)

  const mapEmbedUrl = useMemo(() => {
    return buildMapEmbedUrl({
      provider: mapProvider,
      mode: activeMapMode,
      lat: Number.isFinite(officeLat) ? officeLat : (Number.isFinite(mapLat) ? mapLat : undefined),
      lng: Number.isFinite(officeLng) ? officeLng : (Number.isFinite(mapLng) ? mapLng : undefined),
      zoom: Number.isFinite(mapZoom) ? mapZoom : undefined,
      address: officeAddress || mapAddress,
      customUrl: mapCustomUrl,
    })
  }, [mapProvider, activeMapMode, officeLat, officeLng, mapLat, mapLng, mapZoom, officeAddress, mapAddress, mapCustomUrl])

  const mapOpenUrl = useMemo(() => {
    return buildMapOpenUrl({
      provider: mapProvider,
      lat: Number.isFinite(officeLat) ? officeLat : (Number.isFinite(mapLat) ? mapLat : undefined),
      lng: Number.isFinite(officeLng) ? officeLng : (Number.isFinite(mapLng) ? mapLng : undefined),
      zoom: Number.isFinite(mapZoom) ? mapZoom : undefined,
      address: officeAddress || mapAddress,
    })
  }, [mapProvider, officeLat, officeLng, mapLat, mapLng, mapZoom, officeAddress, mapAddress])

  const phones: ContactItem[] = Array.isArray(d.phones) ? d.phones : []
  const emails: ContactItem[] = Array.isArray(d.emails) ? d.emails : []
  const socials: SocialItem[] = Array.isArray(d.socials) ? d.socials : []
  const requisites: RequisiteItem[] = Array.isArray(d.requisites) ? d.requisites : []

  const activeAddress = (officeAddress || String(d.addressText || '').trim())
  const activeNote = (String(activeOffice?.note || '').trim() || String(d.addressNote || '').trim())
  const officePhone = String(activeOffice?.phone || '').trim()
  const officeEmail = String(activeOffice?.email || '').trim()
  const officeWorkHours = String(activeOffice?.workHours || '').trim()
  const resolvedPhones = officePhone ? [{ label: 'Телефон', value: officePhone }] : phones
  const resolvedEmails = officeEmail ? [{ label: 'Почта', value: officeEmail }] : emails
  const resolvedWorkHours = officeWorkHours || String(d.workHours || '').trim()
  const officeLink = activeOffice?.link ? normalizeLink(activeOffice?.link) : {}
  const officeLinkLabel = String(activeOffice?.linkLabel || 'Перейти на сайт').trim() || 'Перейти на сайт'

  const hasMap = mapProvider !== 'none' && !!mapEmbedUrl
  const showSocials = d.showSocials !== false && socials.length
  const showRequisites = d.showRequisites === true && requisites.length

  const header = (
    <div className="max-w-2xl">
      {d.kicker ? (
        <EditableText
          as="div"
          className={`${skin.toneMutedClass} text-xs tracking-[0.22em] uppercase`}
          style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(kickerOverrides) }}
          enabled={canInlineEdit}
          miniToolbar
          dataNbOverrideKey="kicker"
          value={String(d.kicker || '').trim()}
          onCommit={(nextValue) => onUpdate({ kicker: nextValue })}
          onClick={selectOverrideElement('kicker')}
        />
      ) : null}
      <EditableText
        as="div"
        className={`${skin.toneTitleClass} nb-h1 mt-3 leading-[1.05]`}
        style={{
          ...(skin.titleStyle || {}),
          ['--nb-font-size' as any]: 'clamp(1.9rem, 2.8vw, 2.6rem)',
          letterSpacing: '-0.02em',
          ...buildTextOverrideStyle(titleOverrides),
        }}
        enabled={canInlineEdit}
        miniToolbar
        dataNbOverrideKey="title"
        value={String(d.title || '').trim()}
        onCommit={(nextValue) => onUpdate({ title: nextValue })}
        onClick={selectOverrideElement('title')}
      />
      {d.subtitle ? (
        <EditableText
          as="div"
          className={`${skin.toneMutedClass} nb-h2 mt-4 leading-relaxed`}
          style={{
            ...(skin.mutedStyle || {}),
            ['--nb-font-size' as any]: 'clamp(1rem, 1.2vw, 1.125rem)',
            ...buildTextOverrideStyle(subtitleOverrides),
          }}
          enabled={canInlineEdit}
          miniToolbar
          multiline
          dataNbOverrideKey="subtitle"
          value={String(d.subtitle || '').trim()}
          onCommit={(nextValue) => onUpdate({ subtitle: nextValue })}
          onClick={selectOverrideElement('subtitle')}
        />
      ) : null}
    </div>
  )

  const contactRow = (icon: string, label: string, value: string, href?: string, dataKey?: string) => (
    <div className="flex items-start gap-3">
      <div className="h-9 w-9 rounded-xl bg-black/5 flex items-center justify-center" style={{ color: accent }}>
        <NbIcon icon={`fas ${icon}`} />
      </div>
      <div className="min-w-0">
        <div className={`${skin.toneMutedClass} text-xs`} style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(contactLabelOverrides) }}>{label}</div>
        {href ? (
          <a
            href={href}
            data-nb-contacts-field={dataKey}
            data-nb-contacts-href={dataKey}
            onClick={(e) => stopNavInEditor(e as any, typeof (props as any)?.onUpdate === 'function')}
            className={`${skin.toneTitleClass} font-semibold`}
            style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(contactValueOverrides) }}
          >
            {value}
          </a>
        ) : (
          <div
            className={`${skin.toneTitleClass} font-semibold`}
            style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(contactValueOverrides) }}
            data-nb-contacts-field={dataKey}
          >
            {value}
          </div>
        )}
      </div>
    </div>
  )

  const socialsRow = showSocials ? (
    <div className="flex flex-wrap gap-2">
      {socials.map((s, idx) => {
        const parts = iconParts(s?.icon)
        const href = String(s?.link?.href || '').trim()
        if (!parts.className || !href) return null
        return (
          <a
            key={idx}
            href={href}
            target={s?.link?.target}
            rel={s?.link?.target === '_blank' ? 'noopener noreferrer' : undefined}
            onClick={(e) => stopNavInEditor(e as any, typeof (props as any)?.onUpdate === 'function')}
            className="nb-surface h-10 w-10 grid place-items-center border shadow-nordic"
            title="Соцсеть"
            data-nb-media-kind="icon"
            data-nb-media-path={`socials.${idx}.icon`}
          >
            <NbIcon icon={parts.className} style={{ color: parts.color, fontSize: 15 }} />
          </a>
        )
      })}
    </div>
  ) : null

  const requisitesBlock = showRequisites ? (
    <div className="mt-6 nb-surface border shadow-nordic p-4">
      <div
        className={`${skin.toneTitleClass} font-semibold`}
        style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(requisitesTitleOverrides) }}
      >
        {String(d.requisitesTitle || 'Реквизиты')}
      </div>
      <div className="mt-3 grid gap-2">
        {requisites.map((r, idx) => {
          const label = String(r?.label || '').trim()
          const value = String(r?.value || '').trim()
          if (!label && !value) return null
          return (
            <div key={idx} className="flex items-start justify-between gap-4 text-sm">
              <div className={`${skin.toneMutedClass}`} style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(requisiteLabelOverrides) }}>{label || '—'}</div>
              <div className={`${skin.toneTitleClass} font-medium`} style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(requisiteValueOverrides) }}>{value || '—'}</div>
            </div>
          )
        })}
      </div>
      {d.requisitesNote ? (
        <div className={`${skin.toneMutedClass} text-xs mt-3`} style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(requisitesNoteOverrides) }}>
          {String(d.requisitesNote || '').trim()}
        </div>
      ) : null}
    </div>
  ) : null

  const mapFrame = hasMap ? (
    <div
      className={`${mapShadow ? 'shadow-nordic' : ''} border border-light-gray bg-white`}
      style={{
        borderRadius: mapRounded ? 16 : 0,
        ['--nb-map-height' as any]: `${mapHeight}px`,
        ['--nb-map-height-mobile' as any]: `${Math.min(320, mapHeight)}px`,
      }}
    >
      <div className="h-[var(--nb-map-height-mobile)] md:h-[var(--nb-map-height)]">
        <iframe
          title="map"
          src={mapEmbedUrl}
          data-nb-contacts-map="iframe"
          className="w-full h-full"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
      {mapOpenButton && mapOpenUrl ? (
        <div className="px-4 py-3 border-t border-light-gray flex justify-between items-center">
          <div className="text-sm text-slate">{mapProvider === '2gis' ? '2ГИС' : 'Яндекс Карты'}</div>
          <a
            href={mapOpenUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold"
            style={{ color: accent, ...buildTextOverrideStyle(mapLinkOverrides) }}
            data-nb-contacts-map="open"
          >
            {mapOpenLabel}
          </a>
        </div>
      ) : null}
    </div>
  ) : (
    <div className="rounded-2xl border border-light-gray bg-white/60 p-6 text-slate">
      Карта выключена или не задана.
    </div>
  )

  const infoPanel = (
    <div className="space-y-5">
      {activeAddress ? contactRow('fa-location-dot', String(d.addressTitle || 'Адрес'), activeAddress, undefined, 'address') : null}
      {activeNote ? (
        <div
          className={`${skin.toneMutedClass} text-sm`}
          style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(noteOverrides) }}
          data-nb-contacts-field="note"
        >
          {activeNote}
        </div>
      ) : null}

      {officeLink?.href ? (
        <a
          href={officeLink.href}
          target={officeLink.target}
          rel={officeLink.target === '_blank' ? 'noopener noreferrer' : undefined}
          onClick={(e) => stopNavInEditor(e as any, typeof (props as any)?.onUpdate === 'function')}
          className="nb-cta global-button inline-flex items-center justify-center px-4 py-2 text-sm font-semibold"
          style={{ borderRadius: 12, backgroundColor: accent, color: '#fff', ...buildButtonOverrideStyle(ctaButtonOverrides, { borderFromBg: true }) }}
          data-nb-contacts-cta="link"
        >
          <span data-nb-contacts-field="ctaLabel" style={buildTextOverrideStyle(ctaButtonTextOverrides)}>{officeLinkLabel}</span>
        </a>
      ) : null}

      {resolvedPhones.length ? (
        <div className="space-y-3">
          {resolvedPhones.map((p, idx) => {
            const label = String(p?.label || 'Телефон')
            const value = String(p?.value || '')
            const href = phoneHref(value)
            return (
              <div key={idx}>{contactRow('fa-phone', label, value, href || undefined, 'phone')}</div>
            )
          })}
        </div>
      ) : null}

      {resolvedEmails.length ? (
        <div className="space-y-3">
          {resolvedEmails.map((p, idx) => {
            const label = String(p?.label || 'Email')
            const value = String(p?.value || '')
            const href = emailHref(value)
            return (
              <div key={idx}>{contactRow('fa-envelope', label, value, href || undefined, 'email')}</div>
            )
          })}
        </div>
      ) : null}

      {resolvedWorkHours ? contactRow('fa-clock', 'Режим работы', resolvedWorkHours, undefined, 'hours') : null}

      {socialsRow}

      {requisitesBlock}
    </div>
  )

  const baseStyle: React.CSSProperties = {
    background: skin.background,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    minHeight,
  }

  if (variant === 'map-card') {
    return (
      <section style={baseStyle} data-nb-contacts="block" data-nb-contacts-accent={accent}>
        <div className="mx-auto" style={{ maxWidth: contentWidth }}>
          {header}
          {hasOffices ? (
            <div className="mt-6">
              <div className="flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-2 md:overflow-visible">
                {offices.map((o, idx) => {
                  const id = String(o?.id ?? idx)
                  const active = id === (activeOfficeId ?? (offices[0]?.id ? String(offices[0].id) : '0'))
                  const title = String(o?.title || `Офис ${idx + 1}`)
                  const addr = String(o?.address || '').trim()
                  const oLat = typeof o?.lat === 'number' ? o?.lat : parseFloat(String(o?.lat || ''))
                  const oLng = typeof o?.lng === 'number' ? o?.lng : parseFloat(String(o?.lng || ''))
                  const oAddress = String(o?.address || '').trim()
                  const oMode = (Number.isFinite(oLat) && Number.isFinite(oLng)) ? 'coords' : (oAddress ? 'address' : mapMode)
                  const oEmbed = buildMapEmbedUrl({
                    provider: mapProvider,
                    mode: oMode as any,
                    lat: Number.isFinite(oLat) ? oLat : undefined,
                    lng: Number.isFinite(oLng) ? oLng : undefined,
                    zoom: Number.isFinite(mapZoom) ? mapZoom : undefined,
                    address: oAddress || mapAddress,
                    customUrl: mapCustomUrl,
                  })
                  const oOpen = buildMapOpenUrl({
                    provider: mapProvider,
                    lat: Number.isFinite(oLat) ? oLat : undefined,
                    lng: Number.isFinite(oLng) ? oLng : undefined,
                    zoom: Number.isFinite(mapZoom) ? mapZoom : undefined,
                    address: oAddress || mapAddress,
                  })
                  const oPhone = String(o?.phone || '').trim()
                  const oEmail = String(o?.email || '').trim()
                  const oHours = String(o?.workHours || '').trim()
                  const oNote = String(o?.note || '').trim()
                  const oLink = normalizeLink(o?.link)
                  const oLinkLabel = String(o?.linkLabel || officeLinkLabel || 'Перейти на сайт').trim()
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveOfficeId(id)}
                      className={`min-w-[220px] md:min-w-0 text-left nb-surface border px-4 py-3 transition ${active ? 'shadow-nordic' : ''} ${active ? '' : 'hover:shadow-nordic'}`}
                      style={{ borderColor: active ? accent : undefined }}
                      data-nb-office-id={id}
                      data-nb-office-active={active ? 'true' : undefined}
                      data-nb-office-title={title}
                      data-nb-office-address={oAddress}
                      data-nb-office-note={oNote}
                      data-nb-office-phone={oPhone}
                      data-nb-office-email={oEmail}
                      data-nb-office-hours={oHours}
                      data-nb-office-map={oEmbed}
                      data-nb-office-open={oOpen}
                      data-nb-office-link={oLink?.href || ''}
                      data-nb-office-link-target={oLink?.target || ''}
                      data-nb-office-link-label={oLinkLabel}
                    >
                      <div className={`${skin.toneTitleClass} font-semibold`} style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(officeCardTitleOverrides) }}>{title}</div>
                      {addr ? (
                        <div className={`${skin.toneMutedClass} text-xs mt-1 line-clamp-2`} style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(officeCardAddressOverrides) }}>
                          {addr}
                        </div>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}
          <div className="mt-8 relative">
            {mapFrame}
            <div className="mt-6 lg:mt-0 lg:absolute lg:right-6 lg:top-6 lg:max-w-md w-full">
              <div className="nb-surface border shadow-nordic backdrop-blur p-6 w-full">
                {infoPanel}
              </div>
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (variant === 'stack') {
    return (
      <section style={baseStyle} data-nb-contacts="block" data-nb-contacts-accent={accent}>
        <div className="mx-auto" style={{ maxWidth: contentWidth }}>
          {header}
          {hasOffices ? (
            <div className="mt-6">
              <div className="flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
                {offices.map((o, idx) => {
                  const id = String(o?.id ?? idx)
                  const active = id === (activeOfficeId ?? (offices[0]?.id ? String(offices[0].id) : '0'))
                  const title = String(o?.title || `Офис ${idx + 1}`)
                  const addr = String(o?.address || '').trim()
                  const oLat = typeof o?.lat === 'number' ? o?.lat : parseFloat(String(o?.lat || ''))
                  const oLng = typeof o?.lng === 'number' ? o?.lng : parseFloat(String(o?.lng || ''))
                  const oAddress = String(o?.address || '').trim()
                  const oMode = (Number.isFinite(oLat) && Number.isFinite(oLng)) ? 'coords' : (oAddress ? 'address' : mapMode)
                  const oEmbed = buildMapEmbedUrl({
                    provider: mapProvider,
                    mode: oMode as any,
                    lat: Number.isFinite(oLat) ? oLat : undefined,
                    lng: Number.isFinite(oLng) ? oLng : undefined,
                    zoom: Number.isFinite(mapZoom) ? mapZoom : undefined,
                    address: oAddress || mapAddress,
                    customUrl: mapCustomUrl,
                  })
                  const oOpen = buildMapOpenUrl({
                    provider: mapProvider,
                    lat: Number.isFinite(oLat) ? oLat : undefined,
                    lng: Number.isFinite(oLng) ? oLng : undefined,
                    zoom: Number.isFinite(mapZoom) ? mapZoom : undefined,
                    address: oAddress || mapAddress,
                  })
                  const oPhone = String(o?.phone || '').trim()
                  const oEmail = String(o?.email || '').trim()
                  const oHours = String(o?.workHours || '').trim()
                  const oNote = String(o?.note || '').trim()
                  const oLink = normalizeLink(o?.link)
                  const oLinkLabel = String(o?.linkLabel || officeLinkLabel || 'Перейти на сайт').trim()
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveOfficeId(id)}
                      className={`min-w-[220px] md:min-w-0 text-left nb-surface border px-4 py-3 transition ${active ? 'shadow-nordic' : ''} ${active ? '' : 'hover:shadow-nordic'}`}
                      style={{ borderColor: active ? accent : undefined }}
                      data-nb-office-id={id}
                      data-nb-office-active={active ? 'true' : undefined}
                      data-nb-office-title={title}
                      data-nb-office-address={oAddress}
                      data-nb-office-note={oNote}
                      data-nb-office-phone={oPhone}
                      data-nb-office-email={oEmail}
                      data-nb-office-hours={oHours}
                      data-nb-office-map={oEmbed}
                      data-nb-office-open={oOpen}
                      data-nb-office-link={oLink?.href || ''}
                      data-nb-office-link-target={oLink?.target || ''}
                      data-nb-office-link-label={oLinkLabel}
                    >
                      <div className={`${skin.toneTitleClass} font-semibold`} style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(officeCardTitleOverrides) }}>{title}</div>
                      {addr ? (
                        <div className={`${skin.toneMutedClass} text-xs mt-1 line-clamp-2`} style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(officeCardAddressOverrides) }}>
                          {addr}
                        </div>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}
          <div className="mt-8 flex flex-col gap-6 lg:grid lg:grid-cols-3">
            <div className="lg:col-span-2">
              {mapFrame}
            </div>
            <div className="nb-surface border shadow-nordic p-6">
              {infoPanel}
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section style={baseStyle} data-nb-contacts="block" data-nb-contacts-accent={accent}>
      <div className="mx-auto" style={{ maxWidth: contentWidth }}>
        {header}
        {hasOffices ? (
          <div className="mb-8">
            <div className="flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
              {offices.map((o, idx) => {
                const id = String(o?.id ?? idx)
                const active = id === (activeOfficeId ?? (offices[0]?.id ? String(offices[0].id) : '0'))
                const title = String(o?.title || `Офис ${idx + 1}`)
                const addr = String(o?.address || '').trim()
                const oLat = typeof o?.lat === 'number' ? o?.lat : parseFloat(String(o?.lat || ''))
                const oLng = typeof o?.lng === 'number' ? o?.lng : parseFloat(String(o?.lng || ''))
                const oAddress = String(o?.address || '').trim()
                const oMode = (Number.isFinite(oLat) && Number.isFinite(oLng)) ? 'coords' : (oAddress ? 'address' : mapMode)
                const oEmbed = buildMapEmbedUrl({
                  provider: mapProvider,
                  mode: oMode as any,
                  lat: Number.isFinite(oLat) ? oLat : undefined,
                  lng: Number.isFinite(oLng) ? oLng : undefined,
                  zoom: Number.isFinite(mapZoom) ? mapZoom : undefined,
                  address: oAddress || mapAddress,
                  customUrl: mapCustomUrl,
                })
                const oOpen = buildMapOpenUrl({
                  provider: mapProvider,
                  lat: Number.isFinite(oLat) ? oLat : undefined,
                  lng: Number.isFinite(oLng) ? oLng : undefined,
                  zoom: Number.isFinite(mapZoom) ? mapZoom : undefined,
                  address: oAddress || mapAddress,
                })
                const oPhone = String(o?.phone || '').trim()
                const oEmail = String(o?.email || '').trim()
                const oHours = String(o?.workHours || '').trim()
                const oNote = String(o?.note || '').trim()
                const oLink = normalizeLink(o?.link)
                const oLinkLabel = String(o?.linkLabel || officeLinkLabel || 'Перейти на сайт').trim()
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveOfficeId(id)}
                    className={`min-w-[220px] md:min-w-0 text-left nb-surface border px-4 py-3 transition ${active ? 'shadow-nordic' : ''} ${active ? '' : 'hover:shadow-nordic'}`}
                    style={{ borderColor: active ? accent : undefined }}
                    data-nb-office-id={id}
                    data-nb-office-active={active ? 'true' : undefined}
                    data-nb-office-title={title}
                    data-nb-office-address={oAddress}
                    data-nb-office-note={oNote}
                    data-nb-office-phone={oPhone}
                    data-nb-office-email={oEmail}
                    data-nb-office-hours={oHours}
                    data-nb-office-map={oEmbed}
                    data-nb-office-open={oOpen}
                    data-nb-office-link={oLink?.href || ''}
                    data-nb-office-link-target={oLink?.target || ''}
                    data-nb-office-link-label={oLinkLabel}
                  >
                    <div className={`${skin.toneTitleClass} font-semibold`} style={{ ...(skin.titleStyle || {}), ...buildTextOverrideStyle(officeCardTitleOverrides) }}>{title}</div>
                    {addr ? (
                      <div className={`${skin.toneMutedClass} text-xs mt-1 line-clamp-2`} style={{ ...(skin.mutedStyle || {}), ...buildTextOverrideStyle(officeCardAddressOverrides) }}>
                        {addr}
                      </div>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}
        <div className="mt-8 flex flex-col gap-10 items-start lg:grid lg:grid-cols-2">
          <div>
            {infoPanel}
          </div>
          <div>{mapFrame}</div>
        </div>
      </div>
    </section>
  )
}
