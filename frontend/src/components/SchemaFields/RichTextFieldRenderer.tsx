import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import type { SchemaField } from '@/types'
import { ensureRichTextHtml, sanitizeRichTextHtml } from '@/utils/richText'

interface RichTextFieldRendererProps {
  field: SchemaField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

const presetButtons = [
  { label: 'B', action: 'bold' as const },
  { label: 'I', action: 'italic' as const },
  { label: 'U', action: 'underline' as const },
  { label: '•', action: 'bulletList' as const },
  { label: '1.', action: 'orderedList' as const },
] as const

export const RichTextFieldRenderer: React.FC<RichTextFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
}) => {
  const [linkUrl, setLinkUrl] = useState('')
  const lastEmitted = useRef<string>('')

  const initialHtml = useMemo(() => ensureRichTextHtml(value || field.default || ''), [value, field.default])

  const editor = useEditor({
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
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
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class:
          'nb-richtext prose prose-sm max-w-none focus:outline-none min-h-[140px] p-3 border border-light-gray rounded-lg bg-white text-[13px]',
      },
      handlePaste(_view, event) {
        // Force paste as plain text (no Word styles)
        const text = event.clipboardData?.getData('text/plain')
        if (typeof text === 'string') {
          event.preventDefault()
          const safe = ensureRichTextHtml(text)
          // Insert as paragraphs
          editor?.commands.insertContent(safe)
          return true
        }
        return false
      },
    },
    onUpdate({ editor }) {
      const html = sanitizeRichTextHtml(editor.getHTML())
      if (html === lastEmitted.current) return
      lastEmitted.current = html
      onChange(html)
    },
  })

  useEffect(() => {
    if (!editor) return
    const next = ensureRichTextHtml(value || '')
    // Avoid resetting while typing.
    if (next && next !== sanitizeRichTextHtml(editor.getHTML())) {
      editor.commands.setContent(next, { emitUpdate: false })
    }
  }, [editor, value])

  const can = (name: 'bold' | 'italic' | 'underline' | 'bulletList' | 'orderedList') => {
    if (!editor) return false
    switch (name) {
      case 'bold':
        return editor.can().toggleBold()
      case 'italic':
        return editor.can().toggleItalic()
      case 'underline':
        return editor.can().toggleUnderline()
      case 'bulletList':
        return editor.can().toggleBulletList()
      case 'orderedList':
        return editor.can().toggleOrderedList()
    }
  }

  const isActive = (name: 'bold' | 'italic' | 'underline' | 'bulletList' | 'orderedList') => {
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
    }
  }

  const toggle = (name: 'bold' | 'italic' | 'underline' | 'bulletList' | 'orderedList') => {
    if (!editor) return
    const chain = editor.chain().focus()
    if (name === 'bold') chain.toggleBold().run()
    if (name === 'italic') chain.toggleItalic().run()
    if (name === 'underline') chain.toggleUnderline().run()
    if (name === 'bulletList') chain.toggleBulletList().run()
    if (name === 'orderedList') chain.toggleOrderedList().run()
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

  return (
    <div>
      <label className="block text-[12px] font-medium text-slate mb-1">{field.label}</label>

      <div className="mb-2 flex flex-wrap items-center gap-2">
        {presetButtons.map((b) => (
          <button
            key={b.action}
            type="button"
            disabled={disabled || !can(b.action)}
            onClick={() => toggle(b.action)}
            className={`px-2 py-1 text-[12px] border rounded-md bg-white ${
              disabled ? 'opacity-60 cursor-not-allowed' : 'hover:bg-snow'
            } ${
              isActive(b.action) ? 'bg-snow border-slate/30' : 'border-light-gray'
            }`}
          >
            {b.label}
          </button>
        ))}

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:ml-2">
          <input
            disabled={disabled}
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://... или /path"
            className={`w-full sm:w-[220px] px-2 py-1 text-[12px] border border-light-gray rounded-md bg-white ${
              disabled ? 'opacity-60 cursor-not-allowed' : ''
            }`}
          />
          <button
            type="button"
            disabled={disabled || !editor}
            onClick={applyLink}
            className={`px-2 py-1 text-[12px] border rounded-md bg-white ${
              disabled ? 'opacity-60 cursor-not-allowed' : 'hover:bg-snow'
            }`}
          >
            Link
          </button>
          <button
            type="button"
            disabled={disabled || !editor}
            onClick={() => {
              if (!editor) return
              editor.chain().focus().unsetLink().run()
            }}
            className={`px-2 py-1 text-[12px] border rounded-md bg-white ${
              disabled ? 'opacity-60 cursor-not-allowed' : 'hover:bg-snow'
            }`}
          >
            Unlink
          </button>
        </div>
      </div>

      <div className={disabled ? 'opacity-70' : ''}>
        <EditorContent editor={editor} />
      </div>

      {field.description && <p className="mt-1 text-xs text-gray-500">{field.description}</p>}
      <p className="mt-1 text-[11px] text-gray-500">
        Вставка очищается до простого текста (без Word-стилей). Разрешены: жирный/курсив/подчёркнутый, ссылки, списки.
      </p>
    </div>
  )
}
