<?php

require_once dirname(__DIR__, 3) . '/server/instant_builder/lib.php';

try {
  ib_json_response(200, ib_get_definitions_payload());
} catch (Throwable $e) {
  ib_server_error('Failed to load Instant builder definitions.', [
    'message' => $e->getMessage(),
  ]);
}
