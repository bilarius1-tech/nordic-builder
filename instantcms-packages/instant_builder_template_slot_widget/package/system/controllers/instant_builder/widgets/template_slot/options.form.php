<?php

class formWidgetInstantBuilderTemplateSlotOptions extends cmsForm {

    public function init() {
        return [
            [
                'type'   => 'fieldset',
                'title'  => 'Slot',
                'childs' => [
                    new fieldString('options:title', ['title' => 'Widget title']),
                    new fieldString('options:template_key', ['title' => 'Template key', 'default' => 'landing_default']),
                    new fieldString('options:slot_key', ['title' => 'Slot key', 'default' => 'content_top']),
                ],
            ],
        ];
    }

}
