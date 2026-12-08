<?php

require_once dirname(__DIR__, 3) . '/server/instant_builder/lib.php';

try {
  $body = ib_read_json_body();
  $entityType = isset($body['entityType']) ? trim(strval($body['entityType'])) : '';
  if ($entityType === '') {
    ib_bad_request('The entityType field is required.');
  }

  $result = ib_query_content($body);
  $definitions = ib_get_definitions_payload();

  ib_json_response(200, [
    'ok' => true,
    'provider' => $definitions['provider'],
    'items' => isset($result['items']) && is_array($result['items']) ? $result['items'] : [],
    'total' => isset($result['total']) ? intval($result['total']) : 0,
  ]);
} catch (Throwable $e) {
  ib_server_error('Failed to query Instant builder content.', [
    'message' => $e->getMessage(),
  ]);
}
