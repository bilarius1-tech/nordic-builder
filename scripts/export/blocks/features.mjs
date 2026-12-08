/**
 * Экспортёры для blocks категории Features
 */

import { registerExporter } from '../registry.mjs'
import { escapeHtml, computeTextBlockSkin } from '../utils.mjs'
import { getLayoutValues } from './hero.mjs'

function renderSearchSmart01(block) {
  const d = block?.data || {}
  const layout = getLayoutValues(block?.layout)
  const { background, tone, textColor, mutedTextColor } = computeTextBlockSkin(d)

  const toneTitleClass = tone === 'light' ? 'text-white' : 'text-night'
  const toneMutedClass = tone === 'light' ? 'text-white/80' : 'text-slate'
  const titleStyle = textColor ? `color:${escapeHtml(textColor)};` : ''
  const mutedStyle = mutedTextColor
    ? `color:${escapeHtml(mutedTextColor)};`
    : (textColor ? `color:${escapeHtml(textColor)};opacity:0.85;` : '')

  const title = escapeHtml(String(d.title || ''))
  const subtitle = escapeHtml(String(d.subtitle || ''))
  const placeholder = escapeHtml(String(d.placeholder || 'Поиск…'))

  const mode = escapeHtml(String(d.mode || 'global'))
  const minQueryLength = escapeHtml(String(d.minQueryLength ?? 2))
  const maxResults = escapeHtml(String(d.maxResults ?? 8))
  const showSnippets = d.showSnippets !== false ? '1' : '0'

  const indexUrl = escapeHtml(String(d.indexUrl || '/search-index.json'))
  const serverUrl = escapeHtml(String(d.serverUrl || ''))

  const highlightColor = escapeHtml(String(d.highlightColor || '#FFF3A0'))
  const emptyText = escapeHtml(String(d.emptyText || 'Введите запрос для поиска.'))
  const loadingText = escapeHtml(String(d.loadingText || 'Ищу…'))
  const noResultsText = escapeHtml(String(d.noResultsText || 'Ничего не найдено.'))

  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  const sectionStyle = `padding-top:${layout.paddingTop}px;padding-right:${layout.paddingRight}px;padding-bottom:${layout.paddingBottom}px;padding-left:${layout.paddingLeft}px;${background !== 'transparent' ? `background:${escapeHtml(background)};` : ''}`

  return `
<section${anchorAttr} style="${sectionStyle}">
  <div class="mx-auto" style="max-width:${escapeHtml(layout.contentWidth)}">
    <div class="mx-auto" style="max-width:820px;">
      ${title ? `<h2 class="${toneTitleClass} text-3xl font-semibold" style="${titleStyle}">${title}</h2>` : ''}
      ${subtitle ? `<div class="${toneMutedClass} mt-3" style="${mutedStyle}">${subtitle}</div>` : ''}

      <div class="mt-6" data-nb-search-block="1"
        data-nb-search-mode="${mode}"
        data-nb-search-min="${minQueryLength}"
        data-nb-search-max="${maxResults}"
        data-nb-search-snippets="${showSnippets}"
        data-nb-search-index="${indexUrl}"
        data-nb-search-server="${serverUrl}"
        data-nb-search-highlight="${highlightColor}"
        data-nb-search-empty="${emptyText}"
        data-nb-search-loading="${loadingText}"
        data-nb-search-none="${noResultsText}"
      >
        <div class="relative">
          <input type="search" data-nb-search-input="1" placeholder="${placeholder}" class="w-full h-12 px-4 pr-10 rounded-xl border border-light-gray bg-white/90 text-night" />
          <button type="button" data-nb-search-clear="1" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate" style="display:none;">
            <i class="fas fa-times-circle"></i>
          </button>
        </div>
        <div class="mt-4 text-xs text-slate" data-nb-search-status="1">${emptyText}</div>
        <div class="mt-4 space-y-3" data-nb-search-results="1"></div>
      </div>
    </div>
  </div>
</section>`.trim()
}

registerExporter('search-smart-01', renderSearchSmart01)

console.log('✓ Features exporters registered (1 block)')
