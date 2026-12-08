export const articlesList01Default = {
  backgroundPreset: 'light',
  title: 'Полезные статьи',
  subtitle: 'Лонгриды, инструкции и кейсы, которые можно подтягивать live из InstantCMS.',
  items: [
    {
      id: 'article_1',
      title: 'Как собрать лендинг на CMS-first архитектуре',
      excerpt: 'Разбираем, как разделить слой шаблона, привязку к данным и runtime-рендер.',
      category: 'Гайды',
      publishedAt: '2026-03-01',
      link: { kind: 'internal', href: '/blog/cms-first', target: '_self' },
    },
    {
      id: 'article_2',
      title: 'Почему dynamic blocks лучше жёстких шаблонов',
      excerpt: 'На примерах показываем, когда блок должен хранить данные сам, а когда брать их из CMS.',
      category: 'Архитектура',
      publishedAt: '2026-02-20',
      link: { kind: 'internal', href: '/blog/dynamic-blocks', target: '_self' },
    },
    {
      id: 'article_3',
      title: 'Как проектировать live-каталог для InstantCMS',
      excerpt: 'Фильтры, кеш, empty state и типы полей для каталожных блоков.',
      category: 'Каталог',
      publishedAt: '2026-02-12',
      link: { kind: 'internal', href: '/blog/catalog-runtime', target: '_self' },
    },
  ],
}
