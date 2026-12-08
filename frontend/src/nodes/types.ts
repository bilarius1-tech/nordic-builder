import type { CSSProperties } from 'react'

export type NbNode =
  | NbSectionNode
  | NbContainerNode
  | NbStackNode
  | NbGridNode
  | NbTextNode
  | NbButtonNode
  | NbMediaNode
  | NbListNode
  | NbDividerNode
  | NbCardNode

export type NbNodeOrList = NbNode | NbNode[]

export type NbAlign = 'start' | 'center' | 'end' | 'stretch'
export type NbJustify = 'start' | 'center' | 'end' | 'between'

export type NbTextVariant = 'heading' | 'subheading' | 'text' | 'kicker'

export type NbBind =
  | {
      kind: 'data'
      /**
       * MVP: поддерживаем только top-level ключи (без вложенных путей).
       * Например: 'title', 'subtitle', 'kicker'.
       */
      key: string
    }

export type NbBaseNode = {
  id?: string
  /**
   * Ключ element overrides для клика в редакторе.
   * Например: 'title', 'subtitle', 'primaryButton'.
   */
  overrideKey?: string
  className?: string
  style?: CSSProperties
  /**
   * Доп. css vars: { '--nb-font-size': 'clamp(...)', '--button-scale': 0.95 }
   */
  vars?: Record<string, string | number | undefined>
}

export type NbSectionNode = NbBaseNode & {
  type: 'Section'
  anchor?: string
  children: NbNode[]
}

export type NbContainerNode = NbBaseNode & {
  type: 'Container'
  maxWidth?: number | string
  children: NbNode[]
}

export type NbStackNode = NbBaseNode & {
  type: 'Stack'
  direction?: 'vertical' | 'horizontal'
  gap?: number
  align?: NbAlign
  justify?: NbJustify
  wrap?: boolean
  children: NbNode[]
}

export type NbGridNode = NbBaseNode & {
  type: 'Grid'
  columns?: number
  gap?: number
  children: NbNode[]
}

export type NbTextNode = NbBaseNode & {
  type: 'Text'
  as?: 'div' | 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  variant?: NbTextVariant

  /**
   * Editor-only effect: печатающий текст.
   * В export-режиме всегда выводится полный текст (без анимации).
   */
  typing?: {
    enabled?: boolean
    speedMs?: number
    startDelayMs?: number
    cursor?: boolean
    cursorChar?: string
    loop?: boolean
  }

  /**
   * Простое выделение (акцент) подстроки.
   * Пример: { query: 'инновации', color: 'var(--color-primary)' }
   */
  highlight?: {
    query: string
    color?: string
    backgroundColor?: string
  }

  /**
   * Если true — отключаем inline-edit для этого текста.
   * Полезно для typing-эффекта, чтобы не конфликтовать с contentEditable.
   */
  disableInlineEdit?: boolean
  text?: string
  multiline?: boolean
  bind?: NbBind
  /**
   * Пишется в --nb-font-size (px/clamp/...) и далее масштабируется глобальной темой.
   */
  fontSize?: number | string

  /**
   * Простая подсветка части текста (в рендере, не во время inline-редактирования).
   */
  accent?: {
    text: string
    className?: string
    style?: CSSProperties
  }
}

export type NbButtonNode = NbBaseNode & {
  type: 'Button'
  label?: string
  href?: string
  target?: '_self' | '_blank'
  rel?: string
  variant?: 'primary' | 'secondary' | 'ghost'
  bind?: NbBind
}

export type NbMediaNode = NbBaseNode & {
  type: 'Media'
  kind: 'image' | 'video'
  src?: string
  alt?: string
  loading?: 'lazy' | 'eager'
}

export type NbListNode = NbBaseNode & {
  type: 'List'
  ordered?: boolean
  items: Array<string | NbNode>
}

export type NbDividerNode = NbBaseNode & {
  type: 'Divider'
}

export type NbCardNode = NbBaseNode & {
  type: 'Card'
  children: NbNode[]
}
