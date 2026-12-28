// ===== 聊天页梦角形象（参考图半身小人 · 衣帽柜 / 动作 / 关键词 / 概率）v3 =====
// 形象直接采用四张参考图裁切的透明底半身像：
// 沈翊 / 李淇 / 查理苏 三个梦角 + 用户本人「我」同台展示；可拖动。
// 聊天设置→形象：显示开关（实时生效、持久化）、切换展示的梦角；
// 每个角色有独立衣帽柜（服饰配色/配饰打包为独立造型资源，互不共用、单独存档）；
// 表情 / 单人动作 / 双人互动动作；聊天关键词自动触发；动作与规则均可调 0~100% 概率。
// 数据按联系人隔离：activeStore() 键 chat-pet（无 activeStore 时退回 localStorage 同键）。
(function () {
  const page = document.getElementById('page-chat');
  if (!page) return;
  const KEY = 'chat-pet';
  const $ = (id) => document.getElementById(id);
  const DREAM_IDS = ['shenyi', 'liqi', 'chali'];
  const ALL_IDS = ['shenyi', 'liqi', 'chali', 'user'];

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
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  // ---- 角色与独立衣帽柜（造型 = 服饰 + 配饰 打包资源） ----
  const CHAR_INFO = {
    shenyi: { name: '沈翊', kind: 'dream' },
    liqi: { name: '李淇', kind: 'dream' },
    chali: { name: '查理苏', kind: 'dream' },
    user: { name: '我', kind: 'user' }
  };
  const CLOSETS = {
    shenyi: {
      title: '沈翊的专属衣帽柜',
      looks: {
        default: { name: '藏青毛衣', desc: '参考图原款 · 黑发蓬松刘海 + 藏青 V 领毛衣', img: 'pet/shenyi.png', swatch: '#2e3d66' },
        green: { name: '墨绿毛衣', desc: '藏青毛衣换色 · 墨绿，配饰不变', img: 'pet/shenyi_green.png', swatch: '#3b6354' },
        wine: { name: '酒红毛衣', desc: '藏青毛衣换色 · 酒红，配饰不变', img: 'pet/shenyi_wine.png', swatch: '#7e3640' }
      }
    },
    liqi: {
      title: '李淇的专属衣帽柜',
      looks: {
        default: { name: '米色毛绒围脖', desc: '参考图原款 · 黑碎发 + 黑色上衣 + 米色毛绒围脖', img: 'pet/liqi.png', swatch: '#d9cbb4' },
        grey: { name: '灰蓝毛绒围脖', desc: '围脖换色 · 灰蓝，配饰不变', img: 'pet/liqi_grey.png', swatch: '#aab6c9' },
        camel: { name: '浅驼毛绒围脖', desc: '围脖换色 · 浅驼，配饰不变', img: 'pet/liqi_camel.png', swatch: '#c6a078' }
      }
    },
    chali: {
      title: '查理苏的专属衣帽柜',
      looks: {
        default: { name: '米白毛绒帽', desc: '参考图原款 · 米白毛绒帽（棕白纹带+流苏）+ 米色围脖 + 银发紫眸', img: 'pet/chali.png', swatch: '#f0e8dc' },
        pink: { name: '樱粉毛绒帽', desc: '帽子外套换色 · 樱粉，棕带与围脖不变', img: 'pet/chali_pink.png', swatch: '#f4d6de' },
        blue: { name: '雾蓝毛绒帽', desc: '帽子外套换色 · 雾蓝，棕带与围脖不变', img: 'pet/chali_blue.png', swatch: '#d6e2f4' }
      }
    },
    user: {
      title: '我的专属衣帽柜',
      looks: {
        default: { name: '米白开衫', desc: '参考图原款 · 深棕长卷发 + 金丝圆框眼镜 + 深色高领 + 米色开衫', img: 'pet/user.png', swatch: '#e9d9c6' },
        blue: { name: '雾蓝开衫', desc: '开衫换色 · 雾蓝，长发与金丝眼镜不变', img: 'pet/user_blue.png', swatch: '#c4d4e6' },
        pink: { name: '樱粉开衫', desc: '开衫换色 · 樱粉，长发与金丝眼镜不变', img: 'pet/user_pink.png', swatch: '#efd0d7' }
      }
    }
  };

  // ---- 表情 / 动作目录 ----
  const EXPRS = [
    { id: 'neutral', name: '平静', prob: 0, mood: '' },
    { id: 'happy', name: '开心', prob: 10, mood: '✧' },
    { id: 'shy', name: '害羞', prob: 8, mood: '♡' },
    { id: 'surprise', name: '惊讶', prob: 6, mood: '！' },
    { id: 'wink', name: '眨眼', prob: 8, mood: '★' },
    { id: 'sad', name: '委屈', prob: 4, mood: '…' },
    { id: 'angry', name: '生气', prob: 4, mood: '※' },
    { id: 'sleepy', name: '困困', prob: 4, mood: '☽' }
  ];
  const SOLO_ACTIONS = [
    { id: 'wave', name: '挥手', anim: 'wave', expr: 'happy', fx: '✧', prob: 6, say: ['嗨！', '你好呀。'] },
    { id: 'nod', name: '点头', anim: 'nod', expr: 'happy', prob: 6 },
    { id: 'hop', name: '跳一下', anim: 'hop', expr: 'happy', fx: '✦', prob: 5 },
    { id: 'spin', name: '转一圈', anim: 'spin', expr: 'wink', fx: '✧', prob: 4 },
    { id: 'wiggle', name: '害羞扭扭', anim: 'wiggle', expr: 'shy', fx: '✿', prob: 4 },
    { id: 'heart', name: '比心', anim: 'heart', expr: 'happy', fx: '♥', prob: 5 },
    { id: 'bow', name: '鞠躬', anim: 'bow', expr: 'shy', prob: 3 },
    { id: 'stretch', name: '伸懒腰', anim: 'stretch', expr: 'sleepy', fx: '☁', prob: 3 }
  ];
  const DUO_ACTIONS = [
    { id: 'hug', name: '贴贴抱抱', anim: 'hug', fx: '♥', exprDream: 'happy', exprUser: 'shy', prob: 4 },
    { id: 'highfive', name: '击掌', anim: 'highfive', fx: '✦', exprDream: 'happy', exprUser: 'happy', prob: 3 },
    { id: 'heartduo', name: '一起比心', anim: 'heartduo', fx: '♡♥', exprDream: 'happy', exprUser: 'happy', prob: 4 },
    { id: 'headpat', name: '摸摸头', anim: 'headpat', fx: '✿', exprDream: 'shy', exprUser: 'happy', prob: 3 },
    { id: 'hold', name: '牵手晃', anim: 'hold', fx: '♪', exprDream: 'happy', exprUser: 'shy', prob: 3 },
    { id: 'cheer', name: '一起欢呼', anim: 'cheer', fx: '★', exprDream: 'happy', exprUser: 'happy', prob: 3 }
  ];
  const EXPR_MAP = {}; EXPRS.forEach((e) => { EXPR_MAP[e.id] = e; });
  const SOLO_MAP = {}; SOLO_ACTIONS.forEach((e) => { SOLO_MAP[e.id] = e; });
  const DUO_MAP = {}; DUO_ACTIONS.forEach((e) => { DUO_MAP[e.id] = e; });

  const DEFAULT_RULES = [
    { id: 'k1', keyword: '抱抱', target: 'both', action: 'hug', prob: 100 },
    { id: 'k2', keyword: '亲亲/么么', target: 'both', action: 'heartduo', prob: 90 },
    { id: 'k3', keyword: '晚安', target: 'dream', action: 'sleepy', prob: 85 },
    { id: 'k4', keyword: '早安', target: 'dream', action: 'wave', prob: 85 },
    { id: 'k5', keyword: '想你/想你了', target: 'dream', action: 'shy', prob: 90 },
    { id: 'k6', keyword: '哈哈/嘿嘿', target: 'speaker', action: 'happy', prob: 70 },
    { id: 'k7', keyword: '摸摸/摸头', target: 'both', action: 'headpat', prob: 90 },
    { id: 'k8', keyword: '生气/哼', target: 'speaker', action: 'angry', prob: 80 },
    { id: 'k9', keyword: '击掌', target: 'both', action: 'highfive', prob: 90 },
    { id: 'k10', keyword: '厉害/好棒', target: 'speaker', action: 'hop', prob: 70 }
  ];
  const TARGETS = [
    { id: 'speaker', name: '发消息的人' },
    { id: 'dream', name: '梦角' },
    { id: 'user', name: '我' },
    { id: 'both', name: '两人一起' }
  ];

  function actionExists(id) { return !!(EXPR_MAP[id] || SOLO_MAP[id] || DUO_MAP[id]); }
  function actionName(id) {
    if (EXPR_MAP[id]) return EXPR_MAP[id].name;
    if (SOLO_MAP[id]) return SOLO_MAP[id].name;
    if (DUO_MAP[id]) return DUO_MAP[id].name;
    return id;
  }

  function defaultData() {
    const probs = {};
    EXPRS.forEach((e) => { probs[e.id] = e.prob; });
    SOLO_ACTIONS.forEach((e) => { probs[e.id] = e.prob; });
    DUO_ACTIONS.forEach((e) => { probs[e.id] = e.prob; });
    const looks = {};
    ALL_IDS.forEach((id) => { looks[id] = 'default'; });
    return { v: 3, visible: true, activeChar: 'shenyi', looks: looks, pos: null, probs: probs, keywordRules: clone(DEFAULT_RULES) };
  }

  function loadData() {
    const out = defaultData();
    let raw = null;
    try {
      const v = rawGet(KEY);
      if (typeof v === 'string' && v) raw = JSON.parse(v);
      else if (v && typeof v === 'object') raw = v;
    } catch (e) { raw = null; }
    if (!raw || typeof raw !== 'object') return out;
    if (typeof raw.visible === 'boolean') out.visible = raw.visible;
    if (DREAM_IDS.indexOf(raw.activeChar) >= 0) out.activeChar = raw.activeChar;
    if (raw.looks && typeof raw.looks === 'object') {
      ALL_IDS.forEach((id) => {
        const v = String(raw.looks[id] || '');
        out.looks[id] = Object.prototype.hasOwnProperty.call(CLOSETS[id].looks, v) ? v : 'default';
      });
    }
    if (raw.pos && typeof raw.pos === 'object') {
      const px = Number(raw.pos.x), py = Number(raw.pos.y);
      if (isFinite(px) && isFinite(py)) out.pos = { x: Math.max(0, Math.min(1, px)), y: Math.max(0, Math.min(1, py)) };
    }
    if (raw.probs && typeof raw.probs === 'object') {
      Object.keys(out.probs).forEach((k) => {
        const n = Number(raw.probs[k]);
        if (isFinite(n)) out.probs[k] = Math.max(0, Math.min(100, Math.round(n)));
      });
    }
    if (Array.isArray(raw.keywordRules)) {
      out.keywordRules = raw.keywordRules.slice(0, 40).map((r, i) => ({
        id: String((r && r.id) || ('k' + (i + 1))),
        keyword: String((r && r.keyword) || '').slice(0, 40),
        target: TARGETS.some((t) => t.id === (r && r.target)) ? r.target : 'dream',
        action: actionExists(r && r.action) ? r.action : 'wave',
        prob: Math.max(0, Math.min(100, Math.round(Number(r && r.prob)) || 0))
      })).filter((r) => r.keyword);
    }
    return out;
  }
  let data = loadData();
  function saveData() { try { rawSet(KEY, JSON.stringify(data)); } catch (e) {} }

  // ---- 形象资源 ----
  function lookOf(charId) {
    const c = CLOSETS[charId] || CLOSETS.shenyi;
    return c.looks[data.looks[charId]] || c.looks.default;
  }
  function avatarImg(charId, cls) {
    const look = lookOf(charId);
    return '<img class="cp-img' + (cls ? ' ' + cls : '') + '" src="' + look.img + '" alt="' + CHAR_INFO[charId].name + '" draggable="false">';
  }

  // ---- 运行时状态 ----
  const state = {
    expr: { dream: 'neutral', user: 'neutral' },
    timers: { dream: null, user: null },
    panelTab: 'wardrobe',
    wardrobeChar: 'shenyi',
    actTarget: 'dream',
    dragMoved: false,
    dirtyChanged: false
  };
  let root = null, panelWrap = null, pickerWrap = null;
  let elBubble = null, elStage = null, elNameDream = null;
  let bubbleTimer = null;

  function figureEls(side) {
    const ids = side === 'dream' ? ['cp-fig-dream', 'cp-act-dream'] : ['cp-fig-user', 'cp-act-user'];
    return ids.map((id) => $(id)).filter(Boolean);
  }
  function figArtIds(side) {
    return side === 'dream' ? ['cp-art-dream', 'cp-act-art-dream'] : ['cp-art-user', 'cp-act-art-user'];
  }
  function figMoodIds(side) {
    const ids = side === 'dream' ? ['cp-mood-dream', 'cp-act-mood-dream'] : ['cp-mood-user', 'cp-act-mood-user'];
    return ids.map((id) => $(id)).filter(Boolean);
  }

  function applyExpr(side, exprId) {
    const e = EXPR_MAP[exprId] || EXPR_MAP.neutral;
    figureEls(side).forEach((el) => {
      ['neutral', 'happy', 'shy', 'surprise', 'wink', 'sad', 'angry', 'sleepy'].forEach((k) => el.classList.remove('cp-expr-' + k));
      if (e.id !== 'neutral') el.classList.add('cp-expr-' + e.id);
    });
    figMoodIds(side).forEach((el) => {
      el.textContent = e.id === 'neutral' ? '' : e.mood;
      el.classList.toggle('show', e.id !== 'neutral');
    });
  }
  function renderPet() {
    if (!root) return;
    const dreamId = data.activeChar;
    ['cp-art-dream', 'cp-act-art-dream'].forEach((id) => { const el = $(id); if (el) el.innerHTML = avatarImg(dreamId); });
    ['cp-art-user', 'cp-act-art-user'].forEach((id) => { const el = $(id); if (el) el.innerHTML = avatarImg('user'); });
    const name = CHAR_INFO[dreamId].name;
    if (elNameDream) elNameDream.textContent = name;
    const actName = $('cp-act-name-dream');
    if (actName) actName.textContent = name;
    applyExpr('dream', state.expr.dream);
    applyExpr('user', state.expr.user);
    const val = $('cs-pet-char-val');
    if (val) val.textContent = name;
    const sw = $('cs-pet-show');
    if (sw) sw.checked = !!data.visible;
    if (panelWrap && !panelWrap.hidden && state.panelTab === 'wardrobe') {
      const art = $('cp-wd-art');
      if (art) art.innerHTML = avatarImg(state.wardrobeChar);
    }
  }

  function applyVisible() {
    if (!root) return;
    root.hidden = !data.visible;
    if (!data.visible) stopTimers();
    const sw = $('cs-pet-show');
    if (sw) sw.checked = !!data.visible;
  }
  function stopTimers() {
    clearTimeout(state.timers.dream); clearTimeout(state.timers.user);
    state.timers.dream = state.timers.user = null;
  }
  function setExpr(side, exprId, holdMs) {
    if (!EXPR_MAP[exprId]) exprId = 'neutral';
    state.expr[side] = exprId;
    applyExpr(side, exprId);
    clearTimeout(state.timers[side]);
    state.timers[side] = null;
    if (holdMs !== 0) {
      state.timers[side] = setTimeout(() => {
        state.expr[side] = 'neutral';
        applyExpr(side, 'neutral');
      }, holdMs || 3200);
    }
  }
  function say(text, ms) {
    if (!elBubble) return;
    elBubble.textContent = text;
    elBubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => elBubble.classList.remove('show'), ms || 4000);
  }
  function saySide(side, text) {
    const name = side === 'user' ? '我' : CHAR_INFO[data.activeChar].name;
    say(name + '：' + text, 3000);
  }

  // ---- 动作与特效 ----
  function fxLayers() {
    return ['cp-fx-layer', 'cp-act-fx'].map((id) => $(id)).filter(Boolean);
  }
  function spawnFx(fx, side, n) {
    if (!fx) return;
    const glyphs = fx.split('');
    fxLayers().forEach((layer) => {
      const host = layer.parentElement;
      if (!host || host.hidden) return;
      for (let i = 0; i < (n || 5); i++) {
        const s = document.createElement('span');
        s.className = 'cp-fx-item cp-fx-' + (side || 'center');
        s.textContent = rnd(glyphs);
        s.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px');
        s.style.setProperty('--dur', (0.85 + Math.random() * 0.5).toFixed(2) + 's');
        s.style.setProperty('--delay', (Math.random() * 0.18).toFixed(2) + 's');
        s.style.left = (side === 'user' ? (30 + Math.random() * 18) : side === 'dream' ? (58 + Math.random() * 18) : (42 + Math.random() * 22)) + '%';
        s.style.top = (24 + Math.random() * 16) + '%';
        layer.appendChild(s);
        setTimeout(() => { if (s.parentNode) s.parentNode.removeChild(s); }, 1700);
      }
    });
  }
  function playSolo(actionId, side) {
    const act = SOLO_MAP[actionId];
    if (!act) return;
    if (act.expr) setExpr(side, act.expr, 3200);
    figureEls(side).forEach((el) => {
      el.classList.remove('cp-do-' + act.anim);
      void el.offsetWidth;
      el.classList.add('cp-do-' + act.anim);
      setTimeout(() => el.classList.remove('cp-do-' + act.anim), 1400);
    });
    if (act.fx) spawnFx(act.fx, side, 4);
    if (act.say) setTimeout(() => { if (data.visible) saySide(side, rnd(act.say)); }, 120);
    vib(8);
  }
  function playDuo(actionId) {
    const act = DUO_MAP[actionId];
    if (!act) return;
    const hosts = [root, $('cp-act-stage')].filter(Boolean);
    hosts.forEach((h) => {
      h.classList.remove('cp-duo-' + act.anim);
      void h.offsetWidth;
      h.classList.add('cp-duo-' + act.anim);
      setTimeout(() => h.classList.remove('cp-duo-' + act.anim), 1700);
    });
    if (act.exprDream) setExpr('dream', act.exprDream, 3200);
    if (act.exprUser) setExpr('user', act.exprUser, 3200);
    if (act.fx) spawnFx(act.fx, 'center', 6);
    vib(10);
  }
  function triggerAction(actionId, target) {
    if (DUO_MAP[actionId]) { playDuo(actionId); return; }
    if (SOLO_MAP[actionId]) {
      if (target === 'both') { playSolo(actionId, 'dream'); playSolo(actionId, 'user'); }
      else playSolo(actionId, target === 'user' ? 'user' : 'dream');
      return;
    }
    if (EXPR_MAP[actionId]) {
      if (target === 'both') { setExpr('dream', actionId); setExpr('user', actionId); }
      else setExpr(target === 'user' ? 'user' : 'dream', actionId);
    }
  }
  function triggerManual(actionId) {
    if (DUO_MAP[actionId]) { playDuo(actionId); return; }
    triggerAction(actionId, state.actTarget === 'user' ? 'user' : 'dream');
  }

  // ---- 主 DOM ----
  function ensureDom() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'chat-pet';
    root.className = 'chat-pet';
    root.innerHTML = '<div class="cp-bubble" id="cp-bubble"></div>'
      + '<button class="cp-stage" id="cp-stage" type="button" aria-label="梦角形象，点击打开衣帽与动作" title="点我换装 / 做动作">'
      + '<span class="cp-figs">'
      + '<span class="cp-figure cp-fig-user" id="cp-fig-user"><span class="cp-art" id="cp-art-user"></span><span class="cp-mood" id="cp-mood-user"></span><span class="cp-name">我</span></span>'
      + '<span class="cp-figure cp-fig-dream" id="cp-fig-dream"><span class="cp-art" id="cp-art-dream"></span><span class="cp-mood" id="cp-mood-dream"></span><span class="cp-name" id="cp-name-dream">沈翊</span></span>'
      + '</span>'
      + '<span class="cp-fx-layer" id="cp-fx-layer"></span>'
      + '<span class="cp-tag">衣帽 · 动作</span>'
      + '</button>';
    page.appendChild(root);
    elStage = $('cp-stage');
    elNameDream = $('cp-name-dream');
    elBubble = $('cp-bubble');
    bindStage();
    ensurePanel();
    ensurePicker();
    renderPet();
    applyVisible();
    applyPos();
    observePage();
  }

  function applyPos() {
    if (!root || page.hidden) return;
    const pr = page.getBoundingClientRect();
    if (!pr.width || !pr.height) return;
    const rw = root.offsetWidth || 180, rh = root.offsetHeight || 122;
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

  function bindStage() {
    if (!elStage) return;
    elStage.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      const pr = page.getBoundingClientRect();
      const rr = root.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const offX = e.clientX - rr.left, offY = e.clientY - rr.top;
      let dragging = false;
      state.dragMoved = false;
      const move = (ev) => {
        if (!dragging && Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 6) dragging = true;
        if (!dragging) return;
        state.dragMoved = true;
        const maxL = Math.max(0, pr.width - rr.width);
        const maxT = Math.max(46, pr.height - rr.height - 64);
        const left = Math.max(0, Math.min(maxL, ev.clientX - pr.left - offX));
        const top = Math.max(46, Math.min(maxT, ev.clientY - pr.top - offY));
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
    elStage.addEventListener('click', () => {
      if (state.dragMoved) { state.dragMoved = false; return; }
      openPanel('wardrobe');
    });
  }

  // ---- 底部面板（衣帽柜 / 动作 / 关键词 / 概率） ----
  function ensurePanel() {
    if (panelWrap) return;
    panelWrap = document.createElement('div');
    panelWrap.id = 'cp-panel';
    panelWrap.className = 'cp-panel-wrap';
    panelWrap.hidden = true;
    panelWrap.innerHTML = '<div class="cp-mask" data-close="1"></div>'
      + '<section class="cp-panel" role="dialog" aria-modal="true" aria-label="梦角形象设置">'
      + '<div class="cp-panel-head"><div class="cp-panel-title"><b>梦角形象</b><span id="cp-panel-sub">衣帽柜</span></div>'
      + '<button class="cp-x" type="button" data-close="1" aria-label="关闭">✕</button></div>'
      + '<div class="cp-tabs" id="cp-tabs">'
      + '<button type="button" data-ptab="wardrobe" class="active">衣帽柜</button>'
      + '<button type="button" data-ptab="actions">动作</button>'
      + '<button type="button" data-ptab="keywords">关键词</button>'
      + '<button type="button" data-ptab="probs">概率</button>'
      + '</div>'
      + '<div class="cp-panel-body" id="cp-pane-wardrobe"></div>'
      + '<div class="cp-panel-body" id="cp-pane-actions" hidden></div>'
      + '<div class="cp-panel-body" id="cp-pane-keywords" hidden></div>'
      + '<div class="cp-panel-body" id="cp-pane-probs" hidden></div>'
      + '</section>';
    document.body.appendChild(panelWrap);
    panelWrap.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-close]')) { closePanel(); return; }
      const tab = e.target.closest ? e.target.closest('[data-ptab]') : null;
      if (tab) { switchPanelTab(tab.dataset.ptab); return; }
      if (panelWrap.contains(e.target)) panelClick(e);
    });
    panelWrap.addEventListener('input', panelInput);
    panelWrap.addEventListener('change', panelInput);
  }

  function ensurePicker() {
    if (pickerWrap) return;
    pickerWrap = document.createElement('div');
    pickerWrap.id = 'cp-picker';
    pickerWrap.className = 'cp-panel-wrap';
    pickerWrap.hidden = true;
    pickerWrap.innerHTML = '<div class="cp-mask" data-close="1"></div>'
      + '<section class="cp-panel cp-picker" role="dialog" aria-modal="true" aria-label="选择展示的梦角">'
      + '<div class="cp-panel-head"><div class="cp-panel-title"><b>展示的梦角</b><span>选择出现在聊天页的梦角</span></div>'
      + '<button class="cp-x" type="button" data-close="1" aria-label="关闭">✕</button></div>'
      + '<div class="cp-pick-list" id="cp-pick-list"></div>'
      + '</section>';
    document.body.appendChild(pickerWrap);
    pickerWrap.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-close]')) { closePicker(); return; }
      const item = e.target.closest ? e.target.closest('[data-char]') : null;
      if (item) {
        setActiveChar(item.dataset.char);
        closePicker();
      }
    });
  }

  function openPanel(tab) {
    if (!panelWrap) return;
    if (tab) state.panelTab = tab;
    if (state.panelTab === 'wardrobe') state.wardrobeChar = data.activeChar;
    panelWrap.hidden = false;
    switchPanelTab(state.panelTab);
  }
  function closePanel() { if (panelWrap) panelWrap.hidden = true; }
  function openPicker() { if (!pickerWrap) return; renderPicker(); pickerWrap.hidden = false; }
  function closePicker() { if (pickerWrap) pickerWrap.hidden = true; }

  function switchPanelTab(tab) {
    state.panelTab = tab;
    if (!panelWrap) return;
    const names = { wardrobe: '衣帽柜', actions: '动作与表情', keywords: '关键词触发', probs: '触发概率' };
    const sub = $('cp-panel-sub');
    if (sub) sub.textContent = names[tab] || '';
    panelWrap.querySelectorAll('[data-ptab]').forEach((b) => b.classList.toggle('active', b.dataset.ptab === tab));
    ['wardrobe', 'actions', 'keywords', 'probs'].forEach((k) => {
      const p = $('cp-pane-' + k);
      if (p) p.hidden = k !== tab;
    });
    if (tab === 'wardrobe') renderWardrobe();
    else if (tab === 'actions') renderActions();
    else if (tab === 'keywords') renderKeywords();
    else if (tab === 'probs') renderProbs();
  }

  function renderWardrobe() {
    const pane = $('cp-pane-wardrobe');
    if (!pane) return;
    if (ALL_IDS.indexOf(state.wardrobeChar) < 0) state.wardrobeChar = data.activeChar;
    const wc = state.wardrobeChar;
    const clos = CLOSETS[wc];
    const cur = data.looks[wc];
    const isDream = DREAM_IDS.indexOf(wc) >= 0;
    const isActive = wc === data.activeChar;
    const tabs = ALL_IDS.map((id) => '<button type="button" class="cp-wtab' + (wc === id ? ' active' : '') + '" data-wchar="' + id + '">' + CHAR_INFO[id].name + '</button>').join('');
    const looks = Object.keys(clos.looks).map((id) => {
      const it = clos.looks[id];
      return '<button type="button" class="cp-chip cp-look-chip' + (cur === id ? ' active' : '') + '" data-look="' + id + '">'
        + '<i class="cp-swatch" style="background:' + it.swatch + '"></i><span>' + esc(it.name) + '</span></button>';
    }).join('');
    pane.innerHTML = '<div class="cp-wtabs">' + tabs + '</div>'
      + '<div class="cp-wd-preview"><div class="cp-wd-art" id="cp-wd-art">' + avatarImg(wc) + '</div>'
      + '<div class="cp-wd-meta"><b>' + CHAR_INFO[wc].name + '</b><p>' + esc(clos.title) + ' · 独立存档，不与其他角色共用</p>'
      + (isDream ? '<button class="cp-btn-soft" type="button" id="cp-wd-set" ' + (isActive ? 'disabled' : '') + '>' + (isActive ? '正在聊天页展示' : '设为当前展示') + '</button>' : '<p class="cp-wd-tip">「我」的形象固定与梦角同台展示</p>')
      + '</div></div>'
      + '<div class="cp-row"><div class="cp-row-label">服饰与配饰造型</div><div class="cp-chips">' + looks + '</div></div>'
      + '<p class="cp-hint" id="cp-look-desc">' + esc(clos.looks[cur].desc) + '</p>'
      + '<div class="cp-panel-foot"><button class="cp-random" type="button" data-wd="random">🎲 随机造型</button>'
      + '<button class="cp-reset" type="button" data-wd="reset">恢复默认</button></div>';
  }

  function renderActions() {
    const pane = $('cp-pane-actions');
    if (!pane) return;
    const dreamName = CHAR_INFO[data.activeChar].name;
    const exprChips = EXPRS.map((e) => '<button type="button" class="cp-chip" data-act="' + e.id + '">' + e.name + '</button>').join('');
    const soloChips = SOLO_ACTIONS.map((e) => '<button type="button" class="cp-chip" data-act="' + e.id + '">' + e.name + '</button>').join('');
    const duoChips = DUO_ACTIONS.map((e) => '<button type="button" class="cp-chip cp-chip-duo" data-act="' + e.id + '">' + e.name + '</button>').join('');
    pane.innerHTML = '<div class="cp-act-stage" id="cp-act-stage">'
      + '<div class="cp-figs">'
      + '<div class="cp-figure cp-fig-user" id="cp-act-user"><span class="cp-art" id="cp-act-art-user"></span><span class="cp-mood" id="cp-act-mood-user"></span><span class="cp-name">我</span></div>'
      + '<div class="cp-figure cp-fig-dream" id="cp-act-dream"><span class="cp-art" id="cp-act-art-dream"></span><span class="cp-mood" id="cp-act-mood-dream"></span><span class="cp-name" id="cp-act-name-dream">' + dreamName + '</span></div>'
      + '</div><div class="cp-fx-layer" id="cp-act-fx"></div></div>'
      + '<div class="cp-act-target"><span>动作对象</span>'
      + '<button type="button" class="cp-tchip' + (state.actTarget === 'dream' ? ' active' : '') + '" data-atarget="dream">' + dreamName + '</button>'
      + '<button type="button" class="cp-tchip' + (state.actTarget === 'user' ? ' active' : '') + '" data-atarget="user">我</button></div>'
      + '<div class="cp-row"><div class="cp-row-label">表情</div><div class="cp-chips">' + exprChips + '</div></div>'
      + '<div class="cp-row"><div class="cp-row-label">单人动作（作用于上方所选对象）</div><div class="cp-chips">' + soloChips + '</div></div>'
      + '<div class="cp-row"><div class="cp-row-label">互动动作（梦角与我一起）</div><div class="cp-chips">' + duoChips + '</div></div>'
      + '<p class="cp-hint">点选项立即触发；聊天时还会按「关键词」和「概率」自动触发。</p>';
    renderPet();
  }

  function renderKeywords() {
    const pane = $('cp-pane-keywords');
    if (!pane) return;
    const actionOpts = (sel) => {
      const g = (label, arr) => '<optgroup label="' + label + '">' + arr.map((a) => '<option value="' + a.id + '"' + (a.id === sel ? ' selected' : '') + '>' + a.name + '</option>').join('') + '</optgroup>';
      return g('表情', EXPRS.filter((e) => e.id !== 'neutral')) + g('单人动作', SOLO_ACTIONS) + g('互动动作', DUO_ACTIONS);
    };
    const rows = data.keywordRules.map((r) => {
      return '<div class="cp-rule" data-rid="' + esc(r.id) + '">'
        + '<div class="cp-rule-top"><input class="cp-rule-kw" type="text" maxlength="40" value="' + esc(r.keyword) + '" placeholder="关键词（多个用 / 分隔）" aria-label="关键词">'
        + '<button class="cp-rule-del" type="button" data-rdel="' + esc(r.id) + '">删除</button></div>'
        + '<div class="cp-rule-mid"><select class="cp-rule-target" aria-label="触发对象">'
        + TARGETS.map((t) => '<option value="' + t.id + '"' + (t.id === r.target ? ' selected' : '') + '>' + t.name + '</option>').join('') + '</select>'
        + '<select class="cp-rule-action" aria-label="触发动作">' + actionOpts(r.action) + '</select></div>'
        + '<div class="cp-rule-bot"><span>触发概率</span><input class="cp-rule-prob" type="range" min="0" max="100" step="1" value="' + r.prob + '" aria-label="触发概率">'
        + '<output class="cp-rule-out">' + r.prob + '%</output></div></div>';
    }).join('');
    pane.innerHTML = '<p class="cp-hint cp-hint-top">聊天消息包含关键词时，有对应概率自动触发动作（多个关键词用 / 分隔）。</p>'
      + '<div class="cp-rules" id="cp-rules">' + (rows || '<p class="cp-empty">还没有关键词规则，点下面新增一条。</p>') + '</div>'
      + '<div class="cp-panel-foot"><button class="cp-random" type="button" id="cp-rule-add">＋ 新增关键词规则</button></div>';
  }

  function renderProbs() {
    const pane = $('cp-pane-probs');
    if (!pane) return;
    const group = (title, arr) => '<div class="cp-row"><div class="cp-row-label">' + title + '</div>'
      + arr.map((a) => {
        const p = data.probs[a.id] != null ? data.probs[a.id] : 0;
        return '<div class="cp-prob-row"><span class="cp-prob-name">' + a.name + '</span>'
          + '<input type="range" min="0" max="100" step="1" value="' + p + '" data-prob="' + a.id + '" aria-label="' + a.name + '触发概率">'
          + '<output class="cp-prob-out">' + p + '%</output></div>';
      }).join('') + '</div>';
    pane.innerHTML = '<p class="cp-hint cp-hint-top">收到新消息时，按下面的概率随机触发对应表情 / 动作（0% = 不触发，100% = 每次都会）；修改立即生效。</p>'
      + group('表情', EXPRS) + group('单人动作', SOLO_ACTIONS) + group('互动动作', DUO_ACTIONS)
      + '<p class="cp-hint">关键词规则的触发概率在「关键词」页单独调整。</p>';
  }

  function panelClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const wtab = t.closest('[data-wchar]');
    if (wtab) {
      state.wardrobeChar = wtab.dataset.wchar;
      renderWardrobe();
      vib(6);
      return;
    }
    if (t.closest('#cp-wd-set')) {
      if (DREAM_IDS.indexOf(state.wardrobeChar) >= 0) setActiveChar(state.wardrobeChar);
      return;
    }
    const lookBtn = t.closest('.cp-look-chip[data-look]');
    if (lookBtn) {
      const cid = state.wardrobeChar;
      const id = lookBtn.dataset.look;
      if (CLOSETS[cid].looks[id]) {
        data.looks[cid] = id;
        data.dirtyChanged = true;
        saveData();
        renderWardrobe();
        renderPet();
        vib(8);
      }
      return;
    }
    const wd = t.closest('[data-wd]');
    if (wd) {
      const cid = state.wardrobeChar;
      if (wd.dataset.wd === 'random') {
        const keys = Object.keys(CLOSETS[cid].looks);
        data.looks[cid] = keys[Math.floor(Math.random() * keys.length)];
      } else {
        data.looks[cid] = 'default';
      }
      data.dirtyChanged = true;
      saveData();
      renderWardrobe();
      renderPet();
      vib(10);
      return;
    }
    const at = t.closest('[data-atarget]');
    if (at) {
      state.actTarget = at.dataset.atarget === 'user' ? 'user' : 'dream';
      renderActions();
      return;
    }
    const act = t.closest('[data-act]');
    if (act) {
      triggerManual(act.dataset.act);
      return;
    }
    const del = t.closest('[data-rdel]');
    if (del) {
      data.keywordRules = data.keywordRules.filter((r) => r.id !== del.dataset.rdel);
      saveData();
      renderKeywords();
      vib(8);
      return;
    }
    if (t.closest('#cp-rule-add')) {
      if (data.keywordRules.length >= 40) return;
      data.keywordRules.push({ id: 'k' + Date.now().toString(36), keyword: '摸摸头', target: 'dream', action: 'wave', prob: 80 });
      saveData();
      renderKeywords();
      const list = $('cp-rules');
      if (list) { const last = list.lastElementChild; if (last && last.querySelector) { const inp = last.querySelector('.cp-rule-kw'); if (inp) { inp.focus(); inp.select(); } } }
      vib(8);
    }
  }

  function panelInput(e) {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (t.dataset.prob) {
      const id = t.dataset.prob;
      const v = Math.max(0, Math.min(100, Math.round(Number(t.value) || 0)));
      data.probs[id] = v;
      const out = t.parentElement ? t.parentElement.querySelector('.cp-prob-out') : null;
      if (out) out.textContent = v + '%';
      saveData();
      return;
    }
    const ruleEl = t.closest ? t.closest('.cp-rule') : null;
    if (ruleEl) {
      const rule = data.keywordRules.filter((r) => r.id === ruleEl.dataset.rid)[0];
      if (!rule) return;
      if (t.classList.contains('cp-rule-kw')) {
        rule.keyword = String(t.value || '').slice(0, 40);
        saveData();
      } else if (t.classList.contains('cp-rule-target')) {
        rule.target = TARGETS.some((x) => x.id === t.value) ? t.value : 'dream';
        saveData();
      } else if (t.classList.contains('cp-rule-action')) {
        rule.action = actionExists(t.value) ? t.value : 'wave';
        saveData();
      } else if (t.classList.contains('cp-rule-prob')) {
        rule.prob = Math.max(0, Math.min(100, Math.round(Number(t.value) || 0)));
        const out = ruleEl.querySelector('.cp-rule-out');
        if (out) out.textContent = rule.prob + '%';
        saveData();
      }
    }
  }

  function renderPicker() {
    const list = $('cp-pick-list');
    if (!list) return;
    list.innerHTML = DREAM_IDS.map((id) => {
      const on = data.activeChar === id;
      const look = lookOf(id);
      return '<button type="button" class="cp-pick-item' + (on ? ' active' : '') + '" data-char="' + id + '">'
        + '<span class="cp-pick-art">' + avatarImg(id) + '</span>'
        + '<span class="cp-pick-meta"><b>' + CHAR_INFO[id].name + '</b><i>' + esc(CLOSETS[id].title) + ' · ' + esc(look.name) + '</i></span>'
        + '<span class="cp-pick-check">' + (on ? '✓' : '') + '</span></button>';
    }).join('');
  }

  function setActiveChar(id) {
    closePicker();
    if (DREAM_IDS.indexOf(id) < 0 || data.activeChar === id) return;
    data.activeChar = id;
    state.expr.dream = 'neutral';
    saveData();
    renderPet();
    if (panelWrap && !panelWrap.hidden && state.panelTab === 'wardrobe') renderWardrobe();
    if (data.visible) {
      const lines = { shenyi: '今天也来陪你啦。', liqi: '我在这儿。', chali: '想我了没？' };
      setTimeout(() => { if (!page.hidden) saySide('dream', lines[id] || '你好呀。'); }, 200);
    }
    vib(10);
  }

  // ---- 聊天消息监听：关键词 + 概率自动触发 ----
  function splitKeywords(kw) {
    return String(kw || '').split(/[\/,，、|]/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  }
  function matchRule(rule, text) {
    const t = String(text || '').toLowerCase();
    return splitKeywords(rule.keyword).some((k) => t.indexOf(k) >= 0);
  }
  function handleIncomingMessage(side, text) {
    if (!data.visible || !text) return;
    let matched = false;
    let triggered = false;
    const rules = (data.keywordRules || []).slice();
    for (let i = 0; i < rules.length; i++) {
      const r = rules[i];
      if (!matchRule(r, text)) continue;
      matched = true;
      const p = Math.max(0, Math.min(100, Number(r.prob) || 0));
      if (Math.random() * 100 >= p) continue;
      let target = r.target;
      if (target === 'speaker') target = side;
      triggerAction(r.action, target);
      triggered = true;
      break;
    }
    if (matched && triggered) return;
    const pool = [];
    EXPRS.forEach((e) => { if (e.id !== 'neutral') pool.push({ id: e.id, prob: Number(data.probs[e.id] || 0) }); });
    SOLO_ACTIONS.forEach((e) => pool.push({ id: e.id, prob: Number(data.probs[e.id] || 0) }));
    DUO_ACTIONS.forEach((e) => pool.push({ id: e.id, prob: Number(data.probs[e.id] || 0), duo: true }));
    const hits = pool.filter((it) => it.prob > 0 && Math.random() * 100 < it.prob);
    if (!hits.length) return;
    const pick = hits[Math.floor(Math.random() * hits.length)];
    if (pick.duo) playDuo(pick.id);
    else if (EXPR_MAP[pick.id]) setExpr(side, pick.id);
    else playSolo(pick.id, side);
  }
  let chatObserver = null;
  function watchChat() {
    const body = document.getElementById('chat-body');
    if (!body || chatObserver) return;
    chatObserver = new MutationObserver((muts) => {
      const added = [];
      muts.forEach((m) => {
        if (m.type !== 'childList') return;
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1 && n.classList && n.classList.contains('msg')) added.push(n);
        });
      });
      if (!added.length) return;
      if (added.length > 2) return; // 批量渲染历史消息，不触发
      const node = added[added.length - 1];
      const side = node.classList.contains('msg-out') ? 'user' : 'dream';
      const bubble = node.querySelector('.msg-bubble');
      const text = (bubble ? bubble.textContent : node.textContent || '').trim();
      if (!text || text.length > 300) return;
      handleIncomingMessage(side, text);
    });
    chatObserver.observe(body, { childList: true });
  }

  // ---- 页面显示监听 ----
  let pageWasVisible = false;
  function observePage() {
    pageWasVisible = !page.hidden;
    if (pageWasVisible) setTimeout(() => { if (data.visible) saySide('dream', rnd(['今天也来陪你啦。', '点我可以换装、做动作。', '我一直都在。'])); }, 900);
    if (window.MutationObserver) {
      new MutationObserver(() => {
        if (!page.hidden && !pageWasVisible) {
          pageWasVisible = true;
          renderPet();
          applyPos();
          if (data.visible) setTimeout(() => saySide('dream', rnd(['今天也来陪你啦。', '点我可以换装、做动作。', '我一直都在。'])), 700);
        } else if (page.hidden && pageWasVisible) {
          pageWasVisible = false;
          if (elBubble) elBubble.classList.remove('show');
        }
      }).observe(page, { attributes: true, attributeFilter: ['hidden', 'class'] });
    }
    window.addEventListener('resize', () => { if (!page.hidden) applyPos(); });
  }

  // ---- 设置页（聊天设置 → 形象） ----
  function syncSettings() {
    const sw = $('cs-pet-show');
    if (sw) sw.checked = !!data.visible;
    const val = $('cs-pet-char-val');
    if (val) val.textContent = CHAR_INFO[data.activeChar].name;
  }
  function bindSettings() {
    const sw = $('cs-pet-show');
    if (sw) {
      sw.addEventListener('change', () => {
        data.visible = !!sw.checked;
        saveData();
        applyVisible();
        if (data.visible) { renderPet(); if (!page.hidden) saySide('dream', '我又出来啦。'); }
      });
    }
    const charRow = $('cs-pet-char-row');
    if (charRow) charRow.addEventListener('click', (e) => {
      openPicker();
      if (e && e.stopPropagation) e.stopPropagation();
    });
    const wdRow = $('cs-pet-wardrobe-row');
    if (wdRow) wdRow.addEventListener('click', () => openPanel('wardrobe'));
    const actRow = $('cs-pet-action-row');
    if (actRow) actRow.addEventListener('click', () => openPanel('actions'));
    syncSettings();
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (pickerWrap && !pickerWrap.hidden) { closePicker(); return; }
    if (panelWrap && !panelWrap.hidden) closePanel();
  });

  document.addEventListener('contact-switched', () => {
    data = loadData();
    state.expr = { dream: 'neutral', user: 'neutral' };
    stopTimers();
    state.dragMoved = false;
    if (root) {
      renderPet();
      applyVisible();
      applyPos();
      syncSettings();
    }
    closePanel();
    closePicker();
  });

  function esc(v) {
    return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function boot() {
    ensureDom();
    bindSettings();
    watchChat();
    if (!page.hidden) { renderPet(); applyVisible(); applyPos(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // 调试/自检入口
  window.__chatPet = {
    openPanel: openPanel,
    closePanel: closePanel,
    openPicker: openPicker,
    setActiveChar: setActiveChar,
    trigger: triggerManual,
    playDuo: playDuo,
    playSolo: playSolo,
    setExpr: setExpr,
    incoming: handleIncomingMessage,
    state: function () { return JSON.parse(JSON.stringify(data)); },
    lookOf: function (id) { return lookOf(id || data.activeChar); }
  };
})();
