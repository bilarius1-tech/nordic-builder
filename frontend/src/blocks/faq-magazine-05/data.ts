export const faqMagazine05Default = {
  backgroundToken: 'background',
  tone: 'dark',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  kicker: 'FAQ',
  title: 'Как мы работаем',
  subtitle: 'Процесс, сроки и ответственность — коротко и понятно.',

  asideTitle: 'Наша схема работы',
  asideBody:
    '1) Заявка — вы описываете задачу.\n2) Уточнение — мы задаём вопросы и предлагаем варианты.\n3) Согласование — стоимость, сроки, договор.\n4) Выполнение — работа по плану и отчётность.\n5) Сдача — результат и поддержка после.',
  asideImage: '/10.jpg',
  asidePosition: 'left',
  stickyAside: true,

  openMode: 'single',
  openFirst: true,

  accentColor: 'var(--color-primary)',

  items: [
    {
      question: 'Какой порядок работ?',
      answer: 'Сначала уточняем задачу, затем фиксируем стоимость и сроки, после чего выполняем работу и сдаём результат по чек-листу.',
    },
    {
      question: 'Кто будет на связи по проекту?',
      answer: 'Назначаем ответственного менеджера/исполнителя. Вы всегда знаете, кому писать и на каком этапе находится задача.',
    },
    {
      question: 'Можно ли сделать срочно?',
      answer: 'Да, в большинстве случаев можем ускорить. Сроки зависят от загрузки и объёма — согласуем перед стартом.',
    },
  ],
}
