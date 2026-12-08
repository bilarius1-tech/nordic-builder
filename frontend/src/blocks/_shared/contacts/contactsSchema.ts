import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeSeoTitleTagSchema } from '@/blocks/_shared/schemaPresets'

export const contactsMagazineSchema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content' }),

  kicker: { type: 'text', label: 'Кикер', default: 'Контакты', section: 'content' as any },
  title: { type: 'text', label: 'Заголовок', default: 'Свяжитесь с нами', required: true, section: 'content' as any },
  ...makeSeoTitleTagSchema({
    section: 'content',
    defaultTag: 'h2',
  }),
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: 'Ответим в течение рабочего дня.', rows: 3, section: 'content' as any },

  accentColor: { type: 'color', label: 'Акцентный цвет', default: '#2C5F2D', section: 'content' as any },

  addressTitle: { type: 'text', label: 'Адрес: заголовок', default: 'Адрес', section: 'contacts' as any },
  addressText: { type: 'text', label: 'Адрес: строка', default: 'Москва, ул. Примерная, 10, офис 305', section: 'contacts' as any },
  addressNote: { type: 'text', label: 'Адрес: пояснение', default: 'БЦ «Север», вход со двора', section: 'contacts' as any },

  phones: {
    type: 'repeater',
    label: 'Телефоны',
    section: 'contacts' as any,
    fields: {
      label: { type: 'text', label: 'Подпись', default: 'Телефон' },
      value: { type: 'text', label: 'Номер', default: '+7 (999) 123-45-67' },
    },
  },
  emails: {
    type: 'repeater',
    label: 'Почта',
    section: 'contacts' as any,
    fields: {
      label: { type: 'text', label: 'Подпись', default: 'Почта' },
      value: { type: 'text', label: 'Email', default: 'hello@nordic.ru' },
    },
  },
  workHours: { type: 'text', label: 'Режим работы', default: 'Пн–Пт: 09:00–19:00', section: 'contacts' as any },

  offices: {
    type: 'repeater',
    label: 'Офисы (меню на карте)',
    section: 'contacts' as any,
    fields: {
      title: { type: 'text', label: 'Название офиса', default: 'Главный офис' },
      address: { type: 'text', label: 'Адрес', default: 'Москва, ул. Примерная, 10' },
      note: { type: 'text', label: 'Примечание', default: 'БЦ «Север», вход со двора' },
      lat: { type: 'number', label: 'Широта', default: 55.751244, step: 0.000001 },
      lng: { type: 'number', label: 'Долгота', default: 37.618423, step: 0.000001 },
      phone: { type: 'text', label: 'Телефон', default: '+7 (999) 123-45-67' },
      email: { type: 'text', label: 'Email', default: 'hello@nordic.ru' },
      workHours: { type: 'text', label: 'Режим работы', default: 'Пн–Пт: 09:00–19:00' },
      linkLabel: { type: 'text', label: 'Кнопка: текст', default: 'Перейти на сайт' },
      link: { type: 'link', label: 'Кнопка: ссылка' },
    },
  },

  showSocials: { type: 'boolean', label: 'Показывать соцсети', default: true, section: 'socials' as any },
  socials: {
    type: 'repeater',
    label: 'Соцсети',
    section: 'socials' as any,
    showIf: (d) => (d as any)?.showSocials !== false,
    fields: {
      icon: { type: 'icon', label: 'Иконка', default: { icon: 'fa-telegram', style: 'fab', color: '#2C5F2D' } },
      link: { type: 'link', label: 'Ссылка' },
    },
  },

  showRequisites: { type: 'boolean', label: 'Показывать реквизиты', default: false, section: 'requisites' as any },
  requisitesTitle: { type: 'text', label: 'Заголовок реквизитов', default: 'Реквизиты', section: 'requisites' as any, showIf: (d) => (d as any)?.showRequisites },
  requisites: {
    type: 'repeater',
    label: 'Реквизиты',
    section: 'requisites' as any,
    showIf: (d) => (d as any)?.showRequisites,
    fields: {
      label: { type: 'text', label: 'Поле', default: 'ИНН' },
      value: { type: 'text', label: 'Значение', default: '7701234567' },
    },
  },
  requisitesNote: { type: 'text', label: 'Комментарий', default: 'По запросу можем выслать договор и счёт.', section: 'requisites' as any, showIf: (d) => (d as any)?.showRequisites },

  mapProvider: {
    type: 'select',
    label: 'Карта: провайдер',
    default: 'yandex',
    section: 'map' as any,
    options: [
      { label: 'Яндекс Карты', value: 'yandex' },
      { label: '2ГИС', value: '2gis' },
      { label: 'Без карты', value: 'none' },
    ],
  },
  mapMode: {
    type: 'select',
    label: 'Карта: режим',
    default: 'coords',
    section: 'map' as any,
    options: [
      { label: 'Координаты', value: 'coords' },
      { label: 'Адрес/поиск', value: 'address' },
      { label: 'Своя ссылка (iframe)', value: 'custom' },
    ],
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none',
  },
  mapLat: {
    type: 'number',
    label: 'Карта: широта',
    default: 55.751244,
    step: 0.000001,
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none' && String((d as any)?.mapMode || '') === 'coords',
  },
  mapLng: {
    type: 'number',
    label: 'Карта: долгота',
    default: 37.618423,
    step: 0.000001,
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none' && String((d as any)?.mapMode || '') === 'coords',
  },
  mapZoom: {
    type: 'number',
    label: 'Карта: масштаб',
    default: 16,
    min: 1,
    max: 19,
    step: 1,
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none' && String((d as any)?.mapMode || '') !== 'custom',
  },
  mapAddress: {
    type: 'text',
    label: 'Карта: адрес/поиск',
    default: 'Москва, ул. Примерная, 10',
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none' && String((d as any)?.mapMode || '') === 'address',
  },
  mapCustomUrl: {
    type: 'text',
    label: 'Карта: iframe URL',
    default: '',
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none' && String((d as any)?.mapMode || '') === 'custom',
  },
  mapHeight: {
    type: 'number',
    label: 'Карта: высота',
    default: 420,
    min: 240,
    max: 900,
    step: 10,
    unit: 'px',
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none',
  },
  mapRounded: {
    type: 'boolean',
    label: 'Карта: скругление',
    default: true,
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none',
  },
  mapShadow: {
    type: 'boolean',
    label: 'Карта: тень',
    default: true,
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none',
  },
  mapOpenButton: {
    type: 'boolean',
    label: 'Карта: кнопка «Открыть»',
    default: true,
    section: 'map' as any,
    showIf: (d) => String((d as any)?.mapProvider || '') !== 'none',
  },
  mapOpenLabel: {
    type: 'text',
    label: 'Карта: текст кнопки',
    default: 'Открыть на карте',
    section: 'map' as any,
    showIf: (d) => (d as any)?.mapOpenButton !== false && String((d as any)?.mapProvider || '') !== 'none',
  },
}
