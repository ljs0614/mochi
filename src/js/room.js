// ===== 房间：梦境小屋（桌面图标 + 聊天「更多功能」进入；独立全屏页 page-room） =====
// 结构：chat-head + .rm-scroll（场景卡 / 工具条 / 心动值与今日心愿）；商场·衣柜·地图·装修·
// 陪伴·感应·信息都是页内浮层（.rm-ov 底部抽屉，点遮罩或关闭收起）。
// 数据按联系人隔离：activeStore() 键 room-game（无 activeStore 时退回 localStorage 同键），
// 读到不完整对象一律与默认值深合并，绝不因缺字段报错、绝不清空已有布置。
// 头像不缓存：每次渲染现读 cs-avatar-partner / cs-avatar-user（缺图回落首字圆头像）。
// 梦角沿用冷却式随机行为（780ms 走一格，停留 10~75 秒，按房内现有家具筛权重）；
// 我的角色只在点地面时逐格走过去，绝不自动移动。
(function () {
  const page = document.getElementById('page-room');
  if (!page) return;
  const KEY = 'room-game';
  const svgNS = 'http://www.w3.org/2000/svg';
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

  // ---- 小工具 ----
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function pn() {
    try {
      const s = store();
      const n = s ? (s.get('lbl-partner') || s.get('cs-lbl-partner')) : '';
      return n || '梦角';
    } catch (e) { return '梦角'; }
  }
  function tone(v, d, lo, hi) {
    const n = Number(v);
    if (!isFinite(n)) return d;
    return Math.max(lo, Math.min(hi, Math.round(n)));
  }
  function todayKey(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function formatCoins(v) { try { return Number(v || 0).toLocaleString('zh-CN'); } catch (e) { return String(v || 0); } }
  function escapeHtml(v) {
    return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

  let toastT = null;
  function toast(t) {
    const el = $('rm-toast');
    if (!el) return;
    el.textContent = t;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 2400);
  }

  // ---- 商品目录 ----
  const categories = [
    { id: 'all', name: '精选' },
    { id: 'furniture', name: '家具' },
    { id: 'light', name: '灯饰' },
    { id: 'plant', name: '绿植' },
    { id: 'decor', name: '装饰' },
    { id: 'renovation', name: '装修' }
  ];
  const catalog = [
    { id: 'sofa', name: '云朵双人沙发', desc: '软乎乎的环抱感', price: 680, category: 'furniture', colors: ['#e8d7d2', '#d8c9e1', '#b8cdbf'], x: 425, y: 487 },
    { id: 'table', name: '橡木圆茶几', desc: '放一杯温热的茶', price: 360, category: 'furniture', colors: ['#bf9373', '#dbc1a5', '#aa91a4'], x: 545, y: 565 },
    { id: 'chair', name: '莓果单人椅', desc: '留给自己的角落', price: 420, category: 'furniture', colors: ['#dca8b5', '#b7c9d5', '#d8c6a6'], x: 700, y: 555 },
    { id: 'bed', name: '云朵软包床', desc: '把每个好梦接住', price: 980, category: 'furniture', colors: ['#dfc2c9', '#c6b8d7', '#b7cabb'], x: 450, y: 490 },
    { id: 'desk', name: '靠窗双人书桌', desc: '各做各的事也很好', price: 560, category: 'furniture', colors: ['#c7a183', '#d4bda7', '#b4a3bd'], x: 510, y: 500 },
    { id: 'bookcase', name: '原木小书架', desc: '收藏喜欢的故事', price: 520, category: 'furniture', colors: ['#b88f72', '#d6bca3', '#a99bb8'], x: 305, y: 475 },
    { id: 'wardrobe', name: '我们的双门衣柜', desc: '收好每天的新心情', price: 760, category: 'furniture', colors: ['#d7b7ae', '#c4b3d2', '#afc4b5'], x: 720, y: 455 },
    { id: 'lamp', name: '日落落地灯', desc: '亮起一小片黄昏', price: 260, category: 'light', colors: ['#e6bd92', '#d8b4c4', '#b6c7b5'], x: 280, y: 460 },
    { id: 'mushroom', name: '蘑菇床头灯', desc: '圆圆的暖光', price: 180, category: 'light', colors: ['#dfa6ac', '#c5b1d5', '#e1c28f'], x: 640, y: 480 },
    { id: 'plant', name: '龟背竹盆栽', desc: '一起慢慢长大', price: 180, category: 'plant', colors: ['#87a58f', '#9bb39a', '#7c9fa0'], x: 855, y: 500 },
    { id: 'flowers', name: '奶油小花瓶', desc: '今天也很浪漫', price: 120, category: 'plant', colors: ['#e6c0c7', '#b8cde0', '#d8c59f'], x: 530, y: 545 },
    { id: 'rug', name: '奶油编织地毯', desc: '赤脚踩也很柔软', price: 240, category: 'decor', colors: ['#eee0c8', '#dfc8d1', '#c7d2c5'], x: 510, y: 560 },
    { id: 'cushion', name: '星星抱枕', desc: '抱住一颗小星星', price: 90, category: 'decor', colors: ['#e4c58e', '#d5b4c4', '#b4c7d5'], x: 430, y: 455 },
    { id: 'wall', name: '全屋墙漆', desc: '换一种今天的心情', price: 300, category: 'renovation', colors: ['#f1dfe0', '#ddd8ea', '#dce7dc', '#eee1ca'] },
    { id: 'wood', name: '木地板通铺', desc: '从脚下改变小家', price: 420, category: 'renovation', colors: ['#d6b99e', '#c7ab9c', '#dccdb6', '#b8aca5'] }
  ];
  const CATALOG = {};
  catalog.forEach((it) => { CATALOG[it.id] = it; });
  function getItem(id) { return CATALOG[id] || null; }
  function colorOf(id, idx) {
    const it = getItem(id);
    if (!it) return '#ddd';
    const n = it.colors.length;
    const i = Math.abs(Number(idx) || 0) % n;
    return it.colors[i];
  }

  const roomCatalog = {
    living: { name: '午后奶油小屋', map: '客厅', code: 'ROOM 01', atm: '晴日' },
    bedroom: { name: '晚安云朵卧室', map: '卧室', code: 'ROOM 02', atm: '夜晚' },
    study: { name: '安静共存书房', map: '书房', code: 'ROOM 03', atm: '静读' },
    balcony: { name: '晚风绿植阳台', map: '阳台', code: 'ROOM 04', atm: '晚风' }
  };
  const themeCatalog = {
    cream: { name: '奶油日记', desc: '原木与奶油粉色', wall: 0, floor: 0, color: 0 },
    lavender: { name: '香芋晚风', desc: '温柔的紫灰配色', wall: 1, floor: 1, color: 1 },
    sage: { name: '薄荷晴日', desc: '绿植与清爽浅色', wall: 2, floor: 2, color: 2 }
  };
  const goalCatalog = {
    interact: { name: '和 TA 互动', target: 3, reward: 30, unit: '次' },
    decorate: { name: '布置小屋', target: 3, reward: 40, unit: '次' },
    focus: { name: '一起陪伴', target: 600, reward: 60, unit: '分钟' }
  };

  const outfitCatalog = [
    { id: 'cream', name: '奶油居家套装', color: '#dec39e', parts: { top: 'cream', bottom: 'beige', shoes: 'cream', held: 'book' } },
    { id: 'lavender', name: '香芋针织套装', color: '#b7a3ca', parts: { top: 'lavender', bottom: 'lavender', shoes: 'brown', held: 'cup' } },
    { id: 'sage', name: '薄荷出游套装', color: '#9fbaa8', parts: { top: 'sage', bottom: 'sage', shoes: 'white', held: 'flower' } },
    { id: 'rose', name: '莓果约会套装', color: '#d8a2b1', parts: { top: 'rose', bottom: 'rose', shoes: 'brown', held: 'flower' } },
    { id: 'denim', name: '晴空牛仔套装', color: '#94acc4', parts: { top: 'denim', bottom: 'denim', shoes: 'white', held: 'book' } },
    { id: 'pajama', name: '云朵睡衣套装', color: '#d2c7df', parts: { top: 'pajama', bottom: 'pajama', shoes: 'slippers', held: 'star' } }
  ];
  const wardrobePartCatalog = {
    top: [
      { id: 'cream', name: '奶油毛衣', color: '#dec39e' }, { id: 'lavender', name: '香芋针织衫', color: '#b7a3ca' },
      { id: 'sage', name: '薄荷衬衫', color: '#9fbaa8' }, { id: 'rose', name: '莓果上衣', color: '#d8a2b1' },
      { id: 'denim', name: '晴空外套', color: '#94acc4' }, { id: 'pajama', name: '云朵睡衣', color: '#d2c7df' }
    ],
    bottom: [
      { id: 'beige', name: '奶白长裤', color: '#cbbb9f' }, { id: 'lavender', name: '灰紫长裤', color: '#9f91b0' },
      { id: 'sage', name: '鼠尾草裤', color: '#849e8b' }, { id: 'rose', name: '莓粉长裤', color: '#bd8999' },
      { id: 'denim', name: '牛仔长裤', color: '#718da8' }, { id: 'pajama', name: '云朵睡裤', color: '#c0b4cf' }
    ],
    shoes: [
      { id: 'cream', name: '奶油板鞋', color: '#d6c09c' }, { id: 'brown', name: '栗子小皮鞋', color: '#8e7165' },
      { id: 'white', name: '白白运动鞋', color: '#e9e5df' }, { id: 'slippers', name: '软绒拖鞋', color: '#c6a8ba' }
    ],
    held: [
      { id: 'none', name: '不拿物品', color: '#d8cfd6' }, { id: 'book', name: '喜欢的书', color: '#b8a1c3' },
      { id: 'cup', name: '温热奶茶', color: '#c69f7d' }, { id: 'flower', name: '一朵小花', color: '#d99fac' },
      { id: 'star', name: '星星抱枕', color: '#dfc185' }
    ]
  };

  const defaultState = {
    coins: 2680,
    owned: { sofa: 1, table: 1, lamp: 1, plant: 1, rug: 1, wall: 1, wood: 1, wardrobe: 1, bed: 1, desk: 1 },
    placed: [
      { uid: 'rug-1', id: 'rug', x: 510, y: 568, color: 0 },
      { uid: 'sofa-1', id: 'sofa', x: 425, y: 487, color: 0 },
      { uid: 'table-1', id: 'table', x: 545, y: 570, color: 0 },
      { uid: 'lamp-1', id: 'lamp', x: 280, y: 460, color: 0 },
      { uid: 'wardrobe-1', id: 'wardrobe', x: 720, y: 455, color: 0 },
      { uid: 'plant-1', id: 'plant', x: 855, y: 505, color: 0 }
    ],
    wallColor: 0,
    floorColor: 0,
    view: 'iso',
    roomId: 'living',
    rooms: null,
    theme: 'cream',
    outfits: { me: 'cream', partner: 'lavender' },
    lookParts: {
      me: { top: 'cream', bottom: 'beige', shoes: 'cream', held: 'book' },
      partner: { top: 'lavender', bottom: 'lavender', shoes: 'brown', held: 'cup' }
    },
    changeChance: 35,
    behaviorChances: { move: 30, recolor: 25, renovate: 15 },
    savedLooks: [null, null, null],
    focusLogs: [],
    daily: null,
    selected: null,
    category: 'all',
    // 小游戏化：心动值 / 抱抱 / 访客 / 成就 / 氛围 / 横屏铺满偏好
    affection: 12,
    hugs: 0,
    visits: 0,
    visitorOff: false,
    visitedRooms: ['living'],
    claimedAchievements: [],
    ambience: { time: 'auto', weather: 'clear' },
    immersivePref: 'auto'
  };

  // 四间屋子的默认布置（各自不同，不是同背景换家具）
  function defaultRooms() {
    return {
      living: { wallColor: 0, floorColor: 0, placed: clone(defaultState.placed) },
      bedroom: {
        wallColor: 1, floorColor: 2, placed: [
          { uid: 'bedroom-rug', id: 'rug', x: 520, y: 580, color: 1 },
          { uid: 'bedroom-bed', id: 'bed', x: 450, y: 490, color: 0 },
          { uid: 'bedroom-wardrobe', id: 'wardrobe', x: 735, y: 460, color: 1 },
          { uid: 'bedroom-lamp', id: 'mushroom', x: 680, y: 510, color: 1 },
          { uid: 'bedroom-flowers', id: 'flowers', x: 310, y: 520, color: 0 }
        ]
      },
      study: {
        wallColor: 2, floorColor: 0, placed: [
          { uid: 'study-rug', id: 'rug', x: 540, y: 590, color: 2 },
          { uid: 'study-bookcase', id: 'bookcase', x: 280, y: 470, color: 0 },
          { uid: 'study-desk', id: 'desk', x: 550, y: 515, color: 0 },
          { uid: 'study-chair', id: 'chair', x: 585, y: 610, color: 1 },
          { uid: 'study-plant', id: 'plant', x: 850, y: 500, color: 0 }
        ]
      },
      balcony: {
        wallColor: 3, floorColor: 2, placed: [
          { uid: 'balcony-rug', id: 'rug', x: 510, y: 585, color: 2 },
          { uid: 'balcony-chair', id: 'chair', x: 420, y: 520, color: 2 },
          { uid: 'balcony-table', id: 'table', x: 600, y: 575, color: 1 },
          { uid: 'balcony-plant', id: 'plant', x: 800, y: 490, color: 1 },
          { uid: 'balcony-flowers', id: 'flowers', x: 710, y: 535, color: 0 }
        ]
      }
    };
  }

  // ---- 存档合并（缺字段一律兜底，不清空已有布置） ----
  function sanitizePlaced(list) {
    const out = [];
    const seen = {};
    (Array.isArray(list) ? list : []).forEach((it) => {
      if (!it || typeof it !== 'object') return;
      const item = getItem(it.id);
      if (!item) return;
      let uid = it.uid ? String(it.uid) : '';
      if (!uid || seen[uid]) uid = it.id + '-' + Math.random().toString(36).slice(2, 8);
      seen[uid] = 1;
      out.push({
        uid: uid,
        id: it.id,
        x: tone(it.x, item.x || 510, 205, 895),
        y: tone(it.y, item.y || 500, 440, 640),
        color: tone(it.color, 0, 0, item.colors.length - 1),
        active: !!it.active
      });
    });
    return out;
  }
  function sanitizeParts(raw, base) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    Object.keys(base).forEach((k) => {
      const pool = wardrobePartCatalog[k] || [];
      const id = String(src[k] || '');
      out[k] = pool.some((p) => p.id === id) ? id : base[k];
    });
    return out;
  }
  function sanitizeLook(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!raw.parts || typeof raw.parts !== 'object') return null;
    return {
      name: String(raw.name || '自由搭配'),
      outfit: String(raw.outfit || 'custom'),
      parts: sanitizeParts(raw.parts, defaultState.lookParts.me)
    };
  }
  function mergeState(raw) {
    const base = clone(defaultState);
    base.rooms = null;
    if (!raw || typeof raw !== 'object') return base;
    const s = Object.assign({}, base, raw);
    s.coins = tone(raw.coins, base.coins, 0, 99999999);
    const rawOwned = raw.owned && typeof raw.owned === 'object' ? raw.owned : base.owned;
    const owned = {};
    Object.keys(CATALOG).forEach((id) => {
      const n = Number(rawOwned[id]);
      owned[id] = isFinite(n) && n > 0 ? Math.min(99, Math.round(n)) : 0;
    });
    s.owned = owned;
    s.placed = Array.isArray(raw.placed) ? sanitizePlaced(raw.placed) : clone(base.placed);
    // 摆着的家具一定算「已拥有」，避免旧档缺 owned 时商场把它们当成要重新购买
    s.placed.forEach((o) => { s.owned[o.id] = Math.max(1, s.owned[o.id] || 0); });
    s.wallColor = tone(raw.wallColor, base.wallColor, 0, colorLen('wall'));
    s.floorColor = tone(raw.floorColor, base.floorColor, 0, colorLen('wood'));
    s.view = raw.view === 'flat' ? 'flat' : 'iso';
    s.roomId = roomCatalog[raw.roomId] ? raw.roomId : 'living';
    s.rooms = raw.rooms && typeof raw.rooms === 'object' ? raw.rooms : null;
    s.theme = themeCatalog[raw.theme] ? raw.theme : 'cream';
    const outfits = raw.outfits && typeof raw.outfits === 'object' ? raw.outfits : {};
    s.outfits = {
      me: String(outfits.me || base.outfits.me),
      partner: String(outfits.partner || base.outfits.partner)
    };
    const looks = raw.lookParts && typeof raw.lookParts === 'object' ? raw.lookParts : {};
    s.lookParts = {
      me: sanitizeParts(looks.me, base.lookParts.me),
      partner: sanitizeParts(looks.partner, base.lookParts.partner)
    };
    s.changeChance = tone(raw.changeChance, base.changeChance, 0, 100);
    const bc = raw.behaviorChances && typeof raw.behaviorChances === 'object' ? raw.behaviorChances : {};
    s.behaviorChances = {
      move: tone(bc.move, base.behaviorChances.move, 0, 100),
      recolor: tone(bc.recolor, base.behaviorChances.recolor, 0, 100),
      renovate: tone(bc.renovate, base.behaviorChances.renovate, 0, 100)
    };
    s.savedLooks = Array.from({ length: 3 }, (_, i) => sanitizeLook(raw.savedLooks && raw.savedLooks[i]));
    s.focusLogs = (Array.isArray(raw.focusLogs) ? raw.focusLogs : [])
      .filter((l) => l && typeof l === 'object' && isFinite(Number(l.seconds)))
      .slice(0, 30)
      .map((l) => ({
        id: Number(l.id) || Date.now(),
        mode: l.mode === 'stopwatch' ? 'stopwatch' : 'countdown',
        seconds: Math.max(0, Math.round(Number(l.seconds) || 0)),
        reward: Math.max(0, Math.round(Number(l.reward) || 0)),
        task: String(l.task || ''),
        endedAt: String(l.endedAt || new Date().toISOString())
      }));
    s.daily = raw.daily && typeof raw.daily === 'object' ? raw.daily : null;
    s.category = categories.some((c) => c.id === raw.category) ? raw.category : 'all';
    s.affection = tone(raw.affection, base.affection, 0, 99);
    s.hugs = tone(raw.hugs, base.hugs, 0, 99999);
    s.visits = tone(raw.visits, base.visits, 0, 99999);
    s.visitorOff = !!raw.visitorOff;
    const visited = (Array.isArray(raw.visitedRooms) ? raw.visitedRooms : []).filter((id) => roomCatalog[id]);
    s.visitedRooms = Array.from(new Set(['living', s.roomId].concat(visited)));
    s.claimedAchievements = (Array.isArray(raw.claimedAchievements) ? raw.claimedAchievements : [])
      .filter((id) => typeof id === 'string')
      .slice(0, 60);
    const amb = raw.ambience && typeof raw.ambience === 'object' ? raw.ambience : {};
    s.ambience = {
      time: ['auto', 'dawn', 'day', 'dusk', 'night'].indexOf(amb.time) >= 0 ? amb.time : 'auto',
      weather: ['clear', 'rain', 'snow', 'petals'].indexOf(amb.weather) >= 0 ? amb.weather : 'clear'
    };
    s.immersivePref = ['auto', 'on', 'off'].indexOf(raw.immersivePref) >= 0 ? raw.immersivePref : 'auto';
    s.selected = null;
    delete s.avatars;
    return s;
  }
  function colorLen(id) { const it = getItem(id); return it ? it.colors.length - 1 : 3; }

  function loadState() {
    let raw = null;
    try {
      const v = rawGet(KEY);
      if (typeof v === 'string' && v) raw = JSON.parse(v);
      else if (v && typeof v === 'object') raw = v;
    } catch (e) { raw = null; }
    const s = mergeState(raw);
    const rawRooms = s.rooms;
    s.rooms = sanitizeRooms(rawRooms);
    // 老档/残档只有顶层布置、没有 rooms（或当前房间缺 placed）时，
    // 用顶层 place/wallColor/floorColor 补齐当前房间，绝不把用户已有摆放冲成默认。
    const cur = rawRooms && typeof rawRooms === 'object' ? rawRooms[s.roomId] : null;
    if (!cur || !Array.isArray(cur.placed)) {
      s.rooms[s.roomId] = {
        wallColor: s.wallColor,
        floorColor: s.floorColor,
        placed: clone(s.placed)
      };
    }
    return s;
  }
  function sanitizeRooms(raw) {
    const base = defaultRooms();
    const src = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    Object.keys(base).forEach((id) => {
      const cur = src[id] && typeof src[id] === 'object' ? src[id] : null;
      if (!cur) { out[id] = clone(base[id]); return; }
      out[id] = {
        wallColor: tone(cur.wallColor, base[id].wallColor, 0, colorLen('wall')),
        floorColor: tone(cur.floorColor, base[id].floorColor, 0, colorLen('wood')),
        placed: Array.isArray(cur.placed) ? sanitizePlaced(cur.placed) : clone(base[id].placed)
      };
    });
    return out;
  }

  let state = loadState();
  let saveTimer = null;
  function syncCurrentRoom() {
    if (!state.rooms) state.rooms = defaultRooms();
    state.rooms[state.roomId] = {
      wallColor: state.wallColor,
      floorColor: state.floorColor,
      placed: clone(state.placed)
    };
  }
  function saveNow() {
    syncCurrentRoom();
    const data = Object.assign({}, state, { selected: null });
    rawSet(KEY, JSON.stringify(data));
  }
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 120);
  }

  // ---- 撤销（栈上限 30；撤销购买自动退款） ----
  const undoStack = [];
  function snapshot() {
    return clone({
      coins: state.coins,
      owned: state.owned,
      placed: state.placed,
      wallColor: state.wallColor,
      floorColor: state.floorColor,
      roomId: state.roomId,
      rooms: state.rooms,
      theme: state.theme
    });
  }
  function pushHistory(before) {
    undoStack.push({ before: before, coinDelta: state.coins - before.coins });
    if (undoStack.length > 30) undoStack.shift();
    renderUndo();
  }
  function renderUndo() {
    const btn = $('rm-undo-btn');
    if (!btn) return;
    btn.disabled = undoStack.length === 0;
    btn.title = undoStack.length ? '撤销上一步布置（可撤销 ' + undoStack.length + ' 步）' : '暂无可撤销的布置';
  }
  function undoChange() {
    const entry = undoStack.pop();
    if (!entry) { toast('还没有可以撤销的布置'); return; }
    const before = entry.before;
    state.coins = Math.max(0, state.coins - entry.coinDelta);
    state.owned = clone(before.owned);
    state.placed = clone(before.placed);
    state.wallColor = before.wallColor;
    state.floorColor = before.floorColor;
    state.roomId = before.roomId;
    state.rooms = sanitizeRooms(before.rooms);
    state.theme = before.theme;
    state.selected = null;
    renderRoom();
    renderShop();
    renderPlan();
    saveNow();
    toast('已撤销上一步布置，房间恢复到之前的样子');
  }

  // ---- 每日小心愿 ----
  function createDaily() {
    return {
      date: todayKey(),
      progress: { interact: 0, decorate: 0, focusSeconds: 0 },
      claimed: { interact: false, decorate: false, focus: false }
    };
  }
  function ensureDaily() {
    const fresh = createDaily();
    if (!state.daily || typeof state.daily !== 'object' || state.daily.date !== fresh.date) {
      state.daily = fresh;
      return;
    }
    state.daily.progress = Object.assign({}, fresh.progress, state.daily.progress || {});
    state.daily.claimed = Object.assign({}, fresh.claimed, state.daily.claimed || {});
  }
  function recordGoal(type, amount) {
    ensureDaily();
    const key = type === 'focus' ? 'focusSeconds' : type;
    state.daily.progress[key] = Number(state.daily.progress[key] || 0) + (amount || 1);
    renderHomeProgress();
  }
  function comfortOf() {
    const kinds = {};
    let n = state.placed.length;
    state.placed.forEach((o) => { const it = getItem(o.id); if (it) kinds[it.category] = 1; });
    const hasPlant = state.placed.some((o) => o.id === 'plant' || o.id === 'flowers');
    const hasLight = state.placed.some((o) => o.id === 'lamp' || o.id === 'mushroom');
    return Math.min(100, 35 + Math.min(30, n * 4) + Object.keys(kinds).length * 5 + (hasPlant ? 3 : 0) + (hasLight ? 3 : 0));
  }
  function renderHomeProgress() {
    ensureDaily();
    const comfort = comfortOf();
    const score = $('rm-comfort-score');
    const fill = $('rm-comfort-fill');
    const note = $('rm-comfort-note');
    const coins = $('rm-coins');
    if (score) score.textContent = comfort;
    if (fill) fill.style.width = comfort + '%';
    if (note) note.textContent = comfort < 55
      ? '留一点空白也很好，慢慢添置喜欢的角落'
      : comfort < 80 ? '这个小家越来越有你们自己的样子了' : '灯光、绿植和喜欢的家具，都把思念接住了';
    if (coins) coins.textContent = '🪙 ' + formatCoins(state.coins);
    const box = $('rm-goals');
    if (!box) return;
    box.innerHTML = Object.keys(goalCatalog).map((id) => {
      const goal = goalCatalog[id];
      const value = id === 'focus' ? state.daily.progress.focusSeconds : state.daily.progress[id];
      const done = value >= goal.target;
      const claimed = !!state.daily.claimed[id];
      const txt = id === 'focus'
        ? Math.min(10, Math.floor(value / 60)) + ' / 10 分钟'
        : Math.min(value, goal.target) + ' / ' + goal.target + ' ' + goal.unit;
      const pct = Math.min(100, value / goal.target * 100);
      return '<article class="rm-goal' + (done ? ' done' : '') + '">'
        + '<div class="rm-goal-name">' + escapeHtml(goal.name) + '</div>'
        + '<div class="rm-goal-track"><i style="width:' + pct + '%"></i></div>'
        + '<div class="rm-goal-num">' + txt + ' · ' + goal.reward + ' 币</div>'
        + '<button class="rm-claim' + (done && !claimed ? ' ready' : '') + '" type="button" data-claim="' + id + '"'
        + (done && !claimed ? '' : ' disabled') + '>' + (claimed ? '已领取' : done ? '领取' : '进行中') + '</button>'
        + '</article>';
    }).join('');
  }
  // ---- 颜色工具 ----
  function shade(hex, amount) {
    const v = String(hex || '#dddddd').replace('#', '');
    const num = parseInt(v.length === 3 ? v.replace(/(.)/g, '$1$1') : v, 16);
    if (!isFinite(num)) return hex;
    const r = Math.max(0, Math.min(255, (num >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
    const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
    return '#' + ((b | (g << 8) | (r << 16)).toString(16).padStart(6, '0'));
  }

  // ---- 家具 / 装修插画（SVG 字符串，与原型一致） ----
  function artSvg(type, color) {
    const c = color || '#ddd';
    const dark = shade(c, -18);
    const light = shade(c, 18);
    const round = 'stroke-linecap="round" stroke-linejoin="round"';
    const arts = {
      sofa: `<ellipse cx="0" cy="2" rx="102" ry="20" fill="#68525d" opacity=".14"/><path d="M-84-33V-88Q-84-113-59-113H59Q84-113 84-88V-33" fill="${dark}"/><rect x="-91" y="-67" width="182" height="65" rx="23" fill="${c}"/><rect x="-72" y="-93" width="68" height="55" rx="17" fill="${light}"/><rect x="4" y="-93" width="68" height="55" rx="17" fill="${light}"/><path d="M0-90V-43" stroke="${dark}" stroke-width="2" opacity=".45"/><rect x="-99" y="-67" width="27" height="61" rx="13" fill="${c}"/><rect x="72" y="-67" width="27" height="61" rx="13" fill="${c}"/><path d="M-74-5V7M74-5V7" stroke="#806856" stroke-width="8" ${round}/><path d="M-61-45Q0-31 61-45" fill="none" stroke="${light}" stroke-width="3" opacity=".65"/>`,
      table: `<ellipse cx="0" cy="6" rx="78" ry="18" fill="#68525d" opacity=".13"/><path d="M-47-33L-39 4M47-33L39 4M0-25V9" stroke="${dark}" stroke-width="10" ${round}/><ellipse cy="-43" rx="82" ry="31" fill="${dark}"/><ellipse cy="-50" rx="82" ry="31" fill="${c}"/><ellipse cy="-55" rx="67" ry="21" fill="${light}" opacity=".3"/><path d="M-58-56Q-14-75 36-60" stroke="${light}" stroke-width="2" fill="none" opacity=".5"/><g transform="translate(12 -71)"><ellipse cy="9" rx="15" ry="6" fill="#9b7e75" opacity=".2"/><path d="M-11-4V8Q0 18 11 8V-4Z" fill="#fff5e8"/><ellipse cy="-4" rx="11" ry="5" fill="#e5d5c6"/><path d="M11-1Q24-2 18 9Q14 12 10 8" fill="none" stroke="#fff5e8" stroke-width="4"/></g>`,
      chair: `<ellipse cx="0" cy="5" rx="61" ry="16" fill="#68525d" opacity=".14"/><path d="M-40-13L-44 8M40-13L44 8" stroke="#806856" stroke-width="8" ${round}/><path d="M-49-43V-92Q-49-114-25-114H25Q49-114 49-92V-43" fill="${dark}"/><rect x="-51" y="-66" width="102" height="57" rx="24" fill="${c}"/><rect x="-38" y="-96" width="76" height="61" rx="24" fill="${light}"/><rect x="-60" y="-61" width="23" height="49" rx="11" fill="${c}"/><rect x="37" y="-61" width="23" height="49" rx="11" fill="${c}"/>`,
      bookcase: `<ellipse cx="0" cy="7" rx="69" ry="14" fill="#68525d" opacity=".13"/><path d="M-62 0V-140H62V0" fill="${dark}"/><path d="M-52-9V-130H52V-9Z" fill="#ead9c7"/><path d="M-57-45H57M-57-88H57" stroke="${c}" stroke-width="9"/><g><path d="M-43-50V-79H-31V-50M-28-50V-75H-15V-50M-11-50V-82H1V-50" stroke="#b5a0bd" stroke-width="9"/><path d="M12-50V-77H24V-50M29-50V-72H41V-50" stroke="#d49eaa" stroke-width="9"/><path d="M-42-94V-121H-28V-94M-23-94V-116H-11V-94" stroke="#9db6a4" stroke-width="10"/><path d="M2-94V-122H14V-94M20-94V-114H34V-94" stroke="#d5b583" stroke-width="10"/></g><path d="M-68-142H68" stroke="${light}" stroke-width="9" ${round}/><path d="M-48 0V9M48 0V9" stroke="${dark}" stroke-width="8"/>`,
      bed: `<ellipse cx="0" cy="9" rx="115" ry="20" fill="#68525d" opacity=".14"/><path d="M-105-30V-109Q-105-130-84-130H84Q105-130 105-109V-30" fill="${dark}"/><rect x="-110" y="-73" width="220" height="70" rx="18" fill="${c}"/><path d="M-99-62H99V-18H-99Z" fill="${light}"/><rect x="-90" y="-111" width="79" height="47" rx="16" fill="#fff5ee"/><rect x="11" y="-111" width="79" height="47" rx="16" fill="#fff5ee"/><path d="M-92-39Q0-20 92-39" stroke="${c}" stroke-width="4" fill="none"/><path d="M-87-4V7M87-4V7" stroke="#806856" stroke-width="9" ${round}/>`,
      desk: `<ellipse cx="0" cy="8" rx="105" ry="16" fill="#68525d" opacity=".13"/><path d="M-82-47L-76 5M82-47L76 5" stroke="${dark}" stroke-width="11" ${round}/><rect x="-108" y="-67" width="216" height="27" rx="9" fill="${c}"/><path d="M-96-65H96" stroke="${light}" stroke-width="5"/><g transform="translate(28 -75)"><path d="M-27 0L-21-42H25L30 0Z" fill="#e4dce9" stroke="#a796b3" stroke-width="3"/><path d="M-31 2H34" stroke="#927e9c" stroke-width="6" ${round}/></g><path d="M-77-78V-101H-45V-78" fill="#f6eadb"/><path d="M-72-95H-51M-72-87H-56" stroke="#c3a7a3" stroke-width="3"/>`,
      wardrobe: `<ellipse cx="0" cy="8" rx="72" ry="16" fill="#68525d" opacity=".14"/><rect x="-65" y="-157" width="130" height="157" rx="9" fill="${dark}"/><rect x="-56" y="-148" width="53" height="137" rx="5" fill="${c}"/><rect x="3" y="-148" width="53" height="137" rx="5" fill="${c}"/><path d="M-48-136H-11M11-136H48" stroke="${light}" stroke-width="4" opacity=".6"/><path d="M-10-83V-58M10-83V-58" stroke="#8e735f" stroke-width="4" ${round}/><path d="M-72-158H72" stroke="${light}" stroke-width="8" ${round}/><path d="M-50 0V8M50 0V8" stroke="${dark}" stroke-width="8"/><path d="M-45-144V-18M45-144V-18" stroke="${light}" stroke-width="2" opacity=".45"/>`,
      lamp: `<ellipse cx="0" cy="7" rx="42" ry="13" fill="#68525d" opacity=".14"/><ellipse cy="-1" rx="35" ry="11" fill="${dark}"/><path d="M0-5V-142" stroke="#8e7869" stroke-width="7"/><circle cy="-116" r="62" fill="#f5cf92" opacity=".13"/><path d="M-48-110L-29-167H29L48-110Z" fill="${c}"/><ellipse cy="-110" rx="48" ry="13" fill="${dark}"/><ellipse cy="-111" rx="39" ry="9" fill="#ffe8b6"/><path d="M-28-165Q0-174 28-165" stroke="${light}" stroke-width="4" fill="none"/>`,
      mushroom: `<ellipse cx="0" cy="6" rx="42" ry="12" fill="#68525d" opacity=".13"/><path d="M-10-44Q-13-14-22 0Q0 13 22 0Q13-14 10-44Z" fill="#f6e7d2"/><circle cy="-49" r="52" fill="#f5cf92" opacity=".13"/><path d="M-47-44Q-44-99 0-99Q44-99 47-44Q0-20-47-44Z" fill="${c}"/><ellipse cy="-44" rx="47" ry="14" fill="${dark}"/><ellipse cy="-47" rx="38" ry="9" fill="#ffebbc"/><g fill="${light}" opacity=".65"><circle cx="-20" cy="-68" r="6"/><circle cx="13" cy="-83" r="8"/><circle cx="25" cy="-59" r="5"/></g>`,
      plant: `<ellipse cx="0" cy="8" rx="47" ry="13" fill="#68525d" opacity=".14"/><path d="M-31-48L-23 4Q0 18 23 4L31-48Z" fill="#d9b6a2"/><ellipse cy="-48" rx="31" ry="10" fill="#b68f7c"/><path d="M0-46V-133M0-84L-30-113M0-106L29-139M-3-66L34-91" stroke="#668571" stroke-width="5" ${round}/><g fill="${c}"><path d="M-2-115Q-49-115-43-158Q-4-166 4-132Z"/><path d="M2-126Q12-172 48-162Q58-125 20-115Z"/><path d="M-10-88Q-55-79-63-118Q-32-140-4-106Z"/><path d="M7-82Q27-122 58-103Q56-67 18-64Z"/><path d="M-4-64Q-39-54-46-88Q-19-107 2-79Z"/></g><g stroke="#c4d3bd" stroke-width="2" fill="none" opacity=".65"><path d="M-37-150L-2-123M42-154L12-126M-55-113L-11-94M50-99L15-78"/></g>`,
      flowers: `<ellipse cx="0" cy="5" rx="33" ry="10" fill="#68525d" opacity=".12"/><path d="M-22-43L-16 0Q0 11 16 0L22-43Z" fill="${c}"/><ellipse cy="-43" rx="22" ry="7" fill="${dark}"/><path d="M0-43L-19-98M0-43L19-109M0-43L3-124" stroke="#78947d" stroke-width="3"/><g fill="#fff1d6"><circle cx="-20" cy="-100" r="12"/><circle cx="21" cy="-111" r="12"/><circle cx="3" cy="-127" r="13"/></g><g fill="#dcae74"><circle cx="-20" cy="-100" r="4"/><circle cx="21" cy="-111" r="4"/><circle cx="3" cy="-127" r="4"/></g>`,
      rug: `<ellipse cx="0" cy="0" rx="139" ry="48" fill="#68525d" opacity=".10"/><ellipse cy="-5" rx="139" ry="48" fill="${dark}"/><ellipse cy="-9" rx="132" ry="44" fill="${c}"/><ellipse cy="-9" rx="108" ry="34" fill="none" stroke="${light}" stroke-width="3" stroke-dasharray="4 5" opacity=".8"/><path d="M-119-25L-129-32M-128-10L-141-12M119 12L132 15M109 26L119 34" stroke="${c}" stroke-width="5" ${round}/>`,
      cushion: `<ellipse cx="0" cy="5" rx="43" ry="12" fill="#68525d" opacity=".12"/><path d="M0-102L20-63L63-58L31-27L40 1L0-16L-40 1L-31-27L-63-58L-20-63Z" fill="${c}" stroke="${dark}" stroke-width="3" ${round}/><path d="M0-86L15-56L46-52" fill="none" stroke="${light}" stroke-width="4" opacity=".65" ${round}/><circle cx="-12" cy="-43" r="2.5" fill="${dark}"/><circle cx="12" cy="-43" r="2.5" fill="${dark}"/><path d="M-5-34Q0-29 5-34" fill="none" stroke="${dark}" stroke-width="2" ${round}/>`,
      wall: `<rect x="-62" y="-91" width="124" height="91" rx="13" fill="${c}"/><path d="M-62-12L62-47V0H-62Z" fill="${dark}" opacity=".28"/><path d="M-32-92L-7-127" stroke="#a68c80" stroke-width="13" ${round}/><rect x="-44" y="-101" width="36" height="19" rx="5" fill="#f3e4d4" transform="rotate(-53 -26 -91)"/><path d="M29-24V-4" stroke="${light}" stroke-width="5" ${round}/>`,
      wood: `<path d="M-75-46L6-89L78-48L-4 1Z" fill="${c}"/><path d="M-75-46V-34L-4 12V1M-4 1L78-48V-36L-4 12" fill="${dark}"/><path d="M-43-63L34-16M-10-84L70-39M-41-29L40-72M-6-12L75-54" stroke="${dark}" stroke-width="2" opacity=".35"/><path d="M-52-46Q-23-61-2-49" stroke="${light}" stroke-width="2" fill="none" opacity=".5"/>`
    };
    return arts[type] || '';
  }

  // ---- 视图坐标换算（3D 立体 ↔ 横屏平面，家具与角色共用同一套映射） ----
  function viewPosition(obj, view) {
    if (view === 'iso') return { x: obj.x, y: obj.y };
    return { x: 130 + (obj.x - 205) / 690 * 840, y: 515 + (obj.y - 440) / 200 * 65 };
  }
  function isoPosition(x, y, view) {
    if (view === 'iso') return { x: x, y: y };
    return { x: 205 + (x - 130) / 840 * 690, y: 440 + (y - 515) / 65 * 200 };
  }

  // ---- 家具渲染 ----
  function renderFurniture(layerId, view) {
    const layer = $(layerId);
    if (!layer) return;
    layer.innerHTML = '';
    const sorted = state.placed.slice().sort((a, b) => {
      if (a.id === 'rug') return -1;
      if (b.id === 'rug') return 1;
      return a.y - b.y;
    });
    sorted.forEach((obj) => {
      const item = getItem(obj.id);
      if (!item) return;
      const pos = viewPosition(obj, view);
      const g = document.createElementNS(svgNS, 'g');
      g.setAttribute('transform', 'translate(' + pos.x + ' ' + pos.y + ')' + (view === 'flat' ? ' scale(.9)' : ''));
      g.setAttribute('data-instance', obj.uid);
      g.setAttribute('filter', view === 'flat' ? 'url(#rmFlatItemShadow)' : 'url(#rmItemShadow)');
      g.style.cursor = 'grab';
      g.innerHTML = artSvg(obj.id, colorOf(obj.id, obj.color));
      if ((obj.id === 'lamp' || obj.id === 'mushroom') && obj.active) {
        const halo = document.createElementNS(svgNS, 'ellipse');
        halo.setAttribute('cx', '0');
        halo.setAttribute('cy', '-80');
        halo.setAttribute('rx', obj.id === 'lamp' ? '92' : '75');
        halo.setAttribute('ry', '92');
        halo.setAttribute('fill', '#ffe3a5');
        halo.setAttribute('opacity', '.24');
        halo.setAttribute('pointer-events', 'none');
        g.insertBefore(halo, g.firstChild);
      }
      if (state.selected === obj.uid) {
        const outline = document.createElementNS(svgNS, 'ellipse');
        outline.setAttribute('cx', '0');
        outline.setAttribute('cy', obj.id === 'rug' ? '-7' : '-45');
        outline.setAttribute('rx', obj.id === 'sofa' ? '112' : obj.id === 'rug' ? '148' : '76');
        outline.setAttribute('ry', obj.id === 'rug' ? '58' : obj.id === 'sofa' ? '83' : '72');
        outline.setAttribute('fill', 'none');
        outline.setAttribute('stroke', '#a58ab8');
        outline.setAttribute('stroke-width', '3');
        outline.setAttribute('stroke-dasharray', '7 6');
        g.appendChild(outline);
      }
      layer.appendChild(g);
    });
  }

  // ---- 房间布景（四间屋子各自的场景，不同背景而非只换家具） ----
  function isoRoomBase(wall, floor) {
    return `<polygon points="120,160 550,62 550,385 120,535" fill="${wall}"/><polygon points="550,62 980,170 980,540 550,385" fill="${shade(wall, 8)}"/>
      <path d="M120 160L550 62L980 170" fill="none" stroke="#fff9f5" stroke-width="11" stroke-linejoin="round" opacity=".85"/>
      <path d="M120 519L550 372L980 524" fill="none" stroke="#d2bfc0" stroke-width="13" opacity=".65"/><path d="M120 514L550 368L980 520" fill="none" stroke="#fff8f1" stroke-width="8"/>
      <polygon points="120,535 550,385 980,540 550,716" fill="${floor}"/><g clip-path="url(#rmFloorClip)" stroke="#8f6e58" stroke-opacity=".16" stroke-width="2"><path d="M38 560L585 361M125 603L672 404M212 646L759 447M299 689L846 490M386 732L933 533"/><path d="M225 449L742 697M330 411L847 659M435 374L952 622M540 337L1057 585"/></g>
      <polygon points="120,535 550,385 980,540 550,716" fill="url(#rmFloorShine)"/><path d="M120 535L550 716L980 540" fill="none" stroke="#b39281" stroke-width="7" opacity=".35"/>`;
  }
  function flatRoomBase(wall, floor) {
    return `<rect x="65" y="50" width="970" height="490" rx="24" fill="${shade(wall, 5)}"/><path d="M82 466H1018M82 477H1018" stroke="#fff9f4" stroke-width="8" opacity=".8"/><rect x="65" y="488" width="970" height="120" fill="${floor}"/><path d="M65 488H1035M65 530H1035M65 572H1035M200 488L160 608M420 488L400 608M650 488L660 608M870 488L910 608" stroke="#8f6e58" stroke-opacity=".14" stroke-width="2"/>`;
  }
  function isoRoomScene(roomId, wall, floor) {
    if (roomId === 'bedroom') return `${isoRoomBase(wall, floor)}
      <defs><clipPath id="rmBedClip"><path d="M225 347V249Q225 177 300 160Q375 165 375 231V307Z"/></clipPath></defs>
      <path d="M215 353V247Q215 165 300 149Q387 155 387 229V314Z" fill="#fff8ef"/>
      <g clip-path="url(#rmBedClip)"><rect x="215" y="145" width="180" height="215" fill="#b9bed8"/><circle cx="322" cy="204" r="28" fill="#fff0bd"/><g fill="#fff7dc"><circle cx="255" cy="212" r="3"/><circle cx="348" cy="259" r="3"/><circle cx="278" cy="274" r="2"/></g><path d="M210 331Q270 285 320 330Q355 301 399 334V370H210Z" fill="#8f9ca9"/></g>
      <path d="M300 158V330" stroke="#fff8ef" stroke-width="8"/><path d="M215 353V247Q215 165 300 149Q387 155 387 229V314" fill="none" stroke="#d7becb" stroke-width="5"/>
      <path d="M584 108Q760 135 936 219" fill="none" stroke="#8c7686" stroke-width="3"/><g fill="#ffe4a8"><circle cx="630" cy="128" r="7"/><circle cx="710" cy="153" r="7"/><circle cx="792" cy="181" r="7"/><circle cx="876" cy="211" r="7"/></g>
      <path d="M750 257a39 39 0 1 0 30 63a34 34 0 1 1-30-63" fill="#f4dda6"/><g fill="#f7e9c4"><path d="M680 208l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z"/><path d="M858 288l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z"/></g>`;
    if (roomId === 'study') return `${isoRoomBase(wall, floor)}
      <g filter="url(#rmSoftShadow)"><polygon points="176,222 397,173 397,374 176,445" fill="#a88972"/><path d="M188 243L385 199M188 312L385 259M188 382L385 321" stroke="#eadbca" stroke-width="10"/><g stroke-width="12"><path d="M208 235v47M230 229v47M256 223v47" stroke="#b6a2c1"/><path d="M290 215v47M315 210v47" stroke="#d2a1ad"/><path d="M212 305v47M238 299v47M270 291v47" stroke="#91aa98"/><path d="M310 280v47M340 273v47" stroke="#d7ba87"/></g></g>
      <defs><clipPath id="rmStudyClip"><polygon points="620,157 918,229 918,349 620,281"/></clipPath></defs><polygon points="610,148 928,225 928,358 610,285" fill="#fffaf3"/><g clip-path="url(#rmStudyClip)"><rect x="610" y="145" width="320" height="220" fill="#c7dce5"/><path d="M600 305Q690 240 760 310Q830 260 940 330V370H600Z" fill="#91aca0"/><g fill="#fff" opacity=".6"><ellipse cx="750" cy="209" rx="45" ry="13"/><ellipse cx="800" cy="242" rx="35" ry="11"/></g></g><path d="M765 183V319M617 219L922 294" stroke="#fffaf3" stroke-width="8"/>
      <path d="M550 65V173" stroke="#796772" stroke-width="4"/><path d="M500 195L522 157H578L600 195Z" fill="#d8b993"/><ellipse cx="550" cy="196" rx="50" ry="12" fill="#f5ddb0"/>`;
    if (roomId === 'balcony') return `<rect x="55" y="35" width="990" height="640" rx="38" fill="#cbdfe8"/><circle cx="854" cy="136" r="52" fill="#ffe4aa"/><g fill="#fff" opacity=".65"><ellipse cx="690" cy="140" rx="72" ry="20"/><ellipse cx="740" cy="123" rx="45" ry="26"/><ellipse cx="920" cy="238" rx="65" ry="18"/></g><path d="M55 390Q235 235 390 385Q560 240 735 390Q875 295 1045 390V540H55Z" fill="#a3b9ad"/><path d="M55 432Q240 330 410 432Q650 330 1045 446V555H55Z" fill="#7e9d91" opacity=".8"/>
      <polygon points="120,185 500,100 500,404 120,535" fill="${wall}"/><polygon points="177,210 445,148 445,400 177,490" fill="#eff3ed"/><polygon points="191,220 431,165 431,389 191,469" fill="#a9c8d3"/><path d="M311 192V431M188 343L434 282" stroke="#fff9f2" stroke-width="9"/><path d="M174 491L450 400" stroke="#b49483" stroke-width="9"/>
      <polygon points="120,535 550,385 980,540 550,716" fill="${floor}"/><g clip-path="url(#rmFloorClip)" stroke="#fff" stroke-opacity=".4" stroke-width="4"><path d="M75 550L590 365M150 605L690 410M250 665L790 465M380 720L900 525"/><path d="M190 450L750 705M320 408L880 655M450 366L1010 605"/></g>
      <g fill="none" stroke="#f6f1e8" stroke-width="8"><path d="M550 383V505M980 405V540M550 505L980 665M550 383L980 405"/><path d="M640 405V534M730 427V563M820 449V592M910 471V621" stroke-width="5"/></g><path d="M510 91Q750 91 978 186" fill="none" stroke="#746873" stroke-width="3"/><g fill="#ffe4a8"><circle cx="574" cy="98" r="8"/><circle cx="666" cy="110" r="8"/><circle cx="758" cy="132" r="8"/><circle cx="850" cy="158" r="8"/><circle cx="940" cy="185" r="8"/></g>`;
    return `${isoRoomBase(wall, floor)}<g filter="url(#rmSoftShadow)"><polygon points="692,161 907,219 907,407 692,337" fill="#fffaf4"/><g clip-path="url(#rmWindowClip)"><rect x="690" y="160" width="220" height="240" fill="url(#rmWindowSky)"/><circle cx="839" cy="240" r="34" fill="#ffe8b0" opacity=".85"/><g fill="#fff" opacity=".65"><ellipse cx="747" cy="226" rx="41" ry="13"/><ellipse cx="773" cy="218" rx="28" ry="18"/></g><path d="M680 352Q736 278 794 350Q848 294 922 365V410H680Z" fill="#a5b9b1"/></g><path d="M799 196V367M699 250L901 312" stroke="#fffaf4" stroke-width="9"/><path d="M678 158Q645 245 677 353L714 340Q690 250 720 170Z" fill="#dfb4bd"/><path d="M914 216Q944 305 914 416L879 402Q902 311 875 205Z" fill="#dfb4bd"/></g><g filter="url(#rmSoftShadow)"><polygon points="242,230 375,199 375,323 242,361" fill="#f9f1e7"/><polygon points="253,239 364,213 364,314 253,346" fill="#cab7d1"/><path d="M273 312Q290 251 310 294Q328 243 348 301" fill="none" stroke="#f6e8dc" stroke-width="8" stroke-linecap="round"/><circle cx="286" cy="258" r="10" fill="#f2d6b0"/></g>`;
  }
  function flatRoomScene(roomId, wall, floor) {
    if (roomId === 'bedroom') return `${flatRoomBase(wall, floor)}<defs><clipPath id="rmFlatBedClip"><path d="M165 365V218Q165 112 285 112Q405 112 405 218V365Z"/></clipPath></defs><path d="M150 375V215Q150 95 285 95Q420 95 420 215V375Z" fill="#fff8ef"/><g clip-path="url(#rmFlatBedClip)"><rect x="155" y="100" width="260" height="275" fill="#b9bed8"/><circle cx="320" cy="174" r="37" fill="#fff0bd"/><g fill="#fff7dc"><circle cx="220" cy="174" r="4"/><circle cx="352" cy="255" r="4"/><circle cx="245" cy="285" r="3"/></g><path d="M145 345Q230 265 305 345Q355 295 425 352V390H145Z" fill="#8f9ca9"/></g><path d="M285 103V369" stroke="#fff8ef" stroke-width="10"/><path d="M150 375V215Q150 95 285 95Q420 95 420 215V375" fill="none" stroke="#d7becb" stroke-width="6"/><path d="M555 83Q770 83 948 169" fill="none" stroke="#8c7686" stroke-width="3"/><g fill="#ffe4a8"><circle cx="610" cy="90" r="8"/><circle cx="700" cy="105" r="8"/><circle cx="790" cy="128" r="8"/><circle cx="880" cy="155" r="8"/></g><path d="M800 222a46 46 0 1 0 36 75a40 40 0 1 1-36-75" fill="#f4dda6"/>`;
    if (roomId === 'study') return `${flatRoomBase(wall, floor)}<g><rect x="120" y="115" width="330" height="330" rx="5" fill="#a88972"/><path d="M140 215H430M140 320H430" stroke="#eadbca" stroke-width="12"/><g stroke-width="17"><path d="M160 145v60M190 145v60M225 145v60" stroke="#b6a2c1"/><path d="M280 145v60M315 145v60" stroke="#d2a1ad"/><path d="M160 250v60M200 250v60M245 250v60" stroke="#91aa98"/><path d="M300 250v60M340 250v60" stroke="#d7ba87"/><path d="M170 350v70M215 350v70M265 350v70M330 350v70" stroke="#b4a2b9"/></g></g><rect x="650" y="125" width="315" height="210" rx="5" fill="#fffaf3"/><rect x="665" y="140" width="285" height="180" fill="#c7dce5"/><path d="M665 295Q745 225 815 295Q880 245 950 302V320H665Z" fill="#91aca0"/><path d="M807 137V324M661 231H954" stroke="#fffaf3" stroke-width="9"/><path d="M550 50V133" stroke="#796772" stroke-width="4"/><path d="M502 158L522 120H578L598 158Z" fill="#d8b993"/><ellipse cx="550" cy="159" rx="48" ry="12" fill="#f5ddb0"/>`;
    if (roomId === 'balcony') return `<rect x="35" y="30" width="1030" height="590" rx="30" fill="#cbdfe8"/><circle cx="855" cy="126" r="52" fill="#ffe4aa"/><g fill="#fff" opacity=".65"><ellipse cx="670" cy="133" rx="72" ry="20"/><ellipse cx="720" cy="116" rx="45" ry="26"/></g><path d="M35 375Q220 235 390 375Q575 245 750 382Q900 285 1065 390V500H35Z" fill="#a3b9ad"/><path d="M35 425Q260 330 430 430Q650 330 1065 435V520H35Z" fill="#7e9d91" opacity=".8"/><rect x="85" y="105" width="300" height="380" fill="${wall}"/><rect x="125" y="140" width="220" height="310" fill="#a9c8d3" stroke="#fff9f2" stroke-width="13"/><path d="M235 140V450M125 295H345" stroke="#fff9f2" stroke-width="10"/><rect x="35" y="488" width="1030" height="120" fill="${floor}"/><path d="M35 530H1065M35 572H1065M170 488L140 608M380 488L370 608M600 488L610 608M820 488L850 608" stroke="white" stroke-opacity=".4" stroke-width="4"/><g fill="none" stroke="#f8f3eb"><path d="M410 385V520M1015 385V520M410 385H1015M410 520H1015" stroke-width="10"/><path d="M510 385V520M610 385V520M710 385V520M810 385V520M910 385V520" stroke-width="6"/></g><path d="M400 83Q700 60 995 145" fill="none" stroke="#746873" stroke-width="3"/><g fill="#ffe4a8"><circle cx="480" cy="78" r="9"/><circle cx="590" cy="78" r="9"/><circle cx="700" cy="87" r="9"/><circle cx="810" cy="105" r="9"/><circle cx="920" cy="132" r="9"/></g>`;
    return `${flatRoomBase(wall, floor)}<rect x="721" y="115" width="234" height="244" rx="7" fill="#fffaf4"/><g clip-path="url(#rmFlatWindowClip)"><rect x="734" y="128" width="208" height="218" fill="url(#rmFlatWindowSky)"/><circle cx="879" cy="183" r="31" fill="#ffe8b0"/><path d="M720 324Q776 254 829 324Q885 270 960 337V366H720Z" fill="#a5b9b1"/></g><path d="M838 125V350M730 238H946" stroke="#fffaf4" stroke-width="8"/><path d="M708 108Q676 228 710 374L749 355Q722 235 754 116Z" fill="#dfb4bd"/><path d="M968 108Q1000 228 966 374L927 355Q954 235 922 116Z" fill="#dfb4bd"/><rect x="195" y="132" width="148" height="174" rx="5" fill="#fff7ee"/><rect x="207" y="144" width="124" height="150" fill="#cab7d1"/><path d="M224 267Q245 191 267 246Q288 181 315 253" fill="none" stroke="#f6e8dc" stroke-width="9" stroke-linecap="round"/><circle cx="242" cy="181" r="13" fill="#f2d6b0"/>`;
  }
  function renderScene() {
    const wall = colorOf('wall', state.wallColor);
    const floor = colorOf('wood', state.floorColor);
    const iso = $('rmIsoScene');
    const flat = $('rmFlatScene');
    if (iso) iso.innerHTML = isoRoomScene(state.roomId, wall, floor);
    if (flat) flat.innerHTML = flatRoomScene(state.roomId, wall, floor);
  }

  function renderRoom() {
    const room = roomCatalog[state.roomId] || roomCatalog.living;
    const name = $('rm-room-name');
    if (name) name.textContent = room.name;
    renderScene();
    renderFurniture('rmFurnLayer', 'iso');
    renderFurniture('rmFlatFurnLayer', 'flat');
    const iso = $('roomSvg');
    const flat = $('flatRoomSvg');
    // 注意：SVGElement 没有 hidden 这个 IDL 属性，直接 svg.hidden = true 只是挂了个 JS 字段、
    // 不会写成 HTML 属性，#roomSvg[hidden] 永远不命中 ⇒ 手机上切横屏后 3D 层一直在。
    // 这里必须显式增删 hidden 属性。
    if (iso) { if (state.view === 'iso') iso.removeAttribute('hidden'); else iso.setAttribute('hidden', ''); }
    if (flat) { if (state.view === 'flat') flat.removeAttribute('hidden'); else flat.setAttribute('hidden', ''); }
    Array.prototype.forEach.call(document.querySelectorAll('#rm-view-switch .rm-view'), (b) => {
      b.classList.toggle('active', b.dataset.view === state.view);
    });
    renderAmbience();
    renderAvatars();
    renderSelection();
    renderHomeProgress();
    renderAffection();
    renderAchievements();
    renderVisitorPanel();
    renderUndo();
    renderPlanCur();
  }
  function renderSelection() {
    const obj = state.placed.filter((o) => o.uid === state.selected)[0];
    const bar = $('rm-sel');
    if (!bar) return;
    bar.hidden = !obj;
    if (!obj) return;
    const names = { sofa: '坐一会儿', table: '喝杯茶', chair: '坐一会儿', bed: '躺一会儿', desk: '一起专注', bookcase: '读本书', wardrobe: '打开衣柜', lamp: '切换暖光', mushroom: '切换暖光', plant: '浇浇水', flowers: '看看花', rug: '踩踩地毯', cushion: '抱一抱' };
    const item = getItem(obj.id);
    const n = $('rm-sel-name');
    if (n) n.textContent = (item ? item.name : '家具') + ' · 已选中，可继续拖动';
    const use = $('rm-use-btn');
    if (use) use.textContent = names[obj.id] || '使用';
  }
  function selectObject(uid) {
    state.selected = uid || null;
    renderSelection();
    renderFurniture('rmFurnLayer', 'iso');
    renderFurniture('rmFlatFurnLayer', 'flat');
  }

  // ---- 房间切换 / 主题 / 地图 ----
  function applyRoomData(room) {
    state.placed = sanitizePlaced(room.placed);
    state.wallColor = tone(room.wallColor, 0, 0, colorLen('wall'));
    state.floorColor = tone(room.floorColor, 0, 0, colorLen('wood'));
    state.selected = null;
  }
  function switchRoom(roomId) {
    if (!roomCatalog[roomId] || roomId === state.roomId) { closeOv('rm-map-ov'); return; }
    syncCurrentRoom();
    state.roomId = roomId;
    if (state.visitedRooms.indexOf(roomId) < 0) state.visitedRooms.push(roomId);
    applyRoomData(state.rooms[roomId] || defaultRooms()[roomId]);
    resetAvatarActors();
    closeOv('rm-map-ov');
    saveNow();
    renderRoom();
    toast('已和' + pn() + '一起来到' + roomCatalog[roomId].map);
  }
  function applyTheme(themeId) {
    const theme = themeCatalog[themeId];
    if (!theme) return;
    const before = snapshot();
    syncCurrentRoom();
    Object.keys(state.rooms).forEach((id) => {
      const room = state.rooms[id];
      room.wallColor = Math.min(theme.wall, colorLen('wall'));
      room.floorColor = Math.min(theme.floor, colorLen('wood'));
      room.placed.forEach((obj) => {
        const item = getItem(obj.id);
        if (item) obj.color = Math.min(theme.color, item.colors.length - 1);
      });
    });
    state.theme = themeId;
    applyRoomData(state.rooms[state.roomId]);
    pushHistory(before);
    recordGoal('decorate');
    renderRoom();
    renderThemes();
    renderPlan();
    saveNow();
    toast('全屋已换上「' + theme.name + '」，家具和位置都保留着');
  }
  function renderPlan() {
    Array.prototype.forEach.call(document.querySelectorAll('#rm-plan .rm-map-room'), (g) => {
      g.classList.toggle('active', g.dataset.room === state.roomId);
    });
    renderPlanCur();
  }
  function renderPlanCur() {
    const el = $('rm-plan-cur');
    const room = roomCatalog[state.roomId] || roomCatalog.living;
    if (el) el.textContent = '当前位置：' + room.map + ' · 每个房间单独保存布置';
    Array.prototype.forEach.call(document.querySelectorAll('#rm-plan .rm-map-room'), (g) => {
      g.classList.toggle('active', g.dataset.room === state.roomId);
    });
  }
  function renderThemes() {
    const html = Object.keys(themeCatalog).map((id) => {
      const t = themeCatalog[id];
      const c = [colorOf('wall', t.wall), colorOf('wood', t.floor), colorOf('sofa', t.color)];
      return '<button class="rm-theme' + (state.theme === id ? ' active' : '') + '" type="button" data-theme="' + id + '">'
        + '<span class="rm-theme-colors">' + c.map((col) => '<i style="background:' + col + '"></i>').join('') + '</span>'
        + '<strong>' + escapeHtml(t.name) + '</strong><small>' + escapeHtml(t.desc) + '</small></button>';
    }).join('');
    ['rm-themes', 'rm-deco-themes'].forEach((id) => { const el = $(id); if (el) el.innerHTML = html; });
  }
  function renderSwatches() {
    const wallCols = (getItem('wall') || { colors: [] }).colors;
    const floorCols = (getItem('wood') || { colors: [] }).colors;
    const mk = (cols, cur, attr) => cols.map((col, i) => '<button class="rm-swatch' + (i === cur ? ' active' : '') + '" type="button" '
      + 'data-' + attr + '="' + i + '" style="background:' + col + '" aria-label="配色 ' + (i + 1) + '"></button>').join('');
    const w = $('rm-wall-swatches');
    const f = $('rm-floor-swatches');
    if (w) w.innerHTML = mk(wallCols, state.wallColor, 'wall');
    if (f) f.innerHTML = mk(floorCols, state.floorColor, 'floor');
  }
  // ---- 头像 / 服饰（头像每次现读，不缓存） ----
  function avatarOf(who) {
    try {
      const s = store();
      if (!s) return '';
      const v = who === 'me'
        ? (s.get('cs-avatar-user') || s.get('avatar-user'))
        : (s.get('cs-avatar-partner') || s.get('avatar-partner'));
      return typeof v === 'string' ? v : '';
    } catch (e) { return ''; }
  }
  function getPart(cat, id) {
    const pool = wardrobePartCatalog[cat] || [];
    return pool.filter((p) => p.id === id)[0] || pool[0];
  }
  function getOutfit(who) {
    const found = outfitCatalog.filter((o) => o.id === state.outfits[who])[0];
    if (found) return found;
    const parts = state.lookParts[who] || defaultState.lookParts.me;
    return { id: 'custom', name: '自由搭配', color: getPart('top', parts.top).color };
  }
  function outfitSvg(color) {
    return `<path d="M8 4L3 8l3 5 2-1v8h8v-8l2 1 3-5-5-4c-1 2-7 2-8 0Z" fill="${color}" stroke="${shade(color, -18)}" stroke-width=".8" stroke-linejoin="round"/><path d="M9 5Q12 8 15 5" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1"/>`;
  }
  function avatarFace(who, clipId, radius) {
    const r = radius || 38;
    const src = avatarOf(who);
    const bg = who === 'me' ? '#b7c9d5' : '#d6b4c4';
    const label = who === 'me' ? '我' : '梦';
    const inner = src
      ? `<image href="${src.replace(/"/g, '&quot;')}" x="${-r}" y="${-r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`
      : `<text x="0" y="${r * .32}" text-anchor="middle" fill="white" font-size="${r * .75}" font-family="Microsoft YaHei">${label}</text>`;
    return `<defs><clipPath id="${clipId}"><circle r="${r}"/></clipPath></defs><circle r="${r + 4}" fill="#fffaf7"/><circle r="${r}" fill="${bg}"/>${inner}`;
  }

  // ---- 角色（6×4 格地面） ----
  const ACT_COLS = 6, ACT_ROWS = 4;
  let actors = createAvatarActors();
  let stepTimer = null;
  function createAvatarActors() {
    return {
      me: { x: 2, y: 3, tx: 2, ty: 3, act: 'idle', nextAt: Infinity },
      partner: { x: 4, y: 2, tx: 4, ty: 2, act: 'idle', nextAt: Date.now() + 14000 }
    };
  }
  function resetAvatarActors() {
    actors = createAvatarActors();
    if (stepTimer) { clearInterval(stepTimer); stepTimer = null; }
  }
  function avatarPoint(actor, view) {
    const u = (actor.x + .5) / ACT_COLS;
    const v = (actor.y + .86) / ACT_ROWS;
    if (view === 'flat') return { x: 65 + u * 970, y: 488 + v * 120 - 28 };
    return { x: 550 + 430 * (u - v), y: 385 + 155 * u + 150 * v - 28 };
  }
  function avatarToken(who, prefix) {
    const outfit = getOutfit(who);
    const name = who === 'me' ? '我' : pn();
    const pos = avatarPoint(actors[who], prefix);
    const faceId = 'rm-' + prefix + '-' + who + '-face';
    return `<g data-avatar="${who}" class="room-avatar" style="cursor:pointer;transform:translate(${pos.x}px, ${pos.y}px)">
      <g class="avatar-motion">
        <ellipse cx="0" cy="28" rx="51" ry="13" fill="#76616c" opacity=".14"/>
        <g transform="translate(0 -42)">${avatarFace(who, faceId, 39)}</g>
        <rect x="-66" y="3" width="132" height="28" rx="12" fill="#fffaf7" stroke="${outfit.color}" stroke-width="2"/>
        <g transform="translate(-56 7) scale(.8)">${outfitSvg(outfit.color)}</g>
        <text x="10" y="22" text-anchor="middle" fill="#6f5e69" font-size="11" font-family="Microsoft YaHei">${escapeHtml(outfit.name)}</text>
        <text x="0" y="49" text-anchor="middle" fill="#7e6b77" font-size="12" font-weight="bold" font-family="Microsoft YaHei">${escapeHtml(name)}</text>
      </g>
    </g>`;
  }
  function actLabel(act) {
    const m = { walk: '走动着', sit: '坐着', lie: '躺着', read: '看书', plant: '侍弄植物', winwatch: '望着窗外', near: '待在你附近', use: '摆弄家具', idle: '站着发呆' };
    return m[act] || '站着发呆';
  }
  function renderStatus() {
    const el = $('room-status');
    if (!el) return;
    if (actors.partner.faint) { el.textContent = '「你感觉到旁边有人。」'; return; }
    const moving = actors.partner.x !== actors.partner.tx || actors.partner.y !== actors.partner.ty;
    el.textContent = pn() + ' 正在' + (moving ? '走动着' : actLabel(actors.partner.act)) + '。';
  }
  function renderAvatarPositions() {
    ['me', 'partner'].forEach((who) => {
      const actor = actors[who];
      Array.prototype.forEach.call(document.querySelectorAll('[data-avatar="' + who + '"]'), (node) => {
        const svg = node.closest('svg');
        const view = svg && svg.id === 'flatRoomSvg' ? 'flat' : 'iso';
        const pos = avatarPoint(actor, view);
        const moving = actor.x !== actor.tx || actor.y !== actor.ty;
        const seated = !moving && ['sit', 'lie', 'read', 'plant', 'use', 'winwatch'].indexOf(actor.act) >= 0;
        node.style.transform = 'translate(' + pos.x + 'px, ' + pos.y + 'px)';
        node.classList.toggle('walking', moving);
        node.classList.toggle('seated', seated);
      });
    });
    renderStatus();
  }
  function renderAvatars() {
    const iso = $('rmAvatarLayer');
    const flat = $('rmFlatAvatarLayer');
    if (iso) iso.innerHTML = avatarToken('me', 'iso') + avatarToken('partner', 'iso');
    if (flat) flat.innerHTML = avatarToken('me', 'flat') + avatarToken('partner', 'flat');
    const t = $('rmTimerAvatars');
    if (t) t.innerHTML = '<g transform="translate(31 99)">' + avatarFace('me', 'rm-timer-me', 25) + '</g>'
      + '<g transform="translate(203 99)">' + avatarFace('partner', 'rm-timer-partner', 25) + '</g>';
    renderAvatarPositions();
  }

  // ---- 梦角随机行为（按房内现有家具筛权重） ----
  function furnitureGrid(obj) {
    if (!obj) return { x: 2, y: 2 };
    const dx = obj.x - 550, dy = obj.y - 385;
    const u = (dy + 150 * dx / 430) / 305;
    const v = u - dx / 430;
    return {
      x: Math.max(0, Math.min(ACT_COLS - 1, Math.round(u * ACT_COLS - .5))),
      y: Math.max(0, Math.min(ACT_ROWS - 1, Math.round(v * ACT_ROWS - .86)))
    };
  }
  function chooseWalkTarget(actor) {
    for (let k = 0; k < 12; k++) {
      const x = ri(0, ACT_COLS - 1), y = ri(0, ACT_ROWS - 1);
      if (x !== actor.x || y !== actor.y) { actor.tx = x; actor.ty = y; break; }
    }
  }
  function isNight() { const h = new Date().getHours(); return h >= 19 || h < 6; }
  function pickPartnerAction() {
    const night = isNight();
    const seats = state.placed.filter((o) => ['bed', 'sofa', 'chair', 'rug'].indexOf(o.id) >= 0);
    const shelves = state.placed.filter((o) => o.id === 'bookcase');
    const plants = state.placed.filter((o) => o.id === 'plant' || o.id === 'flowers');
    const others = state.placed.filter((o) => ['bed', 'sofa', 'chair', 'rug', 'bookcase'].indexOf(o.id) < 0);
    const weights = [
      ['idle', 10], ['walk', 22],
      ['sit', seats.length ? (night ? 24 : 18) : 0],
      ['lie', state.placed.some((o) => o.id === 'bed') ? (night ? 12 : 5) : 0],
      ['read', shelves.length ? 9 : 0],
      ['plant', plants.length ? 9 : 0],
      ['winwatch', 10],
      ['near', night ? 10 : 15],
      ['use', others.length ? 10 : 0]
    ];
    let total = weights.reduce((s, w) => s + w[1], 0);
    let roll = Math.random() * total, act = 'walk';
    for (let i = 0; i < weights.length; i++) { roll -= weights[i][1]; if (roll < 0) { act = weights[i][0]; break; } }
    const actor = actors.partner;
    let dur = ri(24, 55);
    let target = null;
    if (act === 'sit') { target = furnitureGrid(rnd(seats)); dur = ri(28, 60); }
    else if (act === 'lie') { target = furnitureGrid(state.placed.filter((o) => o.id === 'bed')[0]); dur = ri(35, 75); }
    else if (act === 'read') { target = furnitureGrid(rnd(shelves)); target.y = Math.min(ACT_ROWS - 1, target.y + 1); dur = ri(25, 55); }
    else if (act === 'plant') { target = furnitureGrid(rnd(plants)); target.y = Math.min(ACT_ROWS - 1, target.y + 1); dur = ri(16, 34); }
    else if (act === 'winwatch') { actor.tx = Math.random() < .5 ? 1 : 4; actor.ty = 0; dur = ri(20, 42); }
    else if (act === 'near') { actor.tx = ri(1, 4); actor.ty = ri(ACT_ROWS - 2, ACT_ROWS - 1); dur = ri(22, 44); }
    else if (act === 'use') { target = furnitureGrid(rnd(others)); target.y = Math.min(ACT_ROWS - 1, target.y + 1); dur = ri(16, 36); }
    else if (act === 'walk') { chooseWalkTarget(actor); dur = ri(10, 22); }
    else { actor.tx = actor.x; actor.ty = actor.y; }
    if (target) { actor.tx = target.x; actor.ty = target.y; }
    actor.act = act;
    actor.nextAt = Date.now() + dur * 1000;
    renderAvatarPositions();
  }
  function stepAvatarOnce() {
    ['me', 'partner'].forEach((who) => {
      const actor = actors[who];
      if (actor.x === actor.tx && actor.y === actor.ty) return;
      const dx = actor.tx - actor.x, dy = actor.ty - actor.y;
      if (dx && (Math.abs(dx) > Math.abs(dy) || !dy || Math.random() < .55)) actor.x += dx > 0 ? 1 : -1;
      else if (dy) actor.y += dy > 0 ? 1 : -1;
    });
    renderAvatarPositions();
  }
  function tickAvatars() {
    if (document.hidden || page.hidden) {
      if (stepTimer) { clearInterval(stepTimer); stepTimer = null; }
      return;
    }
    const moving = ['me', 'partner'].some((who) => actors[who].x !== actors[who].tx || actors[who].y !== actors[who].ty);
    if (moving && !stepTimer) stepTimer = setInterval(stepAvatarOnce, 780);
    if (!moving && stepTimer) { clearInterval(stepTimer); stepTimer = null; }
    const p = actors.partner;
    if (p.x === p.tx && p.y === p.ty && Date.now() >= p.nextAt) pickPartnerAction();
  }
  function cellFromPoint(x, y, view) {
    let u, v;
    if (view === 'flat') {
      u = (x - 65) / 970;
      v = (y + 28 - 488) / 120;
    } else {
      const dx = x - 550, dy = y + 28 - 385;
      u = (dy + 150 * dx / 430) / 305;
      v = u - dx / 430;
    }
    return {
      x: Math.max(0, Math.min(ACT_COLS - 1, Math.floor(Math.max(0, Math.min(.999, u)) * ACT_COLS))),
      y: Math.max(0, Math.min(ACT_ROWS - 1, Math.round(Math.max(0, Math.min(.999, v)) * ACT_ROWS - .86)))
    };
  }
  function moveUserAvatarTo(cell) {
    const actor = actors.me;
    if (actor.x === cell.x && actor.y === cell.y) return false;
    actor.tx = cell.x;
    actor.ty = cell.y;
    actor.act = 'walk';
    renderAvatarPositions();
    return true;
  }

  // ---- 对白 ----
  let speechT = null;
  let chatIdx = 0;
  function showPartnerSpeech(line) {
    const sp = $('rm-speech');
    if (!sp) return;
    sp.textContent = line;
    sp.classList.add('show');
    clearTimeout(speechT);
    speechT = setTimeout(() => sp.classList.remove('show'), 4200);
  }
  function talkToPartner() {
    const lines = [
      '“累了就休息一会儿，我会在这里。”',
      '“不用把房间一下布置完，我们有很多时间。”',
      '“这个新角落很好看。当然，你挑的我都喜欢。”',
      '“等下一次日落，我们也一起坐在这里吧。”',
      '“今天也有好好生活吗？我想听你慢慢说。”'
    ];
    // 只轮换对白，不往存档里塞运行时状态
    chatIdx = (chatIdx + 1) % lines.length;
    showPartnerSpeech(lines[chatIdx]);
    recordGoal('interact');
    saveState();
  }

  // ---- 氛围：时段 / 天气（只影响光感与窗外粒子，不动家具与存档布置） ----
  const periodShort = { dawn: '清晨', day: '午后', dusk: '黄昏', night: '夜晚' };
  const periodNotes = {
    dawn: '天刚亮，光是淡淡的橘色',
    day: '午后的光很轻，落在木地板上',
    dusk: '太阳慢慢偏西，房间整个暖了起来',
    night: '夜里点一盏灯，就很安心'
  };
  const weatherLabels = { clear: '晴朗', rain: '小雨', snow: '落雪', petals: '落花' };
  const weatherNotes = {
    clear: '窗外的天很干净',
    rain: '雨声把房间衬得更安静',
    snow: '雪落在窗外，屋里很暖',
    petals: '有几片花瓣被风吹了进来'
  };
  function currentPeriod() {
    const h = new Date().getHours();
    if (h < 6) return 'night';
    if (h < 9) return 'dawn';
    if (h < 17) return 'day';
    if (h < 20) return 'dusk';
    return 'night';
  }
  function activePeriod() { return state.ambience.time === 'auto' ? currentPeriod() : state.ambience.time; }
  function renderAmbience() {
    const scene = $('room-scene');
    if (!scene) return;
    const period = activePeriod();
    const weather = state.ambience.weather;
    scene.dataset.period = period;
    scene.dataset.weather = weather;
    const fx = $('rm-fx');
    if (fx) {
      const count = weather === 'clear' ? 0 : weather === 'rain' ? 26 : weather === 'snow' ? 20 : 14;
      const parts = [];
      for (let i = 0; i < count; i++) {
        const round = weather !== 'rain';
        const size = round ? (weather === 'snow' ? 3 + Math.random() * 4 : 6 + Math.random() * 5) : 0;
        const dur = weather === 'rain' ? 1.3 + Math.random() * .9 : weather === 'snow' ? 8 + Math.random() * 6 : 9 + Math.random() * 6;
        parts.push('<i class="rm-fx-i ' + weather + '" style="left:' + (Math.random() * 100).toFixed(1) + '%;'
          + 'width:' + (round ? size.toFixed(1) : '1.5') + 'px;height:' + (round ? size.toFixed(1) : (10 + Math.random() * 12).toFixed(0)) + 'px;'
          + 'animation-duration:' + dur.toFixed(1) + 's;animation-delay:' + (-Math.random() * dur).toFixed(1) + 's;'
          + '--drift:' + ((Math.random() - .5) * 110).toFixed(0) + 'px;'
          + 'opacity:' + (weather === 'rain' ? .5 + Math.random() * .35 : .55 + Math.random() * .45).toFixed(2) + '"></i>');
      }
      fx.innerHTML = parts.join('');
    }
    Array.prototype.forEach.call(document.querySelectorAll('#rm-time-chips .rm-chip'), (c) => {
      c.classList.toggle('active', c.dataset.time === state.ambience.time);
    });
    Array.prototype.forEach.call(document.querySelectorAll('#rm-weather-chips .rm-chip'), (c) => {
      c.classList.toggle('active', c.dataset.weather === weather);
    });
    const note = $('rm-ambience-note');
    if (note) note.textContent = periodNotes[period] + ' · ' + weatherNotes[weather];
    const badge = $('rm-badge');
    if (badge) {
      const room = roomCatalog[state.roomId] || roomCatalog.living;
      badge.textContent = room.code + ' · ' + (state.view === 'iso' ? '3D' : '横屏') + ' · '
        + periodShort[period] + weatherLabels[weather] + ' · ♡ ' + state.affection;
    }
  }
  function openAmbience() { renderAmbience(); openOv('rm-ambience-ov'); }

  // ---- 心动值（抱一抱 / 接待访客升高，与心愿、成就联动） ----
  function renderAffection() {
    const el = $('rm-affection');
    if (el) el.textContent = state.affection;
  }
  function addAffection(amount) {
    state.affection = Math.max(0, Math.min(99, state.affection + amount));
    renderAffection();
    renderAchievements();
    saveState();
  }
  function floatHearts(clientX, clientY) {
    for (let i = 0; i < 5; i++) {
      const heart = document.createElement('span');
      heart.className = 'rm-heart';
      heart.textContent = i % 2 ? '♡' : '✦';
      heart.style.left = (clientX + (Math.random() - .5) * 40) + 'px';
      heart.style.top = (clientY - 6) + 'px';
      heart.style.setProperty('--dx', ((Math.random() - .5) * 70).toFixed(0) + 'px');
      document.body.appendChild(heart);
      setTimeout(() => { if (heart.parentNode) heart.parentNode.removeChild(heart); }, 1150);
    }
  }
  let lastHugAt = 0;
  function hugPartner(evt) {
    if (Date.now() - lastHugAt < 1200) return;
    lastHugAt = Date.now();
    state.hugs += 1;
    addAffection(2);
    recordGoal('interact');
    showPartnerSpeech(rnd(['“诶…抱抱收到了。”', '“再抱久一点点也可以。”', '“今天也很想被这样抱着。”']));
    if (evt && typeof evt.clientX === 'number') floatHearts(evt.clientX, evt.clientY);
    toast('抱了抱' + pn() + '，心动值 +2（现在 ' + state.affection + '）');
    renderAchievements();
    saveNow();
    vib(12);
  }

  // ---- 门口访客（随机上门，选项影响心动值与梦境币） ----
  const guestPool = [
    {
      id: 'cat', glyph: '猫', name: '纸箱小猫', bubble: '喵…',
      line: '一只小猫叼着落叶蹲在门口，尾巴轻轻扫来扫去。',
      choices: [
        { label: '摸摸它的头', affection: 4, result: '小猫眯起眼睛，在你脚边绕了一圈才走。' },
        { label: '分它一块小鱼干（20 币）', cost: 20, affection: 8, result: '它把小鱼干叼走了，走之前回头看了你一眼。' }
      ]
    },
    {
      id: 'neighbor', glyph: '满', name: '邻居小满', bubble: '刚出炉的哦',
      line: '小满抱着一盒刚烤好的曲奇，说刚好路过。',
      choices: [
        { label: '收下曲奇', affection: 3, coins: 30, result: '曲奇还是温的，装在小熊纸袋里。' },
        { label: '留她坐一会儿', affection: 6, result: '她坐在地毯上聊了很久，房间一下子热闹了。' }
      ]
    },
    {
      id: 'postman', glyph: '邮', name: '雨里的邮差', bubble: '有你的信',
      line: '邮差把一封没有署名的信塞进门缝就跑了。',
      choices: [
        { label: '马上拆开', affection: 2, coins: 50, result: '信里掉出一张旧车票和一句「要好好吃饭」。' },
        { label: '先压在花瓶下面', affection: 4, result: '你把信压在花瓶下，想着晚一点再慢慢读。' }
      ]
    },
    {
      id: 'flower', glyph: '花', name: '卖花的老婆婆', bubble: '要一枝吗',
      line: '老婆婆推着小车停在门口，篮子里是刚剪下的花。',
      choices: [
        { label: '买一枝（30 币）', cost: 30, affection: 7, result: '你把花插进奶油小花瓶，房间立刻香了一点。' },
        { label: '陪她聊两句', affection: 4, result: '她说了很多从前的事，走的时候笑得很开心。' }
      ]
    }
  ];
  let currentGuest = null;
  let visitorTimer = null;
  function renderVisitorPanel() {
    const off = !!state.visitorOff;
    const btn = $('rm-visitor-toggle');
    if (btn) btn.textContent = off ? '开启访客' : '关闭访客';
    const note = $('rm-visitor-note');
    if (note) {
      note.textContent = off
        ? '门口的灯关着：不会有人来敲门，随时可以再打开。'
        : '访客每 1~2 分钟可能来一次，接待会涨心动值和梦境币。';
    }
    const dot = $('rm-visitor-dot');
    if (dot) dot.hidden = off || !currentGuest;
    const btnFloat = $('rm-visitor');
    if (btnFloat && off) { btnFloat.hidden = true; btnFloat.classList.remove('show'); }
  }
  function showVisitor(guest) {
    if (state.visitorOff) return;
    currentGuest = guest;
    const btn = $('rm-visitor');
    const bubble = $('rm-visitor-bubble');
    const face = $('rm-visitor-face');
    const dot = $('rm-visitor-dot');
    if (bubble) bubble.innerHTML = '<b>' + escapeHtml(guest.bubble) + '</b>' + escapeHtml(guest.name) + '在门口';
    if (face) face.textContent = guest.glyph;
    if (btn) { btn.hidden = false; btn.classList.add('show'); }
    if (dot) dot.hidden = false;
  }
  function renderVisitor() {
    const guest = currentGuest;
    if (!guest) return;
    const t = $('rm-visitor-title');
    const l = $('rm-visitor-line');
    const a = $('rm-visitor-art');
    const r = $('rm-visitor-result');
    if (t) t.textContent = guest.name;
    if (l) l.textContent = guest.line;
    if (a) a.textContent = guest.glyph;
    if (r) r.textContent = '';
    const box = $('rm-visitor-choices');
    if (box) {
      box.innerHTML = guest.choices.map((c, i) =>
        '<button class="rm-chip rm-guest-choice" type="button" data-choice="' + i + '">' + escapeHtml(c.label) + '</button>'
      ).join('');
    }
    renderVisitorPanel();
  }
  function openVisitor() {
    if (state.visitorOff && !currentGuest) {
      const t = $('rm-visitor-title');
      const l = $('rm-visitor-line');
      const a = $('rm-visitor-art');
      const r = $('rm-visitor-result');
      const box = $('rm-visitor-choices');
      if (t) t.textContent = '门口很安静';
      if (l) l.textContent = '访客已经关掉了，打开后才会有人来敲门。';
      if (a) a.textContent = '门';
      if (r) r.textContent = '';
      if (box) box.innerHTML = '';
      renderVisitorPanel();
      openOv('rm-visitor-ov');
      return;
    }
    if (!currentGuest) showVisitor(rnd(guestPool));
    renderVisitor();
    openOv('rm-visitor-ov');
  }
  function scheduleVisitor() {
    clearTimeout(visitorTimer);
    // 关闭访客时不再排期，等用户重新打开再续上
    if (state.visitorOff) return;
    visitorTimer = setTimeout(() => {
      if (!document.hidden && !page.hidden && !currentGuest) {
        showVisitor(rnd(guestPool));
        toast('门口好像有谁在等你');
      }
      scheduleVisitor();
    }, 55000 + Math.random() * 50000);
  }
  function toggleVisitorOff() {
    state.visitorOff = !state.visitorOff;
    if (state.visitorOff) {
      currentGuest = null;
      const btn = $('rm-visitor');
      if (btn) { btn.hidden = true; btn.classList.remove('show'); }
      const box = $('rm-visitor-choices');
      if (box) box.innerHTML = '';
      const t = $('rm-visitor-title');
      const l = $('rm-visitor-line');
      const a = $('rm-visitor-art');
      if (t) t.textContent = '门口很安静';
      if (l) l.textContent = '访客已经关掉了，打开后才会有人来敲门。';
      if (a) a.textContent = '门';
      clearTimeout(visitorTimer);
      visitorTimer = null;
      toast('已关闭访客，门口不会有人来敲门了');
    } else {
      scheduleVisitor();
      toast('已开启访客，晚一点可能有人来敲门');
    }
    renderVisitorPanel();
    saveNow();
    vib(10);
  }
  function takeVisitorChoice(index) {
    if (!currentGuest) return;
    const guest = currentGuest;
    const choice = guest.choices[index];
    if (!choice) return;
    if (choice.cost && state.coins < choice.cost) { toast('梦境币不太够，换一种方式招待吧'); return; }
    if (choice.cost) state.coins -= choice.cost;
    if (choice.coins) state.coins += choice.coins;
    state.visits += 1;
    addAffection(choice.affection || 0);
    recordGoal('interact');
    const r = $('rm-visitor-result');
    if (r) {
      r.textContent = choice.result
        + (choice.coins ? ' · 收到 ' + choice.coins + ' 梦境币' : '')
        + (choice.cost ? ' · 花掉 ' + choice.cost + ' 梦境币' : '');
    }
    const box = $('rm-visitor-choices');
    if (box) box.innerHTML = '';
    toast('接待了' + guest.name + '，心动值 +' + (choice.affection || 0));
    currentGuest = null;
    const btn = $('rm-visitor');
    if (btn) { btn.hidden = true; btn.classList.remove('show'); }
    const dot = $('rm-visitor-dot');
    if (dot) dot.hidden = true;
    renderHomeProgress();
    renderAchievements();
    scheduleVisitor();
    saveNow();
    vib(14);
  }

  // ---- 成就（达成后手动领取梦境币，避免自动加币） ----
  const achievementCatalog = [
    { id: 'first-focus', icon: '✦', name: '第一段专注', desc: '完成一次陪伴计时', reward: 60, check: () => state.focusLogs.length >= 1 },
    { id: 'full-room', icon: '⌂', name: '住满了', desc: '房间摆出 6 件家具', reward: 70, check: () => state.placed.length >= 6 },
    { id: 'collector', icon: '★', name: '小小收藏家', desc: '拥有 12 件不同单品', reward: 100, check: () => Object.keys(state.owned).filter((k) => state.owned[k] > 0).length >= 12 },
    { id: 'explorer', icon: '☁', name: '走遍小屋', desc: '四个房间都去过', reward: 90, check: () => state.visitedRooms.length >= 4 },
    { id: 'cozy-heart', icon: '♥', name: '心动满分', desc: '小屋心动值达到 80', reward: 120, check: () => comfortOf() >= 80 },
    { id: 'dresser', icon: '✿', name: '搭配收藏', desc: '收藏一套穿搭', reward: 50, check: () => state.savedLooks.some(Boolean) },
    { id: 'host', icon: '✉', name: '好客的人', desc: '接待 3 位访客', reward: 70, check: () => state.visits >= 3 },
    { id: 'lamplight', icon: '☾', name: '留一盏灯', desc: '点亮房间里的灯', reward: 40, check: () => state.placed.some((o) => (o.id === 'lamp' || o.id === 'mushroom') && o.active) },
    { id: 'warm-hug', icon: '♡', name: '抱够了', desc: '和梦角抱抱 3 次', reward: 50, check: () => state.hugs >= 3 }
  ];
  function renderAchievements() {
    const grid = $('rm-ach-grid');
    const dot = $('rm-achieve-dot');
    const note = $('rm-ach-note');
    let ready = 0;
    let html = '';
    achievementCatalog.forEach((item) => {
      let done = false;
      try { done = !!item.check(); } catch (e) { done = false; }
      const claimed = state.claimedAchievements.indexOf(item.id) >= 0;
      if (done && !claimed) ready++;
      html += '<article class="rm-ach' + (done ? ' done' : '') + '">'
        + '<span class="rm-ach-icon">' + item.icon + '</span>'
        + '<div class="rm-ach-copy"><strong>' + escapeHtml(item.name) + '</strong><small>'
        + escapeHtml(item.desc) + ' · ' + item.reward + ' 币</small></div>'
        + '<button class="rm-ach-claim' + (done && !claimed ? ' ready' : '') + '" type="button" data-achieve="' + item.id + '"'
        + (done && !claimed ? '' : ' disabled') + '>' + (claimed ? '已领' : done ? '领取' : '未完成') + '</button>'
        + '</article>';
    });
    if (grid) grid.innerHTML = html;
    if (dot) dot.hidden = ready === 0;
    if (note) note.textContent = ready ? '有 ' + ready + ' 个成就可以领取奖励' : '能领的成就都领完啦，继续慢慢生活吧';
  }
  function claimAchievement(id) {
    const item = achievementCatalog.filter((a) => a.id === id)[0];
    if (!item) return;
    let done = false;
    try { done = !!item.check(); } catch (e) { done = false; }
    if (!done || state.claimedAchievements.indexOf(id) >= 0) return;
    state.claimedAchievements.push(id);
    state.coins += item.reward;
    renderHomeProgress();
    renderAchievements();
    saveNow();
    toast('达成「' + item.name + '」，收到 ' + item.reward + ' 梦境币');
    vib(15);
  }

  // ---- 浮层开关 ----
  function openOv(id) { const el = $(id); if (el) el.hidden = false; }
  function closeOv(id) { const el = $(id); if (el) el.hidden = true; }
  function closeAllOv() {
    ['rm-shop-ov', 'rm-wardrobe-ov', 'rm-map-ov', 'rm-deco-ov', 'rm-focus-ov', 'rm-sense-ov', 'rm-info-ov',
      'rm-ambience-ov', 'rm-visitor-ov', 'rm-achieve-ov'].forEach(closeOv);
  }
  function closeTopOv() {
    const ids = ['rm-achieve-ov', 'rm-visitor-ov', 'rm-ambience-ov', 'rm-info-ov', 'rm-sense-ov', 'rm-focus-ov',
      'rm-deco-ov', 'rm-map-ov', 'rm-wardrobe-ov', 'rm-shop-ov'];
    for (let i = 0; i < ids.length; i++) {
      const el = $(ids[i]);
      if (el && !el.hidden) { el.hidden = true; return true; }
    }
    return false;
  }

  // ---- 商场 ----
  let shopQuery = '';
  let inventoryOnly = false;
  function renderShopCats() {
    const el = $('rm-shop-cats');
    if (!el) return;
    el.innerHTML = categories.map((c) =>
      '<button class="rm-cat' + (state.category === c.id ? ' active' : '') + '" type="button" data-cat="' + c.id + '">' + c.name + '</button>'
    ).join('');
  }
  function renderShop() {
    renderShopCats();
    const grid = $('rm-shop-grid');
    const invBtn = $('rm-shop-inv');
    if (!grid) return;
    if (invBtn) {
      invBtn.classList.toggle('active', inventoryOnly);
      invBtn.setAttribute('aria-pressed', String(inventoryOnly));
      invBtn.textContent = inventoryOnly ? '仓库已筛选' : '只看仓库';
    }
    const q = shopQuery.trim().toLowerCase();
    const items = catalog.filter((it) => {
      const inCat = state.category === 'all' || it.category === state.category;
      const hit = !q || (it.name + ' ' + it.desc).toLowerCase().indexOf(q) >= 0;
      return inCat && hit && (!inventoryOnly || (state.owned[it.id] || 0) > 0);
    });
    if (!items.length) {
      grid.innerHTML = '<div class="rm-empty">没有找到相关家具，换个关键词或看看其他分类吧。<br><button class="rm-soft" type="button" data-clear-shop>清除筛选</button></div>';
      return;
    }
    grid.innerHTML = items.map((it) => {
      const owned = (state.owned[it.id] || 0) > 0;
      const renov = it.category === 'renovation';
      const cur = it.id === 'wall' ? state.wallColor : it.id === 'wood' ? state.floorColor : 0;
      const label = renov ? (owned ? '换一款' : '购买') : owned ? '再摆一件' : '购买';
      const bg = renov ? '#f4eee7' : it.category === 'plant' ? '#edf2e9' : it.category === 'light' ? '#faf0e4' : '#f6eff2';
      return '<article class="rm-good">'
        + (owned ? '<span class="rm-owned-badge">已拥有</span>' : '')
        + '<div class="rm-good-art" style="background:' + bg + '"><svg viewBox="-125 -185 250 210" aria-hidden="true">' + artSvg(it.id, colorOf(it.id, cur)) + '</svg></div>'
        + '<h3 class="rm-good-name">' + escapeHtml(it.name) + '</h3>'
        + '<p class="rm-good-desc">' + escapeHtml(it.desc) + '</p>'
        + '<div class="rm-good-foot"><span class="rm-price">🪙 ' + it.price + '</span>'
        + '<button class="rm-buy' + (owned ? ' owned' : '') + '" type="button" data-buy="' + it.id + '">' + label + '</button></div>'
        + '</article>';
    }).join('');
  }
  function noteShop(text) {
    const el = $('rm-shop-note');
    if (el) el.textContent = text;
  }
  function buyOrPlace(id) {
    const item = getItem(id);
    if (!item) return;
    const owned = (state.owned[id] || 0) > 0;
    const before = snapshot();
    if (!owned) {
      if (state.coins < item.price) { toast('梦境币还不够，完成一次番茄陪伴就能获得奖励'); return; }
      state.coins -= item.price;
      state.owned[id] = 1;
      toast('已和' + pn() + '一起买下「' + item.name + '」');
      vib(12);
    } else if (item.category !== 'renovation') {
      toast('已从仓库取出一件「' + item.name + '」');
    }
    if (id === 'wall' || id === 'wood') {
      const key = id === 'wall' ? 'wallColor' : 'floorColor';
      state[key] = (state[key] + 1) % item.colors.length;
      noteShop(id === 'wall' ? '“新墙色很温柔。嗯，今天的小家又不一样了。”' : '“新地板很好看，以后想和你在这里走很多遍。”');
    } else {
      const count = state.placed.filter((o) => o.id === id).length;
      const uid = id + '-' + Date.now() + '-' + ri(10, 99);
      state.placed.push({
        uid: uid,
        id: id,
        x: Math.min(825, (item.x || 510) + count * 30),
        y: Math.min(630, (item.y || 500) + count * 14),
        color: 0
      });
      state.selected = uid;
      noteShop('“' + item.name + '放在这里怎么样？也可以拖到你喜欢的位置。”');
    }
    pushHistory(before);
    recordGoal('decorate');
    renderRoom();
    renderShop();
    saveNow();
  }
  // ---- 衣柜 ----
  let who = 'me';
  let wcat = 'set';
  function wardrobePartIcon(cat, item) {
    if (cat === 'top') return outfitSvg(item.color);
    if (cat === 'bottom') return `<path d="M8 3h8l2 17h-6l-1-11-1 11H5Z" fill="${item.color}" stroke="${shade(item.color, -18)}" stroke-width=".8"/>`;
    if (cat === 'shoes') return `<path d="M3 13q4 2 8-2l2 6q-3 4-10 1Z M14 13q3 2 6-1l2 5q-2 4-8 2Z" fill="${item.color}" stroke="${shade(item.color, -20)}" stroke-width=".8"/>`;
    if (item.id === 'book') return `<path d="M3 5q5-2 9 1q4-3 9-1v14q-5-2-9 1q-4-3-9-1Z" fill="${item.color}"/><path d="M12 6v14" stroke="white" stroke-width="1"/>`;
    if (item.id === 'cup') return `<path d="M6 7h11l-1 13H7Z" fill="${item.color}"/><path d="M17 9q6 0 3 6h-3M9 4q-2-2 0-3M14 4q-2-2 0-3" fill="none" stroke="${shade(item.color, -20)}" stroke-width="1.5"/>`;
    if (item.id === 'flower') return `<path d="M12 12v10" stroke="#7e9d82" stroke-width="2"/><g fill="${item.color}"><circle cx="12" cy="5" r="4"/><circle cx="7" cy="9" r="4"/><circle cx="17" cy="9" r="4"/><circle cx="12" cy="12" r="4"/></g><circle cx="12" cy="9" r="2" fill="#f5dca2"/>`;
    if (item.id === 'star') return `<path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="${item.color}"/>`;
    return `<circle cx="12" cy="12" r="8" fill="none" stroke="#c9bdc6" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  }
  function renderWardrobe() {
    const isMe = who === 'me';
    const outfit = getOutfit(who);
    const look = state.lookParts[who] || defaultState.lookParts.me;
    Array.prototype.forEach.call(document.querySelectorAll('#rm-who-tabs .rm-wtab'), (b) => {
      b.classList.toggle('active', b.dataset.person === who);
    });
    Array.prototype.forEach.call(document.querySelectorAll('#rm-wcats .rm-wcat'), (b) => {
      b.classList.toggle('active', b.dataset.cat === wcat);
    });
    const src = avatarOf(who);
    const pav = $('rm-preview-avatar');
    if (pav) {
      if (src) pav.innerHTML = '<img src="' + src.replace(/"/g, '&quot;') + '" alt="聊天头像">';
      else pav.textContent = isMe ? '我' : '梦';
    }
    const pname = $('rm-preview-name');
    if (pname) pname.textContent = isMe ? '我' : pn();
    const plook = $('rm-preview-look');
    if (plook) {
      plook.innerHTML = '<svg viewBox="0 0 24 24">' + outfitSvg(outfit.color) + '</svg><span>' + escapeHtml(outfit.name) + '</span>';
      plook.style.color = shade(outfit.color, -45);
    }
    const up = $('rm-upload-btn');
    if (up) up.textContent = '上传' + (isMe ? '我的' : pn() + '的') + '聊天头像';
    const grid = $('rm-outfits');
    if (grid) {
      const isSet = wcat === 'set';
      const items = isSet ? outfitCatalog : (wardrobePartCatalog[wcat] || []);
      grid.innerHTML = items.map((it) => {
        const active = isSet ? it.id === state.outfits[who] : it.id === look[wcat];
        const attr = isSet ? 'data-outfit="' + it.id + '"' : 'data-part="' + it.id + '"';
        const icon = isSet ? outfitSvg(it.color) : wardrobePartIcon(wcat, it);
        return '<button class="rm-outfit' + (active ? ' active' : '') + '" type="button" ' + attr + ' title="' + escapeHtml(it.name) + '">'
          + '<svg viewBox="0 0 24 24">' + icon + '</svg>' + escapeHtml(it.name) + '</button>';
      }).join('');
    }
    const chance = $('rm-chance');
    if (chance) chance.value = state.changeChance;
    const chanceVal = $('rm-chance-val');
    if (chanceVal) chanceVal.textContent = state.changeChance + '%';
    ['move', 'recolor', 'renovate'].forEach((k) => {
      const input = $('rm-beh-' + k);
      const out = $('rm-beh-' + k + '-val');
      if (input) input.value = state.behaviorChances[k];
      if (out) out.textContent = state.behaviorChances[k] + '%';
    });
    renderLookSlots();
  }
  function renderLookSlots() {
    const el = $('rm-look-slots');
    if (!el) return;
    el.innerHTML = state.savedLooks.map((look, i) =>
      '<div class="rm-look-slot">'
      + '<button class="rm-look-load" type="button" data-load-look="' + i + '" title="' + (look ? '穿上' + escapeHtml(look.name) : '空搭配槽') + '">' + (i + 1) + ' · ' + (look ? escapeHtml(look.name) : '空搭配槽') + '</button>'
      + '<button class="rm-look-save" type="button" data-save-look="' + i + '" title="把当前搭配存到这个槽位">存当前</button>'
      + '</div>'
    ).join('');
  }
  function randomOutfit(target) {
    const choices = outfitCatalog.filter((o) => o.id !== state.outfits[target]);
    const next = choices[Math.floor(Math.random() * choices.length)] || outfitCatalog[0];
    state.outfits[target] = next.id;
    state.lookParts[target] = clone(next.parts);
    return next;
  }
  function maybeAutoChange() {
    if (Math.random() * 100 >= state.changeChance) return null;
    return randomOutfit('partner');
  }
  function maybeAutoDecorate() {
    const before = snapshot();
    const acts = [];
    const movable = state.placed.filter((o) => o.id !== 'rug');
    if (movable.length && Math.random() * 100 < state.behaviorChances.move) {
      const obj = rnd(movable);
      obj.x = Math.max(260, Math.min(820, obj.x + (Math.random() - .5) * 130));
      obj.y = Math.max(465, Math.min(620, obj.y + (Math.random() - .5) * 55));
      acts.push('挪了挪' + getItem(obj.id).name);
    }
    if (movable.length && Math.random() * 100 < state.behaviorChances.recolor) {
      const obj = rnd(movable);
      const item = getItem(obj.id);
      obj.color = ((obj.color || 0) + 1) % item.colors.length;
      acts.push('给' + item.name + '换了颜色');
    }
    if (Math.random() * 100 < state.behaviorChances.renovate) {
      if (Math.random() < .5) {
        state.wallColor = (state.wallColor + 1) % getItem('wall').colors.length;
        acts.push('换了一种墙色');
      } else {
        state.floorColor = (state.floorColor + 1) % getItem('wood').colors.length;
        acts.push('换了木地板');
      }
    }
    if (acts.length) pushHistory(before);
    return acts;
  }

  // ---- 家具「使用」 ----
  function useSelected() {
    const obj = state.placed.filter((o) => o.uid === state.selected)[0];
    if (!obj) return;
    recordGoal('interact');
    if (obj.id === 'desk') {
      saveNow();
      openFocus();
      toast('书桌已经收拾好，开始一段安静陪伴吧');
      return;
    }
    if (obj.id === 'wardrobe') {
      saveNow();
      openWardrobe('me');
      return;
    }
    const lines = {
      sofa: '“过来挨着我坐一会儿吧，什么都不做也可以。”',
      table: '“茶还温着，慢慢喝。今天也辛苦啦。”',
      chair: '“这个角落留给你，我陪你晒晒太阳。”',
      bed: '“那就休息五分钟，我会安静守着你。”',
      bookcase: '“我抽到一句喜欢的话：普通的一天，也值得被记住。”',
      rug: '“软软的很舒服，我们就在这里坐一会儿吧。”',
      cushion: '“接住这个抱枕，也接住今天的小小疲惫。”',
      plant: '“浇过水了，我们和它一起慢慢长大。”',
      flowers: '“花今天开得很好，我挑了一朵留给你。”',
      lamp: '“灯亮起来了，房间一下子软了。”',
      mushroom: '“灯亮起来了，房间一下子软了。”'
    };
    let line = lines[obj.id] || '“和你一起用过，这件家具就有了我们的回忆。”';
    if (obj.id === 'lamp' || obj.id === 'mushroom') {
      obj.active = !obj.active;
      line = obj.active ? '“暖光亮起来了，今晚也一起待一会儿吧。”' : '“把暖光收起来，现在的自然光也很舒服。”';
    }
    renderRoom();
    saveNow();
    showPartnerSpeech(line);
    vib(14);
  }

  // ---- 陪伴模式（番茄倒计时 + 正向计时；关闭浮层不停止计时） ----
  let timer = { mode: 'countdown', duration: 25 * 60, remaining: 25 * 60, elapsed: 0, startedAt: null, running: false, endAt: null, interval: null };
  function fmtDur(sec) {
    const s = Math.max(0, Math.round(sec));
    if (s === 0) return '0 分钟';
    if (s < 60) return s + ' 秒';
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return h ? h + ' 小时 ' + m + ' 分钟' : Math.floor(s / 60) + ' 分钟';
  }
  function renderFocusLogs() {
    const tk = todayKey();
    let todaySec = 0;
    state.focusLogs.forEach((l) => {
      const d = new Date(l.endedAt);
      if (!isNaN(d.getTime()) && todayKey(d) === tk) todaySec += l.seconds;
    });
    const total = $('rm-today-focus');
    if (total) total.textContent = fmtDur(todaySec);
    const box = $('rm-focus-logs');
    if (!box) return;
    const recent = state.focusLogs.slice(0, 3);
    box.innerHTML = recent.length ? recent.map((l) => {
      const d = new Date(l.endedAt);
      const hm = !isNaN(d.getTime())
        ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
        : '--:--';
      const task = l.task || (l.mode === 'countdown' ? '番茄专注' : '自由陪伴');
      return '<div class="rm-flog"><span>' + hm + ' · ' + escapeHtml(task) + '</span><span>' + fmtDur(l.seconds) + '</span></div>';
    }).join('') : '<p class="rm-fempty">完成一次陪伴后，会在这里留下你们的时光记录</p>';
  }
  function recordFocus(mode, seconds, reward) {
    if (!seconds || seconds < 1) return;
    ensureDaily();
    const taskEl = $('rm-task');
    state.focusLogs.unshift({ id: Date.now(), mode: mode, seconds: Math.round(seconds), reward: reward || 0, task: taskEl ? taskEl.value.trim() : '', endedAt: new Date().toISOString() });
    state.focusLogs = state.focusLogs.slice(0, 30);
    recordGoal('focus', seconds);
    renderFocusLogs();
  }
  function openFocus() {
    ensureDaily();
    renderHomeProgress();
    renderFocusLogs();
    renderAvatars();
    openOv('rm-focus-ov');
    updateTimerUI();
  }
  function currentElapsed() {
    return timer.running && timer.mode === 'stopwatch' ? (Date.now() - timer.startedAt) / 1000 : timer.elapsed;
  }
  function updateTimerUI() {
    const stopwatch = timer.mode === 'stopwatch';
    const secs = Math.max(0, stopwatch ? Math.floor(currentElapsed()) : Math.ceil(timer.remaining));
    const h = Math.floor(secs / 3600);
    const m = String(Math.floor(secs / 60) % 60).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    const text = $('rm-timer-text');
    if (text) text.textContent = h ? String(h).padStart(2, '0') + ':' + m + ':' + s : m + ':' + s;
    const prog = stopwatch ? (secs % 60) / 60 * 100 : timer.duration ? (1 - timer.remaining / timer.duration) * 100 : 0;
    const ring = $('rm-ring');
    if (ring) ring.style.setProperty('--progress', prog + '%');
    Array.prototype.forEach.call(document.querySelectorAll('#rm-tmode .rm-tmode-btn'), (b) => {
      b.classList.toggle('active', b.dataset.tmode === timer.mode);
    });
    const presets = $('rm-presets');
    if (presets) presets.hidden = stopwatch;
    const stateEl = $('rm-timer-state');
    const startBtn = $('rm-timer-start');
    const endBtn = $('rm-timer-end');
    const comp = $('rm-companion');
    const rewardEl = $('rm-reward');
    const taskEl = $('rm-task');
    const taskTxt = taskEl ? taskEl.value.trim() : '';
    if (stopwatch) {
      if (stateEl) stateEl.textContent = timer.running ? (taskTxt || pn() + '正在安静陪着你') : timer.elapsed > 0 ? '正向计时已暂停' : '从 00:00 开始，一起度过多久都可以';
      if (startBtn) startBtn.textContent = timer.running ? '暂停一下' : timer.elapsed > 0 ? '继续正向计时' : '开始正向计时';
      if (endBtn) endBtn.hidden = !timer.running && timer.elapsed === 0;
      if (comp) comp.textContent = timer.running ? '“不用看终点，我们在一起的时间一直都在增加。”' : '“今天想待多久，都由你决定。”';
      if (rewardEl) rewardEl.textContent = '正向计时由你手动结束 · 关闭窗口不会停止计时';
    } else {
      if (stateEl) stateEl.textContent = timer.running ? (taskTxt || pn() + '正在安静陪着你') : timer.remaining === 0 ? '这段时光，谢谢你们一起完成' : timer.remaining < timer.duration ? '计时已暂停' : '准备好就开始吧';
      if (startBtn) startBtn.textContent = timer.running ? '暂停一下' : timer.remaining < timer.duration && timer.remaining > 0 ? '继续一起专注' : timer.remaining === 0 ? '再开始一次' : '开始一起专注';
      if (endBtn) endBtn.hidden = !timer.running && timer.remaining === timer.duration;
      if (comp) comp.textContent = timer.running ? '“我在呢。你专心做自己的事，不用着急。”' : timer.remaining === 0 ? '“辛苦啦，和我一起看看房间吧。”' : '“去忙吧，我会在这里等你。”';
      if (rewardEl) rewardEl.textContent = '完成一次专注可获得 ' + Math.round(timer.duration / 60 * 3.2) + ' 梦境币 · 关闭窗口不会停止计时';
    }
  }
  function finishCountdown() {
    clearInterval(timer.interval);
    timer.running = false;
    timer.remaining = 0;
    const reward = Math.round(timer.duration / 60 * 3.2);
    state.coins += reward;
    recordFocus('countdown', timer.duration, reward);
    const outfit = maybeAutoChange();
    const acts = maybeAutoDecorate();
    renderRoom();
    renderWardrobe();
    saveNow();
    const changes = [outfit ? '换上了「' + outfit.name + '」' : ''].concat(acts).filter(Boolean);
    toast('专注完成！获得 ' + reward + ' 梦境币' + (changes.length ? '；' + pn() + changes.join('、') : ''));
    if (changes.length) showPartnerSpeech('“我' + changes.join('、') + '，要一起看看吗？”');
    vib([20, 60, 20]);
  }
  function tickTimer() {
    if (timer.mode === 'stopwatch') { updateTimerUI(); return; }
    timer.remaining = Math.max(0, (timer.endAt - Date.now()) / 1000);
    if (timer.remaining <= 0) { finishCountdown(); return; }
    updateTimerUI();
  }
  function startPauseTimer() {
    if (timer.mode === 'stopwatch') {
      if (timer.running) {
        timer.elapsed = currentElapsed();
        timer.running = false;
        clearInterval(timer.interval);
      } else {
        timer.startedAt = Date.now() - timer.elapsed * 1000;
        timer.running = true;
        timer.interval = setInterval(tickTimer, 250);
        toast('正向陪伴已开始，想待多久都可以');
      }
      updateTimerUI();
      return;
    }
    if (timer.remaining === 0) timer.remaining = timer.duration;
    if (timer.running) {
      timer.remaining = Math.max(0, (timer.endAt - Date.now()) / 1000);
      timer.running = false;
      clearInterval(timer.interval);
    } else {
      timer.running = true;
      timer.endAt = Date.now() + timer.remaining * 1000;
      timer.interval = setInterval(tickTimer, 250);
      toast('陪伴计时已开始，' + pn() + '会安静等你');
    }
    updateTimerUI();
  }
  function endTimer() {
    const finalSecs = timer.mode === 'stopwatch' ? Math.floor(currentElapsed()) : 0;
    if (timer.mode === 'stopwatch' && finalSecs) recordFocus('stopwatch', finalSecs, 0);
    clearInterval(timer.interval);
    timer.running = false;
    timer.remaining = timer.duration;
    timer.elapsed = 0;
    updateTimerUI();
    saveNow();
    toast(timer.mode === 'stopwatch' && finalSecs
      ? '正向陪伴已结束，这次一起度过了 ' + Math.floor(finalSecs / 60) + ' 分 ' + (finalSecs % 60) + ' 秒'
      : '已结束本次计时');
  }

  // ---- 感应（梦角当前状态 + 互动） ----
  function renderSense() {
    const a = actors.partner;
    const moving = a.x !== a.tx || a.y !== a.ty;
    const title = $('rm-sense-title');
    const desc = $('rm-sense-desc');
    if (title) title.textContent = a.faint ? '……这里好像有人' : pn() + ' 正在' + (moving ? '走动着' : actLabel(a.act));
    if (desc) {
      const near = Math.abs(a.x - actors.me.x) + Math.abs(a.y - actors.me.y) <= 2;
      desc.textContent = (near ? '就在你身边不远的地方。' : '在房间另一头，但一直都在。') + '房间里的空气很安静。';
    }
  }
  function senseAct(kind) {
    const a = actors.partner;
    let line = '';
    if (kind === 'near') {
      a.faint = false;
      a.tx = Math.max(0, Math.min(ACT_COLS - 1, actors.me.x + (actors.me.x > 2 ? -1 : 1)));
      a.ty = Math.max(0, Math.min(ACT_ROWS - 1, actors.me.y + (Math.random() < .5 ? -1 : 1)));
      a.nextAt = Date.now() + ri(20000, 40000);
      line = '“' + '过来了？再近一点也可以。' + '”';
      renderAvatarPositions();
    } else if (kind === 'beside') {
      line = '“坐吧。这里留给你了。”';
    } else if (kind === 'look') {
      line = a.faint ? '“……（好像有什么在看回来）”' : '“……被你看到了。”';
    } else {
      a.faint = false;
      line = '“嗯。来了。今天也一起待着吧。”';
      renderAvatarPositions();
    }
    const out = $('rm-sense-line');
    if (out) out.textContent = line;
    showPartnerSpeech(line);
    recordGoal('interact');
    renderSense();
    saveState();
    vib(12);
  }

  // ---- 信息 ----
  function openInfo() {
    const comfort = comfortOf();
    const invN = Object.keys(state.owned).reduce((n, k) => n + (state.owned[k] || 0), 0);
    const body = $('rm-info-body');
    if (body) {
      body.textContent = '🏡 小屋心动值：' + comfort + ' / 100\n'
        + '摆着的家具：' + state.placed.length + ' 件 · 已拥有 ' + invN + ' 款\n'
        + '梦境币：🪙 ' + formatCoins(state.coins) + '\n'
        + '房间：' + Object.keys(roomCatalog).map((k) => roomCatalog[k].map).join(' / ') + '（各自保存布置）\n\n'
        + '点地面你就走过去，拖家具调整位置，点梦角可以说说话。\n'
        + '衣柜只用聊天头像配一条服饰带，不画人物形象。\n'
        + '陪伴模式里的倒计时关掉窗口也会继续走。\n\n'
        + '这不是一个任务游戏。想进来的时候进来看看，\n摸摸植物，看看窗外，坐一会儿，就好了。';
    }
    openOv('rm-info-ov');
  }

  // ---- 场景交互（选中 / 拖动 / 走路 / 点头像） ----
  let drag = null;
  let suppressClick = false;
  function roomPoint(evt, svg) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    return pt.matrixTransform(ctm.inverse());
  }
  function endDrag() {
    if (!drag) return;
    const done = drag;
    drag = null;
    // 只有真的拖动过才重绘/记撤销：单纯点选家具若在这里重建家具层，
    // 指针下的节点被替换会吞掉这次 click，下一拍点地面就白点一次。
    if (!done.moved) return;
    pushHistory(done.before);
    recordGoal('decorate');
    renderRoom();
    saveNow();
    setSuppress();
  }
  function setSuppress() {
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 380);
  }
  function bindScene(svg) {
    if (!svg) return;
    svg.addEventListener('pointerdown', (evt) => {
      const g = evt.target.closest ? evt.target.closest('[data-instance]') : null;
      if (!g) return;
      const obj = state.placed.filter((o) => o.uid === g.getAttribute('data-instance'))[0];
      if (!obj) return;
      evt.preventDefault();
      state.selected = obj.uid;
      renderSelection();
      renderFurniture('rmFurnLayer', 'iso');
      renderFurniture('rmFlatFurnLayer', 'flat');
      const view = svg.id === 'flatRoomSvg' ? 'flat' : 'iso';
      const p = roomPoint(evt, svg);
      const pos = viewPosition(obj, view);
      const node = svg.querySelector('[data-instance="' + obj.uid + '"]');
      if (node) node.style.cursor = 'grabbing';
      drag = { uid: obj.uid, dx: p.x - pos.x, dy: p.y - pos.y, view: view, moved: false, before: snapshot(), node: node };
      try { svg.setPointerCapture(evt.pointerId); } catch (e) {}
    });
    svg.addEventListener('pointermove', (evt) => {
      if (!drag) return;
      const obj = state.placed.filter((o) => o.uid === drag.uid)[0];
      if (!obj) return;
      if (evt.cancelable) evt.preventDefault();
      const p = roomPoint(evt, svg);
      const pos = isoPosition(p.x - drag.dx, p.y - drag.dy, drag.view);
      obj.x = Math.max(205, Math.min(895, pos.x));
      obj.y = Math.max(440, Math.min(640, pos.y));
      drag.moved = true;
      Array.prototype.forEach.call(document.querySelectorAll('[data-instance="' + obj.uid + '"]'), (g) => {
        const v = g.closest('svg').id === 'flatRoomSvg' ? 'flat' : 'iso';
        const next = viewPosition(obj, v);
        g.setAttribute('transform', 'translate(' + next.x + ' ' + next.y + ')' + (v === 'flat' ? ' scale(.9)' : ''));
      });
    });
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);
    svg.addEventListener('click', (evt) => {
      if (suppressClick) { suppressClick = false; return; }
      const av = evt.target.closest ? evt.target.closest('[data-avatar]') : null;
      if (av) {
        if (av.getAttribute('data-avatar') === 'partner') talkToPartner();
        else openWardrobe('me');
        return;
      }
      if (evt.target.closest && evt.target.closest('[data-instance]')) return;
      const p = roomPoint(evt, svg);
      const cell = cellFromPoint(p.x, p.y, svg.id === 'flatRoomSvg' ? 'flat' : 'iso');
      const me = actors.me;
      const dir = cell.x < me.x ? '左' : cell.x > me.x ? '右' : '前';
      if (moveUserAvatarTo(cell)) toast('你往' + dir + '边走了过去');
    });
  }
  function openWardrobe(person) {
    who = person === 'partner' ? 'partner' : 'me';
    const trial = $('rm-trial');
    if (trial) trial.textContent = '';
    renderWardrobe();
    openOv('rm-wardrobe-ov');
  }

  // ---- 文件头像上传（FileReader + canvas 压缩后写回聊天头像键） ----
  function handleAvatarFile(file, target) {
    if (!file) return;
    if (!/^image\//.test(file.type) || file.size > 10 * 1024 * 1024) { toast('请选择 10MB 以内的图片'); return; }
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 256;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fffaf7';
          ctx.fillRect(0, 0, 256, 256);
          const size = Math.min(img.width, img.height) || 256;
          ctx.drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 256, 256);
          const data = canvas.toDataURL('image/jpeg', .88);
          rawSet(target === 'me' ? 'cs-avatar-user' : 'cs-avatar-partner', data);
          renderRoom();
          renderWardrobe();
          toast('聊天头像已更换');
        } catch (e) { toast('这张图片处理失败了，换一张试试'); }
      };
      img.onerror = function () { toast('这张图片打不开，换一张试试'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  // ---- 事件接线 ----
  function on(id, type, fn) {
    const el = $(id);
    if (el) el.addEventListener(type, fn);
  }
  function guardEditing() {
    try { return Array.prototype.some.call(document.querySelectorAll('.app-grid'), (g) => g.classList.contains('editing')); } catch (e) { return false; }
  }
  function bindOverlayClose(ovId, btnId) {
    const ov = $(ovId);
    if (ov) ov.addEventListener('click', (e) => { if (e.target === ov) ov.hidden = true; });
    const btn = $(btnId);
    if (btn) btn.addEventListener('click', () => { if (ov) ov.hidden = true; });
  }
  function bindAll() {
    // 场景 / 选中
    bindScene($('roomSvg'));
    bindScene($('flatRoomSvg'));
    on('rm-undo-btn', 'click', undoChange);
    on('rm-map-btn', 'click', () => { renderThemes(); renderSwatches(); renderPlan(); openOv('rm-map-ov'); });
    on('rm-map-tool', 'click', () => { renderThemes(); renderPlan(); openOv('rm-map-ov'); });
    bindOverlayClose('rm-shop-ov', 'rm-shop-close');
    bindOverlayClose('rm-wardrobe-ov', 'rm-wardrobe-close');
    bindOverlayClose('rm-map-ov', 'rm-map-close');
    bindOverlayClose('rm-deco-ov', 'rm-deco-close');
    bindOverlayClose('rm-focus-ov', 'rm-focus-close');
    bindOverlayClose('rm-sense-ov', 'rm-sense-close');
    bindOverlayClose('rm-info-ov', 'rm-info-close');
    on('rm-info-ok', 'click', () => closeOv('rm-info-ov'));

    // 视角
    const vs = $('rm-view-switch');
    if (vs) vs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      if (state.view === btn.dataset.view) return;
      state.view = btn.dataset.view;
      state.selected = null;
      renderRoom();
      saveNow();
      toast(state.view === 'flat' ? '已切换到横屏平面房间，家具位置同步保留' : '已切换到 3D 立体房间');
    });

    // 选中条
    on('rm-use-btn', 'click', useSelected);
    on('rm-color-btn', 'click', () => {
      const obj = state.placed.filter((o) => o.uid === state.selected)[0];
      if (!obj) return;
      const item = getItem(obj.id);
      const before = snapshot();
      obj.color = ((obj.color || 0) + 1) % item.colors.length;
      pushHistory(before);
      recordGoal('decorate');
      renderRoom();
      saveNow();
      vib(10);
    });
    on('rm-store-btn', 'click', () => {
      const obj = state.placed.filter((o) => o.uid === state.selected)[0];
      if (!obj) return;
      const before = snapshot();
      state.placed = state.placed.filter((o) => o.uid !== state.selected);
      state.owned[obj.id] = 1;
      pushHistory(before);
      state.selected = null;
      toast('「' + getItem(obj.id).name + '」已收回仓库，可随时再摆出来');
      renderRoom();
      renderShop();
      saveNow();
    });
    on('rm-done-btn', 'click', () => selectObject(null));
    on('room-status', 'click', () => { renderSense(); openOv('rm-sense-ov'); });

    // 工具条
    on('room-btn-inv', 'click', () => { renderShop(); openOv('rm-shop-ov'); const g = $('rm-shop-grid'); if (g) g.scrollTop = 0; });
    on('rm-wardrobe-btn', 'click', () => openWardrobe('me'));
    on('rm-focus-btn', 'click', openFocus);
    on('rm-wish-btn', 'click', () => {
      const el = $('rm-wish');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('今日小心愿：互动 / 布置 / 陪伴，完成就能领取小礼物');
    });
    on('room-btn-sense', 'click', () => { renderSense(); openOv('rm-sense-ov'); });
    on('room-btn-deco', 'click', () => { renderSwatches(); renderThemes(); openOv('rm-deco-ov'); });
    on('rm-info-btn', 'click', openInfo);
    on('rm-full-btn', 'click', toggleImmersive);
    on('rm-full-exit', 'click', () => {
      // 手动退出后把偏好固定成 off，横过来也不会再自动铺满
      state.immersivePref = 'off';
      setImmersive(false, false);
      toast('已回到竖屏布局');
      saveNow();
    });
    on('rm-hug-btn', 'click', hugPartner);
    on('rm-ambience-btn', 'click', openAmbience);
    on('rm-visitor-tool', 'click', openVisitor);
    on('rm-visitor', 'click', openVisitor);
    on('rm-achieve-btn', 'click', () => { renderAchievements(); openOv('rm-achieve-ov'); });
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('orientationchange', () => setTimeout(onViewportChange, 250));

    // 氛围：时段 / 天气
    bindOverlayClose('rm-ambience-ov', 'rm-ambience-close');
    const timeChips = $('rm-time-chips');
    if (timeChips) timeChips.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-time]');
      if (!chip) return;
      state.ambience.time = chip.dataset.time;
      renderAmbience();
      saveNow();
      toast('房间时段：' + periodShort[activePeriod()] + (state.ambience.time === 'auto' ? '（跟随真实时间）' : ''));
    });
    const weatherChips = $('rm-weather-chips');
    if (weatherChips) weatherChips.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-weather]');
      if (!chip) return;
      state.ambience.weather = chip.dataset.weather;
      renderAmbience();
      saveNow();
      toast('窗外天气：' + weatherLabels[chip.dataset.weather]);
    });

    // 门口访客
    bindOverlayClose('rm-visitor-ov', 'rm-visitor-close');
    on('rm-visitor-choices', 'click', (e) => {
      const btn = e.target.closest('[data-choice]');
      if (btn) takeVisitorChoice(Number(btn.dataset.choice));
    });
    on('rm-visitor-toggle', 'click', toggleVisitorOff);

    // 成就
    bindOverlayClose('rm-achieve-ov', 'rm-achieve-close');
    on('rm-ach-grid', 'click', (e) => {
      const btn = e.target.closest('[data-achieve]');
      if (btn) claimAchievement(btn.dataset.achieve);
    });

    // 商场
    on('rm-shop-search', 'input', (e) => { shopQuery = e.target.value; renderShop(); });
    on('rm-shop-inv', 'click', () => { inventoryOnly = !inventoryOnly; renderShop(); });
    const cats = $('rm-shop-cats');
    if (cats) cats.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      state.category = btn.dataset.cat;
      renderShop();
    });
    const grid = $('rm-shop-grid');
    if (grid) grid.addEventListener('click', (e) => {
      const clear = e.target.closest('[data-clear-shop]');
      if (clear) {
        shopQuery = '';
        inventoryOnly = false;
        state.category = 'all';
        const input = $('rm-shop-search');
        if (input) input.value = '';
        renderShop();
        return;
      }
      const buy = e.target.closest('[data-buy]');
      if (buy) buyOrPlace(buy.dataset.buy);
    });

    // 衣柜
    const wt = $('rm-who-tabs');
    if (wt) wt.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-person]');
      if (!btn) return;
      who = btn.dataset.person;
      renderWardrobe();
    });
    const wc = $('rm-wcats');
    if (wc) wc.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      wcat = btn.dataset.cat;
      renderWardrobe();
    });
    const outfits = $('rm-outfits');
    if (outfits) outfits.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-outfit], [data-part]');
      if (!btn) return;
      if (btn.dataset.outfit) {
        const found = outfitCatalog.filter((o) => o.id === btn.dataset.outfit)[0];
        if (!found) return;
        state.outfits[who] = found.id;
        state.lookParts[who] = clone(found.parts);
      } else {
        const parts = state.lookParts[who] || clone(defaultState.lookParts.me);
        parts[wcat] = btn.dataset.part;
        state.lookParts[who] = parts;
        state.outfits[who] = 'custom';
      }
      renderRoom();
      renderWardrobe();
      saveNow();
      vib(10);
    });
    on('rm-random-outfit', 'click', () => {
      const o = randomOutfit(who);
      renderRoom();
      renderWardrobe();
      saveNow();
      toast('随机搭到了「' + o.name + '」');
    });
    on('rm-dress-done', 'click', () => {
      closeOv('rm-wardrobe-ov');
      toast((who === 'me' ? '你' : pn()) + '已换上「' + getOutfit(who).name + '」');
    });
    on('rm-match-look', 'click', () => {
      const other = who === 'me' ? 'partner' : 'me';
      state.outfits[other] = state.outfits[who];
      state.lookParts[other] = clone(state.lookParts[who]);
      renderRoom();
      saveNow();
      toast('已让' + (other === 'me' ? '你' : pn()) + '穿上同款，两个人整整齐齐');
    });
    const slots = $('rm-look-slots');
    if (slots) slots.addEventListener('click', (e) => {
      const saveBtn = e.target.closest('[data-save-look]');
      const loadBtn = e.target.closest('[data-load-look]');
      if (saveBtn) {
        const i = Number(saveBtn.dataset.saveLook);
        state.savedLooks[i] = { name: getOutfit(who).name, outfit: state.outfits[who], parts: clone(state.lookParts[who]) };
        renderLookSlots();
        saveNow();
        toast('已把' + (who === 'me' ? '你的' : pn() + '的') + '当前搭配收藏到槽位 ' + (i + 1));
        return;
      }
      if (!loadBtn) return;
      const i = Number(loadBtn.dataset.loadLook);
      const look = state.savedLooks[i];
      if (!look) { toast('这个槽位还是空的，点右侧「存当前」收藏搭配'); return; }
      state.outfits[who] = look.outfit;
      state.lookParts[who] = clone(look.parts);
      renderRoom();
      renderWardrobe();
      saveNow();
      toast((who === 'me' ? '你' : pn()) + '已穿上收藏搭配「' + look.name + '」');
    });
    on('rm-chance', 'input', (e) => {
      state.changeChance = tone(e.target.value, 35, 0, 100);
      const v = $('rm-chance-val');
      if (v) v.textContent = state.changeChance + '%';
      saveState();
    });
    ['move', 'recolor', 'renovate'].forEach((k) => {
      const input = $('rm-beh-' + k);
      if (!input) return;
      input.addEventListener('input', () => {
        state.behaviorChances[k] = tone(input.value, 0, 0, 100);
        const out = $('rm-beh-' + k + '-val');
        if (out) out.textContent = state.behaviorChances[k] + '%';
        saveState();
      });
    });
    on('rm-try-chance', 'click', () => {
      const o = maybeAutoChange();
      const out = $('rm-trial');
      if (out) out.textContent = o ? '这次触发成功，梦角换上了「' + o.name + '」' : '这次没有触发，梦角保留现在的搭配';
      if (o) { renderRoom(); renderWardrobe(); saveNow(); }
    });
    on('rm-try-beh', 'click', () => {
      const acts = maybeAutoDecorate();
      const out = $('rm-trial');
      if (out) out.textContent = acts.length ? pn() + acts.join('、') : '这次梦角想保持房间现在的样子';
      if (acts.length) { renderRoom(); renderWardrobe(); saveNow(); }
    });
    on('rm-upload-btn', 'click', () => { const f = $('rm-avatar-file'); if (f) f.click(); });
    const fileEl = $('rm-avatar-file');
    if (fileEl) fileEl.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      handleAvatarFile(f, who);
      e.target.value = '';
    });

    // 地图 / 主题 / 装修色板
    const plan = $('rm-plan');
    if (plan) plan.addEventListener('click', (e) => {
      const g = e.target.closest('[data-room]');
      if (g) switchRoom(g.dataset.room);
    });
    ['rm-themes', 'rm-deco-themes'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-theme]');
        if (btn) applyTheme(btn.dataset.theme);
      });
    });
    ['rm-wall-swatches', 'rm-floor-swatches'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-wall], [data-floor]');
        if (!btn) return;
        const before = snapshot();
        if (btn.dataset.wall !== undefined) state.wallColor = Number(btn.dataset.wall);
        else state.floorColor = Number(btn.dataset.floor);
        pushHistory(before);
        recordGoal('decorate');
        renderRoom();
        renderSwatches();
        saveNow();
        vib(10);
      });
    });

    // 陪伴模式
    const tm = $('rm-tmode');
    if (tm) tm.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tmode]');
      if (!btn || btn.dataset.tmode === timer.mode) return;
      const busy = timer.running || (timer.mode === 'countdown' ? timer.remaining < timer.duration && timer.remaining > 0 : timer.elapsed > 0);
      if (busy) { toast('先结束当前计时，再切换另一种陪伴方式'); return; }
      timer.mode = btn.dataset.tmode;
      updateTimerUI();
    });
    const presets = $('rm-presets');
    if (presets) presets.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-min]');
      if (!btn) return;
      if (timer.running) { toast('专注进行中，先结束当前计时再更换时长'); return; }
      Array.prototype.forEach.call(document.querySelectorAll('#rm-presets .rm-preset'), (b) => b.classList.remove('active'));
      btn.classList.add('active');
      timer.duration = timer.remaining = Number(btn.dataset.min) * 60;
      updateTimerUI();
    });
    on('rm-timer-start', 'click', startPauseTimer);
    on('rm-timer-end', 'click', endTimer);
    on('rm-task', 'input', updateTimerUI);

    // 感应面板
    const sa = $('rm-sense-acts');
    if (sa) sa.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (btn) senseAct(btn.dataset.act);
    });

    // 每日心愿领取
    const goals = $('rm-goals');
    if (goals) goals.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-claim]');
      if (!btn) return;
      const id = btn.getAttribute('data-claim');
      const goal = goalCatalog[id];
      ensureDaily();
      const val = id === 'focus' ? state.daily.progress.focusSeconds : state.daily.progress[id];
      if (!goal || val < goal.target || state.daily.claimed[id]) return;
      state.daily.claimed[id] = true;
      state.coins += goal.reward;
      renderHomeProgress();
      saveNow();
      toast('小心愿完成，收到 ' + goal.reward + ' 梦境币');
      vib(15);
    });

    // 键盘：Esc 先收浮层，再退出铺满
    document.addEventListener('keydown', (e) => {
      if (page.hidden) return;
      if (e.key !== 'Escape') return;
      if (closeTopOv()) return;
      if (immersive) { exitImmersive(); return; }
      selectObject(null);
    });

    // 入口：返回 / 桌面图标 / 聊天更多功能
    const back = $('room-back');
    if (back) back.addEventListener('click', (e) => {
      e.stopPropagation();
      if (immersive) { exitImmersive(); return; }
      closeRoom(window.__roomFrom === 'chat');
      window.__roomFrom = '';
    });
    const icon = document.querySelector('.app[data-app="room"]');
    if (icon) icon.addEventListener('click', (e) => {
      if (guardEditing()) return;
      e.stopPropagation();
      window.__roomFrom = '';
      openRoom();
    });
    const moreBtn = $('more-room');
    if (moreBtn) moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const mp = $('chat-more-panel');
      if (mp) mp.hidden = true;
      window.__roomFrom = 'chat';
      openRoom();
    });

    // 切后台 / 回前台 / 切联系人
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !page.hidden) { renderRoom(); renderFocusLogs(); }
    });
    document.addEventListener('contact-switched', () => {
      state = loadState();
      undoStack.length = 0;
      ensureDaily();
      applyRoomData(state.rooms[state.roomId] || defaultRooms()[state.roomId]);
      resetAvatarActors();
      closeAllOv();
      currentGuest = null;
      const vb = $('rm-visitor');
      if (vb) { vb.hidden = true; vb.classList.remove('show'); }
      if (!page.hidden) {
        renderRoom();
        renderShop();
        renderWardrobe();
        renderFocusLogs();
        syncAutoImmersive();
        scheduleVisitor();
      }
      renderUndo();
    });
  }

  // ---- 打开 / 关闭 ----
  function introLine() {
    const pool = isNight()
      ? ['“夜深了。灯留着也行。”', '“还不睡吗？那就再待一会儿。”', '“外面很安静，屋里是暖的。”']
      : ['“你来了。”', '“欢迎回来。”', '“今天也一起待着吧。”'];
    return rnd(pool);
  }
  // ---- 横屏铺满（沉浸模式）----
  // auto：手机横过来（矮视口）就自动铺满；on / off：用户手动开关后固定。
  // 只用页内 fixed 铺满，不请求原生全屏——原生全屏会把房间外的 UI 与底部 dock 一起藏掉。
  let immersive = false;
  function isShortLandscape() { return window.innerHeight <= 560 && window.innerWidth > window.innerHeight; }
  function syncImmersiveOrientation() {
    const scene = $('room-scene');
    if (!scene) return;
    // 竖屏视口（系统没跟着转/锁横屏失败）时，整间屋旋转 90° 铺满，避免中间一小条
    scene.classList.toggle('rm-portrait-rot', immersive && window.innerHeight > window.innerWidth);
  }
  function setImmersive(on, silent) {
    const scene = $('room-scene');
    if (!scene || on === immersive) return;
    immersive = on;
    page.classList.toggle('immersive', on);
    scene.classList.toggle('rm-immersive', on);
    const exitBtn = $('rm-full-exit');
    if (exitBtn) exitBtn.hidden = !on;
    if (on) {
      if (state.view !== 'flat') state.view = 'flat';
      state.selected = null;
    }
    renderRoom();
    syncImmersiveOrientation();
    if (on) {
      // 不走原生 Fullscreen API：浏览器原生全屏只渲染房间那一块，底部工具条会整条消失。
      // 这里用页内 fixed 铺满（.rm-scene.rm-immersive + #page-room.immersive），UI 与 dock 都在。
      if (!silent) toast('小屋铺满整屏，底部是小工具条；右上角可退出');
    } else {
      if (!silent) {
        try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) {}
        try { if (window.screen && screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
      }
    }
  }
  function enterImmersive() { setImmersive(true, false); }
  function exitImmersive() { setImmersive(false, false); }
  function toggleImmersive() {
    const turningOn = !immersive;
    state.immersivePref = turningOn ? 'on' : 'off';
    setImmersive(turningOn, false);
    if (!turningOn) toast('已回到竖屏布局');
    saveNow();
  }
  function syncAutoImmersive() {
    if (state.immersivePref === 'on') setImmersive(true, true);
    else if (state.immersivePref === 'off') setImmersive(false, true);
    else setImmersive(isShortLandscape(), true);
  }
  function onViewportChange() {
    syncImmersiveOrientation();
    if (!page.hidden) syncAutoImmersive();
  }

  function openRoom() {
    state = loadState();
    undoStack.length = 0;
    ensureDaily();
    applyRoomData(state.rooms[state.roomId] || defaultRooms()[state.roomId]);
    resetAvatarActors();
    closeAllOv();
    document.querySelectorAll('.page').forEach((p) => { p.hidden = true; });
    page.hidden = false;
    const sc = $('rm-scroll');
    if (sc) sc.scrollTop = 0;
    renderRoom();
    renderShop();
    renderWardrobe();
    renderThemes();
    renderSwatches();
    renderFocusLogs();
    updateTimerUI();
    renderAchievements();
    syncAutoImmersive();
    scheduleVisitor();
    saveNow();
    setTimeout(() => { if (!page.hidden) showPartnerSpeech(introLine()); }, 520);
  }
  function closeRoom(toChat) {
    saveNow();
    exitImmersive();
    closeAllOv();
    page.hidden = true;
    document.querySelectorAll('.page').forEach((p) => { p.hidden = true; });
    const target = $(toChat ? 'page-chat' : 'page-phone');
    if (target) target.hidden = false;
  }

  function boot() {
    state = loadState();
    ensureDaily();
    applyRoomData(state.rooms[state.roomId] || defaultRooms()[state.roomId]);
    renderRoom();
    renderShop();
    renderWardrobe();
    renderThemes();
    renderSwatches();
    renderFocusLogs();
    updateTimerUI();
    bindAll();
    setInterval(tickAvatars, 1000);
    scheduleVisitor();
    window.openRoom = openRoom;
    window.closeRoom = closeRoom;
    window.__roomState = function () {
      const out = clone(state);
      out.selected = null;
      out.actors = { me: clone(actors.me), partner: clone(actors.partner) };
      out.timer = { mode: timer.mode, running: timer.running, remaining: timer.remaining, duration: timer.duration };
      return out;
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
