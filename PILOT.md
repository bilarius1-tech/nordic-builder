# Nordic Builder — пилот на nordic.vaybik.ru (08.12.2026)

Источник: C:\Users\bilar\tests\nordicbuilder-main (2)\nordicbuilder-main (ПК Алексея), без node_modules.
Сборка фронтенда (npm install + npm run build) делается вне сервера, сюда кладётся готовый dist/.
Контейнер: php:8.3-apache, отдаёт dist/ (SPA, FallbackResource) + __*_api.php + server/.
SQLite (server-data) и admin-data — в docker volumes nordic-builder_nb-server-data / nb-admin-data.
Запуск: docker compose -p nordic-builder up -d --build (из этой папки, от deploy).
Правки относительно исходника: package-lock.json пересобран npm install (был рассинхрон с package.json);
добавлены deploy/, docker-compose.yml, .dockerignore, этот файл. Код приложения не менялся.
