// ===== 聊天页梦角拼豆形象（厘米秀）=====
// 原创 24×24 像素形象，用圆角小方块模拟拼豆；可换发型 / 发色 / 上衣 / 下装 / 鞋子 / 配饰。
// 悬浮在聊天页右下角（输入栏上方），可拖动；点形象打开换装面板。
// 数据按联系人隔离：activeStore() 键 chat-pet（无 activeStore 时退回 localStorage 同键）。
(function () {
  const page = document.getElementById('page-chat');
  if (!page) return;
  const KEY = 'chat-pet';
  const $ = (id) => document.getElementById(id);

  // ---- 存储 ----
  function store() {
    try { const s = window.activeStore ? window.activeStore() : null; if (s && s.get) return s; } catch (e) {}
    return null;
  }
  function rawGet(k) {
    const s = store();
    if (s) { try { const v = s.get(k); if (v !== null && v !== undefined) return v; } catch (e) {} }
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  function rawSet(k, v) {
    const s = store();
    if (s) { try { s.set(k, v); return; } catch (e) {} }
    try { localStorage.setItem(k, v); } catch (e) {}
  }
  function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function esc(v) {
    return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---- 目录 ----
  const hairColors = {
    charcoal: { name: '炭黑', main: '#4a3b36', hi: '#66534c' },
    chestnut: { name: '栗棕', main: '#8a6247', hi: '#a67c5d' },
    milktea: { name: '奶茶', main: '#c9a57d', hi: '#e0c19d' },
    mist: { name: '雾蓝', main: '#8e9dc0', hi: '#a9b7d6' },
    sakura: { name: '樱粉', main: '#e0a5b5', hi: '#f2c2cf' }
  };

  const hairStyles = {
    fluffy: {
      name: '蓬松短发',
      front: { oy: 1, rows: [
        '.......hhhhhhhhhh.......',
        '......hhhhhhhhhhhh......',
        '.....hhhHHHhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hh.hhhhhhhh.hh.....',
        '.....hh..........hh.....',
        '.....hh..........hh.....',
        '.....hh..........hh.....'
      ] }
    },
    long: {
      name: '中长发',
      back: { oy: 4, rows: [
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....'
      ] },
      front: { oy: 1, rows: [
        '.......hhhhhhhhhh.......',
        '......hhhhhhhhhhhh......',
        '.....hhhHHHhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hh.hhhhhhhh.hh.....',
        '.....hh..........hh.....',
        '.....hh..........hh.....',
        '.....hh..........hh.....',
        '.....hh..........hh.....',
        '.....hh..........hh.....'
      ] }
    },
    bun: {
      name: '丸子头',
      front: { oy: 1, rows: [
        '.......hhhhhhhhhh.......',
        '......hhhhhhhhhhhh......',
        '.....hhhHHHhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hhhhhhhhhhhhhh.....',
        '.....hh.hhhhhhhh.hh.....',
        '.....hh..........hh.....',
        '.....hh..........hh.....',
        '.....hh..........hh.....'
      ] },
      top: { oy: 0, rows: [
        '..........hHHh..........',
        '.........hhhhhh.........'
      ] }
    }
  };

  // 上衣：12 列（x=6..17）、6 行（y=13..18）
  const tops = {
    tee: {
      ox: 6, oy: 13, name: '白T恤', t: '#f7f3ec', T: '#e3ddd2', q: '#f7f3ec', rows: [
        '..tttssttt..',
        'tttttttttttt',
        'tttttttttttt',
        'ssttttttttss',
        'ssttttttttss',
        'ssttttttttss'
      ]
    },
    jacket: {
      ox: 6, oy: 13, name: '棕夹克', t: '#b07a54', T: '#8f5f3e', q: '#f7f3ec', rows: [
        '..ttqqqqtt..',
        'ttttqqqqtttt',
        'ttttqqqqtttt',
        'tttTqqqqTttt',
        'tttTqqqqTttt',
        'ttttqqqqtttt'
      ]
    },
    plaid: {
      ox: 6, oy: 13, name: '格子衬衫', t: '#6f6a7d', T: '#5a5566', q: '#d8d3e0', rows: [
        '..tttssttt..',
        'tqtqtqtqtqtq',
        'qtqtqtqtqtqt',
        'tqtqtqtqtqtq',
        'qtqtqtqtqtqt',
        'tqtqtqtqtqtq'
      ]
    },
    hoodie: {
      ox: 6, oy: 13, name: '蓝卫衣', t: '#5a82cf', T: '#4366ad', q: '#5a82cf', rows: [
        '..tttssttt..',
        'tttttttttttt',
        'tttttttttttt',
        'ttttTTTTtttt',
        'ttttTTTTtttt',
        'tttttttttttt'
      ]
    },
    vest: {
      ox: 6, oy: 13, name: '针织背心', t: '#c4a377', T: '#a8895e', q: '#f7f3ec', rows: [
        '..ttqqqqtt..',
        'qqttttttttqq',
        'qqttttttttqq',
        'qqttttttttqq',
        'qqttttttttqq',
        'qqttttttttqq'
      ]
    },
    coat: {
      ox: 6, oy: 13, name: '红外套', t: '#d4675a', T: '#b54e43', q: '#f7f3ec', rows: [
        '..tttssttt..',
        'tttttqqttttt',
        'tttttqqttttt',
        'tttttqqttttt',
        'tttttqqttttt',
        'tttttttttttt'
      ]
    }
  };

  // 下装：12 列（x=6..17）、3 行（y=19..21）
  const bottoms = {
    pants: {
      ox: 6, oy: 19, name: '长裤', p: '#5a5568', P: '#433f50', rows: [
        '..pppppppp..',
        '..ppp..ppp..',
        '..ppp..ppp..'
      ]
    },
    shorts: {
      ox: 6, oy: 19, name: '短裤', p: '#7d8fa8', P: '#657791', rows: [
        '..pppppppp..',
        '..ppp..ppp..',
        '..sss..sss..'
      ]
    },
    skirt: {
      ox: 6, oy: 19, name: '百褶裙', p: '#c58a98', P: '#a8707e', rows: [
        '..pppppppp..',
        '.pPpPpPpPpP.',
        '.pPpPpPpPpP.'
      ]
    }
  };

  // 鞋子：8 列（x=8..15）、2 行（y=22..23）
  const shoes = {
    white: { ox: 8, oy: 22, name: '小白鞋', o: '#eae4da', O: '#c9c1b4', rows: ['ooo..ooo', 'OOO..OOO'] },
    black: { ox: 8, oy: 22, name: '黑皮鞋', o: '#423d48', O: '#2e2a33', rows: ['ooo..ooo', 'OOO..OOO'] },
    brown: { ox: 8, oy: 22, name: '栗色短靴', o: '#8b6547', O: '#6f4e36', rows: ['ooo..ooo', 'OOO..OOO'] }
  };

  // 配饰
  const accs = {
    none: { name: '不戴' },
    glasses: {
      name: '圆框眼镜', a: '#6a5560', A: '#594650', oy: 7, rows: [
        '.......aaaa..aaaa.......',
        '.......a..a..a..a.......',
        '.......a..a..a..a.......',
        '.......aaaa..aaaa.......'
      ]
    },
    beret: {
      name: '贝雷帽', a: '#c47b82', A: '#a8626a', oy: 0, rows: [
        '.........aaaaaa.........',
        '.......aaaaaaaaaa.......',
        '......aaaaaaaaaaaa......'
      ]
    },
    headphones: {
      name: '头戴耳机', a: '#7d86b8', A: '#616a9c', oy: 1, rows: [
        '........aaaaaaaa........',
        '.......a........a.......'
      ],
      extra: { oy: 9, rows: [
        '.....aa..........aa.....',
        '.....aA..........Aa.....'
      ] }
    },
    ears: {
      name: '猫耳发箍', a: '#5a4640', A: '#f4b3c3', oy: 0, rows: [
        '.......aa......aa.......',
        '......aAa......aAa......',
        '......aaaaaaaaaaaa......'
      ]
    }
  };

  const SKIN = [
    { oy: 3, rows: [
      '.......ssssssssss.......',
      '......ssssssssssss......',
      '......ssssssssssss......',
      '......ssssssssssss......',
      '......ssssssssssss......',
      '......ssssssssssss......',
      '......ssssssssssss......',
      '......ssssssssssss......',
      '.......ssssssssss.......',
      '........ssssssss........',
      '...........ss...........'
    ] },
    { oy: 19, rows: ['......ss........ss......'] }
  ];

  const FACE = { oy: 8, rows: [
    '........we....we........',
    '........ee....ee........',
    '.......b........b.......',
    '...........mm...........'
  ] };

  const defaultOutfit = { hairStyle: 'fluffy', hairColor: 'charcoal', top: 'tee', bottom: 'pants', shoes: 'white', acc: 'none' };
  const OUTFIT_KEYS = ['hairStyle', 'hairColor', 'top', 'bottom', 'shoes', 'acc'];

  function sanitizeOutfit(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const pools = { hairStyle: hairStyles, hairColor: hairColors, top: tops, bottom: bottoms, shoes: shoes, acc: accs };
    const out = {};
    OUTFIT_KEYS.forEach((k) => {
      const id = String(src[k] || '');
      out[k] = Object.prototype.hasOwnProperty.call(pools[k], id) ? id : defaultOutfit[k];
    });
    return out;
  }

  let data = loadData();
  function loadData() {
    let raw = null;
    try {
      const v = rawGet(KEY);
      if (typeof v === 'string' && v) raw = JSON.parse(v);
      else if (v && typeof v === 'object') raw = v;
    } catch (e) { raw = null; }
    const out = { outfit: sanitizeOutfit(raw && raw.outfit), pos: null };
    if (raw && raw.pos && typeof raw.pos === 'object') {
      const px = Number(raw.pos.x), py = Number(raw.pos.y);
      if (isFinite(px) && isFinite(py)) out.pos = { x: Math.max(0, Math.min(1, px)), y: Math.max(0, Math.min(1, py)) };
    }
    return out;
  }
  function saveData() {
    try { rawSet(KEY, JSON.stringify(data)); } catch (e) {}
  }

  // ---- 像素合成 ----
  function buildGrid(outfit) {
    const grid = new Array(24 * 24).fill('.');
    const paint = (layer) => {
      if (!layer || !layer.rows) return;
      const ox = layer.ox || 0, oy = layer.oy || 0;
      layer.rows.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const ch = row[rx];
          if (ch === '.' || ch === ' ') continue;
          const x = ox + rx, y = oy + ry;
          if (x < 0 || x >= 24 || y < 0 || y >= 24) continue;
          grid[y * 24 + x] = ch;
        }
      });
    };
    const hs = hairStyles[outfit.hairStyle] || hairStyles.fluffy;
    if (hs.back) paint(hs.back);
    SKIN.forEach(paint);
    paint(bottoms[outfit.bottom] || bottoms.pants);
    paint(shoes[outfit.shoes] || shoes.white);
    paint(tops[outfit.top] || tops.tee);
    paint(FACE);
    paint(hs.front);
    if (hs.top) paint(hs.top);
    const acc = accs[outfit.acc];
    if (acc && acc.rows) { paint(acc); if (acc.extra) paint(acc.extra); }
    return grid;
  }

  function buildPalette(outfit) {
    const hc = hairColors[outfit.hairColor] || hairColors.charcoal;
    const tp = tops[outfit.top] || tops.tee;
    const bt = bottoms[outfit.bottom] || bottoms.pants;
    const sh = shoes[outfit.shoes] || shoes.white;
    const ac = accs[outfit.acc] || accs.none;
    return {
      s: '#ffe2d0', S: '#f3c7b3', e: '#2f2a33', w: '#ffffff', b: '#f7b3c0', m: '#cf8a92',
      h: hc.main, H: hc.hi,
      t: tp.t, T: tp.T, q: tp.q,
      p: bt.p, P: bt.P,
      o: sh.o, O: sh.O,
      a: ac.a || '#6a5560', A: ac.A || '#594650'
    };
  }

  function renderSvg(outfit) {
    const grid = buildGrid(outfit);
    const pal = buildPalette(outfit);
    const bodyRects = [];
    const eyeRects = [];
    for (let y = 0; y < 24; y++) {
      for (let x = 0; x < 24; x++) {
        const ch = grid[y * 24 + x];
        if (ch === '.') continue;
        const color = pal[ch];
        if (!color) continue;
        const rect = '<rect x="' + (x + 0.08).toFixed(2) + '" y="' + (y + 0.08).toFixed(2)
          + '" width="0.84" height="0.84" rx="0.3" fill="' + color + '"/>';
        if (ch === 'e' || ch === 'w') eyeRects.push(rect);
        else bodyRects.push(rect);
      }
    }
    return '<svg viewBox="0 0 24 24" role="img" aria-hidden="true">'
      + bodyRects.join('')
      + (eyeRects.length ? '<g class="cp-eyes">' + eyeRects.join('') + '</g>' : '')
      + '</svg>';
  }

  // ---- DOM ----
  let root = null;
  let sheetWrap = null;
  let stageArt = null;
  let previewArt = null;
  let bubble = null;
  let bubbleTimer = null;
  let dragMoved = false;
  let dirtyChanged = false;

  const linesGreet = ['今天也来陪你啦。', '要不要给我换身衣服？', '点我就能换装哦。'];
  const linesChanged = ['这样好看吗？', '换好啦，喜欢这件。', '再换一件也可以。'];

  function catRow(key, label, items, swatch) {
    return '<div class="cp-row"><div class="cp-row-label">' + label + '</div>'
      + '<div class="cp-chips" data-cat="' + key + '">'
      + items.map((it) => {
        return '<button class="cp-chip" type="button" data-cat="' + key + '" data-id="' + it.id + '">'
          + (swatch ? '<i class="cp-swatch" style="background:' + it.color + '"></i>' : '')
          + '<span>' + esc(it.name) + '</span></button>';
      }).join('')
      + '</div></div>';
  }
  function itemsOf(obj, withColor) {
    return Object.keys(obj).map((id) => ({ id: id, name: obj[id].name, color: withColor ? obj[id].main : '' }));
  }

  function ensureDom() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'chat-pet';
    root.className = 'chat-pet';
    root.innerHTML = '<div class="cp-bubble" id="cp-bubble"></div>'
      + '<button class="cp-stage" id="cp-stage" type="button" aria-label="梦角拼豆形象，点击换装" title="点我换装">'
      + '<span class="cp-art" id="cp-art"></span><span class="cp-tag">换装</span></button>';
    page.appendChild(root);
    stageArt = $('cp-art');
    bubble = $('cp-bubble');

    sheetWrap = document.createElement('div');
    sheetWrap.id = 'chat-pet-sheet';
    sheetWrap.className = 'cp-sheet-wrap';
    sheetWrap.hidden = true;
    sheetWrap.innerHTML = '<div class="cp-mask" id="cp-mask"></div>'
      + '<section class="cp-sheet" role="dialog" aria-modal="true" aria-label="梦角拼豆换装">'
      + '<div class="cp-sheet-head"><div class="cp-sheet-title"><b id="cp-partner">梦角</b><span>拼豆换装</span></div>'
      + '<button class="cp-x" id="cp-close" type="button" aria-label="关闭">✕</button></div>'
      + '<div class="cp-preview"><div class="cp-preview-art" id="cp-preview-art"></div>'
      + '<p class="cp-preview-tip">点下面的选项就能换发型和衣服，换好会自动记住，下次打开还是这一身。</p></div>'
      + '<div class="cp-sheet-scroll">'
      + catRow('hairStyle', '发型', itemsOf(hairStyles)) + catRow('hairColor', '发色', itemsOf(hairColors, true))
      + catRow('top', '上衣', itemsOf(tops)) + catRow('bottom', '下装', itemsOf(bottoms))
      + catRow('shoes', '鞋子', itemsOf(shoes)) + catRow('acc', '配饰', itemsOf(accs))
      + '</div>'
      + '<div class="cp-sheet-foot"><button class="cp-random" id="cp-random" type="button">🎲 随机搭配</button>'
      + '<button class="cp-reset" id="cp-reset" type="button">恢复默认</button></div>'
      + '</section>';
    page.appendChild(sheetWrap);
    previewArt = $('cp-preview-art');
    bind();
    renderAll();
    applyPos();
    observePage();
  }

  function renderAll() {
    if (!root) return;
    const svg = renderSvg(data.outfit);
    if (stageArt) stageArt.innerHTML = svg;
    if (previewArt) previewArt.innerHTML = svg;
    const pn = $('chat-partner-name');
    const pname = pn ? pn.textContent.trim() : '';
    const title = $('cp-partner');
    if (title) title.textContent = (pname && pname !== 'TA') ? pname : '梦角';
    if (sheetWrap) {
      sheetWrap.querySelectorAll('.cp-chip').forEach((chip) => {
        chip.classList.toggle('active', data.outfit[chip.dataset.cat] === chip.dataset.id);
      });
    }
  }

  function applyPos() {
    if (!root || page.hidden) return;
    const pr = page.getBoundingClientRect();
    if (!pr.width || !pr.height) return;
    const rw = root.offsetWidth || 88, rh = root.offsetHeight || 104;
    if (data.pos) {
      const maxL = Math.max(0, pr.width - rw);
      const maxT = Math.max(46, pr.height - rh - 64);
      const left = Math.round(Math.max(0, Math.min(maxL, data.pos.x * pr.width)));
      const top = Math.round(Math.max(0, Math.min(maxT, data.pos.y * pr.height)));
      root.style.left = left + 'px'; root.style.top = top + 'px';
      root.style.right = 'auto'; root.style.bottom = 'auto';
      root.classList.toggle('cp-on-left', left + rw / 2 < pr.width / 2);
    } else {
      root.style.left = ''; root.style.top = ''; root.style.right = ''; root.style.bottom = '';
      root.classList.remove('cp-on-left');
    }
  }

  function say(text, ms) {
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms || 4200);
  }

  function openSheet() {
    if (!sheetWrap) return;
    dirtyChanged = false;
    renderAll();
    sheetWrap.hidden = false;
    if (bubble) bubble.classList.remove('show');
  }
  function closeSheet() {
    if (!sheetWrap) return;
    sheetWrap.hidden = true;
    if (dirtyChanged && !page.hidden) setTimeout(() => say(rnd(linesChanged), 2600), 180);
    dirtyChanged = false;
  }

  function pick(cat, id) {
    const pools = { hairStyle: hairStyles, hairColor: hairColors, top: tops, bottom: bottoms, shoes: shoes, acc: accs };
    if (!pools[cat] || !Object.prototype.hasOwnProperty.call(pools[cat], id)) return;
    if (data.outfit[cat] === id) return;
    data.outfit[cat] = id;
    dirtyChanged = true;
    saveData();
    renderAll();
    vib(8);
  }
  function randomOutfit() {
    data.outfit = sanitizeOutfit({
      hairStyle: rnd(Object.keys(hairStyles)),
      hairColor: rnd(Object.keys(hairColors)),
      top: rnd(Object.keys(tops)),
      bottom: rnd(Object.keys(bottoms)),
      shoes: rnd(Object.keys(shoes)),
      acc: rnd(Object.keys(accs))
    });
    dirtyChanged = true;
    saveData();
    renderAll();
    vib(12);
  }
  function resetOutfit() {
    data.outfit = sanitizeOutfit(defaultOutfit);
    data.pos = null;
    dirtyChanged = true;
    saveData();
    renderAll();
    applyPos();
    vib(8);
  }

  function bind() {
    const stage = $('cp-stage');
    if (!stage) return;
    stage.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      const pr = page.getBoundingClientRect();
      const rr = root.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const offX = e.clientX - rr.left, offY = e.clientY - rr.top;
      let dragging = false;
      dragMoved = false;
      const move = (ev) => {
        if (!dragging && Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 5) dragging = true;
        if (!dragging) return;
        dragMoved = true;
        const maxL = Math.max(0, pr.width - rr.width);
        const maxT = Math.max(46, pr.height - rr.height - 64);
        const left = Math.max(0, Math.min(maxL, ev.clientX - pr.left - offX));
        const top = Math.max(0, Math.min(maxT, ev.clientY - pr.top - offY));
        root.style.left = left + 'px'; root.style.top = top + 'px';
        root.style.right = 'auto'; root.style.bottom = 'auto';
        root.classList.toggle('cp-on-left', left + rr.width / 2 < pr.width / 2);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!dragging) return;
        const fin = root.getBoundingClientRect();
        data.pos = {
          x: Math.max(0, Math.min(1, (fin.left - pr.left) / pr.width)),
          y: Math.max(0, Math.min(1, (fin.top - pr.top) / pr.height))
        };
        saveData();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
    stage.addEventListener('click', () => {
      if (dragMoved) { dragMoved = false; return; }
      openSheet();
    });

    if (!sheetWrap) return;
    const close = $('cp-close');
    if (close) close.addEventListener('click', closeSheet);
    const mask = $('cp-mask');
    if (mask) mask.addEventListener('click', closeSheet);
    sheetWrap.addEventListener('click', (e) => {
      const chip = e.target.closest ? e.target.closest('.cp-chip') : null;
      if (chip) { pick(chip.dataset.cat, chip.dataset.id); return; }
      if (e.target.id === 'cp-random' || (e.target.closest && e.target.closest('#cp-random'))) { randomOutfit(); return; }
      if (e.target.id === 'cp-reset' || (e.target.closest && e.target.closest('#cp-reset'))) { resetOutfit(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !sheetWrap || sheetWrap.hidden || page.hidden) return;
      closeSheet();
    });
  }

  let pageWasVisible = false;
  function observePage() {
    pageWasVisible = !page.hidden;
    if (pageWasVisible) setTimeout(() => say(rnd(linesGreet), 4200), 900);
    if (window.MutationObserver) {
      new MutationObserver(() => {
        if (!page.hidden && !pageWasVisible) {
          pageWasVisible = true;
          renderAll();
          applyPos();
          setTimeout(() => say(rnd(linesGreet), 4200), 700);
        } else if (page.hidden && pageWasVisible) {
          pageWasVisible = false;
          closeSheet();
          if (bubble) bubble.classList.remove('show');
        }
      }).observe(page, { attributes: true, attributeFilter: ['hidden', 'class'] });
    }
    window.addEventListener('resize', () => { if (!page.hidden) applyPos(); });
  }

  document.addEventListener('contact-switched', () => {
    data = loadData();
    dragMoved = false;
    if (root) {
      renderAll();
      applyPos();
      if (sheetWrap && !sheetWrap.hidden) closeSheet();
    }
  });

  // 首次渲染：页面若正在显示（如刷新后停在聊天页）立即挂载
  function boot() {
    ensureDom();
    if (!page.hidden) {
      renderAll();
      applyPos();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // 调试/自检入口（无副作用）
  window.__chatPet = {
    open: openSheet,
    close: closeSheet,
    random: randomOutfit,
    reset: resetOutfit,
    state: function () { return JSON.parse(JSON.stringify(data)); }
  };
})();
