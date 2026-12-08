<?php

function ib_root_dir() {
  return dirname(__DIR__, 2);
}

function ib_env($name, $default = '') {
  $value = getenv($name);
  if ($value === false || $value === null || $value === '') return $default;
  return $value;
}

function ib_json_response($code, $payload) {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

function ib_bad_request($message, $details = []) {
  ib_json_response(400, [
    'ok' => false,
    'error' => $message,
    'details' => $details,
  ]);
}

function ib_server_error($message, $details = []) {
  ib_json_response(500, [
    'ok' => false,
    'error' => $message,
    'details' => $details,
  ]);
}

function ib_read_json_body() {
  $raw = file_get_contents('php://input');
  $body = json_decode($raw ?: '{}', true);
  return is_array($body) ? $body : [];
}

function ib_load_json_file($absolutePath) {
  if (!file_exists($absolutePath)) return [];
  $raw = file_get_contents($absolutePath);
  $parsed = json_decode($raw ?: '{}', true);
  return is_array($parsed) ? $parsed : [];
}

function ib_registry_path() {
  return ib_root_dir() . '/server/instant_builder/registry.json';
}

function ib_demo_data_path() {
  return ib_root_dir() . '/server/instant_builder/demo-data.json';
}

function ib_load_registry() {
  $registry = ib_load_json_file(ib_registry_path());
  $sources = isset($registry['sources']) && is_array($registry['sources']) ? $registry['sources'] : [];
  return [
    'sources' => $sources,
  ];
}

function ib_load_demo_items() {
  $payload = ib_load_json_file(ib_demo_data_path());
  return isset($payload['items']) && is_array($payload['items']) ? $payload['items'] : [];
}

function ib_normalize_bool($value, $default = false) {
  if (is_bool($value)) return $value;
  $raw = strtolower(trim(strval($value)));
  if ($raw === '1' || $raw === 'true' || $raw === 'yes') return true;
  if ($raw === '0' || $raw === 'false' || $raw === 'no') return false;
  return $default;
}

function ib_get_provider_config() {
  $provider = trim(strval(ib_env('NB_INSTANT_PROVIDER', 'demo')));
  if ($provider === '') $provider = 'demo';

  $remoteBase = rtrim(trim(strval(ib_env('NB_INSTANTCMS_API_BASE', ''))), '/');
  $remoteKey = trim(strval(ib_env('NB_INSTANTCMS_API_KEY', '')));
  $timeout = intval(ib_env('NB_INSTANTCMS_API_TIMEOUT', '8'));
  if ($timeout <= 0) $timeout = 8;

  $entities = ['news', 'articles', 'catalog', 'team'];
  $methods = [];
  foreach ($entities as $entityType) {
    $envKey = strtoupper(str_replace('-', '_', $entityType));
    $methods[$entityType] = [
      'query' => trim(strval(ib_env('NB_INSTANTCMS_' . $envKey . '_QUERY_METHOD', ''))),
      'categories' => trim(strval(ib_env('NB_INSTANTCMS_' . $envKey . '_CATEGORIES_METHOD', ''))),
    ];
  }

  if ($provider === 'instant_json_api' && (!$remoteBase || !$remoteKey)) {
    $provider = 'demo';
  }

  return [
    'provider' => $provider,
    'remote' => [
      'base' => $remoteBase,
      'key' => $remoteKey,
      'timeout' => $timeout,
      'methods' => $methods,
    ],
  ];
}

function ib_find_source_definition($entityType) {
  $registry = ib_load_registry();
  foreach ($registry['sources'] as $source) {
    if (trim(strval(isset($source['entityType']) ? $source['entityType'] : '')) === trim(strval($entityType))) {
      return $source;
    }
  }
  return null;
}

function ib_get_definitions_payload() {
  $registry = ib_load_registry();
  $config = ib_get_provider_config();
  return [
    'ok' => true,
    'provider' => $config['provider'],
    'sources' => $registry['sources'],
  ];
}

function ib_filter_source_categories($entityType, $contentTypeId = '') {
  $source = ib_find_source_definition($entityType);
  $categories = $source && isset($source['categories']) && is_array($source['categories']) ? $source['categories'] : [];
  if (!$contentTypeId) return $categories;

  $filtered = [];
  foreach ($categories as $category) {
    $currentContentTypeId = trim(strval(isset($category['contentTypeId']) ? $category['contentTypeId'] : ''));
    if ($currentContentTypeId === '' || $currentContentTypeId === trim(strval($contentTypeId))) {
      $filtered[] = $category;
    }
  }
  return $filtered;
}

function ib_sort_items(&$items, $sort) {
  $sort = trim(strval($sort));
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
    if ($sort === 'date_asc') return $left <=> $right;
    return $right <=> $left;
  });
}

function ib_apply_limit($items, $limit) {
  $value = intval($limit);
  if ($value <= 0) return $items;
  return array_slice($items, 0, $value);
}

function ib_query_demo_content($request) {
  $entityType = trim(strval(isset($request['entityType']) ? $request['entityType'] : ''));
  $contentTypeId = trim(strval(isset($request['contentTypeId']) ? $request['contentTypeId'] : ''));
  $categoryIds = isset($request['categoryIds']) && is_array($request['categoryIds']) ? $request['categoryIds'] : [];
  $featuredOnly = ib_normalize_bool(isset($request['featuredOnly']) ? $request['featuredOnly'] : false, false);
  $sort = trim(strval(isset($request['sort']) ? $request['sort'] : 'date_desc'));
  $limit = isset($request['limit']) ? intval($request['limit']) : 0;

  $items = [];
  foreach (ib_load_demo_items() as $item) {
    if (trim(strval(isset($item['entityType']) ? $item['entityType'] : '')) !== $entityType) continue;
    if ($contentTypeId && trim(strval(isset($item['contentTypeId']) ? $item['contentTypeId'] : '')) !== $contentTypeId) continue;
    if ($featuredOnly && !ib_normalize_bool(isset($item['featured']) ? $item['featured'] : false, false)) continue;
    if (!empty($categoryIds) && !in_array(strval(isset($item['categoryId']) ? $item['categoryId'] : ''), array_map('strval', $categoryIds), true)) continue;
    $items[] = $item;
  }

  ib_sort_items($items, $sort);
  $total = count($items);
  $items = ib_apply_limit($items, $limit);

  $normalized = [];
  foreach ($items as $item) {
    $normalized[] = [
      'id' => strval(isset($item['id']) ? $item['id'] : ''),
      'title' => strval(isset($item['title']) ? $item['title'] : ''),
      'excerpt' => isset($item['excerpt']) ? strval($item['excerpt']) : '',
      'image' => isset($item['image']) ? strval($item['image']) : '',
      'url' => strval(isset($item['url']) ? $item['url'] : ''),
      'publishedAt' => isset($item['publishedAt']) ? strval($item['publishedAt']) : '',
      'category' => isset($item['category']) && is_array($item['category']) ? $item['category'] : null,
      'badges' => isset($item['badges']) && is_array($item['badges']) ? array_values($item['badges']) : [],
      'extra' => isset($item['extra']) && is_array($item['extra']) ? $item['extra'] : new stdClass(),
    ];
  }

  return [
    'items' => $normalized,
    'total' => $total,
  ];
}

function ib_remote_method_for_entity($entityType, $kind) {
  $config = ib_get_provider_config();
  $methods = isset($config['remote']['methods'][$entityType]) ? $config['remote']['methods'][$entityType] : [];
  return trim(strval(isset($methods[$kind]) ? $methods[$kind] : ''));
}

function ib_remote_request($methodName, $params = []) {
  $config = ib_get_provider_config();
  $base = $config['remote']['base'];
  $apiKey = $config['remote']['key'];
  if (!$base || !$apiKey || !$methodName) {
    throw new Exception('InstantCMS remote provider is not configured.');
  }

  $query = array_merge($params, ['api_key' => $apiKey]);
  $url = $base . '/api/method/' . rawurlencode($methodName) . '?' . http_build_query($query);

  $context = stream_context_create([
    'http' => [
      'method' => 'GET',
      'timeout' => $config['remote']['timeout'],
      'header' => "Accept: application/json\r\n",
    ],
  ]);

  $raw = @file_get_contents($url, false, $context);
  if ($raw === false) {
    throw new Exception('Failed to reach InstantCMS JSON API.');
  }

  $payload = json_decode($raw, true);
  if (!is_array($payload)) {
    throw new Exception('InstantCMS JSON API returned invalid JSON.');
  }

  if (isset($payload['error']) && is_array($payload['error'])) {
    $message = isset($payload['error']['error_msg']) ? strval($payload['error']['error_msg']) : 'InstantCMS API error';
    throw new Exception($message);
  }

  if (isset($payload['response'])) return $payload['response'];
  return $payload;
}

function ib_extract_remote_items($payload) {
  if (isset($payload['items']) && is_array($payload['items'])) return $payload['items'];
  if (isset($payload['list']) && is_array($payload['list'])) return $payload['list'];
  if (isset($payload[0])) return $payload;
  return [];
}

function ib_normalize_remote_category($raw, $entityType, $contentTypeId = '') {
  if (!is_array($raw)) return null;
  $id = trim(strval(isset($raw['id']) ? $raw['id'] : (isset($raw['slug']) ? $raw['slug'] : '')));
  $label = trim(strval(isset($raw['label']) ? $raw['label'] : (isset($raw['title']) ? $raw['title'] : (isset($raw['name']) ? $raw['name'] : ''))));
  if ($id === '' || $label === '') return null;
  return [
    'id' => $id,
    'label' => $label,
    'entityType' => $entityType,
    'contentTypeId' => $contentTypeId ?: null,
  ];
}

function ib_normalize_remote_item($raw) {
  if (!is_array($raw)) return null;
  $id = trim(strval(isset($raw['id']) ? $raw['id'] : (isset($raw['slug']) ? $raw['slug'] : '')));
  $title = trim(strval(isset($raw['title']) ? $raw['title'] : (isset($raw['name']) ? $raw['name'] : '')));
  $url = trim(strval(isset($raw['url']) ? $raw['url'] : (isset($raw['href']) ? $raw['href'] : (isset($raw['slug']) ? '/' . ltrim(strval($raw['slug']), '/') : ''))));
  if ($id === '' || $title === '' || $url === '') return null;

  $category = null;
  if (isset($raw['category']) && is_array($raw['category'])) {
    $category = [
      'id' => trim(strval(isset($raw['category']['id']) ? $raw['category']['id'] : (isset($raw['category']['slug']) ? $raw['category']['slug'] : ''))),
      'label' => trim(strval(isset($raw['category']['label']) ? $raw['category']['label'] : (isset($raw['category']['title']) ? $raw['category']['title'] : (isset($raw['category']['name']) ? $raw['category']['name'] : '')))),
      'slug' => trim(strval(isset($raw['category']['slug']) ? $raw['category']['slug'] : '')),
    ];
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
      if ($value !== '') $badges[] = $value;
    }
  }

  $extra = [];
  foreach (['price', 'priceText', 'role', 'author', 'readingTime'] as $key) {
    if (isset($raw[$key]) && $raw[$key] !== '') $extra[$key] = $raw[$key];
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

function ib_remote_categories($entityType, $contentTypeId = '') {
  $methodName = ib_remote_method_for_entity($entityType, 'categories');
  if ($methodName === '') return ib_filter_source_categories($entityType, $contentTypeId);

  $payload = ib_remote_request($methodName, [
    'content_type_id' => $contentTypeId,
    'contentTypeId' => $contentTypeId,
  ]);

  $items = ib_extract_remote_items($payload);
  $normalized = [];
  foreach ($items as $item) {
    $category = ib_normalize_remote_category($item, $entityType, $contentTypeId);
    if ($category) $normalized[] = $category;
  }
  return !empty($normalized) ? $normalized : ib_filter_source_categories($entityType, $contentTypeId);
}

function ib_remote_query_content($request) {
  $entityType = trim(strval(isset($request['entityType']) ? $request['entityType'] : ''));
  $contentTypeId = trim(strval(isset($request['contentTypeId']) ? $request['contentTypeId'] : ''));
  $methodName = ib_remote_method_for_entity($entityType, 'query');
  if ($methodName === '') return ib_query_demo_content($request);

  $categoryIds = isset($request['categoryIds']) && is_array($request['categoryIds']) ? array_values($request['categoryIds']) : [];
  $params = [
    'content_type_id' => $contentTypeId,
    'contentTypeId' => $contentTypeId,
    'category_id' => !empty($categoryIds) ? $categoryIds[0] : '',
    'category_ids' => !empty($categoryIds) ? implode(',', $categoryIds) : '',
    'limit' => isset($request['limit']) ? intval($request['limit']) : 0,
    'per_page' => isset($request['limit']) ? intval($request['limit']) : 0,
    'sort' => isset($request['sort']) ? strval($request['sort']) : '',
    'featured_only' => ib_normalize_bool(isset($request['featuredOnly']) ? $request['featuredOnly'] : false, false) ? 1 : 0,
    'featuredOnly' => ib_normalize_bool(isset($request['featuredOnly']) ? $request['featuredOnly'] : false, false) ? 1 : 0,
  ];

  if (isset($request['filters']) && is_array($request['filters'])) {
    foreach ($request['filters'] as $key => $value) {
      $params[$key] = $value;
    }
  }

  $payload = ib_remote_request($methodName, $params);
  $items = ib_extract_remote_items($payload);
  $normalized = [];
  foreach ($items as $item) {
    $normalizedItem = ib_normalize_remote_item($item);
    if ($normalizedItem) $normalized[] = $normalizedItem;
  }

  return [
    'items' => $normalized,
    'total' => isset($payload['total']) ? intval($payload['total']) : count($normalized),
  ];
}

function ib_list_categories($entityType, $contentTypeId = '') {
  $config = ib_get_provider_config();
  if ($config['provider'] === 'instant_json_api') {
    return ib_remote_categories($entityType, $contentTypeId);
  }
  return ib_filter_source_categories($entityType, $contentTypeId);
}

function ib_query_content($request) {
  $config = ib_get_provider_config();
  if ($config['provider'] === 'instant_json_api') {
    return ib_remote_query_content($request);
  }
  return ib_query_demo_content($request);
}
