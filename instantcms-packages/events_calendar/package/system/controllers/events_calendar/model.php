<?php

class modelEvents_calendar extends cmsModel {

    /**
     * Получить события контента за период
     * @param string $ctype Тип контента (news, articles и т.д.)
     * @param string $dateField Поле даты (date_pub или имя кастомного поля)
     * @param string $titleField Поле заголовка (title)
     * @param string $range past_week|past_month|past_year|upcoming_week|upcoming_month|upcoming_year|all
     * @param int $categoryId ID категории (0 = все)
     * @param int $limit Лимит
     * @return array
     */
    public function getEvents($ctype, $dateField, $titleField, $range = 'all', $categoryId = 0, $limit = 100) {
        $table = 'content_' . $ctype;
        if (!$this->db->isTableExists($table)) {
            return [];
        }

        $now = date('Y-m-d H:i:s');
        $todayStart = date('Y-m-d') . ' 00:00:00';

        $this->filterEqual('i.is_pub', 1);
        $this->filterIsNull('i.is_deleted');

        if ($dateField === 'date_pub') {
            $this->filterNotNull('i.date_pub');
        }

        $dateCol = 'i.' . $dateField;
        switch ($range) {
            case 'past_week':
                $this->filterLt($dateCol, $now)->filterGt($dateCol, date('Y-m-d H:i:s', strtotime('-7 days')));
                break;
            case 'past_month':
                $this->filterLt($dateCol, $now)->filterGt($dateCol, date('Y-m-d H:i:s', strtotime('-1 month')));
                break;
            case 'past_year':
                $this->filterLt($dateCol, $now)->filterGt($dateCol, date('Y-m-d H:i:s', strtotime('-1 year')));
                break;
            case 'upcoming_week':
                $this->filterGte($dateCol, $now)->filterLte($dateCol, date('Y-m-d H:i:s', strtotime('+7 days')));
                break;
            case 'upcoming_month':
                $this->filterGte($dateCol, $now)->filterLte($dateCol, date('Y-m-d H:i:s', strtotime('+1 month')));
                break;
            case 'upcoming_year':
                $this->filterGte($dateCol, $now)->filterLte($dateCol, date('Y-m-d H:i:s', strtotime('+1 year')));
                break;
            case 'all':
            default:
                break;
        }

        if ($categoryId > 0) {
            $this->filterEqual('i.category_id', $categoryId);
        }

        $this->orderBy($dateCol, 'asc')->limit($limit);

        $items = $this->get($table, function ($item, $model) use ($ctype, $titleField, $dateField) {
            $item['ctype'] = $ctype;
            $item['event_title'] = isset($item[$titleField]) ? $item[$titleField] : ($item['title'] ?? '');
            $item['event_date'] = isset($item[$dateField]) ? $item[$dateField] : ($item['date_pub'] ?? '');
            $item['event_url'] = href_to($ctype, $item['slug'] . '.html');
            return $item;
        });

        return $items ?: [];
    }

    /**
     * События на конкретную дату
     */
    public function getEventsByDate($ctype, $dateField, $titleField, $date, $categoryId = 0, $sortByTime = true) {
        $table = 'content_' . $ctype;
        if (!$this->db->isTableExists($table)) {
            return [];
        }

        $dayStart = $date . ' 00:00:00';
        $dayEnd = $date . ' 23:59:59';

        $this->filterEqual('i.is_pub', 1);
        $this->filterIsNull('i.is_deleted');
        $dateCol = 'i.' . $dateField;
        $this->filterGte($dateCol, $dayStart);
        $this->filterLte($dateCol, $dayEnd);

        if ($categoryId > 0) {
            $this->filterEqual('i.category_id', $categoryId);
        }

        $this->orderBy($dateCol, $sortByTime ? 'asc' : 'desc');

        $items = $this->get($table, function ($item, $model) use ($ctype, $titleField, $dateField) {
            $item['ctype'] = $ctype;
            $item['event_title'] = isset($item[$titleField]) ? $item[$titleField] : ($item['title'] ?? '');
            $item['event_date'] = isset($item[$dateField]) ? $item[$dateField] : ($item['date_pub'] ?? '');
            $item['event_url'] = href_to($ctype, $item['slug'] . '.html');
            return $item;
        });

        return $items ?: [];
    }

}
