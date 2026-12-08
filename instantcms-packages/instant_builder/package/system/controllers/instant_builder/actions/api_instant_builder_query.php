<?php

class actionInstantBuilderApiInstantBuilderQuery extends cmsAction {

    public $lock_explicit_call = true;
    public $result = [];

    public function run() {
        $raw = file_get_contents('php://input');
        $body = json_decode($raw ?: '{}', true);
        if (!is_array($body)) {
            $body = [];
        }

        $entityType = trim(strval(isset($body['entityType']) ? $body['entityType'] : ''));
        if (!$entityType) {
            $this->result = [
                'ok' => false,
                'error' => 'The entityType field is required.',
            ];
            return;
        }

        $model = cmsCore::getModel('instant_builder');
        $options = method_exists($this->controller, 'getRuntimeOptions') ? $this->controller->getRuntimeOptions() : [];
        $this->result = $model->queryContent($body, $options);
    }

}
