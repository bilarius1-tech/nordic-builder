<?php

class widgetInstantBuilderSource extends cmsWidget {

    public function run() {
        $model = cmsCore::getModel('instant_builder');
        $controller = method_exists('cmsCore', 'getController') ? cmsCore::getController('instant_builder') : null;
        $options = ($controller && method_exists($controller, 'getRuntimeOptions')) ? $controller->getRuntimeOptions() : modelInstantBuilder::getDefaultOptions();
        return $model->buildSourceWidgetPayload([
            'title' => $this->getOption('title', ''),
            'entityType' => $this->getOption('entity_type', 'news'),
            'contentTypeId' => $this->getOption('content_type_id', $this->getOption('entity_type', 'news')),
            'categoryId' => $this->getOption('category_id', ''),
            'limit' => $this->getOption('limit', 3),
            'sort' => $this->getOption('sort', 'date_desc'),
            'view' => $this->getOption('view', 'cards'),
            'featuredOnly' => $this->getOption('featured_only', false),
        ], $options);
    }

}
