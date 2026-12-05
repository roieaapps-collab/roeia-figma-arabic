/* Roeia Figma Arabic — web demo simulation.
   Uses the real plugin logic modules from ../src/*.js
   (RoeiaData, RoeiaFill, RoeiaMirror, RoeiaOverflow, RoeiaPresets). */
(function () {
  'use strict';

  var frame = document.getElementById('frame');
  var statusEl = document.getElementById('status');
  var noteEl = document.getElementById('canvas-note');
  var overflowList = document.getElementById('overflow-list');

  var hasModules = typeof RoeiaFill !== 'undefined' && typeof RoeiaMirror !== 'undefined'
    && typeof RoeiaOverflow !== 'undefined' && typeof RoeiaPresets !== 'undefined';
  if (!hasModules) {
    statusEl.textContent = 'تعذّر تحميل منطق البلجن من src — تأكد أن الصفحة تُفتح من جذر المشروع.';
    return;
  }

  var state = {
    locale: 'sa',
    seed: 7,
    filled: false,
    mirrored: false,
    preset: null,
    viewingBefore: false
  };

  var ORIGINAL = snapshot();
  var savedAfter = null;

  function snapshot() {
    return {
      html: frame.innerHTML,
      dir: frame.getAttribute('dir'),
      lang: frame.getAttribute('lang'),
      preset: frame.getAttribute('data-preset')
    };
  }
  function restore(snap) {
    frame.innerHTML = snap.html;
    frame.setAttribute('dir', snap.dir || 'ltr');
    frame.setAttribute('lang', snap.lang || 'en');
    if (snap.preset) frame.setAttribute('data-preset', snap.preset);
    else frame.removeAttribute('data-preset');
    bindFrameLinks();
  }
  function bindFrameLinks() {
    frame.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); });
    });
  }
  bindFrameLinks();

  function setStatus(msg) { statusEl.textContent = msg; }
  function slot(name) { return frame.querySelector('[data-slot="' + name + '"]'); }
  function slotsByCat(cat) {
    return Array.prototype.slice.call(frame.querySelectorAll('[data-cat="' + cat + '"]'));
  }

  function swapFrame(mutator, doneMsg) {
    frame.classList.add('is-swapping');
    window.setTimeout(function () {
      mutator();
      frame.classList.remove('is-swapping');
      if (doneMsg) setStatus(doneMsg);
    }, 180);
  }

  /* ---------------- Fill (RoeiaFill.createFiller) ---------------- */
  var NAV_AR = { nav1: 'الرئيسية', nav2: 'المنتجات', nav3: 'العروض', cart: 'السلة', brand: 'متجر النور' };

  function applyFill() {
    var filler = RoeiaFill.createFiller({ seed: state.seed, locale: state.locale });
    slot('heroTitle').textContent = filler.next('heading');
    slot('heroSub').textContent = filler.next('description');
    slot('cta').textContent = filler.next('button');
    slotsByCat('product').forEach(function (el) { el.textContent = filler.next('product'); });
    slotsByCat('price').forEach(function (el) { el.textContent = filler.next('price'); });
    slot('customer').textContent = filler.next('name');
    slot('city').textContent = filler.next('address');
    slot('order').textContent = 'طلب ' + filler.next('order');
    Object.keys(NAV_AR).forEach(function (k) { var el = slot(k); if (el) el.textContent = NAV_AR[k]; });
    frame.setAttribute('lang', 'ar');
    state.filled = true;
    clearOverflow();
  }

  /* ---------------- Mirror (RoeiaMirror.mirrorTree) ---------------- */
  function buildModel() {
    function text(id, name) {
      return { id: id, name: name, type: 'TEXT', textAlignHorizontal: 'LEFT', width: 120, x: 0 };
    }
    function icon(id, name) { return { id: id, name: name, type: 'VECTOR', width: 16, x: 0 }; }
    function card(n) {
      return {
        id: 'card' + n, name: 'Product Card ' + n, type: 'FRAME', layoutMode: 'VERTICAL', width: 260, x: 0,
        children: [
          { id: 'thumb' + n, name: 'image', type: 'RECTANGLE', width: 236, x: 12 },
          text('product' + n, 'product name'),
          text('price' + n, 'price')
        ]
      };
    }
    return {
      id: 'root', name: 'Store / Home', type: 'FRAME', layoutMode: 'VERTICAL', width: 560, x: 0,
      children: [
        {
          id: 'nav', name: 'nav', type: 'FRAME', layoutMode: 'HORIZONTAL', width: 524, x: 18,
          paddingLeft: 4, paddingRight: 14, primaryAxisAlignItems: 'MIN',
          children: [
            text('brand', 'logo text'),
            {
              id: 'links', name: 'links', type: 'FRAME', layoutMode: 'HORIZONTAL', width: 200, x: 0,
              children: [text('nav1', 'nav home'), text('nav2', 'nav products'), text('nav3', 'nav offers')]
            },
            {
              id: 'cart', name: 'cart', type: 'FRAME', layoutMode: 'HORIZONTAL', width: 70, x: 0,
              children: [icon('cartIcon', 'arrow-right'), text('cartText', 'cart label')]
            }
          ]
        },
        {
          id: 'hero', name: 'hero', type: 'FRAME', layoutMode: 'VERTICAL', width: 524, x: 18,
          children: [
            text('heroTitle', 'heading'),
            text('heroSub', 'description'),
            {
              id: 'ctaRow', name: 'cta', type: 'FRAME', layoutMode: 'HORIZONTAL', width: 140, x: 0,
              children: [text('ctaText', 'button'), icon('ctaIcon', 'chevron-right')]
            }
          ]
        },
        {
          id: 'grid', name: 'products grid', type: 'FRAME', layoutMode: 'HORIZONTAL', width: 524, x: 18,
          paddingLeft: 0, paddingRight: 0,
          children: [card(1), card(2), card(3), card(4)]
        },
        {
          id: 'customerRow', name: 'customer', type: 'FRAME', layoutMode: 'HORIZONTAL', width: 524, x: 18,
          children: [icon('avatar', 'user'), text('customer', 'customer name'), text('order', 'order number')]
        }
      ]
    };
  }

  function findNode(node, id) {
    if (!node) return null;
    if (node.id === id) return node;
    var kids = node.children || [];
    for (var i = 0; i < kids.length; i++) {
      var hit = findNode(kids[i], id);
      if (hit) return hit;
    }
    return null;
  }

  function applyMirror(on) {
    if (on) {
      var mirrored = RoeiaMirror.mirrorTree(buildModel());
      // 1) Card order from mirrored grid children.
      var grid = document.getElementById('f-grid');
      var gridNode = findNode(mirrored, 'grid');
      gridNode.children.forEach(function (child) {
        var el = frame.querySelector('[data-card="' + child.id.replace('card', '') + '"]');
        if (el) grid.appendChild(el);
      });
      // 2) Nav order from mirrored nav children.
      var nav = frame.querySelector('.f-nav');
      var navNode = findNode(mirrored, 'nav');
      var navEls = {
        brand: frame.querySelector('.f-logo'),
        links: frame.querySelector('.f-links'),
        cart: frame.querySelector('.f-cart')
      };
      navNode.children.forEach(function (child) { if (navEls[child.id]) nav.appendChild(navEls[child.id]); });
      // 3) Nav padding swap decided by the module.
      nav.style.paddingLeft = navNode.paddingLeft + 'px';
      nav.style.paddingRight = navNode.paddingRight + 'px';
      // 4) Icon flips decided by the module (flipX flags).
      ['cartIcon', 'ctaIcon'].forEach(function (id) {
        var n = findNode(mirrored, id);
        var el = frame.querySelector('[data-icon="' + (id === 'cartIcon' ? 'arrow' : 'chevron') + '"]');
        if (el && n && n.flipX) el.classList.add('flipped');
      });
      // 5) Text alignment: module set TEXT nodes to RIGHT -> frame becomes RTL.
      var title = findNode(mirrored, 'heroTitle');
      if (title && title.textAlignHorizontal === 'RIGHT') {
        frame.setAttribute('dir', 'rtl');
        if (!state.filled) frame.setAttribute('lang', 'en');
      }
      state.mirrored = true;
    } else {
      var wasFilled = state.filled;
      var wasPreset = state.preset;
      restore(ORIGINAL);
      state.mirrored = false;
      state.filled = false;
      state.preset = null;
      if (wasFilled) applyFill();
      if (wasPreset) applyPreset(wasPreset);
      syncPresetButtons();
      clearOverflow();
    }
    document.getElementById('btn-mirror').setAttribute('aria-pressed', on ? 'true' : 'false');
    document.getElementById('btn-mirror').textContent = on ? 'أعد الاتجاه LTR' : 'اعكس RTL';
  }

  /* ---------------- Overflow (RoeiaOverflow.checkOverflow) ---------------- */
  function clearOverflow() {
    frame.querySelectorAll('.f-card').forEach(function (c) {
      c.classList.remove('has-overflow');
      var b = c.querySelector('.f-badge');
      if (b) b.hidden = true;
    });
    overflowList.innerHTML = '';
  }

  var SLOT_LABELS = {
    heroTitle: 'العنوان الرئيسي', heroSub: 'وصف البطل', cta: 'زر الشراء',
    product1: 'منتج ١', product2: 'منتج ٢', product3: 'منتج ٣', product4: 'منتج ٤',
    price1: 'سعر ١', price2: 'سعر ٢', price3: 'سعر ٣', price4: 'سعر ٤',
    customer: 'اسم العميل', city: 'العنوان', order: 'رقم الطلب'
  };

  function runOverflow() {
    clearOverflow();
    var layers = [];
    frame.querySelectorAll('[data-slot]').forEach(function (el) {
      var name = el.getAttribute('data-slot');
      if (!SLOT_LABELS[name]) return;
      var cs = window.getComputedStyle(el);
      var width = el.clientWidth;
      // Flexible inline slots: judge against the space their container offers.
      if (name === 'cta') width = el.closest('.f-cta').clientWidth;
      if (name === 'customer' || name === 'city') width = el.closest('.f-customer').clientWidth - 150;
      if (name === 'order') width = 170;
      layers.push({
        id: name, name: SLOT_LABELS[name],
        characters: el.textContent.trim(),
        width: width,
        fontSize: parseFloat(cs.fontSize) || 16,
        fontFamily: cs.fontFamily
      });
    });
    var results = RoeiaOverflow.checkOverflow(layers);
    var flagged = results.filter(function (r) { return r.risk !== 'ok'; });
    flagged.forEach(function (r) {
      var el = slot(r.id);
      var card = el ? el.closest('.f-card') : null;
      if (card) {
        card.classList.add('has-overflow');
        var badge = card.querySelector('.f-badge');
        if (badge) { badge.hidden = false; badge.textContent = r.risk === 'overflow' ? 'فيض محتمل' : 'ضيّق'; }
      }
      var li = document.createElement('li');
      li.textContent = r.name + ': النص أعرض من طبقته بحوالي ' + Math.round(r.overflowBy) + ' بكسل'
        + (r.risk === 'tight' ? ' (قريب من الحد)' : '') + ' — «' + (slot(r.id) ? slot(r.id).textContent.trim().slice(0, 42) : '') + '»';
      overflowList.appendChild(li);
    });
    if (!flagged.length) {
      var ok = document.createElement('li');
      ok.className = 'ok';
      ok.textContent = 'تمام — كل النصوص داخل حدود طبقاتها.';
      overflowList.appendChild(ok);
      setStatus('فحص الفيض: لا توجد طبقات معرّضة للفيض.');
    } else {
      setStatus('فحص الفيض: ' + flagged.length + ' طبقة معرّضة للفيض — شوف الشارات على البطاقات.');
    }
    return flagged;
  }

  /* ---------------- Type presets (RoeiaPresets.applyTypePreset) ---------------- */
  function syncPresetButtons() {
    ['heading', 'body', 'ui'].forEach(function (role) {
      var btn = document.getElementById('preset-' + role);
      var on = state.preset === role;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function applyPreset(role) {
    if (state.preset === role) {
      frame.querySelectorAll('[data-role]').forEach(function (el) {
        el.style.fontSize = ''; el.style.lineHeight = '';
      });
      state.preset = null;
      frame.removeAttribute('data-preset');
      syncPresetButtons();
      setStatus('أُلغي إعداد الخط — رجعت المقاسات الأصلية.');
      return;
    }
    var targets = Array.prototype.slice.call(frame.querySelectorAll('[data-role="' + role + '"]'));
    var layers = targets.map(function (el, i) {
      return { id: el.getAttribute('data-slot') || ('layer' + i), name: role, fontSize: parseFloat(window.getComputedStyle(el).fontSize) || 16 };
    });
    var applied = RoeiaPresets.applyTypePreset(layers, role);
    applied.forEach(function (a, i) {
      targets[i].style.fontSize = a.fontSize + 'px';
      targets[i].style.lineHeight = a.lineHeight + 'px';
    });
    state.preset = role;
    frame.setAttribute('data-preset', role);
    syncPresetButtons();
    var spec = RoeiaPresets.TYPE_SCALE[role];
    setStatus('طُبّق إعداد «' + ({ heading: 'عناوين', body: 'نص أساسي', ui: 'واجهة' })[role] + '»: ' + spec.fontSize + ' بكسل / ارتفاع سطر ' + spec.lineHeight + ' — الخط المقترح: ' + RoeiaPresets.RECOMMENDED_FONT + '.');
  }

  /* ---------------- Wiring ---------------- */
  var tabs = ['fill', 'mirror', 'overflow', 'type'];
  tabs.forEach(function (name) {
    document.getElementById('tab-' + name).addEventListener('click', function () {
      tabs.forEach(function (n) {
        var on = n === name;
        document.getElementById('tab-' + n).classList.toggle('is-on', on);
        document.getElementById('tab-' + n).setAttribute('aria-selected', on ? 'true' : 'false');
        document.getElementById('pane-' + n).hidden = !on;
      });
    });
  });

  function setLocale(loc) {
    state.locale = loc;
    document.getElementById('loc-sa').classList.toggle('is-on', loc === 'sa');
    document.getElementById('loc-sa').setAttribute('aria-pressed', loc === 'sa' ? 'true' : 'false');
    document.getElementById('loc-eg').classList.toggle('is-on', loc === 'eg');
    document.getElementById('loc-eg').setAttribute('aria-pressed', loc === 'eg' ? 'true' : 'false');
    if (state.filled) {
      swapFrame(applyFill, 'اتبدّلت اللهجة إلى ' + (loc === 'sa' ? 'سعودي (ر.س)' : 'مصري (ج.م)') + ' وأُعيدت التعبئة.');
    } else {
      setStatus('اللهجة: ' + (loc === 'sa' ? 'سعودي — الأسعار بالريال' : 'مصري — الأسعار بالجنيه') + '. اضغط «املأ محتوى عربي».');
    }
  }
  document.getElementById('loc-sa').addEventListener('click', function () { setLocale('sa'); });
  document.getElementById('loc-eg').addEventListener('click', function () { setLocale('eg'); });

  document.getElementById('btn-fill').addEventListener('click', function () {
    if (state.viewingBefore) showAfter();
    swapFrame(applyFill, 'اتعبّى الإطار بمحتوى عربي ' + (state.locale === 'sa' ? 'سعودي' : 'مصري') + ' — أسماء ومنتجات وأسعار ومدن. جرّب «اعكس RTL» بعدها.');
    noteEl.textContent = 'الإطار بعد التعبئة: محتوى عربي واقعي، والاتجاه لسه LTR. اعكسه من تبويب «انعكاس RTL».';
  });

  document.getElementById('btn-shuffle').addEventListener('click', function () {
    state.seed += 1;
    if (state.viewingBefore) showAfter();
    swapFrame(applyFill, 'خلطة جديدة (بذرة ' + state.seed + ') — محتوى مختلف من غير تكرار.');
  });

  document.getElementById('btn-mirror').addEventListener('click', function () {
    if (state.viewingBefore) showAfter();
    var target = !state.mirrored;
    swapFrame(function () { applyMirror(target); },
      target ? 'انعكس الإطار إلى RTL: الترتيب اتعكس، النصوص اتحاذت لليمين، والأسهم اتقلبت.'
             : 'رجع الإطار لأصله LTR.');
    noteEl.textContent = target
      ? 'الإطار بعد الانعكاس: عربي RTL كامل — قارن بزر «قبل» فوق.'
      : 'الإطار في حالته الأصلية: إنجليزي، من الشمال لليمين.';
  });

  document.getElementById('btn-overflow').addEventListener('click', function () {
    if (state.viewingBefore) showAfter();
    runOverflow();
  });

  ['heading', 'body', 'ui'].forEach(function (role) {
    document.getElementById('preset-' + role).addEventListener('click', function () {
      if (state.viewingBefore) showAfter();
      applyPreset(role);
    });
  });

  document.getElementById('btn-reset').addEventListener('click', function () {
    savedAfter = null;
    state.viewingBefore = false;
    syncBeforeAfter();
    restore(ORIGINAL);
    state.filled = false; state.mirrored = false; state.preset = null; state.seed = 7;
    syncPresetButtons();
    document.getElementById('btn-mirror').textContent = 'اعكس RTL';
    document.getElementById('btn-mirror').setAttribute('aria-pressed', 'false');
    clearOverflow();
    noteEl.textContent = 'الإطار في حالته الأصلية: إنجليزي، من الشمال لليمين. جرّب أزرار اللوحة.';
    setStatus('أُعيد تعيين الإطار. جاهز لتجربة جديدة.');
  });

  /* Before / after */
  function syncBeforeAfter() {
    document.getElementById('btn-before').classList.toggle('is-on', state.viewingBefore);
    document.getElementById('btn-before').setAttribute('aria-pressed', state.viewingBefore ? 'true' : 'false');
    document.getElementById('btn-after').classList.toggle('is-on', !state.viewingBefore);
    document.getElementById('btn-after').setAttribute('aria-pressed', !state.viewingBefore ? 'true' : 'false');
  }
  function showBefore() {
    if (state.viewingBefore) return;
    savedAfter = snapshot();
    state.viewingBefore = true;
    restore(ORIGINAL);
    syncBeforeAfter();
    setStatus('دي الحالة الأصلية قبل أي تعديل. اضغط «بعد» عشان ترجع لشغلك.');
  }
  function showAfter() {
    if (!state.viewingBefore) return;
    state.viewingBefore = false;
    if (savedAfter) restore(savedAfter);
    syncBeforeAfter();
    setStatus('رجعت لحالة ما بعد التعديلات.');
  }
  document.getElementById('btn-before').addEventListener('click', showBefore);
  document.getElementById('btn-after').addEventListener('click', showAfter);
})();
