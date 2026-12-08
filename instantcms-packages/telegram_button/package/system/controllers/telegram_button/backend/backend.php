<?php

class backendTelegram_button extends cmsBackend {

    public $useOptions = true;
    public $useDefaultOptionsAction = false;

    /**
     * Установщик вызывает addControllerSeoOptions($form); если getForm не нашёл класс, $form — строка.
     * Гарантируем возврат без вызова parse() на строке.
     */
    public function addControllerSeoOptions($form) {
        if (!is_object($form)) {
            return $form;
        }
        return parent::addControllerSeoOptions($form);
    }

    public function getBackendMenu() {
        return [
            [
                'title' => LANG_OPTIONS,
                'url'   => href_to($this->root_url, 'options'),
            ],
        ];
    }

    public function actionIndex() {
        $this->redirectToAction('options');
    }

}
