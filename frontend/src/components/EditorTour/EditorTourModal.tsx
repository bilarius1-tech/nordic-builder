import { useEffect } from 'react'
import NbIcon from '@components/UI/NbIcon'

interface EditorTourModalProps {
  isOpen: boolean
  stepIndex: number
  onClose: () => void
  onNext: () => void
  onBack: () => void
  onFinish: () => void
}

const MAX_SUPPORT_URL =
  'https://max.ru/join/EmVxaadn5GxQNTErVmbyRKcQAZDNHjEhxcPQqSTR9wA'
const TELEGRAM_SUPPORT_URL = 'https://t.me/nordic_builders'

const STEPS = [
  {
    title: 'Добавление блоков',
    body: (
      <>
        <p className="text-slate">
          Добавляйте блоки кнопкой <span className="font-semibold text-night">+</span>{' '}
          на холсте. На мобильном удобнее пользоваться плавающей кнопкой{' '}
          <span className="font-semibold text-night">«+»</span> внизу экрана.
        </p>
      </>
    ),
  },
  {
    title: 'Настройки блока',
    body: (
      <>
        <p className="text-slate">
          Нажмите на блок на холсте — справа откроются настройки.
        </p>
        <p className="mt-3 text-slate">
          На мобильном панель настроек по умолчанию скрыта — открывается кнопкой{' '}
          <span className="font-semibold text-night">«ползунки»</span> в верхней панели.
        </p>
      </>
    ),
  },
  {
    title: 'Страницы проекта',
    body: (
      <>
        <p className="text-slate">
          Проект может быть многостраничным. Откройте список страниц через кнопку{' '}
          <span className="font-semibold text-night">«Страницы»</span>.
        </p>
      </>
    ),
  },
  {
    title: 'Экспорт ZIP',
    body: (
      <>
        <p className="text-slate">
          Когда всё готово — нажмите <span className="font-semibold text-night">«Экспорт»</span>.
          Вы получите ZIP с файлами сайта для размещения на своём хостинге.
        </p>
      </>
    ),
  },
  {
    title: 'Готово. Поддержка',
    body: (
      <>
        <p className="text-slate">
          Если что-то непонятно — напишите в поддержку, поможем.
        </p>
        <div className="mt-4 grid sm:grid-cols-2 gap-3">
          <a
            href={MAX_SUPPORT_URL}
            target="_blank"
            rel="noreferrer"
            className="card hover:border-pine/30 transition flex items-center gap-3"
          >
            <img src="/max-messenger-sign-logo.svg" alt="MAX" className="w-8 h-8" />
            <div>
              <div className="font-semibold text-night">MAX</div>
              <div className="text-xs text-slate">Написать в поддержку</div>
            </div>
          </a>
          <a
            href={TELEGRAM_SUPPORT_URL}
            target="_blank"
            rel="noreferrer"
            className="card hover:border-pine/30 transition flex items-center gap-3"
          >
            <img src="/telegram.svg" alt="Telegram" className="w-8 h-8" />
            <div>
              <div className="font-semibold text-night">Telegram</div>
              <div className="text-xs text-slate">@nordic_builders</div>
            </div>
          </a>
        </div>
      </>
    ),
  },
]

export default function EditorTourModal({
  isOpen,
  stepIndex,
  onClose,
  onNext,
  onBack,
  onFinish,
}: EditorTourModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const safeIndex = Math.max(0, Math.min(STEPS.length - 1, stepIndex))
  const step = STEPS[safeIndex]
  const isLast = safeIndex === STEPS.length - 1

  return (
    <div className="fixed inset-0 z-[120000] flex items-center justify-center bg-night/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-nordic-lg w-full max-w-2xl overflow-hidden max-h-[calc(100vh-32px)] flex flex-col">
        <div className="px-5 py-4 border-b border-light-gray flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate">Тур по редактору</div>
            <div className="text-lg font-heading font-bold text-night">{step.title}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate hover:text-night transition"
            aria-label="Закрыть"
            title="Закрыть"
          >
            <NbIcon icon="x" size={20} />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-5 flex-1 overflow-y-auto">
          {step.body}
        </div>

        <div className="px-4 sm:px-5 py-4 border-t border-light-gray bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap" aria-label="Прогресс тура">
              {STEPS.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2 w-2 rounded-full ${idx === safeIndex ? 'bg-pine' : 'bg-light-gray'}`}
                />
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="btn btn-secondary w-full sm:w-auto"
                disabled={safeIndex === 0}
              >
                Назад
              </button>

              {isLast ? (
                <button type="button" onClick={onFinish} className="btn btn-primary w-full sm:w-auto">
                  Понятно
                </button>
              ) : (
                <button type="button" onClick={onNext} className="btn btn-primary w-full sm:w-auto">
                  Дальше
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="btn btn-secondary w-full sm:w-auto sm:ml-2"
              >
                Пропустить
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
