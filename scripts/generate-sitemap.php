<?php
// Generates a static sitemap.xml from admin-data/admin-state.json.
// Useful when nginx routes all unknown paths to index.html and does not execute sitemap.xml.php.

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

$base = guess_base_url($state);
$updatedAt = is_array($state) && isset($state['updatedAt']) ? strval($state['updatedAt']) : '';

$pages = [];
if (is_array($state) && isset($state['site']) && is_array($state['site']) && isset($state['site']['pages']) && is_array($state['site']['pages'])) {
  $pages = $state['site']['pages'];
}

// Built-in SEO landing pages (shipped with frontend)
$seoLandingsFile = $root . '/frontend/src/seo/landings.json';
$seoLandings = [];
if (file_exists($seoLandingsFile)) {
  $lj = file_get_contents($seoLandingsFile);
  $parsed = json_decode($lj ?: '[]', true);
  if (is_array($parsed)) $seoLandings = $parsed;
}

$postTemplateCfg = isset($pages['/blog/:slug']) && is_array($pages['/blog/:slug']) ? $pages['/blog/:slug'] : [];
$skipPosts = !empty($postTemplateCfg['noindex']);

$urls = [];
$seen = [];
$add_url = function($path, $lastmod) use (&$urls, &$seen, $base) {
  $path = strval($path);
  if ($path === '') $path = '/';
  if ($path[0] !== '/') $path = '/' . $path;
  $loc = $base ? ($base . $path) : $path;
  if (isset($seen[$loc])) return;
  $seen[$loc] = true;
  $urls[] = ['loc' => $loc, 'lastmod' => $lastmod];
};

foreach ($pages as $path => $cfg) {
  $path = strval($path);
  if ($path === '') continue;
  if (strpos($path, ':') !== false) continue;
  if (is_array($cfg) && !empty($cfg['noindex'])) continue;
  $add_url($path, $updatedAt);
}

foreach ($seoLandings as $l) {
  if (!is_array($l)) continue;
  $p = isset($l['path']) ? trim(strval($l['path'])) : '';
  if ($p === '') continue;
  $add_url($p, $updatedAt);
}

$ensure = ['/', '/blog', '/konstruktor-saitov', '/karta-saita'];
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
  $loc = xml_escape($u['loc']);
  $lastmod = trim(strval($u['lastmod']));
  $xml .= "  <url>\n";
  $xml .= "    <loc>{$loc}</loc>\n";
  if ($lastmod !== '') {
    $xml .= "    <lastmod>" . xml_escape($lastmod) . "</lastmod>\n";
  }
  $xml .= "  </url>\n";
}
$xml .= "</urlset>\n";

$out1 = $root . '/sitemap.xml';
$out2 = $root . '/dist/sitemap.xml';

file_put_contents($out1, $xml, LOCK_EX);
if (is_dir($root . '/dist')) {
  file_put_contents($out2, $xml, LOCK_EX);
}

echo "Wrote {$out1}";
if (is_dir($root . '/dist')) echo " and {$out2}";
echo "\n";
