<?php
// Simple dynamic sitemap for Nordic Builder public site.
// Reads admin-data/admin-state.json and includes published devlog posts.

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: no-store');

$root = __DIR__;
$stateFile = $root . '/admin-data/admin-state.json';

$state = null;
if (file_exists($stateFile)) {
  $json = file_get_contents($stateFile);
  $data = json_decode($json ?: '{}', true);
  if (is_array($data)) $state = $data;
}

function xml_escape($s) {
  return htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

function guess_base_url($state) {
  if (is_array($state) && isset($state['site']) && is_array($state['site'])) {
    $gs = isset($state['site']['globalSeo']) && is_array($state['site']['globalSeo']) ? $state['site']['globalSeo'] : [];
    if (isset($gs['siteUrl'])) {
      $u = trim(strval($gs['siteUrl']));
      if ($u !== '') return rtrim($u, '/');
    }
  }

  $host = isset($_SERVER['HTTP_HOST']) ? strval($_SERVER['HTTP_HOST']) : '';
  if ($host === '') return '';
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
  $scheme = $https ? 'https' : 'http';
  return $scheme . '://' . $host;
}

$base = guess_base_url($state);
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
  // Skip route templates
  if (strpos($path, ':') !== false) continue;
  if (is_array($cfg) && !empty($cfg['noindex'])) continue;

  $add_url($path, $updatedAt);
}

// Ensure main known routes exist even if not seeded yet
$ensure = ['/', '/blog'];
foreach ($ensure as $p) {
  $already = false;
  foreach ($urls as $u) {
    if (substr($u['loc'], -strlen($p)) === $p) { $already = true; break; }
  }
  if (!$already) $add_url($p, $updatedAt);
}

// Add published devlog posts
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

// Output

echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";

foreach ($urls as $u) {
  $loc = xml_escape($u['loc']);
  $lastmod = trim(strval($u['lastmod']));
  echo "  <url>\n";
  echo "    <loc>{$loc}</loc>\n";
  if ($lastmod !== '') {
    echo "    <lastmod>" . xml_escape($lastmod) . "</lastmod>\n";
  }
  echo "  </url>\n";
}

echo "</urlset>\n";
