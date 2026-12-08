<?php

class actionInstantBuilderApiInstantBuilderWidgetSchema extends cmsAction {

    public $lock_explicit_call = true;
    public $result = [];

    public function run() {
        $model = cmsCore::getModel('instant_builder');
        $this->result = $model->getWidgetSchemaPayload();
    }

}
