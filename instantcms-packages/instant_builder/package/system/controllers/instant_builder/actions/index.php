<?php

class actionInstantBuilderIndex extends cmsAction {

    public function run() {
        return $this->cms_template->renderJSON([
            'component' => 'instant_builder',
            'status' => 'ok',
            'message' => 'Instant Builder component is installed.',
        ]);
    }

}
