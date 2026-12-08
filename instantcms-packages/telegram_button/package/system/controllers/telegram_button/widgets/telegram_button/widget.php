<?php

class widgetTelegram_buttonTelegram_button extends cmsWidget {

    public function run() {
        $url = $this->getOption('url', '');
        if ($url === '') {
            $controller = cmsCore::getController('telegram_button');
            $options = is_array($controller->options) ? $controller->options : [];
            $url = !empty($options['default_url']) ? $options['default_url'] : 'https://t.me/';
        }

        $text = $this->getOption('text', '');
        if ($text === '') {
            $controller = cmsCore::getController('telegram_button');
            $options = is_array($controller->options) ? $controller->options : [];
            $text = !empty($options['default_text']) ? $options['default_text'] : 'Наш Telegram';
        }

        $style = $this->getOption('style', 'default');

        return [
            'url'   => $url,
            'text'  => $text,
            'style' => $style,
        ];
    }

}
