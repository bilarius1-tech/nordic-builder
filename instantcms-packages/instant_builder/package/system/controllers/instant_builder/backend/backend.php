<?php

class backendInstant_builder extends cmsBackend {

    public $useOptions = true;
    public $useDefaultOptionsAction = false;

    /**
     * Установщик вызывает addControllerSeoOptions($form); если getForm не нашёл класс, $form — строка.
     * Гарантируем возврат объекта формы, чтобы не было "Call to a member function parse() on string".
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
                'title' => 'Редактор макетов',
                'url'   => href_to($this->root_url),
            ],
            [
                'title' => LANG_OPTIONS,
                'url'   => href_to($this->root_url, 'options'),
            ],
        ];
    }

    public function actionIndex() {
        $model = cmsCore::getModel('instant_builder');
        $options = is_array($this->options) ? $this->options : [];
        $saveResult = null;
        $activeTemplateKey = '';

        if (strtoupper(strval(isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET')) === 'POST') {
            $action = trim(strval(isset($_POST['instant_builder_action']) ? $_POST['instant_builder_action'] : ''));
            if ($action === 'save_layout') {
                $activeTemplateKey = trim(strval(isset($_POST['template_key']) ? $_POST['template_key'] : ''));
                $layout = $this->extractPostedLayout(isset($_POST['layout']) && is_array($_POST['layout']) ? $_POST['layout'] : []);
                $saveResult = $model->saveTemplateLayout($activeTemplateKey, $layout);
            }
        }

        $definitions = $model->getDefinitionsPayload($options);
        $apiTest = $model->testConnection($options);
        $templateLayouts = $model->listTemplateLayouts();
        $widgetSchema = $model->getWidgetSchemaPayload();

        return $this->cms_template->render('backend_index', [
            'component' => 'instant_builder',
            'status' => 'ready',
            'message' => 'Компонент Instant Builder установлен. Настройте provider и API methods в опциях компонента.',
            'options' => $options,
            'recommended_methods' => $model->getRecommendedMethods(),
            'sources' => $definitions,
            'api_test' => $apiTest,
            'template_layouts' => $templateLayouts,
            'widget_schema' => $widgetSchema,
            'save_result' => $saveResult,
            'active_template_key' => $activeTemplateKey,
            'test_api_url' => href_to('admin', 'controllers', ['edit', 'instant_builder', 'test_api']),
            'preview_schema_block_url' => href_to('admin', 'controllers', ['edit', 'instant_builder', 'preview_schema_block']),
            'preview_template_slot_url' => href_to('admin', 'controllers', ['edit', 'instant_builder', 'preview_template_slot']),
            'preview_template_layout_url' => href_to('admin', 'controllers', ['edit', 'instant_builder', 'preview_template_layout']),
            'options_url' => href_to('admin', 'controllers', ['edit', 'instant_builder', 'options']),
        ]);
    }

    public function actionTestApi() {
        $model = cmsCore::getModel('instant_builder');
        $options = is_array($this->options) ? $this->options : [];

        return $this->cms_template->renderJSON($model->testConnection($options));
    }

    public function actionPreviewSchemaBlock() {
        $model = cmsCore::getModel('instant_builder');
        $options = is_array($this->options) ? $this->options : [];
        $issues = [
            'errors' => [],
            'warnings' => [],
        ];
        $rawComponent = isset($_POST['component']) && is_array($_POST['component']) ? $_POST['component'] : [];
        $component = $this->extractPostedComponent($rawComponent, true, $issues);

        if ($component === null) {
            return $this->cms_template->renderJSON([
                'ok' => false,
                'validation' => [
                    'errors' => ['Заполните хотя бы базовые поля schema_block для preview.'],
                    'warnings' => [],
                ],
                'html' => '<div class="alert alert-warning">Preview недоступен: schema_block не заполнен.</div>',
            ]);
        }

        $preview = $model->previewSchemaBlock($component, $options, $issues);
        $preview['html'] = $this->renderSchemaBlockPreviewHtml($preview);

        return $this->cms_template->renderJSON($preview);
    }

    public function actionPreviewTemplateSlot() {
        $model = cmsCore::getModel('instant_builder');
        $options = is_array($this->options) ? $this->options : [];
        $issues = [
            'errors' => [],
            'warnings' => [],
        ];
        $rawSlot = isset($_POST['slot']) && is_array($_POST['slot']) ? $_POST['slot'] : [];
        $slot = $this->extractPostedSlot($rawSlot, true, $issues);

        if ($slot === null) {
            return $this->cms_template->renderJSON([
                'ok' => false,
                'validation' => [
                    'errors' => ['Для slot preview нужен хотя бы один настроенный component.'],
                    'warnings' => [],
                ],
                'html' => '<div class="alert alert-warning">Slot preview недоступен: нет настроенных components.</div>',
            ]);
        }

        $preview = $model->previewTemplateSlot($slot, $options, $issues);
        $preview['html'] = $this->renderTemplateSlotPreviewHtml($preview);

        return $this->cms_template->renderJSON($preview);
    }

    public function actionPreviewTemplateLayout() {
        $model = cmsCore::getModel('instant_builder');
        $options = is_array($this->options) ? $this->options : [];
        $issues = [
            'errors' => [],
            'warnings' => [],
        ];
        $rawTemplate = isset($_POST['template']) && is_array($_POST['template']) ? $_POST['template'] : [];
        $template = $this->extractPostedTemplate($rawTemplate, true, $issues);

        if ($template === null) {
            return $this->cms_template->renderJSON([
                'ok' => false,
                'validation' => [
                    'errors' => ['Для template preview нужен template key и хотя бы один slot.'],
                    'warnings' => [],
                ],
                'html' => '<div class="alert alert-warning">Template preview недоступен: не собраны данные шаблона.</div>',
            ]);
        }

        $preview = $model->previewTemplateLayout($template, $options, $issues);
        $preview['html'] = $this->renderTemplateLayoutPreviewHtml($preview);

        return $this->cms_template->renderJSON($preview);
    }

    protected function extractPostedLayout(array $rawLayout) {
        $slots = [];
        $rawSlots = isset($rawLayout['slots']) && is_array($rawLayout['slots']) ? $rawLayout['slots'] : [];

        foreach ($rawSlots as $slotKey => $slot) {
            $normalizedSlot = $this->extractPostedSlot(array_merge(is_array($slot) ? $slot : [], ['key' => $slotKey]), false);
            if ($normalizedSlot !== null) {
                $slots[] = $normalizedSlot;
            }
        }

        return [
            'slots' => $slots,
        ];
    }

    protected function extractPostedTemplate(array $rawTemplate, $strictJson = false, array &$issues = null) {
        $templateKey = trim(strval(isset($rawTemplate['key']) ? $rawTemplate['key'] : ''));
        $templateTitle = trim(strval(isset($rawTemplate['title']) ? $rawTemplate['title'] : $templateKey));
        if ($templateKey === '') {
            return null;
        }

        $slots = [];
        $rawSlots = isset($rawTemplate['slots']) && is_array($rawTemplate['slots']) ? $rawTemplate['slots'] : [];
        foreach ($rawSlots as $slotKey => $slot) {
            $normalizedSlot = $this->extractPostedSlot(array_merge(is_array($slot) ? $slot : [], ['key' => $slotKey]), $strictJson, $issues);
            if ($normalizedSlot !== null) {
                $slots[] = $normalizedSlot;
            }
        }

        return [
            'key' => $templateKey,
            'title' => $templateTitle ?: $templateKey,
            'slots' => $slots,
        ];
    }

    protected function extractPostedSlot(array $rawSlot, $strictJson = false, array &$issues = null) {
        $slotKey = trim(strval(isset($rawSlot['key']) ? $rawSlot['key'] : ''));
        if ($slotKey === '') {
            return null;
        }

        $components = [];
        $rawComponents = isset($rawSlot['components']) && is_array($rawSlot['components']) ? $rawSlot['components'] : [];
        foreach ($rawComponents as $component) {
            $normalized = $this->extractPostedComponent(is_array($component) ? $component : [], $strictJson, $issues);
            if ($normalized !== null) {
                $components[] = $normalized;
            }
        }

        return [
            'key' => $slotKey,
            'label' => trim(strval(isset($rawSlot['label']) ? $rawSlot['label'] : $slotKey)),
            'layout' => trim(strval(isset($rawSlot['layout']) ? $rawSlot['layout'] : '')),
            'container' => trim(strval(isset($rawSlot['container']) ? $rawSlot['container'] : '')),
            'emphasis' => trim(strval(isset($rawSlot['emphasis']) ? $rawSlot['emphasis'] : '')),
            'allowedWidgets' => isset($rawSlot['allowedWidgets']) && is_array($rawSlot['allowedWidgets']) ? $rawSlot['allowedWidgets'] : ['source', 'schema_block', 'builder_block'],
            'components' => $components,
        ];
    }

    protected function extractPostedComponent(array $rawComponent, $strictJson = false, array &$issues = null) {
        $type = trim(strval(isset($rawComponent['type']) ? $rawComponent['type'] : ''));
        $title = trim(strval(isset($rawComponent['title']) ? $rawComponent['title'] : ''));
        $entityType = trim(strval(isset($rawComponent['entityType']) ? $rawComponent['entityType'] : ''));
        $contentTypeId = trim(strval(isset($rawComponent['contentTypeId']) ? $rawComponent['contentTypeId'] : ''));
        $categoryId = trim(strval(isset($rawComponent['categoryId']) ? $rawComponent['categoryId'] : ''));
        $sort = trim(strval(isset($rawComponent['sort']) ? $rawComponent['sort'] : ''));
        $view = trim(strval(isset($rawComponent['view']) ? $rawComponent['view'] : ''));
        $blockType = trim(strval(isset($rawComponent['blockType']) ? $rawComponent['blockType'] : ''));
        $schemaKind = trim(strval(isset($rawComponent['schemaKind']) ? $rawComponent['schemaKind'] : ''));
        $schemaContract = trim(strval(isset($rawComponent['schemaContract']) ? $rawComponent['schemaContract'] : ''));
        $preset = trim(strval(isset($rawComponent['preset']) ? $rawComponent['preset'] : ''));
        $contentModel = trim(strval(isset($rawComponent['contentModel']) ? $rawComponent['contentModel'] : ''));
        $limit = intval(isset($rawComponent['limit']) ? $rawComponent['limit'] : 0);
        $featuredOnly = !empty($rawComponent['featuredOnly']);
        $settingsText = trim(strval(isset($rawComponent['settings']) ? $rawComponent['settings'] : ''));
        $dslText = trim(strval(isset($rawComponent['dsl']) ? $rawComponent['dsl'] : ''));
        $sectionsText = trim(strval(isset($rawComponent['sections']) ? $rawComponent['sections'] : ''));

        if ($type === '' && $title === '' && $entityType === '' && $contentTypeId === '' && $preset === '' && $blockType === '' && $schemaContract === '' && $dslText === '' && $sectionsText === '') {
            return null;
        }

        if ($type === '') {
            $type = $preset !== '' || $schemaKind !== '' || $schemaContract !== '' || $dslText !== '' || $sectionsText !== '' ? 'schema_block' : 'source';
        }

        $settings = [];
        if ($settingsText !== '') {
            $decoded = json_decode($settingsText, true);
            if (is_array($decoded)) {
                $settings = $decoded;
            } else if ($strictJson) {
                if (!is_array($issues)) {
                    $issues = ['errors' => [], 'warnings' => []];
                }
                $issues['errors'][] = 'Поле Settings JSON должно содержать валидный JSON-объект.';
            } else {
                $settings = [
                    'title' => $title,
                    'subtitle' => $settingsText,
                ];
            }
        }

        $dsl = [];
        if ($dslText !== '') {
            $decodedDsl = json_decode($dslText, true);
            if (is_array($decodedDsl)) {
                $dsl = $decodedDsl;
            } else if ($strictJson) {
                if (!is_array($issues)) {
                    $issues = ['errors' => [], 'warnings' => []];
                }
                $issues['errors'][] = 'Поле DSL JSON должно содержать валидный JSON-объект.';
            }
        }

        $sections = [];
        if ($sectionsText !== '') {
            $decodedSections = json_decode($sectionsText, true);
            if (is_array($decodedSections)) {
                $sections = $decodedSections;
            } else if ($strictJson) {
                if (!is_array($issues)) {
                    $issues = ['errors' => [], 'warnings' => []];
                }
                $issues['errors'][] = 'Поле Sections JSON должно содержать валидный JSON-массив.';
            }
        }

        return [
            'type' => $type,
            'title' => $title,
            'entityType' => $entityType ?: 'news',
            'contentTypeId' => $contentTypeId ?: ($entityType ?: 'news'),
            'categoryId' => $categoryId,
            'limit' => $limit > 0 ? $limit : 3,
            'sort' => $sort ?: 'date_desc',
            'view' => $view ?: 'cards',
            'featuredOnly' => $featuredOnly,
            'blockType' => $blockType,
            'schemaKind' => $schemaKind ?: 'collection',
            'schemaContract' => $schemaContract,
            'preset' => $preset,
            'contentModel' => $contentModel,
            'dsl' => $dsl,
            'sections' => $sections,
            'settings' => $settings,
        ];
    }

    protected function renderSchemaBlockPreviewHtml(array $preview) {
        $component = isset($preview['runtime']) && is_array($preview['runtime']) ? $preview['runtime'] : [];
        $validation = isset($preview['validation']) && is_array($preview['validation']) ? $preview['validation'] : ['errors' => [], 'warnings' => []];
        $errors = isset($validation['errors']) && is_array($validation['errors']) ? $validation['errors'] : [];
        $warnings = isset($validation['warnings']) && is_array($validation['warnings']) ? $validation['warnings'] : [];

        ob_start();
        ?>
        <div class="ib-preview-runtime">
            <?php if (!empty($errors)) { ?>
                <div class="alert alert-danger" style="margin-bottom: 12px;">
                    <strong>Ошибки validation:</strong>
                    <ul style="margin: 8px 0 0 18px;">
                        <?php foreach ($errors as $error) { ?>
                            <li><?php echo html($error); ?></li>
                        <?php } ?>
                    </ul>
                </div>
            <?php } ?>

            <?php if (!empty($warnings)) { ?>
                <div class="alert alert-warning" style="margin-bottom: 12px;">
                    <strong>Предупреждения:</strong>
                    <ul style="margin: 8px 0 0 18px;">
                        <?php foreach ($warnings as $warning) { ?>
                            <li><?php echo html($warning); ?></li>
                        <?php } ?>
                    </ul>
                </div>
            <?php } ?>

            <?php if (empty($component)) { ?>
                <div class="alert alert-info">Runtime preview пока недоступен для этого schema_block.</div>
            <?php } else { ?>
                <?php
                    $settings = isset($component['settings']) && is_array($component['settings']) ? $component['settings'] : [];
                    $items = isset($component['items']) && is_array($component['items']) ? $component['items'] : [];
                    $preset = isset($component['preset']) ? strval($component['preset']) : '';
                    $contentModel = isset($component['content_model']) ? strval($component['content_model']) : '';
                    $schemaContract = isset($component['schema_contract']) ? strval($component['schema_contract']) : '';
                    $dsl = isset($component['dsl']) && is_array($component['dsl']) ? $component['dsl'] : [];
                    $dslLayout = isset($dsl['layout']) ? strval($dsl['layout']) : '';
                    $schemaSections = isset($component['schema_sections']) && is_array($component['schema_sections']) ? $component['schema_sections'] : [];
                ?>
                <div class="panel panel-default" style="margin-bottom: 0;">
                    <div class="panel-heading">
                        <strong><?php echo html(isset($component['title']) ? $component['title'] : 'Schema block preview'); ?></strong>
                    </div>
                    <div class="panel-body">
                        <div><strong>Preset:</strong> <?php echo html($preset ?: 'generic'); ?></div>
                        <div><strong>Contract:</strong> <?php echo html($schemaContract ?: ''); ?></div>
                        <div><strong>Content model:</strong> <?php echo html($contentModel ?: ''); ?></div>
                        <div><strong>Resolved items:</strong> <?php echo count($items); ?></div>
                        <div><strong>Schema sections:</strong> <?php echo count($schemaSections); ?></div>

                        <?php if (!empty($component['subtitle'])) { ?>
                            <div style="margin: 10px 0 12px; color: #6b7280;"><?php echo html($component['subtitle']); ?></div>
                        <?php } ?>

                        <?php if (!empty($schemaSections)) { ?>
                            <div class="panel panel-default" style="margin-top: 12px;">
                                <div class="panel-body" style="padding: 10px 12px;">
                                    <div style="font-size: 12px; color: #6b7280; margin-bottom: 6px;">Schema sections</div>
                                    <?php foreach ($schemaSections as $section) { ?>
                                        <div style="margin-bottom: 6px;">
                                            <strong><?php echo html(isset($section['title']) && $section['title'] !== '' ? $section['title'] : (isset($section['key']) ? $section['key'] : 'section')); ?></strong>
                                            <span style="color: #6b7280;"> / <?php echo html(isset($section['layout']) ? $section['layout'] : ''); ?> / blocks: <?php echo html(strval(isset($section['blocks']) && is_array($section['blocks']) ? count($section['blocks']) : 0)); ?></span>
                                        </div>
                                    <?php } ?>
                                </div>
                            </div>
                        <?php } ?>

                        <?php if (($preset === '' || $schemaContract === 'dsl_block') && $schemaContract !== '' && $dslLayout !== '') { ?>
                            <?php if ($dslLayout === 'hero_list') { ?>
                                <?php $featured = isset($items[0]) ? $items[0] : null; ?>
                                <?php $rest = count($items) > 1 ? array_slice($items, 1) : []; ?>
                                <div class="row" style="margin-top: 12px;">
                                    <div class="col-md-7" style="margin-bottom: 16px;">
                                        <?php if ($featured) { ?>
                                            <div class="panel panel-default"><div class="panel-body">
                                                <?php if (!empty($dsl['showImage']) && !empty($featured['image'])) { ?><div style="margin-bottom: 12px;"><img src="<?php echo html($featured['image']); ?>" alt="<?php echo html($featured['title']); ?>" style="max-width: 100%; height: auto;"></div><?php } ?>
                                                <div style="font-size: 12px; color: #6b7280; margin-bottom: 8px;"><?php echo html(trim((!empty($dsl['showCategory']) ? ($featured['category'] ?? '') : '') . ' ' . (!empty($dsl['showDate']) ? ($featured['publishedAt'] ?? '') : ''))); ?></div>
                                                <strong style="font-size: 22px;"><?php echo html($featured['title']); ?></strong>
                                                <?php if (!empty($dsl['showExcerpt']) && !empty($featured['excerpt'])) { ?><div style="margin-top: 10px;"><?php echo html($featured['excerpt']); ?></div><?php } ?>
                                            </div></div>
                                        <?php } ?>
                                    </div>
                                    <div class="col-md-5">
                                        <?php foreach ($rest as $item) { ?>
                                            <div style="margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #e5e7eb;">
                                                <div style="font-size: 12px; color: #6b7280; margin-bottom: 6px;"><?php echo html(trim((!empty($dsl['showCategory']) ? ($item['category'] ?? '') : '') . ' ' . (!empty($dsl['showDate']) ? ($item['publishedAt'] ?? '') : ''))); ?></div>
                                                <strong><?php echo html($item['title']); ?></strong>
                                                <?php if (!empty($dsl['showExcerpt']) && !empty($item['excerpt'])) { ?><div style="margin-top: 6px;"><?php echo html($item['excerpt']); ?></div><?php } ?>
                                            </div>
                                        <?php } ?>
                                    </div>
                                </div>
                            <?php } else if ($dslLayout === 'timeline') { ?>
                                <div style="margin-top: 12px;">
                                    <?php foreach ($items as $item) { ?>
                                        <div class="row" style="margin-bottom: 18px;">
                                            <div class="col-md-3" style="color: #6b7280; font-size: 12px;">
                                                <?php if (!empty($dsl['showDate']) && !empty($item['publishedAt'])) { ?><div><?php echo html($item['publishedAt']); ?></div><?php } ?>
                                                <?php if (!empty($dsl['showCategory']) && !empty($item['category'])) { ?><div style="margin-top: 4px;"><?php echo html($item['category']); ?></div><?php } ?>
                                            </div>
                                            <div class="col-md-9" style="padding-bottom: 18px; border-bottom: 1px solid #e5e7eb;">
                                                <strong><?php echo html($item['title']); ?></strong>
                                                <?php if (!empty($dsl['showExcerpt']) && !empty($item['excerpt'])) { ?><div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div><?php } ?>
                                            </div>
                                        </div>
                                    <?php } ?>
                                </div>
                            <?php } else if ($dslLayout === 'list') { ?>
                                <ul class="list-unstyled" style="margin-top: 12px;">
                                    <?php foreach ($items as $item) { ?>
                                        <li style="margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #e5e7eb;">
                                            <strong><?php echo html($item['title']); ?></strong>
                                            <?php if (!empty($dsl['showExcerpt']) && !empty($item['excerpt'])) { ?><div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div><?php } ?>
                                            <div style="margin-top: 8px; font-size: 12px; color: #6b7280;"><?php echo html(trim((!empty($dsl['showCategory']) ? ($item['category'] ?? '') : '') . ' ' . (!empty($dsl['showDate']) ? ($item['publishedAt'] ?? '') : ''))); ?></div>
                                        </li>
                                    <?php } ?>
                                </ul>
                            <?php } else { ?>
                                <?php $columns = !empty($dsl['columns']) ? max(1, intval($dsl['columns'])) : 3; ?>
                                <?php $colWidth = max(3, min(12, intval(floor(12 / $columns)))); ?>
                                <div class="row" style="margin-top: 12px;">
                                    <?php foreach ($items as $item) { ?>
                                        <div class="col-md-<?php echo html(strval($colWidth)); ?>" style="margin-bottom: 16px;">
                                            <div class="panel panel-default"><div class="panel-body">
                                                <?php if (!empty($dsl['showImage']) && !empty($item['image'])) { ?><div style="margin-bottom: 10px;"><img src="<?php echo html($item['image']); ?>" alt="<?php echo html(!empty($item['name']) ? $item['name'] : $item['title']); ?>" style="max-width: 100%; height: auto;"></div><?php } ?>
                                                <?php if (!empty($dsl['showCategory']) && !empty($item['category'])) { ?><div style="font-size: 12px; color: #6b7280; margin-bottom: 6px;"><?php echo html($item['category']); ?></div><?php } ?>
                                                <strong><?php echo html(!empty($item['name']) ? $item['name'] : $item['title']); ?></strong>
                                                <?php if (!empty($dsl['showPrice']) && !empty($item['price'])) { ?><div style="margin-top: 8px; font-weight: bold;"><?php echo html($item['price']); ?></div><?php } ?>
                                                <?php if (!empty($dsl['showRole']) && !empty($item['role'])) { ?><div style="margin-top: 6px; color: #6b7280;"><?php echo html($item['role']); ?></div><?php } ?>
                                                <?php if (!empty($dsl['showBio']) && !empty($item['bio'])) { ?><div style="margin-top: 8px;"><?php echo html($item['bio']); ?></div><?php } else if (!empty($dsl['showExcerpt']) && !empty($item['excerpt'])) { ?><div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div><?php } ?>
                                                <?php if (!empty($dsl['showDate']) && !empty($item['publishedAt'])) { ?><div style="margin-top: 8px; font-size: 12px; color: #6b7280;"><?php echo html($item['publishedAt']); ?></div><?php } ?>
                                            </div></div>
                                        </div>
                                    <?php } ?>
                                </div>
                            <?php } ?>
                        <?php } else if ($preset === 'news_featured') { ?>
                            <?php $featured = isset($items[0]) ? $items[0] : null; ?>
                            <?php $rest = count($items) > 1 ? array_slice($items, 1) : []; ?>
                            <div class="row" style="margin-top: 12px;">
                                <div class="col-md-7" style="margin-bottom: 16px;">
                                    <?php if ($featured) { ?>
                                        <div class="panel panel-default">
                                            <div class="panel-body">
                                                <?php if (!empty($featured['image'])) { ?>
                                                    <div style="margin-bottom: 12px;">
                                                        <img src="<?php echo html($featured['image']); ?>" alt="<?php echo html($featured['title']); ?>" style="max-width: 100%; height: auto;">
                                                    </div>
                                                <?php } ?>
                                                <div style="font-size: 12px; color: #6b7280; margin-bottom: 8px;">
                                                    <?php echo html(trim((!empty($settings['showCategory']) ? ($featured['category'] ?? '') : '') . ' ' . (!empty($settings['showDate']) ? ($featured['publishedAt'] ?? '') : ''))); ?>
                                                </div>
                                                <strong style="font-size: 22px;"><?php echo html($featured['title']); ?></strong>
                                                <?php if (!empty($settings['showExcerpt']) && !empty($featured['excerpt'])) { ?>
                                                    <div style="margin-top: 10px;"><?php echo html($featured['excerpt']); ?></div>
                                                <?php } ?>
                                            </div>
                                        </div>
                                    <?php } ?>
                                </div>
                                <div class="col-md-5">
                                    <?php foreach ($rest as $item) { ?>
                                        <div style="margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #e5e7eb;">
                                            <div style="font-size: 12px; color: #6b7280; margin-bottom: 6px;">
                                                <?php echo html(trim((!empty($settings['showCategory']) ? ($item['category'] ?? '') : '') . ' ' . (!empty($settings['showDate']) ? ($item['publishedAt'] ?? '') : ''))); ?>
                                            </div>
                                            <strong><?php echo html($item['title']); ?></strong>
                                            <?php if (!empty($settings['showExcerpt']) && !empty($item['excerpt'])) { ?>
                                                <div style="margin-top: 6px;"><?php echo html($item['excerpt']); ?></div>
                                            <?php } ?>
                                        </div>
                                    <?php } ?>
                                </div>
                            </div>
                        <?php } else if ($preset === 'news_timeline') { ?>
                            <div style="margin-top: 12px;">
                                <?php foreach ($items as $item) { ?>
                                    <div class="row" style="margin-bottom: 18px;">
                                        <div class="col-md-3" style="color: #6b7280; font-size: 12px;">
                                            <?php if (!empty($settings['showDate']) && !empty($item['publishedAt'])) { ?>
                                                <div><?php echo html($item['publishedAt']); ?></div>
                                            <?php } ?>
                                            <?php if (!empty($settings['showCategory']) && !empty($item['category'])) { ?>
                                                <div style="margin-top: 4px;"><?php echo html($item['category']); ?></div>
                                            <?php } ?>
                                        </div>
                                        <div class="col-md-9" style="padding-bottom: 18px; border-bottom: 1px solid #e5e7eb;">
                                            <strong><?php echo html($item['title']); ?></strong>
                                            <?php if (!empty($settings['showExcerpt']) && !empty($item['excerpt'])) { ?>
                                                <div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div>
                                            <?php } ?>
                                        </div>
                                    </div>
                                <?php } ?>
                            </div>
                        <?php } else if ($preset === 'news_compact' || $preset === 'articles_list') { ?>
                            <ul class="list-unstyled" style="margin-top: 12px;">
                                <?php foreach ($items as $item) { ?>
                                    <li style="margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #e5e7eb;">
                                        <strong><?php echo html($item['title']); ?></strong>
                                        <?php if (!empty($settings['showExcerpt']) && !empty($item['excerpt'])) { ?>
                                            <div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div>
                                        <?php } ?>
                                        <div style="margin-top: 8px; font-size: 12px; color: #6b7280;">
                                            <?php echo html(trim((!empty($settings['showCategory']) ? ($item['category'] ?? '') : '') . ' ' . (!empty($settings['showDate']) ? ($item['publishedAt'] ?? '') : ''))); ?>
                                        </div>
                                    </li>
                                <?php } ?>
                            </ul>
                        <?php } else { ?>
                            <div class="row" style="margin-top: 12px;">
                                <?php foreach ($items as $item) { ?>
                                    <div class="col-md-4" style="margin-bottom: 16px;">
                                        <div class="panel panel-default">
                                            <div class="panel-body">
                                                <?php if (!empty($item['image'])) { ?>
                                                    <div style="margin-bottom: 10px;">
                                                        <img src="<?php echo html($item['image']); ?>" alt="<?php echo html(!empty($item['name']) ? $item['name'] : $item['title']); ?>" style="max-width: 100%; height: auto;">
                                                    </div>
                                                <?php } ?>
                                                <?php if (!empty($settings['showCategory']) && !empty($item['category'])) { ?>
                                                    <div style="font-size: 12px; color: #6b7280; margin-bottom: 6px;"><?php echo html($item['category']); ?></div>
                                                <?php } ?>
                                                <strong><?php echo html(!empty($item['name']) ? $item['name'] : $item['title']); ?></strong>
                                                <?php if (($preset === 'catalog_cards') && !empty($settings['showPrice']) && !empty($item['price'])) { ?>
                                                    <div style="margin-top: 8px; font-weight: bold;"><?php echo html($item['price']); ?></div>
                                                <?php } ?>
                                                <?php if (($preset === 'team_grid') && !empty($item['role'])) { ?>
                                                    <div style="margin-top: 6px; color: #6b7280;"><?php echo html($item['role']); ?></div>
                                                <?php } ?>
                                                <?php if (($preset === 'team_grid') && !empty($settings['showBios']) && !empty($item['bio'])) { ?>
                                                    <div style="margin-top: 8px;"><?php echo html($item['bio']); ?></div>
                                                <?php } else if (!empty($settings['showExcerpt']) && !empty($item['excerpt'])) { ?>
                                                    <div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div>
                                                <?php } ?>
                                                <?php if (!empty($settings['showDate']) && !empty($item['publishedAt'])) { ?>
                                                    <div style="margin-top: 8px; font-size: 12px; color: #6b7280;"><?php echo html($item['publishedAt']); ?></div>
                                                <?php } ?>
                                            </div>
                                        </div>
                                    </div>
                                <?php } ?>
                            </div>
                        <?php } ?>
                    </div>
                </div>
            <?php } ?>
        </div>
        <?php
        return ob_get_clean();
    }

    protected function renderTemplateSlotPreviewHtml(array $preview) {
        $validation = isset($preview['validation']) && is_array($preview['validation']) ? $preview['validation'] : ['errors' => [], 'warnings' => []];
        $errors = isset($validation['errors']) && is_array($validation['errors']) ? $validation['errors'] : [];
        $warnings = isset($validation['warnings']) && is_array($validation['warnings']) ? $validation['warnings'] : [];
        $slot = isset($preview['slot']) && is_array($preview['slot']) ? $preview['slot'] : [];
        $components = isset($preview['components']) && is_array($preview['components']) ? $preview['components'] : [];
        $title = 'Slot runtime preview';
        $template_key = '__preview__';
        $slot_key = isset($slot['key']) ? $slot['key'] : 'preview_slot';
        $error = '';
        $templatePath = dirname(__DIR__, 4) . '/templates/default/controllers/instant_builder/widgets/template_slot/template_slot.tpl.php';

        ob_start();
        ?>
        <div class="ib-preview-runtime">
            <?php if (!empty($errors)) { ?>
                <div class="alert alert-danger" style="margin-bottom: 12px;">
                    <strong>Ошибки slot validation:</strong>
                    <ul style="margin: 8px 0 0 18px;">
                        <?php foreach ($errors as $message) { ?>
                            <li><?php echo html($message); ?></li>
                        <?php } ?>
                    </ul>
                </div>
            <?php } ?>
            <?php if (!empty($warnings)) { ?>
                <div class="alert alert-warning" style="margin-bottom: 12px;">
                    <strong>Предупреждения slot preview:</strong>
                    <ul style="margin: 8px 0 0 18px;">
                        <?php foreach ($warnings as $message) { ?>
                            <li><?php echo html($message); ?></li>
                        <?php } ?>
                    </ul>
                </div>
            <?php } ?>
            <?php if (file_exists($templatePath)) { include $templatePath; } else { ?>
                <div class="alert alert-danger">Template preview file not found.</div>
            <?php } ?>
        </div>
        <?php
        return ob_get_clean();
    }

    protected function renderTemplateSlotCanvasHtml(array $preview) {
        $slot = isset($preview['slot']) && is_array($preview['slot']) ? $preview['slot'] : [];
        $components = isset($preview['components']) && is_array($preview['components']) ? $preview['components'] : [];
        $title = 'Slot runtime preview';
        $template_key = '__preview__';
        $slot_key = isset($slot['key']) ? $slot['key'] : 'preview_slot';
        $error = '';
        $templatePath = dirname(__DIR__, 4) . '/templates/default/controllers/instant_builder/widgets/template_slot/template_slot.tpl.php';

        ob_start();
        if (file_exists($templatePath)) {
            include $templatePath;
        } else {
            ?>
            <div class="alert alert-danger">Template preview file not found.</div>
            <?php
        }
        return ob_get_clean();
    }

    protected function renderTemplateLayoutPreviewHtml(array $preview) {
        $validation = isset($preview['validation']) && is_array($preview['validation']) ? $preview['validation'] : ['errors' => [], 'warnings' => []];
        $errors = isset($validation['errors']) && is_array($validation['errors']) ? $validation['errors'] : [];
        $warnings = isset($validation['warnings']) && is_array($validation['warnings']) ? $validation['warnings'] : [];
        $template = isset($preview['template']) && is_array($preview['template']) ? $preview['template'] : [];
        $slots = isset($preview['slots']) && is_array($preview['slots']) ? $preview['slots'] : [];

        ob_start();
        ?>
        <div class="ib-preview-runtime">
            <?php if (!empty($errors)) { ?>
                <div class="alert alert-danger" style="margin-bottom: 12px;">
                    <strong>Ошибки template preview:</strong>
                    <ul style="margin: 8px 0 0 18px;">
                        <?php foreach ($errors as $message) { ?>
                            <li><?php echo html($message); ?></li>
                        <?php } ?>
                    </ul>
                </div>
            <?php } ?>
            <?php if (!empty($warnings)) { ?>
                <div class="alert alert-warning" style="margin-bottom: 12px;">
                    <strong>Предупреждения template preview:</strong>
                    <ul style="margin: 8px 0 0 18px;">
                        <?php foreach ($warnings as $message) { ?>
                            <li><?php echo html($message); ?></li>
                        <?php } ?>
                    </ul>
                </div>
            <?php } ?>

            <div class="ib-page-chrome" data-page-chrome>
                <div class="ib-page-chrome__toolbar">
                    <div class="ib-page-chrome__title-group">
                        <strong class="ib-page-chrome__title"><?php echo html(isset($template['title']) ? $template['title'] : 'Template preview'); ?></strong>
                        <?php if (!empty($template['key'])) { ?>
                            <span class="ib-page-chrome__meta">template: <?php echo html($template['key']); ?></span>
                        <?php } ?>
                        <span class="ib-page-chrome__meta">slots: <?php echo count($slots); ?></span>
                    </div>
                    <div class="ib-page-chrome__window-controls">
                        <span></span><span></span><span></span>
                    </div>
                </div>

                <div class="ib-page-chrome__body">
                    <aside class="ib-page-outline">
                        <div class="ib-page-outline__title">Layout outline</div>
                        <?php if (empty($slots)) { ?>
                            <div class="ib-page-outline__empty">В template пока нет slot-ов.</div>
                        <?php } else { ?>
                            <?php foreach ($slots as $slotIndex => $slotPreview) {
                                $slotInfo = isset($slotPreview['slot']) && is_array($slotPreview['slot']) ? $slotPreview['slot'] : [];
                                $slotComponents = isset($slotPreview['components']) && is_array($slotPreview['components']) ? $slotPreview['components'] : [];
                                $slotAnchor = 'ib-slot-canvas-' . preg_replace('/[^a-zA-Z0-9_-]+/', '-', strval(isset($slotInfo['key']) ? $slotInfo['key'] : ('slot-' . $slotIndex)));
                            ?>
                                <a class="ib-page-outline__item" href="#<?php echo html($slotAnchor); ?>" data-preview-slot-link data-slot-key="<?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?>">
                                    <span class="ib-page-outline__slot"><?php echo html(isset($slotInfo['label']) ? $slotInfo['label'] : (isset($slotInfo['key']) ? $slotInfo['key'] : 'slot')); ?></span>
                                    <span class="ib-page-outline__meta"><?php echo count($slotComponents); ?> component(s)</span>
                                </a>
                            <?php } ?>
                        <?php } ?>
                    </aside>

                    <div class="ib-page-frame-wrap">
                        <div class="ib-page-frame">
                            <div class="ib-page-frame__header">
                                <div class="ib-page-frame__eyebrow">Instant Builder Template Preview</div>
                                <div class="ib-page-frame__heading"><?php echo html(isset($template['title']) ? $template['title'] : 'Template preview'); ?></div>
                                <div class="ib-page-frame__subheading">Editor-like page chrome поверх runtime template schema.</div>
                            </div>

                            <?php if (empty($slots)) { ?>
                                <div class="alert alert-info">В template пока нет slot-ов для preview.</div>
                            <?php } else { ?>
                                <?php foreach ($slots as $slotIndex => $slotPreview) {
                                    $slotInfo = isset($slotPreview['slot']) && is_array($slotPreview['slot']) ? $slotPreview['slot'] : [];
                                    $slotComponents = isset($slotPreview['components']) && is_array($slotPreview['components']) ? $slotPreview['components'] : [];
                                    $slotValidation = isset($slotPreview['validation']) && is_array($slotPreview['validation']) ? $slotPreview['validation'] : ['errors' => [], 'warnings' => []];
                                    $slotErrors = isset($slotValidation['errors']) && is_array($slotValidation['errors']) ? $slotValidation['errors'] : [];
                                    $slotWarnings = isset($slotValidation['warnings']) && is_array($slotValidation['warnings']) ? $slotValidation['warnings'] : [];
                                    $slotAnchor = 'ib-slot-canvas-' . preg_replace('/[^a-zA-Z0-9_-]+/', '-', strval(isset($slotInfo['key']) ? $slotInfo['key'] : ('slot-' . $slotIndex)));
                                ?>
                                    <section class="ib-page-slot-frame" id="<?php echo html($slotAnchor); ?>" data-preview-slot-frame data-slot-key="<?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?>">
                                        <div class="ib-page-slot-frame__header">
                                            <div>
                                                <strong><?php echo html(isset($slotInfo['label']) ? $slotInfo['label'] : (isset($slotInfo['key']) ? $slotInfo['key'] : 'slot')); ?></strong>
                                                <div class="ib-page-slot-frame__meta">key: <?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?> | components: <?php echo count($slotComponents); ?></div>
                                            </div>
                                            <div class="ib-page-slot-frame__badges">
                                                <?php if (!empty($slotErrors)) { ?>
                                                    <span class="label label-danger"><?php echo count($slotErrors); ?> error(s)</span>
                                                <?php } ?>
                                                <?php if (!empty($slotWarnings)) { ?>
                                                    <span class="label label-warning"><?php echo count($slotWarnings); ?> warning(s)</span>
                                                <?php } ?>
                                                <?php if (empty($slotErrors) && empty($slotWarnings)) { ?>
                                                    <span class="label label-success">ready</span>
                                                <?php } ?>
                                                <button type="button" class="btn btn-default btn-xs" data-move-slot-from-preview data-direction="up" data-slot-key="<?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?>">Slot up</button>
                                                <button type="button" class="btn btn-default btn-xs" data-move-slot-from-preview data-direction="down" data-slot-key="<?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?>">Slot down</button>
                                                <button type="button" class="btn btn-default btn-xs" data-duplicate-slot data-slot-key="<?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?>">Duplicate slot</button>
                                                <button type="button" class="btn btn-danger btn-xs" data-remove-slot data-slot-key="<?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?>">Remove slot</button>
                                                <button type="button" class="btn btn-default btn-xs" data-jump-to-slot-editor data-slot-key="<?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?>">Jump to editor</button>
                                                <button type="button" class="btn btn-primary btn-xs" data-add-component-from-preview data-slot-key="<?php echo html(isset($slotInfo['key']) ? $slotInfo['key'] : ''); ?>">Add component</button>
                                            </div>
                                        </div>

                                        <?php if (!empty($slotErrors)) { ?>
                                            <div class="alert alert-danger" style="margin-bottom: 12px;">
                                                <ul style="margin: 8px 0 0 18px;">
                                                    <?php foreach ($slotErrors as $message) { ?>
                                                        <li><?php echo html($message); ?></li>
                                                    <?php } ?>
                                                </ul>
                                            </div>
                                        <?php } ?>

                                        <?php if (!empty($slotWarnings)) { ?>
                                            <div class="alert alert-warning" style="margin-bottom: 12px;">
                                                <ul style="margin: 8px 0 0 18px;">
                                                    <?php foreach ($slotWarnings as $message) { ?>
                                                        <li><?php echo html($message); ?></li>
                                                    <?php } ?>
                                                </ul>
                                            </div>
                                        <?php } ?>

                                        <div class="ib-page-slot-frame__canvas">
                                            <?php echo $this->renderTemplateSlotCanvasHtml($slotPreview); ?>
                                        </div>
                                    </section>
                                <?php } ?>
                            <?php } ?>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <?php
        return ob_get_clean();
    }

}
