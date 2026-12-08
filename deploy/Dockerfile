# Nordic Builder pilot: prebuilt Vite SPA (dist/) + PHP endpoints, Apache.
FROM php:8.3-apache
RUN a2enmod rewrite headers
COPY deploy/apache-site.conf /etc/apache2/sites-available/000-default.conf
COPY dist/ /var/www/html/
COPY __auth_api.php __admin_api.php __forms_api.php __telegram_webhook.php /var/www/html/
COPY server/ /var/www/html/server/
RUN mkdir -p /var/www/html/server-data /var/www/html/admin-data \
 && chown -R www-data:www-data /var/www/html/server-data /var/www/html/admin-data
