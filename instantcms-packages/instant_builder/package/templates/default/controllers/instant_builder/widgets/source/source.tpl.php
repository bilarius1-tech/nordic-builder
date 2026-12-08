<?php if (!empty($title)) { ?>
    <h3><?php echo html($title); ?></h3>
<?php } ?>

<?php if (empty($items)) { ?>
    <div class="alert alert-info">No items returned for entity type "<?php echo html($entity_type); ?>".</div>
<?php return; } ?>

<?php if ($view === 'compact') { ?>
    <ul class="list-unstyled">
        <?php foreach ($items as $item) { ?>
            <li style="margin-bottom: 12px;">
                <a href="<?php echo html($item['url']); ?>"><?php echo html($item['title']); ?></a>
            </li>
        <?php } ?>
    </ul>
<?php } else { ?>
    <div class="row">
        <?php foreach ($items as $item) { ?>
            <div class="col-md-4" style="margin-bottom: 20px;">
                <div class="panel panel-default">
                    <div class="panel-body">
                        <?php if (!empty($item['image'])) { ?>
                            <div style="margin-bottom: 12px;">
                                <img src="<?php echo html($item['image']); ?>" alt="<?php echo html($item['title']); ?>" style="max-width: 100%; height: auto;">
                            </div>
                        <?php } ?>
                        <strong><?php echo html($item['title']); ?></strong>
                        <?php if (!empty($item['excerpt'])) { ?>
                            <div style="margin-top: 8px;"><?php echo html($item['excerpt']); ?></div>
                        <?php } ?>
                        <?php if (!empty($item['url'])) { ?>
                            <div style="margin-top: 10px;">
                                <a href="<?php echo html($item['url']); ?>">Open</a>
                            </div>
                        <?php } ?>
                    </div>
                </div>
            </div>
        <?php } ?>
    </div>
<?php } ?>
