<?php

require_once dirname(__DIR__, 3) . '/server/instant_builder/lib.php';

try {
  $definitions = ib_get_definitions_payload();
  $items = [];
  foreach ($definitions['sources'] as $source) {
    if (!isset($source['contentTypes']) || !is_array($source['contentTypes'])) continue;
    foreach ($source['contentTypes'] as $contentType) {
      $items[] = $contentType;
    }
  }

  ib_json_response(200, [
    'ok' => true,
    'provider' => $definitions['provider'],
    'items' => $items,
  ]);
} catch (Throwable $e) {
  ib_server_error('Failed to load Instant builder content types.', [
    'message' => $e->getMessage(),
  ]);
}
