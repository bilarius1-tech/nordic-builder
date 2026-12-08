# Handoffs (дизайн → promote)

Этот каталог хранит handoff‑контракты для двухагентного процесса:
- **Агент A (дизайн/PROTO)** создаёт/обновляет handoff.
- **Агент B (promote/блок)** использует handoff как единственный источник правды.

Правило:
- 1 прототип (protoId) → 1 handoff‑файл.

Рекомендуемый нейминг:
- `docs/handoffs/<protoId>.md`

Шаблон:
- `docs/templates/PROTO_HANDOFF_TEMPLATE.md`
