<?php
// Nordic Builder: простое API для админки.
// Важно: это не «настоящая» безопасность. Для серьёзной защиты нужен серверный auth/ACL.

require_once __DIR__ . '/server/auth/session.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond($code, $payload) {
  http_response_code($code);
  echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

$raw = file_get_contents('php://input');
$body = json_decode($raw ?: '{}', true);
if (!is_array($body)) $body = [];

$action = isset($body['action']) ? strval($body['action']) : '';

$root = __DIR__;
$dataDir = $root . '/admin-data';
if (!is_dir($dataDir)) {
  @mkdir($dataDir, 0775, true);
}

$stateFile = $dataDir . '/admin-state.json';

function read_state($stateFile) {
  if (!file_exists($stateFile)) return null;
  $json = file_get_contents($stateFile);
  $data = json_decode($json ?: '{}', true);
  return is_array($data) ? $data : null;
}

function write_state($stateFile, $data) {
  $data['updatedAt'] = gmdate('c');
  $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  if ($json === false) return false;

  $ok = file_put_contents($stateFile, $json, LOCK_EX) !== false;
  if (!$ok) return false;

  // Публикуем state в нескольких возможных webroot-папках.
  // Цель: публичные страницы читают /assets/nb-admin-state.json и должны получать
  // обновления без деплоя (даже если /__admin_api.php закрыт Basic Auth).
  $root = __DIR__;
  $targets = [
    $root . '/dist/assets',
    $root . '/assets',
    $root . '/fotos/assets',
  ];
  foreach ($targets as $dir) {
    if (is_dir($dir)) {
      @file_put_contents($dir . '/nb-admin-state.json', $json, LOCK_EX);
    }
  }

  // Генерируем статический sitemap.xml (нужно, если nginx не проксирует sitemap.xml.php).
  // Пишем в webroot и (если есть) в dist.
  try {
    $state = json_decode($json, true);
    if (!is_array($state)) $state = [];

    $xml_escape = function($s) {
      return htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    };

    $guess_base_url = function($state) {
      if (is_array($state) && isset($state['site']) && is_array($state['site'])) {
        $gs = isset($state['site']['globalSeo']) && is_array($state['site']['globalSeo']) ? $state['site']['globalSeo'] : [];
        if (isset($gs['siteUrl'])) {
          $u = trim(strval($gs['siteUrl']));
          if ($u !== '') return rtrim($u, '/');
        }
      }

      $host = isset($_SERVER['HTTP_HOST']) ? strval($_SERVER['HTTP_HOST']) : '';
      if ($host !== '') {
        $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
        $scheme = $https ? 'https' : 'http';
        return $scheme . '://' . $host;
      }

      return 'https://nordic-builder.ru';
    };

    $base = $guess_base_url($state);
    $updatedAt = is_array($state) && isset($state['updatedAt']) ? strval($state['updatedAt']) : '';

    $pages = [];
    if (is_array($state) && isset($state['site']) && is_array($state['site']) && isset($state['site']['pages']) && is_array($state['site']['pages'])) {
      $pages = $state['site']['pages'];
    }

    $postTemplateCfg = isset($pages['/blog/:slug']) && is_array($pages['/blog/:slug']) ? $pages['/blog/:slug'] : [];
    $skipPosts = !empty($postTemplateCfg['noindex']);

    $urls = [];
    $add_url = function($path, $lastmod) use (&$urls, $base) {
      $path = strval($path);
      if ($path === '') $path = '/';
      if ($path[0] !== '/') $path = '/' . $path;
      $loc = $base ? ($base . $path) : $path;
      $urls[] = ['loc' => $loc, 'lastmod' => $lastmod];
    };

    foreach ($pages as $path => $cfg) {
      $path = strval($path);
      if ($path === '') continue;
      if (strpos($path, ':') !== false) continue;
      if (is_array($cfg) && !empty($cfg['noindex'])) continue;
      $add_url($path, $updatedAt);
    }

    $ensure = ['/', '/blog'];
    foreach ($ensure as $p) {
      $already = false;
      foreach ($urls as $u) {
        if (substr($u['loc'], -strlen($p)) === $p) { $already = true; break; }
      }
      if (!$already) $add_url($p, $updatedAt);
    }

    if (!$skipPosts && is_array($state) && isset($state['devlog']) && is_array($state['devlog'])) {
      foreach ($state['devlog'] as $post) {
        if (!is_array($post)) continue;
        if (!empty($post['deletedAt'])) continue;
        if (empty($post['published'])) continue;
        $slug = isset($post['slug']) ? trim(strval($post['slug'])) : '';
        if ($slug === '') continue;
        $date = isset($post['date']) ? trim(strval($post['date'])) : '';

        $lastmod = '';
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
          $lastmod = $date;
        } else {
          $lastmod = $updatedAt;
        }

        $add_url('/blog/' . rawurlencode($slug), $lastmod);
      }
    }

    $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
    $xml .= "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    foreach ($urls as $u) {
      $loc = $xml_escape($u['loc']);
      $lastmod = trim(strval($u['lastmod']));
      $xml .= "  <url>\n";
      $xml .= "    <loc>{$loc}</loc>\n";
      if ($lastmod !== '') {
        $xml .= "    <lastmod>" . $xml_escape($lastmod) . "</lastmod>\n";
      }
      $xml .= "  </url>\n";
    }
    $xml .= "</urlset>\n";

    $root = __DIR__;
    @file_put_contents($root . '/sitemap.xml', $xml, LOCK_EX);
    if (is_dir($root . '/dist')) {
      @file_put_contents($root . '/dist/sitemap.xml', $xml, LOCK_EX);
    }

    // Генерируем статический rss.xml (Devlog), чтобы поисковики быстрее находили новые посты.
    $to_rfc2822 = function($dateStr) {
      $dateStr = trim(strval($dateStr));
      if ($dateStr === '') return '';
      if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateStr)) {
        try {
          $dt = new DateTime($dateStr . ' 00:00:00', new DateTimeZone('UTC'));
          return $dt->format(DateTime::RFC2822);
        } catch (Throwable $e) {
          return '';
        }
      }
      $ts = strtotime($dateStr);
      if ($ts !== false) return gmdate('r', $ts);
      return '';
    };

    $cdata = function($s) {
      $s = strval($s);
      $s = str_replace(']]>', ']]]]><![CDATA[>', $s);
      return '<![CDATA[' . $s . ']]>';
    };

    $gs = [];
    if (is_array($state) && isset($state['site']) && is_array($state['site']) && isset($state['site']['globalSeo']) && is_array($state['site']['globalSeo'])) {
      $gs = $state['site']['globalSeo'];
    }

    $siteTitle = trim(strval(isset($gs['siteTitle']) ? $gs['siteTitle'] : 'Nordic Builder'));
    $siteDescription = trim(strval(isset($gs['siteDescription']) ? $gs['siteDescription'] : ''));
    $channelLink = rtrim($base, '/') . '/blog/';

    $items = [];
    if (is_array($state) && isset($state['devlog']) && is_array($state['devlog'])) {
      foreach ($state['devlog'] as $post) {
        if (!is_array($post)) continue;
        if (!empty($post['deletedAt'])) continue;
        if (empty($post['published'])) continue;
        $slug = isset($post['slug']) ? trim(strval($post['slug'])) : '';
        if ($slug === '') continue;

        $title = isset($post['title']) ? trim(strval($post['title'])) : '';
        if ($title === '') $title = $slug;

        $link = rtrim($base, '/') . '/blog/' . rawurlencode($slug) . '/';
        $excerpt = isset($post['excerpt']) ? strval($post['excerpt']) : '';
        $content = isset($post['content']) ? strval($post['content']) : '';

        $pubDate = $to_rfc2822(isset($post['date']) ? $post['date'] : '');
        if ($pubDate === '') $pubDate = $to_rfc2822($updatedAt);

        $items[] = [
          'title' => $title,
          'link' => $link,
          'guid' => $link,
          'pubDate' => $pubDate,
          'description' => $excerpt,
          'content' => $content,
        ];
      }
    }

    usort($items, function($a, $b) {
      return strcasecmp(strval($b['pubDate']), strval($a['pubDate']));
    });
    $items = array_slice($items, 0, 50);

    $lastBuildDate = $to_rfc2822($updatedAt);
    if ($lastBuildDate === '') $lastBuildDate = gmdate('r');

    $rss = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
    $rss .= "<rss version=\"2.0\" xmlns:content=\"http://purl.org/rss/1.0/modules/content/\">\n";
    $rss .= "  <channel>\n";
    $rss .= "    <title>" . $xml_escape($siteTitle . ' — Devlog') . "</title>\n";
    $rss .= "    <link>" . $xml_escape($channelLink) . "</link>\n";
    if ($siteDescription !== '') {
      $rss .= "    <description>" . $xml_escape($siteDescription) . "</description>\n";
    } else {
      $rss .= "    <description>" . $xml_escape('Обновления и заметки о разработке Nordic Builder') . "</description>\n";
    }
    $rss .= "    <language>ru</language>\n";
    $rss .= "    <lastBuildDate>" . $xml_escape($lastBuildDate) . "</lastBuildDate>\n";
    $rss .= "    <generator>Nordic Builder</generator>\n";

    foreach ($items as $it) {
      $rss .= "    <item>\n";
      $rss .= "      <title>" . $xml_escape($it['title']) . "</title>\n";
      $rss .= "      <link>" . $xml_escape($it['link']) . "</link>\n";
      $rss .= "      <guid isPermaLink=\"true\">" . $xml_escape($it['guid']) . "</guid>\n";
      if (trim(strval($it['pubDate'])) !== '') {
        $rss .= "      <pubDate>" . $xml_escape($it['pubDate']) . "</pubDate>\n";
      }
      if (trim(strval($it['description'])) !== '') {
        $rss .= "      <description>" . $cdata($it['description']) . "</description>\n";
      }
      if (trim(strval($it['content'])) !== '') {
        $rss .= "      <content:encoded>" . $cdata($it['content']) . "</content:encoded>\n";
      }
      $rss .= "    </item>\n";
    }

    $rss .= "  </channel>\n";
    $rss .= "</rss>\n";

    $root = __DIR__;
    @file_put_contents($root . '/rss.xml', $rss, LOCK_EX);
    if (is_dir($root . '/dist')) {
      @file_put_contents($root . '/dist/rss.xml', $rss, LOCK_EX);
    }
  } catch (Throwable $e) {
    // ignore: sitemap is best-effort
  }

  return true;
}

function ensure_object($v) {
  if (is_object($v)) return $v;
  if (!is_array($v)) return (object)[];
  if (count($v) === 0) return (object)[];
  return $v;
}

function normalize_state($state) {
  if (!is_array($state)) $state = [];
  if (!isset($state['version'])) $state['version'] = 1;

  // Важно: blocks и projectDefaults должны уходить на фронт как JSON object.
  // В PHP пустой массив json_encode кодирует как [], поэтому используем stdClass.
  $state['blocks'] = ensure_object(isset($state['blocks']) ? $state['blocks'] : null);
  $state['projectDefaults'] = ensure_object(isset($state['projectDefaults']) ? $state['projectDefaults'] : null);
  if (!isset($state['devlog']) || !is_array($state['devlog'])) $state['devlog'] = [];

  // Публичные настройки сайта (SEO/страницы).
  if (!isset($state['site']) || !is_array($state['site'])) $state['site'] = [];
  if (!isset($state['site']['globalSeo']) || !is_array($state['site']['globalSeo'])) $state['site']['globalSeo'] = [];
  if (!isset($state['site']['pages']) || !is_array($state['site']['pages'])) $state['site']['pages'] = [];

  if (isset($state['site']['globalSeo']) && is_array($state['site']['globalSeo'])) {
    if (!isset($state['site']['globalSeo']['customHtml']) || !is_array($state['site']['globalSeo']['customHtml'])) {
      $state['site']['globalSeo']['customHtml'] = [];
    }
    $state['site']['globalSeo']['customHtml'] = ensure_object($state['site']['globalSeo']['customHtml']);
  }

  // Чтобы пустые объекты уходили как {}, а не []
  $state['site'] = ensure_object($state['site']);
  if (is_array($state['site'])) {
    $state['site']['globalSeo'] = ensure_object(isset($state['site']['globalSeo']) ? $state['site']['globalSeo'] : null);
    $state['site']['pages'] = ensure_object(isset($state['site']['pages']) ? $state['site']['pages'] : null);
  }

  return $state;
}

// Публичное чтение state для посетителей (редактор/лендинг/блог).
// Не требует пароля и не содержит секретов.
if ($action === 'getPublic') {
  $state = read_state($stateFile);
  if (!$state) {
    respond(200, ['ok' => true, 'state' => null]);
  }

  $state = normalize_state($state);
  respond(200, ['ok' => true, 'state' => $state]);
}

// Остальные действия — только для admin-пользователя (Яндекс-логин + роль)
$admin = nb_require_admin();

if ($action === 'ping') {
  respond(200, ['ok' => true]);
}

if ($action === 'get') {
  $state = read_state($stateFile);
  if (!$state) {
    respond(200, ['ok' => true, 'state' => null]);
  }
  $state = normalize_state($state);
  respond(200, ['ok' => true, 'state' => $state]);
}

if ($action === 'save') {
  $state = isset($body['state']) && is_array($body['state']) ? $body['state'] : null;
  if (!$state) respond(400, ['ok' => false, 'error' => 'bad_state']);

  $state = normalize_state($state);

  $ok = write_state($stateFile, $state);
  if (!$ok) respond(500, ['ok' => false, 'error' => 'write_failed']);
  respond(200, ['ok' => true]);
}

if ($action === 'uploadPreview') {
  $blockId = isset($body['blockId']) ? preg_replace('/[^a-zA-Z0-9\-_.]/', '', strval($body['blockId'])) : '';
  $dataUrl = isset($body['dataUrl']) ? strval($body['dataUrl']) : '';
  if (!$blockId || !$dataUrl) respond(400, ['ok' => false, 'error' => 'bad_input']);

  if (!preg_match('#^data:(image/(png|jpeg|webp));base64,(.+)$#i', $dataUrl, $m)) {
    respond(400, ['ok' => false, 'error' => 'bad_dataurl']);
  }

  $mime = strtolower($m[1]);
  $ext = ($mime === 'image/png') ? 'png' : (($mime === 'image/webp') ? 'webp' : 'jpg');
  $b64 = $m[3];
  $bin = base64_decode($b64, true);
  if ($bin === false) respond(400, ['ok' => false, 'error' => 'bad_base64']);

  $dir = $root . '/admin-previews';
  if (!is_dir($dir)) @mkdir($dir, 0775, true);

  $file = $dir . '/' . $blockId . '.' . $ext;
  $ok = file_put_contents($file, $bin, LOCK_EX) !== false;
  if (!$ok) respond(500, ['ok' => false, 'error' => 'write_failed']);

  $url = '/admin-previews/' . $blockId . '.' . $ext;
  respond(200, ['ok' => true, 'url' => $url]);
}

respond(400, ['ok' => false, 'error' => 'unknown_action']);
