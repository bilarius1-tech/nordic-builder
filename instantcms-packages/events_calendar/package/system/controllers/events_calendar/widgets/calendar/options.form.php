<?php

class formWidgetEvents_calendarCalendarOptions extends cmsForm {

    public function init() {
        return [
            [
                'type' => 'fieldset',
                'title' => 'Контент',
                'childs' => [
                    new fieldString('options:ctype', [
                        'title' => 'Тип контента',
                        'default' => 'news',
                        'hint' => 'Системное имя типа (news, articles и т.д.)',
                    ]),
                    new fieldString('options:date_field', [
                        'title' => 'Поле даты',
                        'default' => 'date_pub',
                        'hint' => 'date_pub или имя кастомного поля',
                    ]),
                    new fieldString('options:title_field', [
                        'title' => 'Поле заголовка',
                        'default' => 'title',
                    ]),
                    new fieldNumber('options:category_id', [
                        'title' => 'ID категории',
                        'default' => 0,
                        'hint' => '0 = все категории',
                    ]),
                    new fieldNumber('options:limit', [
                        'title' => 'Лимит событий',
                        'default' => 50,
                    ]),
                ],
            ],
            [
                'type' => 'fieldset',
                'title' => 'Фильтрация',
                'childs' => [
                    new fieldList('options:range', [
                        'title' => 'Временной диапазон',
                        'default' => 'all',
                        'items' => [
                            'all' => 'Все события',
                            'past_week' => 'Прошедшая неделя',
                            'past_month' => 'Прошедший месяц',
                            'past_year' => 'Прошедший год',
                            'upcoming_week' => 'Ближайшая неделя',
                            'upcoming_month' => 'Ближайший месяц',
                            'upcoming_year' => 'Ближайший год',
                        ],
                    ]),
                ],
            ],
            [
                'type' => 'fieldset',
                'title' => 'Отображение календаря',
                'childs' => [
                    new fieldCheckbox('options:show_month_nav', [
                        'title' => 'Переключатель месяцев',
                        'default' => true,
                    ]),
                    new fieldCheckbox('options:show_year_nav', [
                        'title' => 'Переключатель годов',
                        'default' => true,
                    ]),
                    new fieldCheckbox('options:highlight_today', [
                        'title' => 'Выделять текущую дату',
                        'default' => true,
                    ]),
                    new fieldCheckbox('options:show_past_upcoming_btns', [
                        'title' => 'Кнопки прошедшие/предстоящие',
                        'default' => true,
                    ]),
                    new fieldCheckbox('options:show_tooltips', [
                        'title' => 'Всплывающие подсказки',
                        'default' => true,
                    ]),
                ],
            ],
            [
                'type' => 'fieldset',
                'title' => 'События текущего дня',
                'childs' => [
                    new fieldList('options:today_sort', [
                        'title' => 'Сортировка',
                        'default' => 'time_asc',
                        'items' => [
                            'time_asc' => 'По времени (ближайшие первыми)',
                            'time_desc' => 'По времени (обратный порядок)',
                        ],
                    ]),
                    new fieldCheckbox('options:today_hide_finished', [
                        'title' => 'Скрывать завершённые',
                        'default' => false,
                    ]),
                ],
            ],
            [
                'type' => 'fieldset',
                'title' => 'Стили (после изменений: Ctrl+F5)',
                'childs' => [
                    new fieldString('options:style_calendar_bg', [
                        'title' => 'Фон календаря',
                        'default' => '#ffffff',
                    ]),
                    new fieldString('options:style_calendar_border', [
                        'title' => 'Граница календаря',
                        'default' => '#e5e7eb',
                    ]),
                    new fieldString('options:style_header_bg', [
                        'title' => 'Фон заголовка',
                        'default' => '#374151',
                    ]),
                    new fieldString('options:style_header_color', [
                        'title' => 'Цвет заголовка',
                        'default' => '#ffffff',
                    ]),
                    new fieldString('options:style_today_bg', [
                        'title' => 'Фон текущей даты',
                        'default' => '#2563eb',
                    ]),
                    new fieldString('options:style_today_color', [
                        'title' => 'Цвет текущей даты',
                        'default' => '#ffffff',
                    ]),
                    new fieldString('options:style_event_bg', [
                        'title' => 'Фон дня с событиями',
                        'default' => '#10b981',
                    ]),
                    new fieldString('options:style_event_color', [
                        'title' => 'Цвет дня с событиями',
                        'default' => '#ffffff',
                    ]),
                    new fieldString('options:style_btn_bg', [
                        'title' => 'Фон кнопок',
                        'default' => '#6b7280',
                    ]),
                    new fieldString('options:style_btn_color', [
                        'title' => 'Цвет кнопок',
                        'default' => '#ffffff',
                    ]),
                    new fieldString('options:style_tooltip_bg', [
                        'title' => 'Фон подсказки',
                        'default' => '#1f2937',
                    ]),
                    new fieldString('options:style_tooltip_color', [
                        'title' => 'Цвет подсказки',
                        'default' => '#ffffff',
                    ]),
                ],
            ],
        ];
    }

}
