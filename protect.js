/* Mia ai — защита от копирования (клиентская, сдерживающая) */
(function () {
  'use strict';

  // 1) Не даём встроить сайт в чужие страницы (iframe того же origin разрешён — нужен для предпросмотра)
  try {
    if (window.top !== window.self) {
      var same = false;
      try { same = window.top.location.origin === window.location.origin; } catch (e) { same = false; }
      if (!same) window.top.location = window.self.location;
    }
  } catch (e) { try { window.top.location = window.self.location; } catch (_) {} }

  // 2) CSS: запрет выделения, долгого тапа, перетаскивания, печати
  var css = [
    'html,body{-webkit-user-select:none;-moz-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}',
    'input,textarea,[contenteditable="true"],[contenteditable=""]{-webkit-user-select:text;-moz-user-select:text;user-select:text;-webkit-touch-callout:default}',
    'img,video,canvas,svg,a{-webkit-user-drag:none;user-drag:none}',
    'img,video{-webkit-touch-callout:none;pointer-events:none}',
    '@media print{html,body{display:none!important}}',
    '#__mia_guard{position:fixed;inset:0;z-index:2147483647;background:#08080c;color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;font:600 16px/1.5 system-ui,sans-serif;padding:24px}'
  ].join('\n');
  var st = document.createElement('style');
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function editable(t) {
    return !!(t && t.closest && t.closest('input,textarea,[contenteditable="true"],[contenteditable=""]'));
  }
  function block(e) { e.preventDefault(); e.stopPropagation(); return false; }

  // 3) События: меню, копирование, выделение, перетаскивание
  ['contextmenu', 'dragstart'].forEach(function (n) {
    document.addEventListener(n, function (e) { if (!editable(e.target)) return block(e); }, true);
  });
  ['copy', 'cut', 'selectstart'].forEach(function (n) {
    document.addEventListener(n, function (e) { if (!editable(e.target)) return block(e); }, true);
  });
  // на случай уже существующего выделения
  document.addEventListener('selectionchange', function () {
    var a = document.activeElement;
    if (editable(a)) return;
    var s = window.getSelection && window.getSelection();
    if (s && s.rangeCount && !s.isCollapsed) s.removeAllRanges();
  });

  // 4) Горячие клавиши: F12, DevTools, исходник, сохранение, печать, копирование
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), c = e.ctrlKey || e.metaKey;
    var bad =
      e.key === 'F12' ||
      (c && e.shiftKey && ['i', 'j', 'c', 'k'].indexOf(k) > -1) ||
      (c && ['u', 's', 'p'].indexOf(k) > -1) ||
      (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].indexOf(k) > -1) ||
      (c && !editable(e.target) && ['a', 'c', 'x'].indexOf(k) > -1);
    if (bad) return block(e);
  }, true);

  // 5) Подмена буфера, если копирование всё же сработало
  document.addEventListener('copy', function (e) {
    if (editable(e.target)) return;
    try { e.clipboardData.setData('text/plain', 'Mia ai'); } catch (_) {}
    e.preventDefault();
  }, true);

  // 6) Детект открытой консоли разработчика (Chrome/Edge на ПК) — закрываем контент, пока она открыта
  var fine = window.matchMedia && window.matchMedia('(pointer:fine)').matches;
  if (fine) {
    var open = false, probe = new Image();
    Object.defineProperty(probe, 'id', { get: function () { open = true; return ''; } });
    var guard = null;
    setInterval(function () {
      open = false;
      console.log(probe);
      console.clear();
      if (open && !guard) {
        guard = document.createElement('div');
        guard.id = '__mia_guard';
        guard.textContent = 'Закрой инструменты разработчика, чтобы продолжить';
        document.documentElement.appendChild(guard);
      } else if (!open && guard) { guard.remove(); guard = null; }
    }, 1000);
  }
})();
