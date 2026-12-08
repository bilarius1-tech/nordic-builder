import React from 'react'
import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react'
import type { VideoProvider } from '@/utils/videoEmbeds'
import { toSafeVideoEmbedSrc } from '@/utils/videoEmbeds'

export type VideoEmbedAttrs = {
  provider: VideoProvider
  url: string
  caption?: string
}

const VideoEmbedView: React.FC<{ node: any }> = ({ node }) => {
  const attrs = (node?.attrs || {}) as Partial<VideoEmbedAttrs>
  const provider = (attrs.provider as VideoProvider) || 'rutube'
  const url = String(attrs.url || '').trim()
  const caption = String(attrs.caption || '').trim()

  const r = toSafeVideoEmbedSrc(provider, url)
  const src = r.ok ? r.src : ''

  return (
    <NodeViewWrapper className="nb-video-embed my-5">
      <div className="rounded-xl border border-light-gray bg-white overflow-hidden">
        {src ? (
          <div className="w-full aspect-video bg-black">
            <iframe
              src={src}
              className="w-full h-full"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer"
              title={caption || 'Video'}
            />
          </div>
        ) : (
          <div className="p-3 text-sm text-red-700 bg-red-50">{r.ok ? 'Ошибка' : r.error}</div>
        )}
        {caption ? <div className="px-4 py-3 text-[13px] text-slate border-t border-light-gray">{caption}</div> : null}
      </div>
    </NodeViewWrapper>
  )
}

export const VideoEmbedExtension = Node.create({
  name: 'videoEmbed',

  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      provider: { default: 'rutube' },
      url: { default: '' },
      caption: { default: '' },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-nb-video-embed]' }]
  },

  renderHTML({ HTMLAttributes }) {
    // We store as a data-holder element. Actual iframe is rendered only in React (editor/public app).
    return ['div', mergeAttributes(HTMLAttributes, { 'data-nb-video-embed': '1' })]
  },

  addNodeView() {
    return ReactNodeViewRenderer(VideoEmbedView)
  },

  addCommands() {
    return {
      insertVideoEmbed:
        (attrs: VideoEmbedAttrs) =>
        ({ commands }: any) => {
          const provider = attrs.provider
          const url = String(attrs.url || '').trim()
          const caption = String(attrs.caption || '').trim()

          const r = toSafeVideoEmbedSrc(provider, url)
          if (!r.ok) return false

          return commands.insertContent({
            type: this.name,
            attrs: { provider, url, caption },
          })
        },
    } as any
  },
})
