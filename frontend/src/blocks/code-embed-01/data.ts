export const codeEmbed01Default = {
  mode: 'split',
  renderMode: 'iframe',
  runJs: true,

  // External assets (one URL per line)
  externalCssUrls: '',
  externalJsUrls: '',

  // Split mode
  html: '<div style="padding:16px">\n  <h3 style="margin:0 0 8px">Привет!</h3>\n  <p style="margin:0">Это пример HTML внутри блока “Код”.</p>\n</div>',
  css: '/* CSS */\nbody{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Inter,Arial,sans-serif;}\nh3{color:#0B1220;}\np{color:#64748B;}',
  js: "// JS\nconsole.log('NB Code Embed: hello')",

  // Optional extra slots (2/3) for organizing multiple widgets
  slot1Title: 'Вставка 1',
  slot2Title: 'Вставка 2',
  slot3Title: 'Вставка 3',

  html2: '',
  css2: '',
  js2: '',
  fullCode2: '',

  html3: '',
  css3: '',
  js3: '',
  fullCode3: '',

  // Full mode
  fullCode: '<div style="padding:16px">Вставьте полный HTML (можно со <style> и <script>)</div>',

  // Layout
  widthMode: 'auto',
  maxWidth: 1140,
  maxWidthUnit: 'px',
  align: 'center',

  // Preview/editor
  editorColumns: 1,
  editorSlotsView: 'tabs',
  editorSlotsGridColumns: 2,
  showPreviewInEditor: true,

  // Iframe specifics
  heightPx: 320,
  heightCss: '',
  sandbox: true,

  // Inline specifics
  inlineHeightMode: 'auto',
  inlineHeightCss: '',
}
