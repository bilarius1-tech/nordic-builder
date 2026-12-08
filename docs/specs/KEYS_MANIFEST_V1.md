# Keys Manifest v1

Этот документ **автогенерируется** из манифеста ключей и используется как единая справка про ключевые контракты:
- допустимые `tab/section` в schema
- зарезервированные top-level ключи schema
- канонические `override keys` (on-canvas overrides)

Источники правды:
- `scripts/keys-manifest.v1.json`
- `scripts/canonical-override-keys.json`

Как обновить:
- `npm run gen:keys-manifest-docs`

## Schema

### Allowed tabs

- `content`
- `layout`

### Allowed sections

- `background`
- `content`
- `media`
- `links`
- `other`

### Reserved top-level schema keys

- `id`
- `type`
- `style`
- `className`

## Overrides (canonical override keys)

### Canonical keys

- `kicker`
- `title`
- `subtitle`
- `body`
- `lead`
- `intro`
- `primaryButton`
- `secondaryButton`
- `itemTitle`
- `itemSubtitle`
- `itemText`
- `itemMeta`
- `itemLink`
- `itemButton`
- `itemSurface`
- `itemName`
- `itemTag`
- `mediaSurface`
- `coverCaption`
- `panel`
- `badgeSurface`
- `badgeText`
- `navTitle`
- `navLink`
- `menuTitle`
- `menuLink`
- `footerTitle`
- `footerText`
- `footerLink`
- `fieldLabel`
- `fieldInput`
- `consentText`
- `submitButton`
- `successTitle`
- `successText`

### Legacy aliases

| alias | to |
|---|---|
| `badge` | `badgeText` |
| `contentCard` | `panel` |
| `ctaButton` | `primaryButton` |
| `ctaButton1` | `primaryButton` |
| `ctaButton2` | `secondaryButton` |
| `ctaButtonText` | `primaryButton` |
| `ctaCard` | `panel` |
| `itemCard` | `itemSurface` |
| `itemCta` | `itemButton` |
| `submitButtonText` | `submitButton` |

### Discouraged keys

| key | reason |
|---|---|
| `contentCard` | Не используем 'Card' как сущность без ясной семантики. Если это контейнер — называем panel/mediaSurface/badgeSurface. |
| `ctaCard` | Не используем 'Card' как сущность без ясной семантики. Если это контейнер — называем panel/mediaSurface/badgeSurface. |
| `footerButton` | Footer CTA должен быть primaryButton/secondaryButton или отдельный семантический ключ + регистрация в registry. |

---

Generated: 2026-03-04T19:03:12.620Z
Output: `docs/specs/KEYS_MANIFEST_V1.md`
