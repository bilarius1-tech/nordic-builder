import { useEffect, useMemo } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import { VideoEmbedExtension } from '@/tiptap/VideoEmbedExtension'

function splitParagraphs(text: string) {
  return String(text || '')
    .split(/\n{2,}/g)
    .map((p) => p.trim())
    .filter(Boolean)
}

type DevlogContentProps = {
  doc?: any | null
  legacyText?: string | null
}

export default function DevlogContent({ doc, legacyText }: DevlogContentProps) {
  const hasDoc = !!doc && typeof doc === 'object'

  const content = useMemo(() => {
    if (hasDoc) return doc
    return null
  }, [hasDoc, doc])

  const editor = useEditor(
    {
      editable: false,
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
      content: content || '<p></p>',
      editorProps: {
        attributes: {
          class: 'prose prose-sm max-w-none text-night',
        },
      },
    },
    [content]
  )

  useEffect(() => {
    if (!editor) return
    if (!hasDoc) return
    editor.commands.setContent(doc, { emitUpdate: false })
  }, [editor, hasDoc, doc])

  if (hasDoc && editor) return <EditorContent editor={editor} />

  // Fallback: legacy plain-text
  return (
    <div className="space-y-4 text-night leading-relaxed">
      {splitParagraphs(String(legacyText || '')).map((p, idx) => (
        <p key={idx} className="text-[15px] text-night">
          {p}
        </p>
      ))}
    </div>
  )
}
