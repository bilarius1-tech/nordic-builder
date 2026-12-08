export const codeInline01Default = {
  // Always full-code mode and always inline render in exported/public site.
  mode: 'full',
  renderMode: 'inline',

  runJs: true,
  fullCode: '<div style="padding:16px;border:1px dashed #CBD5E1;border-radius:12px;font-family:system-ui">\n  <div style="font-weight:700;margin-bottom:6px">Inline-код</div>\n  <div style="color:#64748B;font-size:14px">Вставьте сюда HTML/виджет (формы, отзывы, чаты и т.д.).</div>\n</div>',

  // Editor-only
  showPreviewInEditor: true,

  // Keep compatibility with export runtime config format.
  sandbox: true,
  heightPx: 320,
  heightCss: '',
  externalCssUrls: '',
  externalJsUrls: '',
  inlineHeightMode: 'auto',
  inlineHeightCss: '',
}
