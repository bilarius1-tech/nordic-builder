<?php
$provider = isset($options['provider']) ? $options['provider'] : 'demo';
$sourceItems = isset($sources['sources']) && is_array($sources['sources']) ? $sources['sources'] : [];
$apiChecks = isset($api_test['checks']) && is_array($api_test['checks']) ? $api_test['checks'] : [];
$templates = isset($template_layouts['templates']) && is_array($template_layouts['templates']) ? $template_layouts['templates'] : [];
$widgets = isset($widget_schema['widgets']) && is_array($widget_schema['widgets']) ? $widget_schema['widgets'] : [];
$saveResult = isset($save_result) && is_array($save_result) ? $save_result : null;
$activeTemplateKey = isset($active_template_key) ? strval($active_template_key) : '';
$previewSchemaBlockUrl = isset($preview_schema_block_url) ? strval($preview_schema_block_url) : '';
$previewTemplateSlotUrl = isset($preview_template_slot_url) ? strval($preview_template_slot_url) : '';
$previewTemplateLayoutUrl = isset($preview_template_layout_url) ? strval($preview_template_layout_url) : '';

if (!function_exists('instant_builder_status_label')) {
    function instant_builder_status_label($status) {
        $value = trim(strval($status));
        if ($value === 'ok' || $value === 'resolved' || $value === 'done') {
            return 'success';
        }
        if ($value === 'warning' || $value === 'empty') {
            return 'warning';
        }
        if ($value === 'error' || $value === 'failed') {
            return 'danger';
        }
        return 'default';
    }
}

if (!function_exists('instant_builder_component_settings_json')) {
    function instant_builder_component_settings_json($component) {
        $settings = isset($component['settings']) && is_array($component['settings']) ? $component['settings'] : [];
        if (empty($settings)) {
            return '';
        }
        return json_encode($settings, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
?>

<style>
    .ib-template-editor .ib-muted { color: #6b7280; }
    .ib-template-editor .ib-slot-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 16px; background: #fafafa; }
    .ib-template-editor .ib-slot-card.is-active { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12); }
    .ib-template-editor .ib-slot-card.is-dragging { opacity: 0.55; }
    .ib-template-editor .ib-slot-card.is-drop-target { border-color: #0f766e; box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.12); }
    .ib-template-editor .ib-slot-toolbar { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
    .ib-template-editor .ib-slot-toolbar .form-control { width: 180px; display: inline-block; }
    .ib-template-editor .ib-template-card { border: 1px solid #d1d5db; border-radius: 10px; padding: 18px; margin-bottom: 18px; background: #fff; }
    .ib-template-editor .ib-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .ib-template-editor .ib-summary-item { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; background: #fafafa; }
    .ib-template-editor .ib-summary-item strong { display: block; font-size: 20px; margin-top: 6px; }
    .ib-template-editor .ib-row-actions { white-space: nowrap; }
    .ib-template-editor .ib-row-actions .btn { margin-bottom: 4px; }
    .ib-template-editor .ib-sections-json { display: none; }
    .ib-template-editor .ib-sections-composer { min-width: 360px; background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; }
    .ib-template-editor .ib-sections-composer__toolbar { display: flex; gap: 8px; align-items: center; margin-bottom: 10px; flex-wrap: wrap; }
    .ib-template-editor .ib-sections-composer__section { border: 1px solid #dbe3ea; border-radius: 8px; padding: 10px; margin-bottom: 10px; background: #f8fafc; }
    .ib-template-editor .ib-sections-composer__section-head { display: flex; gap: 8px; align-items: center; justify-content: space-between; margin-bottom: 8px; }
    .ib-template-editor .ib-sections-composer__section-grid { display: grid; grid-template-columns: repeat(2, minmax(120px, 1fr)); gap: 8px; margin-bottom: 10px; }
    .ib-template-editor .ib-sections-composer__blocks { display: grid; gap: 8px; }
    .ib-template-editor .ib-sections-composer__block { border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px; background: #fff; }
    .ib-template-editor .ib-sections-composer__block-grid { display: grid; grid-template-columns: 120px 1fr 1fr auto; gap: 8px; align-items: center; }
    .ib-template-editor .ib-sections-composer__muted { font-size: 12px; color: #6b7280; }
    .ib-template-editor .ib-sections-composer__actions { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; }
    .ib-template-editor .ib-sections-composer__library { border: 1px dashed #cbd5e1; border-radius: 8px; padding: 10px; margin-bottom: 10px; background: #fcfcfd; }
    .ib-template-editor .ib-sections-composer__nested { margin-top: 8px; padding-top: 8px; border-top: 1px dashed #dbe3ea; }
    .ib-template-editor .ib-sections-composer__child { border: 1px solid #eef2f7; border-radius: 6px; padding: 8px; background: #f9fbfd; margin-top: 6px; }
    .ib-template-editor .ib-sections-composer__child-grid { display: grid; grid-template-columns: 110px 1fr 1fr auto; gap: 8px; align-items: center; }
    .ib-template-editor .ib-snapshot-toolbar { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; margin-top: 8px; }
    .ib-template-editor .ib-snapshot-import { margin-top: 10px; }
    .ib-template-editor textarea.form-control { min-height: 88px; }
    .ib-template-editor .ib-preview-shell { background: #ffffff; border: 1px dashed #d1d5db; border-radius: 8px; padding: 12px; }
    .ib-template-editor .ib-preview-muted { color: #6b7280; font-size: 12px; }
    .ib-template-editor .ib-preview-loading { color: #6b7280; }
    .ib-template-editor .ib-page-chrome { border: 1px solid #d1d5db; border-radius: 12px; overflow: hidden; background: #f3f4f6; }
    .ib-template-editor .ib-page-chrome__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; background: #111827; color: #fff; }
    .ib-template-editor .ib-page-chrome__title { font-size: 15px; }
    .ib-template-editor .ib-page-chrome__title-group { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .ib-template-editor .ib-page-chrome__meta { color: #cbd5e1; font-size: 12px; }
    .ib-template-editor .ib-page-chrome__window-controls { display: flex; gap: 6px; }
    .ib-template-editor .ib-page-chrome__window-controls span { display: inline-block; width: 10px; height: 10px; border-radius: 999px; background: #6b7280; }
    .ib-template-editor .ib-page-chrome__window-controls span:nth-child(1) { background: #ef4444; }
    .ib-template-editor .ib-page-chrome__window-controls span:nth-child(2) { background: #f59e0b; }
    .ib-template-editor .ib-page-chrome__window-controls span:nth-child(3) { background: #10b981; }
    .ib-template-editor .ib-page-chrome__body { display: grid; grid-template-columns: 240px 1fr; gap: 0; min-height: 320px; }
    .ib-template-editor .ib-page-outline { border-right: 1px solid #e5e7eb; background: #fff; padding: 14px; }
    .ib-template-editor .ib-page-outline__title { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #6b7280; margin-bottom: 10px; }
    .ib-template-editor .ib-page-outline__item { display: block; padding: 10px 12px; border: 1px solid #e5e7eb; border-radius: 8px; margin-bottom: 8px; background: #f9fafb; text-decoration: none; color: inherit; }
    .ib-template-editor .ib-page-outline__item.is-active { border-color: #2563eb; background: #eff6ff; box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.08); }
    .ib-template-editor .ib-page-outline__slot { display: block; font-weight: 600; color: #111827; }
    .ib-template-editor .ib-page-outline__meta { display: block; font-size: 12px; color: #6b7280; margin-top: 4px; }
    .ib-template-editor .ib-page-outline__empty { color: #6b7280; font-size: 12px; }
    .ib-template-editor .ib-page-frame-wrap { padding: 18px; overflow: auto; background: linear-gradient(180deg, #eef2ff 0%, #f8fafc 100%); }
    .ib-template-editor .ib-page-frame { margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 14px; box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08); padding: 18px; transition: max-width .2s ease; }
    .ib-template-editor .ib-page-frame__header { border-bottom: 1px solid #e5e7eb; padding-bottom: 14px; margin-bottom: 14px; }
    .ib-template-editor .ib-page-frame__eyebrow { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: #64748b; }
    .ib-template-editor .ib-page-frame__heading { font-size: 24px; font-weight: 700; color: #111827; margin-top: 6px; }
    .ib-template-editor .ib-page-frame__subheading { font-size: 13px; color: #64748b; margin-top: 6px; }
    .ib-template-editor .ib-page-slot-frame { border: 1px dashed #94a3b8; border-radius: 12px; padding: 14px; margin-bottom: 16px; background: #fff; }
    .ib-template-editor .ib-page-slot-frame.is-active { border-color: #2563eb; background: #f8fbff; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.08); }
    .ib-template-editor .ib-page-slot-frame__header { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; margin-bottom: 12px; }
    .ib-template-editor .ib-page-slot-frame__meta { color: #6b7280; font-size: 12px; margin-top: 4px; }
    .ib-template-editor .ib-page-slot-frame__badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .ib-template-editor .ib-page-slot-frame__canvas { background: #f8fafc; border-radius: 10px; padding: 10px; }
    .ib-template-editor .ib-device-switcher { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; }
    .ib-template-editor .ib-device-button.is-active { background: #2563eb; border-color: #2563eb; color: #fff; }
    .ib-template-editor [data-template-preview-shell][data-preview-device="desktop"] .ib-page-frame { max-width: 1280px; }
    .ib-template-editor [data-template-preview-shell][data-preview-device="tablet"] .ib-page-frame { max-width: 860px; }
    .ib-template-editor [data-template-preview-shell][data-preview-device="mobile"] .ib-page-frame { max-width: 430px; }
    @media (max-width: 1200px) {
        .ib-template-editor .ib-page-chrome__body { grid-template-columns: 1fr; }
        .ib-template-editor .ib-page-outline { border-right: 0; border-bottom: 1px solid #e5e7eb; }
    }
</style>

<div class="panel panel-default ib-template-editor">
    <div class="panel-heading">
        <h3 class="panel-title"><?php echo html($component); ?>: панель управления</h3>
    </div>
    <div class="panel-body">
        <p><?php echo html($message); ?></p>

        <p>
            <a class="btn btn-primary" href="<?php echo html($options_url); ?>">Открыть опции компонента</a>
            <a class="btn btn-default" href="<?php echo html($test_api_url); ?>" target="_blank" rel="noopener noreferrer">Тест JSON API</a>
        </p>

        <?php if ($saveResult) { ?>
            <div class="alert alert-<?php echo !empty($saveResult['ok']) ? 'success' : 'danger'; ?>">
                <?php echo html(!empty($saveResult['ok']) ? (isset($saveResult['message']) ? $saveResult['message'] : 'Макет сохранён.') : (isset($saveResult['error']) ? $saveResult['error'] : 'Не удалось сохранить макет.')); ?>
            </div>
        <?php } ?>

        <h4>Сводка</h4>
        <div class="ib-summary-grid">
            <div class="ib-summary-item">
                <span class="ib-muted">Источник данных</span>
                <strong><?php echo html($provider); ?></strong>
            </div>
            <div class="ib-summary-item">
                <span class="ib-muted">Статус API</span>
                <strong><?php echo html(isset($api_test['message']) ? $api_test['message'] : ''); ?></strong>
            </div>
            <div class="ib-summary-item">
                <span class="ib-muted">Источники</span>
                <strong><?php echo count($sourceItems); ?></strong>
            </div>
            <div class="ib-summary-item">
                <span class="ib-muted">Шаблоны</span>
                <strong><?php echo count($templates); ?></strong>
            </div>
            <div class="ib-summary-item">
                <span class="ib-muted">Виджеты</span>
                <strong><?php echo count($widgets); ?></strong>
            </div>
        </div>

        <h4>Проверки API</h4>
        <table class="table table-bordered table-striped">
            <thead>
                <tr>
                    <th>Группа</th>
                    <th>Подпись</th>
                    <th>Статус</th>
                    <th>Тип контента</th>
                    <th>Метод</th>
                    <th>Записей</th>
                    <th>Подробности</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($apiChecks as $check) { ?>
                    <tr>
                        <td><?php echo html(isset($check['group']) ? $check['group'] : ''); ?></td>
                        <td><?php echo html(isset($check['label']) ? $check['label'] : ''); ?></td>
                        <td>
                            <span class="label label-<?php echo instant_builder_status_label(isset($check['status']) ? $check['status'] : 'unknown'); ?>">
                                <?php echo html(isset($check['status']) ? $check['status'] : 'unknown'); ?>
                            </span>
                        </td>
                        <td><?php echo html(isset($check['contentTypeId']) ? $check['contentTypeId'] : ''); ?></td>
                        <td><code><?php echo html(isset($check['method']) ? $check['method'] : ''); ?></code></td>
                        <td><?php echo html(strval(isset($check['itemsCount']) ? $check['itemsCount'] : '')); ?></td>
                        <td><?php echo html(isset($check['details']) ? $check['details'] : ''); ?></td>
                    </tr>
                <?php } ?>
            </tbody>
        </table>

        <h4>Методы типов контента</h4>
        <table class="table table-bordered table-striped">
            <thead>
                <tr>
                    <th>Сущность</th>
                    <th>Тип контента</th>
                    <th>Запрос</th>
                    <th>Категории</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($sourceItems as $source) {
                    $contentTypes = isset($source['contentTypes']) && is_array($source['contentTypes']) ? $source['contentTypes'] : [];
                    foreach ($contentTypes as $contentType) { ?>
                        <tr>
                            <td><?php echo html(isset($source['entityType']) ? $source['entityType'] : ''); ?></td>
                            <td><?php echo html(isset($contentType['id']) ? $contentType['id'] : ''); ?></td>
                            <td><code><?php echo html(isset($contentType['queryMethod']) ? $contentType['queryMethod'] : ''); ?></code></td>
                            <td><code><?php echo html(isset($contentType['categoriesMethod']) ? $contentType['categoriesMethod'] : ''); ?></code></td>
                        </tr>
                <?php }
                } ?>
            </tbody>
        </table>

        <h4>Макеты шаблонов</h4>
        <table class="table table-bordered table-striped">
            <thead>
                <tr>
                    <th>Шаблон</th>
                    <th>Обновлён</th>
                    <th>Слотов</th>
                    <th>Компонентов</th>
                    <th>Действие</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($templates as $template) {
                    $slots = isset($template['slots']) && is_array($template['slots']) ? $template['slots'] : [];
                    $componentsCount = 0;
                    foreach ($slots as $slot) {
                        $componentsCount += intval(isset($slot['componentsCount']) ? $slot['componentsCount'] : (isset($slot['components']) && is_array($slot['components']) ? count($slot['components']) : 0));
                    }
                    $templateKey = isset($template['key']) ? strval($template['key']) : '';
                ?>
                    <tr<?php if ($activeTemplateKey !== '' && $activeTemplateKey === $templateKey) { ?> class="info"<?php } ?>>
                        <td><strong><?php echo html($templateKey); ?></strong></td>
                        <td><?php echo html(isset($template['updatedAt']) ? $template['updatedAt'] : ''); ?></td>
                        <td><?php echo count($slots); ?></td>
                        <td><?php echo $componentsCount; ?></td>
                        <td><a class="btn btn-xs btn-default" href="#template-editor-<?php echo html($templateKey); ?>">Редактировать</a></td>
                    </tr>
                <?php } ?>
            </tbody>
        </table>

        <h4>Редактор макетов шаблонов</h4>
        <p class="ib-muted">Ниже можно редактировать конфигурацию слотов в InstantCMS. Рекомендуемый тип компонента: <code>schema_block</code>. Поле «Настройки (JSON)» принимает обычный JSON-объект.</p>

        <?php foreach ($templates as $template) {
            $templateKey = isset($template['key']) ? strval($template['key']) : '';
            $slots = isset($template['slots']) && is_array($template['slots']) ? $template['slots'] : [];
        ?>
            <form method="post" action="" class="ib-template-card" id="template-editor-<?php echo html($templateKey); ?>" data-template-editor data-template-key="<?php echo html($templateKey); ?>" data-template-title="<?php echo html(isset($template['title']) ? $template['title'] : $templateKey); ?>">
                <input type="hidden" name="instant_builder_action" value="save_layout">
                <input type="hidden" name="template_key" value="<?php echo html($templateKey); ?>">

                <div class="row" style="margin-bottom: 12px;">
                    <div class="col-md-8">
                        <h4 style="margin-top: 0;"><?php echo html(isset($template['title']) ? $template['title'] : $templateKey); ?></h4>
                        <div class="ib-muted">Ключ шаблона: <code><?php echo html($templateKey); ?></code></div>
                        <div class="ib-muted">Обновлено: <?php echo html(isset($template['updatedAt']) ? $template['updatedAt'] : ''); ?></div>
                    </div>
                    <div class="col-md-4 text-right">
                        <button type="button" class="btn btn-default" data-create-slot>Создать слот</button>
                        <button type="button" class="btn btn-default" data-duplicate-active-slot>Дублировать активную область</button>
                        <button type="submit" class="btn btn-success">Сохранить layout</button>
                    </div>
                </div>

                <?php foreach ($slots as $slot) {
                    $slotKey = isset($slot['key']) ? strval($slot['key']) : '';
                    $slotComponents = isset($slot['components']) && is_array($slot['components']) ? array_values($slot['components']) : [];
                    $allowedWidgets = isset($slot['allowedWidgets']) && is_array($slot['allowedWidgets']) ? $slot['allowedWidgets'] : [];
                    if (empty($slotComponents)) {
                        $slotComponents[] = [
                            'type' => 'schema_block',
                            'title' => '',
                            'entityType' => 'news',
                            'contentTypeId' => 'news',
                            'categoryId' => '',
                            'limit' => 3,
                            'sort' => 'date_desc',
                            'view' => 'cards',
                            'featuredOnly' => false,
                            'blockType' => '',
                            'schemaKind' => 'collection',
                            'schemaContract' => '',
                            'preset' => '',
                            'contentModel' => '',
                            'dsl' => [],
                            'sections' => [],
                            'settings' => [],
                        ];
                    }
                ?>
                    <div class="ib-slot-card" data-slot-editor data-slot-key="<?php echo html($slotKey); ?>" data-slot-label="<?php echo html(isset($slot['label']) ? $slot['label'] : $slotKey); ?>">
                        <input type="hidden" data-slot-meta-field="key" value="<?php echo html($slotKey); ?>">
                        <input type="hidden" data-slot-meta-field="label" value="<?php echo html(isset($slot['label']) ? $slot['label'] : $slotKey); ?>">
                        <?php foreach ($allowedWidgets as $allowedWidget) { ?>
                            <input type="hidden" data-slot-meta-field="allowedWidgets" value="<?php echo html($allowedWidget); ?>">
                        <?php } ?>
                        <div class="row" style="margin-bottom: 10px;">
                            <div class="col-md-8">
                                <strong data-slot-label-text><?php echo html(isset($slot['label']) ? $slot['label'] : $slotKey); ?></strong>
                                <div class="ib-muted">Ключ слота: <code data-slot-key-text><?php echo html($slotKey); ?></code></div>
                                <div class="ib-muted">Разрешённые виджеты: <span data-slot-allowed-widgets-text><?php echo html(!empty($allowedWidgets) ? implode(', ', $allowedWidgets) : 'source, schema_block, builder_block'); ?></span></div>
                            </div>
                            <div class="col-md-4 text-right">
                                <div class="ib-slot-toolbar">
                                    <button type="button" class="btn btn-default btn-sm" data-slot-drag-handle draggable="true">Перетащить слот</button>
                                    <select class="form-control input-sm" data-slot-preset-select>
                                        <option value="">Пресет…</option>
                                        <option value="news_featured">news_featured</option>
                                        <option value="news_timeline">news_timeline</option>
                                        <option value="news_compact">news_compact</option>
                                        <option value="articles_list">articles_list</option>
                                        <option value="catalog_cards">catalog_cards</option>
                                        <option value="team_grid">team_grid</option>
                                        <option value="source_news">source_news</option>
                                        <option value="dsl_grid">dsl_grid</option>
                                        <option value="dsl_list">dsl_list</option>
                                        <option value="dsl_hero_list">dsl_hero_list</option>
                                    </select>
                                    <button type="button" class="btn btn-default btn-sm" data-create-slot-item-preset>Создать по пресету</button>
                                    <button type="button" class="btn btn-default btn-sm" data-move-slot data-direction="up">Слот вверх</button>
                                    <button type="button" class="btn btn-default btn-sm" data-move-slot data-direction="down">Слот вниз</button>
                                    <button type="button" class="btn btn-default btn-sm" data-duplicate-slot>Дублировать слот</button>
                                    <button type="button" class="btn btn-default btn-sm" data-toggle-slot-meta>Редактировать слот</button>
                                    <button type="button" class="btn btn-danger btn-sm" data-remove-slot>Удалить слот</button>
                                    <button type="button" class="btn btn-default btn-sm" data-add-component>Добавить компонент</button>
                                </div>
                            </div>
                        </div>

                        <div class="panel panel-default" data-slot-meta-editor style="display: none; margin-bottom: 12px;">
                            <div class="panel-body" style="padding: 12px;">
                                <div class="row">
                                    <div class="col-md-4">
                                        <label class="ib-muted">Ключ слота</label>
                                        <input type="text" class="form-control input-sm" data-slot-meta-input="key" value="<?php echo html($slotKey); ?>">
                                    </div>
                                    <div class="col-md-4">
                                        <label class="ib-muted">Подпись</label>
                                        <input type="text" class="form-control input-sm" data-slot-meta-input="label" value="<?php echo html(isset($slot['label']) ? $slot['label'] : $slotKey); ?>">
                                    </div>
                                    <div class="col-md-4">
                                        <label class="ib-muted">Разрешённые виджеты (через запятую)</label>
                                        <input type="text" class="form-control input-sm" data-slot-meta-input="allowedWidgets" value="<?php echo html(!empty($allowedWidgets) ? implode(', ', $allowedWidgets) : 'source, schema_block, builder_block'); ?>">
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="table-responsive">
                            <table class="table table-bordered table-condensed">
                                <thead>
                                    <tr>
                                        <th style="min-width: 120px;">Тип</th>
                                        <th style="min-width: 180px;">Заголовок</th>
                                        <th style="min-width: 110px;">Entity</th>
                                        <th style="min-width: 120px;">Content type</th>
                                        <th style="min-width: 120px;">Category</th>
                                        <th style="min-width: 90px;">Limit</th>
                                        <th style="min-width: 110px;">Sort</th>
                                        <th style="min-width: 90px;">View</th>
                                        <th style="min-width: 80px;">Featured</th>
                                        <th style="min-width: 120px;">Preset</th>
                                        <th style="min-width: 110px;">Model</th>
                                        <th style="min-width: 120px;">Block type</th>
                                        <th style="min-width: 110px;">Schema kind</th>
                                        <th style="min-width: 130px;">Contract</th>
                                        <th style="min-width: 250px;">Настройки (JSON)</th>
                                        <th style="min-width: 250px;">DSL (JSON)</th>
                                        <th style="min-width: 260px;">Секции (JSON)</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody data-components-body data-next-index="<?php echo count($slotComponents); ?>">
                                    <?php foreach ($slotComponents as $index => $component) {
                                        $fieldName = 'layout[slots][' . $slotKey . '][components][' . $index . ']';
                                        $componentType = isset($component['type']) ? strval($component['type']) : 'source';
                                    ?>
                                        <tr data-component-row>
                                            <td>
                                                <select class="form-control input-sm" name="<?php echo html($fieldName); ?>[type]" data-preview-field="type">
                                                    <option value="source"<?php if ($componentType === 'source') { ?> selected<?php } ?>>source</option>
                                                    <option value="schema_block"<?php if ($componentType === 'schema_block') { ?> selected<?php } ?>>schema_block</option>
                                                    <option value="builder_block"<?php if ($componentType === 'builder_block') { ?> selected<?php } ?>>builder_block</option>
                                                </select>
                                            </td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[title]" data-preview-field="title" value="<?php echo html(isset($component['title']) ? $component['title'] : ''); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[entityType]" data-preview-field="entityType" value="<?php echo html(isset($component['entityType']) ? $component['entityType'] : 'news'); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[contentTypeId]" data-preview-field="contentTypeId" value="<?php echo html(isset($component['contentTypeId']) ? $component['contentTypeId'] : 'news'); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[categoryId]" data-preview-field="categoryId" value="<?php echo html(isset($component['categoryId']) ? $component['categoryId'] : ''); ?>"></td>
                                            <td><input class="form-control input-sm" type="number" min="1" name="<?php echo html($fieldName); ?>[limit]" data-preview-field="limit" value="<?php echo html(strval(isset($component['limit']) ? $component['limit'] : 3)); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[sort]" data-preview-field="sort" value="<?php echo html(isset($component['sort']) ? $component['sort'] : 'date_desc'); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[view]" data-preview-field="view" value="<?php echo html(isset($component['view']) ? $component['view'] : 'cards'); ?>"></td>
                                            <td class="text-center">
                                                <input type="checkbox" name="<?php echo html($fieldName); ?>[featuredOnly]" data-preview-field="featuredOnly" value="1"<?php if (!empty($component['featuredOnly'])) { ?> checked<?php } ?>>
                                            </td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[preset]" data-preview-field="preset" value="<?php echo html(isset($component['preset']) ? $component['preset'] : ''); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[contentModel]" data-preview-field="contentModel" value="<?php echo html(isset($component['contentModel']) ? $component['contentModel'] : ''); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[blockType]" data-preview-field="blockType" value="<?php echo html(isset($component['blockType']) ? $component['blockType'] : ''); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[schemaKind]" data-preview-field="schemaKind" value="<?php echo html(isset($component['schemaKind']) ? $component['schemaKind'] : 'collection'); ?>"></td>
                                            <td><input class="form-control input-sm" type="text" name="<?php echo html($fieldName); ?>[schemaContract]" data-preview-field="schemaContract" value="<?php echo html(isset($component['schemaContract']) ? $component['schemaContract'] : ''); ?>"></td>
                                            <td>
                                                <textarea class="form-control input-sm" name="<?php echo html($fieldName); ?>[settings]" data-preview-field="settings"><?php echo html(instant_builder_component_settings_json($component)); ?></textarea>
                                            </td>
                                            <td>
                                                <textarea class="form-control input-sm" name="<?php echo html($fieldName); ?>[dsl]" data-preview-field="dsl"><?php echo html(isset($component['dsl']) && is_array($component['dsl']) ? json_encode($component['dsl'], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : ''); ?></textarea>
                                            </td>
                                            <td>
                                                <textarea class="form-control input-sm ib-sections-json" name="<?php echo html($fieldName); ?>[sections]" data-preview-field="sections"><?php echo html(isset($component['sections']) && is_array($component['sections']) ? json_encode($component['sections'], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : ''); ?></textarea>
                                                <div class="ib-sections-composer" data-sections-composer></div>
                                            </td>
                                            <td class="ib-row-actions">
                                                <button type="button" class="btn btn-default btn-xs" data-move-component data-direction="up">Up</button>
                                                <button type="button" class="btn btn-default btn-xs" data-move-component data-direction="down">Down</button>
                                                <button type="button" class="btn btn-default btn-xs" data-duplicate-component>Duplicate</button>
                                                <button type="button" class="btn btn-danger btn-xs" data-remove-component>Удалить</button>
                                            </td>
                                        </tr>
                                        <tr data-component-preview-row>
                                            <td colspan="18">
                                                <div class="ib-preview-shell" data-preview-body>
                                                    <div class="ib-preview-muted">Загрузка предпросмотра…</div>
                                                </div>
                                            </td>
                                        </tr>
                                    <?php } ?>
                                </tbody>
                            </table>
                        </div>

                        <div class="row" style="margin-top: 12px;">
                            <div class="col-md-8">
                                <div class="ib-preview-muted">Ниже отображается предпросмотр всего слота целиком, как его соберёт виджет «Слот шаблона».</div>
                            </div>
                            <div class="col-md-4 text-right">
                                <button type="button" class="btn btn-default btn-sm" data-preview-slot-button>Обновить предпросмотр слота</button>
                            </div>
                        </div>
                        <div class="ib-preview-shell" data-slot-preview-body style="margin-top: 10px;">
                            <div class="ib-preview-muted">Загрузка предпросмотра слота…</div>
                        </div>
                    </div>
                <?php } ?>

                <div class="row" style="margin-top: 18px;">
                    <div class="col-md-8">
                        <h4 style="margin-top: 0;">Предпросмотр макета</h4>
                        <div class="ib-preview-muted">Здесь отображаются заголовок, список зон, кадры слотов и режимы: ПК, планшет, мобильный.</div>
                    </div>
                    <div class="col-md-4 text-right">
                        <div class="ib-device-switcher" style="margin-bottom: 8px;">
                            <button type="button" class="btn btn-default btn-sm ib-device-button is-active" data-preview-device-button data-device="desktop">ПК</button>
                            <button type="button" class="btn btn-default btn-sm ib-device-button" data-preview-device-button data-device="tablet">Планшет</button>
                            <button type="button" class="btn btn-default btn-sm ib-device-button" data-preview-device-button data-device="mobile">Мобильный</button>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm" data-preview-template-button>Обновить предпросмотр макета</button>
                    </div>
                </div>
                <div class="ib-preview-shell" data-template-preview-shell data-preview-device="desktop" style="margin-top: 10px;">
                    <div data-template-preview-body>
                        <div class="ib-preview-muted">Загрузка предпросмотра макета…</div>
                    </div>
                </div>

                <div class="row" style="margin-top: 16px;">
                    <div class="col-md-12">
                        <h4 style="margin-top: 0;">Снимок конфигурации</h4>
                        <div class="ib-preview-muted">Текущая конфигурация макета в формате JSON. Используется для экспорта/импорта между панелью InstantCMS и визуальным редактором.</div>
                        <textarea class="form-control input-sm" data-authoring-snapshot-body readonly style="margin-top: 10px; min-height: 220px;"></textarea>
                        <div class="ib-snapshot-toolbar">
                            <button type="button" class="btn btn-default btn-sm" data-refresh-snapshot>Обновить снимок</button>
                            <button type="button" class="btn btn-default btn-sm" data-copy-snapshot>Копировать снимок</button>
                            <button type="button" class="btn btn-primary btn-sm" data-import-snapshot>Импорт снимка в редактор</button>
                        </div>
                        <div class="ib-snapshot-import">
                            <div class="ib-preview-muted">Сюда можно вставить snapshot из будущего builder import/export flow или из другого template editor instance.</div>
                            <textarea class="form-control input-sm" data-authoring-import-body style="margin-top: 8px; min-height: 140px;" placeholder='{"schemaVersion":"1.1","key":"landing_home","slots":{...}}'></textarea>
                        </div>
                    </div>
                </div>

                <div class="text-right">
                    <button type="submit" class="btn btn-success">Сохранить layout</button>
                </div>
            </form>
        <?php } ?>

        <h4>Зарегистрированные виджеты</h4>
        <table class="table table-bordered table-striped">
            <thead>
                <tr>
                    <th>Имя</th>
                    <th>Название</th>
                    <th>Тип</th>
                    <th>Описание</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($widgets as $widget) { ?>
                    <tr>
                        <td><?php echo html(isset($widget['name']) ? $widget['name'] : ''); ?></td>
                        <td><?php echo html(isset($widget['title']) ? $widget['title'] : ''); ?></td>
                        <td><?php echo html(isset($widget['type']) ? $widget['type'] : ''); ?></td>
                        <td><?php echo html(isset($widget['description']) ? $widget['description'] : ''); ?></td>
                    </tr>
                <?php } ?>
            </tbody>
        </table>

        <h4>Рекомендуемые методы типов контента</h4>
        <pre><?php echo html(print_r($recommended_methods, true)); ?></pre>
    </div>
</div>

<script type="text/template" id="instant-builder-component-row-template">
<tr data-component-row>
    <td>
        <select class="form-control input-sm" name="layout[slots][__SLOT_KEY__][components][__INDEX__][type]" data-preview-field="type">
            <option value="source">source</option>
            <option value="schema_block" selected>schema_block</option>
            <option value="builder_block">builder_block</option>
        </select>
    </td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][title]" data-preview-field="title" value=""></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][entityType]" data-preview-field="entityType" value="news"></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][contentTypeId]" data-preview-field="contentTypeId" value="news"></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][categoryId]" data-preview-field="categoryId" value=""></td>
    <td><input class="form-control input-sm" type="number" min="1" name="layout[slots][__SLOT_KEY__][components][__INDEX__][limit]" data-preview-field="limit" value="3"></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][sort]" data-preview-field="sort" value="date_desc"></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][view]" data-preview-field="view" value="cards"></td>
    <td class="text-center"><input type="checkbox" name="layout[slots][__SLOT_KEY__][components][__INDEX__][featuredOnly]" data-preview-field="featuredOnly" value="1"></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][preset]" data-preview-field="preset" value=""></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][contentModel]" data-preview-field="contentModel" value=""></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][blockType]" data-preview-field="blockType" value=""></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][schemaKind]" data-preview-field="schemaKind" value="collection"></td>
    <td><input class="form-control input-sm" type="text" name="layout[slots][__SLOT_KEY__][components][__INDEX__][schemaContract]" data-preview-field="schemaContract" value=""></td>
    <td><textarea class="form-control input-sm" name="layout[slots][__SLOT_KEY__][components][__INDEX__][settings]" data-preview-field="settings"></textarea></td>
    <td><textarea class="form-control input-sm" name="layout[slots][__SLOT_KEY__][components][__INDEX__][dsl]" data-preview-field="dsl"></textarea></td>
    <td><textarea class="form-control input-sm ib-sections-json" name="layout[slots][__SLOT_KEY__][components][__INDEX__][sections]" data-preview-field="sections"></textarea><div class="ib-sections-composer" data-sections-composer></div></td>
    <td class="ib-row-actions">
        <button type="button" class="btn btn-default btn-xs" data-move-component data-direction="up">Up</button>
        <button type="button" class="btn btn-default btn-xs" data-move-component data-direction="down">Down</button>
        <button type="button" class="btn btn-default btn-xs" data-duplicate-component>Duplicate</button>
        <button type="button" class="btn btn-danger btn-xs" data-remove-component>Удалить</button>
    </td>
</tr>
<tr data-component-preview-row>
    <td colspan="18">
        <div class="ib-preview-shell" data-preview-body>
            <div class="ib-preview-muted">Загрузка предпросмотра…</div>
        </div>
    </td>
</tr>
</script>

<script>
(function() {
    var rowTemplateNode = document.getElementById('instant-builder-component-row-template');
    if (!rowTemplateNode) { return; }
    var rowTemplate = rowTemplateNode.innerHTML;
    var previewUrl = <?php echo json_encode($previewSchemaBlockUrl); ?>;
    var slotPreviewUrl = <?php echo json_encode($previewTemplateSlotUrl); ?>;
    var templatePreviewUrl = <?php echo json_encode($previewTemplateLayoutUrl); ?>;
    var draggedSlotEditor = null;
    var dragTouchedTemplateEditor = null;
    var slotItemPresets = {
        news_featured: {
            type: 'schema_block',
            title: 'News featured',
            entityType: 'news',
            contentTypeId: 'news',
            categoryId: '',
            limit: '1',
            sort: 'date_desc',
            view: 'featured',
            featuredOnly: '',
            preset: 'news_featured',
            contentModel: 'news',
            blockType: 'news-featured-01',
            schemaKind: 'collection',
            schemaContract: 'hero_list',
            dsl: '{\n  "layout": "hero_list",\n  "columns": 2,\n  "showImage": true,\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": true\n}',
            sections: '[\n  {\n    "key": "hero",\n    "title": "Hero section",\n    "layout": "hero_list",\n    "columns": 2,\n    "blocks": [\n      { "type": "image", "source": "image", "enabled": true },\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "meta_category", "source": "category", "enabled": true },\n      { "type": "meta_date", "source": "publishedAt", "enabled": true },\n      { "type": "excerpt", "source": "excerpt", "enabled": true }\n    ]\n  }\n]',
            settings: '{\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": true\n}'
        },
        news_timeline: {
            type: 'schema_block',
            title: 'News timeline',
            entityType: 'news',
            contentTypeId: 'news',
            categoryId: '',
            limit: '4',
            sort: 'date_desc',
            view: 'timeline',
            featuredOnly: '',
            preset: 'news_timeline',
            contentModel: 'news',
            blockType: 'news-timeline-01',
            schemaKind: 'collection',
            schemaContract: 'timeline',
            dsl: '{\n  "layout": "timeline",\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": true\n}',
            sections: '[\n  {\n    "key": "timeline",\n    "title": "Timeline section",\n    "layout": "timeline",\n    "blocks": [\n      { "type": "meta_date", "source": "publishedAt", "enabled": true },\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "excerpt", "source": "excerpt", "enabled": true }\n    ]\n  }\n]',
            settings: '{\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": false\n}'
        },
        news_compact: {
            type: 'schema_block',
            title: 'News compact',
            entityType: 'news',
            contentTypeId: 'news',
            categoryId: '',
            limit: '5',
            sort: 'date_desc',
            view: 'compact',
            featuredOnly: '',
            preset: 'news_compact',
            contentModel: 'news',
            blockType: 'news-compact-01',
            schemaKind: 'collection',
            schemaContract: 'content_list',
            dsl: '{\n  "layout": "list",\n  "showCategory": false,\n  "showDate": true,\n  "showExcerpt": false\n}',
            sections: '[\n  {\n    "key": "list",\n    "title": "Compact list",\n    "layout": "list",\n    "blocks": [\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "meta_date", "source": "publishedAt", "enabled": true },\n      { "type": "excerpt", "source": "excerpt", "enabled": false }\n    ]\n  }\n]',
            settings: '{\n  "showCategory": false,\n  "showDate": true,\n  "showExcerpt": false\n}'
        },
        articles_list: {
            type: 'schema_block',
            title: 'Articles list',
            entityType: 'articles',
            contentTypeId: 'articles',
            categoryId: '',
            limit: '4',
            sort: 'date_desc',
            view: 'list',
            featuredOnly: '',
            preset: 'articles_list',
            contentModel: 'article',
            blockType: 'articles-list-01',
            schemaKind: 'collection',
            schemaContract: 'content_list',
            dsl: '{\n  "layout": "list",\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": true\n}',
            sections: '[\n  {\n    "key": "articles",\n    "title": "Articles list",\n    "layout": "list",\n    "blocks": [\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "meta_category", "source": "category", "enabled": true },\n      { "type": "meta_date", "source": "publishedAt", "enabled": true },\n      { "type": "excerpt", "source": "excerpt", "enabled": true }\n    ]\n  }\n]',
            settings: '{\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": true\n}'
        },
        catalog_cards: {
            type: 'schema_block',
            title: 'Catalog cards',
            entityType: 'catalog',
            contentTypeId: 'catalog',
            categoryId: '',
            limit: '6',
            sort: 'date_desc',
            view: 'cards',
            featuredOnly: '',
            preset: 'catalog_cards',
            contentModel: 'catalog',
            blockType: 'catalog-cards-01',
            schemaKind: 'collection',
            schemaContract: 'card_grid',
            dsl: '{\n  "layout": "grid",\n  "columns": 3,\n  "showImage": true,\n  "showExcerpt": true,\n  "showPrice": true\n}',
            sections: '[\n  {\n    "key": "catalog",\n    "title": "Catalog cards",\n    "layout": "grid",\n    "columns": 3,\n    "blocks": [\n      { "type": "image", "source": "image", "enabled": true },\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "price", "source": "price", "enabled": true },\n      { "type": "excerpt", "source": "excerpt", "enabled": true }\n    ]\n  }\n]',
            settings: '{\n  "showPrice": true,\n  "showExcerpt": true\n}'
        },
        team_grid: {
            type: 'schema_block',
            title: 'Team grid',
            entityType: 'team',
            contentTypeId: 'team',
            categoryId: '',
            limit: '4',
            sort: 'date_desc',
            view: 'grid',
            featuredOnly: '',
            preset: 'team_grid',
            contentModel: 'person',
            blockType: 'team-grid-01',
            schemaKind: 'collection',
            schemaContract: 'card_grid',
            dsl: '{\n  "layout": "grid",\n  "columns": 3,\n  "showImage": true,\n  "showRole": true,\n  "showBio": true\n}',
            sections: '[\n  {\n    "key": "team",\n    "title": "Team grid",\n    "layout": "grid",\n    "columns": 3,\n    "blocks": [\n      { "type": "image", "source": "image", "enabled": true },\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "role", "source": "role", "enabled": true },\n      { "type": "bio", "source": "bio", "enabled": true }\n    ]\n  }\n]',
            settings: '{\n  "showRole": true,\n  "showBio": true\n}'
        },
        source_news: {
            type: 'source',
            title: 'News source',
            entityType: 'news',
            contentTypeId: 'news',
            categoryId: '',
            limit: '3',
            sort: 'date_desc',
            view: 'cards',
            featuredOnly: '',
            preset: '',
            contentModel: '',
            blockType: '',
            schemaKind: '',
            schemaContract: '',
            dsl: '',
            sections: '',
            settings: ''
        },
        dsl_grid: {
            type: 'schema_block',
            title: 'DSL grid',
            entityType: 'news',
            contentTypeId: 'news',
            categoryId: '',
            limit: '6',
            sort: 'date_desc',
            view: 'cards',
            featuredOnly: '',
            preset: '',
            contentModel: 'news',
            blockType: '',
            schemaKind: 'collection',
            schemaContract: 'card_grid',
            dsl: '{\n  "layout": "grid",\n  "columns": 3,\n  "showImage": true,\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": true\n}',
            sections: '[\n  {\n    "key": "grid",\n    "title": "Grid section",\n    "layout": "grid",\n    "columns": 3,\n    "blocks": [\n      { "type": "image", "source": "image", "enabled": true },\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "meta_category", "source": "category", "enabled": true },\n      { "type": "meta_date", "source": "publishedAt", "enabled": true },\n      { "type": "excerpt", "source": "excerpt", "enabled": true }\n    ]\n  }\n]',
            settings: '{\n  "title": "DSL Grid",\n  "subtitle": "Generic schema contract authoring example"\n}'
        },
        dsl_list: {
            type: 'schema_block',
            title: 'DSL list',
            entityType: 'articles',
            contentTypeId: 'articles',
            categoryId: '',
            limit: '5',
            sort: 'date_desc',
            view: 'list',
            featuredOnly: '',
            preset: '',
            contentModel: 'article',
            blockType: '',
            schemaKind: 'collection',
            schemaContract: 'content_list',
            dsl: '{\n  "layout": "list",\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": true\n}',
            sections: '[\n  {\n    "key": "list",\n    "title": "List section",\n    "layout": "list",\n    "blocks": [\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "meta_category", "source": "category", "enabled": true },\n      { "type": "meta_date", "source": "publishedAt", "enabled": true },\n      { "type": "excerpt", "source": "excerpt", "enabled": true }\n    ]\n  }\n]',
            settings: '{\n  "title": "DSL List"\n}'
        },
        dsl_hero_list: {
            type: 'schema_block',
            title: 'DSL hero list',
            entityType: 'news',
            contentTypeId: 'news',
            categoryId: '',
            limit: '4',
            sort: 'date_desc',
            view: 'featured',
            featuredOnly: '',
            preset: '',
            contentModel: 'news',
            blockType: '',
            schemaKind: 'collection',
            schemaContract: 'hero_list',
            dsl: '{\n  "layout": "hero_list",\n  "columns": 2,\n  "showImage": true,\n  "showCategory": true,\n  "showDate": true,\n  "showExcerpt": true\n}',
            sections: '[\n  {\n    "key": "hero",\n    "title": "Hero section",\n    "layout": "hero_list",\n    "columns": 2,\n    "blocks": [\n      { "type": "image", "source": "image", "enabled": true },\n      { "type": "title", "source": "title", "enabled": true },\n      { "type": "meta_category", "source": "category", "enabled": true },\n      { "type": "meta_date", "source": "publishedAt", "enabled": true },\n      { "type": "excerpt", "source": "excerpt", "enabled": true }\n    ]\n  }\n]',
            settings: '{\n  "title": "DSL Hero List"\n}'
        }
    };
    var sectionLayoutPresets = {
        grid: { key: 'grid', title: 'Grid section', layout: 'grid', columns: 3, blocks: [{ type: 'image', source: 'image', label: '', enabled: true }, { type: 'title', source: 'title', label: '', enabled: true }, { type: 'excerpt', source: 'excerpt', label: '', enabled: true }] },
        list: { key: 'list', title: 'List section', layout: 'list', columns: 1, blocks: [{ type: 'title', source: 'title', label: '', enabled: true }, { type: 'meta_date', source: 'publishedAt', label: '', enabled: true }, { type: 'excerpt', source: 'excerpt', label: '', enabled: true }] },
        hero_list: { key: 'hero', title: 'Hero section', layout: 'hero_list', columns: 2, blocks: [{ type: 'image', source: 'image', label: '', enabled: true }, { type: 'title', source: 'title', label: '', enabled: true }, { type: 'meta_category', source: 'category', label: '', enabled: true }, { type: 'excerpt', source: 'excerpt', label: '', enabled: true }] },
        timeline: { key: 'timeline', title: 'Timeline section', layout: 'timeline', columns: 1, blocks: [{ type: 'meta_date', source: 'publishedAt', label: '', enabled: true }, { type: 'title', source: 'title', label: '', enabled: true }, { type: 'excerpt', source: 'excerpt', label: '', enabled: true }] }
    };
    var sectionTemplateLibrary = {
        news_featured_stack: [
            { key: 'hero', title: 'Hero lead', layout: 'hero_list', columns: 2, templateId: 'news_featured_stack', blocks: [{ type: 'image', source: 'image', label: '', enabled: true, variant: 'lead', wrapper: 'media', children: [] }, { type: 'title', source: 'title', label: '', enabled: true, variant: 'headline', wrapper: 'body', children: [{ type: 'meta_category', source: 'category', label: '', enabled: true }, { type: 'meta_date', source: 'publishedAt', label: '', enabled: true }, { type: 'excerpt', source: 'excerpt', label: '', enabled: true }] }] },
            { key: 'list', title: 'Follow-up list', layout: 'list', columns: 1, templateId: 'news_featured_stack', blocks: [{ type: 'title', source: 'title', label: '', enabled: true, variant: 'compact', wrapper: 'body', children: [] }, { type: 'meta_date', source: 'publishedAt', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] }] }
        ],
        catalog_showcase: [
            { key: 'catalog', title: 'Catalog showcase', layout: 'grid', columns: 3, templateId: 'catalog_showcase', blocks: [{ type: 'image', source: 'image', label: '', enabled: true, variant: 'card', wrapper: 'media', children: [] }, { type: 'title', source: 'title', label: '', enabled: true, variant: 'card', wrapper: 'body', children: [{ type: 'price', source: 'price', label: '', enabled: true }, { type: 'excerpt', source: 'excerpt', label: '', enabled: true }] }] }
        ],
        team_story: [
            { key: 'team', title: 'Team cards', layout: 'grid', columns: 3, templateId: 'team_story', blocks: [{ type: 'image', source: 'image', label: '', enabled: true, variant: 'portrait', wrapper: 'media', children: [] }, { type: 'title', source: 'title', label: '', enabled: true, variant: 'person', wrapper: 'body', children: [{ type: 'role', source: 'role', label: '', enabled: true }, { type: 'bio', source: 'bio', label: '', enabled: true }] }] }
        ]
    };
    var sectionBlockPresets = {
        title: { type: 'title', source: 'title', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
        image: { type: 'image', source: 'image', label: '', enabled: true, variant: '', wrapper: 'media', children: [] },
        meta_category: { type: 'meta_category', source: 'category', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
        meta_date: { type: 'meta_date', source: 'publishedAt', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
        excerpt: { type: 'excerpt', source: 'excerpt', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
        price: { type: 'price', source: 'price', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
        role: { type: 'role', source: 'role', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
        bio: { type: 'bio', source: 'bio', label: '', enabled: true, variant: '', wrapper: 'body', children: [] },
        badges: { type: 'badges', source: 'badgesText', label: '', enabled: true, variant: '', wrapper: 'meta', children: [] },
        button: { type: 'button', source: 'url', label: 'Read more', enabled: true, variant: 'primary', wrapper: 'actions', children: [] }
    };

    function htmlEscape(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function parseJsonValue(text, fallbackValue) {
        var value = String(text || '').trim();
        if (!value) { return fallbackValue; }
        try {
            return JSON.parse(value);
        } catch (error) {
            return fallbackValue;
        }
    }

    function cloneJsonValue(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function createSectionFromPreset(presetKey) {
        var preset = sectionLayoutPresets[presetKey] || sectionLayoutPresets.grid;
        return normalizeSectionsState([cloneJsonValue(preset)])[0];
    }

    function createBlockFromPreset(blockKey) {
        var preset = sectionBlockPresets[blockKey] || sectionBlockPresets.title;
        return cloneJsonValue(preset);
    }

    function createSectionsFromTemplate(templateKey) {
        var template = sectionTemplateLibrary[templateKey] || [];
        return normalizeSectionsState(cloneJsonValue(template));
    }

    function normalizeBlockState(block, fallbackType) {
        var children = Array.isArray(block && block.children) ? block.children : [];
        return {
            type: String(block && block.type ? block.type : (fallbackType || 'title')),
            source: String(block && block.source ? block.source : ''),
            label: String(block && block.label ? block.label : ''),
            enabled: !(block && block.enabled === false),
            variant: String(block && block.variant ? block.variant : ''),
            wrapper: String(block && block.wrapper ? block.wrapper : 'body'),
            children: children.map(function(child) {
                return {
                    type: String(child && child.type ? child.type : 'title'),
                    source: String(child && child.source ? child.source : ''),
                    label: String(child && child.label ? child.label : ''),
                    enabled: !(child && child.enabled === false),
                    variant: String(child && child.variant ? child.variant : ''),
                    wrapper: String(child && child.wrapper ? child.wrapper : 'body')
                };
            })
        };
    }

    function normalizeSectionsState(rawSections) {
        var sections = Array.isArray(rawSections) ? rawSections : [];
        return sections.map(function(section, index) {
            var blocks = Array.isArray(section && section.blocks) ? section.blocks : [];
            return {
                key: String(section && section.key ? section.key : 'section_' + (index + 1)),
                title: String(section && section.title ? section.title : ''),
                layout: String(section && section.layout ? section.layout : 'grid'),
                columns: Math.max(1, parseInt(section && section.columns ? section.columns : 3, 10) || 1),
                templateId: String(section && section.templateId ? section.templateId : ''),
                blocks: blocks.map(function(block) {
                    return normalizeBlockState(block, 'title');
                })
            };
        });
    }

    function getSectionsField(row) {
        return row ? row.querySelector('[data-preview-field="sections"]') : null;
    }

    function getSectionsState(row) {
        var field = getSectionsField(row);
        return normalizeSectionsState(parseJsonValue(field ? field.value : '', []));
    }

    function syncSectionsState(row, sections, options) {
        options = options || {};
        var field = getSectionsField(row);
        if (!field) { return; }
        field.value = JSON.stringify(sections, null, 2);
        if (options.render !== false) {
            renderSectionComposer(row);
        }
        renderAuthoringSnapshot(row.closest('[data-template-editor]'));
        if (options.queue !== false) {
            queuePreview(row);
            queueSlotPreview(row.closest('[data-slot-editor]'));
            queueTemplatePreview(row.closest('[data-template-editor]'));
        }
    }

    function renderSectionComposer(row) {
        var composer = row ? row.querySelector('[data-sections-composer]') : null;
        if (!composer) { return; }
        var typeField = row.querySelector('[data-preview-field="type"]');
        if (!typeField || typeField.value !== 'schema_block') {
            composer.innerHTML = '<div class="ib-sections-composer__muted">Редактор секций доступен только для компонента <code>schema_block</code>.</div>';
            return;
        }
        var sections = getSectionsState(row);
        var libraryHtml = '<div class="ib-sections-composer__library">' +
            '<div class="ib-sections-composer__toolbar">' +
                '<select class="form-control input-sm" data-sections-template-select>' +
                    '<option value="news_featured_stack">news_featured_stack</option>' +
                    '<option value="catalog_showcase">catalog_showcase</option>' +
                    '<option value="team_story">team_story</option>' +
                '</select>' +
                '<button type="button" class="btn btn-default btn-xs" data-sections-append-template>Append template</button>' +
                '<button type="button" class="btn btn-default btn-xs" data-sections-replace-template>Replace sections</button>' +
                '<span class="ib-sections-composer__muted">Section library: reusable schema templates для быстрого authoring.</span>' +
            '</div>' +
        '</div>';
        if (!sections.length) {
            composer.innerHTML = libraryHtml + '<div class="ib-sections-composer__toolbar"><select class="form-control input-sm" data-sections-add-layout><option value="grid">grid</option><option value="list">list</option><option value="hero_list">hero_list</option><option value="timeline">timeline</option></select><button type="button" class="btn btn-default btn-xs" data-sections-add-section>Добавить секцию</button></div><div class="ib-sections-composer__muted">Секции пока не заданы. Можно начать с шаблона из библиотеки или добавить одну секцию.</div>';
            return;
        }
        composer.innerHTML = libraryHtml + '<div class="ib-sections-composer__toolbar"><select class="form-control input-sm" data-sections-add-layout><option value="grid">grid</option><option value="list">list</option><option value="hero_list">hero_list</option><option value="timeline">timeline</option></select><button type="button" class="btn btn-default btn-xs" data-sections-add-section>Добавить секцию</button></div>' + sections.map(function(section, sectionIndex) {
            return '<div class="ib-sections-composer__section" data-section-index="' + sectionIndex + '">' +
                '<div class="ib-sections-composer__section-head">' +
                    '<strong>' + htmlEscape(section.title || section.key) + '</strong>' +
                    '<div class="ib-sections-composer__actions">' +
                        (section.templateId ? '<span class="label label-default">' + htmlEscape(section.templateId) + '</span>' : '') +
                        '<button type="button" class="btn btn-default btn-xs" data-sections-move-section data-direction="up" data-section-index="' + sectionIndex + '">Up</button>' +
                        '<button type="button" class="btn btn-default btn-xs" data-sections-move-section data-direction="down" data-section-index="' + sectionIndex + '">Down</button>' +
                        '<button type="button" class="btn btn-danger btn-xs" data-sections-remove-section data-section-index="' + sectionIndex + '">Удалить</button>' +
                    '</div>' +
                '</div>' +
                '<div class="ib-sections-composer__section-grid">' +
                    '<input class="form-control input-sm" type="text" placeholder="section key" data-section-field="key" data-section-index="' + sectionIndex + '" value="' + htmlEscape(section.key) + '">' +
                    '<input class="form-control input-sm" type="text" placeholder="section title" data-section-field="title" data-section-index="' + sectionIndex + '" value="' + htmlEscape(section.title) + '">' +
                    '<select class="form-control input-sm" data-section-field="layout" data-section-index="' + sectionIndex + '">' +
                        ['grid', 'list', 'hero_list', 'timeline'].map(function(layout) {
                            return '<option value="' + layout + '"' + (section.layout === layout ? ' selected' : '') + '>' + layout + '</option>';
                        }).join('') +
                    '</select>' +
                    '<input class="form-control input-sm" type="number" min="1" data-section-field="columns" data-section-index="' + sectionIndex + '" value="' + htmlEscape(section.columns) + '">' +
                '</div>' +
                '<div class="ib-sections-composer__blocks">' + section.blocks.map(function(block, blockIndex) {
                    return '<div class="ib-sections-composer__block">' +
                        '<div class="ib-sections-composer__block-grid">' +
                            '<select class="form-control input-sm" data-block-field="type" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '">' +
                                Object.keys(sectionBlockPresets).map(function(type) {
                                    return '<option value="' + type + '"' + (block.type === type ? ' selected' : '') + '>' + type + '</option>';
                                }).join('') +
                            '</select>' +
                            '<input class="form-control input-sm" type="text" placeholder="source" data-block-field="source" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" value="' + htmlEscape(block.source) + '">' +
                            '<input class="form-control input-sm" type="text" placeholder="label" data-block-field="label" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" value="' + htmlEscape(block.label) + '">' +
                            '<label class="ib-sections-composer__muted"><input type="checkbox" data-block-field="enabled" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '"' + (block.enabled ? ' checked' : '') + '> on</label>' +
                        '</div>' +
                        '<div class="ib-sections-composer__block-grid" style="margin-top: 8px; grid-template-columns: 1fr 1fr auto;">' +
                            '<input class="form-control input-sm" type="text" placeholder="variant" data-block-field="variant" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" value="' + htmlEscape(block.variant) + '">' +
                            '<select class="form-control input-sm" data-block-field="wrapper" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '">' +
                                ['body', 'media', 'meta', 'actions'].map(function(wrapper) {
                                    return '<option value="' + wrapper + '"' + (block.wrapper === wrapper ? ' selected' : '') + '>' + wrapper + '</option>';
                                }).join('') +
                            '</select>' +
                            '<span class="ib-sections-composer__muted">Nested contract</span>' +
                        '</div>' +
                        '<div class="ib-sections-composer__actions" style="margin-top: 8px;">' +
                            '<button type="button" class="btn btn-default btn-xs" data-sections-move-block data-direction="up" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '">Up</button>' +
                            '<button type="button" class="btn btn-default btn-xs" data-sections-move-block data-direction="down" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '">Down</button>' +
                            '<button type="button" class="btn btn-danger btn-xs" data-sections-remove-block data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '">Удалить</button>' +
                        '</div>' +
                        '<div class="ib-sections-composer__nested">' +
                            '<div class="ib-sections-composer__muted">Child blocks</div>' +
                            (block.children && block.children.length ? block.children.map(function(child, childIndex) {
                                return '<div class="ib-sections-composer__child">' +
                                    '<div class="ib-sections-composer__child-grid">' +
                                        '<select class="form-control input-sm" data-child-field="type" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '">' +
                                            Object.keys(sectionBlockPresets).map(function(type) {
                                                return '<option value="' + type + '"' + (child.type === type ? ' selected' : '') + '>' + type + '</option>';
                                            }).join('') +
                                        '</select>' +
                                        '<input class="form-control input-sm" type="text" placeholder="source" data-child-field="source" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '" value="' + htmlEscape(child.source) + '">' +
                                        '<input class="form-control input-sm" type="text" placeholder="label" data-child-field="label" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '" value="' + htmlEscape(child.label) + '">' +
                                        '<label class="ib-sections-composer__muted"><input type="checkbox" data-child-field="enabled" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '"' + (child.enabled ? ' checked' : '') + '> on</label>' +
                                    '</div>' +
                                    '<div class="ib-sections-composer__child-grid" style="margin-top: 8px; grid-template-columns: 1fr 1fr auto auto auto;">' +
                                        '<input class="form-control input-sm" type="text" placeholder="variant" data-child-field="variant" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '" value="' + htmlEscape(child.variant) + '">' +
                                        '<select class="form-control input-sm" data-child-field="wrapper" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '">' +
                                            ['body', 'media', 'meta', 'actions'].map(function(wrapper) {
                                                return '<option value="' + wrapper + '"' + (child.wrapper === wrapper ? ' selected' : '') + '>' + wrapper + '</option>';
                                            }).join('') +
                                        '</select>' +
                                        '<button type="button" class="btn btn-default btn-xs" data-sections-move-child data-direction="up" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '">Up</button>' +
                                        '<button type="button" class="btn btn-default btn-xs" data-sections-move-child data-direction="down" data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '">Down</button>' +
                                        '<button type="button" class="btn btn-danger btn-xs" data-sections-remove-child data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '" data-child-index="' + childIndex + '">Удалить</button>' +
                                    '</div>' +
                                '</div>';
                            }).join('') : '<div class="ib-sections-composer__muted">Нет child blocks.</div>') +
                            '<div class="ib-sections-composer__toolbar">' +
                                '<select class="form-control input-sm" data-sections-add-child-layout data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '">' +
                                    Object.keys(sectionBlockPresets).map(function(type) { return '<option value="' + type + '">' + type + '</option>'; }).join('') +
                                '</select>' +
                                '<button type="button" class="btn btn-default btn-xs" data-sections-add-child data-section-index="' + sectionIndex + '" data-block-index="' + blockIndex + '">Добавить дочерний блок</button>' +
                            '</div>' +
                        '</div>' +
                    '</div>';
                }).join('') + '</div>' +
                '<div class="ib-sections-composer__toolbar" style="margin-top: 10px;">' +
                    '<select class="form-control input-sm" data-sections-add-block-layout data-section-index="' + sectionIndex + '">' +
                        Object.keys(sectionBlockPresets).map(function(type) { return '<option value="' + type + '">' + type + '</option>'; }).join('') +
                    '</select>' +
                    '<button type="button" class="btn btn-default btn-xs" data-sections-add-block data-section-index="' + sectionIndex + '">Добавить блок</button>' +
                '</div>' +
            '</div>';
        }).join('');
    }

    function getPreviewRow(row) {
        var next = row ? row.nextElementSibling : null;
        if (next && next.hasAttribute('data-component-preview-row')) {
            return next;
        }
        return null;
    }

    function getPreviewBody(row) {
        var previewRow = getPreviewRow(row);
        return previewRow ? previewRow.querySelector('[data-preview-body]') : null;
    }

    function collectComponent(row) {
        var payload = {};
        var fields = row.querySelectorAll('[data-preview-field]');
        fields.forEach(function(field) {
            var name = field.getAttribute('data-preview-field');
            if (!name) { return; }
            if (field.type === 'checkbox') {
                payload[name] = field.checked ? '1' : '';
                return;
            }
            payload[name] = field.value || '';
        });
        return payload;
    }

    function clonePayload(payload) {
        var copy = {};
        Object.keys(payload || {}).forEach(function(key) {
            copy[key] = payload[key];
        });
        return copy;
    }

    function applyComponentPayload(row, payload) {
        if (!row || !payload) { return; }
        row.querySelectorAll('[data-preview-field]').forEach(function(field) {
            var name = field.getAttribute('data-preview-field');
            if (!name || !Object.prototype.hasOwnProperty.call(payload, name)) { return; }
            if (field.type === 'checkbox') {
                field.checked = !!payload[name] && payload[name] !== '0';
                return;
            }
            field.value = payload[name];
        });
    }

    function normalizeSlotKey(value) {
        return String(value || '')
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '_')
            .replace(/_+/g, '_')
            .replace(/^_+|_+$/g, '') || 'slot';
    }

    function getSlotKeys(templateEditor) {
        return getSlotEditors(templateEditor).map(function(slotEditor) {
            return slotEditor.getAttribute('data-slot-key') || '';
        });
    }

    function createUniqueSlotKey(templateEditor, preferredKey) {
        var used = {};
        getSlotKeys(templateEditor).forEach(function(key) {
            used[key] = true;
        });
        var baseKey = normalizeSlotKey(preferredKey);
        var candidate = baseKey;
        var index = 2;
        while (used[candidate]) {
            candidate = baseKey + '_' + index;
            index += 1;
        }
        return candidate;
    }

    function collectSlot(slotEditor) {
        var payload = {
            key: slotEditor.getAttribute('data-slot-key') || '',
            label: slotEditor.getAttribute('data-slot-label') || ''
        };
        payload.allowedWidgets = [];
        slotEditor.querySelectorAll('[data-slot-meta-field="allowedWidgets"]').forEach(function(field) {
            if (field.value) {
                payload.allowedWidgets.push(field.value);
            }
        });
        payload.components = [];
        slotEditor.querySelectorAll('[data-component-row]').forEach(function(row) {
            payload.components.push(collectComponent(row));
        });
        return payload;
    }

    function collectTemplate(templateEditor) {
        var payload = {
            schemaVersion: '1.1',
            source: 'instant_builder_backend',
            key: templateEditor.getAttribute('data-template-key') || '',
            title: templateEditor.getAttribute('data-template-title') || ''
        };
        payload.slotOrder = [];
        payload.slots = {};
        templateEditor.querySelectorAll('[data-slot-editor]').forEach(function(slotEditor) {
            var slot = collectSlot(slotEditor);
            payload.slotOrder.push(slot.key);
            payload.slots[slot.key] = slot;
        });
        return payload;
    }

    function normalizeSnapshotSlots(snapshot) {
        if (!snapshot || !snapshot.slots) { return []; }
        if (Array.isArray(snapshot.slots)) {
            return snapshot.slots;
        }
        var order = Array.isArray(snapshot.slotOrder) ? snapshot.slotOrder : Object.keys(snapshot.slots);
        return order.map(function(slotKey) {
            return snapshot.slots[slotKey];
        }).filter(function(slot) { return !!slot; });
    }

    function clearSlotEditorComponents(slotEditor) {
        var tbody = slotEditor ? slotEditor.querySelector('[data-components-body]') : null;
        if (!tbody) { return; }
        tbody.innerHTML = '';
        tbody.setAttribute('data-next-index', '0');
    }

    function setSlotEditorPayload(slotEditor, slotPayload) {
        if (!slotEditor || !slotPayload) { return; }
        var keyInput = slotEditor.querySelector('[data-slot-meta-input="key"]');
        var labelInput = slotEditor.querySelector('[data-slot-meta-input="label"]');
        var allowedInput = slotEditor.querySelector('[data-slot-meta-input="allowedWidgets"]');
        if (keyInput) {
            keyInput.value = slotPayload.key || 'slot';
        }
        if (labelInput) {
            labelInput.value = slotPayload.label || slotPayload.key || 'slot';
        }
        if (allowedInput) {
            allowedInput.value = Array.isArray(slotPayload.allowedWidgets) && slotPayload.allowedWidgets.length ? slotPayload.allowedWidgets.join(', ') : 'source, schema_block, builder_block';
        }
        updateSlotMetaFromInputs(slotEditor);
        clearSlotEditorComponents(slotEditor);
        (slotPayload.components || []).forEach(function(component) {
            createComponentRow(slotEditor, component, null);
        });
        syncSlotEditorFieldNames(slotEditor);
    }

    function applyTemplateSnapshot(templateEditor, snapshot) {
        if (!templateEditor || !snapshot || !snapshot.key) { return false; }
        var slotPayloads = normalizeSnapshotSlots(snapshot);
        if (!slotPayloads.length) { return false; }
        templateEditor.setAttribute('data-template-key', snapshot.key || '');
        templateEditor.setAttribute('data-template-title', snapshot.title || snapshot.key || '');
        var existingSlots = getSlotEditors(templateEditor);
        var primarySlot = existingSlots[0] || null;
        existingSlots.slice(1).forEach(function(slotEditor) {
            if (slotEditor.parentNode) {
                slotEditor.parentNode.removeChild(slotEditor);
            }
        });
        if (!primarySlot) {
            primarySlot = createSlotEditor(templateEditor);
        }
        setSlotEditorPayload(primarySlot, slotPayloads[0]);
        for (var index = 1; index < slotPayloads.length; index += 1) {
            var createdSlot = createSlotEditor(templateEditor);
            if (createdSlot) {
                setSlotEditorPayload(createdSlot, slotPayloads[index]);
            }
        }
        syncAllSlotEditors(templateEditor);
        setActiveSlot(templateEditor, slotPayloads[0].key || '');
        getSlotEditors(templateEditor).forEach(function(slotEditor) {
            requeueSlotEditor(slotEditor);
        });
        queueTemplatePreview(templateEditor);
        return true;
    }

    function getSlotEditorByKey(templateEditor, slotKey) {
        if (!templateEditor || !slotKey) { return null; }
        var match = null;
        templateEditor.querySelectorAll('[data-slot-editor]').forEach(function(slotEditor) {
            if (!match && slotEditor.getAttribute('data-slot-key') === slotKey) {
                match = slotEditor;
            }
        });
        return match;
    }

    function getPreviewSlotFrameByKey(templateEditor, slotKey) {
        if (!templateEditor || !slotKey) { return null; }
        var match = null;
        templateEditor.querySelectorAll('[data-preview-slot-frame]').forEach(function(frame) {
            if (!match && frame.getAttribute('data-slot-key') === slotKey) {
                match = frame;
            }
        });
        return match;
    }

    function getSlotEditors(templateEditor) {
        return templateEditor ? Array.prototype.slice.call(templateEditor.querySelectorAll('[data-slot-editor]')) : [];
    }

    function updateSlotEditorPresentation(slotEditor) {
        if (!slotEditor) { return; }
        var slotKey = slotEditor.getAttribute('data-slot-key') || '';
        var slotLabel = slotEditor.getAttribute('data-slot-label') || slotKey;
        var allowedWidgets = [];
        slotEditor.querySelectorAll('[data-slot-meta-field="allowedWidgets"]').forEach(function(input) {
            if (input.value) {
                allowedWidgets.push(input.value);
            }
        });
        var labelText = slotEditor.querySelector('[data-slot-label-text]');
        if (labelText) {
            labelText.textContent = slotLabel;
        }
        var keyText = slotEditor.querySelector('[data-slot-key-text]');
        if (keyText) {
            keyText.textContent = slotKey;
        }
        var allowedText = slotEditor.querySelector('[data-slot-allowed-widgets-text]');
        if (allowedText) {
            allowedText.textContent = allowedWidgets.length ? allowedWidgets.join(', ') : 'source, schema_block, builder_block';
        }
        var keyInput = slotEditor.querySelector('[data-slot-meta-input="key"]');
        if (keyInput) {
            keyInput.value = slotKey;
        }
        var labelInput = slotEditor.querySelector('[data-slot-meta-input="label"]');
        if (labelInput) {
            labelInput.value = slotLabel;
        }
        var allowedInput = slotEditor.querySelector('[data-slot-meta-input="allowedWidgets"]');
        if (allowedInput) {
            allowedInput.value = allowedWidgets.length ? allowedWidgets.join(', ') : 'source, schema_block, builder_block';
        }
    }

    function updateSlotMetaFromInputs(slotEditor) {
        if (!slotEditor) { return; }
        var templateEditor = slotEditor.closest('[data-template-editor]');
        var keyInput = slotEditor.querySelector('[data-slot-meta-input="key"]');
        var labelInput = slotEditor.querySelector('[data-slot-meta-input="label"]');
        var allowedInput = slotEditor.querySelector('[data-slot-meta-input="allowedWidgets"]');
        var currentKey = slotEditor.getAttribute('data-slot-key') || 'slot';
        var preferredKey = keyInput ? keyInput.value : currentKey;
        var normalizedKey = normalizeSlotKey(preferredKey);
        if (templateEditor) {
            var used = {};
            getSlotEditors(templateEditor).forEach(function(editor) {
                var key = editor.getAttribute('data-slot-key') || '';
                if (editor !== slotEditor) {
                    used[key] = true;
                }
            });
            var candidate = normalizedKey;
            var index = 2;
            while (used[candidate]) {
                candidate = normalizedKey + '_' + index;
                index += 1;
            }
            normalizedKey = candidate;
        }
        slotEditor.setAttribute('data-slot-key', normalizedKey);
        slotEditor.setAttribute('data-slot-label', labelInput && labelInput.value ? labelInput.value : normalizedKey);

        slotEditor.querySelectorAll('[data-slot-meta-field="allowedWidgets"]').forEach(function(field) {
            field.parentNode.removeChild(field);
        });
        var allowedValues = (allowedInput && allowedInput.value ? allowedInput.value : 'source, schema_block, builder_block')
            .split(',')
            .map(function(item) { return item.trim(); })
            .filter(function(item) { return !!item; });
        if (!allowedValues.length) {
            allowedValues = ['source', 'schema_block', 'builder_block'];
        }
        allowedValues.forEach(function(value) {
            var hidden = document.createElement('input');
            hidden.type = 'hidden';
            hidden.setAttribute('data-slot-meta-field', 'allowedWidgets');
            hidden.value = value;
            slotEditor.insertBefore(hidden, slotEditor.firstChild);
        });
        syncSlotEditorFieldNames(slotEditor);
    }

    function syncSlotEditorFieldNames(slotEditor) {
        if (!slotEditor) { return; }
        var slotKey = slotEditor.getAttribute('data-slot-key') || '';
        var slotLabel = slotEditor.getAttribute('data-slot-label') || slotKey;
        var allowedIndex = 0;
        slotEditor.querySelectorAll('[data-slot-meta-field]').forEach(function(field) {
            var metaName = field.getAttribute('data-slot-meta-field');
            if (metaName === 'key') {
                field.name = 'layout[slots][' + slotKey + '][key]';
                field.value = slotKey;
            }
            if (metaName === 'label') {
                field.name = 'layout[slots][' + slotKey + '][label]';
                field.value = slotLabel;
            }
            if (metaName === 'allowedWidgets') {
                field.name = 'layout[slots][' + slotKey + '][allowedWidgets][' + allowedIndex + ']';
                allowedIndex += 1;
            }
        });
        var rowIndex = 0;
        slotEditor.querySelectorAll('[data-component-row]').forEach(function(row) {
            row.querySelectorAll('[data-preview-field]').forEach(function(field) {
                var fieldName = field.getAttribute('data-preview-field');
                field.name = 'layout[slots][' + slotKey + '][components][' + rowIndex + '][' + fieldName + ']';
            });
            rowIndex += 1;
        });
        var tbody = slotEditor.querySelector('[data-components-body]');
        if (tbody) {
            tbody.setAttribute('data-next-index', String(rowIndex));
        }
        updateSlotEditorPresentation(slotEditor);
    }

    function syncAllSlotEditors(templateEditor) {
        getSlotEditors(templateEditor).forEach(function(slotEditor) {
            syncSlotEditorFieldNames(slotEditor);
        });
    }

    function resetSlotEditorPreviewState(slotEditor) {
        if (!slotEditor) { return; }
        slotEditor.querySelectorAll('[data-preview-body]').forEach(function(body) {
            body.innerHTML = '<div class="ib-preview-muted">Загрузка предпросмотра…</div>';
        });
        var slotPreviewBody = slotEditor.querySelector('[data-slot-preview-body]');
        if (slotPreviewBody) {
            slotPreviewBody.innerHTML = '<div class="ib-preview-muted">Загрузка предпросмотра слота…</div>';
        }
    }

    function createSlotEditor(templateEditor) {
        if (!templateEditor) { return null; }
        var baseSlot = templateEditor.querySelector('[data-slot-editor]');
        if (!baseSlot) { return null; }
        var clone = baseSlot.cloneNode(true);
        var newKey = createUniqueSlotKey(templateEditor, 'slot_new');
        clone.classList.remove('is-active', 'is-dragging', 'is-drop-target');
        clone.setAttribute('data-slot-key', newKey);
        clone.setAttribute('data-slot-label', 'New slot');
        var cloneMetaEditor = clone.querySelector('[data-slot-meta-editor]');
        if (cloneMetaEditor) {
            cloneMetaEditor.style.display = 'block';
        }
        var tbody = clone.querySelector('[data-components-body]');
        if (tbody) {
            tbody.innerHTML = '';
        }
        resetSlotEditorPreviewState(clone);
        var previewHeaderRow = templateEditor.querySelector('.row[style="margin-top: 18px;"]');
        var previewShell = templateEditor.querySelector('[data-template-preview-shell]');
        if (previewHeaderRow && previewHeaderRow.parentNode === templateEditor) {
            templateEditor.insertBefore(clone, previewHeaderRow);
        } else if (previewShell && previewShell.parentNode === templateEditor) {
            templateEditor.insertBefore(clone, previewShell);
        } else {
            templateEditor.appendChild(clone);
        }
        updateSlotEditorPresentation(clone);
        updateSlotMetaFromInputs(clone);
        return clone;
    }

    function setActiveSlot(templateEditor, slotKey) {
        if (!templateEditor) { return; }
        templateEditor.setAttribute('data-active-slot-key', slotKey || '');
        templateEditor.querySelectorAll('[data-slot-editor]').forEach(function(slotEditor) {
            slotEditor.classList.toggle('is-active', !!slotKey && slotEditor.getAttribute('data-slot-key') === slotKey);
        });
        templateEditor.querySelectorAll('[data-preview-slot-link]').forEach(function(item) {
            item.classList.toggle('is-active', !!slotKey && item.getAttribute('data-slot-key') === slotKey);
        });
        templateEditor.querySelectorAll('[data-preview-slot-frame]').forEach(function(frame) {
            frame.classList.toggle('is-active', !!slotKey && frame.getAttribute('data-slot-key') === slotKey);
        });
        renderAuthoringSnapshot(templateEditor);
    }

    function restoreActiveSlot(templateEditor) {
        if (!templateEditor) { return; }
        var activeSlotKey = templateEditor.getAttribute('data-active-slot-key') || '';
        if (!activeSlotKey) {
            var firstSlot = templateEditor.querySelector('[data-slot-editor]');
            activeSlotKey = firstSlot ? (firstSlot.getAttribute('data-slot-key') || '') : '';
        }
        setActiveSlot(templateEditor, activeSlotKey);
    }

    function scrollToSlotEditor(templateEditor, slotKey, focusFirstField) {
        var slotEditor = getSlotEditorByKey(templateEditor, slotKey);
        if (!slotEditor) { return null; }
        setActiveSlot(templateEditor, slotKey);
        slotEditor.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (focusFirstField) {
            window.setTimeout(function() {
                var field = slotEditor.querySelector('input, select, textarea');
                if (field) {
                    field.focus();
                }
            }, 180);
        }
        return slotEditor;
    }

    function moveSlotEditor(templateEditor, slotEditor, direction) {
        if (!templateEditor || !slotEditor || !direction) { return false; }
        var slots = getSlotEditors(templateEditor);
        var currentIndex = slots.indexOf(slotEditor);
        if (currentIndex === -1) { return false; }
        if (direction === 'up' && currentIndex > 0) {
            slotEditor.parentNode.insertBefore(slotEditor, slots[currentIndex - 1]);
            return true;
        }
        if (direction === 'down' && currentIndex < slots.length - 1) {
            slotEditor.parentNode.insertBefore(slots[currentIndex + 1], slotEditor);
            return true;
        }
        return false;
    }

    function duplicateSlotEditor(slotEditor) {
        if (!slotEditor) { return null; }
        var templateEditor = slotEditor.closest('[data-template-editor]');
        if (!templateEditor) { return null; }
        var slotKey = slotEditor.getAttribute('data-slot-key') || 'slot';
        var slotLabel = slotEditor.getAttribute('data-slot-label') || slotKey;
        var duplicate = slotEditor.cloneNode(true);
        duplicate.classList.remove('is-active', 'is-dragging', 'is-drop-target');
        duplicate.setAttribute('data-slot-key', createUniqueSlotKey(templateEditor, slotKey + '_copy'));
        duplicate.setAttribute('data-slot-label', slotLabel + ' Copy');
        var duplicateMetaEditor = duplicate.querySelector('[data-slot-meta-editor]');
        if (duplicateMetaEditor) {
            duplicateMetaEditor.style.display = 'none';
        }
        slotEditor.insertAdjacentElement('afterend', duplicate);
        resetSlotEditorPreviewState(duplicate);
        syncSlotEditorFieldNames(duplicate);
        return duplicate;
    }

    function removeSlotEditor(templateEditor, slotEditor) {
        if (!templateEditor || !slotEditor) { return null; }
        var slots = getSlotEditors(templateEditor);
        if (slots.length <= 1) {
            return slotEditor;
        }
        var index = slots.indexOf(slotEditor);
        if (index === -1) { return null; }
        var fallback = slots[index + 1] || slots[index - 1] || null;
        slotEditor.parentNode.removeChild(slotEditor);
        syncAllSlotEditors(templateEditor);
        return fallback;
    }

    function requeueSlotEditor(slotEditor) {
        if (!slotEditor) { return; }
        slotEditor.querySelectorAll('[data-component-row]').forEach(function(row) {
            queuePreview(row);
        });
        queueSlotPreview(slotEditor);
    }

    function renderPreviewMessage(row, html) {
        var body = getPreviewBody(row);
        if (!body) { return; }
        body.innerHTML = html;
    }

    function getSlotPreviewBody(slotEditor) {
        return slotEditor ? slotEditor.querySelector('[data-slot-preview-body]') : null;
    }

    function renderSlotPreviewMessage(slotEditor, html) {
        var body = getSlotPreviewBody(slotEditor);
        if (!body) { return; }
        body.innerHTML = html;
    }

    function getTemplatePreviewBody(templateEditor) {
        return templateEditor ? templateEditor.querySelector('[data-template-preview-body]') : null;
    }

    function renderTemplatePreviewMessage(templateEditor, html) {
        var body = getTemplatePreviewBody(templateEditor);
        if (!body) { return; }
        body.innerHTML = html;
        restoreActiveSlot(templateEditor);
        renderAuthoringSnapshot(templateEditor);
    }

    function setTemplatePreviewDevice(templateEditor, device) {
        if (!templateEditor) { return; }
        var shell = templateEditor.querySelector('[data-template-preview-shell]');
        if (!shell) { return; }
        shell.setAttribute('data-preview-device', device);
        templateEditor.querySelectorAll('[data-preview-device-button]').forEach(function(button) {
            button.classList.toggle('is-active', button.getAttribute('data-device') === device);
        });
    }

    function renderAuthoringSnapshot(templateEditor) {
        if (!templateEditor) { return; }
        var body = templateEditor.querySelector('[data-authoring-snapshot-body]');
        if (!body) { return; }
        var payload = collectTemplate(templateEditor);
        payload.activeSlotKey = templateEditor.getAttribute('data-active-slot-key') || '';
        body.value = JSON.stringify(payload, null, 2);
    }

    function createComponentRow(slotEditor, payload, insertAfterNode) {
        if (!slotEditor) { return null; }
        var slotKey = slotEditor.getAttribute('data-slot-key') || '';
        var tbody = slotEditor.querySelector('[data-components-body]');
        if (!tbody || !slotKey) { return null; }
        var nextIndex = parseInt(tbody.getAttribute('data-next-index') || '0', 10) || 0;
        var html = rowTemplate.replace(/__SLOT_KEY__/g, slotKey).replace(/__INDEX__/g, String(nextIndex));
        if (insertAfterNode && insertAfterNode.parentNode === tbody) {
            insertAfterNode.insertAdjacentHTML('afterend', html);
        } else {
            tbody.insertAdjacentHTML('beforeend', html);
        }
        tbody.setAttribute('data-next-index', String(nextIndex + 1));
        var newRow = null;
        if (insertAfterNode && insertAfterNode.parentNode === tbody) {
            var candidate = insertAfterNode.nextElementSibling;
            while (candidate) {
                if (candidate.hasAttribute('data-component-row')) {
                    newRow = candidate;
                    break;
                }
                candidate = candidate.nextElementSibling;
            }
        }
        if (!newRow) {
            var rows = tbody.querySelectorAll('[data-component-row]');
            newRow = rows[rows.length - 1] || null;
        }
        if (newRow && payload) {
            applyComponentPayload(newRow, payload);
        }
        if (newRow) {
            renderSectionComposer(newRow);
        }
        syncSlotEditorFieldNames(slotEditor);
        return newRow;
    }

    function addComponentToSlotEditor(slotEditor) {
        if (!slotEditor) { return null; }
        var newRow = createComponentRow(slotEditor, null, null);
        if (newRow) {
            queuePreview(newRow);
            window.setTimeout(function() {
                var firstField = newRow.querySelector('select, input, textarea');
                if (firstField) {
                    firstField.focus();
                }
            }, 120);
        }
        return newRow;
    }

    function duplicateComponentRow(row) {
        if (!row) { return null; }
        var slotEditor = row.closest('[data-slot-editor]');
        var previewRow = getPreviewRow(row);
        if (!slotEditor || !previewRow) { return null; }
        var payload = collectComponent(row);
        var newRow = createComponentRow(slotEditor, payload, previewRow);
        if (newRow) {
            queuePreview(newRow);
            window.setTimeout(function() {
                var titleField = newRow.querySelector('[data-preview-field="title"]');
                if (titleField) {
                    titleField.focus();
                    if (typeof titleField.select === 'function') {
                        titleField.select();
                    }
                }
            }, 120);
        }
        return newRow;
    }

    function addSlotItemPreset(slotEditor, presetKey) {
        if (!slotEditor || !presetKey || !slotItemPresets[presetKey]) { return null; }
        var payload = clonePayload(slotItemPresets[presetKey]);
        var newRow = createComponentRow(slotEditor, payload, null);
        if (newRow) {
            queuePreview(newRow);
        }
        return newRow;
    }

    function moveComponentRow(row, direction) {
        if (!row || !direction) { return false; }
        var tbody = row.parentNode;
        var previewRow = getPreviewRow(row);
        if (!tbody || !previewRow) { return false; }
        if (direction === 'up') {
            var previousPreview = row.previousElementSibling;
            var previousRow = previousPreview ? previousPreview.previousElementSibling : null;
            if (previousPreview && previousPreview.hasAttribute('data-component-preview-row') && previousRow && previousRow.hasAttribute('data-component-row')) {
                tbody.insertBefore(row, previousRow);
                tbody.insertBefore(previewRow, previousRow);
                return true;
            }
        }
        if (direction === 'down') {
            var nextRow = previewRow.nextElementSibling;
            var nextPreview = nextRow ? nextRow.nextElementSibling : null;
            if (nextRow && nextRow.hasAttribute('data-component-row') && nextPreview && nextPreview.hasAttribute('data-component-preview-row')) {
                tbody.insertBefore(nextRow, row);
                tbody.insertBefore(nextPreview, row);
                return true;
            }
        }
        return false;
    }

    function queuePreview(row) {
        if (!row) { return; }
        if (row._previewTimer) {
            window.clearTimeout(row._previewTimer);
        }
        row._previewTimer = window.setTimeout(function() {
            requestPreview(row);
        }, 450);
    }

    function queueSlotPreview(slotEditor) {
        if (!slotEditor) { return; }
        if (slotEditor._slotPreviewTimer) {
            window.clearTimeout(slotEditor._slotPreviewTimer);
        }
        slotEditor._slotPreviewTimer = window.setTimeout(function() {
            requestSlotPreview(slotEditor);
        }, 650);
    }

    function queueTemplatePreview(templateEditor) {
        if (!templateEditor) { return; }
        if (templateEditor._templatePreviewTimer) {
            window.clearTimeout(templateEditor._templatePreviewTimer);
        }
        templateEditor._templatePreviewTimer = window.setTimeout(function() {
            requestTemplatePreview(templateEditor);
        }, 900);
    }

    function requestPreview(row) {
        var component = collectComponent(row);
        if (component.type !== 'schema_block') {
            renderPreviewMessage(row, '<div class="ib-preview-muted">Предпросмотр в реальном времени доступен для типа <code>schema_block</code>. Для <code>source</code> используется общий слот.</div>');
            return;
        }
        if (!previewUrl) {
            renderPreviewMessage(row, '<div class="alert alert-warning">Preview URL не сконфигурирован.</div>');
            return;
        }

        var body = getPreviewBody(row);
        if (body) {
            body.innerHTML = '<div class="ib-preview-loading">Обновляем runtime preview…</div>';
        }

        var formData = new URLSearchParams();
        Object.keys(component).forEach(function(key) {
            formData.append('component[' + key + ']', component[key]);
        });

        fetch(previewUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
            },
            credentials: 'same-origin',
            body: formData.toString()
        })
        .then(function(response) { return response.json(); })
        .then(function(data) {
            renderPreviewMessage(row, data && data.html ? data.html : '<div class="alert alert-warning">Preview вернул пустой ответ.</div>');
        })
        .catch(function(error) {
            renderPreviewMessage(row, '<div class="alert alert-danger">Не удалось обновить preview: ' + String(error && error.message ? error.message : error) + '</div>');
        });
    }

    function requestSlotPreview(slotEditor) {
        var slot = collectSlot(slotEditor);
        if (!slotPreviewUrl) {
            renderSlotPreviewMessage(slotEditor, '<div class="alert alert-warning">Slot preview URL не сконфигурирован.</div>');
            return;
        }
        if (!slot.components.length) {
            renderSlotPreviewMessage(slotEditor, '<div class="ib-preview-muted">Добавьте хотя бы один component, чтобы увидеть slot preview.</div>');
            return;
        }

        renderSlotPreviewMessage(slotEditor, '<div class="ib-preview-loading">Обновляем slot runtime preview…</div>');

        var formData = new URLSearchParams();
        formData.append('slot[key]', slot.key || '');
        formData.append('slot[label]', slot.label || '');
        (slot.allowedWidgets || []).forEach(function(widget, widgetIndex) {
            formData.append('slot[allowedWidgets][' + widgetIndex + ']', widget);
        });
        slot.components.forEach(function(component, index) {
            Object.keys(component).forEach(function(key) {
                formData.append('slot[components][' + index + '][' + key + ']', component[key]);
            });
        });

        fetch(slotPreviewUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
            },
            credentials: 'same-origin',
            body: formData.toString()
        })
        .then(function(response) { return response.json(); })
        .then(function(data) {
            renderSlotPreviewMessage(slotEditor, data && data.html ? data.html : '<div class="alert alert-warning">Slot preview вернул пустой ответ.</div>');
        })
        .catch(function(error) {
            renderSlotPreviewMessage(slotEditor, '<div class="alert alert-danger">Не удалось обновить slot preview: ' + String(error && error.message ? error.message : error) + '</div>');
        });
    }

    function requestTemplatePreview(templateEditor) {
        var template = collectTemplate(templateEditor);
        if (!templatePreviewUrl) {
            renderTemplatePreviewMessage(templateEditor, '<div class="alert alert-warning">Template preview URL не сконфигурирован.</div>');
            return;
        }
        if (!template.key) {
            renderTemplatePreviewMessage(templateEditor, '<div class="alert alert-warning">Template key не заполнен.</div>');
            return;
        }

        renderTemplatePreviewMessage(templateEditor, '<div class="ib-preview-loading">Обновляем предпросмотр макета…</div>');

        var formData = new URLSearchParams();
        formData.append('template[key]', template.key || '');
        formData.append('template[title]', template.title || '');
        Object.keys(template.slots).forEach(function(slotKey) {
            var slot = template.slots[slotKey];
            formData.append('template[slots][' + slotKey + '][key]', slot.key || '');
            formData.append('template[slots][' + slotKey + '][label]', slot.label || '');
            (slot.allowedWidgets || []).forEach(function(widget, widgetIndex) {
                formData.append('template[slots][' + slotKey + '][allowedWidgets][' + widgetIndex + ']', widget);
            });
            (slot.components || []).forEach(function(component, index) {
                Object.keys(component).forEach(function(key) {
                    formData.append('template[slots][' + slotKey + '][components][' + index + '][' + key + ']', component[key]);
                });
            });
        });

        fetch(templatePreviewUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
            },
            credentials: 'same-origin',
            body: formData.toString()
        })
        .then(function(response) { return response.json(); })
        .then(function(data) {
            renderTemplatePreviewMessage(templateEditor, data && data.html ? data.html : '<div class="alert alert-warning">Template preview вернул пустой ответ.</div>');
        })
        .catch(function(error) {
            renderTemplatePreviewMessage(templateEditor, '<div class="alert alert-danger">Не удалось обновить template preview: ' + String(error && error.message ? error.message : error) + '</div>');
        });
    }

    document.addEventListener('click', function(event) {
        var appendTemplateButton = event.target.closest('[data-sections-append-template]');
        if (appendTemplateButton) {
            var rowForAppendTemplate = appendTemplateButton.closest('[data-component-row]');
            if (rowForAppendTemplate) {
                var templateSelect = rowForAppendTemplate.querySelector('[data-sections-template-select]');
                var templateSections = createSectionsFromTemplate(templateSelect ? templateSelect.value : '');
                var mergedSections = getSectionsState(rowForAppendTemplate).concat(templateSections);
                syncSectionsState(rowForAppendTemplate, mergedSections);
            }
            return;
        }

        var replaceTemplateButton = event.target.closest('[data-sections-replace-template]');
        if (replaceTemplateButton) {
            var rowForReplaceTemplate = replaceTemplateButton.closest('[data-component-row]');
            if (rowForReplaceTemplate) {
                var replaceSelect = rowForReplaceTemplate.querySelector('[data-sections-template-select]');
                syncSectionsState(rowForReplaceTemplate, createSectionsFromTemplate(replaceSelect ? replaceSelect.value : ''));
            }
            return;
        }

        var addSectionButton = event.target.closest('[data-sections-add-section]');
        if (addSectionButton) {
            var rowForSectionAdd = addSectionButton.closest('[data-component-row]');
            if (rowForSectionAdd) {
                var layoutSelect = rowForSectionAdd.querySelector('[data-sections-add-layout]');
                var sectionsToAdd = getSectionsState(rowForSectionAdd);
                sectionsToAdd.push(createSectionFromPreset(layoutSelect ? layoutSelect.value : 'grid'));
                syncSectionsState(rowForSectionAdd, sectionsToAdd);
            }
            return;
        }

        var removeSectionButton = event.target.closest('[data-sections-remove-section]');
        if (removeSectionButton) {
            var rowForSectionRemove = removeSectionButton.closest('[data-component-row]');
            var sectionIndexForRemove = parseInt(removeSectionButton.getAttribute('data-section-index') || '-1', 10);
            if (rowForSectionRemove && sectionIndexForRemove >= 0) {
                var sectionsAfterRemove = getSectionsState(rowForSectionRemove);
                sectionsAfterRemove.splice(sectionIndexForRemove, 1);
                syncSectionsState(rowForSectionRemove, sectionsAfterRemove);
            }
            return;
        }

        var moveSectionButton = event.target.closest('[data-sections-move-section]');
        if (moveSectionButton) {
            var rowForSectionMove = moveSectionButton.closest('[data-component-row]');
            var sectionIndexForMove = parseInt(moveSectionButton.getAttribute('data-section-index') || '-1', 10);
            var sectionDirection = moveSectionButton.getAttribute('data-direction') || '';
            if (rowForSectionMove && sectionIndexForMove >= 0) {
                var sectionsForMove = getSectionsState(rowForSectionMove);
                var targetSectionIndex = sectionDirection === 'up' ? sectionIndexForMove - 1 : sectionIndexForMove + 1;
                if (sectionsForMove[targetSectionIndex]) {
                    var movedSection = sectionsForMove.splice(sectionIndexForMove, 1)[0];
                    sectionsForMove.splice(targetSectionIndex, 0, movedSection);
                    syncSectionsState(rowForSectionMove, sectionsForMove);
                }
            }
            return;
        }

        var addBlockButton = event.target.closest('[data-sections-add-block]');
        if (addBlockButton) {
            var rowForBlockAdd = addBlockButton.closest('[data-component-row]');
            var sectionIndexForBlockAdd = parseInt(addBlockButton.getAttribute('data-section-index') || '-1', 10);
            if (rowForBlockAdd && sectionIndexForBlockAdd >= 0) {
                var sectionsForBlockAdd = getSectionsState(rowForBlockAdd);
                if (sectionsForBlockAdd[sectionIndexForBlockAdd]) {
                    var blockPresetSelect = rowForBlockAdd.querySelector('[data-sections-add-block-layout][data-section-index="' + sectionIndexForBlockAdd + '"]');
                    sectionsForBlockAdd[sectionIndexForBlockAdd].blocks.push(createBlockFromPreset(blockPresetSelect ? blockPresetSelect.value : 'title'));
                    syncSectionsState(rowForBlockAdd, sectionsForBlockAdd);
                }
            }
            return;
        }

        var removeBlockButton = event.target.closest('[data-sections-remove-block]');
        if (removeBlockButton) {
            var rowForBlockRemove = removeBlockButton.closest('[data-component-row]');
            var sectionIndexForBlockRemove = parseInt(removeBlockButton.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForRemove = parseInt(removeBlockButton.getAttribute('data-block-index') || '-1', 10);
            if (rowForBlockRemove && sectionIndexForBlockRemove >= 0 && blockIndexForRemove >= 0) {
                var sectionsForBlockRemove = getSectionsState(rowForBlockRemove);
                if (sectionsForBlockRemove[sectionIndexForBlockRemove]) {
                    sectionsForBlockRemove[sectionIndexForBlockRemove].blocks.splice(blockIndexForRemove, 1);
                    syncSectionsState(rowForBlockRemove, sectionsForBlockRemove);
                }
            }
            return;
        }

        var moveBlockButton = event.target.closest('[data-sections-move-block]');
        if (moveBlockButton) {
            var rowForBlockMove = moveBlockButton.closest('[data-component-row]');
            var sectionIndexForBlockMove = parseInt(moveBlockButton.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForMove = parseInt(moveBlockButton.getAttribute('data-block-index') || '-1', 10);
            var blockDirection = moveBlockButton.getAttribute('data-direction') || '';
            if (rowForBlockMove && sectionIndexForBlockMove >= 0 && blockIndexForMove >= 0) {
                var sectionsForBlockMove = getSectionsState(rowForBlockMove);
                var blocksForMove = sectionsForBlockMove[sectionIndexForBlockMove] ? sectionsForBlockMove[sectionIndexForBlockMove].blocks : null;
                var targetBlockIndex = blockDirection === 'up' ? blockIndexForMove - 1 : blockIndexForMove + 1;
                if (blocksForMove && blocksForMove[targetBlockIndex]) {
                    var movedBlock = blocksForMove.splice(blockIndexForMove, 1)[0];
                    blocksForMove.splice(targetBlockIndex, 0, movedBlock);
                    syncSectionsState(rowForBlockMove, sectionsForBlockMove);
                }
            }
            return;
        }

        var addChildButton = event.target.closest('[data-sections-add-child]');
        if (addChildButton) {
            var rowForChildAdd = addChildButton.closest('[data-component-row]');
            var sectionIndexForChildAdd = parseInt(addChildButton.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForChildAdd = parseInt(addChildButton.getAttribute('data-block-index') || '-1', 10);
            if (rowForChildAdd && sectionIndexForChildAdd >= 0 && blockIndexForChildAdd >= 0) {
                var sectionsForChildAdd = getSectionsState(rowForChildAdd);
                var targetBlockForChildAdd = sectionsForChildAdd[sectionIndexForChildAdd] && sectionsForChildAdd[sectionIndexForChildAdd].blocks[blockIndexForChildAdd];
                if (targetBlockForChildAdd) {
                    targetBlockForChildAdd.children = Array.isArray(targetBlockForChildAdd.children) ? targetBlockForChildAdd.children : [];
                    var childPresetSelect = rowForChildAdd.querySelector('[data-sections-add-child-layout][data-section-index="' + sectionIndexForChildAdd + '"][data-block-index="' + blockIndexForChildAdd + '"]');
                    targetBlockForChildAdd.children.push(createBlockFromPreset(childPresetSelect ? childPresetSelect.value : 'title'));
                    syncSectionsState(rowForChildAdd, sectionsForChildAdd);
                }
            }
            return;
        }

        var removeChildButton = event.target.closest('[data-sections-remove-child]');
        if (removeChildButton) {
            var rowForChildRemove = removeChildButton.closest('[data-component-row]');
            var sectionIndexForChildRemove = parseInt(removeChildButton.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForChildRemove = parseInt(removeChildButton.getAttribute('data-block-index') || '-1', 10);
            var childIndexForRemove = parseInt(removeChildButton.getAttribute('data-child-index') || '-1', 10);
            if (rowForChildRemove && sectionIndexForChildRemove >= 0 && blockIndexForChildRemove >= 0 && childIndexForRemove >= 0) {
                var sectionsForChildRemove = getSectionsState(rowForChildRemove);
                var targetBlockForChildRemove = sectionsForChildRemove[sectionIndexForChildRemove] && sectionsForChildRemove[sectionIndexForChildRemove].blocks[blockIndexForChildRemove];
                if (targetBlockForChildRemove && Array.isArray(targetBlockForChildRemove.children)) {
                    targetBlockForChildRemove.children.splice(childIndexForRemove, 1);
                    syncSectionsState(rowForChildRemove, sectionsForChildRemove);
                }
            }
            return;
        }

        var moveChildButton = event.target.closest('[data-sections-move-child]');
        if (moveChildButton) {
            var rowForChildMove = moveChildButton.closest('[data-component-row]');
            var sectionIndexForChildMove = parseInt(moveChildButton.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForChildMove = parseInt(moveChildButton.getAttribute('data-block-index') || '-1', 10);
            var childIndexForMove = parseInt(moveChildButton.getAttribute('data-child-index') || '-1', 10);
            var childDirection = moveChildButton.getAttribute('data-direction') || '';
            if (rowForChildMove && sectionIndexForChildMove >= 0 && blockIndexForChildMove >= 0 && childIndexForMove >= 0) {
                var sectionsForChildMove = getSectionsState(rowForChildMove);
                var targetBlockForChildMove = sectionsForChildMove[sectionIndexForChildMove] && sectionsForChildMove[sectionIndexForChildMove].blocks[blockIndexForChildMove];
                var childrenForMove = targetBlockForChildMove && Array.isArray(targetBlockForChildMove.children) ? targetBlockForChildMove.children : null;
                var targetChildIndex = childDirection === 'up' ? childIndexForMove - 1 : childIndexForMove + 1;
                if (childrenForMove && childrenForMove[targetChildIndex]) {
                    var movedChild = childrenForMove.splice(childIndexForMove, 1)[0];
                    childrenForMove.splice(targetChildIndex, 0, movedChild);
                    syncSectionsState(rowForChildMove, sectionsForChildMove);
                }
            }
            return;
        }

        var refreshSnapshotButton = event.target.closest('[data-refresh-snapshot]');
        if (refreshSnapshotButton) {
            var templateEditorForRefresh = refreshSnapshotButton.closest('[data-template-editor]');
            if (templateEditorForRefresh) {
                renderAuthoringSnapshot(templateEditorForRefresh);
            }
            return;
        }

        var copySnapshotButton = event.target.closest('[data-copy-snapshot]');
        if (copySnapshotButton) {
            var templateEditorForCopy = copySnapshotButton.closest('[data-template-editor]');
            var snapshotBody = templateEditorForCopy ? templateEditorForCopy.querySelector('[data-authoring-snapshot-body]') : null;
            if (snapshotBody) {
                snapshotBody.focus();
                snapshotBody.select();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(snapshotBody.value).catch(function() {});
                }
            }
            return;
        }

        var importSnapshotButton = event.target.closest('[data-import-snapshot]');
        if (importSnapshotButton) {
            var templateEditorForImport = importSnapshotButton.closest('[data-template-editor]');
            var importBody = templateEditorForImport ? templateEditorForImport.querySelector('[data-authoring-import-body]') : null;
            var importPayload = parseJsonValue(importBody ? importBody.value : '', null);
            if (!templateEditorForImport || !importPayload) {
                window.alert('Снимок JSON не распознан.');
                return;
            }
            if (!applyTemplateSnapshot(templateEditorForImport, importPayload)) {
                window.alert('Snapshot не содержит корректный template payload.');
            }
            return;
        }

        var createSlotButton = event.target.closest('[data-create-slot]');
        if (createSlotButton) {
            var templateEditorForCreate = createSlotButton.closest('[data-template-editor]');
            if (templateEditorForCreate) {
                var createdSlot = createSlotEditor(templateEditorForCreate);
                if (createdSlot) {
                    addComponentToSlotEditor(createdSlot);
                    syncAllSlotEditors(templateEditorForCreate);
                    setActiveSlot(templateEditorForCreate, createdSlot.getAttribute('data-slot-key') || '');
                    createdSlot.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    requeueSlotEditor(createdSlot);
                    queueTemplatePreview(templateEditorForCreate);
                }
            }
            return;
        }

        var duplicateActiveSlotButton = event.target.closest('[data-duplicate-active-slot]');
        if (duplicateActiveSlotButton) {
            var templateEditorForActiveDuplicate = duplicateActiveSlotButton.closest('[data-template-editor]');
            var activeSlotKey = templateEditorForActiveDuplicate ? (templateEditorForActiveDuplicate.getAttribute('data-active-slot-key') || '') : '';
            var activeSlotEditor = templateEditorForActiveDuplicate ? getSlotEditorByKey(templateEditorForActiveDuplicate, activeSlotKey) : null;
            if (!activeSlotEditor && templateEditorForActiveDuplicate) {
                activeSlotEditor = templateEditorForActiveDuplicate.querySelector('[data-slot-editor]');
            }
            if (templateEditorForActiveDuplicate && activeSlotEditor) {
                var duplicatedActiveSlot = duplicateSlotEditor(activeSlotEditor);
                if (duplicatedActiveSlot) {
                    syncAllSlotEditors(templateEditorForActiveDuplicate);
                    setActiveSlot(templateEditorForActiveDuplicate, duplicatedActiveSlot.getAttribute('data-slot-key') || '');
                    duplicatedActiveSlot.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    requeueSlotEditor(duplicatedActiveSlot);
                    queueTemplatePreview(templateEditorForActiveDuplicate);
                }
            }
            return;
        }

        var toggleSlotMetaButton = event.target.closest('[data-toggle-slot-meta]');
        if (toggleSlotMetaButton) {
            var slotEditorForMeta = toggleSlotMetaButton.closest('[data-slot-editor]');
            var metaEditor = slotEditorForMeta ? slotEditorForMeta.querySelector('[data-slot-meta-editor]') : null;
            if (metaEditor) {
                metaEditor.style.display = metaEditor.style.display === 'none' ? 'block' : 'none';
            }
            return;
        }

        var moveSlotButton = event.target.closest('[data-move-slot]');
        if (moveSlotButton) {
            var slotEditorForMove = moveSlotButton.closest('[data-slot-editor]');
            var templateEditorForMove = moveSlotButton.closest('[data-template-editor]');
            if (slotEditorForMove && templateEditorForMove) {
                var movedSlot = moveSlotEditor(templateEditorForMove, slotEditorForMove, moveSlotButton.getAttribute('data-direction') || '');
                if (movedSlot) {
                    syncAllSlotEditors(templateEditorForMove);
                    setActiveSlot(templateEditorForMove, slotEditorForMove.getAttribute('data-slot-key') || '');
                    slotEditorForMove.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    queueTemplatePreview(templateEditorForMove);
                }
            }
            return;
        }

        var duplicateSlotButton = event.target.closest('[data-duplicate-slot]');
        if (duplicateSlotButton) {
            var templateEditorForDuplicate = duplicateSlotButton.closest('[data-template-editor]');
            var slotEditorForDuplicate = duplicateSlotButton.closest('[data-slot-editor]');
            if (!slotEditorForDuplicate && templateEditorForDuplicate) {
                slotEditorForDuplicate = getSlotEditorByKey(templateEditorForDuplicate, duplicateSlotButton.getAttribute('data-slot-key') || '');
            }
            if (slotEditorForDuplicate && templateEditorForDuplicate) {
                var duplicatedSlot = duplicateSlotEditor(slotEditorForDuplicate);
                if (duplicatedSlot) {
                    syncAllSlotEditors(templateEditorForDuplicate);
                    setActiveSlot(templateEditorForDuplicate, duplicatedSlot.getAttribute('data-slot-key') || '');
                    duplicatedSlot.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    requeueSlotEditor(duplicatedSlot);
                    queueTemplatePreview(templateEditorForDuplicate);
                }
            }
            return;
        }

        var removeSlotButton = event.target.closest('[data-remove-slot]');
        if (removeSlotButton) {
            var templateEditorForSlotRemove = removeSlotButton.closest('[data-template-editor]');
            var slotEditorForRemove = removeSlotButton.closest('[data-slot-editor]');
            if (!slotEditorForRemove && templateEditorForSlotRemove) {
                slotEditorForRemove = getSlotEditorByKey(templateEditorForSlotRemove, removeSlotButton.getAttribute('data-slot-key') || '');
            }
            if (slotEditorForRemove && templateEditorForSlotRemove) {
                var nextActiveSlot = removeSlotEditor(templateEditorForSlotRemove, slotEditorForRemove);
                if (nextActiveSlot) {
                    setActiveSlot(templateEditorForSlotRemove, nextActiveSlot.getAttribute('data-slot-key') || '');
                } else {
                    setActiveSlot(templateEditorForSlotRemove, '');
                }
                queueTemplatePreview(templateEditorForSlotRemove);
            }
            return;
        }

        var createPresetButton = event.target.closest('[data-create-slot-item-preset]');
        if (createPresetButton) {
            var slotEditorForPreset = createPresetButton.closest('[data-slot-editor]');
            var templateEditorForPreset = createPresetButton.closest('[data-template-editor]');
            var presetSelect = slotEditorForPreset ? slotEditorForPreset.querySelector('[data-slot-preset-select]') : null;
            var presetKey = presetSelect ? (presetSelect.value || '') : '';
            if (slotEditorForPreset && templateEditorForPreset && presetKey) {
                var presetRow = addSlotItemPreset(slotEditorForPreset, presetKey);
                if (presetRow) {
                    setActiveSlot(templateEditorForPreset, slotEditorForPreset.getAttribute('data-slot-key') || '');
                    queueSlotPreview(slotEditorForPreset);
                    queueTemplatePreview(templateEditorForPreset);
                }
            }
            return;
        }

        var addButton = event.target.closest('[data-add-component]');
        if (addButton) {
            var slotEditor = addButton.closest('[data-slot-editor]');
            if (!slotEditor) { return; }
            var templateEditor = addButton.closest('[data-template-editor]');
            var createdRow = addComponentToSlotEditor(slotEditor);
            setActiveSlot(templateEditor, slotEditor.getAttribute('data-slot-key') || '');
            if (createdRow) {
                queueSlotPreview(slotEditor);
                queueTemplatePreview(templateEditor);
            }
            return;
        }

        var moveComponentButton = event.target.closest('[data-move-component]');
        if (moveComponentButton) {
            var rowForMove = moveComponentButton.closest('[data-component-row]');
            if (rowForMove) {
                var moved = moveComponentRow(rowForMove, moveComponentButton.getAttribute('data-direction') || '');
                if (moved) {
                    var slotEditorForComponentMove = rowForMove.closest('[data-slot-editor]');
                    var templateEditorForComponentMove = rowForMove.closest('[data-template-editor]');
                    syncSlotEditorFieldNames(slotEditorForComponentMove);
                    setActiveSlot(templateEditorForComponentMove, slotEditorForComponentMove ? (slotEditorForComponentMove.getAttribute('data-slot-key') || '') : '');
                    rowForMove.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    queueSlotPreview(slotEditorForComponentMove);
                    queueTemplatePreview(templateEditorForComponentMove);
                }
            }
            return;
        }

        var duplicateComponentButton = event.target.closest('[data-duplicate-component]');
        if (duplicateComponentButton) {
            var rowForDuplicate = duplicateComponentButton.closest('[data-component-row]');
            if (rowForDuplicate) {
                var slotEditorForDuplicate = rowForDuplicate.closest('[data-slot-editor]');
                var templateEditorForDuplicate = rowForDuplicate.closest('[data-template-editor]');
                var duplicatedRow = duplicateComponentRow(rowForDuplicate);
                if (duplicatedRow) {
                    setActiveSlot(templateEditorForDuplicate, slotEditorForDuplicate ? (slotEditorForDuplicate.getAttribute('data-slot-key') || '') : '');
                    queueSlotPreview(slotEditorForDuplicate);
                    queueTemplatePreview(templateEditorForDuplicate);
                }
            }
            return;
        }

        var previewSlotButton = event.target.closest('[data-preview-slot-button]');
        if (previewSlotButton) {
            var slotEditorForPreview = previewSlotButton.closest('[data-slot-editor]');
            if (slotEditorForPreview) {
                requestSlotPreview(slotEditorForPreview);
            }
            return;
        }

        var previewTemplateButton = event.target.closest('[data-preview-template-button]');
        if (previewTemplateButton) {
            var templateEditorForPreview = previewTemplateButton.closest('[data-template-editor]');
            if (templateEditorForPreview) {
                requestTemplatePreview(templateEditorForPreview);
            }
            return;
        }

        var previewSlotLink = event.target.closest('[data-preview-slot-link]');
        if (previewSlotLink) {
            event.preventDefault();
            var templateEditorForSlotLink = previewSlotLink.closest('[data-template-editor]');
            var slotKeyFromLink = previewSlotLink.getAttribute('data-slot-key') || '';
            if (templateEditorForSlotLink && slotKeyFromLink) {
                setActiveSlot(templateEditorForSlotLink, slotKeyFromLink);
                var frame = getPreviewSlotFrameByKey(templateEditorForSlotLink, slotKeyFromLink);
                if (frame) {
                    frame.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
            return;
        }

        var previewSlotFrame = event.target.closest('[data-preview-slot-frame]');
        if (previewSlotFrame) {
            var templateEditorForFrame = previewSlotFrame.closest('[data-template-editor]');
            var slotKeyFromFrame = previewSlotFrame.getAttribute('data-slot-key') || '';
            if (templateEditorForFrame && slotKeyFromFrame) {
                setActiveSlot(templateEditorForFrame, slotKeyFromFrame);
            }
        }

        var jumpToSlotEditorButton = event.target.closest('[data-jump-to-slot-editor]');
        if (jumpToSlotEditorButton) {
            var templateEditorForJump = jumpToSlotEditorButton.closest('[data-template-editor]');
            var slotKeyForJump = jumpToSlotEditorButton.getAttribute('data-slot-key') || '';
            if (templateEditorForJump && slotKeyForJump) {
                scrollToSlotEditor(templateEditorForJump, slotKeyForJump, true);
            }
            return;
        }

        var addFromPreviewButton = event.target.closest('[data-add-component-from-preview]');
        if (addFromPreviewButton) {
            var templateEditorForAdd = addFromPreviewButton.closest('[data-template-editor]');
            var slotKeyForAdd = addFromPreviewButton.getAttribute('data-slot-key') || '';
            var slotEditorForAdd = getSlotEditorByKey(templateEditorForAdd, slotKeyForAdd);
            if (templateEditorForAdd && slotEditorForAdd) {
                scrollToSlotEditor(templateEditorForAdd, slotKeyForAdd, false);
                var createdPreviewRow = addComponentToSlotEditor(slotEditorForAdd);
                if (createdPreviewRow) {
                    queueSlotPreview(slotEditorForAdd);
                    queueTemplatePreview(templateEditorForAdd);
                }
            }
            return;
        }

        var moveSlotFromPreviewButton = event.target.closest('[data-move-slot-from-preview]');
        if (moveSlotFromPreviewButton) {
            var templateEditorForPreviewMove = moveSlotFromPreviewButton.closest('[data-template-editor]');
            var slotKeyForPreviewMove = moveSlotFromPreviewButton.getAttribute('data-slot-key') || '';
            var slotEditorForPreviewMove = getSlotEditorByKey(templateEditorForPreviewMove, slotKeyForPreviewMove);
            if (templateEditorForPreviewMove && slotEditorForPreviewMove) {
                var movedFromPreview = moveSlotEditor(templateEditorForPreviewMove, slotEditorForPreviewMove, moveSlotFromPreviewButton.getAttribute('data-direction') || '');
                if (movedFromPreview) {
                    syncAllSlotEditors(templateEditorForPreviewMove);
                    setActiveSlot(templateEditorForPreviewMove, slotKeyForPreviewMove);
                    scrollToSlotEditor(templateEditorForPreviewMove, slotKeyForPreviewMove, false);
                    queueTemplatePreview(templateEditorForPreviewMove);
                }
            }
            return;
        }

        var previewDeviceButton = event.target.closest('[data-preview-device-button]');
        if (previewDeviceButton) {
            var templateEditorForDevice = previewDeviceButton.closest('[data-template-editor]');
            if (templateEditorForDevice) {
                setTemplatePreviewDevice(templateEditorForDevice, previewDeviceButton.getAttribute('data-device') || 'desktop');
            }
            return;
        }

        var removeButton = event.target.closest('[data-remove-component]');
        if (removeButton) {
            var row = removeButton.closest('[data-component-row]');
            if (row) {
                var slotEditorForRemove = row.closest('[data-slot-editor]');
                var templateEditorForRemove = row.closest('[data-template-editor]');
                var previewRow = getPreviewRow(row);
                if (previewRow) {
                    previewRow.parentNode.removeChild(previewRow);
                }
                row.parentNode.removeChild(row);
                syncSlotEditorFieldNames(slotEditorForRemove);
                queueSlotPreview(slotEditorForRemove);
                queueTemplatePreview(templateEditorForRemove);
            }
        }
    });

    document.addEventListener('dragstart', function(event) {
        var dragHandle = event.target.closest('[data-slot-drag-handle]');
        var slotEditor = dragHandle ? dragHandle.closest('[data-slot-editor]') : null;
        if (!slotEditor) { return; }
        draggedSlotEditor = slotEditor;
        dragTouchedTemplateEditor = slotEditor.closest('[data-template-editor]');
        slotEditor.classList.add('is-dragging');
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', slotEditor.getAttribute('data-slot-key') || 'slot');
        }
    });

    document.addEventListener('dragover', function(event) {
        if (!draggedSlotEditor) { return; }
        var targetSlot = event.target.closest('[data-slot-editor]');
        if (!targetSlot || targetSlot === draggedSlotEditor || targetSlot.closest('[data-template-editor]') !== dragTouchedTemplateEditor) { return; }
        event.preventDefault();
        getSlotEditors(dragTouchedTemplateEditor).forEach(function(slotEditor) {
            slotEditor.classList.toggle('is-drop-target', slotEditor === targetSlot);
        });
        var rect = targetSlot.getBoundingClientRect();
        var insertBefore = event.clientY < (rect.top + rect.height / 2);
        if (insertBefore) {
            targetSlot.parentNode.insertBefore(draggedSlotEditor, targetSlot);
        } else {
            targetSlot.parentNode.insertBefore(draggedSlotEditor, targetSlot.nextSibling);
        }
    });

    document.addEventListener('drop', function(event) {
        if (!draggedSlotEditor) { return; }
        var targetSlot = event.target.closest('[data-slot-editor]');
        if (targetSlot) {
            event.preventDefault();
        }
    });

    document.addEventListener('dragend', function() {
        if (!draggedSlotEditor) { return; }
        var templateEditor = dragTouchedTemplateEditor;
        if (templateEditor) {
            getSlotEditors(templateEditor).forEach(function(slotEditor) {
                slotEditor.classList.remove('is-drop-target', 'is-dragging');
            });
            syncAllSlotEditors(templateEditor);
            setActiveSlot(templateEditor, draggedSlotEditor.getAttribute('data-slot-key') || '');
            queueTemplatePreview(templateEditor);
        }
        draggedSlotEditor = null;
        dragTouchedTemplateEditor = null;
    });

    document.addEventListener('focusin', function(event) {
        var row = event.target.closest('[data-component-row]');
        if (row) {
            var templateEditor = row.closest('[data-template-editor]');
            var slotEditor = row.closest('[data-slot-editor]');
            if (templateEditor && slotEditor) {
                setActiveSlot(templateEditor, slotEditor.getAttribute('data-slot-key') || '');
            }
            return;
        }
        var slotEditorOnly = event.target.closest('[data-slot-editor]');
        if (slotEditorOnly) {
            var templateEditorOnly = slotEditorOnly.closest('[data-template-editor]');
            if (templateEditorOnly) {
                setActiveSlot(templateEditorOnly, slotEditorOnly.getAttribute('data-slot-key') || '');
            }
        }
    });

    document.addEventListener('input', function(event) {
        var sectionField = event.target.closest('[data-section-field]');
        if (sectionField) {
            var rowForSectionField = sectionField.closest('[data-component-row]');
            var sectionIndexForField = parseInt(sectionField.getAttribute('data-section-index') || '-1', 10);
            if (rowForSectionField && sectionIndexForField >= 0) {
                var sectionsForField = getSectionsState(rowForSectionField);
                if (sectionsForField[sectionIndexForField]) {
                    var sectionFieldName = sectionField.getAttribute('data-section-field');
                    sectionsForField[sectionIndexForField][sectionFieldName] = sectionFieldName === 'columns' ? Math.max(1, parseInt(sectionField.value || '1', 10) || 1) : sectionField.value;
                    syncSectionsState(rowForSectionField, sectionsForField, { render: false });
                }
            }
            return;
        }

        var blockField = event.target.closest('[data-block-field]');
        if (blockField) {
            var rowForBlockField = blockField.closest('[data-component-row]');
            var sectionIndexForBlockField = parseInt(blockField.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForField = parseInt(blockField.getAttribute('data-block-index') || '-1', 10);
            if (rowForBlockField && sectionIndexForBlockField >= 0 && blockIndexForField >= 0) {
                var sectionsForBlockField = getSectionsState(rowForBlockField);
                var targetBlock = sectionsForBlockField[sectionIndexForBlockField] && sectionsForBlockField[sectionIndexForBlockField].blocks[blockIndexForField];
                if (targetBlock) {
                    var blockFieldName = blockField.getAttribute('data-block-field');
                    targetBlock[blockFieldName] = blockField.type === 'checkbox' ? blockField.checked : blockField.value;
                    syncSectionsState(rowForBlockField, sectionsForBlockField, { render: false });
                }
            }
            return;
        }

        var childField = event.target.closest('[data-child-field]');
        if (childField) {
            var rowForChildField = childField.closest('[data-component-row]');
            var sectionIndexForChildField = parseInt(childField.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForChildField = parseInt(childField.getAttribute('data-block-index') || '-1', 10);
            var childIndexForField = parseInt(childField.getAttribute('data-child-index') || '-1', 10);
            if (rowForChildField && sectionIndexForChildField >= 0 && blockIndexForChildField >= 0 && childIndexForField >= 0) {
                var sectionsForChildField = getSectionsState(rowForChildField);
                var targetParentBlock = sectionsForChildField[sectionIndexForChildField] && sectionsForChildField[sectionIndexForChildField].blocks[blockIndexForChildField];
                var targetChild = targetParentBlock && Array.isArray(targetParentBlock.children) ? targetParentBlock.children[childIndexForField] : null;
                if (targetChild) {
                    var childFieldName = childField.getAttribute('data-child-field');
                    targetChild[childFieldName] = childField.type === 'checkbox' ? childField.checked : childField.value;
                    syncSectionsState(rowForChildField, sectionsForChildField, { render: false });
                }
            }
            return;
        }

        var slotMetaInput = event.target.closest('[data-slot-meta-input]');
        if (slotMetaInput) {
            var slotEditorForMetaInput = slotMetaInput.closest('[data-slot-editor]');
            var templateEditorForMetaInput = slotMetaInput.closest('[data-template-editor]');
            if (slotEditorForMetaInput && templateEditorForMetaInput) {
                updateSlotMetaFromInputs(slotEditorForMetaInput);
                setActiveSlot(templateEditorForMetaInput, slotEditorForMetaInput.getAttribute('data-slot-key') || '');
                queueSlotPreview(slotEditorForMetaInput);
                queueTemplatePreview(templateEditorForMetaInput);
            }
            return;
        }
        var row = event.target.closest('[data-component-row]');
        if (row && event.target.hasAttribute('data-preview-field')) {
            queuePreview(row);
            queueSlotPreview(row.closest('[data-slot-editor]'));
            queueTemplatePreview(row.closest('[data-template-editor]'));
        }
    });

    document.addEventListener('change', function(event) {
        var sectionField = event.target.closest('[data-section-field]');
        if (sectionField) {
            var rowForSectionFieldChange = sectionField.closest('[data-component-row]');
            var sectionIndexForFieldChange = parseInt(sectionField.getAttribute('data-section-index') || '-1', 10);
            if (rowForSectionFieldChange && sectionIndexForFieldChange >= 0) {
                var sectionsForFieldChange = getSectionsState(rowForSectionFieldChange);
                if (sectionsForFieldChange[sectionIndexForFieldChange]) {
                    var sectionFieldNameChange = sectionField.getAttribute('data-section-field');
                    sectionsForFieldChange[sectionIndexForFieldChange][sectionFieldNameChange] = sectionFieldNameChange === 'columns' ? Math.max(1, parseInt(sectionField.value || '1', 10) || 1) : sectionField.value;
                    syncSectionsState(rowForSectionFieldChange, sectionsForFieldChange);
                }
            }
            return;
        }

        var blockField = event.target.closest('[data-block-field]');
        if (blockField) {
            var rowForBlockFieldChange = blockField.closest('[data-component-row]');
            var sectionIndexForBlockFieldChange = parseInt(blockField.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForFieldChange = parseInt(blockField.getAttribute('data-block-index') || '-1', 10);
            if (rowForBlockFieldChange && sectionIndexForBlockFieldChange >= 0 && blockIndexForFieldChange >= 0) {
                var sectionsForBlockFieldChange = getSectionsState(rowForBlockFieldChange);
                var targetBlockChange = sectionsForBlockFieldChange[sectionIndexForBlockFieldChange] && sectionsForBlockFieldChange[sectionIndexForBlockFieldChange].blocks[blockIndexForFieldChange];
                if (targetBlockChange) {
                    var blockFieldNameChange = blockField.getAttribute('data-block-field');
                    targetBlockChange[blockFieldNameChange] = blockField.type === 'checkbox' ? blockField.checked : blockField.value;
                    syncSectionsState(rowForBlockFieldChange, sectionsForBlockFieldChange);
                }
            }
            return;
        }

        var childField = event.target.closest('[data-child-field]');
        if (childField) {
            var rowForChildFieldChange = childField.closest('[data-component-row]');
            var sectionIndexForChildFieldChange = parseInt(childField.getAttribute('data-section-index') || '-1', 10);
            var blockIndexForChildFieldChange = parseInt(childField.getAttribute('data-block-index') || '-1', 10);
            var childIndexForFieldChange = parseInt(childField.getAttribute('data-child-index') || '-1', 10);
            if (rowForChildFieldChange && sectionIndexForChildFieldChange >= 0 && blockIndexForChildFieldChange >= 0 && childIndexForFieldChange >= 0) {
                var sectionsForChildFieldChange = getSectionsState(rowForChildFieldChange);
                var targetParentBlockChange = sectionsForChildFieldChange[sectionIndexForChildFieldChange] && sectionsForChildFieldChange[sectionIndexForChildFieldChange].blocks[blockIndexForChildFieldChange];
                var targetChildChange = targetParentBlockChange && Array.isArray(targetParentBlockChange.children) ? targetParentBlockChange.children[childIndexForFieldChange] : null;
                if (targetChildChange) {
                    var childFieldNameChange = childField.getAttribute('data-child-field');
                    targetChildChange[childFieldNameChange] = childField.type === 'checkbox' ? childField.checked : childField.value;
                    syncSectionsState(rowForChildFieldChange, sectionsForChildFieldChange);
                }
            }
            return;
        }

        var slotMetaInput = event.target.closest('[data-slot-meta-input]');
        if (slotMetaInput) {
            var slotEditorForMetaChange = slotMetaInput.closest('[data-slot-editor]');
            var templateEditorForMetaChange = slotMetaInput.closest('[data-template-editor]');
            if (slotEditorForMetaChange && templateEditorForMetaChange) {
                updateSlotMetaFromInputs(slotEditorForMetaChange);
                setActiveSlot(templateEditorForMetaChange, slotEditorForMetaChange.getAttribute('data-slot-key') || '');
                queueSlotPreview(slotEditorForMetaChange);
                queueTemplatePreview(templateEditorForMetaChange);
            }
            return;
        }
        var row = event.target.closest('[data-component-row]');
        if (row && event.target.hasAttribute('data-preview-field')) {
            renderSectionComposer(row);
            queuePreview(row);
            queueSlotPreview(row.closest('[data-slot-editor]'));
            queueTemplatePreview(row.closest('[data-template-editor]'));
        }
    });

    document.querySelectorAll('[data-component-row]').forEach(function(row) {
        renderSectionComposer(row);
        queuePreview(row);
    });
    document.querySelectorAll('[data-slot-editor]').forEach(function(slotEditor) {
        queueSlotPreview(slotEditor);
    });
    document.querySelectorAll('[data-template-editor]').forEach(function(templateEditor) {
        syncAllSlotEditors(templateEditor);
        setTemplatePreviewDevice(templateEditor, 'desktop');
        restoreActiveSlot(templateEditor);
        queueTemplatePreview(templateEditor);
    });
})();
</script>
