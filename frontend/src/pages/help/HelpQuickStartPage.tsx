import { Link } from 'react-router-dom'
import HelpLayout from '@components/HelpCenter/HelpLayout'
import InfoCard from '@components/HelpCenter/InfoCard'

export default function HelpQuickStartPage() {
  return (
    <HelpLayout title="Быстрый старт">
      <p>
        Эта страница — для новичка: короткий сценарий «как запустить первый мини‑сайт», чтобы он не только выглядел
        красиво, но и был готов к публикации.
      </p>

      <InfoCard tone="important" title="Главная мысль">
        Собрать страницы — это только половина дела. Вторая половина — подготовить публикацию: проверить всё на телефоне,
        настроить базовые параметры и сделать экспорт.
      </InfoCard>

      <h2>Сценарий на 30–60 минут</h2>
      <p>Ниже шаги в правильном порядке. Делайте по одному — как чеклист.</p>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InfoCard tone="benefit" title="Шаг 1. Сделайте 3–5 страниц">
          Минимум: «Главная», «О нас», «Услуги/Товары», «Контакты». Названия должны быть понятными (как в меню сайта).
        </InfoCard>

        <InfoCard tone="benefit" title="Шаг 2. Заполните текст и фото">
          На каждой странице: 1 большой заголовок + короткий текст + 1–2 фото. Главное — чтобы было ясно «о чём страница».
        </InfoCard>

        <InfoCard tone="tip" title="Шаг 3. Проверьте на телефоне">
          Переключитесь в мобильный вид и посмотрите каждую страницу: удобно ли читать, видны ли кнопки, не слишком ли мелкий
          текст. Это самый частый «подводный камень».
        </InfoCard>

        <InfoCard tone="tip" title="Шаг 4. Определитесь, где сайт будет жить">
          Простой вопрос: сайт будет на домене (например, мойсайт.рф) или в подпапке (например, /site/)? Это важно, чтобы
          ссылки работали правильно после публикации.
        </InfoCard>

        <InfoCard tone="important" title="Шаг 5. Настройте минимум для поиска">
          Минимум: у сайта и страниц должны быть понятные названия и описания. Подробные подсказки и чеклист — в статье{' '}
          <Link to="/help/seo-prerender" className="text-wood font-semibold hover:underline">
            «SEO и prerender»
          </Link>
          .
        </InfoCard>

        <InfoCard tone="important" title="Шаг 6. Экспортируйте и проверьте">
          Сделайте экспорт и обязательно откройте результат: проверьте меню, кнопки и переходы. Подробная инструкция — в{' '}
          <Link to="/help/export" className="text-wood font-semibold hover:underline">
            «Экспорте»
          </Link>
          .
        </InfoCard>
      </div>

      <h2>Мини‑проверка перед публикацией</h2>
      <ul>
        <li>Страницы открываются, а переходы не ведут «в никуда».</li>
        <li>На каждой странице есть понятный большой заголовок и короткий текст.</li>
        <li>Кнопки и ссылки удобно нажимать на телефоне.</li>
        <li>
          Вы понимаете, где будет жить сайт (домен/подпапка), и это отражено в настройках (см.{' '}
          <Link to="/help/seo-prerender" className="text-wood font-semibold hover:underline">
            «SEO и prerender»
          </Link>
          ).
        </li>
      </ul>

      <h2>Дальше</h2>
      <p>
        Если вы уже собрали мини‑сайт, дальше обычно идут две вещи: публикация и индексация. Для публикации —{' '}
        <Link to="/help/export" className="text-wood font-semibold hover:underline">
          «Экспорт»
        </Link>
        , для индексации —{' '}
        <Link to="/help/seo-prerender" className="text-wood font-semibold hover:underline">
          «SEO и prerender»
        </Link>
        .
      </p>

      <InfoCard tone="tip" title="В разработке">
        Подсказки «что улучшить, чтобы сайт лучше находили» (как полноценный консультант) — в разработке.
        Сейчас ориентируйтесь на чеклист и аудит.
      </InfoCard>
    </HelpLayout>
  )
}
