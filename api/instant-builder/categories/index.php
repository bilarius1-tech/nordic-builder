<?php

require_once dirname(__DIR__, 3) . '/server/instant_builder/lib.php';

try {
  $entityType = isset($_GET['entityType']) ? trim(strval($_GET['entityType'])) : '';
  $contentTypeId = isset($_GET['contentTypeId']) ? trim(strval($_GET['contentTypeId'])) : '';
  if ($entityType === '') {
    ib_bad_request('The entityType parameter is required.');
  }

  $items = ib_list_categories($entityType, $contentTypeId);
  $definitions = ib_get_definitions_payload();

  ib_json_response(200, [
    'ok' => true,
    'provider' => $definitions['provider'],
    'items' => $items,
  ]);
} catch (Throwable $e) {
  ib_server_error('Failed to load Instant builder categories.', [
    'message' => $e->getMessage(),
  ]);
}
