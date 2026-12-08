import { useLocation } from 'react-router-dom'

type SupportChatButtonsProps = {
  maxUrl: string
  telegramUrl: string
  maxIconSrc: string
  telegramIconSrc: string
}

export default function SupportChatButtons({ maxUrl, telegramUrl, maxIconSrc, telegramIconSrc }: SupportChatButtonsProps) {
  const { pathname } = useLocation()

  // Requested: show everywhere except editor.
  if (pathname === '/editor' || pathname.startsWith('/editor/')) return null

  return (
    <div className="fixed right-4 bottom-4 z-[60] flex flex-col gap-2">
      <a
        href={maxUrl}
        target="_blank"
        rel="noreferrer"
        className="group w-12 h-12 md:w-14 md:h-14 rounded-full bg-white border border-light-gray shadow-lg flex items-center justify-center hover:shadow-xl hover:-translate-y-[1px] transition"
        aria-label="Написать в поддержку (MAX)"
        title="Поддержка (MAX)"
      >
        <img src={maxIconSrc} alt="MAX" className="w-7 h-7 md:w-8 md:h-8" />
        <span className="sr-only">Поддержка (MAX)</span>
      </a>

      <a
        href={telegramUrl}
        target="_blank"
        rel="noreferrer"
        className="group w-12 h-12 md:w-14 md:h-14 rounded-full bg-white border border-light-gray shadow-lg flex items-center justify-center hover:shadow-xl hover:-translate-y-[1px] transition"
        aria-label="Написать в поддержку (Telegram)"
        title="Поддержка (Telegram)"
      >
        <img src={telegramIconSrc} alt="Telegram" className="w-7 h-7 md:w-8 md:h-8" />
        <span className="sr-only">Поддержка (Telegram)</span>
      </a>
    </div>
  )
}
