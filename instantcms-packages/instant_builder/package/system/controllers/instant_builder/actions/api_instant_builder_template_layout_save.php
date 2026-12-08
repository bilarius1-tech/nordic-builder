<?php

class actionInstantBuilderApiInstantBuilderTemplateLayoutSave extends cmsAction {

    public $lock_explicit_call = true;
    public $result = [];

    public function run() {
        $raw = file_get_contents('php://input');
        $body = json_decode($raw ?: '{}', true);
        if (!is_array($body)) {
            $body = [];
        }

        $templateKey = trim(strval(isset($body['templateKey']) ? $body['templateKey'] : ''));
        $layout = isset($body['layout']) && is_array($body['layout']) ? $body['layout'] : [];

        $model = cmsCore::getModel('instant_builder');
        $this->result = $model->saveTemplateLayout($templateKey, $layout);
    }

}
