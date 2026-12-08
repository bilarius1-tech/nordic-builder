<?php

class formWidgetInstantBuilderTemplateSlotOptions extends cmsForm {

    public function init() {
        return [
            [
                'type'   => 'fieldset',
                'title'  => 'Слот',
                'childs' => [
                    new fieldString('options:title', [
                        'title' => 'Заголовок виджета',
                    ]),
                    new fieldString('options:template_key', [
                        'title'   => 'Ключ шаблона',
                        'default' => 'landing_default',
                    ]),
                    new fieldString('options:slot_key', [
                        'title'   => 'Ключ слота',
                        'default' => 'content_top',
                    ]),
                ],
            ],
        ];
    }

}
