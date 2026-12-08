<?php

class actionInstantBuilderApiInstantBuilderCategories extends cmsAction {

    public $lock_explicit_call = true;
    public $result = [];

    public function run() {
        $entityType = isset($_GET['entityType']) ? trim(strval($_GET['entityType'])) : '';
        $contentTypeId = isset($_GET['contentTypeId']) ? trim(strval($_GET['contentTypeId'])) : '';

        if (!$entityType) {
            $this->result = [
                'ok' => false,
                'error' => 'The entityType parameter is required.',
            ];
            return;
        }

        $model = cmsCore::getModel('instant_builder');
        $options = method_exists($this->controller, 'getRuntimeOptions') ? $this->controller->getRuntimeOptions() : [];
        $this->result = $model->listCategories($entityType, $contentTypeId, $options);
    }

}
