import { Link, useLocation } from 'react-router-dom'
import { useMemo } from 'react'
import NbIcon from '@components/UI/NbIcon'
import HelpLayout from '@components/HelpCenter/HelpLayout'
import InfoCard from '@components/HelpCenter/InfoCard'
import { filterHelpArticles, HELP_TAGS } from '@components/HelpCenter/helpCenterArticles'

export default function HelpIndexPage() {
  const location = useLocation()

  const selectedTag = useMemo(() => {
    const params = new URLSearchParams(location.search)
    const raw = String(params.get('tag') || '').trim()
    if (!raw) return null
    return HELP_TAGS.includes(raw) ? raw : null
  }, [location.search])

  const tagResults = useMemo(() => {
    if (!selectedTag) return []
    return filterHelpArticles({ query: '', tag: selectedTag }).filter((a) => a.path !== '/help')
  }, [selectedTag])

  return (
    <HelpLayout title="Справочный центр">
      <p>
        Здесь собраны короткие объяснения «как это устроено» и «почему сделано именно так».
        Используйте поиск и теги слева, чтобы быстро перейти к нужной теме.
      </p>

      {selectedTag ? (
        <InfoCard tone="important" title={`Фильтр: #${selectedTag}`}>
          Показаны статьи по выбранному тегу.{' '}
          <Link to="/help" className="text-wood font-semibold hover:underline">
            Сбросить
          </Link>
        </InfoCard>
      ) : null}

      {selectedTag ? (
        <>
          <h2>Статьи по тегу</h2>
          {tagResults.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tagResults.map((a) => (
                <Link
                  key={a.id}
                  to={`${a.path}?tag=${encodeURIComponent(selectedTag)}`}
                  className="rounded-2xl border border-border bg-muted/20 p-4 hover:bg-muted/30 transition"
                >
                  <div className="flex items-center gap-2">
                    <NbIcon icon={a.icon} size={18} className="text-muted-foreground" />
                    <div className="text-sm font-semibold text-foreground">{a.title}</div>
                  </div>
                  <div className="mt-2 text-sm text-muted-foreground leading-relaxed">{a.description}</div>
                  <div className="mt-3 text-xs text-muted-foreground">Открыть →</div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">Пока нет статей с этим тегом.</div>
          )}
        </>
      ) : null}

      {!selectedTag ? (
        <>
          <h2>С чего начать</h2>
          <ul>
            <li>
              Если вы впервые собираете сайт — начните с{' '}
              <Link to="/help/quick-start" className="text-wood font-semibold hover:underline">
                «Быстрого старта»
              </Link>
              : там короткий сценарий, который доводит до публикации.
            </li>
            <li>
              Начните с{' '}
              <Link to="/help/philosophy" className="text-wood font-semibold hover:underline">
                «Философии»
              </Link>
              , чтобы понять логику работы конструктора.
            </li>
            <li>
              Затем откройте{' '}
              <Link to="/help/architecture" className="text-wood font-semibold hover:underline">
                «Архитектуру»
              </Link>
              , если важны экспорт, скорость и SEO.
            </li>
          </ul>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/help/quick-start"
              className="rounded-2xl border border-border bg-muted/20 p-4 hover:bg-muted/30 transition"
            >
              <div className="flex items-center gap-2">
                <NbIcon icon="lucide:rocket" size={18} className="text-muted-foreground" />
                <div className="text-sm font-semibold text-foreground">Быстрый старт</div>
              </div>
              <div className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Сценарий для новичка: собрать мини‑сайт и не забыть про экспорт и базовое SEO.
              </div>
              <div className="mt-3 text-xs text-muted-foreground">Открыть →</div>
            </Link>

            <Link
              to="/help/philosophy"
              className="rounded-2xl border border-border bg-muted/20 p-4 hover:bg-muted/30 transition"
            >
              <div className="flex items-center gap-2">
                <NbIcon icon="lucide:brain" size={18} className="text-muted-foreground" />
                <div className="text-sm font-semibold text-foreground">Философия</div>
              </div>
              <div className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Простая модель: «дизайн сначала, контент всегда рядом», а стили — как пульт управления.
              </div>
              <div className="mt-3 text-xs text-muted-foreground">Открыть →</div>
            </Link>

            <Link
              to="/help/architecture"
              className="rounded-2xl border border-border bg-muted/20 p-4 hover:bg-muted/30 transition"
            >
              <div className="flex items-center gap-2">
                <NbIcon icon="lucide:settings" size={18} className="text-muted-foreground" />
                <div className="text-sm font-semibold text-foreground">Архитектура</div>
              </div>
              <div className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Почему экспорт — статический сайт, как это влияет на скорость, SEO и предсказуемость.
              </div>
              <div className="mt-3 text-xs text-muted-foreground">Открыть →</div>
            </Link>
          </div>

          <InfoCard tone="tip" title="Как читать справку">
            Начните с «Философии», если вы только знакомитесь с редактором.
            Если вы думаете про публикацию/экспорт/SEO — переходите в «Архитектуру».
          </InfoCard>
        </>
      ) : null}
    </HelpLayout>
  )
}
