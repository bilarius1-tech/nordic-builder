<?php

class formWidgetTelegram_buttonTelegram_buttonOptions extends cmsForm {

    public function init() {
        return [
            [
                'type'   => 'fieldset',
                'title'  => 'Настройки кнопки',
                'childs' => [
                    new fieldString('options:url', [
                        'title' => 'Ссылка',
                        'hint'  => 'URL канала или чата Telegram (например: https://t.me/your_channel). Пусто — из настроек компонента.',
                    ]),
                    new fieldString('options:text', [
                        'title' => 'Текст кнопки',
                        'hint'  => 'Пусто — из настроек компонента.',
                    ]),
                    new fieldList('options:style', [
                        'title'   => 'Стиль',
                        'default' => 'default',
                        'items'   => [
                            'default' => 'Стандартный (синий)',
                            'outline' => 'Контур',
                            'light'   => 'Светлый',
                        ],
                    ]),
                ],
            ],
        ];
    }

}
