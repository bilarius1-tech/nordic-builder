import { useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import toast from 'react-hot-toast'
import NbIcon from '@components/UI/NbIcon'
import { toSafeVideoEmbedFromAny } from '@/utils/videoEmbeds'
import { VideoEmbedExtension } from '@/tiptap/VideoEmbedExtension'

function escapeHtml(s: string) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function legacyTextToHtml(text: string): string {
  const raw = String(text || '').trim()
  if (!raw) return '<p></p>'
  const parts = raw
    .split(/\n{2,}/g)
    .map((p) => p.trim())
    .filter(Boolean)
  if (!parts.length) return '<p></p>'
  return parts
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br />')}</p>`)
    .join('')
}

type DevlogRichEditorProps = {
  valueDoc: any | null | undefined
  valueLegacyText?: string
  disabled?: boolean
  onChange: (next: { doc: any; plainText: string }) => void
}

export default function DevlogRichEditor({ valueDoc, valueLegacyText, disabled = false, onChange }: DevlogRichEditorProps) {
  const [linkUrl, setLinkUrl] = useState('')
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false)
  const [codeDraft, setCodeDraft] = useState('')
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false)
  const [videoDraft, setVideoDraft] = useState('')
  const [videoCaptionDraft, setVideoCaptionDraft] = useState('')
  const lastVideoPaste = useRef<{ sig: string; at: number }>({ sig: '', at: 0 })
  const lastEmitted = useRef<string>('')

  const initialContent = useMemo(() => {
    if (valueDoc && typeof valueDoc === 'object') return valueDoc
    return legacyTextToHtml(valueLegacyText || '')
  }, [valueDoc, valueLegacyText])

  const editor = useEditor({
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: true,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: {
          rel: 'nofollow noopener noreferrer',
          target: '_blank',
        },
      }),
      VideoEmbedExtension,
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class:
          'prose prose-sm max-w-none focus:outline-none min-h-[220px] p-4 border border-light-gray rounded-b-lg bg-white text-[14px]',
      },
      handlePaste: (_view, event) => {
        try {
          // Allow users to paste VK/RuTube/YouTube iframe or URL directly.
          const html = event.clipboardData?.getData('text/html') || ''
          const text = event.clipboardData?.getData('text/plain') || ''
          const probe = (html || text || '').trim()
          if (!probe) return false

          if (!/(vkvideo\.ru|vk\.com|rutube\.ru|youtu\.be|youtube\.com)/i.test(probe)) return false
          const r = toSafeVideoEmbedFromAny(probe)
          if (!r.ok) return false

          // Some browsers / IMEs may trigger paste handlers twice.
          const sig = `${r.provider}|${r.normalizedUrl}`
          const now = Date.now()
          if (lastVideoPaste.current.sig === sig && now - lastVideoPaste.current.at < 800) {
            try {
              event.preventDefault()
            } catch {
              // noop
            }
            return true
          }
          lastVideoPaste.current = { sig, at: now }

          const insert = (editor as any)?.commands?.insertVideoEmbed
          if (typeof insert !== 'function') return false

          try {
            event.preventDefault()
          } catch {
            // noop
          }

          const ok = insert({ provider: r.provider, url: r.normalizedUrl, caption: '' })
          if (!ok) return false
          try {
            editor.commands.createParagraphNear()
          } catch {
            // noop
          }
          return true
        } catch {
          return false
        }
      },
    },
    onUpdate({ editor }) {
      const doc = editor.getJSON()
      const plainText = editor.getText() || ''
      const key = JSON.stringify(doc)
      if (key === lastEmitted.current) return
      lastEmitted.current = key
      onChange({ doc, plainText })
    },
  })

  useEffect(() => {
    if (!editor) return

    // Avoid heavy resets while typing.
    if (valueDoc && typeof valueDoc === 'object') {
      const current = editor.getJSON()
      const a = JSON.stringify(current)
      const b = JSON.stringify(valueDoc)
      if (a !== b) editor.commands.setContent(valueDoc, { emitUpdate: false })
      return
    }
  }, [editor, valueDoc])

  const btn = (active: boolean) =>
    `px-2 py-1 text-[12px] border rounded-md bg-white hover:bg-snow ${active ? 'border-slate/40 bg-snow' : 'border-light-gray'}`

  const can = (name: 'bold' | 'italic' | 'underline' | 'bulletList' | 'orderedList' | 'blockquote' | 'code' | 'codeBlock' | 'heading') => {
    if (!editor) return false
    const chain = editor.can().chain().focus()
    if (name === 'bold') return chain.toggleBold().run()
    if (name === 'italic') return chain.toggleItalic().run()
    if (name === 'underline') return chain.toggleUnderline().run()
    if (name === 'bulletList') return chain.toggleBulletList().run()
    if (name === 'orderedList') return chain.toggleOrderedList().run()
    if (name === 'blockquote') return chain.toggleBlockquote().run()
    if (name === 'code') return chain.toggleCode().run()
    if (name === 'codeBlock') return chain.toggleCodeBlock().run()
    if (name === 'heading') return chain.toggleHeading({ level: 2 }).run()
    return false
  }

  const toggle = (name: 'bold' | 'italic' | 'underline' | 'bulletList' | 'orderedList' | 'blockquote' | 'code' | 'codeBlock' | 'heading') => {
    if (!editor) return
    const chain = editor.chain().focus()
    if (name === 'bold') chain.toggleBold().run()
    if (name === 'italic') chain.toggleItalic().run()
    if (name === 'underline') chain.toggleUnderline().run()
    if (name === 'bulletList') chain.toggleBulletList().run()
    if (name === 'orderedList') chain.toggleOrderedList().run()
    if (name === 'blockquote') chain.toggleBlockquote().run()
    if (name === 'code') chain.toggleCode().run()
    if (name === 'codeBlock') chain.toggleCodeBlock().run()
    if (name === 'heading') chain.toggleHeading({ level: 2 }).run()
  }

  const isActive = (name: 'bold' | 'italic' | 'underline' | 'bulletList' | 'orderedList' | 'blockquote' | 'code' | 'codeBlock' | 'heading') => {
    if (!editor) return false
    switch (name) {
      case 'bold':
        return editor.isActive('bold')
      case 'italic':
        return editor.isActive('italic')
      case 'underline':
        return editor.isActive('underline')
      case 'bulletList':
        return editor.isActive('bulletList')
      case 'orderedList':
        return editor.isActive('orderedList')
      case 'blockquote':
        return editor.isActive('blockquote')
      case 'code':
        return editor.isActive('code')
      case 'codeBlock':
        return editor.isActive('codeBlock')
      case 'heading':
        return editor.isActive('heading', { level: 2 })
    }
  }

  const applyLink = () => {
    if (!editor) return
    const url = linkUrl.trim()
    if (!url) {
      editor.chain().focus().unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  const insertVideoFromModal = () => {
    if (!editor) return
    const input = String(videoDraft || '').trim()
    if (!input) {
      toast.error('Вставьте ссылку или iframe')
      return
    }

    const r = toSafeVideoEmbedFromAny(input)
    if (!r.ok) {
      toast.error(r.error)
      return
    }

    const insert = (editor as any)?.commands?.insertVideoEmbed
    if (typeof insert !== 'function') {
      toast.error('Команда вставки видео недоступна')
      return
    }

    const ok = insert({ provider: r.provider, url: r.normalizedUrl, caption: String(videoCaptionDraft || '').trim() })
    if (!ok) {
      toast.error('Не удалось вставить видео (проверьте ссылку)')
      return
    }

    try {
      editor.commands.createParagraphNear()
    } catch {
      // noop
    }

    setIsVideoModalOpen(false)
    setVideoDraft('')
    setVideoCaptionDraft('')
  }

  const insertCodeBlockFromModal = () => {
    if (!editor) return
    const text = String(codeDraft || '')
    if (!text.trim()) {
      toast.error('Вставьте текст кода')
      return
    }
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'codeBlock',
        content: [{ type: 'text', text }],
      })
      .run()

    // Make it easier to continue typing after a big code block.
    try {
      editor.commands.createParagraphNear()
    } catch {
      // noop
    }

    setIsCodeModalOpen(false)
    setCodeDraft('')
  }

  if (!editor) return <div className="border border-light-gray rounded-lg bg-white p-3 text-sm text-slate">Загрузка редактора…</div>

  return (
    <div className={disabled ? 'opacity-80' : ''}>
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 border border-light-gray rounded-t-lg bg-snow">
        <button type="button" disabled={disabled || !can('heading')} onClick={() => toggle('heading')} className={btn(isActive('heading'))}>
          H2
        </button>
        <button type="button" disabled={disabled || !can('bold')} onClick={() => toggle('bold')} className={btn(isActive('bold'))}>
          B
        </button>
        <button type="button" disabled={disabled || !can('italic')} onClick={() => toggle('italic')} className={btn(isActive('italic'))}>
          I
        </button>
        <button type="button" disabled={disabled || !can('underline')} onClick={() => toggle('underline')} className={btn(isActive('underline'))}>
          U
        </button>
        <button type="button" disabled={disabled || !can('bulletList')} onClick={() => toggle('bulletList')} className={btn(isActive('bulletList'))}>
          •
        </button>
        <button type="button" disabled={disabled || !can('orderedList')} onClick={() => toggle('orderedList')} className={btn(isActive('orderedList'))}>
          1.
        </button>
        <button type="button" disabled={disabled || !can('blockquote')} onClick={() => toggle('blockquote')} className={btn(isActive('blockquote'))}>
          “ ”
        </button>
        <button type="button" disabled={disabled || !can('code')} onClick={() => toggle('code')} className={btn(isActive('code'))}>
          {'</>'}
        </button>
        <button type="button" disabled={disabled || !can('codeBlock')} onClick={() => toggle('codeBlock')} className={btn(isActive('codeBlock'))}>
          Code
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setIsCodeModalOpen(true)
            setCodeDraft('')
          }}
          className={btn(false)}
          title="Откроет окно для вставки кода большим блоком"
        >
          + Код
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setIsVideoModalOpen(true)
            setVideoDraft('')
            setVideoCaptionDraft('')
          }}
          className={btn(false)}
          title="Откроет окно для вставки видео"
        >
          + Видео
        </button>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:ml-2">
          <input
            disabled={disabled}
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="Ссылка: https://..."
            className={`w-full sm:w-[260px] px-2 py-1 text-[12px] border border-light-gray rounded-md bg-white ${
              disabled ? 'opacity-60 cursor-not-allowed' : ''
            }`}
          />
          <button type="button" disabled={disabled} onClick={applyLink} className={btn(false)}>
            Link
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              editor.chain().focus().unsetLink().run()
            }}
            className={btn(false)}
          >
            Unlink
          </button>

          <div className="text-[11px] text-slate hidden sm:block">
            Можно просто вставить ссылку VK/RuTube/YouTube в редактор — она превратится в видео.
          </div>
        </div>
      </div>

      {isCodeModalOpen ? (
        <div className="nb-adminModalOverlay" role="dialog" aria-modal="true" aria-label="Вставка кода">
          <div
            className="nb-adminModalBackdrop"
            onClick={() => {
              setIsCodeModalOpen(false)
            }}
          />
          <div className="nb-adminModalPanel card" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-4">
              <div className="text-sm font-semibold">Вставить код</div>
              <button type="button" className="btn btn-secondary" onClick={() => setIsCodeModalOpen(false)} aria-label="Закрыть">
                <NbIcon icon="x" size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 text-xs" style={{ color: '#646970' }}>
              Вставьте код в поле ниже — будет добавлен как Code Block.
            </div>

            <textarea
              className="mt-3 w-full px-3 py-2 border rounded text-sm min-h-[220px] font-mono"
              value={codeDraft}
              onChange={(e) => setCodeDraft(e.target.value)}
              placeholder={`например:\nconst x = 1\nconsole.log(x)`}
            />

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={insertCodeBlockFromModal}>
                Вставить
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setIsCodeModalOpen(false)}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isVideoModalOpen ? (
        <div className="nb-adminModalOverlay" role="dialog" aria-modal="true" aria-label="Вставка видео">
          <div
            className="nb-adminModalBackdrop"
            onClick={() => {
              setIsVideoModalOpen(false)
            }}
          />
          <div className="nb-adminModalPanel card" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-4">
              <div className="text-sm font-semibold">Вставить видео</div>
              <button type="button" className="btn btn-secondary" onClick={() => setIsVideoModalOpen(false)} aria-label="Закрыть">
                <NbIcon icon="x" size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 text-xs" style={{ color: '#646970' }}>
              Поддерживается VK, RuTube и YouTube. Можно вставить ссылку или целиком iframe (мы возьмём src).
            </div>

            <input
              className="mt-3 w-full px-3 py-2 border rounded text-sm"
              value={videoDraft}
              onChange={(e) => setVideoDraft(e.target.value)}
              placeholder="https://vkvideo.ru/video-... или https://rutube.ru/video/... или https://youtu.be/..."
              autoFocus
            />

            <input
              className="mt-2 w-full px-3 py-2 border rounded text-sm"
              value={videoCaptionDraft}
              onChange={(e) => setVideoCaptionDraft(e.target.value)}
              placeholder="Подпись (опционально)"
            />

            {(() => {
              const input = String(videoDraft || '').trim()
              if (!input) return null
              const r = toSafeVideoEmbedFromAny(input)
              if (!r.ok) return <div className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3">{r.error}</div>
              return (
                <div className="mt-3 rounded-xl border border-light-gray overflow-hidden bg-black">
                  <div className="w-full aspect-video">
                    <iframe
                      src={r.src}
                      className="w-full h-full"
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      title="Video preview"
                    />
                  </div>
                </div>
              )
            })()}

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={insertVideoFromModal}>
                Вставить
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setIsVideoModalOpen(false)}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <EditorContent editor={editor} />

      <div className="mt-2 text-[11px] text-slate">
        Контент хранится как JSON (TipTap). Видео вставляется только по whitelisted URL (VK/RuTube/YouTube).
      </div>
    </div>
  )
}
