<?php
$eventsByDate = isset($events_by_date) ? $events_by_date : [];
$todayEvents = isset($today_events) ? $today_events : [];
$currentDate = isset($current_date) ? $current_date : date('Y-m-d');
$styles = isset($styles) ? $styles : [];
$s = function ($key, $def = '') use ($styles) {
    return isset($styles[$key]) ? $styles[$key] : $def;
};
$year = (int) date('Y', strtotime($currentDate));
$month = (int) date('m', strtotime($currentDate));
$firstDay = mktime(0, 0, 0, $month, 1, $year);
$daysInMonth = date('t', $firstDay);
$startWeekday = date('w', $firstDay);
$startWeekday = $startWeekday == 0 ? 7 : $startWeekday;
$today = date('Y-m-d');
$monthNames = ['', 'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
$prevUrl = isset($prev_url) ? $prev_url : '#';
$nextUrl = isset($next_url) ? $next_url : '#';
$yearPrevUrl = isset($year_prev_url) ? $year_prev_url : '#';
$yearNextUrl = isset($year_next_url) ? $year_next_url : '#';
$baseUrl = isset($base_url) ? $base_url : '';
$urlSep = isset($url_sep) ? $url_sep : '?';
$currentRange = isset($range) ? $range : 'all';
?>
<div class="ec-widget" id="ec-<?php echo uniqid(); ?>" data-ec-current="<?php echo html($currentDate); ?>"
     style="background:<?php echo html($s('calendar_bg')); ?>; border:1px solid <?php echo html($s('calendar_border')); ?>; border-radius:8px; overflow:hidden;">
    <div class="ec-header" style="background:<?php echo html($s('header_bg')); ?>; color:<?php echo html($s('header_color')); ?>; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div class="ec-nav">
            <?php if (!empty($show_month_nav)) { ?>
                <a href="<?php echo html($prevUrl); ?>" class="ec-btn ec-prev" style="background:<?php echo html($s('btn_bg')); ?>; color:<?php echo html($s('btn_color')); ?>; padding:6px 12px; border-radius:6px; text-decoration:none; margin-right:6px;">&larr;</a>
                <a href="<?php echo html($nextUrl); ?>" class="ec-btn ec-next" style="background:<?php echo html($s('btn_bg')); ?>; color:<?php echo html($s('btn_color')); ?>; padding:6px 12px; border-radius:6px; text-decoration:none;">&rarr;</a>
            <?php } ?>
        </div>
        <strong class="ec-title"><?php echo html($monthNames[$month] . ' ' . $year); ?></strong>
        <?php if (!empty($show_year_nav)) { ?>
            <div>
                <a href="<?php echo html($yearPrevUrl); ?>" class="ec-btn ec-year-prev" style="background:<?php echo html($s('btn_bg')); ?>; color:<?php echo html($s('btn_color')); ?>; padding:4px 8px; border-radius:4px; text-decoration:none; font-size:12px;">&larr; год</a>
                <a href="<?php echo html($yearNextUrl); ?>" class="ec-btn ec-year-next" style="background:<?php echo html($s('btn_bg')); ?>; color:<?php echo html($s('btn_color')); ?>; padding:4px 8px; border-radius:4px; text-decoration:none; font-size:12px;">год &rarr;</a>
            </div>
        <?php } ?>
    </div>
    <?php if (!empty($show_past_upcoming_btns) && $baseUrl) { ?>
        <div class="ec-range-btns" style="padding:8px 16px; background:#f9fafb; border-bottom:1px solid <?php echo html($s('calendar_border')); ?>;">
            <small style="color:#6b7280;">Фильтр: </small>
            <a href="<?php echo html($baseUrl . $urlSep . 'ec_range=past_week'); ?>" class="ec-range-btn"<?php if ($currentRange === 'past_week') echo ' style="font-weight:bold;"'; ?>>Неделя назад</a> |
            <a href="<?php echo html($baseUrl . $urlSep . 'ec_range=upcoming_week'); ?>" class="ec-range-btn"<?php if ($currentRange === 'upcoming_week') echo ' style="font-weight:bold;"'; ?>>Ближайшая</a> |
            <a href="<?php echo html($baseUrl . $urlSep . 'ec_range=all'); ?>" class="ec-range-btn"<?php if ($currentRange === 'all') echo ' style="font-weight:bold;"'; ?>>Все</a>
        </div>
    <?php } ?>
    <table class="ec-table" style="width:100%; border-collapse:collapse;">
        <thead>
            <tr style="background:#f3f4f6;">
                <th style="padding:8px; text-align:center; font-size:12px;">Пн</th>
                <th style="padding:8px; text-align:center; font-size:12px;">Вт</th>
                <th style="padding:8px; text-align:center; font-size:12px;">Ср</th>
                <th style="padding:8px; text-align:center; font-size:12px;">Чт</th>
                <th style="padding:8px; text-align:center; font-size:12px;">Пт</th>
                <th style="padding:8px; text-align:center; font-size:12px;">Сб</th>
                <th style="padding:8px; text-align:center; font-size:12px;">Вс</th>
            </tr>
        </thead>
        <tbody>
            <?php
            $day = 1;
            $emptyCells = $startWeekday - 1;
            $rows = ceil(($emptyCells + $daysInMonth) / 7);
            for ($r = 0; $r < $rows; $r++) {
                echo '<tr>';
                for ($c = 1; $c <= 7; $c++) {
                    $cellNum = $r * 7 + $c;
                    if ($cellNum <= $emptyCells || $day > $daysInMonth) {
                        echo '<td style="padding:6px; min-height:36px;"></td>';
                    } else {
                        $d = sprintf('%04d-%02d-%02d', $year, $month, $day);
                        $isToday = ($d === $today && !empty($highlight_today));
                        $hasEvents = isset($eventsByDate[$d]);
                        $cellStyle = 'padding:6px; text-align:center; min-width:36px;';
                        if ($isToday) {
                            $cellStyle .= ' background:' . $s('today_bg') . '; color:' . $s('today_color') . '; border-radius:6px; font-weight:bold;';
                        } elseif ($hasEvents) {
                            $cellStyle .= ' background:' . $s('event_bg') . '; color:' . $s('event_color') . '; border-radius:6px;';
                        }
                        $titleAttr = '';
                        if ($hasEvents && !empty($show_tooltips)) {
                            $titles = array_map(function ($e) {
                                return html($e['event_title']);
                            }, $eventsByDate[$d]);
                            $titleAttr = ' title="' . implode("\n", $titles) . '"';
                        }
                        echo '<td style="' . $cellStyle . '"' . $titleAttr . ' data-date="' . html($d) . '">' . $day . '</td>';
                        $day++;
                    }
                }
                echo '</tr>';
            }
            ?>
        </tbody>
    </table>
    <?php if (!empty($today_events)) { ?>
        <div class="ec-today-events" style="padding:12px 16px; border-top:1px solid <?php echo html($s('calendar_border')); ?>; background:#fafafa;">
            <strong style="font-size:14px;">События на <?php echo date('d.m.Y', strtotime($currentDate)); ?>:</strong>
            <ul style="margin:8px 0 0 0; padding-left:20px;">
                <?php foreach ($todayEvents as $ev) { ?>
                    <li style="margin-bottom:6px;">
                        <a href="<?php echo html($ev['event_url']); ?>" style="color:#2563eb;"><?php echo html($ev['event_title']); ?></a>
                        <span style="color:#6b7280; font-size:12px;"> — <?php echo date('H:i', strtotime($ev['event_date'])); ?></span>
                    </li>
                <?php } ?>
            </ul>
        </div>
    <?php } ?>
</div>
<p style="margin-top:8px; font-size:11px; color:#9ca3af;">После смены стилей: Ctrl+F5 для обновления кэша.</p>
