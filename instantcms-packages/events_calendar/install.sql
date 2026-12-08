-- Регистрация виджета «Календарь событий» в панели виджетов
INSERT IGNORE INTO `{#}widgets` (`controller`, `name`, `title`, `author`, `url`, `version`) VALUES
('events_calendar', 'calendar', 'Календарь событий', 'Nordic Builder', 'https://nordic-builder.store/', '1.0.1');
