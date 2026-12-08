<?php

class actionInstantBuilderApiInstantBuilderDefinitions extends cmsAction {

    public $lock_explicit_call = true;
    public $result = [];

    public function run() {
        $model = cmsCore::getModel('instant_builder');
        $options = method_exists($this->controller, 'getRuntimeOptions') ? $this->controller->getRuntimeOptions() : [];
        $this->result = $model->getDefinitionsPayload($options);
    }

}
