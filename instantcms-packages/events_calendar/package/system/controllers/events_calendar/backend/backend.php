<?php

class backendEvents_calendar extends cmsBackend {

    public $useOptions = false;
    public $useDefaultOptionsAction = false;

    public function addControllerSeoOptions($form) {
        if (!is_object($form)) {
            return $form;
        }
        return parent::addControllerSeoOptions($form);
    }

    public function getBackendMenu() {
        return [
            [
                'title' => 'Виджеты',
                'url'   => href_to('admin', 'widgets'),
            ],
        ];
    }

    public function actionIndex() {
        $this->redirect(href_to('admin', 'widgets'));
    }

}

