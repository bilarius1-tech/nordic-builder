<?php
// Generates a static rss.xml from admin-data/admin-state.json.
// Useful for faster discovery of new Devlog posts by crawlers.

$root = realpath(__DIR__ . '/..');
if (!$root) {
  fwrite(STDERR, "Cannot resolve project root\n");
  exit(1);
}

$stateFile = $root . '/admin-data/admin-state.json';
if (!file_exists($stateFile)) {
  fwrite(STDERR, "Missing admin state: {$stateFile}\n");
  exit(2);
}

$json = file_get_contents($stateFile);
$state = json_decode($json ?: '{}', true);
if (!is_array($state)) $state = [];

function xml_escape($s) {
  return htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

function cdata($s) {
  $s = strval($s);
  // Prevent breaking out of CDATA.
  $s = str_replace(']]>', ']]]]><![CDATA[>', $s);
  return "<![CDATA[" . $s . "]]>";
}

function guess_base_url($state) {
  if (is_array($state) && isset($state['site']) && is_array($state['site'])) {
    $gs = isset($state['site']['globalSeo']) && is_array($state['site']['globalSeo']) ? $state['site']['globalSeo'] : [];
    if (isset($gs['siteUrl'])) {
      $u = trim(strval($gs['siteUrl']));
      if ($u !== '') return rtrim($u, '/');
    }
  }

  $env = trim(strval(getenv('NB_SITE_URL') ?: ''));
  if ($env !== '') return rtrim($env, '/');

  return 'https://nordic-builder.ru';
}

function to_rfc2822($dateStr) {
  $dateStr = trim(strval($dateStr));
  if ($dateStr === '') return '';

  // Accept YYYY-MM-DD (Devlog UI uses it)
  if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateStr)) {
    try {
      $dt = new DateTime($dateStr . ' 00:00:00', new DateTimeZone('UTC'));
      return $dt->format(DateTime::RFC2822);
    } catch (Throwable $e) {
      return '';
    }
  }

  // Accept ISO strings
  $ts = strtotime($dateStr);
  if ($ts !== false) {
    return gmdate('r', $ts);
  }

  return '';
}

$base = guess_base_url($state);
$updatedAt = is_array($state) && isset($state['updatedAt']) ? strval($state['updatedAt']) : '';

$globalSeo = [];
if (isset($state['site']) && is_array($state['site']) && isset($state['site']['globalSeo']) && is_array($state['site']['globalSeo'])) {
  $globalSeo = $state['site']['globalSeo'];
}

$siteTitle = trim(strval(isset($globalSeo['siteTitle']) ? $globalSeo['siteTitle'] : 'Nordic Builder'));
$siteDescription = trim(strval(isset($globalSeo['siteDescription']) ? $globalSeo['siteDescription'] : ''));
$channelLink = $base . '/blog/';

$items = [];
if (isset($state['devlog']) && is_array($state['devlog'])) {
  foreach ($state['devlog'] as $p) {
    if (!is_array($p)) continue;
    if (!empty($p['deletedAt'])) continue;
    if (empty($p['published'])) continue;

    $slug = trim(strval(isset($p['slug']) ? $p['slug'] : ''));
    if ($slug === '') continue;

    $title = trim(strval(isset($p['title']) ? $p['title'] : ''));
    if ($title === '') $title = $slug;

    $link = $base . '/blog/' . rawurlencode($slug) . '/';

    $excerpt = strval(isset($p['excerpt']) ? $p['excerpt'] : '');
    $content = strval(isset($p['content']) ? $p['content'] : '');

    $pubDate = to_rfc2822(isset($p['date']) ? $p['date'] : '');
    if ($pubDate === '') {
      $pubDate = to_rfc2822($updatedAt);
    }

    $guid = $link;

    $items[] = [
      'title' => $title,
      'link' => $link,
      'guid' => $guid,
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

$lastBuildDate = to_rfc2822($updatedAt);
if ($lastBuildDate === '') $lastBuildDate = gmdate('r');

$xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
$xml .= "<rss version=\"2.0\" xmlns:content=\"http://purl.org/rss/1.0/modules/content/\">\n";
$xml .= "  <channel>\n";
$xml .= "    <title>" . xml_escape($siteTitle . ' — Devlog') . "</title>\n";
$xml .= "    <link>" . xml_escape($channelLink) . "</link>\n";
if ($siteDescription !== '') {
  $xml .= "    <description>" . xml_escape($siteDescription) . "</description>\n";
} else {
  $xml .= "    <description>" . xml_escape('Обновления и заметки о разработке Nordic Builder') . "</description>\n";
}
$xml .= "    <language>ru</language>\n";
$xml .= "    <lastBuildDate>" . xml_escape($lastBuildDate) . "</lastBuildDate>\n";
$xml .= "    <generator>Nordic Builder</generator>\n";

foreach ($items as $it) {
  $xml .= "    <item>\n";
  $xml .= "      <title>" . xml_escape($it['title']) . "</title>\n";
  $xml .= "      <link>" . xml_escape($it['link']) . "</link>\n";
  $xml .= "      <guid isPermaLink=\"true\">" . xml_escape($it['guid']) . "</guid>\n";
  if (trim(strval($it['pubDate'])) !== '') {
    $xml .= "      <pubDate>" . xml_escape($it['pubDate']) . "</pubDate>\n";
  }
  if (trim(strval($it['description'])) !== '') {
    $xml .= "      <description>" . cdata($it['description']) . "</description>\n";
  }
  if (trim(strval($it['content'])) !== '') {
    $xml .= "      <content:encoded>" . cdata($it['content']) . "</content:encoded>\n";
  }
  $xml .= "    </item>\n";
}

$xml .= "  </channel>\n";
$xml .= "</rss>\n";

$out1 = $root . '/rss.xml';
$out2 = $root . '/dist/rss.xml';

file_put_contents($out1, $xml, LOCK_EX);
if (is_dir($root . '/dist')) {
  file_put_contents($out2, $xml, LOCK_EX);
}

echo "Wrote {$out1}";
if (is_dir($root . '/dist')) echo " and {$out2}";
echo "\n";
