<?php

class modelInstantBuilder extends cmsModel {

    /**
     * Базовый URL для JSON API: из настроек или автоматически — текущий сайт (где установлен компонент).
     */
    protected function getEffectiveBaseUrl(array $options) {
        $remote = isset($options['instant_json_api']) && is_array($options['instant_json_api']) ? $options['instant_json_api'] : [];
        $baseUrl = rtrim(trim(strval(isset($remote['base_url']) ? $remote['base_url'] : '')), '/');
        if ($baseUrl !== '') {
            return $baseUrl;
        }
        $host = cmsConfig::get('host');
        if (is_string($host) && $host !== '') {
            return rtrim($host, '/');
        }
        return '';
    }

    public static function getDefaultOptions() {
        return [
            'provider' => 'demo',
            'instant_json_api' => [
                'base_url' => '',
                'api_key' => '',
                'timeout' => 8,
                'content_type_methods' => [
                    'news' => ['query' => 'content.get_items.news', 'categories' => 'content.get_categories.news'],
                    'articles' => ['query' => 'content.get_items.articles', 'categories' => 'content.get_categories.articles'],
                    'catalog' => ['query' => 'content.get_items.catalog', 'categories' => 'content.get_categories.catalog'],
                    'team' => ['query' => 'content.get_items.team', 'categories' => 'content.get_categories.team'],
                ],
                'methods' => [
                    'news' => ['query' => 'content.get_items.news', 'categories' => 'content.get_categories.news'],
                    'articles' => ['query' => 'content.get_items.articles', 'categories' => 'content.get_categories.articles'],
                    'catalog' => ['query' => 'content.get_items.catalog', 'categories' => 'content.get_categories.catalog'],
                    'team' => ['query' => 'content.get_items.team', 'categories' => 'content.get_categories.team'],
                ],
            ],
        ];
    }

    public function getRecommendedMethods() {
        $defaults = self::getDefaultOptions();
        return isset($defaults['instant_json_api']['content_type_methods']) ? $defaults['instant_json_api']['content_type_methods'] : [];
    }

    public function getDefinitionsPayload(array $options = []) {
        $runtimeOptions = array_replace_recursive(self::getDefaultOptions(), $options);
        $sources = $this->attachResolvedMethodsToSources($this->loadRegistrySources(), $runtimeOptions);

        return [
            'ok' => true,
            'provider' => $this->resolveProvider($runtimeOptions),
            'sources' => $sources,
        ];
    }

    public function listContentTypes(array $options = []) {
        $definitions = $this->getDefinitionsPayload($options);
        $items = [];

        foreach ($definitions['sources'] as $source) {
            $contentTypes = isset($source['contentTypes']) && is_array($source['contentTypes']) ? $source['contentTypes'] : [];
            foreach ($contentTypes as $contentType) {
                $items[] = $contentType;
            }
        }

        return [
            'ok' => true,
            'provider' => $definitions['provider'],
            'items' => $items,
        ];
    }

    public function listCategories($entityType, $contentTypeId = '', array $options = []) {
        $runtimeOptions = array_replace_recursive(self::getDefaultOptions(), $options);

        return [
            'ok' => true,
            'provider' => $this->resolveProvider($runtimeOptions),
            'items' => $this->providerListCategories($entityType, $contentTypeId, $runtimeOptions),
        ];
    }

    public function queryContent(array $request, array $options = []) {
        $runtimeOptions = array_replace_recursive(self::getDefaultOptions(), $options);
        $result = $this->providerQueryContent($request, $runtimeOptions);

        return [
            'ok' => true,
            'provider' => $this->resolveProvider($runtimeOptions),
            'items' => isset($result['items']) && is_array($result['items']) ? $result['items'] : [],
            'total' => isset($result['total']) ? intval($result['total']) : 0,
        ];
    }

    public function testConnection(array $options = []) {
        $runtimeOptions = array_replace_recursive(self::getDefaultOptions(), $options);
        $provider = $this->resolveProvider($runtimeOptions);
        $remote = isset($runtimeOptions['instant_json_api']) && is_array($runtimeOptions['instant_json_api']) ? $runtimeOptions['instant_json_api'] : [];
        $baseUrl = $this->getEffectiveBaseUrl($runtimeOptions);
        $apiKey = trim(strval(isset($remote['api_key']) ? $remote['api_key'] : ''));
        $checks = [];

        $checks[] = [
            'group' => 'config',
            'label' => 'Provider',
            'status' => $provider === 'instant_json_api' ? 'ok' : 'warning',
            'details' => $provider === 'instant_json_api' ? 'Боевой provider активен.' : 'Сейчас используется demo-режим.',
        ];
        $checks[] = [
            'group' => 'config',
            'label' => 'Базовый URL',
            'status' => $baseUrl ? 'ok' : 'error',
            'details' => $baseUrl ? (isset($remote['base_url']) && trim($remote['base_url']) !== '' ? $baseUrl : 'Текущий сайт (из настроек CMS).') : 'Не задан и не определён из настроек сайта.',
        ];
        $checks[] = [
            'group' => 'config',
            'label' => 'Ключ API',
            'status' => $baseUrl ? ($apiKey ? 'ok' : 'warning') : 'error',
            'details' => $apiKey ? 'Задан.' : ($baseUrl ? 'Не задан — запросы к этому же сайту могут работать без ключа.' : 'Не задан.'),
        ];

        if ($provider !== 'instant_json_api') {
            return [
                'ok' => true,
                'provider' => $provider,
                'message' => 'Компонент работает в demo-режиме. Для боевой проверки переключите provider на instant_json_api.',
                'checks' => $checks,
            ];
        }

        foreach ($this->loadRegistrySources() as $source) {
            $entityType = trim(strval(isset($source['entityType']) ? $source['entityType'] : ''));
            $contentTypes = isset($source['contentTypes']) && is_array($source['contentTypes']) ? $source['contentTypes'] : [];
            foreach ($contentTypes as $contentType) {
                $contentTypeId = trim(strval(isset($contentType['id']) ? $contentType['id'] : ''));
                if ($contentTypeId === '') {
                    continue;
                }

                $queryMethod = $this->remoteMethod($entityType, 'query', $runtimeOptions, $contentTypeId);
                $categoriesMethod = $this->remoteMethod($entityType, 'categories', $runtimeOptions, $contentTypeId);

                $queryMeta = $this->remoteRequestMeta($queryMethod, [
                    'content_type_id' => $contentTypeId,
                    'limit' => 1,
                    'per_page' => 1,
                ], $runtimeOptions);

                $categoriesMeta = $this->remoteRequestMeta($categoriesMethod, [
                    'content_type_id' => $contentTypeId,
                    'contentTypeId' => $contentTypeId,
                ], $runtimeOptions);

                $checks[] = [
                    'group' => 'query',
                    'entityType' => $entityType,
                    'contentTypeId' => $contentTypeId,
                    'method' => $queryMethod,
                    'label' => 'Query: ' . $contentTypeId,
                    'status' => !empty($queryMeta['ok']) ? 'ok' : 'error',
                    'itemsCount' => count($this->extractRemoteItems(isset($queryMeta['payload']) ? $queryMeta['payload'] : null)),
                    'details' => !empty($queryMeta['ok']) ? 'Метод ответил корректно.' : strval(isset($queryMeta['error']) ? $queryMeta['error'] : 'Ошибка запроса.'),
                    'url' => isset($queryMeta['url']) ? $queryMeta['url'] : '',
                ];

                $checks[] = [
                    'group' => 'categories',
                    'entityType' => $entityType,
                    'contentTypeId' => $contentTypeId,
                    'method' => $categoriesMethod,
                    'label' => 'Categories: ' . $contentTypeId,
                    'status' => !empty($categoriesMeta['ok']) ? 'ok' : 'error',
                    'itemsCount' => count($this->extractRemoteItems(isset($categoriesMeta['payload']) ? $categoriesMeta['payload'] : null)),
                    'details' => !empty($categoriesMeta['ok']) ? 'Метод ответил корректно.' : strval(isset($categoriesMeta['error']) ? $categoriesMeta['error'] : 'Ошибка запроса.'),
                    'url' => isset($categoriesMeta['url']) ? $categoriesMeta['url'] : '',
                ];
            }
        }

        $hasErrors = false;
        foreach ($checks as $check) {
            if (isset($check['status']) && $check['status'] === 'error') {
                $hasErrors = true;
                break;
            }
        }

        return [
            'ok' => !$hasErrors,
            'provider' => $provider,
            'message' => $hasErrors ? 'Проверка завершена с ошибками. См. таблицу статусов.' : 'Проверка InstantCMS JSON API выполнена успешно.',
            'checks' => $checks,
        ];
    }

    public function getWidgetSchemaPayload() {
        return [
            'ok' => true,
            'widgets' => $this->loadWidgetDefinitions(),
            'templates' => $this->loadTemplateSchema(),
            'layouts' => $this->loadTemplateLayouts(),
        ];
    }

    public function listTemplateLayouts() {
        return [
            'ok' => true,
            'templates' => $this->buildTemplateRuntimeCatalog(),
        ];
    }

    public function saveTemplateLayout($templateKey, array $layout) {
        $templateKey = trim(strval($templateKey));
        if ($templateKey === '') {
            return [
                'ok' => false,
                'error' => 'templateKey is required.',
            ];
        }

        $payload = $this->loadJsonFile($this->templateLayoutsPath());
        $templates = isset($payload['templates']) && is_array($payload['templates']) ? $payload['templates'] : [];
        $normalized = $this->normalizeTemplateLayout(array_merge($layout, ['templateKey' => $templateKey]));
        $updated = false;

        foreach ($templates as $index => $template) {
            $currentKey = trim(strval(isset($template['templateKey']) ? $template['templateKey'] : ''));
            if ($currentKey === $templateKey) {
                $templates[$index] = $normalized;
                $updated = true;
                break;
            }
        }

        if (!$updated) {
            $templates[] = $normalized;
        }

        $ok = $this->writeJsonFile($this->templateLayoutsPath(), ['templates' => array_values($templates)]);
        if (!$ok) {
            return [
                'ok' => false,
                'error' => 'Не удалось сохранить template layout. Проверьте права на запись.',
            ];
        }

        return [
            'ok' => true,
            'message' => 'Template layout сохранен.',
            'template' => $normalized,
        ];
    }

    public function getTemplateSlotRuntime($templateKey, $slotKey, array $options = []) {
        $runtimeOptions = array_replace_recursive(self::getDefaultOptions(), $options);
        $catalog = $this->buildTemplateRuntimeCatalog();

        foreach ($catalog as $template) {
            if (trim(strval(isset($template['key']) ? $template['key'] : '')) !== trim(strval($templateKey))) {
                continue;
            }

            $slots = isset($template['slots']) && is_array($template['slots']) ? $template['slots'] : [];
            foreach ($slots as $slot) {
                if (trim(strval(isset($slot['key']) ? $slot['key'] : '')) !== trim(strval($slotKey))) {
                    continue;
                }

                $runtimeComponents = [];
                $components = isset($slot['components']) && is_array($slot['components']) ? $slot['components'] : [];
                foreach ($components as $component) {
                    $type = trim(strval(isset($component['type']) ? $component['type'] : ''));
                    if ($type === 'source') {
                        $runtimeComponents[] = $this->buildSourceWidgetPayload($component, $runtimeOptions);
                    } else if ($type === 'schema_block') {
                        $runtimeComponents[] = $this->buildSchemaBlockPayload($component, $runtimeOptions);
                    } else if ($type === 'builder_block') {
                        $runtimeComponents[] = $this->buildBuilderBlockPayload($component, $runtimeOptions);
                    } else {
                        $runtimeComponents[] = [
                            'type' => $type ?: 'unknown',
                            'title' => strval(isset($component['title']) ? $component['title'] : ''),
                            'unsupported' => true,
                        ];
                    }
                }

                return [
                    'ok' => true,
                    'template' => $template,
                    'slot' => $slot,
                    'components' => $runtimeComponents,
                ];
            }
        }

        return [
            'ok' => false,
            'error' => 'Template slot not found.',
            'components' => [],
        ];
    }

    public function buildSourceWidgetPayload(array $config, array $options = []) {
        $entityType = trim(strval(isset($config['entityType']) ? $config['entityType'] : 'news'));
        $contentTypeId = trim(strval(isset($config['contentTypeId']) ? $config['contentTypeId'] : $entityType));
        $categoryId = trim(strval(isset($config['categoryId']) ? $config['categoryId'] : ''));
        $sort = trim(strval(isset($config['sort']) ? $config['sort'] : 'date_desc'));
        $view = trim(strval(isset($config['view']) ? $config['view'] : 'cards'));
        $limit = intval(isset($config['limit']) ? $config['limit'] : 3);
        $featuredOnly = $this->normalizeBool(isset($config['featuredOnly']) ? $config['featuredOnly'] : false, false);
        $title = trim(strval(isset($config['title']) ? $config['title'] : ''));

        $result = $this->queryContent([
            'entityType' => $entityType,
            'contentTypeId' => $contentTypeId ?: null,
            'categoryIds' => $categoryId ? [$categoryId] : [],
            'limit' => $limit > 0 ? $limit : 3,
            'sort' => $sort ?: 'date_desc',
            'featuredOnly' => $featuredOnly,
        ], $options);

        return [
            'type' => 'source',
            'title' => $title,
            'entity_type' => $entityType,
            'content_type_id' => $contentTypeId,
            'view' => $view ?: 'cards',
            'items' => isset($result['items']) && is_array($result['items']) ? $result['items'] : [],
        ];
    }

    public function buildBuilderBlockPayload(array $config, array $options = []) {
        $normalized = $this->normalizeTemplateComponent(array_merge($config, ['type' => 'builder_block']));
        $settings = isset($normalized['settings']) && is_array($normalized['settings']) ? $normalized['settings'] : [];
        return [
            'type' => 'builder_block',
            'title' => strval(isset($normalized['title']) ? $normalized['title'] : ''),
            'block_type' => strval(isset($normalized['blockType']) ? $normalized['blockType'] : ''),
            'settings' => $settings,
            'unsupported' => false,
        ];
    }

    public function buildSchemaBlockPayload(array $config, array $options = []) {
        $preset = trim(strval(isset($config['preset']) ? $config['preset'] : ''));
        $schemaKind = trim(strval(isset($config['schemaKind']) ? $config['schemaKind'] : 'collection'));
        $schemaContract = trim(strval(isset($config['schemaContract']) ? $config['schemaContract'] : $this->schemaContractForPreset($preset)));
        $contentModel = trim(strval(isset($config['contentModel']) ? $config['contentModel'] : ''));
        $entityType = trim(strval(isset($config['entityType']) ? $config['entityType'] : 'news'));
        $contentTypeId = trim(strval(isset($config['contentTypeId']) ? $config['contentTypeId'] : $entityType));
        $categoryId = trim(strval(isset($config['categoryId']) ? $config['categoryId'] : ''));
        $sort = trim(strval(isset($config['sort']) ? $config['sort'] : 'date_desc'));
        $view = trim(strval(isset($config['view']) ? $config['view'] : 'cards'));
        $limit = intval(isset($config['limit']) ? $config['limit'] : 3);
        $featuredOnly = $this->normalizeBool(isset($config['featuredOnly']) ? $config['featuredOnly'] : false, false);
        $settings = isset($config['settings']) && is_array($config['settings']) ? $config['settings'] : [];
        $dsl = !empty($config['dsl']) && is_array($config['dsl']) ? $this->normalizeSchemaDsl($config['dsl']) : $this->defaultDslForPreset($preset);
        $sections = !empty($config['sections']) && is_array($config['sections']) ? $this->normalizeSchemaSections($config['sections']) : $this->defaultSchemaSectionsForPreset($preset);
        $resolvedDsl = $this->resolveDslFromSections($sections, $dsl);

        $result = $this->queryContent([
            'entityType' => $entityType,
            'contentTypeId' => $contentTypeId ?: null,
            'categoryIds' => $categoryId ? [$categoryId] : [],
            'limit' => $limit > 0 ? $limit : 3,
            'sort' => $sort ?: 'date_desc',
            'featuredOnly' => $featuredOnly,
        ], $options);

        $items = isset($result['items']) && is_array($result['items']) ? $result['items'] : [];

        return [
            'type' => 'schema_block',
            'schema_kind' => $schemaKind ?: 'collection',
            'schema_contract' => $schemaContract ?: 'content_list',
            'preset' => $preset,
            'content_model' => $contentModel ?: $this->contentModelForEntityType($entityType),
            'title' => strval(isset($settings['title']) ? $settings['title'] : ''),
            'subtitle' => strval(isset($settings['subtitle']) ? $settings['subtitle'] : ''),
            'entity_type' => $entityType,
            'content_type_id' => $contentTypeId,
            'view' => $view ?: 'cards',
            'dsl' => $resolvedDsl,
            'schema_sections' => $sections,
            'settings' => $settings,
            'items' => $this->mapSchemaBlockItems($contentModel ?: $this->contentModelForEntityType($entityType), $items),
        ];
    }

    public function previewSchemaBlock(array $config, array $options = [], array $seedValidation = []) {
        $normalized = $this->normalizeTemplateComponent(array_merge($config, ['type' => 'schema_block']));
        $validation = $this->validateSchemaBlockConfig($normalized);

        if (!empty($seedValidation['errors']) && is_array($seedValidation['errors'])) {
            $validation['errors'] = array_values(array_unique(array_merge($validation['errors'], $seedValidation['errors'])));
        }
        if (!empty($seedValidation['warnings']) && is_array($seedValidation['warnings'])) {
            $validation['warnings'] = array_values(array_unique(array_merge($validation['warnings'], $seedValidation['warnings'])));
        }

        $runtime = [];
        if (empty($validation['errors'])) {
            try {
                $runtime = $this->buildSchemaBlockPayload($normalized, $options);
            } catch (Exception $e) {
                $validation['errors'][] = $e->getMessage();
            }
        }

        return [
            'ok' => empty($validation['errors']),
            'validation' => $validation,
            'config' => $normalized,
            'runtime' => $runtime,
        ];
    }

    public function previewTemplateSlot(array $slot, array $options = [], array $seedValidation = []) {
        $runtimeOptions = array_replace_recursive(self::getDefaultOptions(), $options);
        $slotKey = trim(strval(isset($slot['key']) ? $slot['key'] : 'preview_slot'));
        $components = isset($slot['components']) && is_array($slot['components']) ? $slot['components'] : [];
        $runtimeComponents = [];
        $validation = [
            'errors' => [],
            'warnings' => [],
        ];

        if (!empty($seedValidation['errors']) && is_array($seedValidation['errors'])) {
            $validation['errors'] = array_values(array_unique(array_merge($validation['errors'], $seedValidation['errors'])));
        }
        if (!empty($seedValidation['warnings']) && is_array($seedValidation['warnings'])) {
            $validation['warnings'] = array_values(array_unique(array_merge($validation['warnings'], $seedValidation['warnings'])));
        }

        $slotValidation = $this->validateTemplateSlotConfig($slot);
        $validation['errors'] = array_values(array_unique(array_merge($validation['errors'], $slotValidation['errors'])));
        $validation['warnings'] = array_values(array_unique(array_merge($validation['warnings'], $slotValidation['warnings'])));

        foreach ($components as $index => $component) {
            $normalized = $this->normalizeTemplateComponent($component);
            $type = trim(strval(isset($normalized['type']) ? $normalized['type'] : ''));

            try {
                if ($type === 'source') {
                    $runtimeComponents[] = $this->buildSourceWidgetPayload($normalized, $runtimeOptions);
                    continue;
                }

                if ($type === 'schema_block') {
                    $componentValidation = $this->validateSchemaBlockConfig($normalized);
                    foreach ($componentValidation['errors'] as $error) {
                        $validation['errors'][] = 'Component #' . ($index + 1) . ': ' . $error;
                    }
                    foreach ($componentValidation['warnings'] as $warning) {
                        $validation['warnings'][] = 'Component #' . ($index + 1) . ': ' . $warning;
                    }

                    if (empty($componentValidation['errors'])) {
                        $runtimeComponents[] = $this->buildSchemaBlockPayload($normalized, $runtimeOptions);
                    }
                    continue;
                }

                if ($type === 'builder_block') {
                    $runtimeComponents[] = $this->buildBuilderBlockPayload($normalized, $runtimeOptions);
                    continue;
                }

                $validation['warnings'][] = 'Component #' . ($index + 1) . ': type "' . $type . '" пока не поддерживается в slot preview.';
                $runtimeComponents[] = [
                    'type' => $type ?: 'unknown',
                    'title' => strval(isset($normalized['title']) ? $normalized['title'] : ''),
                    'unsupported' => true,
                ];
            } catch (Exception $e) {
                $validation['errors'][] = 'Component #' . ($index + 1) . ': ' . $e->getMessage();
            }
        }

        $validation['errors'] = array_values(array_unique($validation['errors']));
        $validation['warnings'] = array_values(array_unique($validation['warnings']));

        return [
            'ok' => empty($validation['errors']),
            'slot' => [
                'key' => $slotKey,
                'label' => strval(isset($slot['label']) ? $slot['label'] : $slotKey),
                'allowedWidgets' => isset($slot['allowedWidgets']) && is_array($slot['allowedWidgets']) ? $slot['allowedWidgets'] : ['source', 'schema_block'],
            ],
            'components' => $runtimeComponents,
            'validation' => $validation,
        ];
    }

    public function previewTemplateLayout(array $template, array $options = [], array $seedValidation = []) {
        $templateKey = trim(strval(isset($template['key']) ? $template['key'] : 'preview_template'));
        $templateTitle = trim(strval(isset($template['title']) ? $template['title'] : $templateKey));
        $slots = isset($template['slots']) && is_array($template['slots']) ? $template['slots'] : [];
        $validation = [
            'errors' => [],
            'warnings' => [],
        ];
        $previewSlots = [];

        if (!empty($seedValidation['errors']) && is_array($seedValidation['errors'])) {
            $validation['errors'] = array_values(array_unique(array_merge($validation['errors'], $seedValidation['errors'])));
        }
        if (!empty($seedValidation['warnings']) && is_array($seedValidation['warnings'])) {
            $validation['warnings'] = array_values(array_unique(array_merge($validation['warnings'], $seedValidation['warnings'])));
        }

        $templateValidation = $this->validateTemplateLayoutConfig($template);
        $validation['errors'] = array_values(array_unique(array_merge($validation['errors'], $templateValidation['errors'])));
        $validation['warnings'] = array_values(array_unique(array_merge($validation['warnings'], $templateValidation['warnings'])));

        foreach ($slots as $index => $slot) {
            $slotPreview = $this->previewTemplateSlot($slot, $options);
            $previewSlots[] = $slotPreview;

            $slotErrors = isset($slotPreview['validation']['errors']) && is_array($slotPreview['validation']['errors']) ? $slotPreview['validation']['errors'] : [];
            $slotWarnings = isset($slotPreview['validation']['warnings']) && is_array($slotPreview['validation']['warnings']) ? $slotPreview['validation']['warnings'] : [];
            foreach ($slotErrors as $message) {
                $validation['errors'][] = 'Slot #' . ($index + 1) . ': ' . $message;
            }
            foreach ($slotWarnings as $message) {
                $validation['warnings'][] = 'Slot #' . ($index + 1) . ': ' . $message;
            }
        }

        $validation['errors'] = array_values(array_unique($validation['errors']));
        $validation['warnings'] = array_values(array_unique($validation['warnings']));

        return [
            'ok' => empty($validation['errors']),
            'template' => [
                'key' => $templateKey,
                'title' => $templateTitle ?: $templateKey,
            ],
            'slots' => $previewSlots,
            'validation' => $validation,
        ];
    }

    protected function componentRoot() {
        return __DIR__;
    }

    protected function registryPath() {
        return $this->componentRoot() . '/data/registry.json';
    }

    protected function demoDataPath() {
        return $this->componentRoot() . '/data/demo-data.json';
    }

    protected function widgetDefinitionsPath() {
        return $this->componentRoot() . '/data/widget-definitions.json';
    }

    protected function templateSchemaPath() {
        return $this->componentRoot() . '/data/template-schema.json';
    }

    protected function templateLayoutsPath() {
        return $this->componentRoot() . '/data/template-layouts.json';
    }

    protected function loadJsonFile($path) {
        if (!file_exists($path)) {
            return [];
        }

        $raw = file_get_contents($path);
        $parsed = json_decode($raw ?: '{}', true);

        return is_array($parsed) ? $parsed : [];
    }

    protected function writeJsonFile($path, array $payload) {
        $json = json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json === false) {
            return false;
        }

        return @file_put_contents($path, $json . PHP_EOL) !== false;
    }

    protected function loadRegistrySources() {
        $registry = $this->loadJsonFile($this->registryPath());
        return isset($registry['sources']) && is_array($registry['sources']) ? $registry['sources'] : [];
    }

    protected function loadDemoItems() {
        $payload = $this->loadJsonFile($this->demoDataPath());
        return isset($payload['items']) && is_array($payload['items']) ? $payload['items'] : [];
    }

    protected function loadWidgetDefinitions() {
        $payload = $this->loadJsonFile($this->widgetDefinitionsPath());
        return isset($payload['widgets']) && is_array($payload['widgets']) ? $payload['widgets'] : [];
    }

    protected function loadTemplateSchema() {
        $payload = $this->loadJsonFile($this->templateSchemaPath());
        return isset($payload['templates']) && is_array($payload['templates']) ? $payload['templates'] : [];
    }

    protected function loadTemplateLayouts() {
        $payload = $this->loadJsonFile($this->templateLayoutsPath());
        $templates = isset($payload['templates']) && is_array($payload['templates']) ? $payload['templates'] : [];
        return array_values(array_map([$this, 'normalizeTemplateLayout'], $templates));
    }

    protected function resolveProvider(array $options) {
        $provider = trim(strval(isset($options['provider']) ? $options['provider'] : 'demo'));
        if ($provider === '') {
            $provider = 'demo';
        }

        if ($provider === 'instant_json_api') {
            if ($this->getEffectiveBaseUrl($options) !== '') {
                return 'instant_json_api';
            }
        }

        return 'demo';
    }

    protected function attachResolvedMethodsToSources(array $sources, array $options) {
        foreach ($sources as $sourceIndex => $source) {
            $entityType = trim(strval(isset($source['entityType']) ? $source['entityType'] : ''));
            $contentTypes = isset($source['contentTypes']) && is_array($source['contentTypes']) ? $source['contentTypes'] : [];
            foreach ($contentTypes as $contentTypeIndex => $contentType) {
                $contentTypeId = trim(strval(isset($contentType['id']) ? $contentType['id'] : ''));
                $sources[$sourceIndex]['contentTypes'][$contentTypeIndex]['queryMethod'] = $this->remoteMethod($entityType, 'query', $options, $contentTypeId);
                $sources[$sourceIndex]['contentTypes'][$contentTypeIndex]['categoriesMethod'] = $this->remoteMethod($entityType, 'categories', $options, $contentTypeId);
            }
        }

        return $sources;
    }

    protected function findSourceDefinition($entityType) {
        foreach ($this->loadRegistrySources() as $source) {
            if (trim(strval(isset($source['entityType']) ? $source['entityType'] : '')) === trim(strval($entityType))) {
                return $source;
            }
        }
        return null;
    }

    protected function providerListCategories($entityType, $contentTypeId, array $options) {
        if ($this->resolveProvider($options) === 'instant_json_api') {
            $remote = $this->remoteCategories($entityType, $contentTypeId, $options);
            if (!empty($remote)) {
                return $remote;
            }
        }

        $source = $this->findSourceDefinition($entityType);
        $categories = $source && isset($source['categories']) && is_array($source['categories']) ? $source['categories'] : [];

        if (!$contentTypeId) {
            return $categories;
        }

        return array_values(array_filter($categories, function($category) use ($contentTypeId) {
            $currentContentTypeId = trim(strval(isset($category['contentTypeId']) ? $category['contentTypeId'] : ''));
            return !$currentContentTypeId || $currentContentTypeId === trim(strval($contentTypeId));
        }));
    }

    protected function providerQueryContent(array $request, array $options) {
        if ($this->resolveProvider($options) === 'instant_json_api') {
            $remote = $this->remoteQuery($request, $options);
            if ($remote) {
                return $remote;
            }
        }

        return $this->demoQuery($request);
    }

    protected function demoQuery(array $request) {
        $entityType = trim(strval(isset($request['entityType']) ? $request['entityType'] : ''));
        $contentTypeId = trim(strval(isset($request['contentTypeId']) ? $request['contentTypeId'] : ''));
        $categoryIds = isset($request['categoryIds']) && is_array($request['categoryIds']) ? array_values($request['categoryIds']) : [];
        $featuredOnly = $this->normalizeBool(isset($request['featuredOnly']) ? $request['featuredOnly'] : false, false);
        $sort = trim(strval(isset($request['sort']) ? $request['sort'] : 'date_desc'));
        $limit = isset($request['limit']) ? intval($request['limit']) : 0;

        $items = array_values(array_filter($this->loadDemoItems(), function($item) use ($entityType, $contentTypeId, $categoryIds, $featuredOnly) {
            if (trim(strval(isset($item['entityType']) ? $item['entityType'] : '')) !== $entityType) {
                return false;
            }
            if ($contentTypeId && trim(strval(isset($item['contentTypeId']) ? $item['contentTypeId'] : '')) !== $contentTypeId) {
                return false;
            }
            if ($featuredOnly && !$this->normalizeBool(isset($item['featured']) ? $item['featured'] : false, false)) {
                return false;
            }
            if (!empty($categoryIds) && !in_array(strval(isset($item['categoryId']) ? $item['categoryId'] : ''), array_map('strval', $categoryIds), true)) {
                return false;
            }
            return true;
        }));

        $this->sortItems($items, $sort);
        $total = count($items);
        if ($limit > 0) {
            $items = array_slice($items, 0, $limit);
        }

        return [
            'items' => array_values(array_map([$this, 'normalizeDemoItem'], $items)),
            'total' => $total,
        ];
    }

    protected function normalizeDemoItem($item) {
        return [
            'id' => strval(isset($item['id']) ? $item['id'] : ''),
            'title' => strval(isset($item['title']) ? $item['title'] : ''),
            'excerpt' => strval(isset($item['excerpt']) ? $item['excerpt'] : ''),
            'image' => strval(isset($item['image']) ? $item['image'] : ''),
            'url' => strval(isset($item['url']) ? $item['url'] : ''),
            'publishedAt' => strval(isset($item['publishedAt']) ? $item['publishedAt'] : ''),
            'category' => isset($item['category']) && is_array($item['category']) ? $item['category'] : null,
            'badges' => isset($item['badges']) && is_array($item['badges']) ? array_values($item['badges']) : [],
            'extra' => isset($item['extra']) && is_array($item['extra']) ? $item['extra'] : new stdClass(),
        ];
    }

    protected function normalizeBool($value, $default = false) {
        if (is_bool($value)) {
            return $value;
        }

        $raw = strtolower(trim(strval($value)));
        if ($raw === '1' || $raw === 'true' || $raw === 'yes') {
            return true;
        }
        if ($raw === '0' || $raw === 'false' || $raw === 'no') {
            return false;
        }

        return $default;
    }

    protected function sortItems(&$items, $sort) {
        if ($sort === 'manual') {
            usort($items, function($a, $b) {
                return intval(isset($a['manualOrder']) ? $a['manualOrder'] : 0) <=> intval(isset($b['manualOrder']) ? $b['manualOrder'] : 0);
            });
            return;
        }

        if ($sort === 'popular') {
            usort($items, function($a, $b) {
                return intval(isset($b['popularity']) ? $b['popularity'] : 0) <=> intval(isset($a['popularity']) ? $a['popularity'] : 0);
            });
            return;
        }

        usort($items, function($a, $b) use ($sort) {
            $left = strtotime(strval(isset($a['publishedAt']) ? $a['publishedAt'] : '')) ?: 0;
            $right = strtotime(strval(isset($b['publishedAt']) ? $b['publishedAt'] : '')) ?: 0;
            return $sort === 'date_asc' ? ($left <=> $right) : ($right <=> $left);
        });
    }

    protected function remoteMethod($entityType, $kind, array $options, $contentTypeId = '') {
        $contentTypeId = trim(strval($contentTypeId));
        if ($contentTypeId !== '') {
            $contentTypeMethod = $this->remoteContentTypeMethod($contentTypeId, $kind, $options);
            if ($contentTypeMethod !== '') {
                return $contentTypeMethod;
            }
        }

        $remote = isset($options['instant_json_api']) && is_array($options['instant_json_api']) ? $options['instant_json_api'] : [];
        $methods = isset($remote['methods']) && is_array($remote['methods']) ? $remote['methods'] : [];
        $entityMethods = isset($methods[$entityType]) && is_array($methods[$entityType]) ? $methods[$entityType] : [];
        return trim(strval(isset($entityMethods[$kind]) ? $entityMethods[$kind] : ''));
    }

    protected function remoteContentTypeMethod($contentTypeId, $kind, array $options) {
        $remote = isset($options['instant_json_api']) && is_array($options['instant_json_api']) ? $options['instant_json_api'] : [];
        $methods = isset($remote['content_type_methods']) && is_array($remote['content_type_methods']) ? $remote['content_type_methods'] : [];
        $contentTypeMethods = isset($methods[$contentTypeId]) && is_array($methods[$contentTypeId]) ? $methods[$contentTypeId] : [];
        $configured = trim(strval(isset($contentTypeMethods[$kind]) ? $contentTypeMethods[$kind] : ''));
        if ($configured !== '') {
            return $configured;
        }

        $customJson = trim(strval(isset($remote['content_type_methods_custom']) ? $remote['content_type_methods_custom'] : ''));
        if ($customJson !== '') {
            $decoded = @json_decode($customJson, true);
            if (is_array($decoded) && isset($decoded[$contentTypeId]) && is_array($decoded[$contentTypeId])) {
                $customMethod = trim(strval(isset($decoded[$contentTypeId][$kind]) ? $decoded[$contentTypeId][$kind] : ''));
                if ($customMethod !== '') {
                    return $customMethod;
                }
            }
        }

        if ($kind === 'query') {
            return 'content.get_items.' . $contentTypeId;
        }
        if ($kind === 'categories') {
            return 'content.get_categories.' . $contentTypeId;
        }

        return '';
    }

    protected function remoteRequest($methodName, array $params, array $options) {
        $meta = $this->remoteRequestMeta($methodName, $params, $options);
        return !empty($meta['ok']) ? $meta['payload'] : null;
    }

    protected function remoteRequestMeta($methodName, array $params, array $options) {
        $remote = isset($options['instant_json_api']) && is_array($options['instant_json_api']) ? $options['instant_json_api'] : [];
        $baseUrl = $this->getEffectiveBaseUrl($options);
        $apiKey = trim(strval(isset($remote['api_key']) ? $remote['api_key'] : ''));
        $timeout = intval(isset($remote['timeout']) ? $remote['timeout'] : 8);

        if (!$baseUrl || !$methodName) {
            return [
                'ok' => false,
                'error' => 'Не задан базовый URL (и не определён текущий сайт) или имя метода.',
                'payload' => null,
                'url' => '',
            ];
        }

        $query = array_merge($params, $apiKey !== '' ? ['api_key' => $apiKey] : []);
        $url = $baseUrl . '/api/method/' . rawurlencode($methodName) . '?' . http_build_query($query);
        $errorMessage = '';

        $context = stream_context_create([
            'http' => [
                'method' => 'GET',
                'timeout' => $timeout > 0 ? $timeout : 8,
                'header' => "Accept: application/json\r\n",
            ],
        ]);

        set_error_handler(function($severity, $message) use (&$errorMessage) {
            $errorMessage = $message;
            return true;
        });

        $raw = file_get_contents($url, false, $context);
        restore_error_handler();

        if ($raw === false) {
            return [
                'ok' => false,
                'error' => $errorMessage ?: 'HTTP request failed.',
                'payload' => null,
                'url' => $url,
            ];
        }

        $payload = json_decode($raw, true);
        if (!is_array($payload)) {
            return [
                'ok' => false,
                'error' => 'Некорректный JSON в ответе API.',
                'payload' => null,
                'url' => $url,
            ];
        }

        if (isset($payload['error'])) {
            return [
                'ok' => false,
                'error' => $this->stringifyApiError($payload['error']),
                'payload' => $payload,
                'url' => $url,
            ];
        }

        return [
            'ok' => true,
            'error' => '',
            'payload' => isset($payload['response']) ? $payload['response'] : $payload,
            'url' => $url,
        ];
    }

    protected function stringifyApiError($error) {
        if (is_string($error)) {
            return $error;
        }
        if (is_array($error)) {
            if (isset($error['message'])) {
                return strval($error['message']);
            }
            return json_encode($error, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }
        return 'Unknown API error';
    }

    protected function remoteCategories($entityType, $contentTypeId, array $options) {
        $methodName = $this->remoteMethod($entityType, 'categories', $options, $contentTypeId);
        if (!$methodName) {
            return [];
        }

        $payload = $this->remoteRequest($methodName, [
            'content_type_id' => $contentTypeId,
            'contentTypeId' => $contentTypeId,
        ], $options);

        $items = $this->extractRemoteItems($payload);
        $normalized = [];
        foreach ($items as $item) {
            $normalizedItem = $this->normalizeRemoteCategory($item, $entityType, $contentTypeId);
            if ($normalizedItem) {
                $normalized[] = $normalizedItem;
            }
        }

        return $normalized;
    }

    protected function remoteQuery(array $request, array $options) {
        $entityType = trim(strval(isset($request['entityType']) ? $request['entityType'] : ''));
        $contentTypeId = trim(strval(isset($request['contentTypeId']) ? $request['contentTypeId'] : ''));
        $methodName = $this->remoteMethod($entityType, 'query', $options, $contentTypeId);
        if (!$methodName) {
            return null;
        }

        $categoryIds = isset($request['categoryIds']) && is_array($request['categoryIds']) ? array_values($request['categoryIds']) : [];
        $params = [
            'content_type_id' => $contentTypeId,
            'contentTypeId' => $contentTypeId,
            'category_id' => !empty($categoryIds) ? $categoryIds[0] : '',
            'category_ids' => !empty($categoryIds) ? implode(',', $categoryIds) : '',
            'limit' => isset($request['limit']) ? intval($request['limit']) : 0,
            'per_page' => isset($request['limit']) ? intval($request['limit']) : 0,
            'sort' => isset($request['sort']) ? $request['sort'] : '',
            'featured_only' => $this->normalizeBool(isset($request['featuredOnly']) ? $request['featuredOnly'] : false, false) ? 1 : 0,
            'featuredOnly' => $this->normalizeBool(isset($request['featuredOnly']) ? $request['featuredOnly'] : false, false) ? 1 : 0,
        ];

        if (isset($request['filters']) && is_array($request['filters'])) {
            foreach ($request['filters'] as $key => $value) {
                $params[$key] = $value;
            }
        }

        $payload = $this->remoteRequest($methodName, $params, $options);
        if (!$payload) {
            return null;
        }

        $items = $this->extractRemoteItems($payload);
        $normalized = [];
        foreach ($items as $item) {
            $normalizedItem = $this->normalizeRemoteItem($item);
            if ($normalizedItem) {
                $normalized[] = $normalizedItem;
            }
        }

        return [
            'items' => $normalized,
            'total' => isset($payload['total']) ? intval($payload['total']) : count($normalized),
        ];
    }

    protected function extractRemoteItems($payload) {
        if (isset($payload['items']) && is_array($payload['items'])) {
            return $payload['items'];
        }
        if (isset($payload['list']) && is_array($payload['list'])) {
            return $payload['list'];
        }
        if (is_array($payload) && isset($payload[0])) {
            return $payload;
        }
        return [];
    }

    protected function normalizeRemoteCategory($raw, $entityType, $contentTypeId = '') {
        if (!is_array($raw)) {
            return null;
        }

        $id = trim(strval(isset($raw['id']) ? $raw['id'] : (isset($raw['slug']) ? $raw['slug'] : '')));
        $label = trim(strval(isset($raw['label']) ? $raw['label'] : (isset($raw['title']) ? $raw['title'] : (isset($raw['name']) ? $raw['name'] : ''))));
        if (!$id || !$label) {
            return null;
        }

        return [
            'id' => $id,
            'label' => $label,
            'entityType' => $entityType,
            'contentTypeId' => $contentTypeId ?: null,
        ];
    }

    protected function normalizeRemoteItem($raw) {
        if (!is_array($raw)) {
            return null;
        }

        $id = trim(strval(isset($raw['id']) ? $raw['id'] : (isset($raw['slug']) ? $raw['slug'] : '')));
        $title = trim(strval(isset($raw['title']) ? $raw['title'] : (isset($raw['name']) ? $raw['name'] : '')));
        $url = trim(strval(isset($raw['url']) ? $raw['url'] : (isset($raw['href']) ? $raw['href'] : (isset($raw['slug']) ? '/' . ltrim(strval($raw['slug']), '/') : ''))));
        if (!$id || !$title || !$url) {
            return null;
        }

        $image = '';
        foreach (['image', 'cover', 'photo', 'image_url'] as $key) {
            if (isset($raw[$key]) && trim(strval($raw[$key])) !== '') {
                $image = trim(strval($raw[$key]));
                break;
            }
        }

        $publishedAt = '';
        foreach (['publishedAt', 'date', 'pubdate', 'created_at'] as $key) {
            if (isset($raw[$key]) && trim(strval($raw[$key])) !== '') {
                $publishedAt = trim(strval($raw[$key]));
                break;
            }
        }

        $excerpt = '';
        foreach (['excerpt', 'summary', 'description'] as $key) {
            if (isset($raw[$key]) && trim(strval($raw[$key])) !== '') {
                $excerpt = trim(strval($raw[$key]));
                break;
            }
        }

        $badges = [];
        if (isset($raw['badges']) && is_array($raw['badges'])) {
            foreach ($raw['badges'] as $badge) {
                $value = trim(strval($badge));
                if ($value !== '') {
                    $badges[] = $value;
                }
            }
        }

        $extra = [];
        foreach (['price', 'priceText', 'role', 'author', 'readingTime'] as $key) {
            if (isset($raw[$key]) && $raw[$key] !== '') {
                $extra[$key] = $raw[$key];
            }
        }

        $category = null;
        if (isset($raw['category']) && is_array($raw['category'])) {
            $category = [
                'id' => trim(strval(isset($raw['category']['id']) ? $raw['category']['id'] : (isset($raw['category']['slug']) ? $raw['category']['slug'] : ''))),
                'label' => trim(strval(isset($raw['category']['label']) ? $raw['category']['label'] : (isset($raw['category']['title']) ? $raw['category']['title'] : (isset($raw['category']['name']) ? $raw['category']['name'] : '')))),
                'slug' => trim(strval(isset($raw['category']['slug']) ? $raw['category']['slug'] : '')),
            ];
        }

        return [
            'id' => $id,
            'title' => $title,
            'excerpt' => $excerpt,
            'image' => $image,
            'url' => $url,
            'publishedAt' => $publishedAt,
            'category' => $category,
            'badges' => $badges,
            'extra' => !empty($extra) ? $extra : new stdClass(),
        ];
    }

    protected function buildTemplateRuntimeCatalog() {
        $schemas = $this->loadTemplateSchema();
        $layouts = $this->loadTemplateLayouts();
        $layoutMap = [];

        foreach ($layouts as $layout) {
            $layoutMap[trim(strval(isset($layout['templateKey']) ? $layout['templateKey'] : ''))] = $layout;
        }

        $templates = [];
        foreach ($schemas as $schema) {
            $templateKey = trim(strval(isset($schema['key']) ? $schema['key'] : ''));
            $layout = isset($layoutMap[$templateKey]) ? $layoutMap[$templateKey] : [];
            $layoutSlots = isset($layout['slots']) && is_array($layout['slots']) ? $layout['slots'] : [];
            $layoutSlotMap = [];
            foreach ($layoutSlots as $layoutSlot) {
                $layoutSlotMap[trim(strval(isset($layoutSlot['key']) ? $layoutSlot['key'] : ''))] = $layoutSlot;
            }

            $slots = [];
            foreach ((isset($schema['slots']) && is_array($schema['slots']) ? $schema['slots'] : []) as $slot) {
                $slotKey = trim(strval(isset($slot['key']) ? $slot['key'] : ''));
                $layoutSlot = isset($layoutSlotMap[$slotKey]) ? $layoutSlotMap[$slotKey] : [];
                if (!empty($layoutSlot['label'])) {
                    $slot['label'] = strval($layoutSlot['label']);
                }
                if (!empty($layoutSlot['allowedWidgets']) && is_array($layoutSlot['allowedWidgets'])) {
                    $slot['allowedWidgets'] = array_values($layoutSlot['allowedWidgets']);
                }
                $slot['components'] = isset($layoutSlot['components']) && is_array($layoutSlot['components']) ? $layoutSlot['components'] : [];
                $slot['componentsCount'] = count($slot['components']);
                $slots[] = $slot;
            }

            foreach ($layoutSlots as $layoutSlot) {
                $slotKey = trim(strval(isset($layoutSlot['key']) ? $layoutSlot['key'] : ''));
                if ($slotKey === '') {
                    continue;
                }
                $existsInSchema = false;
                foreach ($slots as $existingSlot) {
                    if (trim(strval(isset($existingSlot['key']) ? $existingSlot['key'] : '')) === $slotKey) {
                        $existsInSchema = true;
                        break;
                    }
                }
                if ($existsInSchema) {
                    continue;
                }
                $customSlot = [
                    'key' => $slotKey,
                    'label' => strval(isset($layoutSlot['label']) ? $layoutSlot['label'] : $slotKey),
                    'allowedWidgets' => isset($layoutSlot['allowedWidgets']) && is_array($layoutSlot['allowedWidgets']) ? array_values($layoutSlot['allowedWidgets']) : ['source', 'schema_block'],
                    'components' => isset($layoutSlot['components']) && is_array($layoutSlot['components']) ? $layoutSlot['components'] : [],
                    'isCustom' => true,
                ];
                $customSlot['componentsCount'] = count($customSlot['components']);
                $slots[] = $customSlot;
            }

            $templates[] = [
                'key' => $templateKey,
                'title' => strval(isset($schema['title']) ? $schema['title'] : $templateKey),
                'slots' => $slots,
                'updatedAt' => strval(isset($layout['updatedAt']) ? $layout['updatedAt'] : ''),
            ];
        }

        return $templates;
    }

    protected function normalizeTemplateLayout($layout) {
        $templateKey = trim(strval(isset($layout['templateKey']) ? $layout['templateKey'] : ''));
        $slots = isset($layout['slots']) && is_array($layout['slots']) ? $layout['slots'] : [];
        $updatedAt = trim(strval(isset($layout['updatedAt']) ? $layout['updatedAt'] : ''));

        return [
            'templateKey' => $templateKey,
            'updatedAt' => $updatedAt ?: date('c'),
            'slots' => array_values(array_map([$this, 'normalizeTemplateSlotLayout'], $slots)),
        ];
    }

    protected function normalizeTemplateSlotLayout($slot) {
        $components = isset($slot['components']) && is_array($slot['components']) ? $slot['components'] : [];
        $allowedWidgets = isset($slot['allowedWidgets']) && is_array($slot['allowedWidgets']) ? array_values(array_filter(array_map('strval', $slot['allowedWidgets']))) : ['source', 'schema_block', 'builder_block'];

        return [
            'key' => trim(strval(isset($slot['key']) ? $slot['key'] : '')),
            'label' => trim(strval(isset($slot['label']) ? $slot['label'] : (isset($slot['key']) ? $slot['key'] : ''))),
            'layout' => trim(strval(isset($slot['layout']) ? $slot['layout'] : '')),
            'container' => trim(strval(isset($slot['container']) ? $slot['container'] : '')),
            'emphasis' => trim(strval(isset($slot['emphasis']) ? $slot['emphasis'] : '')),
            'allowedWidgets' => !empty($allowedWidgets) ? $allowedWidgets : ['source', 'schema_block', 'builder_block'],
            'components' => array_values(array_map([$this, 'normalizeTemplateComponent'], $components)),
        ];
    }

    protected function normalizeTemplateComponent($component) {
        $type = trim(strval(isset($component['type']) ? $component['type'] : 'source'));

        if ($type === 'schema_block') {
            $entityType = strval(isset($component['entityType']) ? $component['entityType'] : 'news');
            $preset = strval(isset($component['preset']) ? $component['preset'] : '');
            return [
                'type' => 'schema_block',
                'title' => strval(isset($component['title']) ? $component['title'] : ''),
                'blockType' => strval(isset($component['blockType']) ? $component['blockType'] : ''),
                'schemaKind' => strval(isset($component['schemaKind']) ? $component['schemaKind'] : 'collection'),
                'schemaContract' => strval(isset($component['schemaContract']) ? $component['schemaContract'] : $this->schemaContractForPreset($preset)),
                'preset' => $preset,
                'contentModel' => strval(isset($component['contentModel']) ? $component['contentModel'] : $this->contentModelForEntityType($entityType)),
                'entityType' => $entityType,
                'contentTypeId' => strval(isset($component['contentTypeId']) ? $component['contentTypeId'] : $entityType),
                'categoryId' => strval(isset($component['categoryId']) ? $component['categoryId'] : ''),
                'limit' => intval(isset($component['limit']) ? $component['limit'] : 3),
                'sort' => strval(isset($component['sort']) ? $component['sort'] : 'date_desc'),
                'view' => strval(isset($component['view']) ? $component['view'] : 'cards'),
                'featuredOnly' => $this->normalizeBool(isset($component['featuredOnly']) ? $component['featuredOnly'] : false, false),
                'dsl' => !empty($component['dsl']) && is_array($component['dsl']) ? $this->normalizeSchemaDsl($component['dsl']) : $this->defaultDslForPreset($preset),
                'sections' => !empty($component['sections']) && is_array($component['sections']) ? $this->normalizeSchemaSections($component['sections']) : $this->defaultSchemaSectionsForPreset($preset),
                'settings' => isset($component['settings']) && is_array($component['settings']) ? $component['settings'] : [],
            ];
        }

        if ($type === 'builder_block') {
            return [
                'type' => 'builder_block',
                'title' => strval(isset($component['title']) ? $component['title'] : ''),
                'blockType' => strval(isset($component['blockType']) ? $component['blockType'] : ''),
                'entityType' => strval(isset($component['entityType']) ? $component['entityType'] : ''),
                'contentTypeId' => strval(isset($component['contentTypeId']) ? $component['contentTypeId'] : ''),
                'categoryId' => strval(isset($component['categoryId']) ? $component['categoryId'] : ''),
                'limit' => intval(isset($component['limit']) ? $component['limit'] : 0),
                'sort' => strval(isset($component['sort']) ? $component['sort'] : ''),
                'view' => strval(isset($component['view']) ? $component['view'] : ''),
                'featuredOnly' => $this->normalizeBool(isset($component['featuredOnly']) ? $component['featuredOnly'] : false, false),
                'settings' => isset($component['settings']) && is_array($component['settings']) ? $component['settings'] : [],
            ];
        }

        if ($type !== 'source') {
            return [
                'type' => $type,
                'title' => strval(isset($component['title']) ? $component['title'] : ''),
            ];
        }

        return [
            'type' => 'source',
            'title' => strval(isset($component['title']) ? $component['title'] : ''),
            'entityType' => strval(isset($component['entityType']) ? $component['entityType'] : 'news'),
            'contentTypeId' => strval(isset($component['contentTypeId']) ? $component['contentTypeId'] : (isset($component['entityType']) ? $component['entityType'] : 'news')),
            'categoryId' => strval(isset($component['categoryId']) ? $component['categoryId'] : ''),
            'limit' => intval(isset($component['limit']) ? $component['limit'] : 3),
            'sort' => strval(isset($component['sort']) ? $component['sort'] : 'date_desc'),
            'view' => strval(isset($component['view']) ? $component['view'] : 'cards'),
            'featuredOnly' => $this->normalizeBool(isset($component['featuredOnly']) ? $component['featuredOnly'] : false, false),
        ];
    }

    protected function validateSchemaBlockConfig(array $config) {
        $errors = [];
        $warnings = [];
        $type = trim(strval(isset($config['type']) ? $config['type'] : ''));
        $entityType = trim(strval(isset($config['entityType']) ? $config['entityType'] : ''));
        $contentTypeId = trim(strval(isset($config['contentTypeId']) ? $config['contentTypeId'] : ''));
        $schemaKind = trim(strval(isset($config['schemaKind']) ? $config['schemaKind'] : ''));
        $schemaContract = trim(strval(isset($config['schemaContract']) ? $config['schemaContract'] : ''));
        $preset = trim(strval(isset($config['preset']) ? $config['preset'] : ''));
        $contentModel = trim(strval(isset($config['contentModel']) ? $config['contentModel'] : ''));
        $limit = intval(isset($config['limit']) ? $config['limit'] : 0);
        $settings = isset($config['settings']) && is_array($config['settings']) ? $config['settings'] : [];
        $dsl = isset($config['dsl']) && is_array($config['dsl']) ? $config['dsl'] : [];
        $sections = isset($config['sections']) && is_array($config['sections']) ? $config['sections'] : [];

        if ($type !== 'schema_block') {
            $errors[] = 'Для live preview поддерживается только component type "schema_block".';
        }
        if ($entityType === '') {
            $errors[] = 'Поле entityType обязательно.';
        }
        if ($contentTypeId === '') {
            $warnings[] = 'contentTypeId не заполнен: будет использован entityType.';
        }
        if ($schemaKind === '') {
            $warnings[] = 'schemaKind не указан: будет использовано значение "collection".';
        }
        if ($limit < 1) {
            $warnings[] = 'limit должен быть больше 0. Для preview будет использовано значение по умолчанию.';
        }
        if (empty($settings)) {
            $warnings[] = 'Settings JSON пустой: block будет рендериться только с базовыми runtime defaults.';
        }
        if ($preset === '') {
            $warnings[] = 'preset не указан: schema_block будет показан в generic runtime-режиме.';
        }
        if ($schemaContract === '') {
            $warnings[] = 'schemaContract не указан: будет использован generic content contract.';
        }
        if ($contentModel === '') {
            $warnings[] = 'contentModel не указан: он будет вычислен по entityType.';
        }
        if (empty($dsl)) {
            $warnings[] = 'DSL JSON пустой: будет использован preset/default contract runtime.';
        } else if (empty($dsl['layout'])) {
            $warnings[] = 'В DSL JSON рекомендуется указать layout.';
        }
        if (empty($sections)) {
            $warnings[] = 'Sections JSON пустой: authoring будет работать в single-section fallback режиме.';
        } else {
            $seenSectionKeys = [];
            foreach ($sections as $index => $section) {
                $sectionKey = trim(strval(isset($section['key']) ? $section['key'] : ''));
                $sectionLayout = trim(strval(isset($section['layout']) ? $section['layout'] : ''));
                $sectionBlocks = isset($section['blocks']) && is_array($section['blocks']) ? $section['blocks'] : [];
                if ($sectionKey === '') {
                    $warnings[] = 'Section #' . ($index + 1) . ': желательно указать key.';
                } else if (isset($seenSectionKeys[$sectionKey])) {
                    $warnings[] = 'Section key "' . $sectionKey . '" повторяется внутри одного schema_block.';
                } else {
                    $seenSectionKeys[$sectionKey] = true;
                }
                if ($sectionLayout === '') {
                    $warnings[] = 'Section #' . ($index + 1) . ': желательно указать layout.';
                }
                if (empty($sectionBlocks)) {
                    $warnings[] = 'Section #' . ($index + 1) . ': не содержит blocks.';
                }
                foreach ($sectionBlocks as $blockIndex => $block) {
                    $blockType = trim(strval(isset($block['type']) ? $block['type'] : ''));
                    $blockWrapper = trim(strval(isset($block['wrapper']) ? $block['wrapper'] : ''));
                    $children = isset($block['children']) && is_array($block['children']) ? $block['children'] : [];
                    if ($blockType === '') {
                        $warnings[] = 'Section #' . ($index + 1) . ', block #' . ($blockIndex + 1) . ': type должен быть заполнен.';
                    }
                    if ($blockWrapper !== '' && !in_array($blockWrapper, ['body', 'media', 'meta', 'actions'], true)) {
                        $warnings[] = 'Section #' . ($index + 1) . ', block #' . ($blockIndex + 1) . ': wrapper "' . $blockWrapper . '" не поддерживается.';
                    }
                    if (empty($children) && empty($block['source'])) {
                        $warnings[] = 'Section #' . ($index + 1) . ', block #' . ($blockIndex + 1) . ': желательно указать source или children.';
                    }
                    if (count($children) > 4) {
                        $warnings[] = 'Section #' . ($index + 1) . ', block #' . ($blockIndex + 1) . ': слишком много child blocks, runtime может быть перегружен.';
                    }
                    foreach ($children as $childIndex => $child) {
                        $childType = trim(strval(isset($child['type']) ? $child['type'] : ''));
                        if ($childType === '') {
                            $warnings[] = 'Section #' . ($index + 1) . ', child block #' . ($childIndex + 1) . ': type должен быть заполнен.';
                        }
                    }
                }
            }
        }

        if ($preset === 'news_featured' || $preset === 'news_timeline' || $preset === 'news_compact') {
            if ($entityType !== 'news') {
                $warnings[] = 'Для news preset рекомендуется entityType = news.';
            }
        }
        if ($preset === 'articles_list' && $entityType !== 'articles') {
            $warnings[] = 'Для preset articles_list рекомендуется entityType = articles.';
        }
        if ($preset === 'catalog_cards' && $entityType !== 'catalog') {
            $warnings[] = 'Для preset catalog_cards рекомендуется entityType = catalog.';
        }
        if ($preset === 'team_grid' && $entityType !== 'team') {
            $warnings[] = 'Для preset team_grid рекомендуется entityType = team.';
        }

        return [
            'errors' => array_values(array_unique($errors)),
            'warnings' => array_values(array_unique($warnings)),
        ];
    }

    protected function legacySchemaPresetForBlockType($blockType) {
        $value = trim(strval($blockType));
        if ($value === 'news-grid-01') return 'news_grid';
        if ($value === 'news-featured-01') return 'news_featured';
        if ($value === 'news-timeline-01') return 'news_timeline';
        if ($value === 'news-compact-01') return 'news_compact';
        if ($value === 'articles-list-01') return 'articles_list';
        if ($value === 'catalog-cards-01') return 'catalog_cards';
        if ($value === 'team-grid-01') return 'team_grid';
        return 'news_grid';
    }

    protected function validateTemplateSlotConfig(array $slot) {
        $errors = [];
        $warnings = [];
        $slotKey = trim(strval(isset($slot['key']) ? $slot['key'] : ''));
        $slotLabel = trim(strval(isset($slot['label']) ? $slot['label'] : ''));
        $allowedWidgets = isset($slot['allowedWidgets']) && is_array($slot['allowedWidgets']) ? $slot['allowedWidgets'] : [];
        $components = isset($slot['components']) && is_array($slot['components']) ? $slot['components'] : [];

        if ($slotKey === '') {
            $errors[] = 'Slot key обязателен.';
        }
        if ($slotLabel === '') {
            $warnings[] = 'Slot label пустой: в runtime будет использован key.';
        }
        if (empty($allowedWidgets)) {
            $warnings[] = 'allowedWidgets пустой: будут использованы стандартные widgets.';
        }
        if (empty($components)) {
            $warnings[] = 'Slot не содержит components.';
        }

        $heroContracts = 0;
        foreach ($components as $component) {
            $type = trim(strval(isset($component['type']) ? $component['type'] : ''));
            if (!empty($allowedWidgets) && !in_array($type, $allowedWidgets, true)) {
                $warnings[] = 'Component type "' . $type . '" не входит в allowedWidgets slot-а.';
            }
            $contract = trim(strval(isset($component['schemaContract']) ? $component['schemaContract'] : ''));
            if ($contract === 'hero_list') {
                $heroContracts++;
            }
        }
        if ($heroContracts > 1) {
            $warnings[] = 'В одном slot найдено несколько hero_list contracts: runtime может выглядеть перегруженно.';
        }

        return [
            'errors' => array_values(array_unique($errors)),
            'warnings' => array_values(array_unique($warnings)),
        ];
    }

    protected function validateTemplateLayoutConfig(array $template) {
        $errors = [];
        $warnings = [];
        $slots = isset($template['slots']) && is_array($template['slots']) ? $template['slots'] : [];
        $seenKeys = [];

        if (empty($slots)) {
            $errors[] = 'Template должен содержать хотя бы один slot.';
        }

        foreach ($slots as $index => $slot) {
            $slotKey = trim(strval(isset($slot['key']) ? $slot['key'] : ''));
            if ($slotKey === '') {
                $errors[] = 'Slot #' . ($index + 1) . ': key обязателен.';
                continue;
            }
            if (isset($seenKeys[$slotKey])) {
                $errors[] = 'Duplicate slot key: ' . $slotKey . '.';
                continue;
            }
            $seenKeys[$slotKey] = true;
        }

        return [
            'errors' => array_values(array_unique($errors)),
            'warnings' => array_values(array_unique($warnings)),
        ];
    }

    protected function schemaContractForPreset($preset) {
        $value = trim(strval($preset));
        if ($value === 'news_featured') return 'hero_list';
        if ($value === 'news_timeline') return 'timeline';
        if ($value === 'news_compact' || $value === 'articles_list') return 'content_list';
        if ($value === 'catalog_cards' || $value === 'team_grid' || $value === 'news_grid') return 'card_grid';
        return 'content_list';
    }

    protected function defaultDslForPreset($preset) {
        $value = trim(strval($preset));
        if ($value === 'news_featured') {
            return ['layout' => 'hero_list', 'columns' => 2, 'showImage' => true, 'showCategory' => true, 'showDate' => true, 'showExcerpt' => true];
        }
        if ($value === 'news_timeline') {
            return ['layout' => 'timeline', 'showCategory' => true, 'showDate' => true, 'showExcerpt' => true];
        }
        if ($value === 'news_compact' || $value === 'articles_list') {
            return ['layout' => 'list', 'showCategory' => true, 'showDate' => true, 'showExcerpt' => true];
        }
        if ($value === 'catalog_cards') {
            return ['layout' => 'grid', 'columns' => 3, 'showImage' => true, 'showExcerpt' => true, 'showPrice' => true];
        }
        if ($value === 'team_grid') {
            return ['layout' => 'grid', 'columns' => 3, 'showImage' => true, 'showRole' => true, 'showBio' => true];
        }
        return ['layout' => 'grid', 'columns' => 3, 'showImage' => true, 'showExcerpt' => true];
    }

    protected function defaultSchemaSectionsForPreset($preset) {
        $dsl = $this->defaultDslForPreset($preset);
        return [
            [
                'key' => 'content',
                'title' => trim(strval($preset)) !== '' ? strval($preset) : 'content',
                'layout' => isset($dsl['layout']) ? strval($dsl['layout']) : 'grid',
                'columns' => isset($dsl['columns']) ? intval($dsl['columns']) : 3,
                'blocks' => [
                    ['type' => 'title', 'source' => 'title', 'enabled' => true],
                    ['type' => 'image', 'source' => 'image', 'enabled' => !empty($dsl['showImage'])],
                    ['type' => 'meta_category', 'source' => 'category', 'enabled' => !empty($dsl['showCategory'])],
                    ['type' => 'meta_date', 'source' => 'publishedAt', 'enabled' => !empty($dsl['showDate'])],
                    ['type' => 'excerpt', 'source' => 'excerpt', 'enabled' => !empty($dsl['showExcerpt'])],
                    ['type' => 'price', 'source' => 'price', 'enabled' => !empty($dsl['showPrice'])],
                    ['type' => 'role', 'source' => 'role', 'enabled' => !empty($dsl['showRole'])],
                    ['type' => 'bio', 'source' => 'bio', 'enabled' => !empty($dsl['showBio'])],
                ],
            ],
        ];
    }

    protected function normalizeSchemaDsl($dsl) {
        $payload = is_array($dsl) ? $dsl : [];
        return [
            'layout' => trim(strval(isset($payload['layout']) ? $payload['layout'] : 'grid')),
            'columns' => max(1, intval(isset($payload['columns']) ? $payload['columns'] : 3)),
            'showImage' => $this->normalizeBool(isset($payload['showImage']) ? $payload['showImage'] : false, false),
            'showCategory' => $this->normalizeBool(isset($payload['showCategory']) ? $payload['showCategory'] : false, false),
            'showDate' => $this->normalizeBool(isset($payload['showDate']) ? $payload['showDate'] : false, false),
            'showExcerpt' => $this->normalizeBool(isset($payload['showExcerpt']) ? $payload['showExcerpt'] : false, false),
            'showPrice' => $this->normalizeBool(isset($payload['showPrice']) ? $payload['showPrice'] : false, false),
            'showRole' => $this->normalizeBool(isset($payload['showRole']) ? $payload['showRole'] : false, false),
            'showBio' => $this->normalizeBool(isset($payload['showBio']) ? $payload['showBio'] : false, false),
        ];
    }

    protected function normalizeSchemaSections($sections) {
        $items = is_array($sections) ? $sections : [];
        $normalized = [];
        foreach ($items as $index => $section) {
            if (!is_array($section)) {
                continue;
            }
            $blocks = [];
            if (isset($section['blocks']) && is_array($section['blocks'])) {
                foreach ($section['blocks'] as $block) {
                    if (!is_array($block)) {
                        continue;
                    }
                    $blocks[] = [
                        'type' => trim(strval(isset($block['type']) ? $block['type'] : 'text')),
                        'source' => trim(strval(isset($block['source']) ? $block['source'] : '')),
                        'label' => trim(strval(isset($block['label']) ? $block['label'] : '')),
                        'enabled' => $this->normalizeBool(isset($block['enabled']) ? $block['enabled'] : true, true),
                        'variant' => trim(strval(isset($block['variant']) ? $block['variant'] : '')),
                        'wrapper' => trim(strval(isset($block['wrapper']) ? $block['wrapper'] : 'body')),
                        'children' => $this->normalizeSchemaSectionChildren(isset($block['children']) ? $block['children'] : []),
                    ];
                }
            }
            $normalized[] = [
                'key' => trim(strval(isset($section['key']) ? $section['key'] : ('section_' . ($index + 1)))),
                'title' => trim(strval(isset($section['title']) ? $section['title'] : '')),
                'layout' => trim(strval(isset($section['layout']) ? $section['layout'] : 'grid')),
                'columns' => max(1, intval(isset($section['columns']) ? $section['columns'] : 3)),
                'templateId' => trim(strval(isset($section['templateId']) ? $section['templateId'] : '')),
                'blocks' => $blocks,
            ];
        }
        return $normalized;
    }

    protected function resolveDslFromSections(array $sections, array $fallbackDsl) {
        foreach ($sections as $section) {
            $layout = trim(strval(isset($section['layout']) ? $section['layout'] : ''));
            if ($layout === '') {
                continue;
            }
            $blocks = isset($section['blocks']) && is_array($section['blocks']) ? $section['blocks'] : [];
            $resolved = array_merge($fallbackDsl, [
                'layout' => $layout,
                'columns' => max(1, intval(isset($section['columns']) ? $section['columns'] : (isset($fallbackDsl['columns']) ? $fallbackDsl['columns'] : 3))),
                'showImage' => false,
                'showCategory' => false,
                'showDate' => false,
                'showExcerpt' => false,
                'showPrice' => false,
                'showRole' => false,
                'showBio' => false,
            ]);
            $allBlocks = [];
            foreach ($blocks as $block) {
                $allBlocks[] = $block;
                if (isset($block['children']) && is_array($block['children'])) {
                    $allBlocks = array_merge($allBlocks, $block['children']);
                }
            }
            foreach ($allBlocks as $block) {
                if (empty($block['enabled'])) {
                    continue;
                }
                $type = trim(strval(isset($block['type']) ? $block['type'] : ''));
                if ($type === 'image') $resolved['showImage'] = true;
                if ($type === 'meta_category') $resolved['showCategory'] = true;
                if ($type === 'meta_date') $resolved['showDate'] = true;
                if ($type === 'excerpt') $resolved['showExcerpt'] = true;
                if ($type === 'price') $resolved['showPrice'] = true;
                if ($type === 'role') $resolved['showRole'] = true;
                if ($type === 'bio') $resolved['showBio'] = true;
            }
            return $resolved;
        }
        return $fallbackDsl;
    }

    protected function normalizeSchemaSectionChildren($children) {
        $items = is_array($children) ? $children : [];
        $normalized = [];
        foreach ($items as $child) {
            if (!is_array($child)) {
                continue;
            }
            $normalized[] = [
                'type' => trim(strval(isset($child['type']) ? $child['type'] : 'text')),
                'source' => trim(strval(isset($child['source']) ? $child['source'] : '')),
                'label' => trim(strval(isset($child['label']) ? $child['label'] : '')),
                'enabled' => $this->normalizeBool(isset($child['enabled']) ? $child['enabled'] : true, true),
                'variant' => trim(strval(isset($child['variant']) ? $child['variant'] : '')),
                'wrapper' => trim(strval(isset($child['wrapper']) ? $child['wrapper'] : 'body')),
            ];
        }
        return $normalized;
    }

    protected function contentModelForEntityType($entityType) {
        $value = trim(strval($entityType));
        if ($value === 'articles') return 'article';
        if ($value === 'team') return 'person';
        return $value ?: 'news';
    }

    protected function mapSchemaBlockItems($contentModel, array $items) {
        $model = trim(strval($contentModel));
        return array_values(array_map(function ($item) use ($model) {
            return $this->mapSchemaBlockItem($model, $item);
        }, $items));
    }

    protected function mapSchemaBlockItem($contentModel, $item) {
        $model = trim(strval($contentModel));
        $badges = isset($item['badges']) && is_array($item['badges']) ? $item['badges'] : [];
        $extra = isset($item['extra']) && is_array($item['extra']) ? $item['extra'] : [];

        $mapped = [
            'id' => strval(isset($item['id']) ? $item['id'] : ''),
            'title' => strval(isset($item['title']) ? $item['title'] : ''),
            'excerpt' => strval(isset($item['excerpt']) ? $item['excerpt'] : ''),
            'image' => strval(isset($item['image']) ? $item['image'] : ''),
            'url' => strval(isset($item['url']) ? $item['url'] : ''),
            'publishedAt' => strval(isset($item['publishedAt']) ? $item['publishedAt'] : ''),
            'category' => isset($item['category']['label']) ? strval($item['category']['label']) : '',
            'badgesText' => implode(', ', array_values($badges)),
            'price' => strval(isset($extra['price']) ? $extra['price'] : (isset($extra['priceText']) ? $extra['priceText'] : '')),
            'name' => strval(isset($item['title']) ? $item['title'] : ''),
            'role' => strval(isset($extra['role']) ? $extra['role'] : ''),
            'bio' => strval(isset($item['excerpt']) ? $item['excerpt'] : ''),
        ];

        if ($model === 'person') {
            $mapped['title'] = strval(isset($item['title']) ? $item['title'] : '');
            $mapped['name'] = strval(isset($item['title']) ? $item['title'] : '');
        }

        return $mapped;
    }

}
