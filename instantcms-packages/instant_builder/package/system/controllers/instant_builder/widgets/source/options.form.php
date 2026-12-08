<?php

class formWidgetInstantBuilderSourceOptions extends cmsForm {

    public function init() {
        return [
            [
                'type'   => 'fieldset',
                'title'  => 'Контент',
                'childs' => [
                    new fieldString('options:title', [
                        'title' => 'Заголовок виджета',
                    ]),
                    new fieldList('options:entity_type', [
                        'title'   => 'Тип сущности',
                        'default' => 'news',
                        'items'   => [
                            'news' => 'Новости',
                            'articles' => 'Статьи',
                            'catalog' => 'Каталог',
                            'team' => 'Команда',
                        ],
                    ]),
                    new fieldString('options:content_type_id', [
                        'title'   => 'ID типа контента',
                        'default' => 'news',
                    ]),
                    new fieldString('options:category_id', [
                        'title' => 'ID категории',
                    ]),
                    new fieldNumber('options:limit', [
                        'title'   => 'Лимит',
                        'default' => 3,
                    ]),
                    new fieldList('options:sort', [
                        'title'   => 'Сортировка',
                        'default' => 'date_desc',
                        'items'   => [
                            'date_desc' => 'По дате (убыв.)',
                            'date_asc' => 'По дате (возр.)',
                            'popular' => 'По популярности',
                            'manual' => 'Вручную',
                        ],
                    ]),
                    new fieldCheckbox('options:featured_only', [
                        'title' => 'Только избранные',
                    ]),
                    new fieldList('options:view', [
                        'title'   => 'Вид',
                        'default' => 'cards',
                        'items'   => [
                            'cards' => 'Карточки',
                            'compact' => 'Компактный список',
                        ],
                    ]),
                ],
            ],
        ];
    }

}
