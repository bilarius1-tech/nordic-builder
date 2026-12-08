import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const stepsMagazineSchema: BlockSchema = {
  ...makeSectionSkinSchema(),

  kicker: {
    type: 'text',
    label: 'Кикер',
    default: 'ЭТАПЫ',
  },
  title: {
    type: 'textarea',
    label: 'Заголовок',
    default: 'Как мы доводим проект до результата',
    rows: 2,
  },
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Прозрачно, по шагам и без сюрпризов — с контролем сроков и качества.',
    rows: 3,
  },

  layoutStyle: {
    type: 'select',
    label: 'Стиль (вариант раскладки)',
    default: '01',
    options: [
      { label: '01 — Карточки (сетка)', value: '01' },
      { label: '02 — Сайдбар + таймлайн', value: '02' },
      { label: '03 — Чередование фото/текст', value: '03' },
      { label: '04 — Линия процесса', value: '04' },
      { label: '05 — Большая медиа-колонка', value: '05' },
      { label: '06 — Медиа-лента сверху', value: '06' },
    ],
  },

  accentColor: {
    type: 'color',
    label: 'Акцентный цвет',
    default: '#2C5F2D',
  },

  enableReveal: {
    type: 'boolean',
    label: 'Анимация появления по скроллу',
    default: true,
  },
  revealStagger: {
    type: 'boolean',
    label: 'Стагер (поочерёдное появление карточек)',
    default: true,
    showIf: (d) => d?.enableReveal !== false,
  },

  showNumbers: {
    type: 'boolean',
    label: 'Показывать номера шагов',
    default: true,
  },

  heroImage: {
    type: 'image',
    label: 'Главное изображение (для вариантов 02/05)',
    recommendedSize: '1600x1200',
    aspectRatio: 4 / 3,
  },
  heroImagePosition: {
    type: 'select',
    label: 'Главное изображение: позиция',
    default: 'right',
    options: [
      { label: 'Слева', value: 'left' },
      { label: 'Справа', value: 'right' },
    ],
  },
  heroRounded: {
    type: 'boolean',
    label: 'Главное изображение: скругление',
    default: true,
  },

  showTopMedia: {
    type: 'boolean',
    label: 'Показывать медиа-ленту сверху (вариант 06)',
    default: false,
  },
  mediaLayout: {
    type: 'select',
    label: 'Медиа-лента: раскладка',
    default: 'strip',
    options: [
      { label: 'Полоска (3 изображения)', value: 'strip' },
      { label: 'Сетка (2x2, третье широкое)', value: 'grid' },
    ],
    showIf: (d) => d?.showTopMedia === true,
  },
  mediaRounded: {
    type: 'boolean',
    label: 'Медиа-лента: скругление',
    default: true,
    showIf: (d) => d?.showTopMedia === true,
  },
  media1: {
    type: 'image',
    label: 'Медиа 1',
    recommendedSize: '1200x900',
    aspectRatio: 4 / 3,
    showIf: (d) => d?.showTopMedia === true,
  },
  media2: {
    type: 'image',
    label: 'Медиа 2',
    recommendedSize: '1200x900',
    aspectRatio: 4 / 3,
    showIf: (d) => d?.showTopMedia === true,
  },
  media3: {
    type: 'image',
    label: 'Медиа 3',
    recommendedSize: '1600x900',
    aspectRatio: 16 / 9,
    showIf: (d) => d?.showTopMedia === true,
  },

  items: {
    type: 'repeater',
    label: 'Этапы',
    description: 'Список шагов процесса.',
    fields: {
      icon: {
        type: 'icon',
        label: 'Иконка',
        default: { icon: 'fa-check', style: 'fas', color: '#2C5F2D' },
      },
      label: {
        type: 'text',
        label: 'Метка (опционально)',
        default: 'Шаг',
      },
      title: {
        type: 'text',
        label: 'Название',
        default: 'Название шага',
        required: true,
      },
      text: {
        type: 'textarea',
        label: 'Описание',
        default: 'Короткое описание этапа.',
        rows: 3,
      },
      image: {
        type: 'image',
        label: 'Изображение (опционально)',
        recommendedSize: '1200x900',
        aspectRatio: 4 / 3,
      },
      link: {
        type: 'link',
        label: 'Ссылка (опционально)',
      },
    },
  },
}
