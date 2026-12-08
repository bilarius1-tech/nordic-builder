<?php

class formInstantBuilderoptions extends cmsForm {

    public function init() {

        return [
            [
                'type'   => 'fieldset',
                'title'  => 'Источник данных',
                'childs' => [
                    new fieldList('provider', [
                        'title'   => 'Источник данных',
                        'default' => 'demo',
                        'items'   => [
                            'demo'             => 'Демо-данные',
                            'instant_json_api' => 'InstantCMS JSON API',
                        ],
                    ]),
                ],
            ],
            [
                'type'   => 'fieldset',
                'title'  => 'InstantCMS JSON API',
                'childs' => [
                    new fieldString('instant_json_api:base_url', [
                        'title' => 'Базовый URL',
                        'hint'  => 'Оставьте пустым — будет использован текущий сайт (где установлен конструктор). Заполняйте только для запросов к другому сайту.',
                    ]),
                    new fieldString('instant_json_api:api_key', [
                        'title' => 'Ключ API',
                        'hint'  => 'Для работы с этим же сайтом обычно не нужен. Укажите ключ из настроек JSON API, если запросы без ключа запрещены.',
                    ]),
                    new fieldNumber('instant_json_api:timeout', [
                        'title'   => 'Таймаут (сек)',
                        'default' => 8,
                        'hint'    => 'Максимальное время ожидания ответа API (для внешних запросов).',
                    ]),
                ],
            ],
            [
                'type'   => 'fieldset',
                'title'  => 'Методы: Новости',
                'childs' => [
                    new fieldString('instant_json_api:content_type_methods:news:query', [
                        'title'   => 'Метод запроса',
                        'default' => 'content.get_items.news',
                        'hint'    => 'Например: content.get_items.news',
                    ]),
                    new fieldString('instant_json_api:content_type_methods:news:categories', [
                        'title'   => 'Метод категорий',
                        'default' => 'content.get_categories.news',
                        'hint'    => 'Например: content.get_categories.news',
                    ]),
                ],
            ],
            [
                'type'   => 'fieldset',
                'title'  => 'Методы: Статьи',
                'childs' => [
                    new fieldString('instant_json_api:content_type_methods:articles:query', [
                        'title'   => 'Метод запроса',
                        'default' => 'content.get_items.articles',
                    ]),
                    new fieldString('instant_json_api:content_type_methods:articles:categories', [
                        'title'   => 'Метод категорий',
                        'default' => 'content.get_categories.articles',
                    ]),
                ],
            ],
            [
                'type'   => 'fieldset',
                'title'  => 'Методы: Каталог',
                'childs' => [
                    new fieldString('instant_json_api:content_type_methods:catalog:query', [
                        'title'   => 'Метод запроса',
                        'default' => 'content.get_items.catalog',
                    ]),
                    new fieldString('instant_json_api:content_type_methods:catalog:categories', [
                        'title'   => 'Метод категорий',
                        'default' => 'content.get_categories.catalog',
                    ]),
                ],
            ],
            [
                'type'   => 'fieldset',
                'title'  => 'Методы: Команда',
                'childs' => [
                    new fieldString('instant_json_api:content_type_methods:team:query', [
                        'title'   => 'Метод запроса',
                        'default' => 'content.get_items.team',
                    ]),
                    new fieldString('instant_json_api:content_type_methods:team:categories', [
                        'title'   => 'Метод категорий',
                        'default' => 'content.get_categories.team',
                    ]),
                ],
            ],
            [
                'type'   => 'fieldset',
                'title'  => 'Доп. типы контента (JSON)',
                'childs' => [
                    new fieldText('instant_json_api:content_type_methods_custom', [
                        'title' => 'Дополнительные методы (JSON)',
                        'hint'  => 'JSON для произвольных типов контента вашего сайта. Пример: {"blog":{"query":"content.get_items.blog","categories":"content.get_categories.blog"},"portfolio":{"query":"content.get_items.portfolio","categories":""}}',
                        'size'  => 6,
                    ]),
                ],
            ],
        ];
    }

}
