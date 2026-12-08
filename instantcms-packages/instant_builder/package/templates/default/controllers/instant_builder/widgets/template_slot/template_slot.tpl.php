<?php if (!empty($title)) { ?>
    <h3><?php echo html($title); ?></h3>
<?php } ?>

<div class="panel panel-default">
    <div class="panel-body">
        <div><strong>Template:</strong> <?php echo html($template_key); ?></div>
        <div><strong>Slot:</strong> <?php echo html($slot_key); ?></div>
        <?php if (!empty($slot) && !empty($slot['label'])) { ?>
            <div><strong>Label:</strong> <?php echo html($slot['label']); ?></div>
        <?php } ?>
        <?php if (!empty($slot) && !empty($slot['allowedWidgets'])) { ?>
            <div><strong>Allowed widgets:</strong> <?php echo html(implode(', ', $slot['allowedWidgets'])); ?></div>
        <?php } ?>
        <?php if (!empty($slot) && !empty($slot['layout'])) { ?>
            <div><strong>Layout semantics:</strong> <?php echo html($slot['layout']); ?></div>
        <?php } ?>
        <?php if (!empty($slot) && (!empty($slot['container']) || !empty($slot['emphasis']))) { ?>
            <div><strong>Container / emphasis:</strong> <?php echo html(trim((isset($slot['container']) ? $slot['container'] : '') . ' ' . (isset($slot['emphasis']) ? $slot['emphasis'] : ''))); ?></div>
        <?php } ?>
        <?php if (!empty($error)) { ?>
            <div class="alert alert-danger" style="margin-top: 12px;"><?php echo html($error); ?></div>
        <?php } ?>
    </div>
</div>

<?php if (!empty($components)) { ?>
    <?php foreach ($components as $component) { ?>
        <?php
            $type = isset($component['type']) ? strval($component['type']) : 'unknown';
            $settings = isset($component['settings']) && is_array($component['settings']) ? $component['settings'] : [];
            $items = isset($component['items']) && is_array($component['items']) ? $component['items'] : [];
            $preset = isset($component['preset']) ? strval($component['preset']) : '';
            $contentModel = isset($component['content_model']) ? strval($component['content_model']) : '';
            $schemaContract = isset($component['schema_contract']) ? strval($component['schema_contract']) : '';
            $dsl = isset($component['dsl']) && is_array($component['dsl']) ? $component['dsl'] : [];
            $dslLayout = isset($dsl['layout']) ? strval($dsl['layout']) : '';
            $schemaSections = isset($component['schema_sections']) && is_array($component['schema_sections']) ? $component['schema_sections'] : [];
        ?>
        <div class="panel panel-default">
            <div class="panel-heading">
                <strong><?php echo html(isset($component['title']) ? $component['title'] : 'Slot component'); ?></strong>
            </div>
            <div class="panel-body">
                <div><strong>Type:</strong> <?php echo html($type); ?></div>
                <?php if ($preset) { ?>
                    <div><strong>Preset:</strong> <?php echo html($preset); ?></div>
                <?php } ?>
                <?php if ($contentModel) { ?>
                    <div><strong>Content model:</strong> <?php echo html($contentModel); ?></div>
                <?php } ?>
                <?php if (!empty($schemaSections)) { ?>
                    <div><strong>Schema sections:</strong> <?php echo count($schemaSections); ?></div>
                <?php } ?>

                <?php if ($type === 'builder_block') { ?>
                    <?php
                    $blockHtml = isset($settings['html']) ? trim(strval($settings['html'])) : '';
                    $blockContent = isset($settings['content']) ? trim(strval($settings['content'])) : $blockHtml;
                    ?>
                    <?php if ($blockContent !== '') { ?>
                        <div class="ib-builder-block-content" style="margin-top: 10px;">
                            <?php echo $blockContent; ?>
                        </div>
                    <?php } else if (!empty($component['title'])) { ?>
                        <div class="ib-builder-block-placeholder" style="margin-top: 10px; padding: 12px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; color: #64748b;">
                            <strong><?php echo html($component['title']); ?></strong>
                            <?php if (!empty($component['block_type'])) { ?>
                                <span style="font-size: 12px;">(<?php echo html($component['block_type']); ?>)</span>
                            <?php } ?>
                        </div>
                    <?php } else { ?>
                        <div class="ib-builder-block-empty" style="margin-top: 10px; font-size: 12px; color: #94a3b8;">Builder block (no content)</div>
                    <?php } ?>
                <?php } else if ($type === 'schema_block') { ?>
                    <div style="margin-top: 10px;">
                        <?php if (!empty($schemaSections)) { ?>
                            <div class="panel panel-default" style="margin-bottom: 12px;">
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
                        <?php if (!empty($component['subtitle'])) { ?>
                            <div style="margin-bottom: 12px; color: #6b7280;"><?php echo html($component['subtitle']); ?></div>
                        <?php } ?>

                        <?php if (($preset === '' || $schemaContract === 'dsl_block') && $schemaContract !== '' && $dslLayout !== '') { ?>
                            <?php if ($dslLayout === 'hero_list') { ?>
                                <?php $featured = isset($items[0]) ? $items[0] : null; ?>
                                <?php $rest = count($items) > 1 ? array_slice($items, 1) : []; ?>
                                <div class="row">
                                    <div class="col-md-7" style="margin-bottom: 16px;">
                                        <?php if ($featured) { ?>
                                            <div class="panel panel-default">
                                                <div class="panel-body">
                                                    <?php if (!empty($dsl['showImage']) && !empty($featured['image'])) { ?>
                                                        <div style="margin-bottom: 12px;"><img src="<?php echo html($featured['image']); ?>" alt="<?php echo html($featured['title']); ?>" style="max-width: 100%; height: auto;"></div>
                                                    <?php } ?>
                                                    <div style="font-size: 12px; color: #6b7280; margin-bottom: 8px;">
                                                        <?php echo html(trim((!empty($dsl['showCategory']) ? ($featured['category'] ?? '') : '') . ' ' . (!empty($dsl['showDate']) ? ($featured['publishedAt'] ?? '') : ''))); ?>
                                                    </div>
                                                    <a href="<?php echo html($featured['url']); ?>"><strong style="font-size: 22px;"><?php echo html($featured['title']); ?></strong></a>
                                                    <?php if (!empty($dsl['showExcerpt']) && !empty($featured['excerpt'])) { ?>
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
                                                    <?php echo html(trim((!empty($dsl['showCategory']) ? ($item['category'] ?? '') : '') . ' ' . (!empty($dsl['showDate']) ? ($item['publishedAt'] ?? '') : ''))); ?>
                                                </div>
                                                <a href="<?php echo html($item['url']); ?>"><strong><?php echo html($item['title']); ?></strong></a>
                                                <?php if (!empty($dsl['showExcerpt']) && !empty($item['excerpt'])) { ?>
                                                    <div style="margin-top: 6px;"><?php echo html($item['excerpt']); ?></div>
                                                <?php } ?>
                                            </div>
                                        <?php } ?>
                                    </div>
                                </div>
                            <?php } else if ($dslLayout === 'timeline') { ?>
                                <?php foreach ($items as $item) { ?>
                                    <div class="row" style="margin-bottom: 18px;">
                                        <div class="col-md-3" style="color: #6b7280; font-size: 12px;">
                                            <?php if (!empty($dsl['showDate']) && !empty($item['publishedAt'])) { ?><div><?php echo html($item['publishedAt']); ?></div><?php } ?>
                                            <?php if (!empty($dsl['showCategory']) && !empty($item['category'])) { ?><div style="margin-top: 4px;"><?php echo html($item['category']); ?></div><?php } ?>
                                        </div>
                                        <div class="col-md-9" style="padding-bottom: 18px; border-bottom: 1px solid #e5e7eb;">
                                            <a href="<?php echo html($item['url']); ?>"><strong><?php echo html($item['title']); ?></strong></a>
                                            <?php if (!empty($dsl['showExcerpt']) && !empty($item['excerpt'])) { ?><div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div><?php } ?>
                                        </div>
                                    </div>
                                <?php } ?>
                            <?php } else if ($dslLayout === 'list') { ?>
                                <ul class="list-unstyled" style="margin-top: 12px;">
                                    <?php foreach ($items as $item) { ?>
                                        <li style="margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #e5e7eb;">
                                            <a href="<?php echo html($item['url']); ?>"><strong><?php echo html($item['title']); ?></strong></a>
                                            <?php if (!empty($dsl['showExcerpt']) && !empty($item['excerpt'])) { ?><div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div><?php } ?>
                                            <div style="margin-top: 8px; font-size: 12px; color: #6b7280;">
                                                <?php echo html(trim((!empty($dsl['showCategory']) ? ($item['category'] ?? '') : '') . ' ' . (!empty($dsl['showDate']) ? ($item['publishedAt'] ?? '') : ''))); ?>
                                            </div>
                                        </li>
                                    <?php } ?>
                                </ul>
                            <?php } else { ?>
                                <?php $columns = !empty($dsl['columns']) ? max(1, intval($dsl['columns'])) : 3; ?>
                                <?php $colWidth = max(3, min(12, intval(floor(12 / $columns)))); ?>
                                <div class="row" style="margin-top: 12px;">
                                    <?php foreach ($items as $item) { ?>
                                        <div class="col-md-<?php echo html(strval($colWidth)); ?>" style="margin-bottom: 16px;">
                                            <div class="panel panel-default">
                                                <div class="panel-body">
                                                    <?php if (!empty($dsl['showImage']) && !empty($item['image'])) { ?>
                                                        <div style="margin-bottom: 10px;"><img src="<?php echo html($item['image']); ?>" alt="<?php echo html(!empty($item['name']) ? $item['name'] : $item['title']); ?>" style="max-width: 100%; height: auto;"></div>
                                                    <?php } ?>
                                                    <?php if (!empty($dsl['showCategory']) && !empty($item['category'])) { ?><div style="font-size: 12px; color: #6b7280; margin-bottom: 6px;"><?php echo html($item['category']); ?></div><?php } ?>
                                                    <a href="<?php echo html($item['url']); ?>"><strong><?php echo html(!empty($item['name']) ? $item['name'] : $item['title']); ?></strong></a>
                                                    <?php if (!empty($dsl['showPrice']) && !empty($item['price'])) { ?><div style="margin-top: 8px; font-weight: bold;"><?php echo html($item['price']); ?></div><?php } ?>
                                                    <?php if (!empty($dsl['showRole']) && !empty($item['role'])) { ?><div style="margin-top: 6px; color: #6b7280;"><?php echo html($item['role']); ?></div><?php } ?>
                                                    <?php if (!empty($dsl['showBio']) && !empty($item['bio'])) { ?>
                                                        <div style="margin-top: 8px;"><?php echo html($item['bio']); ?></div>
                                                    <?php } else if (!empty($dsl['showExcerpt']) && !empty($item['excerpt'])) { ?>
                                                        <div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div>
                                                    <?php } ?>
                                                    <?php if (!empty($dsl['showDate']) && !empty($item['publishedAt'])) { ?><div style="margin-top: 8px; font-size: 12px; color: #6b7280;"><?php echo html($item['publishedAt']); ?></div><?php } ?>
                                                </div>
                                            </div>
                                        </div>
                                    <?php } ?>
                                </div>
                            <?php } ?>
                        <?php } else if ($preset === 'news_featured') { ?>
                            <?php $featured = isset($items[0]) ? $items[0] : null; ?>
                            <?php $rest = count($items) > 1 ? array_slice($items, 1) : []; ?>
                            <div class="row">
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
                                                <a href="<?php echo html($featured['url']); ?>"><strong style="font-size: 22px;"><?php echo html($featured['title']); ?></strong></a>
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
                                            <a href="<?php echo html($item['url']); ?>"><strong><?php echo html($item['title']); ?></strong></a>
                                            <?php if (!empty($settings['showExcerpt']) && !empty($item['excerpt'])) { ?>
                                                <div style="margin-top: 6px;"><?php echo html($item['excerpt']); ?></div>
                                            <?php } ?>
                                        </div>
                                    <?php } ?>
                                </div>
                            </div>
                        <?php } else if ($preset === 'news_timeline') { ?>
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
                                        <a href="<?php echo html($item['url']); ?>"><strong><?php echo html($item['title']); ?></strong></a>
                                        <?php if (!empty($settings['showExcerpt']) && !empty($item['excerpt'])) { ?>
                                            <div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div>
                                        <?php } ?>
                                    </div>
                                </div>
                            <?php } ?>
                        <?php } else if ($preset === 'news_compact' || $preset === 'articles_list') { ?>
                            <ul class="list-unstyled" style="margin-top: 12px;">
                                <?php foreach ($items as $item) { ?>
                                    <li style="margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #e5e7eb;">
                                        <a href="<?php echo html($item['url']); ?>"><strong><?php echo html($item['title']); ?></strong></a>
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
                                                <a href="<?php echo html($item['url']); ?>">
                                                    <strong><?php echo html(!empty($item['name']) ? $item['name'] : $item['title']); ?></strong>
                                                </a>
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
                <?php } else if (!empty($items)) { ?>
                    <?php if (isset($component['view']) && $component['view'] === 'compact') { ?>
                        <ul class="list-unstyled" style="margin-top: 12px;">
                            <?php foreach ($items as $item) { ?>
                                <li style="margin-bottom: 10px;">
                                    <a href="<?php echo html($item['url']); ?>"><?php echo html($item['title']); ?></a>
                                </li>
                            <?php } ?>
                        </ul>
                    <?php } else { ?>
                        <div class="row" style="margin-top: 12px;">
                            <?php foreach ($items as $item) { ?>
                                <div class="col-md-4" style="margin-bottom: 16px;">
                                    <div class="panel panel-default">
                                        <div class="panel-body">
                                            <strong><?php echo html($item['title']); ?></strong>
                                            <?php if (!empty($item['excerpt'])) { ?>
                                                <div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div>
                                            <?php } ?>
                                        </div>
                                    </div>
                                </div>
                            <?php } ?>
                        </div>
                    <?php } ?>
                <?php } else { ?>
                    <div class="alert alert-info" style="margin-top: 12px;">No items configured for this slot component.</div>
                <?php } ?>
            </div>
        </div>
    <?php } ?>
<?php } ?>
