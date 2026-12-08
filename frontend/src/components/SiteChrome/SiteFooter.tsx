import { Link } from 'react-router-dom'
import SeoFooterLinks from './SeoFooterLinks'

type SiteFooterProps = {
  onOpenPolicy?: () => void
}

export default function SiteFooter({ onOpenPolicy }: SiteFooterProps) {
  return (
    <footer className="py-12 px-6 bg-night text-white">
      <div className="container mx-auto text-center">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/help"
            className="text-mist hover:text-white transition underline-offset-4 hover:underline"
          >
            Справка
          </Link>
          <span className="text-mist hidden sm:inline">•</span>
          <Link
            to="/docs"
            className="text-mist hover:text-white transition underline-offset-4 hover:underline"
          >
            Документация
          </Link>
          <span className="text-mist hidden sm:inline">•</span>
          <Link
            to="/blog"
            className="text-mist hover:text-white transition underline-offset-4 hover:underline"
          >
            Блог
          </Link>
          <span className="text-mist hidden sm:inline">•</span>
          <Link
            to="/karta-saita"
            className="text-mist hover:text-white transition underline-offset-4 hover:underline"
          >
            Карта сайта
          </Link>
          <span className="text-mist hidden sm:inline">•</span>
          {onOpenPolicy ? (
            <button
              type="button"
              className="text-mist hover:text-white transition underline-offset-4 hover:underline"
              onClick={onOpenPolicy}
            >
              Политика обработки персональных данных
            </button>
          ) : (
            <Link
              to="/poll"
              className="text-mist hover:text-white transition underline-offset-4 hover:underline"
            >
              Политика обработки персональных данных
            </Link>
          )}
        </div>

        <p className="mt-4 text-mist">© 2026 Nordic Builder.</p>

        <SeoFooterLinks />
      </div>
    </footer>
  )
}
