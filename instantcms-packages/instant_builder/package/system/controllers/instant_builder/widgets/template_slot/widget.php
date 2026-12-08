<?php

class widgetInstantBuilderTemplateSlot extends cmsWidget {

    public function run() {
        $templateKey = trim(strval($this->getOption('template_key', 'landing_default')));
        $slotKey = trim(strval($this->getOption('slot_key', 'content_top')));
        $title = trim(strval($this->getOption('title', '')));

        $model = cmsCore::getModel('instant_builder');
        $controller = method_exists('cmsCore', 'getController') ? cmsCore::getController('instant_builder') : null;
        $options = ($controller && method_exists($controller, 'getRuntimeOptions')) ? $controller->getRuntimeOptions() : modelInstantBuilder::getDefaultOptions();
        $runtime = $model->getTemplateSlotRuntime($templateKey, $slotKey, $options);

        return [
            'title' => $title,
            'template_key' => $templateKey,
            'slot_key' => $slotKey,
            'template' => isset($runtime['template']) ? $runtime['template'] : null,
            'slot' => isset($runtime['slot']) ? $runtime['slot'] : null,
            'components' => isset($runtime['components']) && is_array($runtime['components']) ? $runtime['components'] : [],
            'error' => isset($runtime['error']) ? $runtime['error'] : '',
        ];
    }

}
