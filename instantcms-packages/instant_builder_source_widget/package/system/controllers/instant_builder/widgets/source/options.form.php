<?php

class formWidgetInstantBuilderSourceOptions extends cmsForm {

    public function init() {
        return [
            [
                'type'   => 'fieldset',
                'title'  => 'Content',
                'childs' => [
                    new fieldString('options:title', ['title' => 'Widget title']),
                    new fieldList('options:entity_type', [
                        'title'   => 'Entity type',
                        'default' => 'news',
                        'items'   => [
                            'news' => 'News',
                            'articles' => 'Articles',
                            'catalog' => 'Catalog',
                            'team' => 'Team',
                        ],
                    ]),
                    new fieldString('options:content_type_id', ['title' => 'Content type ID', 'default' => 'news']),
                    new fieldString('options:category_id', ['title' => 'Category ID']),
                    new fieldNumber('options:limit', ['title' => 'Limit', 'default' => 3]),
                    new fieldList('options:sort', [
                        'title'   => 'Sort',
                        'default' => 'date_desc',
                        'items'   => [
                            'date_desc' => 'Date desc',
                            'date_asc' => 'Date asc',
                            'popular' => 'Popular',
                            'manual' => 'Manual',
                        ],
                    ]),
                    new fieldCheckbox('options:featured_only', ['title' => 'Featured only']),
                    new fieldList('options:view', [
                        'title'   => 'View',
                        'default' => 'cards',
                        'items'   => ['cards' => 'Cards', 'compact' => 'Compact list'],
                    ]),
                ],
            ],
        ];
    }

}
