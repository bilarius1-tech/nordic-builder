<?php

class widgetEvents_calendarCalendar extends cmsWidget {

    public function run() {
        $model = cmsCore::getModel('events_calendar');
        $ctype = $this->getOption('ctype', 'news');
        $dateField = $this->getOption('date_field', 'date_pub');
        $titleField = $this->getOption('title_field', 'title');
        $range = $this->getOption('range', 'all');
        $categoryId = (int) $this->getOption('category_id', 0);
        $limit = (int) $this->getOption('limit', 50);
        $showMonthNav = $this->getOption('show_month_nav', true);
        $showYearNav = $this->getOption('show_year_nav', true);
        $highlightToday = $this->getOption('highlight_today', true);
        $showPastUpcomingBtns = $this->getOption('show_past_upcoming_btns', true);
        $showTooltips = $this->getOption('show_tooltips', true);
        $todaySort = $this->getOption('today_sort', 'time_asc');
        $todayHideFinished = $this->getOption('today_hide_finished', false);

        $request = cmsCore::getInstance()->request;
        $reqMonth = (int) $request->get('ec_month', 0);
        $reqYear = (int) $request->get('ec_year', 0);
        $reqRange = $request->get('ec_range', '');
        if (in_array($reqRange, ['past_week', 'past_month', 'past_year', 'upcoming_week', 'upcoming_month', 'upcoming_year', 'all'])) {
            $range = $reqRange;
        }
        $currentDate = $this->getOption('initial_date', date('Y-m-d'));
        if ($reqMonth >= 1 && $reqMonth <= 12 && $reqYear >= 1970 && $reqYear <= 2100) {
            $currentDate = sprintf('%04d-%02d-01', $reqYear, $reqMonth);
        }

        $events = $model->getEvents($ctype, $dateField, $titleField, $range, $categoryId, $limit);

        $eventsByDate = [];
        foreach ($events as $event) {
            $d = date('Y-m-d', strtotime($event['event_date']));
            if (!isset($eventsByDate[$d])) {
                $eventsByDate[$d] = [];
            }
            $eventsByDate[$d][] = $event;
        }
        $todayEvents = $model->getEventsByDate(
            $ctype, $dateField, $titleField, $currentDate, $categoryId,
            $todaySort === 'time_asc'
        );

        if ($todayHideFinished) {
            $now = time();
            $todayEvents = array_filter($todayEvents, function ($e) use ($now) {
                return strtotime($e['event_date']) >= $now;
            });
        }

        $year = (int) date('Y', strtotime($currentDate));
        $month = (int) date('m', strtotime($currentDate));
        $prevMonth = $month <= 1 ? 12 : $month - 1;
        $prevYear = $month <= 1 ? $year - 1 : $year;
        $nextMonth = $month >= 12 ? 1 : $month + 1;
        $nextYear = $month >= 12 ? $year + 1 : $year;
        $baseUrl = $request->getRequestUri();
        $baseUrl = preg_replace('/[?&]ec_(month|year|range)=[^&]*/', '', $baseUrl);
        $baseUrl = preg_replace('/&+/', '&', $baseUrl);
        $baseUrl = rtrim($baseUrl, '?&');
        $sep = strpos($baseUrl, '?') !== false ? '&' : '?';

        return [
            'events' => $events,
            'events_by_date' => $eventsByDate,
            'today_events' => $todayEvents,
            'ctype' => $ctype,
            'range' => $range,
            'base_url' => $baseUrl,
            'url_sep' => $sep,
            'prev_url' => $baseUrl . $sep . 'ec_month=' . $prevMonth . '&ec_year=' . $prevYear . ($range !== 'all' ? '&ec_range=' . $range : ''),
            'next_url' => $baseUrl . $sep . 'ec_month=' . $nextMonth . '&ec_year=' . $nextYear . ($range !== 'all' ? '&ec_range=' . $range : ''),
            'year_prev_url' => $baseUrl . $sep . 'ec_month=' . $month . '&ec_year=' . ($year - 1) . ($range !== 'all' ? '&ec_range=' . $range : ''),
            'year_next_url' => $baseUrl . $sep . 'ec_month=' . $month . '&ec_year=' . ($year + 1) . ($range !== 'all' ? '&ec_range=' . $range : ''),
            'date_field' => $dateField,
            'title_field' => $titleField,
            'current_date' => $currentDate,
            'show_month_nav' => $showMonthNav,
            'show_year_nav' => $showYearNav,
            'highlight_today' => $highlightToday,
            'show_past_upcoming_btns' => $showPastUpcomingBtns,
            'show_tooltips' => $showTooltips,
            'today_sort' => $todaySort,
            'today_hide_finished' => $todayHideFinished,
            'styles' => [
                'calendar_bg' => $this->getOption('style_calendar_bg', '#ffffff'),
                'calendar_border' => $this->getOption('style_calendar_border', '#e5e7eb'),
                'header_bg' => $this->getOption('style_header_bg', '#374151'),
                'header_color' => $this->getOption('style_header_color', '#ffffff'),
                'today_bg' => $this->getOption('style_today_bg', '#2563eb'),
                'today_color' => $this->getOption('style_today_color', '#ffffff'),
                'event_bg' => $this->getOption('style_event_bg', '#10b981'),
                'event_color' => $this->getOption('style_event_color', '#ffffff'),
                'btn_bg' => $this->getOption('style_btn_bg', '#6b7280'),
                'btn_color' => $this->getOption('style_btn_color', '#ffffff'),
                'tooltip_bg' => $this->getOption('style_tooltip_bg', '#1f2937'),
                'tooltip_color' => $this->getOption('style_tooltip_color', '#ffffff'),
            ],
        ];
    }

}
