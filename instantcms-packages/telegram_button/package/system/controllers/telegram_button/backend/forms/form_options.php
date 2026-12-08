<?php

class formTelegramButtonoptions extends cmsForm {

    public function init() {
        return [
            [
                'type'   => 'fieldset',
                'title'  => 'Настройки по умолчанию',
                'childs' => [
                    new fieldString('default_url', [
                        'title' => 'URL по умолчанию',
                        'hint'  => 'Ссылка на канал или чат Telegram (например: https://t.me/your_channel)',
                        'default' => 'https://t.me/',
                    ]),
                    new fieldString('default_text', [
                        'title' => 'Текст кнопки по умолчанию',
                        'default' => 'Наш Telegram',
                    ]),
                ],
            ],
        ];
    }

}
