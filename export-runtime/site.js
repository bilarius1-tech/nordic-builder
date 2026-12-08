/* Nordic Builder static export runtime (file:// friendly)
   - FAQ accordions (aria-controls)
   - Pricing table mobile accordion (build panels from desktop table)
*/

(function () {
  try {
    document.documentElement && document.documentElement.setAttribute('data-nb-runtime', '1');
  } catch (_e0) {}

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function forEachNode(list, fn) {
    if (!list) return;
    if (list.forEach) return list.forEach(fn);
    Array.prototype.forEach.call(list, fn);
  }

  function by(sel, root) {
    try {
      return (root || document).querySelectorAll(sel);
    } catch (_e) {
      return [];
    }
  }

  function findByDataAttr(attr, value) {
    var v = String(value || '');
    var nodes = by('[' + attr + ']');
    for (var i = 0; i < nodes.length; i++) {
      try {
        if (nodes[i] && nodes[i].getAttribute && nodes[i].getAttribute(attr) === v) return nodes[i];
      } catch (_e) {}
    }
    return null;
  }

  function getCssVar(name) {
    try {
      return (getComputedStyle(document.documentElement).getPropertyValue(name) || '').trim();
    } catch (_e) {
      return '';
    }
  }

  function hexToRgb(hex) {
    var h = String(hex || '').trim();
    if (!h) return null;
    if (h[0] === '#') h = h.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  function rgba(hex, a) {
    var rgb = hexToRgb(hex);
    if (!rgb) return '';
    var alpha = typeof a === 'number' ? a : 1;
    return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + alpha + ')';
  }

  function getAccentColor() {
    // Most exports set one of these vars.
    return (
      getCssVar('--button-color') ||
      getCssVar('--button-bg') ||
      getCssVar('--btn-bg') ||
      '#2C5F2D'
    );
  }

  function getExportRootHref() {
    try {
      var s = document.currentScript;
      if (!s || !s.src) s = document.querySelector('script[src*="site.js"]');
      if (s && s.src) return new URL('.', s.src).toString();
    } catch (_e) {}
    try {
      return new URL('.', window.location.href).toString();
    } catch (_e2) {
      return '';
    }
  }

  var EXPORT_ROOT_HREF = getExportRootHref();

  function resolveRootHref(url) {
    var raw = String(url || '').trim();
    if (!raw) return raw;
    if (raw[0] === '#') return raw;
    if (raw.indexOf('://') >= 0) return raw;
    if (raw.slice(0, 2) === '//') return raw;
    try {
      if (raw[0] === '/') return new URL(raw.replace(/^\/+/, ''), EXPORT_ROOT_HREF).toString();
      return new URL(raw, EXPORT_ROOT_HREF).toString();
    } catch (_e) {
      return raw;
    }
  }

  function initPortableRootRelativeLinks() {
    // Convert <a href="/..."> to links relative to the exported site's root.
    // This makes the export work in file:// and when hosted from a subfolder.
    var links = document.querySelectorAll('a[href^="/"]');
    forEachNode(links, function (a) {
      var href = a.getAttribute('href');
      if (!href) return;
      if (href.slice(0, 2) === '//') return;
      // keep protocol links unchanged
      if (href.indexOf('://') >= 0) return;
      var next = resolveRootHref(href);
      if (next && next !== href) a.setAttribute('href', next);
    });
  }

  function rewriteSrcset(srcset) {
    var raw = String(srcset || '').trim();
    if (!raw) return raw;

    // Format: url [descriptor], url [descriptor]...
    // We only rewrite root-relative urls (starting with /).
    var parts = raw.split(',');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var p = String(parts[i] || '').trim();
      if (!p) continue;
      var m = p.match(/^([^\s]+)(\s+.+)?$/);
      if (!m) {
        out.push(p);
        continue;
      }
      var url = String(m[1] || '').trim();
      var desc = String(m[2] || '');
      if (url && url[0] === '/' && url.slice(0, 2) !== '//' && url.indexOf('://') < 0) {
        url = resolveRootHref(url);
      }
      out.push(String(url) + desc);
    }
    return out.join(', ');
  }

  function initPortableRootRelativeImages() {
    // Convert <img src="/..."> (and srcset) to be relative to export root.
    // Without this, images can disappear in file:// export.
    var imgs = document.querySelectorAll('img[src^="/"]');
    forEachNode(imgs, function (img) {
      var src = img.getAttribute('src');
      if (!src) return;
      if (src.slice(0, 2) === '//') return;
      if (src.indexOf('://') >= 0) return;
      var next = resolveRootHref(src);
      if (next && next !== src) img.setAttribute('src', next);
    });

    var srcsetEls = document.querySelectorAll('img[srcset], source[srcset]');
    forEachNode(srcsetEls, function (el) {
      var ss = el.getAttribute('srcset');
      if (!ss) return;
      var next = rewriteSrcset(ss);
      if (next && next !== ss) el.setAttribute('srcset', next);
    });
  }

  function initAriaControlAccordions() {
    var buttons = document.querySelectorAll('button[aria-controls]');

    function ensureChevronEl(btn) {
      if (!btn || !btn.querySelector) return null;
      var existing = btn.querySelector('[data-nb-chevron="1"]');
      if (existing) return existing;

      // Legacy chevron icon markup (fa-chevron-down / fa-chevron-up).
      var fa = btn.querySelector('.fa-chevron-down, .fa-chevron-up');
      if (!fa) return null;

      var span = document.createElement('span');
      span.setAttribute('data-nb-chevron', '1');
      span.setAttribute('aria-hidden', 'true');

      try {
        var cls = String(fa.className || '')
          .split(/\s+/)
          .filter(function (c) {
            return (
              c &&
              c !== 'fa' &&
              c !== 'fas' &&
              c !== 'far' &&
              c !== 'fab' &&
              c !== 'fa-solid' &&
              c !== 'fa-regular' &&
              c !== 'fa-brands' &&
              c.indexOf('fa-') !== 0
            );
          })
          .join(' ');
        span.className = cls || 'text-xs';
      } catch (_e) {
        span.className = 'text-xs';
      }

      var isUp = false;
      try {
        isUp = !!(fa.classList && fa.classList.contains('fa-chevron-up'));
      } catch (_e2) {}
      span.textContent = isUp ? '▴' : '▾';

      try {
        fa.parentNode && fa.parentNode.replaceChild(span, fa);
      } catch (_e3) {}

      return span;
    }

    function setChevron(btn, open) {
      var el = ensureChevronEl(btn);
      if (!el) return;
      el.textContent = open ? '▴' : '▾';
    }
    forEachNode(buttons, function (btn) {
      if (btn.__nbBound) return;

      // Menus have their own handler (`initMenus`).
      // If we bind the generic accordion toggle here, clicks will toggle twice
      // (button handler + delegated document handler) and end up closed.
      try {
        if (btn.getAttribute && btn.getAttribute('data-nb-menu-toggle')) return;
        var ariaId = btn.getAttribute && btn.getAttribute('aria-controls');
        if (ariaId && String(ariaId).indexOf('nb-menu-') === 0) return;
      } catch (_eSkip) {}

      btn.__nbBound = true;

      btn.addEventListener('click', function () {
        var id = btn.getAttribute('aria-controls');
        if (!id) return;
        var panel = document.getElementById(id);
        if (!panel) return;

        var expanded = btn.getAttribute('aria-expanded') === 'true';
        var next = !expanded;
        btn.setAttribute('aria-expanded', next ? 'true' : 'false');

        if (next) panel.classList.remove('hidden');
        else panel.classList.add('hidden');

        setChevron(btn, next);
      });
    });
  }

  function initMenus() {
    function closeAll() {
      forEachNode(by('[data-nb-menu-panel]'), function (p) {
        try {
          p.classList.add('hidden');
          p.setAttribute('aria-hidden', 'true');
        } catch (_e) {}
      });
      forEachNode(by('[data-nb-menu-toggle]'), function (b) {
        try {
          b.setAttribute('aria-expanded', 'false');
        } catch (_e) {}
      });
    }

    function resolvePanel(btn) {
      var rawId = btn && btn.getAttribute ? btn.getAttribute('data-nb-menu-toggle') || '' : '';
      var ariaId = btn && btn.getAttribute ? btn.getAttribute('aria-controls') || '' : '';
      var id = rawId || (ariaId ? String(ariaId).replace(/^nb-menu-/, '') : '') || '';

      if (id) {
        var byData = findByDataAttr('data-nb-menu-panel', id);
        if (byData) return byData;
      }
      if (ariaId) {
        var byId = document.getElementById(ariaId);
        if (byId) return byId;
      }
      if (id) {
        var byLegacy = document.getElementById('nb-menu-' + id);
        if (byLegacy) return byLegacy;
      }

      try {
        var container = btn && btn.closest ? (btn.closest('header') || btn.closest('[data-nb-menu]') || btn.parentElement) : null;
        if (container && container.querySelector) {
          var near = container.querySelector('[data-nb-menu-panel]');
          if (near) return near;
        }
      } catch (_e) {}

      return null;
    }

    function handleToggle(btn, e) {
      if (!btn) return;
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (e && e.stopPropagation) e.stopPropagation();

      var panel = resolvePanel(btn);
      if (!panel) return;

      var isOpen = !panel.classList.contains('hidden');
      closeAll();
      if (!isOpen) {
        try {
          panel.classList.remove('hidden');
          panel.setAttribute('aria-hidden', 'false');
          btn.setAttribute('aria-expanded', 'true');
        } catch (_e) {}
      }
    }

    function delegated(e) {
      var t = e && e.target;
      var btn = t && t.closest ? t.closest('[data-nb-menu-toggle], button[aria-controls^="nb-menu-"]') : null;
      if (!btn) return;
      handleToggle(btn, e);
    }

    // Use a single delegated handler to avoid double-toggles
    // (e.g. button-level + document-level, or touchstart + click).
    document.addEventListener('click', delegated);

    forEachNode(by('[data-nb-menu-toggle], button[aria-controls^="nb-menu-"]'), function (btn) {
      if (!btn || btn.__nbMenuBound) return;
      btn.__nbMenuBound = true;

      try {
        var hasData = btn.getAttribute && btn.getAttribute('data-nb-menu-toggle');
        if (!hasData && btn.getAttribute) {
          var ariaId = btn.getAttribute('aria-controls') || '';
          if (ariaId && String(ariaId).indexOf('nb-menu-') === 0) {
            var inferred = String(ariaId).replace(/^nb-menu-/, '');
            if (inferred) btn.setAttribute('data-nb-menu-toggle', inferred);
          }
        }
      } catch (_e) {}

      // No per-button click handler: delegated listener above handles it.
    });

    document.addEventListener('click', function (e) {
      var t = e && e.target;
      var btn = t && t.closest ? t.closest('[data-nb-menu-toggle], button[aria-controls^="nb-menu-"]') : null;
      if (btn) {
        if (e && e.preventDefault) e.preventDefault();
        return;
      }

      var link = t && t.closest ? t.closest('[data-nb-menu-panel] a[href]') : null;
      if (link) {
        closeAll();
        return;
      }

      var insidePanel = t && t.closest ? t.closest('[data-nb-menu-panel]') : null;
      var insideToggle = t && t.closest ? t.closest('[data-nb-menu-toggle]') : null;
      if (!insidePanel && !insideToggle) closeAll();
    });
  }

  function initPricingCalculators() {
    var roots = by('[data-nb-pricing-calc]');
    if (!roots || !roots.length) return;

    function updatePeriodUi(root) {
      if (!root) return;
      var period = String(root.getAttribute('data-period') || root.getAttribute('data-period-id') || 'oneTime');

      // Update any plan price blocks that store prices for all periods on the container.
      forEachNode(by('[data-nb-calc-plan]', root), function (planEl) {
        if (!planEl || !planEl.getAttribute) return;

        var priceText = String(planEl.getAttribute('data-price-text-' + period) || '').trim();
        var oldPriceText = String(planEl.getAttribute('data-old-price-text-' + period) || '').trim();

        // Price text
        forEachNode(by('[data-nb-calc-price-text]', planEl), function (el) {
          try {
            if (priceText) el.textContent = priceText;
          } catch (_e0) {}
        });

        // Old price text (may or may not exist depending on initial period)
        var oldEls = by('[data-nb-calc-old-price-text]', planEl);
        if (oldEls && oldEls.length) {
          forEachNode(oldEls, function (el) {
            try {
              el.textContent = oldPriceText;
              el.style.display = oldPriceText ? '' : 'none';
            } catch (_e1) {}
          });
        }
      });
    }

    function parseNumber(raw) {
      var s = String(raw == null ? '' : raw).trim();
      if (!s) return 0;
      var cleaned = s.replace(/[^0-9.,\-]/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
      var n = parseFloat(cleaned);
      return isFinite(n) ? n : 0;
    }

    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }

    function fmtMoney(n) {
      var v = Math.round(n || 0);
      try {
        return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
      } catch (_e) {
        return String(v);
      }
    }

    function setBtnActive(btn, active) {
      if (!btn) return;
      try {
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      } catch (_e) {}

      var clsOn = btn.getAttribute('data-cls-on');
      var clsOff = btn.getAttribute('data-cls-off');
      if (clsOn && clsOff) btn.className = active ? clsOn : clsOff;

      var styleOn = btn.getAttribute('data-style-on') || '';
      var styleOff = btn.getAttribute('data-style-off') || '';
      try {
        btn.style.cssText = active ? styleOn : styleOff;
      } catch (_e2) {}
    }

    function recalc(root) {
      var currency = String(root.getAttribute('data-currency') || '₽');
      var period = String(root.getAttribute('data-period') || root.getAttribute('data-period-id') || 'oneTime');
      var periodSuffix = period === 'monthly' ? '/мес' : '';

      function priceForRow(row) {
        // Prefer row-level period pricing (exported markup)
        var rowPeriod = row.getAttribute ? row.getAttribute('data-price-' + period) : '';
        if (rowPeriod) return parseNumber(rowPeriod);
        // Fallback: generic price
        var rowBase = row.getAttribute ? row.getAttribute('data-price') : '';
        if (rowBase) return parseNumber(rowBase);

        // Legacy: inner price element
        var priceEl = row.querySelector ? row.querySelector('[data-nb-calc-price]') : null;
        if (priceEl) {
          var p = priceEl.getAttribute('data-price-' + period);
          var n = parseNumber(p);
          if (!n) n = parseNumber(priceEl.textContent);
          return n;
        }

        // Exported markup: price text node may carry numeric hint
        var priceTextEl = row.querySelector ? row.querySelector('[data-nb-calc-price-text]') : null;
        if (priceTextEl) {
          var hinted = priceTextEl.getAttribute('data-price-text') || '';
          var hn = parseNumber(hinted);
          if (hn) return hn;
          return parseNumber(priceTextEl.textContent);
        }

        return 0;
      }

      var total = 0;

      forEachNode(by('[data-nb-calc-item]', root), function (row) {
        if (!row) return;
        var id = String(row.getAttribute('data-nb-calc-item') || '').trim();

        // Enabled (supports both legacy and exported markup)
        var enabledEl = row.querySelector ? row.querySelector('[data-nb-calc-enabled]') : null;
        var checkEl = null;
        if (id && row.querySelector) checkEl = row.querySelector('[data-nb-calc-check="' + id + '"]');
        if (!checkEl && row.querySelector) checkEl = row.querySelector('[data-nb-calc-check]');

        var enabled = enabledEl ? !!enabledEl.checked : checkEl ? !!checkEl.checked : true;
        if (!enabled) {
          if (id) {
            var st0 = root.querySelector ? root.querySelector('[data-nb-calc-subtotal="' + id + '"]') : null;
            if (st0) {
              try {
                st0.textContent = '0 ' + currency + periodSuffix;
              } catch (_e0) {}
            }
          }
          return;
        }

        // Qty (supports both legacy and exported markup)
        var qtyEl = null;
        if (id && row.querySelector) qtyEl = row.querySelector('[data-nb-calc-qty="' + id + '"]');
        if (!qtyEl && row.querySelector) qtyEl = row.querySelector('[data-nb-calc-qty]');
        var qty = qtyEl ? parseNumber(qtyEl.value) : 1;
        qty = clamp(qty || 0, 0, 9999);

        var basePrice = priceForRow(row);
        var lineTotal = basePrice * (qty || 1);
        total += lineTotal;

        // Update subtotal if present
        if (id) {
          var st = root.querySelector ? root.querySelector('[data-nb-calc-subtotal="' + id + '"]') : null;
          if (st) {
            try {
              st.textContent = fmtMoney(lineTotal) + ' ' + currency + periodSuffix;
            } catch (_e1) {}
          }
        }
      });

      // Update all total fields (sidebar + mobile sticky)
      var totals = root.querySelectorAll ? root.querySelectorAll('[data-nb-calc-total]') : [];
      forEachNode(totals, function (out) {
        try {
          out.textContent = fmtMoney(total) + ' ' + currency + periodSuffix;
        } catch (_e2) {}
      });

      try {
        root.setAttribute('data-nb-calc-total-value', String(total));
      } catch (_e3) {}
    }

    forEachNode(roots, function (root) {
      if (!root || root.__nbPricingCalcBound) return;
      root.__nbPricingCalcBound = true;

      // Period buttons
      forEachNode(by('[data-nb-calc-period-btn]', root), function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          var pid = String(btn.getAttribute('data-nb-calc-period-btn') || '').trim();
          if (!pid) return;
          try {
            root.setAttribute('data-period', pid);
          } catch (_e) {}

          forEachNode(by('[data-nb-calc-period-btn]', root), function (b) {
            var id = String(b.getAttribute('data-nb-calc-period-btn') || '').trim();
            setBtnActive(b, id === pid);
          });

          try {
            updatePeriodUi(root);
          } catch (_e2) {}

          recalc(root);
        });
      });

      // Inputs (legacy + exported markup)
      forEachNode(by('[data-nb-calc-qty], [data-nb-calc-enabled], [data-nb-calc-check]', root), function (el) {
        el.addEventListener('input', function () {
          recalc(root);
        });
        el.addEventListener('change', function () {
          recalc(root);
        });
      });

      // Qty buttons (exported markup)
      forEachNode(by('[data-nb-calc-inc], [data-nb-calc-dec]', root), function (btn) {
        btn.addEventListener('click', function (e) {
          try {
            e.preventDefault();
          } catch (_e) {}

          var incId = btn.getAttribute ? btn.getAttribute('data-nb-calc-inc') : null;
          var decId = btn.getAttribute ? btn.getAttribute('data-nb-calc-dec') : null;
          var id = String(incId || decId || '').trim();
          if (!id) return;

          var input = root.querySelector ? root.querySelector('[data-nb-calc-qty="' + id + '"]') : null;
          if (!input) return;

          var current = parseNumber(input.value);
          var next = current + (incId ? 1 : -1);
          next = clamp(next || 0, 0, 9999);
          try {
            input.value = String(next);
          } catch (_e2) {}

          recalc(root);
        });
      });

      // Initial
      try {
        updatePeriodUi(root);
      } catch (_e4) {}
      recalc(root);
    });
  }

  function initStairsMetalCalculators() {
    var roots = by('[data-nb-stairs-calc]');
    if (!roots || !roots.length) return;

    function parseNumber(raw) {
      var s = String(raw == null ? '' : raw).trim();
      if (!s) return 0;
      var cleaned = s.replace(/[^0-9.,\-]/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
      var n = parseFloat(cleaned);
      return isFinite(n) ? n : 0;
    }

    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }

    function fmtMoney(n) {
      var v = Math.round(n || 0);
      try {
        return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
      } catch (_e) {
        return String(v);
      }
    }

    function fmtQty(n, decimals) {
      var d = Math.max(0, Math.min(4, Math.round(decimals || 0)));
      var v = isFinite(n) ? n : 0;
      return d > 0 ? v.toFixed(d) : String(Math.round(v));
    }

    function safeText(s) {
      return String(s || '').replace(/[\r\n]+/g, ' ').trim();
    }

    function setOut(root, key, text) {
      if (!root || !root.querySelectorAll) return;
      var nodes = root.querySelectorAll('[data-nb-stairs-output="' + key + '"]');
      forEachNode(nodes, function (el) {
        try {
          el.textContent = String(text == null ? '' : text);
        } catch (_e) {}
      });
    }

    function readInput(root, key, fallback) {
      var el = root && root.querySelector ? root.querySelector('[data-nb-stairs-input="' + key + '"]') : null;
      if (el && el.value != null) {
        var n = parseNumber(el.value);
        return isFinite(n) ? n : fallback;
      }
      return fallback;
    }

    function readOpt(root, key, fallback) {
      var el = root && root.querySelector ? root.querySelector('[data-nb-stairs-option="' + key + '"]') : null;
      if (el && el.checked != null) return !!el.checked;
      return !!fallback;
    }

    function setInput(root, key, value) {
      var el = root && root.querySelector ? root.querySelector('[data-nb-stairs-input="' + key + '"]') : null;
      if (!el) return;
      try {
        el.value = String(value == null ? '' : value);
      } catch (_e) {}
    }

    function readItemToggle(root, id, fallback) {
      if (!id) return !!fallback;
      var el = root && root.querySelector ? root.querySelector('[data-nb-stairs-item-toggle="' + id + '"]') : null;
      if (el && el.checked != null) return !!el.checked;
      return !!fallback;
    }

    function readJsonAttr(root, attrName) {
      if (!root || !root.getAttribute) return null;
      var raw = String(root.getAttribute(attrName) || '').trim();
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (_e) {
        return null;
      }
    }

    function setBreakdown(root, lines) {
      if (!root || !root.querySelector) return;
      var el = root.querySelector('[data-nb-stairs-breakdown]');
      if (!el) return;
      try {
        el.textContent = String(lines || '');
      } catch (_e) {}
    }

    function recalc(root) {
      if (!root) return;

      var currency = String(root.getAttribute('data-currency') || '₽');

      var priceBase = parseNumber(root.getAttribute('data-price-base') || '0');
      var pricePerStep = parseNumber(root.getAttribute('data-price-per-step') || '0');
      var pricePerStringerMeter = parseNumber(root.getAttribute('data-price-per-stringer-meter') || '0');
      var priceRailings = parseNumber(root.getAttribute('data-price-railings') || '0');
      var pricePainting = parseNumber(root.getAttribute('data-price-painting') || '0');
      var priceInstallation = parseNumber(root.getAttribute('data-price-installation') || '0');

      var stringersCount = clamp(Math.round(parseNumber(root.getAttribute('data-stringers-count') || '2')) || 2, 1, 4);
      var rangePercent = clamp(parseNumber(root.getAttribute('data-price-range-percent') || '10'), 0, 50);

      var pricingItems = readJsonAttr(root, 'data-pricing-items');
      var hasItems = Array.isArray(pricingItems) && pricingItems.length > 0;

      var heightMm = clamp(readInput(root, 'heightMm', 2800), 200, 10000);
      var widthMm = clamp(readInput(root, 'widthMm', 900), 200, 3000);
      var treadDepthMm = clamp(readInput(root, 'treadDepthMm', 250), 150, 400);
      var targetStepHeightMm = clamp(readInput(root, 'targetStepHeightMm', 175), 120, 250);

      var steps = Math.round(heightMm / targetStepHeightMm) || 1;
      steps = clamp(steps, 3, 30);
      var stepHeightMm = heightMm / steps;
      var runMm = steps * treadDepthMm;
      var stringerLenM = Math.sqrt(heightMm * heightMm + runMm * runMm) / 1000;
      var stringersTotalLenM = stringerLenM * stringersCount;
      var heightM = heightMm / 1000;
      var widthM = widthMm / 1000;
      var runM = runMm / 1000;
      var areaM2 = runM * widthM;

      var railings = readOpt(root, 'railings', true);
      var painting = readOpt(root, 'painting', false);
      var installation = readOpt(root, 'installation', false);

      var total = 0;
      var breakdownLines = '';

      if (hasItems) {
        var outLines = [];
        for (var i = 0; i < pricingItems.length; i++) {
          var it = pricingItems[i] || {};

          var itId = String(it.id || '').trim() || 'item_' + i;
          var userToggle = it.userToggle === true;
          if (userToggle) {
            var defEnabled = it.defaultEnabled !== false;
            var enabled = readItemToggle(root, itId, defEnabled);
            if (!enabled) continue;
          }

          var req = String(it.requiresOption || '').trim();
          if (req === 'railings' && !railings) continue;
          if (req === 'painting' && !painting) continue;
          if (req === 'installation' && !installation) continue;

          var title = safeText(String(it.title || 'Позиция'));
          var basis = String(it.basis || 'fixed');
          var factor = Math.max(0, parseNumber(it.factor == null ? 1 : it.factor));
          var rounding = String(it.rounding || 'none');
          var qtyDecimals = clamp(parseNumber(it.qtyDecimals == null ? 0 : it.qtyDecimals), 0, 4);
          var unit = safeText(String(it.unit || (basis === 'fixed' ? 'шт' : '')));
          var unitPrice = Math.max(0, parseNumber(it.unitPrice == null ? 0 : it.unitPrice));

          var base = 1;
          if (basis === 'steps') base = steps;
          else if (basis === 'stringerLenM') base = stringerLenM;
          else if (basis === 'stringersTotalLenM') base = stringersTotalLenM;
          else if (basis === 'runM') base = runM;
          else if (basis === 'heightM') base = heightM;
          else if (basis === 'widthM') base = widthM;
          else if (basis === 'areaM2') base = areaM2;

          var qty = base * factor;
          if (!isFinite(qty)) qty = 0;
          if (rounding === 'ceil') qty = Math.ceil(qty);
          else if (rounding === 'round') qty = Math.round(qty);
          else if (rounding === 'floor') qty = Math.floor(qty);
          qty = Math.max(0, qty);

          var lineTotal = qty * unitPrice;
          if (!isFinite(lineTotal)) continue;
          total += lineTotal;

          var priceText = fmtMoney(lineTotal) + ' ' + currency;
          if (qty && unitPrice) {
            var qtyText = fmtQty(qty, qtyDecimals) + (unit ? ' ' + unit : '');
            outLines.push(title + ': ' + qtyText + ' × ' + fmtMoney(unitPrice) + ' = ' + priceText);
          } else {
            outLines.push(title + ': ' + priceText);
          }
        }
        breakdownLines = outLines.join('\n');
      } else {
        total = priceBase + steps * pricePerStep + stringerLenM * 2 * pricePerStringerMeter;
        if (railings) total += priceRailings;
        if (painting) total += pricePainting;
        if (installation) total += priceInstallation;
      }

      var min = Math.round(total * (1 - rangePercent / 100));
      var max = Math.round(total * (1 + rangePercent / 100));

      setOut(root, 'steps', String(steps));
      setOut(root, 'stepHeightMm', String(Math.round(stepHeightMm)) + ' мм');
      setOut(root, 'stringerLenM', String(stringerLenM.toFixed(2)) + ' м');
      setOut(root, 'heightMm', String(Math.round(heightMm)) + ' мм');
      setOut(root, 'runMm', String(Math.round(runMm)) + ' мм');
      setOut(root, 'widthMm', String(Math.round(widthMm)) + ' мм');
      setOut(root, 'priceRange', fmtMoney(min) + '–' + fmtMoney(max) + ' ' + currency);

      if (breakdownLines) setBreakdown(root, breakdownLines);

      try {
        root.setAttribute('data-nb-stairs-total', String(Math.round(total)));
      } catch (_e0) {}
    }

    forEachNode(roots, function (root) {
      if (!root || root.__nbStairsCalcBound) return;
      root.__nbStairsCalcBound = true;

      forEachNode(by('[data-nb-stairs-input], [data-nb-stairs-option], [data-nb-stairs-item-toggle]', root), function (el) {
        el.addEventListener('input', function () {
          recalc(root);
        });
        el.addEventListener('change', function () {
          recalc(root);
        });
      });

      // Optional +/- for steps: implemented by adjusting targetStepHeightMm.
      forEachNode(by('[data-nb-stairs-steps-inc], [data-nb-stairs-steps-dec]', root), function (btn) {
        btn.addEventListener('click', function (e) {
          try {
            e.preventDefault();
          } catch (_e) {}

          var heightMm = clamp(readInput(root, 'heightMm', 2800), 200, 10000);
          var targetStepHeightMm = clamp(readInput(root, 'targetStepHeightMm', 175), 120, 250);

          var steps = Math.round(heightMm / targetStepHeightMm) || 1;
          steps = clamp(steps, 3, 30);

          var inc = btn.getAttribute && btn.getAttribute('data-nb-stairs-steps-inc') != null;
          var nextSteps = clamp(steps + (inc ? 1 : -1), 3, 30);
          if (nextSteps === steps) return;

          var nextTarget = Math.round(heightMm / nextSteps) || targetStepHeightMm;
          nextTarget = clamp(nextTarget, 120, 250);

          setInput(root, 'targetStepHeightMm', nextTarget);
          recalc(root);
        });
      });

      recalc(root);
    });
  }

  function initUniversalCalculators() {
    var roots = by('[data-nb-uc]');
    if (!roots || !roots.length) return;

    function parseNumber(raw) {
      var s = String(raw == null ? '' : raw).trim();
      if (!s) return 0;
      var cleaned = s.replace(/[^0-9.,\-]/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
      var n = parseFloat(cleaned);
      return isFinite(n) ? n : 0;
    }

    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }

    function fmtMoney(n) {
      var v = Math.round(n || 0);
      try {
        return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
      } catch (_e) {
        return String(v);
      }
    }

    function fmtQty(n, decimals) {
      var d = clamp(Math.round(decimals || 0), 0, 6);
      var v = isFinite(n) ? n : 0;
      return d > 0 ? v.toFixed(d) : String(Math.round(v));
    }

    function setOut(root, key, text) {
      if (!root || !root.querySelectorAll) return;
      var nodes = root.querySelectorAll('[data-nb-uc-out="' + key + '"]');
      forEachNode(nodes, function (el) {
        try {
          el.textContent = String(text == null ? '' : text);
        } catch (_e) {}
      });
    }

    function readJsonAttr(root, attrName) {
      if (!root || !root.getAttribute) return null;
      var raw = String(root.getAttribute(attrName) || '').trim();
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (_e) {
        return null;
      }
    }

    function getInputEl(root, id) {
      return root && root.querySelector ? root.querySelector('[data-nb-uc-input="' + id + '"]') : null;
    }

    function readInputValue(root, id, type, fallback) {
      var el = getInputEl(root, id);
      if (!el) return fallback;
      if (type === 'boolean') {
        if (el.checked != null) return !!el.checked;
        return !!fallback;
      }
      var raw = el.value != null ? el.value : fallback;
      var n = parseNumber(raw);
      return isFinite(n) ? n : fallback;
    }

    function readItemToggle(root, id, fallback) {
      var el = root && root.querySelector ? root.querySelector('[data-nb-uc-item-toggle="' + id + '"]') : null;
      if (el && el.checked != null) return !!el.checked;
      return !!fallback;
    }

    // --- Mini expression parser (safe, no eval) ---
    function tokenize(src) {
      var s = String(src || '');
      var out = [];
      var i = 0;

      function isWs(c) {
        return c === ' ' || c === '\t' || c === '\n' || c === '\r';
      }
      function isDigit(c) {
        return c >= '0' && c <= '9';
      }
      function isIdStart(c) {
        return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
      }
      function isId(c) {
        return isIdStart(c) || isDigit(c);
      }

      while (i < s.length) {
        var c = s[i];
        if (isWs(c)) {
          i++;
          continue;
        }

        if (c === '(') {
          out.push({ t: 'lp' });
          i++;
          continue;
        }
        if (c === ')') {
          out.push({ t: 'rp' });
          i++;
          continue;
        }
        if (c === ',') {
          out.push({ t: 'comma' });
          i++;
          continue;
        }

        var two = s.slice(i, i + 2);
        if (two === '&&' || two === '||' || two === '==' || two === '!=' || two === '>=' || two === '<=') {
          out.push({ t: 'op', v: two });
          i += 2;
          continue;
        }

        if (c === '+' || c === '-' || c === '*' || c === '/' || c === '!' || c === '>' || c === '<') {
          out.push({ t: 'op', v: c });
          i++;
          continue;
        }

        if (isDigit(c) || (c === '.' && isDigit(s[i + 1] || ''))) {
          var j = i + 1;
          while (j < s.length && (isDigit(s[j]) || s[j] === '.')) j++;
          var raw = s.slice(i, j);
          var v = parseFloat(raw);
          out.push({ t: 'num', v: isFinite(v) ? v : 0 });
          i = j;
          continue;
        }

        if (isIdStart(c)) {
          var j2 = i + 1;
          while (j2 < s.length && isId(s[j2])) j2++;
          out.push({ t: 'id', v: s.slice(i, j2) });
          i = j2;
          continue;
        }

        i++;
      }

      return out;
    }

    function parseExpression(src) {
      var tokens = tokenize(src);
      var p = 0;

      function peek() {
        return tokens[p];
      }
      function take() {
        return tokens[p++];
      }

      function parsePrimary() {
        var t = peek();
        if (!t) return null;

        if (t.t === 'num') {
          take();
          return { k: 'num', v: t.v };
        }

        if (t.t === 'id') {
          take();
          var name = t.v;
          var next = peek();
          if (next && next.t === 'lp') {
            take();
            var args = [];
            var afterLp = peek();
            if (afterLp && afterLp.t !== 'rp') {
              while (true) {
                var a = parseOr();
                if (a) args.push(a);
                var sep = peek();
                if (sep && sep.t === 'comma') {
                  take();
                  continue;
                }
                break;
              }
            }
            var rp = peek();
            if (rp && rp.t === 'rp') take();
            return { k: 'call', fn: name, args: args };
          }
          return { k: 'var', n: name };
        }

        if (t.t === 'lp') {
          take();
          var a2 = parseOr();
          var rp2 = peek();
          if (rp2 && rp2.t === 'rp') take();
          return a2;
        }

        return null;
      }

      function parseUnary() {
        var t = peek();
        if (t && t.t === 'op' && (t.v === '!' || t.v === '-' || t.v === '+')) {
          take();
          var a = parseUnary();
          if (!a) return null;
          return { k: 'un', op: t.v, a: a };
        }
        return parsePrimary();
      }

      function parseMul() {
        var a = parseUnary();
        while (true) {
          var t = peek();
          if (!t || t.t !== 'op' || (t.v !== '*' && t.v !== '/')) break;
          take();
          var b = parseUnary();
          if (!a || !b) return a;
          a = { k: 'bin', op: t.v, a: a, b: b };
        }
        return a;
      }

      function parseAdd() {
        var a = parseMul();
        while (true) {
          var t = peek();
          if (!t || t.t !== 'op' || (t.v !== '+' && t.v !== '-')) break;
          take();
          var b = parseMul();
          if (!a || !b) return a;
          a = { k: 'bin', op: t.v, a: a, b: b };
        }
        return a;
      }

      function parseCmp() {
        var a = parseAdd();
        while (true) {
          var t = peek();
          if (!t || t.t !== 'op' || (t.v !== '>' && t.v !== '<' && t.v !== '>=' && t.v !== '<=')) break;
          take();
          var b = parseAdd();
          if (!a || !b) return a;
          a = { k: 'bin', op: t.v, a: a, b: b };
        }
        return a;
      }

      function parseEq() {
        var a = parseCmp();
        while (true) {
          var t = peek();
          if (!t || t.t !== 'op' || (t.v !== '==' && t.v !== '!=')) break;
          take();
          var b = parseCmp();
          if (!a || !b) return a;
          a = { k: 'bin', op: t.v, a: a, b: b };
        }
        return a;
      }

      function parseAnd() {
        var a = parseEq();
        while (true) {
          var t = peek();
          if (!t || t.t !== 'op' || t.v !== '&&') break;
          take();
          var b = parseEq();
          if (!a || !b) return a;
          a = { k: 'bin', op: t.v, a: a, b: b };
        }
        return a;
      }

      function parseOr() {
        var a = parseAnd();
        while (true) {
          var t = peek();
          if (!t || t.t !== 'op' || t.v !== '||') break;
          take();
          var b = parseAnd();
          if (!a || !b) return a;
          a = { k: 'bin', op: t.v, a: a, b: b };
        }
        return a;
      }

      return parseOr();
    }

    function toBool(v) {
      if (typeof v === 'boolean') return v;
      return !!v && Number(v) !== 0;
    }
    function toNumber(v) {
      if (typeof v === 'boolean') return v ? 1 : 0;
      return isFinite(v) ? v : 0;
    }

    function evalAst(ast, vars) {
      if (!ast) return 0;
      if (ast.k === 'num') return ast.v;
      if (ast.k === 'var') return vars[ast.n] != null ? vars[ast.n] : 0;
      if (ast.k === 'un') {
        var a = evalAst(ast.a, vars);
        if (ast.op === '!') return !toBool(a);
        if (ast.op === '-') return -toNumber(a);
        return toNumber(a);
      }
      if (ast.k === 'bin') {
        var a0 = evalAst(ast.a, vars);
        if (ast.op === '&&') {
          if (!toBool(a0)) return false;
          return toBool(evalAst(ast.b, vars));
        }
        if (ast.op === '||') {
          if (toBool(a0)) return true;
          return toBool(evalAst(ast.b, vars));
        }

        var av = toNumber(a0);
        var bv = toNumber(evalAst(ast.b, vars));

        if (ast.op === '+') return av + bv;
        if (ast.op === '-') return av - bv;
        if (ast.op === '*') return av * bv;
        if (ast.op === '/') return bv === 0 ? 0 : av / bv;

        if (ast.op === '>') return av > bv;
        if (ast.op === '<') return av < bv;
        if (ast.op === '>=') return av >= bv;
        if (ast.op === '<=') return av <= bv;
        if (ast.op === '==') return av === bv;
        if (ast.op === '!=') return av !== bv;

        return 0;
      }
      if (ast.k === 'call') {
        var fn = ast.fn;
        var args = [];
        for (var i = 0; i < ast.args.length; i++) args.push(evalAst(ast.args[i], vars));

        if (fn === 'min') {
          var mm = Infinity;
          for (var j = 0; j < args.length; j++) mm = Math.min(mm, toNumber(args[j]));
          return mm === Infinity ? 0 : mm;
        }
        if (fn === 'max') {
          var mx = -Infinity;
          for (var j2 = 0; j2 < args.length; j2++) mx = Math.max(mx, toNumber(args[j2]));
          return mx === -Infinity ? 0 : mx;
        }
        if (fn === 'abs') return Math.abs(toNumber(args[0]));
        if (fn === 'round') return Math.round(toNumber(args[0]));
        if (fn === 'floor') return Math.floor(toNumber(args[0]));
        if (fn === 'ceil') return Math.ceil(toNumber(args[0]));
        if (fn === 'clamp') return clamp(toNumber(args[0]), toNumber(args[1]), toNumber(args[2]));
        if (fn === 'if') return toBool(args[0]) ? toNumber(args[1]) : toNumber(args[2]);

        return 0;
      }
      return 0;
    }

    function evalBool(formula, vars, fallback) {
      var f = String(formula || '').trim();
      if (!f) return !!fallback;
      return toBool(evalAst(parseExpression(f), vars));
    }

    function evalNumber(formula, vars, fallback) {
      var f = String(formula || '').trim();
      if (!f) return fallback;
      return toNumber(evalAst(parseExpression(f), vars));
    }

    function merge(a, b) {
      var out = {};
      if (a) {
        for (var k in a) out[k] = a[k];
      }
      if (b) {
        for (var k2 in b) out[k2] = b[k2];
      }
      return out;
    }

    function recalc(root) {
      if (!root) return;

      var cfg = readJsonAttr(root, 'data-nb-uc-config') || {};
      var inputs = Array.isArray(cfg.inputs) ? cfg.inputs : [];
      var variables = Array.isArray(cfg.variables) ? cfg.variables : [];
      var items = Array.isArray(cfg.items) ? cfg.items : [];

      var currency = String(cfg.currency || '₽');
      var rangePercent = clamp(parseNumber(cfg.rangePercent != null ? cfg.rangePercent : 10), 0, 50);
      var showBreakdown = cfg.showBreakdown !== false;

      var ctx = {};
      for (var i = 0; i < inputs.length; i++) {
        var it = inputs[i] || {};
        var id = String(it.id || '').trim() || 'field_' + i;
        var t = String(it.type || 'number');
        var def = parseNumber(it.defaultValue != null ? it.defaultValue : 0);
        var v = readInputValue(root, id, t, t === 'boolean' ? def !== 0 : def);
        ctx[id] = t === 'boolean' ? (v ? 1 : 0) : parseNumber(v);

        // showIf for fields
        var showIf = String(it.showIfFormula || '').trim();
        if (showIf) {
          var isVisible = evalBool(showIf, ctx, true);
          var field = root.querySelector ? root.querySelector('[data-nb-uc-field="' + id + '"]') : null;
          if (field) {
            try {
              field.style.display = isVisible ? '' : 'none';
            } catch (_e) {}
          }
        }
      }

      var vars = {};
      for (var vi = 0; vi < variables.length; vi++) {
        var vIt = variables[vi] || {};
        var vid = String(vIt.id || '').trim() || 'v' + vi;
        var dec = clamp(parseNumber(vIt.decimals != null ? vIt.decimals : 2), 0, 6);
        var n = evalNumber(String(vIt.formula || '0'), merge(ctx, vars), 0);
        var pow = Math.pow(10, dec);
        vars[vid] = pow ? Math.round(n * pow) / pow : n;
      }

      var allVars = merge(ctx, vars);

      var total = 0;
      var lines = [];

      for (var ii = 0; ii < items.length; ii++) {
        var item = items[ii] || {};
        var itemId = String(item.id || '').trim() || 'item_' + ii;

        var enabledByFormula = evalBool(String(item.enabledFormula || ''), allVars, true);

        // show/hide user toggles in UI
        if (item.userToggle === true) {
          var wrap = root.querySelector ? root.querySelector('[data-nb-uc-item-toggle-wrap="' + itemId + '"]') : null;
          if (wrap) {
            try {
              wrap.style.display = enabledByFormula ? '' : 'none';
            } catch (_e) {}
          }
        }

        if (!enabledByFormula) continue;

        if (item.userToggle === true) {
          var defEnabled = item.defaultEnabled !== false;
          var enabled = readItemToggle(root, itemId, defEnabled);
          if (!enabled) continue;
        }

        var qty = Math.max(0, evalNumber(String(item.qtyFormula || '1'), allVars, 1));
        var qtyDecimals = clamp(parseNumber(item.qtyDecimals != null ? item.qtyDecimals : 0), 0, 6);
        var unit = String(item.unit || '');
        var unitPriceBase = Math.max(0, parseNumber(item.unitPrice != null ? item.unitPrice : 0));
        var unitPrice = Math.max(0, evalNumber(String(item.unitPriceFormula || ''), allVars, unitPriceBase));

        var lineTotal = qty * unitPrice;
        if (!isFinite(lineTotal)) continue;
        total += lineTotal;

        if (showBreakdown) {
          var title = String(item.title || 'Позиция').replace(/[\r\n]+/g, ' ').trim();
          var priceText = fmtMoney(lineTotal) + ' ' + currency;
          if (qty && unitPrice) {
            var qtyText = fmtQty(qty, qtyDecimals) + (unit ? ' ' + unit : '');
            lines.push(title + ': ' + qtyText + ' × ' + fmtMoney(unitPrice) + ' = ' + priceText);
          } else {
            lines.push(title + ': ' + priceText);
          }
        }
      }

      var min = Math.round(total * (1 - rangePercent / 100));
      var max = Math.round(total * (1 + rangePercent / 100));

      setOut(root, 'range', fmtMoney(min) + '–' + fmtMoney(max) + ' ' + currency);
      setOut(root, 'breakdown', lines.join('\n'));

      try {
        root.setAttribute('data-nb-uc-total', String(Math.round(total)));
      } catch (_e0) {}
    }

    forEachNode(roots, function (root) {
      if (!root || root.__nbUniversalCalcBound) return;
      root.__nbUniversalCalcBound = true;

      forEachNode(by('[data-nb-uc-input], [data-nb-uc-item-toggle]', root), function (el) {
        el.addEventListener('input', function () {
          recalc(root);
        });
        el.addEventListener('change', function () {
          recalc(root);
        });
      });

      recalc(root);
    });
  }

  function initProductsCatalogFilters() {
    var catalogs = by('[data-nb-catalog][data-mode]');
    if (!catalogs || !catalogs.length) return;

    function parsePrice(raw) {
      var s = String(raw || '').trim();
      if (!s) return null;
      var cleaned = s.replace(/[^0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!cleaned) return null;
      var token = String((cleaned.split(' ')[0] || '')).trim();
      if (!token) return null;
      var normalized = token.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
      var n = parseFloat(normalized);
      return isFinite(n) ? n : null;
    }

    function setChipActive(btn, active) {
      if (!btn) return;
      try {
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      } catch (_e) {}

      var clsOn = btn.getAttribute('data-cls-on');
      var clsOff = btn.getAttribute('data-cls-off');
      if (clsOn && clsOff) btn.className = active ? clsOn : clsOff;
    }

    function sortCards(cards, sortMode) {
      var mode = String(sortMode || 'none');
      if (mode === 'none') return cards;
      var list = cards.slice();
      forEachNode(list, function (c, i) {
        if (c && c.__nbOrigIdx == null) c.__nbOrigIdx = i;
      });

      function priceOf(c) {
        var pvRaw = String(c.getAttribute('data-price') || '').trim();
        var pv = pvRaw ? parseFloat(pvRaw) : NaN;
        if (isFinite(pv)) return pv;
        return parsePrice(c.getAttribute('data-price-text') || '');
      }

      function isSale(c) {
        var b = String(c.getAttribute('data-badge') || '');
        if (b === 'sale') return true;
        var old = String(c.getAttribute('data-old-price') || '').trim();
        if (old && isFinite(parseFloat(old))) return true;
        var oldText = String(c.getAttribute('data-old-price-text') || '').trim();
        return !!oldText;
      }

      function isNew(c) {
        return String(c.getAttribute('data-badge') || '') === 'new';
      }

      function isPopular(c) {
        return String(c.getAttribute('data-badge') || '') === 'popular';
      }

      list.sort(function (a, b) {
        var ai = a.__nbOrigIdx || 0;
        var bi = b.__nbOrigIdx || 0;
        if (mode === 'priceAsc' || mode === 'priceDesc') {
          var ap = priceOf(a);
          var bp = priceOf(b);
          var aHas = ap != null && isFinite(ap);
          var bHas = bp != null && isFinite(bp);
          if (aHas && bHas) return mode === 'priceAsc' ? ap - bp : bp - ap;
          if (aHas !== bHas) return aHas ? -1 : 1;
          return ai - bi;
        }
        if (mode === 'newFirst') {
          var an = isNew(a);
          var bn = isNew(b);
          if (an !== bn) return an ? -1 : 1;
          return ai - bi;
        }
        if (mode === 'popularFirst') {
          var apop = isPopular(a);
          var bpop = isPopular(b);
          if (apop !== bpop) return apop ? -1 : 1;
          return ai - bi;
        }
        if (mode === 'saleFirst') {
          var asale = isSale(a);
          var bsale = isSale(b);
          if (asale !== bsale) return asale ? -1 : 1;
          return ai - bi;
        }
        return ai - bi;
      });

      return list;
    }

    function applyAll(section, mode, value, extra) {
      var key = String(value || '');
      var q = extra && extra.query ? String(extra.query).trim().toLowerCase() : '';
      var min = extra && extra.min != null ? extra.min : null;
      var max = extra && extra.max != null ? extra.max : null;
      var badgeSet = extra && extra.badges ? extra.badges : null;
      var sortMode = extra && extra.sort ? extra.sort : 'none';
      var shown = extra && extra.shown != null ? extra.shown : null;

      var hideFeaturedInAll = false;
      try {
        hideFeaturedInAll = !!(section && section.__nbCatalogHideFeaturedInAll);
      } catch (_e0f) {
        hideFeaturedInAll = false;
      }

      var cards = section && section.querySelectorAll ? Array.prototype.slice.call(section.querySelectorAll('[data-product-card="1"], [data-nb-catalog-card]')) : [];
      if (!cards.length) return;

      // Whether search includes subtitle: stored as a hidden marker div in the catalog bar.
      var searchInSubtitle = true;
      try {
        var marker = section.querySelector ? section.querySelector('[data-nb-catalog-search-in-subtitle]') : null;
        if (marker && marker.getAttribute) searchInSubtitle = String(marker.getAttribute('data-nb-catalog-search-in-subtitle') || '1') !== '0';
      } catch (_e0) {}

      function isMatch(card) {
        var v = mode === 'badge' ? String(card.getAttribute('data-badge') || '') : String(card.getAttribute('data-format') || '');
        var ok = key === '__all__' || (key && v === key);

        if (ok && hideFeaturedInAll && key === '__all__') {
          var ft = String(card.getAttribute('data-nb-catalog-featured') || '').trim();
          // Hide category-featured cards in "All" view to avoid multiple big hero cards.
          if (ft && ft !== 'all') ok = false;
        }

        if (ok && q) {
          var t = String(card.getAttribute('data-title') || '');
          var s = String(card.getAttribute('data-subtitle') || '');
          var hay = (t + (searchInSubtitle ? (' ' + s) : '')).toLowerCase();
          if (hay.indexOf(q) === -1) ok = false;
        }

        if (ok && badgeSet) {
          var b = String(card.getAttribute('data-badge') || 'none');
          if (!badgeSet[b]) ok = false;
        }

        if (ok && (min != null || max != null)) {
          var pv = String(card.getAttribute('data-price') || '').trim();
          var n = pv ? parseFloat(pv) : NaN;
          var price = isFinite(n) ? n : parsePrice(card.getAttribute('data-price-text') || '');
          if (price == null) ok = false;
          if (ok && min != null && price < min) ok = false;
          if (ok && max != null && price > max) ok = false;
        }

        return ok;
      }

      var visible = [];
      forEachNode(cards, function (c) {
        var ok = isMatch(c);
        if (ok) visible.push(c);
      });

      visible = sortCards(visible, sortMode);

      var limit = shown != null && isFinite(shown) && shown > 0 ? shown : null;
      var visibleCount = 0;
      forEachNode(cards, function (c) {
        var isVisible = visible.indexOf(c) >= 0;
        if (isVisible) {
          visibleCount++;
          if (limit != null && visibleCount > limit) isVisible = false;
        }
        try {
          c.style.display = isVisible ? '' : 'none';
        } catch (_e) {}
      });

      try {
        section.__nbCatalogVisibleCount = limit != null ? limit : null;
      } catch (_e) {}

      var empty = section.querySelector ? section.querySelector('[data-nb-catalog-empty]') : null;
      if (empty) {
        try {
          empty.style.display = visible.length ? 'none' : '';
        } catch (_e) {}
      }

      var moreBtn = section.querySelector ? section.querySelector('[data-nb-catalog-more]') : null;
      if (moreBtn) {
        try {
          moreBtn.style.display = limit != null && visible.length > limit ? '' : 'none';
        } catch (_e) {}
      }

      // Update counters
      try {
        var countEls = section.querySelectorAll ? section.querySelectorAll('[data-nb-catalog-count-value]') : [];
        forEachNode(countEls, function (el) {
          try { el.textContent = String(visible.length); } catch (_e1) {}
        });
        var shownEls = section.querySelectorAll ? section.querySelectorAll('[data-nb-catalog-shown-value]') : [];
        var shownNow = limit != null ? Math.min(visible.length, limit) : visible.length;
        forEachNode(shownEls, function (el) {
          try { el.textContent = String(shownNow); } catch (_e2) {}
        });
      } catch (_e3) {}
    }

    forEachNode(catalogs, function (root) {
      if (!root) return;
      var section = root.closest && root.closest('section') ? root.closest('section') : root;
      if (!section || section.__nbCatalogBound) return;
      section.__nbCatalogBound = true;

      // Optional behavior: hide featured cards in "All" view (used by some catalog layouts).
      try {
        var hf = String(
          (root.getAttribute && root.getAttribute('data-nb-catalog-hide-featured-in-all')) ||
            (section.getAttribute && section.getAttribute('data-nb-catalog-hide-featured-in-all')) ||
            '0'
        );
        section.__nbCatalogHideFeaturedInAll = hf === '1';
      } catch (_eHF) {
        section.__nbCatalogHideFeaturedInAll = false;
      }

      var paginationOn = false;
      try {
        var rawPag = String(
          (section.getAttribute && section.getAttribute('data-nb-catalog-pagination')) ||
            (root.getAttribute && root.getAttribute('data-nb-catalog-pagination')) ||
            '0'
        );
        paginationOn = rawPag === '1';
      } catch (_ePag) {
        paginationOn = false;
      }

      var initialCount = 9;
      var pageSize = 9;
      try {
        initialCount = parseInt(String(root.getAttribute('data-nb-catalog-initial') || '9'), 10) || 9;
        pageSize = parseInt(String(root.getAttribute('data-nb-catalog-page-size') || '9'), 10) || 9;
        if (!isFinite(initialCount) || initialCount <= 0) initialCount = 9;
        if (!isFinite(pageSize) || pageSize <= 0) pageSize = 9;
      } catch (_ePagNums) {
        initialCount = 9;
        pageSize = 9;
      }

      // Ensure pagination starts with initial limit, otherwise the first applyAll() shows everything
      // and hides the “more” button.
      try {
        if (paginationOn && (section.__nbCatalogVisibleCount == null || !isFinite(section.__nbCatalogVisibleCount))) {
          section.__nbCatalogVisibleCount = initialCount;
        }
      } catch (_eInitShown) {}

      var mode = String(root.getAttribute('data-mode') || 'format');
      var chips = by('[data-chip="1"][data-value], [data-nb-catalog-chip]', root);
      var searchInput = root.querySelector ? root.querySelector('[data-nb-catalog-search="1"], [data-nb-catalog-search]') : null;
      var minInput = root.querySelector ? root.querySelector('[data-nb-catalog-price-min="1"], [data-nb-catalog-min]') : null;
      var maxInput = root.querySelector ? root.querySelector('[data-nb-catalog-price-max="1"], [data-nb-catalog-max]') : null;
      var sortSelect = root.querySelector ? root.querySelector('[data-nb-catalog-sort="1"], [data-nb-catalog-sort]') : null;
      var badgeBtns = by('[data-nb-catalog-badge][data-value], [data-nb-catalog-badge]', root);
      var resetBtn = root.querySelector ? root.querySelector('[data-nb-catalog-reset]') : null;
      var moreBtn = section.querySelector ? section.querySelector('[data-nb-catalog-more]') : null;
      var emptyResetBtn = section.querySelector ? section.querySelector('[data-nb-catalog-empty-reset]') : null;

      // Mobile controls toggle (static export has no React state)
      var controlsToggle = root.querySelector ? root.querySelector('[data-nb-catalog-controls-toggle="1"], [data-nb-catalog-controls-toggle]') : null;
      var controlsPanel = root.querySelector ? root.querySelector('[data-nb-catalog-panel="1"], [data-nb-catalog-panel]') : null;
      if (controlsToggle && controlsPanel && !controlsToggle.__nbCatalogPanelBound) {
        controlsToggle.__nbCatalogPanelBound = true;
        controlsToggle.addEventListener('click', function (e) {
          try { e.preventDefault(); } catch (_e) {}
          var isHidden = false;
          try { isHidden = controlsPanel.classList && controlsPanel.classList.contains('hidden'); } catch (_e2) {}
          try {
            if (controlsPanel.classList) controlsPanel.classList.toggle('hidden');
            else controlsPanel.style.display = isHidden ? '' : 'none';
          } catch (_e3) {}
          try {
            controlsToggle.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
          } catch (_e4) {}
        });
      }

      var activeValue = '__all__';
      try {
        var initActive = String(root.getAttribute('data-nb-catalog-active') || '').trim();
        if (initActive) activeValue = initActive;
      } catch (_eInitActive) {}

      // If the requested initial value is missing, fallback to __all__.
      try {
        var hasInitial = false;
        forEachNode(chips, function (b) {
          if (String(b.getAttribute('data-value') || '') === activeValue) hasInitial = true;
        });
        if (!hasInitial) activeValue = '__all__';
      } catch (_eHasInit) {
        activeValue = '__all__';
      }

      function readExtra() {
        var q = searchInput ? String(searchInput.value || '').trim() : '';
        var min = minInput ? parsePrice(minInput.value) : null;
        var max = maxInput ? parsePrice(maxInput.value) : null;
        var sortMode = sortSelect ? String(sortSelect.value || sortSelect.getAttribute('data-nb-catalog-sort-default') || 'none') : 'none';

        var badges = null;
        if (badgeBtns && badgeBtns.length) {
          badges = {};
          forEachNode(badgeBtns, function (b) {
            var key = String(b.getAttribute('data-value') || b.getAttribute('data-nb-catalog-badge') || '').trim();
            var pressed = String(b.getAttribute('aria-pressed') || '') === 'true';
            if (key) badges[key] = pressed;
          });
        }

        var shown = null;
        if (paginationOn) {
          try {
            var current = section.__nbCatalogVisibleCount;
            shown = current != null && isFinite(current) && current > 0 ? current : initialCount;
          } catch (_eShown) {
            shown = initialCount;
          }
        }

        return { query: q, min: min, max: max, badges: badges, sort: sortMode, shown: shown };
      }

      forEachNode(chips, function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          activeValue = String(btn.getAttribute('data-value') || '__all__');
          forEachNode(chips, function (b) {
            setChipActive(b, String(b.getAttribute('data-value') || '') === activeValue);
          });
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
        });
      });

      forEachNode(badgeBtns, function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          var pressed = String(btn.getAttribute('aria-pressed') || '') === 'true';
          setChipActive(btn, !pressed);
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
        });
      });

      if (searchInput) {
        searchInput.addEventListener('input', function () {
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
        });
      }
      if (minInput) {
        minInput.addEventListener('input', function () {
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
        });
      }
      if (maxInput) {
        maxInput.addEventListener('input', function () {
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
        });
      }
      if (sortSelect) {
        sortSelect.addEventListener('change', function () {
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
        });
      }

      if (moreBtn) {
        moreBtn.addEventListener('click', function (e) {
          e.preventDefault();
          var current = section.__nbCatalogVisibleCount != null ? section.__nbCatalogVisibleCount : null;
          var curShown = current != null && isFinite(current) ? current : (isFinite(initialCount) && initialCount > 0 ? initialCount : 9);
          var nextShown = curShown + (isFinite(pageSize) && pageSize > 0 ? pageSize : 9);
          var extra = readExtra();
          extra.shown = nextShown;
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, extra);
        });
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', function (e) {
          e.preventDefault();
          try {
            section.__nbCatalogVisibleCount = paginationOn ? initialCount : null;
          } catch (_e) {}
          if (searchInput) searchInput.value = '';
          if (minInput) minInput.value = '';
          if (maxInput) maxInput.value = '';
          if (sortSelect) {
            var def = String(sortSelect.getAttribute('data-nb-catalog-sort-default') || 'none');
            sortSelect.value = def || 'none';
          }
          forEachNode(badgeBtns, function (b) {
            setChipActive(b, false);
          });
          activeValue = '__all__';
          forEachNode(chips, function (b) {
            setChipActive(b, String(b.getAttribute('data-value') || '') === '__all__');
          });
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
        });
      }

      if (emptyResetBtn) {
        emptyResetBtn.addEventListener('click', function (e) {
          e.preventDefault();
          if (resetBtn) {
            try {
              resetBtn.click();
              return;
            } catch (_e) {}
          }
          // Fallback: same as reset, but minimal
          try { section.__nbCatalogVisibleCount = paginationOn ? initialCount : null; } catch (_e2) {}
          if (searchInput) searchInput.value = '';
          if (minInput) minInput.value = '';
          if (maxInput) maxInput.value = '';
          forEachNode(badgeBtns, function (b) { setChipActive(b, false); });
          activeValue = '__all__';
          forEachNode(chips, function (b) { setChipActive(b, String(b.getAttribute('data-value') || '') === '__all__'); });
          applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
        });
      }

      // initial state
      forEachNode(chips, function (b) {
        setChipActive(b, String(b.getAttribute('data-value') || '') === activeValue);
      });

      applyAll(section, mode === 'badge' ? 'badge' : 'format', activeValue, readExtra());
    });
  }

  function initContactsOffices() {
    var blocks = by('[data-nb-contacts="block"]');
    if (!blocks || !blocks.length) return;

    function textOrEmpty(v) { return String(v == null ? '' : v).trim(); }

    function updateBlockFromOffice(block, btn) {
      if (!block || !btn) return;

      var accent = '';
      try { accent = String(block.getAttribute('data-nb-contacts-accent') || '').trim(); } catch (_e0) {}

      // Toggle active button visuals
      var allBtns = by('[data-nb-office-id]', block);
      var activeCls = '';
      var inactiveCls = '';
      forEachNode(allBtns, function (b) {
        if (!b || !b.className) return;
        var isActive = String(b.getAttribute('data-nb-office-active') || '') === 'true';
        if (isActive && !activeCls) activeCls = b.className;
        if (!isActive && !inactiveCls) inactiveCls = b.className;
      });

      forEachNode(allBtns, function (b) {
        var isTarget = b === btn;
        try {
          if (isTarget) b.setAttribute('data-nb-office-active', 'true');
          else b.removeAttribute('data-nb-office-active');
        } catch (_e1) {}
        if (activeCls && inactiveCls) {
          try { b.className = isTarget ? activeCls : inactiveCls; } catch (_e2) {}
        }
        try { b.style.borderColor = isTarget && accent ? accent : ''; } catch (_e3) {}
      });

      function setField(key, value) {
        var els = by('[data-nb-contacts-field="' + key + '"]', block);
        forEachNode(els, function (el) {
          try { el.textContent = value || ''; } catch (_e4) {}
        });
        var hrefEls = by('[data-nb-contacts-href="' + key + '"]', block);
        forEachNode(hrefEls, function (el) {
          if (!el || !el.setAttribute) return;
          var href = '';
          if (key === 'phone') {
            href = value ? ('tel:' + String(value).replace(/\s+/g, '')) : '';
          } else if (key === 'email') {
            href = value ? ('mailto:' + value) : '';
          }
          try { if (href) el.setAttribute('href', href); } catch (_e5) {}
        });
      }

      setField('address', textOrEmpty(btn.getAttribute('data-nb-office-address')));
      setField('note', textOrEmpty(btn.getAttribute('data-nb-office-note')));
      setField('phone', textOrEmpty(btn.getAttribute('data-nb-office-phone')));
      setField('email', textOrEmpty(btn.getAttribute('data-nb-office-email')));
      setField('hours', textOrEmpty(btn.getAttribute('data-nb-office-hours')));

      // Update map iframe + open link
      var iframe = block.querySelector ? block.querySelector('[data-nb-contacts-map="iframe"]') : null;
      var open = block.querySelector ? block.querySelector('[data-nb-contacts-map="open"]') : null;
      var mapSrc = textOrEmpty(btn.getAttribute('data-nb-office-map'));
      var openHref = textOrEmpty(btn.getAttribute('data-nb-office-open'));
      if (iframe && mapSrc) {
        try { iframe.setAttribute('src', mapSrc); } catch (_e6) {}
      }
      if (open) {
        try {
          if (openHref) {
            open.setAttribute('href', openHref);
            open.style.display = '';
          } else {
            open.style.display = 'none';
          }
        } catch (_e7) {}
      }

      // Update CTA link
      var cta = block.querySelector ? block.querySelector('[data-nb-contacts-cta="link"]') : null;
      if (cta) {
        var linkHref = textOrEmpty(btn.getAttribute('data-nb-office-link'));
        var linkTarget = textOrEmpty(btn.getAttribute('data-nb-office-link-target'));
        var linkLabel = textOrEmpty(btn.getAttribute('data-nb-office-link-label'));
        try {
          if (linkHref) {
            cta.setAttribute('href', linkHref);
            if (linkTarget) cta.setAttribute('target', linkTarget);
            cta.style.display = '';
          } else {
            cta.style.display = 'none';
          }
        } catch (_e8) {}
        if (linkLabel) {
          forEachNode(by('[data-nb-contacts-field="ctaLabel"]', cta), function (el) {
            try { el.textContent = linkLabel; } catch (_e9) {}
          });
        }
      }
    }

    forEachNode(blocks, function (block) {
      if (!block || block.__nbContactsBound) return;
      block.__nbContactsBound = true;

      // Bind buttons
      forEachNode(by('[data-nb-office-id]', block), function (btn) {
        if (!btn || btn.__nbOfficeBound) return;
        btn.__nbOfficeBound = true;
        btn.addEventListener('click', function (e) {
          try { e.preventDefault(); } catch (_e) {}
          updateBlockFromOffice(block, btn);
        });
      });

      // Ensure initial active office updates dependent fields (in case initial markup diverged)
      try {
        var initial = block.querySelector ? block.querySelector('[data-nb-office-id][data-nb-office-active="true"]') : null;
        if (!initial) initial = block.querySelector ? block.querySelector('[data-nb-office-id]') : null;
        if (initial) updateBlockFromOffice(block, initial);
      } catch (_e2) {}
    });
  }

  function initArticleToc01() {
    var blocks = by('.nb-page-article-toc-01');
    if (!blocks || !blocks.length) return;

    function setBtnActive(btn, active, clsOn, clsOff) {
      if (!btn) return;
      try { btn.className = active ? clsOn : clsOff; } catch (_e) {}
    }

    forEachNode(blocks, function (block) {
      if (!block || block.__nbArticleTocBound) return;
      block.__nbArticleTocBound = true;

      var btns = by('[data-toc-id]', block);
      if (!btns || !btns.length) return;

      var clsOn = '';
      var clsOff = '';
      forEachNode(btns, function (b) {
        var cn = String(b.className || '');
        if (!cn) return;
        if (!clsOn && cn.indexOf('bg-snow') >= 0 && cn.indexOf('text-night') >= 0) clsOn = cn;
        if (!clsOff && (cn.indexOf('text-slate') >= 0 || cn.indexOf('hover:bg-snow') >= 0)) clsOff = cn;
      });
      if (!clsOn) clsOn = String(btns[0].className || '');
      if (!clsOff) clsOff = String(btns[0].className || '');

      function activate(id) {
        if (!id) return;
        forEachNode(btns, function (b) {
          var bid = String(b.getAttribute('data-toc-id') || '').trim();
          setBtnActive(b, bid === id, clsOn, clsOff);
        });
        try {
          var list = btns[0] && btns[0].parentElement ? btns[0].parentElement : null;
          var activeBtn = block.querySelector('[data-toc-id="' + id.replace(/"/g, '') + '"]');
          if (list && activeBtn && activeBtn.scrollIntoView) activeBtn.scrollIntoView({ block: 'nearest' });
        } catch (_e2) {}
      }

      function scrollToId(id) {
        var target = document.getElementById(id);
        if (!target) return;
        try {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (_e) {
          try { target.scrollIntoView(true); } catch (_e2) {}
        }
        try {
          if (history && history.pushState) history.pushState(null, '', '#' + encodeURIComponent(id));
          else location.hash = '#' + id;
        } catch (_e3) {}
      }

      forEachNode(btns, function (btn) {
        if (btn.__nbTocBtnBound) return;
        btn.__nbTocBtnBound = true;
        btn.addEventListener('click', function (e) {
          try { e.preventDefault(); } catch (_e) {}
          var id = String(btn.getAttribute('data-toc-id') || '').trim();
          if (!id) return;
          activate(id);
          scrollToId(id);
        });
      });

      // Observe headings to update active state
      try {
        if ('IntersectionObserver' in window) {
          var headings = [];
          forEachNode(btns, function (b) {
            var id = String(b.getAttribute('data-toc-id') || '').trim();
            if (!id) return;
            var el = document.getElementById(id);
            if (el) headings.push(el);
          });
          if (headings.length) {
            var io = new IntersectionObserver(function (entries) {
              var best = null;
              forEachNode(entries, function (en) {
                if (en && en.isIntersecting) best = en;
              });
              if (best && best.target && best.target.id) activate(best.target.id);
            }, { root: null, rootMargin: '-15% 0px -70% 0px', threshold: [0, 1] });
            forEachNode(headings, function (h) { try { io.observe(h); } catch (_e4) {} });
          }
        }
      } catch (_e5) {}

      // Initial active
      try {
        var firstId = String(btns[0].getAttribute('data-toc-id') || '').trim();
        if (firstId) activate(firstId);
      } catch (_e6) {}
    });
  }

  function initProductCardGalleries() {
    var activeTokens = ['border-black/30', 'ring-2', 'ring-black/10'];
    var inactiveTokens = ['border-black/10', 'hover:border-black/25'];

    function setThumbActive(btn, isActive) {
      if (!btn || !btn.classList) return;
      function add(xs) {
        forEachNode(xs, function (c) {
          try {
            btn.classList.add(c);
          } catch (_e) {}
        });
      }
      function remove(xs) {
        forEachNode(xs, function (c) {
          try {
            btn.classList.remove(c);
          } catch (_e) {}
        });
      }
      if (isActive) {
        remove(inactiveTokens);
        add(activeTokens);
        try {
          btn.setAttribute('aria-current', 'true');
        } catch (_e) {}
      } else {
        remove(activeTokens);
        add(inactiveTokens);
        try {
          btn.setAttribute('aria-current', 'false');
        } catch (_e2) {}
      }
    }

    function delegated(e) {
      var t = e && e.target;
      var btn = t && t.closest ? t.closest('[data-nb-product-thumb]') : null;
      if (!btn) return;

      var gallery = btn.closest ? btn.closest('[data-nb-product-gallery]') : null;
      if (!gallery) return;

      if (e && e.preventDefault) e.preventDefault();
      if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (e && e.stopPropagation) e.stopPropagation();

      var idxRaw = (btn.getAttribute && (btn.getAttribute('data-nb-product-thumb-index') || btn.getAttribute('data-nb-lightbox-index'))) || '0';
      var index = parseInt(String(idxRaw || '0'), 10) || 0;

      var src = (btn.getAttribute && (btn.getAttribute('data-nb-product-thumb-src') || btn.getAttribute('data-nb-lightbox-src'))) || '';
      var alt = (btn.getAttribute && (btn.getAttribute('data-nb-product-thumb-alt') || btn.getAttribute('data-nb-lightbox-caption'))) || '';

      var mainImg = gallery.querySelector ? gallery.querySelector('[data-nb-product-main-img]') : null;
      if (mainImg && src) {
        try {
          mainImg.setAttribute('src', String(src));
        } catch (_e) {}
        try {
          mainImg.src = String(src);
        } catch (_e2) {}
      }
      if (mainImg) {
        var nextAlt = String(alt || '');
        try {
          mainImg.setAttribute('alt', nextAlt);
        } catch (_e3) {}
        try {
          mainImg.alt = nextAlt;
        } catch (_e4) {}
        try {
          mainImg.setAttribute('data-nb-lightbox-index', String(index));
        } catch (_e5) {}
      }

      var caption = gallery.querySelector ? gallery.querySelector('[data-nb-product-main-caption]') : null;
      if (caption) {
        try {
          caption.textContent = String(alt || '');
          caption.style.display = alt ? '' : 'none';
        } catch (_e) {}
      }

      var thumbs = by('[data-nb-product-thumb]', gallery);
      forEachNode(thumbs, function (b) {
        setThumbActive(b, b === btn);
      });
    }

    document.addEventListener('click', delegated);
    document.addEventListener('touchstart', delegated, { passive: false });
  }

  function initSliders() {
    var sliders = document.querySelectorAll('[data-nb-slider="1"]');
    if (!sliders || !sliders.length) return;

    function parseIntSafe(v, fallback) {
      var n = parseInt(String(v || ''), 10);
      return isFinite(n) ? n : fallback;
    }

    function clamp(n, min, max) {
      if (!isFinite(n)) return min;
      return Math.max(min, Math.min(max, n));
    }

    function closestSlider(el) {
      var cur = el;
      while (cur && cur !== document.body) {
        if (cur.getAttribute && cur.getAttribute('data-nb-slider') === '1') return cur;
        cur = cur.parentNode;
      }
      return null;
    }

    function getSlides(root) {
      return Array.prototype.slice.call(root.querySelectorAll('[data-nb-slide="1"]'));
    }

    function setActiveEditorial(root, slides, idx) {
      for (var i = 0; i < slides.length; i++) {
        slides[i].style.display = i === idx ? '' : 'none';
      }
    }

    function ensureFadeStage(root, slides, idx, transitionMs, transitionEasing) {
      var stage = getStage(root);
      if (!stage) return null;

      if (!stage.__nbFadeStageBound) {
        stage.__nbFadeStageBound = true;
        try {
          stage.style.position = 'relative';
        } catch (_e0) {}

        for (var i = 0; i < slides.length; i++) {
          var s = slides[i];
          try {
            s.style.display = '';
          } catch (_e1) {}
          s.style.position = 'absolute';
          s.style.left = '0';
          s.style.top = '0';
          s.style.right = '0';
          s.style.bottom = '0';
          s.style.willChange = 'opacity';
        }
      }

      // Apply/update transition each render (allows per-block configuration)
      var t = transitionMs > 0 ? 'opacity ' + transitionMs + 'ms ' + transitionEasing : '';
      for (var j = 0; j < slides.length; j++) {
        try {
          slides[j].style.transition = t;
        } catch (_e2) {}
      }

      return stage;
    }

    function setActiveFade(slides, idx) {
      for (var i = 0; i < slides.length; i++) {
        var isActive = i === idx;
        slides[i].style.opacity = isActive ? '1' : '0';
        slides[i].style.pointerEvents = isActive ? 'auto' : 'none';
        slides[i].style.zIndex = isActive ? '2' : '1';
      }
    }

    function setKenBurnsPlay(slides, idx, paused) {
      for (var i = 0; i < slides.length; i++) {
        var img = null;
        try {
          img = slides[i].querySelector && slides[i].querySelector('[data-nb-kb-img="1"]');
        } catch (_e) {
          img = null;
        }
        if (!img) continue;
        try {
          img.style.animationPlayState = i === idx && !paused ? 'running' : 'paused';
        } catch (_e2) {}
      }
    }

    function setTimelineHandlePos(root, idx, total) {
      var handle = null;
      try {
        handle = root.querySelector && root.querySelector('[data-nb-timeline-handle="1"]');
      } catch (_e) {
        handle = null;
      }
      if (!handle) return;
      var pct = total > 1 ? clamp(idx / (total - 1), 0, 1) : 0;
      try {
        handle.style.left = (pct * 100).toFixed(4) + '%';
      } catch (_e2) {}
    }

    function setActiveDeck(root, slides, idx, depth) {
      var d = clamp(parseIntSafe(depth, 3), 1, 5);

      for (var i = 0; i < slides.length; i++) {
        var offset = i - idx;
        if (offset < 0 || offset >= d) {
          slides[i].style.display = 'none';
          slides[i].style.transform = '';
          slides[i].style.opacity = '';
          continue;
        }

        slides[i].style.display = '';
        slides[i].style.opacity = offset === 0 ? '1' : '0.98';
        slides[i].style.transform = 'translateY(' + (offset * 14) + 'px) scale(' + (1 - offset * 0.03) + ')';
        slides[i].style.zIndex = String(100 - offset);
      }
    }

    function getStage(root) {
      try {
        var stage = root.querySelector && root.querySelector('[data-nb-slider-stage="1"]');
        if (stage) return stage;
      } catch (_e0) {}
      // fallback: first element child
      var n = root.firstChild;
      while (n) {
        if (n.nodeType === 1) return n;
        n = n.nextSibling;
      }
      return null;
    }

    function setFilmNotes(slides, idx) {
      for (var i = 0; i < slides.length; i++) {
        var note = null;
        try {
          note = slides[i].querySelector && slides[i].querySelector('[data-nb-film-note="1"]');
        } catch (_e) {}
        if (!note) continue;
        try {
          note.style.backgroundSize = '0% var(--nb-film-note-h, 1.15em)';
        } catch (_e2) {}
      }
      try {
        var activeNote = slides[idx].querySelector && slides[idx].querySelector('[data-nb-film-note="1"]');
        if (activeNote) {
          requestAnimationFrame(function () {
            try {
              activeNote.style.backgroundSize = '100% var(--nb-film-note-h, 1.15em)';
            } catch (_e3) {}
          });
        }
      } catch (_e4) {}
    }

    function clipForDir(dir, phase) {
      // phase: 'start' | 'end'
      var d = String(dir || 'left');
      var end = 'inset(0 0 0 0)';
      if (phase === 'end') return end;
      if (d === 'right') return 'inset(0 0 0 100%)';
      if (d === 'top') return 'inset(100% 0 0 0)';
      if (d === 'bottom') return 'inset(0 0 100% 0)';
      return 'inset(0 100% 0 0)';
    }

    function ensureFocusable(root) {
      if (!root.hasAttribute('tabindex')) root.setAttribute('tabindex', '0');
    }

    function getScrollContainer(root) {
      // Find nearest scrollable parent (overflow-y auto/scroll) for scroll-driven sliders.
      // Fallback to window.
      try {
        var cur = root && root.parentElement;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          var st = null;
          try {
            st = window.getComputedStyle ? getComputedStyle(cur) : null;
          } catch (_e) {
            st = null;
          }
          var oy = st ? String(st.overflowY || '') : '';
          var isScroll = oy === 'auto' || oy === 'scroll' || oy === 'overlay';
          if (isScroll) {
            try {
              if (cur.scrollHeight > cur.clientHeight + 2) return cur;
            } catch (_e2) {
              return cur;
            }
          }
          cur = cur.parentElement;
        }
      } catch (_e3) {}
      return window;
    }

    function getScrollState(container, root) {
      // Returns { y, viewH, startY, endY, denom }
      var rect = root.getBoundingClientRect();
      if (container === window) {
        var viewH = window.innerHeight || document.documentElement.clientHeight || 0;
        var docY = window.scrollY || document.documentElement.scrollTop || 0;
        var startY = docY + rect.top;
        var endY = startY + rect.height - viewH;
        var denom = Math.max(1, endY - startY);
        return { y: docY, viewH: viewH, startY: startY, endY: endY, denom: denom, rect: rect };
      }

      var cRect = container.getBoundingClientRect();
      var y = 0;
      try {
        y = container.scrollTop || 0;
      } catch (_e0) {
        y = 0;
      }
      var cViewH = 0;
      try {
        cViewH = container.clientHeight || 0;
      } catch (_e1) {
        cViewH = 0;
      }
      var start = y + (rect.top - cRect.top);
      var end = start + rect.height - cViewH;
      var d = Math.max(1, end - start);
      return { y: y, viewH: cViewH, startY: start, endY: end, denom: d, rect: rect, containerRect: cRect };
    }

    function getClosestIndexFromScroll(track, slides) {
      if (!track || !slides.length) return 0;
      var rect = track.getBoundingClientRect();
      var center = rect.left + rect.width / 2;
      var bestIdx = 0;
      var bestDist = Infinity;
      for (var i = 0; i < slides.length; i++) {
        var r = slides[i].getBoundingClientRect();
        var c = r.left + r.width / 2;
        var dist = Math.abs(c - center);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    function applyCoverflowTransforms(track, slides, activeIdx) {
      if (!track || !slides.length) return;
      var rect = track.getBoundingClientRect();
      var center = rect.left + rect.width / 2;
      for (var i = 0; i < slides.length; i++) {
        var r = slides[i].getBoundingClientRect();
        var c = r.left + r.width / 2;
        var dx = (c - center) / Math.max(1, rect.width / 2);
        dx = Math.max(-1, Math.min(1, dx));
        var abs = Math.abs(dx);
        var scale = 1 - abs * 0.12;
        var rot = dx * 18;
        var ty = abs * 6;
        slides[i].style.transform = 'perspective(900px) translateY(' + ty + 'px) rotateY(' + rot + 'deg) scale(' + scale + ')';
        slides[i].style.transformOrigin = '50% 50%';
        slides[i].style.zIndex = String(100 - Math.round(abs * 20));
        // transition values can be overridden per-slider
        slides[i].style.transition = slides[i].__nbSliderCoverflowTransition || 'transform 220ms ease-out';
        slides[i].style.willChange = 'transform';
      }
    }

    function scrollToIndex(track, slides, idx) {
      if (!track || !slides.length) return;
      var el = slides[idx];
      if (!el) return;
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      } catch (_e) {
        // fallback
        el.scrollIntoView();
      }
    }

    sliders.forEach(function (root) {
      if (root.__nbSliderBound) return;
      root.__nbSliderBound = true;

      var kind = String(root.getAttribute('data-nb-slider-kind') || 'editorial');
      var loop = String(root.getAttribute('data-nb-slider-loop') || '1') !== '0';
      var infinite = String(root.getAttribute('data-nb-slider-infinite') || '0') === '1';
      var keyboardEnabled = String(root.getAttribute('data-nb-slider-keyboard') || '1') !== '0';
      var swipeEnabled = String(root.getAttribute('data-nb-slider-swipe') || '1') !== '0';
      var wheelEnabled = String(root.getAttribute('data-nb-slider-wheel') || '0') === '1';

      var transitionMs = clamp(parseIntSafe(root.getAttribute('data-nb-slider-transition-ms') || '0', 0), 0, 2000);
      var transitionEasing = String(root.getAttribute('data-nb-slider-transition-easing') || 'ease-out');

      var navStyle = String(root.getAttribute('data-nb-slider-nav') || 'dots');
      var showCounter = String(root.getAttribute('data-nb-slider-counter') || '0') === '1';
      var showProgress = String(root.getAttribute('data-nb-slider-progress') || '0') === '1';

      var autoplay = String(root.getAttribute('data-nb-slider-autoplay') || '0') === '1';
      var autoplayMs = clamp(parseIntSafe(root.getAttribute('data-nb-slider-autoplay-ms') || '5000', 5000), 1200, 60000);
      var pauseOnHover = String(root.getAttribute('data-nb-slider-pause-hover') || '1') !== '0';

      var dragEnabled = String(root.getAttribute('data-nb-slider-drag') || '0') !== '0';
      var inertiaEnabled = String(root.getAttribute('data-nb-slider-inertia') || '0') !== '0';
      var snapEnabled = String(root.getAttribute('data-nb-slider-snap') || '0') !== '0';

      var depth = parseIntSafe(root.getAttribute('data-nb-slider-depth') || '3', 3);
      var slides = getSlides(root);
      if (!slides.length) return;

      ensureFocusable(root);

      var active = clamp(parseIntSafe(root.getAttribute('data-nb-slider-initial') || '0', 0), 0, slides.length - 1);

      var track = root.querySelector('[data-nb-slider-track="1"]');

      // Counter / progress elements
      var counterEls = showCounter ? root.querySelectorAll('[data-nb-slider-counter]') : null;
      var progressEls = showProgress ? root.querySelectorAll('[data-nb-slider-progress]') : null;

      function setCounter() {
        if (!counterEls || !counterEls.length) return;
        var text = String(active + 1) + ' / ' + String(slides.length);
        for (var i = 0; i < counterEls.length; i++) {
          counterEls[i].textContent = text;
        }
      }

      function setProgress(pct) {
        if (!progressEls || !progressEls.length) return;
        var p = clamp(pct, 0, 1);
        var w = (p * 100).toFixed(2) + '%';
        for (var i = 0; i < progressEls.length; i++) {
          progressEls[i].style.width = w;
        }
      }

      function setNavActive() {
        var btns = root.querySelectorAll('[data-nb-slider-goto]');
        if (!btns || !btns.length) return;
        for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          var idx = parseIntSafe(b.getAttribute('data-nb-slider-goto'), 0);
          var isActive = idx === active;
          try {
            if (isActive) b.setAttribute('aria-current', 'true');
            else b.removeAttribute('aria-current');
          } catch (_e) {}

          // Light styling without relying on Tailwind runtime
          if (navStyle === 'thumbs') {
            b.style.opacity = isActive ? '1' : '0.65';
            b.style.transform = isActive ? 'scale(1.02)' : '';
            b.style.boxShadow = isActive ? '0 0 0 2px rgba(0,0,0,0.25)' : '';
          } else {
            // dots: respect existing base color (light vs dark)
            if (b.__nbDotIsLight == null) {
              try {
                var bg = (getComputedStyle(b).backgroundColor || '').toString();
                var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
                if (m) {
                  var r = parseInt(m[1], 10);
                  var g = parseInt(m[2], 10);
                  var bb = parseInt(m[3], 10);
                  b.__nbDotIsLight = r > 200 && g > 200 && bb > 200;
                } else {
                  b.__nbDotIsLight = false;
                }
              } catch (_e2) {
                b.__nbDotIsLight = false;
              }
            }
            b.style.backgroundColor = isActive ? (b.__nbDotIsLight ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.45)') : '';
          }
        }
      }

      var autoTimer = 0;
      var autoRaf = 0;
      var lastAutoTick = Date.now();
      var pausedByHover = false;
      var pausedByFocus = false;

      function stopAutoRaf() {
        if (!autoRaf) return;
        try {
          cancelAnimationFrame(autoRaf);
        } catch (_e) {}
        autoRaf = 0;
      }

      function startAutoRaf() {
        stopAutoRaf();
        if (!autoplay) return;
        if (!showProgress) return;
        if (slides.length < 2) return;
        lastAutoTick = Date.now();
        setProgress(0);
        var tick = function () {
          autoRaf = requestAnimationFrame(tick);
          if (pausedByHover || pausedByFocus) return;
          var dt = Date.now() - lastAutoTick;
          setProgress(dt / autoplayMs);
        };
        autoRaf = requestAnimationFrame(tick);
      }

      function stopAuto() {
        if (autoTimer) {
          try {
            clearInterval(autoTimer);
          } catch (_e) {}
          autoTimer = 0;
        }
      }

      function startAuto() {
        stopAuto();
        if (!autoplay) return;
        if (slides.length < 2) return;
        autoTimer = setInterval(function () {
          next();
        }, autoplayMs);
      }

      function render() {
        if (kind === 'deck') {
          setActiveDeck(root, slides, active, depth);
          // apply transitions
          if (transitionMs > 0) {
            for (var i = 0; i < slides.length; i++) {
              slides[i].style.transition = 'transform ' + transitionMs + 'ms ' + transitionEasing + ', opacity ' + transitionMs + 'ms ' + transitionEasing;
            }
          }
          setCounter();
          setNavActive();
          return;
        }
        if (kind === 'kenburns' || kind === 'linked' || kind === 'timeline') {
          var tMs = transitionMs > 0 ? transitionMs : 260;
          ensureFadeStage(root, slides, active, tMs, transitionEasing);
          setActiveFade(slides, active);
          if (kind === 'kenburns') setKenBurnsPlay(slides, active, pausedByHover || pausedByFocus);
          if (kind === 'timeline') setTimelineHandlePos(root, active, slides.length);
          setCounter();
          setNavActive();
          return;
        }
        if (kind === 'scroll') {
          var wantsFade = String(root.getAttribute('data-nb-slider-fade') || '0') === '1';
          if (wantsFade && transitionMs > 0) {
            ensureFadeStage(root, slides, active, transitionMs, transitionEasing);
            setActiveFade(slides, active);
          } else if (wantsFade) {
            // if exporter marked fade but transitionMs==0, use a small default
            ensureFadeStage(root, slides, active, 260, 'ease-out');
            setActiveFade(slides, active);
          } else {
            setActiveEditorial(root, slides, active);
          }
          setCounter();
          setNavActive();
          return;
        }
        if (kind === 'filmstrip') {
          var wantsFade2 = String(root.getAttribute('data-nb-slider-fade') || '0') === '1';
          if (wantsFade2 && transitionMs > 0) {
            ensureFadeStage(root, slides, active, transitionMs, transitionEasing);
            setActiveFade(slides, active);
          } else if (wantsFade2) {
            ensureFadeStage(root, slides, active, 260, 'ease-out');
            setActiveFade(slides, active);
          } else {
            setActiveEditorial(root, slides, active);
          }
          setFilmNotes(slides, active);
          setCounter();
          setNavActive();
          return;
        }
        if (kind === 'splitreveal') {
          var stageSR = getStage(root);
          var dir = root.getAttribute('data-nb-slider-reveal-dir') || 'left';
          var startClip = clipForDir(dir, 'start');
          var endClip = clipForDir(dir, 'end');

          if (stageSR && !stageSR.__nbSplitStageBound) {
            stageSR.__nbSplitStageBound = true;
            try {
              stageSR.style.position = 'relative';
            } catch (_e0) {}
            for (var si = 0; si < slides.length; si++) {
              var sl = slides[si];
              sl.style.display = '';
              sl.style.position = 'absolute';
              sl.style.left = '0';
              sl.style.top = '0';
              sl.style.right = '0';
              sl.style.opacity = si === active ? '1' : '0';
              sl.style.pointerEvents = si === active ? 'auto' : 'none';
              sl.style.clipPath = endClip;
              sl.style.willChange = 'clip-path, opacity';
            }
          }

          if (!stageSR) {
            setActiveEditorial(root, slides, active);
          } else {
            // keep stage height stable
            try {
              stageSR.style.height = slides[active].offsetHeight + 'px';
            } catch (_e2) {}

            for (var si2 = 0; si2 < slides.length; si2++) {
              var s2 = slides[si2];
              s2.style.opacity = si2 === active ? '1' : '0';
              s2.style.pointerEvents = si2 === active ? 'auto' : 'none';
              s2.style.transition = transitionMs > 0 ? 'clip-path ' + transitionMs + 'ms ' + transitionEasing + ', opacity ' + transitionMs + 'ms ' + transitionEasing : '';
              if (si2 !== active) s2.style.clipPath = endClip;
            }

            if (root.__nbSplitLast == null || root.__nbSplitLast !== active) {
              root.__nbSplitLast = active;
              try {
                var cur = slides[active];
                cur.style.clipPath = startClip;
                requestAnimationFrame(function () {
                  try {
                    cur.style.clipPath = endClip;
                  } catch (_e3) {}
                });
              } catch (_e4) {}
            }
          }

          setCounter();
          setNavActive();
          return;
        }
        if (kind === 'coverflow') {
          // coverflow: rely on track scroll; if no track - fallback to editorial
          if (!track) {
            setActiveEditorial(root, slides, active);
            return;
          }
          scrollToIndex(track, slides, active);
          // apply transition
          for (var i = 0; i < slides.length; i++) {
            slides[i].__nbSliderCoverflowTransition = transitionMs > 0 ? 'transform ' + transitionMs + 'ms ' + transitionEasing : 'transform 220ms ease-out';
          }
          applyCoverflowTransforms(track, slides, active);
          setCounter();
          setNavActive();
          return;
        }
        // default: editorial
        // Optional crossfade for editorial
        if (transitionMs > 0) {
          var stage = getStage(root);

          if (stage && !stage.__nbSliderStageBound) {
            stage.__nbSliderStageBound = true;
            try {
              stage.style.position = 'relative';
            } catch (_e) {}
            for (var i = 0; i < slides.length; i++) {
              var s = slides[i];
              s.style.display = '';
              s.style.position = 'absolute';
              s.style.left = '0';
              s.style.top = '0';
              s.style.right = '0';
              s.style.opacity = i === active ? '1' : '0';
              s.style.pointerEvents = i === active ? 'auto' : 'none';
              s.style.transition = 'opacity ' + transitionMs + 'ms ' + transitionEasing;
            }
          }

          if (stage) {
            try {
              stage.style.height = slides[active].offsetHeight + 'px';
            } catch (_e2) {}
            for (var i2 = 0; i2 < slides.length; i2++) {
              var ss = slides[i2];
              ss.style.opacity = i2 === active ? '1' : '0';
              ss.style.pointerEvents = i2 === active ? 'auto' : 'none';
            }
          } else {
            setActiveEditorial(root, slides, active);
          }
        } else {
          setActiveEditorial(root, slides, active);
        }

        setCounter();
        setNavActive();
      }

      function setActive(next) {
        var n = next;
        if (!loop && !infinite) {
          n = clamp(n, 0, slides.length - 1);
        } else {
          if (n < 0) n = slides.length - 1;
          if (n >= slides.length) n = 0;
        }
        active = n;
        root.setAttribute('data-nb-slider-active', String(active));
        lastAutoTick = Date.now();
        setProgress(0);
        render();
      }

      function next() {
        // coverflow "infinite": wrap without long smooth scroll jump
        if (kind === 'coverflow' && infinite && active === slides.length - 1) {
          active = 0;
          root.setAttribute('data-nb-slider-active', String(active));
          lastAutoTick = Date.now();
          setProgress(0);
          if (track) {
            try {
              slides[active].scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
            } catch (_e) {
              slides[active].scrollIntoView();
            }
          }
          render();
          return;
        }
        setActive(active + 1);
      }

      function prev() {
        if (kind === 'coverflow' && infinite && active === 0) {
          active = slides.length - 1;
          root.setAttribute('data-nb-slider-active', String(active));
          lastAutoTick = Date.now();
          setProgress(0);
          if (track) {
            try {
              slides[active].scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
            } catch (_e) {
              slides[active].scrollIntoView();
            }
          }
          render();
          return;
        }
        setActive(active - 1);
      }

      // Buttons
      var prevBtn = root.querySelector('[data-nb-slider-prev="1"]');
      var nextBtn = root.querySelector('[data-nb-slider-next="1"]');
      if (prevBtn && !prevBtn.__nbSliderPrevBound) {
        prevBtn.__nbSliderPrevBound = true;
        prevBtn.addEventListener('click', function (e) {
          e.preventDefault();
          prev();
        });
      }
      if (nextBtn && !nextBtn.__nbSliderNextBound) {
        nextBtn.__nbSliderNextBound = true;
        nextBtn.addEventListener('click', function (e) {
          e.preventDefault();
          next();
        });
      }

      // Dots / goto
      root.addEventListener('click', function (e) {
        var t = e.target;
        if (!t) return;
        var btn = t.closest ? t.closest('[data-nb-slider-goto]') : null;
        if (!btn) return;
        var sroot = closestSlider(btn);
        if (sroot !== root) return;
        e.preventDefault();
        var idx = parseIntSafe(btn.getAttribute('data-nb-slider-goto'), 0);

        if (kind === 'scroll') {
          var container = root.__nbScrollContainer || getScrollContainer(root);
          root.__nbScrollContainer = container;
          var st = getScrollState(container, root);
          var denom = st.denom;
          var tPct = slides.length > 1 ? clamp(idx / (slides.length - 1), 0, 1) : 0;
          var targetY = st.startY + denom * tPct;
          if (container === window) {
            try {
              window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
            } catch (_e2) {
              window.scrollTo(0, Math.max(0, targetY));
            }
          } else {
            try {
              container.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
            } catch (_e3) {
              try {
                container.scrollTop = Math.max(0, targetY);
              } catch (_e4) {}
            }
          }
          return;
        }

        setActive(clamp(idx, 0, slides.length - 1));
      });

      // Timeline: drag handle + snap
      if (kind === 'timeline' && !root.__nbTimelineBound) {
        root.__nbTimelineBound = true;
        var tlTrack = null;
        var tlHandle = null;
        try {
          tlTrack = root.querySelector && root.querySelector('[data-nb-timeline-track="1"]');
          tlHandle = root.querySelector && root.querySelector('[data-nb-timeline-handle="1"]');
        } catch (_e) {
          tlTrack = null;
          tlHandle = null;
        }

        if (tlTrack && tlHandle) {
          var tlDragging = false;

          function posToIndex(clientX) {
            var rect = tlTrack.getBoundingClientRect();
            var x = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
            return slides.length > 1 ? clamp(Math.round(x * (slides.length - 1)), 0, slides.length - 1) : 0;
          }

          function onDown(e) {
            if (!e) return;
            tlDragging = true;
            try {
              e.preventDefault();
              e.stopPropagation();
            } catch (_e2) {}
            try {
              tlTrack.setPointerCapture(e.pointerId);
            } catch (_e3) {}
            setActive(posToIndex(e.clientX));
          }

          function onMove(e) {
            if (!tlDragging || !e) return;
            try {
              e.preventDefault();
              e.stopPropagation();
            } catch (_e2) {}
            var idx = posToIndex(e.clientX);
            if (idx !== active) setActive(idx);
          }

          function endDrag(e) {
            if (!tlDragging) return;
            tlDragging = false;
            try {
              if (e) {
                e.preventDefault();
                e.stopPropagation();
              }
            } catch (_e2) {}
          }

          tlTrack.addEventListener('pointerdown', onDown);
          tlTrack.addEventListener('pointermove', onMove);
          tlTrack.addEventListener('pointerup', endDrag);
          tlTrack.addEventListener('pointercancel', endDrag);
          tlTrack.addEventListener('lostpointercapture', endDrag);

          tlHandle.addEventListener('pointerdown', onDown);
          tlHandle.addEventListener('pointermove', onMove);
          tlHandle.addEventListener('pointerup', endDrag);
          tlHandle.addEventListener('pointercancel', endDrag);
          tlHandle.addEventListener('lostpointercapture', endDrag);
        }
      }

      // Keyboard
      if (keyboardEnabled) {
        root.addEventListener('keydown', function (e) {
          if (!e) return;
          if (kind === 'scroll') return;
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            prev();
          }
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            next();
          }
        });
      }

      // Wheel (editorial/deck): change slides
      if (wheelEnabled && kind !== 'coverflow' && kind !== 'scroll') {
        root.addEventListener(
          'wheel',
          function (e) {
            if (!e) return;
            if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
            if (Math.abs(e.deltaY) < 4) return;
            e.preventDefault();
            if (e.deltaY > 0) next();
            else prev();
          },
          { passive: false }
        );
      }

      // Swipe (editorial/deck)
      var downX = null;
      var downY = null;
      var downT = 0;
      root.addEventListener('pointerdown', function (e) {
        if (!e || kind === 'coverflow' || kind === 'scroll') return;
        if (!swipeEnabled) return;
        // ignore if starting on interactive elements
        var target = e.target;
        if (target && target.closest && target.closest('a,button,input,textarea,select')) return;
        downX = e.clientX;
        downY = e.clientY;
        downT = Date.now();
      });
      root.addEventListener('pointerup', function (e) {
        if (!e || kind === 'coverflow' || kind === 'scroll') return;
        if (!swipeEnabled) return;
        if (downX == null || downY == null) return;
        var dx = e.clientX - downX;
        var dy = e.clientY - downY;
        var dt = Date.now() - downT;
        downX = null;
        downY = null;
        if (dt > 600) return;
        if (Math.abs(dx) < 30) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.2) return;
        if (dx < 0) next();
        else prev();
      });

      // Coverflow: track scroll updates active + transforms
      if (kind === 'coverflow' && track && !track.__nbSliderTrackBound) {
        track.__nbSliderTrackBound = true;
        var raf = 0;
        var lastActive = -1;
        var onScroll = function () {
          if (raf) return;
          raf = requestAnimationFrame(function () {
            raf = 0;
            var idx = getClosestIndexFromScroll(track, slides);
            if (idx !== lastActive) {
              lastActive = idx;
              active = idx;
              root.setAttribute('data-nb-slider-active', String(active));
            }
            applyCoverflowTransforms(track, slides, active);
          });
        };
        track.addEventListener('scroll', onScroll, { passive: true });

        function snapToClosest(behavior) {
          var idx = getClosestIndexFromScroll(track, slides);
          active = idx;
          root.setAttribute('data-nb-slider-active', String(active));
          setCounter();
          setNavActive();
          lastAutoTick = Date.now();
          setProgress(0);
          try {
            slides[idx].scrollIntoView({ behavior: behavior || 'smooth', block: 'nearest', inline: 'center' });
          } catch (_e) {
            slides[idx].scrollIntoView();
          }
        }

        // Wheel -> horizontal scroll
        if (wheelEnabled && !track.__nbSliderWheelBound) {
          track.__nbSliderWheelBound = true;
          track.addEventListener(
            'wheel',
            function (e) {
              if (!e) return;
              if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
              if (Math.abs(e.deltaY) < 2) return;
              try {
                e.preventDefault();
              } catch (_e) {}
              try {
                track.scrollLeft += e.deltaY;
              } catch (_e2) {}
            },
            { passive: false }
          );
        }

        // Drag-to-scroll (mouse)
        if (dragEnabled && !track.__nbSliderDragBound) {
          track.__nbSliderDragBound = true;

          var isDragging = false;
          var startX = 0;
          var startScroll = 0;
          var lastX = 0;
          var lastT = 0;
          var v = 0; // scroll velocity (px/ms)
          var inertiaRaf = 0;

          function stopInertia() {
            if (!inertiaRaf) return;
            try {
              cancelAnimationFrame(inertiaRaf);
            } catch (_e) {}
            inertiaRaf = 0;
          }

          function startInertia() {
            stopInertia();
            if (!inertiaEnabled) {
              if (snapEnabled) snapToClosest('smooth');
              return;
            }
            var lastFrame = Date.now();
            var run = function () {
              inertiaRaf = requestAnimationFrame(run);
              var now = Date.now();
              var dt = Math.max(1, now - lastFrame);
              lastFrame = now;
              // friction
              v *= Math.pow(0.94, dt / 16);
              if (Math.abs(v) < 0.02) {
                stopInertia();
                if (snapEnabled) snapToClosest('smooth');
                return;
              }
              try {
                track.scrollLeft += v * dt;
              } catch (_e) {}
            };
            inertiaRaf = requestAnimationFrame(run);
          }

          track.addEventListener('pointerdown', function (e) {
            if (!e) return;
            // ignore starting on interactive
            var target = e.target;
            if (target && target.closest && target.closest('a,button,input,textarea,select')) return;
            isDragging = true;
            startX = e.clientX;
            startScroll = track.scrollLeft;
            lastX = e.clientX;
            lastT = Date.now();
            v = 0;
            stopInertia();
            try {
              track.setPointerCapture(e.pointerId);
            } catch (_e) {}
          });

          track.addEventListener('pointermove', function (e) {
            if (!isDragging || !e) return;
            var dx = e.clientX - startX;
            try {
              track.scrollLeft = startScroll - dx;
            } catch (_e) {}
            var now = Date.now();
            var dt = Math.max(1, now - lastT);
            var ddx = e.clientX - lastX;
            // convert pointer velocity to scroll velocity
            v = (-ddx) / dt;
            lastX = e.clientX;
            lastT = now;
          });

          function endDrag() {
            if (!isDragging) return;
            isDragging = false;
            startInertia();
          }

          track.addEventListener('pointerup', endDrag);
          track.addEventListener('pointercancel', endDrag);
          track.addEventListener('lostpointercapture', endDrag);
        }

        // initial
        setTimeout(onScroll, 0);
      }

      // Scroll slider: update active based on page scroll
      if (kind === 'scroll' && !root.__nbScrollBound) {
        root.__nbScrollBound = true;
        var scrollContainer = getScrollContainer(root);
        root.__nbScrollContainer = scrollContainer;
        var ticking = false;
        var onDocScroll = function () {
          if (ticking) return;
          ticking = true;
          (window.requestAnimationFrame || setTimeout)(function () {
            ticking = false;
            var container = root.__nbScrollContainer || getScrollContainer(root);
            root.__nbScrollContainer = container;
            var st = getScrollState(container, root);
            var tPct = clamp((st.y - st.startY) / st.denom, 0, 1);

            var idx = slides.length > 1 ? clamp(Math.floor(tPct * slides.length), 0, slides.length - 1) : 0;
            if (idx !== active) {
              active = idx;
              root.setAttribute('data-nb-slider-active', String(active));
              render();
              setCounter();
              setNavActive();
            }
            setProgress(tPct);
          }, 16);
        };

        if (scrollContainer === window) {
          window.addEventListener('scroll', onDocScroll, { passive: true });
        } else {
          scrollContainer.addEventListener('scroll', onDocScroll, { passive: true });
        }
        window.addEventListener('resize', onDocScroll);
        setTimeout(onDocScroll, 0);
      }

      // Autoplay
      if (autoplay) {
        startAuto();
        startAutoRaf();
        // pause on hover
        if (pauseOnHover) {
          root.addEventListener('mouseenter', function () {
            pausedByHover = true;
            stopAuto();
          });
          root.addEventListener('mouseleave', function () {
            pausedByHover = false;
            lastAutoTick = Date.now();
            startAuto();
          });
        }

        // pause when focusing editable controls (inputs/contentEditable)
        root.addEventListener('focusin', function (e) {
          var t = e && e.target;
          if (!t) return;
          var isEditable = false;
          try {
            isEditable =
              (t.isContentEditable === true) ||
              (t.getAttribute && t.getAttribute('contenteditable') === 'true') ||
              (t.tagName === 'INPUT') ||
              (t.tagName === 'TEXTAREA') ||
              (t.tagName === 'SELECT');
          } catch (_e) {}
          if (!isEditable) return;
          pausedByFocus = true;
          stopAuto();
        });
        root.addEventListener('focusout', function () {
          if (!pausedByFocus) return;
          pausedByFocus = false;
          lastAutoTick = Date.now();
          startAuto();
        });
      }

      // Ken Burns: pause/resume animation on hover/focus even without autoplay
      if (kind === 'kenburns' && pauseOnHover && !root.__nbKenburnsPauseBound) {
        root.__nbKenburnsPauseBound = true;
        root.addEventListener('mouseenter', function () {
          pausedByHover = true;
          setKenBurnsPlay(slides, active, true);
        });
        root.addEventListener('mouseleave', function () {
          pausedByHover = false;
          setKenBurnsPlay(slides, active, false);
        });

        root.addEventListener('focusin', function (e) {
          var t = e && e.target;
          if (!t) return;
          var isEditable = false;
          try {
            isEditable =
              (t.isContentEditable === true) ||
              (t.getAttribute && t.getAttribute('contenteditable') === 'true') ||
              (t.tagName === 'INPUT') ||
              (t.tagName === 'TEXTAREA') ||
              (t.tagName === 'SELECT');
          } catch (_e) {}
          if (!isEditable) return;
          pausedByFocus = true;
          setKenBurnsPlay(slides, active, true);
        });
        root.addEventListener('focusout', function () {
          if (!pausedByFocus) return;
          pausedByFocus = false;
          setKenBurnsPlay(slides, active, pausedByHover);
        });
      }

      // Initial render
      render();
      setCounter();
      setNavActive();
    });
  }

  function initOverlays() {
    function parseConfig(el) {
      try {
        var raw = el && el.getAttribute ? el.getAttribute('data-nb-overlay-config') || '' : '';
        if (!raw) return {};
        return JSON.parse(decodeURIComponent(String(raw)));
      } catch (_e) {
        return {};
      }
    }

    function isMobile() {
      try {
        return window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
      } catch (_e) {
        return false;
      }
    }

    function shouldShowOnDevice(cfg) {
      var mobile = isMobile();
      var showOnMobile = cfg.showOnMobile !== false;
      var showOnDesktop = cfg.showOnDesktop !== false;
      if (mobile && !showOnMobile) return false;
      if (!mobile && !showOnDesktop) return false;
      return true;
    }

    function show(el) {
      if (!el) return;
      try {
        el.classList.remove('hidden');
      } catch (_e) {}
    }

    function hide(el) {
      if (!el) return;
      try {
        el.classList.add('hidden');
      } catch (_e) {}
    }

    function isVisible(el) {
      try {
        return !!el && !el.classList.contains('hidden');
      } catch (_e) {
        return false;
      }
    }

    function px(n) {
      var v = typeof n === 'number' && isFinite(n) ? n : 0;
      return Math.max(0, Math.round(v));
    }

    function measureHeight(el) {
      try {
        if (!el || !isVisible(el)) return 0;
        var r = el.getBoundingClientRect();
        return px(r && r.height);
      } catch (_e) {
        return 0;
      }
    }

    function updateBottomStack() {
      try {
        var cookieEl = document.querySelector ? document.querySelector('[data-nb-overlay-type="cookie-bar"]') : null;
        var stickyEl = document.querySelector ? document.querySelector('[data-nb-overlay-type="sticky-cta"]') : null;

        var cookieH = measureHeight(cookieEl);
        var stickyH = measureHeight(stickyEl);

        // Sticky CTA should sit above cookie bar when cookie is visible.
        if (stickyEl && stickyEl.style) {
          stickyEl.style.bottom = cookieH ? String(cookieH) + 'px' : '0px';
        }

        var total = cookieH + stickyH;
        if (document.documentElement && document.documentElement.style) {
          document.documentElement.style.setProperty('--nb-ov-bottom-stack', String(total) + 'px');
        }
      } catch (_e) {}
    }

    function initCookieBar(el) {
      var cfg = parseConfig(el);
      if (!shouldShowOnDevice(cfg)) return hide(el);

      var version = String(cfg.consentVersion || cfg.__version || 'v1');
      var key = 'nb_cookie_consent_' + version;

      try {
        if (localStorage.getItem(key)) return hide(el);
      } catch (_e) {}

      var panel = el.querySelector ? el.querySelector('[data-nb-cookie-panel]') : null;
      var btnOk = el.querySelector ? el.querySelector('[data-nb-cookie-ok]') : null;
      var btnSettings = el.querySelector ? el.querySelector('[data-nb-cookie-settings]') : null;
      var btnSave = el.querySelector ? el.querySelector('[data-nb-cookie-save]') : null;
      var btnCancel = el.querySelector ? el.querySelector('[data-nb-cookie-cancel]') : null;
      var cbAnalytics = el.querySelector ? el.querySelector('[data-nb-cookie-analytics]') : null;
      var cbMarketing = el.querySelector ? el.querySelector('[data-nb-cookie-marketing]') : null;

      if (cbAnalytics) cbAnalytics.checked = !!cfg.analyticsEnabledByDefault;
      if (cbMarketing) cbMarketing.checked = !!cfg.marketingEnabledByDefault;

      function persist(payload) {
        try {
          localStorage.setItem(key, JSON.stringify(payload || { v: version, ts: Date.now() }));
        } catch (_e) {}
      }

      function closeAll() {
        hide(panel);
        hide(el);
        updateBottomStack();
      }

      function togglePanel() {
        if (!panel) return;
        var isOpen = !panel.classList.contains('hidden');
        if (isOpen) hide(panel);
        else show(panel);
      }

      show(el);
      updateBottomStack();

      if (btnOk) {
        btnOk.addEventListener('click', function (e) {
          e.preventDefault();
          persist({ v: version, ts: Date.now(), analytics: !!cfg.analyticsEnabledByDefault, marketing: !!cfg.marketingEnabledByDefault, mode: 'ok' });
          closeAll();
        });
      }

      if (btnSettings) {
        btnSettings.addEventListener('click', function (e) {
          e.preventDefault();
          togglePanel();
        });
      }

      if (btnCancel) {
        btnCancel.addEventListener('click', function (e) {
          e.preventDefault();
          hide(panel);
        });
      }

      if (btnSave) {
        btnSave.addEventListener('click', function (e) {
          e.preventDefault();
          persist({
            v: version,
            ts: Date.now(),
            analytics: !!(cbAnalytics && cbAnalytics.checked),
            marketing: !!(cbMarketing && cbMarketing.checked),
            mode: 'custom',
          });
          closeAll();
        });
      }

      document.addEventListener('click', function (e) {
        var t = e && e.target;
        if (!panel || panel.classList.contains('hidden')) return;
        var inside = t && t.closest ? t.closest('[data-nb-cookie-panel], [data-nb-cookie-settings]') : null;
        if (!inside) hide(panel);
      });
    }

    function initFloatingSocial(el) {
      var cfg = parseConfig(el);
      if (!shouldShowOnDevice(cfg)) return hide(el);

      var mode = String(cfg.triggerMode || 'scroll');

      var pct = (function () {
        var raw = cfg.triggerPercent != null ? cfg.triggerPercent : cfg.triggerScrollPercent;
        var n = parseFloat(String(raw != null ? raw : '20'));
        if (!isFinite(n)) return 20;
        return Math.max(0, Math.min(100, n));
      })();

      var afterMs = (function () {
        var n0 = parseInt(String(cfg.triggerAfterMs || '0'), 10);
        return isFinite(n0) && n0 > 0 ? n0 : 0;
      })();

      // Bind all scroll-top buttons (supports multiple items)
      var btnUps = el.querySelectorAll ? el.querySelectorAll('[data-nb-social="up"]') : [];
      forEachNode(btnUps, function (btnUp) {
        if (!btnUp || btnUp.__nbUpBound) return;
        btnUp.__nbUpBound = true;
        btnUp.addEventListener('click', function (e) {
          e.preventDefault();
          try {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } catch (_e) {
            window.scrollTo(0, 0);
          }
        });
      });

      hide(el);
      if (mode === 'immediate') {
        show(el);
        return;
      }
      if (mode === 'time' && afterMs > 0) {
        setTimeout(function () {
          show(el);
        }, afterMs);
        return;
      }

      var ticking = false;
      function onScroll() {
        if (ticking) return;
        ticking = true;
        (window.requestAnimationFrame || setTimeout)(function () {
          ticking = false;
          var doc = document.documentElement;
          var scrollTop = window.scrollY || doc.scrollTop || 0;
          var scrollHeight = Math.max(doc.scrollHeight || 0, document.body.scrollHeight || 0);
          var clientHeight = Math.max(doc.clientHeight || 0, window.innerHeight || 0);
          var denom = Math.max(1, scrollHeight - clientHeight);
          var curPct = (scrollTop / denom) * 100;
          if (curPct >= pct) show(el);
          else hide(el);
        }, 16);
      }

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      onScroll();
    }

    function initPopupModal(el) {
      var cfg = parseConfig(el);
      if (!shouldShowOnDevice(cfg)) return hide(el);

      var overlayId = '';
      try {
        overlayId = String((el.getAttribute && el.getAttribute('data-nb-overlay-id')) || cfg.__overlayId || '');
      } catch (_e) {}
      if (!overlayId) overlayId = 'popup';

      var version = String(cfg.__version || cfg.version || 'v1');
      var autoOnce = cfg.autoOnce !== false;
      var seenKey = 'nb_popup_seen_' + overlayId + '_' + version;

      var closeBtn = el.querySelector ? el.querySelector('[data-nb-popup-close]') : null;
      var backdrop = el.querySelector ? el.querySelector('[data-nb-popup-backdrop]') : null;

      function lockScroll() {
        try {
          if (document && document.documentElement) {
            if (el.__nbPrevOverflow == null) el.__nbPrevOverflow = document.documentElement.style.overflow || '';
            document.documentElement.style.overflow = 'hidden';
          }
        } catch (_e) {}
      }

      function unlockScroll() {
        try {
          if (document && document.documentElement && el.__nbPrevOverflow != null) {
            document.documentElement.style.overflow = el.__nbPrevOverflow || '';
          }
        } catch (_e) {}
      }

      function isOpen() {
        try {
          return !el.classList.contains('hidden');
        } catch (_e) {
          return false;
        }
      }

      function open(reason) {
        try {
          show(el);
          lockScroll();
          el.setAttribute && el.setAttribute('data-nb-popup-open', '1');
          el.__nbLastOpenReason = String(reason || 'manual');
        } catch (_e) {}
      }

      function close() {
        try {
          hide(el);
          unlockScroll();
          el.setAttribute && el.setAttribute('data-nb-popup-open', '0');
        } catch (_e) {}
      }

      // Bind close actions
      if (!el.__nbPopupBound) {
        el.__nbPopupBound = true;
        if (closeBtn) {
          closeBtn.addEventListener('click', function (e) {
            e.preventDefault();
            close();
          });
        }
        if (backdrop) {
          backdrop.addEventListener('click', function (e) {
            e.preventDefault();
            close();
          });
        }
        document.addEventListener('keydown', function (e) {
          if (e && e.key !== 'Escape') return;
          if (!isOpen()) return;
          e.preventDefault();
          close();
        });
      }

      // Auto-open triggers (timer / scroll)
      var autoMs = (function () {
        var n = parseInt(String(cfg.autoOpenMs || '0'), 10);
        return isFinite(n) && n > 0 ? n : 0;
      })();
      var autoScrollPct = (function () {
        var n2 = parseFloat(String(cfg.autoOpenScrollPercent || '0'));
        if (!isFinite(n2)) return 0;
        return Math.max(0, Math.min(100, n2));
      })();

      function canAutoOpen() {
        if (!autoOnce) return true;
        try {
          return !localStorage.getItem(seenKey);
        } catch (_e) {
          return true;
        }
      }

      function markAutoSeen() {
        if (!autoOnce) return;
        try {
          localStorage.setItem(seenKey, String(Date.now()));
        } catch (_e) {}
      }

      if (autoMs > 0 && !el.__nbPopupAutoTimer) {
        el.__nbPopupAutoTimer = true;
        setTimeout(function () {
          if (!canAutoOpen()) return;
          if (isOpen()) return;
          markAutoSeen();
          open('timer');
        }, autoMs);
      }

      if (autoScrollPct > 0 && !el.__nbPopupAutoScroll) {
        el.__nbPopupAutoScroll = true;
        var ticking = false;
        function onScrollAuto() {
          if (ticking) return;
          ticking = true;
          (window.requestAnimationFrame || setTimeout)(function () {
            ticking = false;
            if (!canAutoOpen()) return;
            if (isOpen()) return;
            var doc = document.documentElement;
            var scrollTop = window.scrollY || doc.scrollTop || 0;
            var scrollHeight = Math.max(doc.scrollHeight || 0, document.body.scrollHeight || 0);
            var clientHeight = Math.max(doc.clientHeight || 0, window.innerHeight || 0);
            var denom = Math.max(1, scrollHeight - clientHeight);
            var curPct = (scrollTop / denom) * 100;
            if (curPct >= autoScrollPct) {
              markAutoSeen();
              open('scroll');
            }
          }, 16);
        }
        window.addEventListener('scroll', onScrollAuto, { passive: true });
        window.addEventListener('resize', onScrollAuto);
        onScrollAuto();
      }

      // Auto-open trigger (exit-intent) with priority selection
      var autoExitIntent = !!cfg.autoOpenExitIntent;
      var autoExitPriority = (function () {
        var n3 = parseInt(String(cfg.autoOpenExitIntentPriority || '0'), 10);
        return isFinite(n3) ? n3 : 0;
      })();

      function ensureExitIntentGlobal() {
        if (window.__nbExitIntentBound) return;
        window.__nbExitIntentBound = true;

        var hasFinePointer = true;
        try {
          hasFinePointer = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
        } catch (_e) {}
        if (!hasFinePointer) return;

        document.addEventListener('mouseout', function (e) {
          try {
            if (window.__nbExitIntentFired) return;
            var to = (e && (e.relatedTarget || e.toElement)) || null;
            if (to) return;
            var y = e && typeof e.clientY === 'number' ? e.clientY : null;
            if (y == null || y > 0) return;

            var list = window.__nbExitIntentCandidates;
            if (!list || !list.length) return;

            var best = null;
            for (var i = 0; i < list.length; i++) {
              var c = list[i];
              if (!c) continue;
              try {
                if (c.isOpen && c.isOpen()) continue;
                if (c.canAutoOpen && !c.canAutoOpen()) continue;
              } catch (_e2) {
                continue;
              }
              if (!best || (c.priority || 0) > (best.priority || 0)) best = c;
            }
            if (!best || !best.open) return;

            window.__nbExitIntentFired = true;
            try {
              if (best.markAutoSeen) best.markAutoSeen();
            } catch (_e3) {}
            try {
              best.open('exit-intent');
            } catch (_e4) {}
          } catch (_e5) {}
        });
      }

      if (autoExitIntent && !el.__nbPopupAutoExitIntent) {
        el.__nbPopupAutoExitIntent = true;
        if (!window.__nbExitIntentCandidates) window.__nbExitIntentCandidates = [];
        window.__nbExitIntentCandidates.push({
          priority: autoExitPriority,
          open: open,
          isOpen: isOpen,
          canAutoOpen: canAutoOpen,
          markAutoSeen: markAutoSeen,
        });
        ensureExitIntentGlobal();
      }

      // Store API on element (used by delegated open)
      el.__nbPopupOpen = open;
      el.__nbPopupClose = close;
    }

    function initPopupEmbed(el) {
      return initPopupModal(el);
    }

    function initLeadForm(el) {
      var cfg = parseConfig(el);
      var form = el && el.tagName === 'FORM' ? el : el && el.querySelector ? el.querySelector('[data-nb-lead-form]') : null;
      if (!form) return;
      if (form.__nbLeadBound) return;
      form.__nbLeadBound = true;

      var statusEl = form.querySelector ? form.querySelector('[data-nb-lead-status]') : null;
      var successEl = form.querySelector ? form.querySelector('[data-nb-lead-success]') : null;
      var submitBtn = form.querySelector ? form.querySelector('button[type="submit"]') : null;

      function setStatus(t) {
        try {
          if (statusEl) statusEl.textContent = String(t || '');
        } catch (_e) {}
      }

      function showSuccess() {
        try {
          if (successEl && successEl.classList) successEl.classList.remove('hidden');
          var hideNodes = form.querySelectorAll ? form.querySelectorAll('.nb-lead-label, .nb-lead-consent') : null;
          if (hideNodes && hideNodes.length) {
            forEachNode(hideNodes, function (n) {
              try {
                n.style.display = 'none';
              } catch (_e2) {}
            });
          }
          if (submitBtn) submitBtn.style.display = 'none';
        } catch (_e3) {}
      }

      function sanitizePhoneMask(raw) {
        var s = String(raw == null ? '' : raw)
          .trim()
          .slice(0, 80);
        if (!s) return '';
        // Safe subset only.
        s = s.replace(/[^0-9#9+()\-\s]/g, '');
        var m = s.match(/[9#]/g);
        var placeholders = (m && m.length) || 0;
        if (placeholders < 3) return '';
        return s;
      }

      function formatDigitsByMask(digits, mask) {
        var d = String(digits || '').replace(/\D+/g, '');
        var m2 = String(mask || '');
        if (!d) return '';

        // RU convenience: if mask has +7 prefix, accept 8/7-prefixed 11 digits.
        if (/^\s*\+\s*7/.test(m2)) {
          if (d.length === 11 && (d.charAt(0) === '7' || d.charAt(0) === '8')) d = d.slice(1);
          if (d.length > 10) d = d.slice(d.length - 10);
        }

        var out = '';
        var di = 0;
        for (var i = 0; i < m2.length; i++) {
          var ch = m2.charAt(i);
          var isSlot = ch === '9' || ch === '#';
          if (isSlot) {
            if (di >= d.length) break;
            out += d.charAt(di++);
          } else {
            // Show static mask characters only when there is at least one digit.
            if (d.length > 0) out += ch;
          }
        }
        return out;
      }

      function bindPhoneMask(mask) {
        var defaultMask = sanitizePhoneMask(mask);
        var nodes = null;
        try {
          nodes = form.querySelectorAll
            ? form.querySelectorAll('input[data-nb-phone], input[type="tel"], input[inputmode="tel"], input[autocomplete="tel"]')
            : null;
        } catch (_e4m) {
          nodes = null;
        }
        if (!nodes || !nodes.length) return;
        forEachNode(nodes, function (inp) {
          try {
            if (!inp) return;
            var rawInputMask = '';
            try {
              rawInputMask = String((inp.getAttribute && inp.getAttribute('data-nb-mask')) || '').trim();
            } catch (_e4mi) {
              rawInputMask = '';
            }
            var m2 = sanitizePhoneMask(rawInputMask) || defaultMask;
            if (!m2) return;

            if (inp.__nbMaskBound && String(inp.__nbMaskBound) === String(m2)) return;
            inp.__nbMaskBound = String(m2);

            try {
              inp.maxLength = m2.length;
            } catch (_e4ml) {}

            var apply = function () {
              try {
                var next = formatDigitsByMask(String(inp.value || ''), m2);
                inp.value = next;
              } catch (_e4ma) {}
            };

            inp.addEventListener('input', apply);
            inp.addEventListener('blur', apply);
            // Initialize if prefilled
            apply();
          } catch (_e4mb) {}
        });
      }

      // Bind phone mask early (during input).
      // Note: even if form-level mask is empty, per-input data-nb-mask may exist.
      try {
        var pm0 = String((form.getAttribute && form.getAttribute('data-nb-phone-mask')) || cfg.phoneMask || '').trim();
        bindPhoneMask(pm0);
      } catch (_e4mp0) {}

      function disable(v) {
        try {
          if (submitBtn) submitBtn.disabled = !!v;
        } catch (_e4) {}
      }

      function cssEscapeCompat(s) {
        var raw = String(s == null ? '' : s);
        try {
          if (window.CSS && window.CSS.escape) return window.CSS.escape(raw);
        } catch (_e5) {}
        // minimal fallback
        return raw.replace(/[^A-Za-z0-9_\-]/g, '\\$&');
      }

      function val(name) {
        try {
          var sel = '[name="' + cssEscapeCompat(String(name)) + '"]';
          var el0 = form.querySelector ? form.querySelector(sel) : null;
          return String((el0 && el0.value) || '').trim();
        } catch (_e6) {
          return '';
        }
      }

      function collectFields() {
        var fields = {};
        var labels = {};
        var anyFilled = false;
        var nodes = null;
        try {
          nodes = form.querySelectorAll ? form.querySelectorAll('input[name], textarea[name], select[name]') : null;
        } catch (_e6a) {
          nodes = null;
        }

        if (!nodes || !nodes.length) return { fields: fields, labels: labels, anyFilled: false, firstMissing: null };

        for (var i = 0; i < nodes.length; i++) {
          var el0 = nodes[i];
          if (!el0 || !el0.getAttribute) continue;
          var name = '';
          try {
            name = String(el0.getAttribute('name') || '').trim();
          } catch (_e6b) {
            name = '';
          }
          if (!name || name === 'company') continue;

          var isConsent = false;
          try {
            isConsent = name === 'nb_consent' || !!el0.getAttribute('data-nb-consent');
          } catch (_e6ba) {
            isConsent = name === 'nb_consent';
          }

          var tag = '';
          try {
            tag = String(el0.tagName || '').toLowerCase();
          } catch (_e6c) {
            tag = '';
          }

          var type = '';
          try {
            type = String(el0.type || '').toLowerCase();
          } catch (_e6d) {
            type = '';
          }

          if (tag === 'input' && (type === 'submit' || type === 'button' || type === 'hidden' || type === 'file')) continue;

          // Consent is required, but should not be sent to Telegram.
          if (isConsent) {
            var consentLabel = '';
            try {
              consentLabel = String(el0.getAttribute('data-nb-field-label') || '').trim();
            } catch (_e6e0) {
              consentLabel = '';
            }
            var isRequired0 = false;
            try {
              isRequired0 = !!el0.required;
            } catch (_e6e1) {
              isRequired0 = false;
            }
            if (isRequired0) {
              var missing0 = false;
              try {
                missing0 = !el0.checked;
              } catch (_e6e2) {
                missing0 = true;
              }
              if (missing0) {
                return { fields: fields, labels: labels, anyFilled: anyFilled, firstMissing: { name: name, label: consentLabel || 'Согласие' } };
              }
            }
            continue;
          }

          var label = '';
          try {
            label = String(el0.getAttribute('data-nb-field-label') || '').trim();
          } catch (_e6e) {
            label = '';
          }
          if (label) labels[name] = label;

          var v = '';
          if (tag === 'input' && type === 'checkbox') {
            try {
              v = el0.checked ? String(el0.value && el0.value !== 'on' ? el0.value : 'Да') : '';
            } catch (_e6f) {
              v = '';
            }
          } else if (tag === 'input' && type === 'radio') {
            try {
              if (!el0.checked) continue;
              v = String(el0.value || '').trim();
            } catch (_e6g) {
              v = '';
            }
          } else if (tag === 'select' && el0.multiple) {
            try {
              var selected = [];
              var opts = el0.options || [];
              for (var j = 0; j < opts.length; j++) {
                var opt = opts[j];
                if (opt && opt.selected) selected.push(String(opt.value || opt.text || '').trim());
              }
              v = selected.join(', ').trim();
            } catch (_e6h) {
              v = '';
            }
          } else {
            try {
              v = String(el0.value || '').trim();
            } catch (_e6i) {
              v = '';
            }
          }

          fields[name] = v;
          if (v) anyFilled = true;

          // Required validation (manual because we preventDefault).
          var isRequired = false;
          try {
            isRequired = !!el0.required;
          } catch (_e6j) {
            isRequired = false;
          }
          if (isRequired) {
            var missing = false;
            if (tag === 'input' && type === 'checkbox') {
              try {
                missing = !el0.checked;
              } catch (_e6k) {
                missing = true;
              }
            } else {
              missing = !String(v || '').trim();
            }
            if (missing) {
              return { fields: fields, labels: labels, anyFilled: anyFilled, firstMissing: { name: name, label: label } };
            }
          }
        }

        return { fields: fields, labels: labels, anyFilled: anyFilled, firstMissing: null };
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        var formKey = '';
        var submitUrl = '';
        try {
          formKey = String((form.getAttribute && form.getAttribute('data-nb-form-key')) || cfg.formKey || '').trim();
          submitUrl = String((form.getAttribute && form.getAttribute('data-nb-form-url')) || cfg.submitUrl || '').trim();
          if (submitUrl.indexOf('__forms_api.php') !== -1) {
            try {
              var u = new URL(submitUrl);
              if (u.pathname === '/__forms_api.php' || u.pathname.endsWith('/__forms_api.php')) {
                u.pathname = u.pathname.replace(/__forms_api\.php$/, '__auth_api.php');
                u.search = 'action=formSubmit';
                u.hash = '';
                submitUrl = u.toString();
              }
            } catch (e) {
              submitUrl = submitUrl.replace(/__forms_api\.php(\?.*)?$/, '__auth_api.php?action=formSubmit');
            }
          }
        } catch (_e7) {}

        if (!formKey || !submitUrl) {
          setStatus('Форма не настроена');
          return;
        }


        var hp = val('company');
        if (hp) {
          setStatus('');
          showSuccess();
          return;
        }

        var collected = collectFields();
        if (collected && collected.firstMissing) {
          var missingLabel = String((collected.firstMissing && collected.firstMissing.label) || '') || String((collected.firstMissing && collected.firstMissing.name) || '');
          setStatus(missingLabel ? 'Заполните поле: ' + missingLabel : 'Заполните обязательные поля');
          try {
            var sel0 = '[name="' + cssEscapeCompat(String(collected.firstMissing.name)) + '"]';
            var elFocus = form.querySelector ? form.querySelector(sel0) : null;
            if (elFocus && elFocus.focus) elFocus.focus();
          } catch (_e7a) {}
          return;
        }

        if (!collected || !collected.anyFilled) {
          setStatus('Заполните хотя бы одно поле');
          return;
        }

        disable(true);
        setStatus('Отправляем…');

        var payload = {
          action: 'formSubmit',
          formKey: formKey,
          fields: (collected && collected.fields) || {},
          fieldLabels: (collected && collected.labels) || {},
          pageUrl: String((location && location.href) || ''),
          referrer: String((document && document.referrer) || ''),
        };

        fetch(submitUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then(function (res) {
            return res
              .json()
              .catch(function () {
                return null;
              })
              .then(function (json) {
                return { res: res, json: json };
              });
          })
          .then(function (p) {
            var res = p && p.res;
            var json = p && p.json;
            if (!res || !res.ok || !json || !json.ok) {
              var err = String((json && json.error) || ('http_' + (res ? res.status : '0')));
              if ((res && res.status === 429) || err === 'rate_limited') {
                setStatus('Слишком часто. Попробуйте позже.');
              } else {
                setStatus('Не удалось отправить. Попробуйте позже.');
              }
              disable(false);
              return;
            }

            setStatus('');
            showSuccess();

            // Lead accepted, but could be delivered to 0 Telegram subscribers.
            // This usually means the formKey is not connected to Telegram.
            if (json && typeof json.sent === 'number' && json.sent <= 0) {
              setStatus('Заявка принята, но Telegram не подключен для этой формы.');
            }
          })
          .catch(function () {
            setStatus('Не удалось отправить. Проверьте интернет.');
            disable(false);
          });
      });
    }

    function initLeadFormsInRoot(root) {
      if (!root || !root.querySelectorAll) return;
      var cfg = parseConfig(root);
      var forms = null;
      try {
        forms = root.querySelectorAll('[data-nb-lead-form]');
      } catch (_e6z) {
        forms = null;
      }
      if (!forms || !forms.length) return;
      forEachNode(forms, function (f) {
        try {
          initLeadForm(f);
        } catch (_e6y) {}
      });
    }

    function initStickyCta(el) {
      var cfg = parseConfig(el);
      if (!shouldShowOnDevice(cfg)) return hide(el);

      var overlayId = '';
      try {
        overlayId = String((el.getAttribute && el.getAttribute('data-nb-overlay-id')) || cfg.__overlayId || '');
      } catch (_e) {}
      if (!overlayId) overlayId = 'sticky';

      var closeBtn = el.querySelector ? el.querySelector('[data-nb-sticky-close]') : null;
      var closedKey = 'nb_sticky_closed_' + overlayId;

      function isClosed() {
        try {
          return !!localStorage.getItem(closedKey);
        } catch (_e) {
          return false;
        }
      }

      function markClosed() {
        try {
          localStorage.setItem(closedKey, String(Date.now()));
        } catch (_e) {}
      }

      function isOpen() {
        try {
          return !el.classList.contains('hidden');
        } catch (_e) {
          return false;
        }
      }

      function open(reason) {
        if (isClosed()) return;
        if (isOpen()) return;
        show(el);
        updateBottomStack();
        el.__nbStickyReason = String(reason || 'trigger');
      }

      function close(reason) {
        hide(el);
        updateBottomStack();
        el.__nbStickyCloseReason = String(reason || 'manual');
        if (cfg.closeable !== false) markClosed();
      }

      if (!el.__nbStickyBound) {
        el.__nbStickyBound = true;
        if (closeBtn) {
          closeBtn.addEventListener('click', function (e) {
            e.preventDefault();
            close('button');
          });
        }
      }

      // Triggers
      var afterMs = (function () {
        var n = parseInt(String(cfg.triggerAfterMs || '0'), 10);
        return isFinite(n) && n > 0 ? n : 0;
      })();
      var scrollPct = (function () {
        var n2 = parseFloat(String(cfg.triggerScrollPercent || '0'));
        if (!isFinite(n2)) return 0;
        return Math.max(0, Math.min(100, n2));
      })();

      hide(el);
      updateBottomStack();
      if (isClosed()) return;

      if (afterMs > 0 && !el.__nbStickyTimer) {
        el.__nbStickyTimer = true;
        setTimeout(function () {
          open('timer');
        }, afterMs);
      }

      if (scrollPct > 0 && !el.__nbStickyScroll) {
        el.__nbStickyScroll = true;
        var ticking = false;
        function onScroll() {
          if (ticking) return;
          ticking = true;
          (window.requestAnimationFrame || setTimeout)(function () {
            ticking = false;
            if (isClosed()) return;
            var doc = document.documentElement;
            var scrollTop = window.scrollY || doc.scrollTop || 0;
            var scrollHeight = Math.max(doc.scrollHeight || 0, document.body.scrollHeight || 0);
            var clientHeight = Math.max(doc.clientHeight || 0, window.innerHeight || 0);
            var denom = Math.max(1, scrollHeight - clientHeight);
            var curPct = (scrollTop / denom) * 100;
            if (curPct >= scrollPct) open('scroll');
          }, 16);
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        onScroll();
      }

      el.__nbStickyOpen = open;
      el.__nbStickyClose = close;
    }

    function initVideoWidget(el) {
      var cfg = parseConfig(el);
      if (!shouldShowOnDevice(cfg)) return hide(el);

      // Basic guard: if no video source at all, keep hidden.
      var video = el && el.querySelector ? el.querySelector('[data-nb-vw-video]') : null;
      if (!video) return hide(el);

      var overlayId = '';
      try {
        overlayId = String((el.getAttribute && el.getAttribute('data-nb-overlay-id')) || cfg.__overlayId || '');
      } catch (_e) {}
      if (!overlayId) overlayId = 'video-widget';

      var hiddenKey = 'nb_video_widget_hidden_' + overlayId;

      var startState = '';
      try { startState = String(el.getAttribute('data-nb-vw-state') || cfg.startState || 'collapsed'); } catch (_e2) { startState = 'collapsed'; }
      if (startState !== 'expanded') startState = 'collapsed';

      var closeMiniBehavior = '';
      try { closeMiniBehavior = String(el.getAttribute('data-nb-vw-close-mini') || cfg.closeMiniBehavior || 'forever'); } catch (_e3) { closeMiniBehavior = 'forever'; }

      var showTrigger = '';
      try { showTrigger = String(el.getAttribute('data-nb-vw-show-trigger') || cfg.showTrigger || 'immediate'); } catch (_e4) { showTrigger = 'immediate'; }

      var showAfterMs = (function () {
        var raw = '';
        try { raw = String(el.getAttribute('data-nb-vw-show-ms') || cfg.showAfterMs || '0'); } catch (_e5) { raw = String(cfg.showAfterMs || '0'); }
        var n = parseInt(raw || '0', 10);
        return isFinite(n) && n > 0 ? n : 0;
      })();

      var showAfterScrollPercent = (function () {
        var raw2 = '';
        try { raw2 = String(el.getAttribute('data-nb-vw-show-scroll') || cfg.showAfterScrollPercent || '0'); } catch (_e6) { raw2 = String(cfg.showAfterScrollPercent || '0'); }
        var n2 = parseFloat(raw2 || '0');
        if (!isFinite(n2)) return 0;
        return Math.max(0, Math.min(100, n2));
      })();

      var lazy = (function () {
        var raw3 = '';
        try { raw3 = String(el.getAttribute('data-nb-vw-lazy') || ''); } catch (_e7) { raw3 = ''; }
        if (raw3 === '0') return false;
        if (raw3 === '1') return true;
        return cfg.lazyLoadVideo !== false;
      })();

      var lazyDelayMs = (function () {
        var raw4 = '';
        try { raw4 = String(el.getAttribute('data-nb-vw-lazy-ms') || cfg.lazyLoadDelayMs || '0'); } catch (_e8) { raw4 = String(cfg.lazyLoadDelayMs || '0'); }
        var n3 = parseInt(raw4 || '0', 10);
        return isFinite(n3) && n3 >= 0 ? n3 : 0;
      })();

      function isHiddenForever() {
        try {
          return !!localStorage.getItem(hiddenKey);
        } catch (_e9) {
          return false;
        }
      }

      function markHiddenForever() {
        try {
          localStorage.setItem(hiddenKey, String(Date.now()));
        } catch (_e10) {}
      }

      function setState(next) {
        try {
          el.setAttribute('data-nb-vw-state', next);
        } catch (_e11) {}
      }

      function getState() {
        try {
          return String(el.getAttribute('data-nb-vw-state') || 'collapsed');
        } catch (_e12) {
          return 'collapsed';
        }
      }

      function pauseAndMute() {
        try {
          video.muted = true;
        } catch (_e13) {}
        try {
          if (video.pause) video.pause();
        } catch (_e14) {}
      }

      function tryPlay() {
        try {
          var p = video.play && video.play();
          if (p && p.catch) p.catch(function () {});
        } catch (_e15) {}
      }

      function ensureVideoLoaded() {
        try {
          if (!lazy) return;
          if (!video || video.__nbVwLoaded) return;
          var src = '';
          try { src = String(video.getAttribute('data-nb-vw-src') || ''); } catch (_e16) { src = ''; }
          if (!src) return;
          video.__nbVwLoaded = true;
          setTimeout(function () {
            try {
              if (!video.getAttribute('src')) video.setAttribute('src', src);
            } catch (_e17) {}
            try {
              if (video.load) video.load();
            } catch (_e18) {}
            tryPlay();
          }, Math.max(0, lazyDelayMs));
        } catch (_e19) {}
      }

      function open(reason) {
        if (!isVisible(el)) show(el);
        setState('expanded');
        ensureVideoLoaded();
        try {
          video.currentTime = 0;
        } catch (_e20) {}
        try {
          // user gesture expected (click), but keep best-effort.
          video.muted = false;
        } catch (_e21) {}
        tryPlay();
        el.__nbVwLastOpenReason = String(reason || 'manual');
      }

      function collapse(reason) {
        setState('collapsed');
        ensureVideoLoaded();
        pauseAndMute();
        // In collapsed state we want muted loop preview.
        tryPlay();
        el.__nbVwLastCollapseReason = String(reason || 'manual');
      }

      function closeForever(reason) {
        hide(el);
        pauseAndMute();
        markHiddenForever();
        el.__nbVwLastHideReason = String(reason || 'close');
      }

      function closeUntilReload(reason) {
        hide(el);
        pauseAndMute();
        el.__nbVwLastHideReason = String(reason || 'close');
      }

      function closeInMini(reason) {
        if (closeMiniBehavior === 'reload') closeUntilReload(reason);
        else closeForever(reason);
      }

      // Initial
      hide(el);
      if (isHiddenForever()) return;

      // Bind
      if (!el.__nbVwBound) {
        el.__nbVwBound = true;

        var closeBtn = el.querySelector ? el.querySelector('[data-nb-vw-close]') : null;
        var container = el.querySelector ? el.querySelector('[data-nb-vw-container]') : null;

        if (closeBtn) {
          closeBtn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (getState() === 'expanded') collapse('close-expanded');
            else closeInMini('close-mini');
          });
        }

        if (container) {
          container.addEventListener('click', function (e) {
            // Ignore clicks on CTA.
            var t = e && e.target;
            try {
              if (t && t.closest && t.closest('[data-nb-vw-cta]')) return;
            } catch (_e22) {}
            e.preventDefault();
            if (getState() === 'expanded') collapse('toggle');
            else open('toggle');
          });
        }

        document.addEventListener('pointerdown', function (e) {
          try {
            if (!isVisible(el)) return;
            if (getState() !== 'expanded') return;
            var t2 = e && e.target;
            if (!t2) return;
            var inside = t2 && t2.closest ? t2.closest('[data-nb-video-widget]') : null;
            if (inside) return;
            collapse('outside');
          } catch (_e23) {}
        });
      }

      function showNow() {
        show(el);
        // set initial state and start muted preview
        if (startState === 'expanded') open('start');
        else collapse('start');
      }

      // Triggers
      if (showTrigger === 'time' && showAfterMs > 0) {
        setTimeout(function () {
          if (isHiddenForever()) return;
          showNow();
        }, showAfterMs);
        return;
      }

      if (showTrigger === 'scroll' && showAfterScrollPercent > 0) {
        var ticking = false;
        function onScroll() {
          if (ticking) return;
          ticking = true;
          (window.requestAnimationFrame || setTimeout)(function () {
            ticking = false;
            if (isHiddenForever()) return;
            var doc = document.documentElement;
            var scrollTop = window.scrollY || doc.scrollTop || 0;
            var scrollHeight = Math.max(doc.scrollHeight || 0, document.body.scrollHeight || 0);
            var clientHeight = Math.max(doc.clientHeight || 0, window.innerHeight || 0);
            var denom = Math.max(1, scrollHeight - clientHeight);
            var curPct = (scrollTop / denom) * 100;
            if (curPct >= showAfterScrollPercent) {
              showNow();
              window.removeEventListener('scroll', onScroll);
              window.removeEventListener('resize', onScroll);
            }
          }, 16);
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        onScroll();
        return;
      }

      // Immediate
      showNow();
    }

    function ensureDelegatedPopupLinks() {
      if (document.__nbPopupDelegated) return;
      document.__nbPopupDelegated = true;

      function findPopupById(id) {
        var el = null;
        try {
          el = findByDataAttr('data-nb-overlay-id', id);
        } catch (_e) {}
        if (!el) return null;
        try {
          var t = el.getAttribute && el.getAttribute('data-nb-overlay-type');
          var tt = String(t || '');
          if (tt !== 'popup-modal' && tt !== 'popup-embed' && tt !== 'popup-lead-form') return null;
        } catch (_e2) {
          return null;
        }
        return el;
      }

      document.addEventListener('click', function (e) {
        var t = e && e.target;
        if (!t) return;

        // 1) data attribute trigger
        var trigger = t.closest ? t.closest('[data-nb-overlay-open]') : null;
        if (trigger && trigger.getAttribute) {
          var id0 = String(trigger.getAttribute('data-nb-overlay-open') || '').trim();
          if (id0) {
            var p0 = findPopupById(id0);
            if (p0 && p0.__nbPopupOpen) {
              e.preventDefault();
              p0.__nbPopupOpen('attr');
              return;
            }
          }
        }

        // 2) href=#nb-popup:<id>
        var a = t.closest ? t.closest('a[href^="#nb-popup:"]') : null;
        if (!a || !a.getAttribute) return;
        var href = String(a.getAttribute('href') || '').trim();
        var m = href.match(/^#nb-popup:([A-Za-z0-9_-]+)$/);
        if (!m) return;
        var id = String(m[1] || '').trim();
        if (!id) return;
        var popup = findPopupById(id);
        if (!popup || !popup.__nbPopupOpen) return;
        e.preventDefault();
        popup.__nbPopupOpen('link');
      });
    }

    var nodes = by('[data-nb-overlay-type]');
    forEachNode(nodes, function (el) {
      var type = el.getAttribute('data-nb-overlay-type');
      if (type === 'cookie-bar') initCookieBar(el);
      if (type === 'floating-social') initFloatingSocial(el);
      if (type === 'popup-modal') initPopupModal(el);
      if (type === 'popup-embed') initPopupEmbed(el);
      if (type === 'popup-lead-form') {
        initPopupModal(el);
        initLeadFormsInRoot(el);
      }
      if (type === 'sticky-cta') initStickyCta(el);
      if (type === 'video-widget') initVideoWidget(el);
    });

    // Also bind lead forms placed directly in the page (blocks).
    initLeadFormsInRoot(document);

    ensureDelegatedPopupLinks();

    updateBottomStack();
    window.addEventListener('resize', function () {
      updateBottomStack();
    });
  }

  function initPricingTableMobileAccordions() {
    // Heuristic: within a block there is a desktop comparison table + a mobile cards list.
    var blocks = document.querySelectorAll('.nb-page [data-block-id]');
    forEachNode(blocks, function (block) {
      var mobileList = block.querySelector('.md\\:hidden .space-y-3');
      var desktopTable = block.querySelector('.hidden.md\\:block table');
      if (!mobileList || !desktopTable) return;

      var cards = mobileList.querySelectorAll('.nb-surface');
      if (!cards || cards.length === 0) return;

      var model = parsePricingTable(desktopTable);
      if (!model || !model.plans || model.plans.length === 0) return;

      // Mark existing panels (if export already included one open panel)
      forEachNode(cards, function (card) {
        var existing = card.querySelector(':scope > div.px-5.pb-5, :scope > div[class*="px-5"][class*="pb-5"]');
        if (existing && !existing.classList.contains('nb-pricing-panel')) {
          existing.classList.add('nb-pricing-panel');
        }
      });

      forEachNode(cards, function (card, idx) {
        var btn = card.querySelector('button');
        if (!btn) return;
        if (btn.__nbPricingBound) return;
        btn.__nbPricingBound = true;

        btn.addEventListener('click', function () {
          var isOpen = isPricingCardOpen(card);

          // close others
          forEachNode(cards, function (other) {
            if (other === card) return;
            closePricingCard(other);
          });

          if (isOpen) {
            closePricingCard(card);
            return;
          }

          openPricingCard(card, model, idx);
        });
      });
    });

    function parsePricingTable(table) {
      try {
        var theadRow = table.querySelector('thead tr');
        if (!theadRow) return null;
        var ths = theadRow.querySelectorAll('th');
        if (!ths || ths.length < 2) return null;

        var plans = [];
        for (var i = 1; i < ths.length; i++) {
          var th = ths[i];
          var nameEl = th.querySelector('.text-sm.font-semibold') || th.querySelector('[class*="font-semibold"]');
          var name = nameEl ? nameEl.textContent.trim() : 'Тариф ' + i;
          plans.push({ name: name });
        }

        var rows = [];
        var tbody = table.querySelector('tbody');
        if (!tbody) return { plans: plans, rows: rows };

        var trs = tbody.querySelectorAll('tr');
        forEachNode(trs, function (tr) {
          var tds = tr.querySelectorAll('td');
          if (!tds || tds.length === 0) return;

          if (tds.length === 1 && tds[0].getAttribute('colspan')) {
            rows.push({ type: 'group', title: (tds[0].textContent || '').trim() });
            return;
          }

          if (tds.length < plans.length + 1) return;

          var featureCell = tds[0];
          var titleEl = featureCell.querySelector('.text-sm') || featureCell;
          var featureTitle = (titleEl.textContent || '').trim();
          var descEl = featureCell.querySelector('.text-xs');
          var desc = descEl ? (descEl.textContent || '').trim() : '';

          var values = [];
          for (var pi = 0; pi < plans.length; pi++) {
            var cell = tds[pi + 1];
            if (!cell) {
              values.push('');
              continue;
            }
            var hasCheck = false;
            try {
              hasCheck = !!cell.querySelector('.fa-check') || /✓/.test(String(cell.textContent || ''));
            } catch (_eHasCheck) {
              hasCheck = /✓/.test(String(cell.textContent || ''));
            }
            if (hasCheck) {
              values.push('✓');
              continue;
            }
            values.push((cell.textContent || '').trim());
          }

          rows.push({ type: 'item', title: featureTitle, desc: desc, values: values });
        });

        return { plans: plans, rows: rows };
      } catch (_e) {
        return null;
      }
    }

    function isPricingCardOpen(card) {
      var panel = card.querySelector('.nb-pricing-panel');
      if (!panel) return false;
      if (panel.style && panel.style.display === 'none') return false;
      return true;
    }

    function setChevron(card, open) {
      var btn = card.querySelector('button');
      if (!btn) return;

      var existing = btn.querySelector('[data-nb-chevron="1"]');
      if (existing) {
        existing.textContent = open ? '▴' : '▾';
        return;
      }

      // Legacy chevron markup (fa-chevron-down / fa-chevron-up): replace it once with a text chevron.
      var fa = btn.querySelector('.fa-chevron-down, .fa-chevron-up');
      if (!fa) return;

      var span = document.createElement('span');
      span.setAttribute('data-nb-chevron', '1');
      span.setAttribute('aria-hidden', 'true');
      span.className = 'text-xs';
      span.textContent = open ? '▴' : '▾';
      try {
        fa.parentNode && fa.parentNode.replaceChild(span, fa);
      } catch (_e) {}
    }

    function closePricingCard(card) {
      setChevron(card, false);
      var panel = card.querySelector('.nb-pricing-panel');
      if (panel) panel.style.display = 'none';
    }

    function openPricingCard(card, model, idx) {
      setChevron(card, true);

      var panel = card.querySelector('.nb-pricing-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.className = 'px-5 pb-5 nb-pricing-panel';
        panel.appendChild(buildPricingPanelContent(model, idx));
        card.appendChild(panel);
        return;
      }

      if (panel.children.length === 0) {
        panel.appendChild(buildPricingPanelContent(model, idx));
      }
      panel.style.display = '';
    }

    function buildPricingPanelContent(model, idx) {
      var accent = getAccentColor();
      var badgeBg = rgba(accent, 0.12) || 'rgba(44, 95, 45, 0.12)';
      var badgeBorder = rgba(accent, 0.22) || 'rgba(44, 95, 45, 0.22)';

      var wrap = document.createElement('div');
      wrap.className = 'space-y-3';

      for (var i = 0; i < model.rows.length; i++) {
        var r = model.rows[i];
        if (r.type === 'group') {
          var g = document.createElement('div');
          g.className = 'pt-3';
          var gt = document.createElement('div');
          gt.className = 'text-xs font-semibold uppercase tracking-[0.18em] text-slate';
          gt.textContent = r.title || '';
          g.appendChild(gt);
          wrap.appendChild(g);
          continue;
        }

        if (r.type !== 'item') continue;

        var row = document.createElement('div');
        row.className = 'flex items-start justify-between gap-4 border-t border-black/10 pt-3';

        var left = document.createElement('div');
        var tt = document.createElement('div');
        tt.className = 'text-sm font-medium text-night';
        tt.textContent = r.title || '';
        left.appendChild(tt);
        if (r.desc) {
          var dd = document.createElement('div');
          dd.className = 'mt-1 text-xs text-slate';
          dd.textContent = r.desc;
          left.appendChild(dd);
        }

        var right = document.createElement('div');
        right.className = 'shrink-0';

        var val = (r.values && r.values[idx] != null ? r.values[idx] : '').trim();
        if (val === '✓') {
          var badge = document.createElement('span');
          badge.className = 'inline-flex items-center justify-center w-6 h-6 rounded-full border';
          badge.style.backgroundColor = badgeBg;
          badge.style.borderColor = badgeBorder;
          badge.style.color = accent;

          var check = document.createElement('span');
          check.setAttribute('aria-hidden', 'true');
          check.className = 'text-xs';
          check.textContent = '✓';

          badge.appendChild(check);
          right.appendChild(badge);
        } else {
          var span = document.createElement('span');
          if (!val || val === '—' || val === '-') {
            span.className = 'text-slate';
            span.textContent = '—';
          } else {
            span.className = 'text-sm text-night';
            span.textContent = val;
          }
          right.appendChild(span);
        }

        row.appendChild(left);
        row.appendChild(right);
        wrap.appendChild(row);
      }

      return wrap;
    }
  }

  function initPolicyTabs() {
    var containers = document.querySelectorAll('[data-nb-policy="1"]');
    if (!containers || containers.length === 0) return;

    function getOffset(container) {
      try {
        var raw = container.getAttribute('data-nb-policy-scroll-offset') || '0';
        var n = parseFloat(String(raw));
        return isFinite(n) ? n : 0;
      } catch (_e) {
        return 0;
      }
    }

    function scrollToId(id, offset) {
      try {
        var el = document.getElementById(String(id || ''));
        if (!el) return false;
        var rect = el.getBoundingClientRect();
        var top = rect.top + (window.pageYOffset || 0) - (offset || 0);
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        try {
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', '#' + String(id));
          } else {
            window.location.hash = '#' + String(id);
          }
        } catch (_e2) {}
        return true;
      } catch (_e3) {
        return false;
      }
    }

    function setActive(container, tab) {
      var next = tab === 'simple' ? 'simple' : 'legal';
      try {
        container.setAttribute('data-nb-policy-active', next);
      } catch (_e) {}

      var panes = container.querySelectorAll('[data-nb-policy-pane]');
      forEachNode(panes, function (p) {
        var v = p.getAttribute('data-nb-policy-pane');
        var isActive = v === next;
        if (isActive) p.classList.remove('hidden');
        else p.classList.add('hidden');
        p.setAttribute('aria-hidden', isActive ? 'false' : 'true');
      });

      var tocs = container.querySelectorAll('[data-nb-policy-toc]');
      forEachNode(tocs, function (t) {
        var v = t.getAttribute('data-nb-policy-toc');
        var isActive = v === next;
        if (isActive) t.classList.remove('hidden');
        else t.classList.add('hidden');
        t.setAttribute('aria-hidden', isActive ? 'false' : 'true');
      });

      var btns = container.querySelectorAll('[data-nb-policy-tab]');
      forEachNode(btns, function (b) {
        var v = b.getAttribute('data-nb-policy-tab');
        b.setAttribute('aria-pressed', v === next ? 'true' : 'false');
      });
    }

    forEachNode(containers, function (container) {
      if (container.__nbPolicyBound) return;
      container.__nbPolicyBound = true;

      var def = (container.getAttribute('data-nb-policy-default') || 'legal') === 'simple' ? 'simple' : 'legal';
      setActive(container, def);

      container.addEventListener('click', function (e) {
        var t = e && e.target;
        if (!t) return;

        var btn = t.closest ? t.closest('[data-nb-policy-tab]') : null;
        if (btn && container.contains(btn)) {
          e.preventDefault();
          var v = btn.getAttribute('data-nb-policy-tab');
          setActive(container, v === 'simple' ? 'simple' : 'legal');
          return;
        }

        var a = t.closest ? t.closest('a[href^="#"]') : null;
        if (a && container.contains(a)) {
          var href = a.getAttribute('href') || '';
          var id = String(href).replace(/^#/, '');
          if (!id) return;
          var offset = getOffset(container);
          if (offset > 0) {
            var ok = scrollToId(id, offset);
            if (ok) e.preventDefault();
          }
        }
      });
    });
  }

  function initCodeEmbeds() {
    var roots = document.querySelectorAll('[data-nb-code-embed="1"]');
    if (!roots || roots.length === 0) return;

    function escapeAttr(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/"/g, '&quot;');
    }

    function parseUrls(raw) {
      return String(raw || '')
        .split(/\r?\n/)
        .map(function (s) { return String(s || '').trim(); })
        .filter(function (s) { return !!s; })
        .filter(function (u) { return !/^javascript:/i.test(u); });
    }

    function buildSrcDoc(cfg) {
      var mode = String((cfg && cfg.mode) || 'split');
      var runJs = !(cfg && cfg.runJs === false);

      if (mode === 'full') {
        var full = String((cfg && cfg.fullCode) || '');
        return full && full.trim() ? full : '<!doctype html><meta charset="utf-8" /><body style="margin:0">(empty)</body>';
      }

      var html = String((cfg && cfg.html) || '');
      var css = String((cfg && cfg.css) || '');
      var js = String((cfg && cfg.js) || '');
      var externalCss = parseUrls(cfg && cfg.externalCssUrls);
      var externalJs = parseUrls(cfg && cfg.externalJsUrls);
      var baseHref = String((document && document.baseURI) || '');
      var baseTag = baseHref ? '<base href="' + escapeAttr(baseHref) + '">' : '';

      var linksCss = externalCss
        .map(function (u) { return '<link rel="stylesheet" href="' + escapeAttr(u) + '\">'; })
        .join('');
      var scriptsJs = externalJs
        .map(function (u) { return '<script src="' + escapeAttr(u) + '"></script>'; })
        .join('');

      return (
        '<!doctype html><html><head><meta charset="utf-8">' +
        baseTag +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        linksCss +
        '<style>' + css + '</style>' +
        '</head><body>' +
        html +
        (runJs ? scriptsJs : '') +
        (runJs ? '<script>' + js + '\n</script>' : '') +
        '</body></html>'
      );
    }

    function applyInlineHeight(mount, container, cfg) {
      var mode = String((cfg && cfg.inlineHeightMode) || 'auto');
      var css = String((cfg && cfg.inlineHeightCss) || '').trim();

      try {
        mount.style.height = '';
        container.style.height = '';
      } catch (_e0) {}

      if (mode === 'full') {
        try {
          mount.style.height = '100%';
          container.style.height = '100%';
        } catch (_e1) {}
        return;
      }

      if (mode === 'custom' && css) {
        try {
          if (/%\s*$/.test(css)) {
            mount.style.height = css;
            container.style.height = '100%';
          } else {
            container.style.height = css;
          }
        } catch (_e2) {}
      }
    }

    function mountInline(mount, cfg) {
      var mode = String((cfg && cfg.mode) || 'split');
      var runJs = !(cfg && cfg.runJs === false);
      var css = mode === 'split' ? String((cfg && cfg.css) || '') : '';
      var html = mode === 'split' ? String((cfg && cfg.html) || '') : String((cfg && cfg.fullCode) || '');
      var js = mode === 'split' ? String((cfg && cfg.js) || '') : '';

      var container = document.createElement('div');
      container.setAttribute('data-nb-code-embed-inline', '1');

      if (css && css.trim()) {
        var style = document.createElement('style');
        style.textContent = css;
        container.appendChild(style);
      }

      var tpl = document.createElement('template');
      tpl.innerHTML = html || '';
      container.appendChild(tpl.content);

      var scripts = container.querySelectorAll('script');
      forEachNode(scripts, function (s) {
        try {
          var repl = document.createElement('script');
          for (var i = 0; i < s.attributes.length; i++) {
            var a = s.attributes[i];
            if (a && a.name) repl.setAttribute(a.name, a.value);
          }
          repl.text = s.text || s.textContent || '';
          if (s.parentNode) s.parentNode.replaceChild(repl, s);
        } catch (_e) {}
      });

      if (runJs && js && js.trim()) {
        var se = document.createElement('script');
        se.textContent = js;
        container.appendChild(se);
      }

      applyInlineHeight(mount, container, cfg);

      mount.appendChild(container);
    }

    forEachNode(roots, function (root) {
      if (!root || !root.querySelector) return;
      if (root.__nbCodeEmbedBound) return;
      root.__nbCodeEmbedBound = true;

      var script = root.querySelector('script[data-nb-code-embed-config="1"]');
      if (!script) return;

      var cfg = {};
      try {
        cfg = JSON.parse(String(script.textContent || '{}') || '{}');
      } catch (_e2) {
        cfg = {};
      }

      var mount = root.querySelector('[data-nb-code-embed-mount="1"]') || root;
      try {
        while (mount.firstChild) mount.removeChild(mount.firstChild);
      } catch (_e3) {}

      var renderMode = String((cfg && cfg.renderMode) || root.getAttribute('data-nb-code-render') || 'iframe');
      if (renderMode === 'inline') {
        mountInline(mount, cfg);
        return;
      }

      var iframe = document.createElement('iframe');
      var sandboxOn = !(cfg && cfg.sandbox === false);
      if (sandboxOn) iframe.setAttribute('sandbox', 'allow-scripts');
      iframe.setAttribute('loading', 'lazy');
      iframe.style.width = '100%';
      iframe.style.border = '0';
      iframe.style.display = 'block';

      var fallbackPx = (function () {
        var h = parseFloat(String((cfg && cfg.heightPx) != null ? cfg.heightPx : ''));
        return isFinite(h) && h > 0 ? String(h) + 'px' : '320px';
      })();

      var heightCssRaw = String((cfg && cfg.heightCss) || '').trim();
      if (heightCssRaw) {
        iframe.style.minHeight = fallbackPx;
        if (/%\s*$/.test(heightCssRaw)) {
          try {
            mount.style.height = heightCssRaw;
            mount.style.minHeight = fallbackPx;
          } catch (_eH) {}
          iframe.style.height = '100%';
        } else {
          iframe.style.height = heightCssRaw;
        }
      } else {
        iframe.style.height = fallbackPx;
      }

      try {
        iframe.srcdoc = buildSrcDoc(cfg);
      } catch (_e4) {
        iframe.srcdoc = '<!doctype html><meta charset="utf-8" /><body style="margin:0">(error)</body>';
      }

      mount.appendChild(iframe);
    });
  }

  /* ───────────────────────────────────────────────────────────
     Lightbox для gallery блоков
     Обрабатывает элементы с data-nb-lightbox-tile="1"
  ─────────────────────────────────────────────────────────────── */

  var lightboxOverlay = null;
  var lightboxItems = [];
  var lightboxIndex = 0;

  function createLightboxOverlay() {
    if (lightboxOverlay) return lightboxOverlay;

    var overlay = document.createElement('div');
    overlay.id = 'nb-lightbox-overlay';
    overlay.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;align-items:center;justify-content:center;padding:1rem;';
    overlay.innerHTML = [
      '<div style="position:absolute;inset:0;background:rgba(0,0,0,0.85);backdrop-filter:blur(4px)" data-nb-lightbox-backdrop></div>',
      '<div style="position:relative;max-width:90vw;max-height:90vh;display:flex;flex-direction:column;align-items:center">',
      '  <button type="button" data-nb-lightbox-close style="position:absolute;top:-40px;right:0;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.2);color:#fff;cursor:pointer;display:grid;place-items:center;font-size:18px" title="Закрыть">&times;</button>',
      '  <button type="button" data-nb-lightbox-prev style="position:absolute;left:-50px;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.2);color:#fff;cursor:pointer;display:grid;place-items:center;font-size:20px" title="Назад">&#8249;</button>',
      '  <button type="button" data-nb-lightbox-next style="position:absolute;right:-50px;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.2);color:#fff;cursor:pointer;display:grid;place-items:center;font-size:20px" title="Вперёд">&#8250;</button>',
      '  <img data-nb-lightbox-img style="max-width:100%;max-height:80vh;object-fit:contain;border-radius:12px;box-shadow:0 25px 50px -12px rgba(0,0,0,0.5)" alt="">',
      '  <div data-nb-lightbox-caption style="margin-top:12px;text-align:center;color:#fff;max-width:600px"></div>',
      '</div>',
    ].join('');

    document.body.appendChild(overlay);
    lightboxOverlay = overlay;

    // Event handlers
    overlay.querySelector('[data-nb-lightbox-backdrop]').addEventListener('click', closeLightbox);
    overlay.querySelector('[data-nb-lightbox-close]').addEventListener('click', closeLightbox);
    overlay.querySelector('[data-nb-lightbox-prev]').addEventListener('click', function () { showLightboxAt(lightboxIndex - 1); });
    overlay.querySelector('[data-nb-lightbox-next]').addEventListener('click', function () { showLightboxAt(lightboxIndex + 1); });

    return overlay;
  }

  function openLightbox(items, startIndex) {
    if (!items || !items.length) return;
    lightboxItems = items;
    lightboxIndex = Math.max(0, Math.min(items.length - 1, startIndex || 0));

    var overlay = createLightboxOverlay();
    overlay.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    showLightboxAt(lightboxIndex);

    // Keyboard navigation
    document.addEventListener('keydown', lightboxKeyHandler);
  }

  function closeLightbox() {
    if (!lightboxOverlay) return;
    lightboxOverlay.style.display = 'none';
    document.body.style.overflow = '';
    document.removeEventListener('keydown', lightboxKeyHandler);
  }

  function showLightboxAt(index) {
    if (!lightboxOverlay || !lightboxItems.length) return;

    // Wrap around
    if (index < 0) index = lightboxItems.length - 1;
    if (index >= lightboxItems.length) index = 0;
    lightboxIndex = index;

    var item = lightboxItems[index];
    var img = lightboxOverlay.querySelector('[data-nb-lightbox-img]');
    var captionEl = lightboxOverlay.querySelector('[data-nb-lightbox-caption]');
    var prevBtn = lightboxOverlay.querySelector('[data-nb-lightbox-prev]');
    var nextBtn = lightboxOverlay.querySelector('[data-nb-lightbox-next]');

    if (img) {
      img.src = item.src || '';
      img.alt = item.alt || '';
    }

    if (captionEl) {
      var parts = [];
      if (item.caption) parts.push('<strong>' + item.caption + '</strong>');
      if (item.subcaption) parts.push('<span style="opacity:0.8">' + item.subcaption + '</span>');
      captionEl.innerHTML = parts.join('<br>');
      captionEl.style.display = parts.length ? 'block' : 'none';
    }

    // Show/hide nav buttons
    var showNav = lightboxItems.length > 1;
    if (prevBtn) prevBtn.style.display = showNav ? 'grid' : 'none';
    if (nextBtn) nextBtn.style.display = showNav ? 'grid' : 'none';
  }

  function lightboxKeyHandler(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLightbox();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      showLightboxAt(lightboxIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      showLightboxAt(lightboxIndex + 1);
    }
  }

  function initLightboxTiles() {
    var tiles = document.querySelectorAll('[data-nb-lightbox-tile="1"]');
    if (!tiles.length) return;

    // Group tiles by lightbox-group
    var groups = {};
    forEachNode(tiles, function (tile) {
      var group = tile.getAttribute('data-nb-lightbox-group') || 'default';
      if (!groups[group]) groups[group] = [];
      
      // Get alt from inner img if exists
      var innerImg = tile.querySelector('img');
      var altText = innerImg ? (innerImg.getAttribute('alt') || '') : '';
      
      groups[group].push({
        el: tile,
        src: tile.getAttribute('data-nb-lightbox-src') || '',
        alt: altText,
        caption: tile.getAttribute('data-nb-lightbox-caption') || '',
        subcaption: tile.getAttribute('data-nb-lightbox-subcaption') || '',
        index: parseInt(tile.getAttribute('data-nb-lightbox-index') || '0', 10)
      });
    });

    // Bind click handlers
    Object.keys(groups).forEach(function (groupName) {
      var items = groups[groupName].sort(function (a, b) { return a.index - b.index; });
      items.forEach(function (item, idx) {
        if (item.el.__nbLightboxBound) return;
        item.el.__nbLightboxBound = true;

        item.el.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          openLightbox(items, idx);
        });
      });
    });
  }

  /**
   * ──────────────────────────────────────
   * Scroll Animations (fade-in, stagger)
   * ──────────────────────────────────────
   * Обрабатывает элементы с data-nb-animate="true"
   */
  function initScrollAnimations() {
    var animatedElements = document.querySelectorAll('[data-nb-animate="true"], [data-nb-reveal="1"], [data-nb-reveal="true"], [data-nb-reveal], .nb-reveal');
    if (!animatedElements.length) return;

    var prefersReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduce) {
      forEachNode(animatedElements, function (el) {
        try {
          el.style.opacity = '1';
          el.style.transform = 'none';
          el.style.filter = 'none';
          el.style.animation = 'none';
          el.style.transition = 'none';
        } catch (_e0) {}
      });
      return;
    }

    function isMobile() {
      try {
        return window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
      } catch (_e) {
        return false;
      }
    }

    function isRevealDesktopOnly() {
      var v = '';
      try { v = String(getCssVar('--nb-reveal-desktop-only') || '').trim(); } catch (_e0) {}
      if (!v) {
        try { v = String(document.documentElement.getAttribute('data-nb-reveal-desktop-only') || '').trim(); } catch (_e1) {}
      }
      if (!v) return false;
      return v === '1' || v === 'true' || v === 'yes';
    }

    if (isRevealDesktopOnly() && isMobile()) {
      forEachNode(animatedElements, function (el) {
        try {
          el.style.opacity = '1';
          el.style.transform = 'none';
          el.style.filter = 'none';
          el.style.animation = 'none';
          el.style.transition = 'none';
        } catch (_e0) {}
      });
      return;
    }

    function parsePx(v) {
      var s = String(v || '').trim();
      if (!s) return NaN;
      var m = s.match(/(-?\d+(?:\.\d+)?)\s*px?/i);
      return m ? parseFloat(m[1]) : parseFloat(s);
    }

    function getRevealDistance(el) {
      var raw = '';
      try { raw = el.getAttribute('data-nb-reveal-distance') || ''; } catch (_e) {}
      var n = parsePx(raw);
      if (!isNaN(n)) return Math.max(0, Math.min(60, Math.round(n)));
      var css = getCssVar('--nb-reveal-distance');
      var c = parsePx(css);
      if (!isNaN(c)) return Math.max(0, Math.min(60, Math.round(c)));
      return 16;
    }

    function getRevealStyle(el) {
      try {
        var s = String(el.getAttribute('data-nb-reveal-style') || '').trim();
        if (s) return s;
      } catch (_e) {}
      try {
        var node = el && el.parentElement;
        while (node && node !== document.documentElement) {
          var a = String(node.getAttribute('data-nb-reveal-style') || '').trim();
          if (a) return a;
          node = node.parentElement;
        }
      } catch (_e2) {}
      try {
        var root = document.documentElement;
        var r = String(root && root.getAttribute ? (root.getAttribute('data-nb-reveal-style') || '') : '').trim();
        if (r) return r;
      } catch (_e3) {}
      var css = String(getCssVar('--nb-reveal-style') || '').trim();
      if (css) return css;
      return 'fade-up';
    }

    function getRevealDuration() {
      var v = getCssVar('--nb-reveal-duration');
      if (!v) v = getCssVar('--animation-speed');
      if (!v) return '0.6s';
      if (/^\d+(?:\.\d+)?ms$/i.test(v) || /^\d+(?:\.\d+)?s$/i.test(v)) return v;
      var n = parseFloat(v);
      if (!isNaN(n)) return n + 's';
      return '0.6s';
    }

    function getRevealEasing() {
      var v = '';
      try { v = String(getCssVar('--nb-reveal-easing') || '').trim(); } catch (_e) {}
      if (v) return v;
      return 'ease-out';
    }

    function getRevealStagger() {
      var v = getCssVar('--nb-reveal-stagger');
      var n = parsePx(v);
      if (!isNaN(n)) return Math.max(0, Math.min(300, Math.round(n)));
      return 0;
    }

    function getRevealEffect(style, dist) {
      var d = isFinite(dist) ? dist : 16;
      if (style === 'fade') return { x: 0, y: 0, scale: 1, rotate: 0, blur: 0 };
      if (style === 'from-left') return { x: -d, y: 0, scale: 1, rotate: 0, blur: 0 };
      if (style === 'from-right') return { x: d, y: 0, scale: 1, rotate: 0, blur: 0 };
      if (style === 'scale') return { x: 0, y: 0, scale: 0.9, rotate: 0, blur: 0 };
      if (style === 'blur') return { x: 0, y: 0, scale: 1, rotate: 0, blur: 10 };
      if (style === 'rotate') return { x: 0, y: Math.round(d * 0.4), scale: 1, rotate: -5, blur: 0 };
      return { x: 0, y: d, scale: 0.98, rotate: 0, blur: 0 };
    }

    function applyInitial(el) {
      var style = getRevealStyle(el);
      var dist = getRevealDistance(el);
      var fx = getRevealEffect(style, dist);
      try {
        el.style.willChange = 'transform, opacity';
        el.style.opacity = '0';
        el.style.animation = 'none';
        el.style.transform = 'translateY(' + fx.y + 'px) translateX(' + fx.x + 'px) scale(' + fx.scale + ') rotate(' + fx.rotate + 'deg)';
        el.style.filter = fx.blur ? ('blur(' + fx.blur + 'px)') : 'none';
      } catch (_e) {}
    }

    function applyVisible(el) {
      var delayAttr = '';
      try { delayAttr = String(el.getAttribute('data-nb-animate-delay') || '').trim(); } catch (_e0) {}
      var delay = parseInt(delayAttr || '0', 10);
      if (!isFinite(delay) || delay < 0) delay = 0;

      if (!delayAttr) {
        var idxRaw = '';
        try { idxRaw = String(el.getAttribute('data-nb-reveal-index') || '').trim(); } catch (_e1) {}
        var idx = parseInt(idxRaw || '', 10);
        var stagger = getRevealStagger();
        if (isFinite(idx) && idx >= 0 && stagger > 0) {
          delay = idx * stagger;
        }
      }
      var dur = getRevealDuration();
      var easing = getRevealEasing();
      setTimeout(function () {
        try {
          el.style.transition = 'opacity ' + dur + ' ' + easing + ', transform ' + dur + ' ' + easing + ', filter ' + dur + ' ' + easing;
          el.style.opacity = '1';
          el.style.transform = 'translateY(0) translateX(0) scale(1) rotate(0deg)';
          el.style.filter = 'blur(0px)';
        } catch (_e2) {}
      }, delay);
    }

    // Fallback для браузеров без IntersectionObserver
    if (!('IntersectionObserver' in window)) {
      forEachNode(animatedElements, function (el) {
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.style.filter = 'none';
        el.style.animation = 'none';
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          applyVisible(el);
          observer.unobserve(el);
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: '50px'
    });

    forEachNode(animatedElements, function (el) {
      // Avoid flicker for elements already in viewport.
      try {
        var rect = el.getBoundingClientRect();
        var inView = rect && rect.top < (window.innerHeight * 0.95) && rect.bottom > 0;
        if (inView) {
          el.style.opacity = '1';
          el.style.transform = 'none';
          el.style.filter = 'none';
          el.style.animation = 'none';
          return;
        }
      } catch (_eView) {}

      applyInitial(el);
      observer.observe(el);
    });
  }

  /**
   * ──────────────────────────────────────
   * Parallax Effect
   * ──────────────────────────────────────
   * Обрабатывает элементы с data-nb-parallax="true"
   */
  function initParallax() {
    var parallaxContainers = document.querySelectorAll('[data-nb-parallax="true"]');
    if (!parallaxContainers.length) return;

    var ticking = false;

    function updateParallax() {
      forEachNode(parallaxContainers, function (container) {
        var img = container.querySelector('img');
        if (!img) return;

        var rect = container.getBoundingClientRect();
        var windowHeight = window.innerHeight;
        var scrollProgress = (windowHeight - rect.top) / (windowHeight + rect.height);
        var clampedProgress = Math.max(0, Math.min(1, scrollProgress));
        var translateY = (clampedProgress - 0.5) * 20;
        
        img.style.transform = 'translateY(' + translateY + 'px) scale(1.1)';
      });
      ticking = false;
    }

    function onScroll() {
      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    updateParallax();
  }

  function initTypingText() {
    var roots = document.querySelectorAll('[data-nb-typing="1"], [data-nb-typing]');
    if (!roots || roots.length === 0) return;

    var prefersReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function parseIntSafe(raw, fallback) {
      var n = parseInt(String(raw == null ? '' : raw), 10);
      return isFinite(n) ? n : fallback;
    }

    forEachNode(roots, function (root) {
      if (!root || root.__nbTypingBound) return;
      root.__nbTypingBound = true;

      var source = root.querySelector && root.querySelector('[data-nb-typing-source="1"], [data-nb-typing-source]');
      var target = root.querySelector && root.querySelector('[data-nb-typing-target="1"], [data-nb-typing-target]');
      if (!source || !target) return;

      var fullHtml = String(source.innerHTML || '');
      var fullText = String(source.textContent || '');

      // If reduced motion — keep the static text (source) visible.
      if (prefersReduce) {
        try {
          target.style.display = 'none';
          source.style.display = '';
        } catch (_e0) {}
        return;
      }

      // Switch to animated mode: show target, hide source.
      try {
        source.style.display = 'none';
        target.style.display = '';
      } catch (_e1) {}

      // Build target DOM: typed text + optional cursor.
      var outSpan = document.createElement('span');
      outSpan.setAttribute('data-nb-typing-out', '1');
      var cursorSpan = document.createElement('span');
      cursorSpan.setAttribute('data-nb-typing-cursor', '1');
      cursorSpan.setAttribute('aria-hidden', 'true');
      try {
        target.innerHTML = '';
        target.appendChild(outSpan);
        target.appendChild(cursorSpan);
      } catch (_e2) {}

      var speed = Math.max(10, Math.min(250, parseIntSafe(root.getAttribute('data-nb-typing-speed'), 40) || 40));
      var delay = Math.max(0, Math.min(10000, parseIntSafe(root.getAttribute('data-nb-typing-delay'), 250) || 0));
      var loop = String(root.getAttribute('data-nb-typing-loop') || '') === '1';
      var cursorOn = String(root.getAttribute('data-nb-typing-cursor') || '') !== '0';
      var cursorChar = String(root.getAttribute('data-nb-typing-cursor-char') || '│');

      var i = 0;
      var timer = 0;

      function render() {
        if (!root || (root.isConnected === false)) return;
        try {
          outSpan.textContent = fullText.slice(0, i);
          cursorSpan.textContent = cursorOn && i < fullText.length ? cursorChar : '';
        } catch (_eR) {}
      }

      function finishCycle() {
        try {
          cursorSpan.textContent = '';
        } catch (_eF0) {}
        // Final state must match source markup (accent/highlight spans etc.)
        try {
          target.innerHTML = fullHtml;
        } catch (_eF1) {
          try {
            target.textContent = fullText;
          } catch (_eF2) {}
        }
      }

      function scheduleNext(ms) {
        try {
          if (timer) clearTimeout(timer);
        } catch (_eT0) {}
        timer = setTimeout(tick, ms);
      }

      function tick() {
        if (!root || (root.isConnected === false)) return;

        i += 1;
        if (i > fullText.length) {
          finishCycle();
          if (!loop) return;

          // Restart: rebuild target DOM after a short pause.
          i = 0;
          outSpan = document.createElement('span');
          outSpan.setAttribute('data-nb-typing-out', '1');
          cursorSpan = document.createElement('span');
          cursorSpan.setAttribute('data-nb-typing-cursor', '1');
          cursorSpan.setAttribute('aria-hidden', 'true');
          try {
            target.innerHTML = '';
            target.appendChild(outSpan);
            target.appendChild(cursorSpan);
          } catch (_eRebuild) {}
          render();
          scheduleNext(700);
          return;
        }

        render();
        scheduleNext(speed);
      }

      // initial
      render();
      scheduleNext(delay);
    });
  }

  function initCounters() {
    var nodes = document.querySelectorAll('[data-nb-counter="true"], [data-nb-counter]');
    if (!nodes || nodes.length === 0) return;

    var prefersReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function formatNumber(value, format, decimals) {
      var safeDecimals = Math.max(0, Math.min(3, parseInt(decimals || '0', 10) || 0));
      if (format === 'compact') {
        return new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: safeDecimals }).format(value);
      }
      return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: safeDecimals, maximumFractionDigits: safeDecimals }).format(value);
    }

    function animateEl(el) {
      var animateFlag = String(el.getAttribute('data-count-animate') || '');
      if (animateFlag === '0' || animateFlag === 'false') return;
      var to = parseFloat(el.getAttribute('data-count-to') || '0') || 0;
      var prefix = el.getAttribute('data-count-prefix') || '';
      var suffix = el.getAttribute('data-count-suffix') || '';
      var format = el.getAttribute('data-count-format') || 'default';
      var decimals = el.getAttribute('data-count-decimals') || '0';
      var duration = parseInt(el.getAttribute('data-count-duration') || '1200', 10) || 1200;
      var start = null;

      function tick(now) {
        if (!start) start = now;
        var progress = Math.min(1, (now - start) / duration);
        var current = to * progress;
        el.textContent = '' + prefix + formatNumber(current, format, decimals) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }

    forEachNode(nodes, function (el) {
      if (el.getAttribute('data-nb-counter-animated') === 'true') return;
      el.setAttribute('data-nb-counter-animated', 'true');
      if (prefersReduce) return;
      animateEl(el);
    });
  }

  function initSearchBlocks() {
    var blocks = document.querySelectorAll('[data-nb-search-block]');
    if (!blocks || blocks.length === 0) return;

    var indexCache = {};

    function escapeHtml(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function escapeRegExp(s) {
      return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function highlightText(text, query, color) {
      if (!query) return escapeHtml(text);
      var safe = escapeHtml(text);
      var rx = new RegExp(escapeRegExp(query), 'ig');
      return safe.replace(rx, function (m) {
        return '<mark style="background:' + color + ';padding:0 2px;border-radius:3px;">' + m + '</mark>';
      });
    }

    function buildSnippet(text, query, maxLen) {
      var t = String(text || '').trim();
      if (!t) return '';
      if (!query) return t.slice(0, maxLen);
      var low = t.toLowerCase();
      var idx = low.indexOf(String(query || '').toLowerCase());
      if (idx < 0) return t.slice(0, maxLen);
      var start = Math.max(0, idx - Math.floor(maxLen / 3));
      var end = Math.min(t.length, start + maxLen);
      var prefix = start > 0 ? '…' : '';
      var suffix = end < t.length ? '…' : '';
      return prefix + t.slice(start, end) + suffix;
    }

    function fetchIndex(url) {
      var key = resolveRootHref(String(url || '').trim() || 'search-index.json');
      if (indexCache[key]) return indexCache[key];
      indexCache[key] = fetch(key).then(function (r) { return r.json(); }).catch(function () { return null; });
      return indexCache[key];
    }

    function searchLocal(query, maxResults) {
      var nodes = document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li');
      var items = [];
      var pageTitle = String(document.title || '').trim() || 'Страница';
      var q = String(query || '').toLowerCase();
      forEachNode(nodes, function (el) {
        if (items.length >= maxResults) return;
        var text = String(el.textContent || '').trim();
        if (!text) return;
        if (text.toLowerCase().indexOf(q) < 0) return;
        var anchorEl = el.closest ? el.closest('[id]') : null;
        var anchor = String((el.id || (anchorEl && anchorEl.id) || '')).trim();
        var url = anchor ? ('#' + anchor) : '#';
        items.push({ title: pageTitle, url: url, text: text });
      });
      return items;
    }

    function searchGlobal(query, index, maxResults) {
      var pages = index && Array.isArray(index.pages) ? index.pages : [];
      var out = [];
      var q = String(query || '').toLowerCase();
      for (var i = 0; i < pages.length && out.length < maxResults; i++) {
        var p = pages[i] || {};
        var title = String(p.title || '');
        var text = String(p.text || '');
        if (title.toLowerCase().indexOf(q) >= 0 || text.toLowerCase().indexOf(q) >= 0) {
          out.push({ title: title || 'Страница', url: String(p.url || '#'), text: text });
        }
      }
      return out;
    }

    forEachNode(blocks, function (block) {
      if (!block || block.__nbSearchBound) return;
      block.__nbSearchBound = true;

      var input = block.querySelector('[data-nb-search-input]');
      var clear = block.querySelector('[data-nb-search-clear]');
      var statusEl = block.querySelector('[data-nb-search-status]');
      var resultsEl = block.querySelector('[data-nb-search-results]');

      var mode = String(block.getAttribute('data-nb-search-mode') || 'global');
      var minLen = parseInt(block.getAttribute('data-nb-search-min') || '2', 10) || 2;
      var maxResults = Math.max(1, parseInt(block.getAttribute('data-nb-search-max') || '8', 10) || 8);
      var showSnippets = String(block.getAttribute('data-nb-search-snippets') || '1') !== '0';
      var indexUrl = String(block.getAttribute('data-nb-search-index') || 'search-index.json');
      var serverUrl = String(block.getAttribute('data-nb-search-server') || '');
      var highlightColor = String(block.getAttribute('data-nb-search-highlight') || '#FFF3A0');
      var emptyText = String(block.getAttribute('data-nb-search-empty') || 'Введите запрос для поиска.');
      var loadingText = String(block.getAttribute('data-nb-search-loading') || 'Ищу…');
      var noneText = String(block.getAttribute('data-nb-search-none') || 'Ничего не найдено.');

      function setStatus(txt) { if (statusEl) statusEl.textContent = txt || ''; }
      function setResults(items, query) {
        if (!resultsEl) return;
        if (!items || !items.length) { resultsEl.innerHTML = ''; return; }
        var html = items.map(function (item) {
          var titleHtml = highlightText(item.title || '', query, highlightColor);
          var snippetRaw = showSnippets ? buildSnippet(item.text || '', query, 180) : '';
          var snippetHtml = showSnippets ? highlightText(snippetRaw, query, highlightColor) : '';
          var href = resolveRootHref(item.url || '#');
          return '<a href="' + escapeHtml(href || '#') + '" class="block rounded-2xl border border-light-gray bg-white/90 p-4 hover:shadow-nordic transition">'
            + '<div class="text-sm font-semibold text-night">' + titleHtml + '</div>'
            + (showSnippets ? '<div class="mt-2 text-xs text-slate">' + snippetHtml + '</div>' : '')
            + '</a>';
        }).join('');
        resultsEl.innerHTML = html;
      }

      var timer = 0;
      function runSearch() {
        if (!input) return;
        var q = String(input.value || '').trim();
        if (clear) clear.style.display = q ? '' : 'none';
        if (!q || q.length < minLen) {
          setResults([], q);
          setStatus(emptyText);
          return;
        }

        setStatus(loadingText);

        function finish(items) {
          setResults(items, q);
          setStatus(items && items.length ? '' : noneText);
        }

        if (mode === 'local') {
          finish(searchLocal(q, maxResults));
          return;
        }

        if (mode === 'server') {
          if (!serverUrl) return finish([]);
          var url = serverUrl.indexOf('?') >= 0 ? (serverUrl + '&q=' + encodeURIComponent(q)) : (serverUrl + '?q=' + encodeURIComponent(q));
          fetch(url)
            .then(function (r) { return r.json(); })
            .then(function (json) {
              var items = Array.isArray(json) ? json : (Array.isArray(json && json.items) ? json.items : []);
              finish(items);
            })
            .catch(function () { finish([]); });
          return;
        }

        fetchIndex(indexUrl).then(function (index) {
          if (!index) return finish([]);
          finish(searchGlobal(q, index, maxResults));
        });
      }

      if (input && !input.__nbSearchBound) {
        input.__nbSearchBound = true;
        input.addEventListener('input', function () {
          if (timer) clearTimeout(timer);
          timer = setTimeout(runSearch, 250);
        });
      }

      if (clear && !clear.__nbSearchClearBound) {
        clear.__nbSearchClearBound = true;
        clear.addEventListener('click', function (e) {
          e.preventDefault();
          if (input) input.value = '';
          setResults([], '');
          setStatus(emptyText);
          if (clear) clear.style.display = 'none';
        });
      }

      setStatus(emptyText);
    });
  }

  function initEstimateCalculators() {
    var roots = by('[data-nb-est]');
    if (!roots || !roots.length) return;

    function parseNumber(raw) {
      var s = String(raw == null ? '' : raw).trim();
      if (!s) return 0;
      var cleaned = s.replace(/[^0-9.,\-]/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
      var n = parseFloat(cleaned);
      return isFinite(n) ? n : 0;
    }

    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }

    function roundToStep(v, step) {
      var st = parseNumber(step);
      if (!isFinite(st) || st <= 0) return v;
      return Math.round(v / st) * st;
    }

    function fmtMoney(n) {
      var v = Math.round(n || 0);
      try {
        return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
      } catch (_e) {
        return String(v);
      }
    }

    function fmtQty(n) {
      var v = isFinite(n) ? n : 0;
      return Math.abs(v % 1) > 1e-9 ? v.toFixed(2) : String(Math.round(v));
    }

    function readJsonAttr(root, attrName) {
      if (!root || !root.getAttribute) return null;
      var raw = String(root.getAttribute(attrName) || '').trim();
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (_e) {
        return null;
      }
    }

    function getQtyEl(root, id) {
      return root && root.querySelector ? root.querySelector('[data-nb-est-qty="' + id + '"]') : null;
    }

    function getToggleEl(root, id) {
      return root && root.querySelector ? root.querySelector('[data-nb-est-toggle="' + id + '"]') : null;
    }

    function setOut(root, key, text) {
      if (!root || !root.querySelectorAll) return;
      var nodes = root.querySelectorAll('[data-nb-est-out="' + key + '"]');
      forEachNode(nodes, function (el) {
        try {
          el.textContent = String(text == null ? '' : text);
        } catch (_e) {}
      });
    }

    function setOutDisplay(root, key, on) {
      if (!root || !root.querySelectorAll) return;
      var nodes = root.querySelectorAll('[data-nb-est-out="' + key + '"]');
      forEachNode(nodes, function (el) {
        try {
          el.style.display = on ? '' : 'none';
        } catch (_e) {}
      });
    }

    function setLineTotal(root, id, text) {
      if (!root || !root.querySelectorAll) return;
      var valueNodes = root.querySelectorAll('[data-nb-est-line-value="' + id + '"]');
      if (valueNodes && valueNodes.length) {
        forEachNode(valueNodes, function (el) {
          try {
            el.textContent = String(text == null ? '' : text);
          } catch (_e) {}
        });
        return;
      }
      // Fallback: overwrite whole line container
      var lineNodes = root.querySelectorAll('[data-nb-est-line="' + id + '"]');
      forEachNode(lineNodes, function (el) {
        try {
          el.textContent = String(text == null ? '' : text);
        } catch (_e) {}
      });
    }

    function readQty(root, item, fallback) {
      var el = getQtyEl(root, item.id);
      var raw = el && el.value != null ? el.value : fallback;
      var n = parseNumber(raw);
      if (!isFinite(n)) n = parseNumber(fallback);

      var min = isFinite(parseNumber(item.min)) ? parseNumber(item.min) : 0;
      var max = isFinite(parseNumber(item.max)) ? parseNumber(item.max) : 1e18;
      n = clamp(n, min, max);
      n = roundToStep(n, item.step);
      n = clamp(n, min, max);

      if (el) {
        try {
          if (String(el.value) !== String(n)) el.value = String(n);
        } catch (_e) {}
      }
      return n;
    }

    function readToggle(root, item, fallback) {
      var el = getToggleEl(root, item.id);
      if (el && el.checked != null) return !!el.checked;
      return !!fallback;
    }

    function recalc(root) {
      var cfg = readJsonAttr(root, 'data-nb-est-config') || {};
      var items = Array.isArray(cfg.items) ? cfg.items : [];
      var currency = String(cfg.currency || '₽').trim() || '₽';
      var rangePercent = clamp(parseNumber(cfg.rangePercent), 0, 50);
      var showBreakdown = cfg.showBreakdown !== false;

      var total = 0;
      var breakdownLines = [];

      for (var i = 0; i < items.length; i++) {
        var it = items[i] || {};
        var id = String(it.id || ('item_' + i));
        it.id = id;

        var enabled = true;
        if (it.userToggle === true) {
          enabled = readToggle(root, it, it.defaultEnabled !== false);
          try {
            var qtyEl = getQtyEl(root, id);
            if (qtyEl) qtyEl.disabled = !enabled;
          } catch (_eDis) {}
        }

        var unitPrice = Math.max(0, parseNumber(it.unitPrice));
        var qty = Math.max(0, readQty(root, it, it.qty || 0));
        var lineTotal = enabled ? qty * unitPrice : 0;
        if (!isFinite(lineTotal)) lineTotal = 0;

        setLineTotal(root, id, fmtMoney(lineTotal) + ' ' + currency);

        total += lineTotal;

        if (showBreakdown && enabled && lineTotal > 0) {
          var title = String(it.title || 'Позиция');
          var unit = String(it.unit || '').trim();
          var qtyText = qty ? (fmtQty(qty) + (unit ? (' ' + unit) : '')) : '';
          var price = fmtMoney(lineTotal) + ' ' + currency;
          if (qtyText && unitPrice) breakdownLines.push(title + ': ' + qtyText + ' × ' + fmtMoney(unitPrice) + ' = ' + price);
          else breakdownLines.push(title + ': ' + price);
        }
      }

      var min = Math.round(total * (1 - rangePercent / 100));
      var max = Math.round(total * (1 + rangePercent / 100));

      if (rangePercent > 0) setOut(root, 'range', fmtMoney(min) + '–' + fmtMoney(max) + ' ' + currency);
      else setOut(root, 'range', fmtMoney(total) + ' ' + currency);

      var bdText = breakdownLines.join('\n');
      setOut(root, 'breakdown', bdText);
      setOutDisplay(root, 'breakdown', !!(showBreakdown && breakdownLines.length));
    }

    forEachNode(roots, function (root) {
      if (!root || root.__nbEstimateBound) return;
      root.__nbEstimateBound = true;

      forEachNode(by('[data-nb-est-qty], [data-nb-est-toggle]', root), function (el) {
        try {
          el.addEventListener('input', function () { recalc(root); });
          el.addEventListener('change', function () { recalc(root); });
        } catch (_e) {}
      });

      recalc(root);
    });
  }

  onReady(function () {
    try {
      initPortableRootRelativeLinks();
    } catch (_e0) {}

    try {
      initPortableRootRelativeImages();
    } catch (_e0a) {}

    try {
      initAriaControlAccordions();
    } catch (_e) {}

    try {
      initPricingTableMobileAccordions();
    } catch (_e) {}

    try {
      initMenus();
    } catch (_e) {}

    try {
      initPricingCalculators();
    } catch (_e) {}

    try {
      initStairsMetalCalculators();
    } catch (_e) {}

    try {
      initUniversalCalculators();
    } catch (_e) {}

    try {
      initEstimateCalculators();
    } catch (_e) {}

    try {
      initContactsOffices();
    } catch (_e) {}

    try {
      initArticleToc01();
    } catch (_e) {}

    try {
      initProductsCatalogFilters();
    } catch (_e) {}

    try {
      initProductCardGalleries();
    } catch (_e) {}

    try {
      initSliders();
    } catch (_e) {}

    try {
      initOverlays();
    } catch (_e) {}

    try {
      initPolicyTabs();
    } catch (_e) {}

    try {
      initCodeEmbeds();
    } catch (_e) {}

    try {
      initLightboxTiles();
    } catch (_e) {}

    try {
      initScrollAnimations();
    } catch (_e) {}

    try {
      initParallax();
    } catch (_e) {}

    try {
      initTypingText();
    } catch (_e) {}

    try {
      initCounters();
    } catch (_e) {}

    try {
      initSearchBlocks();
    } catch (_e) {}
  });
})();
