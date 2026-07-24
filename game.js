/* =========================================================
   植物大戰殭屍：可融合版 — 遊戲邏輯
   純 HTML / CSS / JavaScript 實作，無外部依賴
   ========================================================= */
(function () {
"use strict";

/* ============================================================
   0. 基礎常數
   ============================================================ */
const COLS = 9;
const ROWS = 5;
const CELL = 64; // 邏輯像素（實際顯示會依視窗縮放）

/* ============================================================
   1. 資料表：植物 / 殭屍 / 融合配方 / 關卡
   ============================================================ */

const PLANTS = {
  sunflower: {
    key: "sunflower", name: "向日葵", icon: "🌻", cost: 50, hp: 100,
    kind: "producer", sunAmount: 25, sunInterval: 9000,
    desc: "定時產生陽光，經濟核心。"
  },
  peashooter: {
    key: "peashooter", name: "豌豆射手", icon: "🌱", cost: 100, hp: 100,
    kind: "shooter", dmg: 20, cooldown: 1500, range: COLS, projectile: "pea",
    desc: "朝同排殭屍發射豌豆。"
  },
  wallnut: {
    key: "wallnut", name: "堅果牆", icon: "🌰", cost: 50, hp: 400,
    kind: "wall",
    desc: "高血量，阻擋殭屍前進。"
  },
  snowpea: {
    key: "snowpea", name: "寒冰射手", icon: "🥶", cost: 175, hp: 100,
    kind: "shooter", dmg: 18, cooldown: 1500, range: COLS, projectile: "ice", slow: 0.5, slowTime: 3000,
    desc: "發射冰凍豌豆，命中會減速殭屍。"
  },
  repeater: {
    key: "repeater", name: "雙發射手", icon: "🌿", cost: 200, hp: 100,
    kind: "shooter", dmg: 20, cooldown: 1500, range: COLS, projectile: "pea", burst: 2, burstGap: 180,
    desc: "一次發射兩發豌豆，輸出加倍。"
  },
  torchwood: {
    key: "torchwood", name: "火炬樹樁", icon: "🔥", cost: 150, hp: 100,
    kind: "torch",
    desc: "讓通過的豌豆變成火焰豌豆，傷害加倍。"
  },
  spikeweed: {
    key: "spikeweed", name: "地刺", icon: "🌵", cost: 100, hp: 999,
    kind: "ground", dmg: 6, tick: 1000,
    desc: "殭屍經過時持續受到傷害，無法被啃食。"
  },
  cherrybomb: {
    key: "cherrybomb", name: "櫻桃炸彈", icon: "🍒", cost: 150, hp: 999,
    kind: "bomb", dmg: 220, fuse: 900, radius: 1,
    desc: "引爆後對 3x3 範圍造成大量傷害，使用一次即消失。"
  },
  chomper: {
    key: "chomper", name: "大嘴花", icon: "🪴", cost: 150, hp: 150,
    kind: "melee", dmg: 60, cooldown: 1200,
    desc: "近身反擊攻擊它的殭屍，傷害很高。"
  },
  squash: {
    key: "squash", name: "窩瓜", icon: "🎃", cost: 50, hp: 100,
    kind: "squash", dmg: 300, range: 1.6,
    desc: "壓扁範圍內的殭屍，使用一次後消失。"
  }
};

const FUSIONS = [
  { a: "peashooter", b: "torchwood", result: "firepea" },
  { a: "snowpea", b: "repeater", result: "frostrepeater" },
  { a: "wallnut", b: "spikeweed", result: "spikenut" },
  { a: "sunflower", b: "peashooter", result: "sunshooter" },
  { a: "cherrybomb", b: "spikeweed", result: "minecherry" },
  { a: "chomper", b: "wallnut", result: "ironchomper" },
  { a: "squash", b: "repeater", result: "bouncesquash" },
  { a: "snowpea", b: "torchwood", result: "steamshooter" }
];

const FUSED_PLANTS = {
  firepea: {
    key: "firepea", name: "火焰豌豆射手", icon: "🌶️", cost: 200, hp: 120,
    kind: "shooter", dmg: 40, cooldown: 1400, range: COLS, projectile: "fire",
    fused: true, recipe: "豌豆射手 + 火炬樹樁",
    desc: "每發皆為火焰豌豆，傷害為原本的兩倍。"
  },
  frostrepeater: {
    key: "frostrepeater", name: "冰霜雙發射手", icon: "🧊", cost: 300, hp: 120,
    kind: "shooter", dmg: 20, cooldown: 1400, range: COLS, projectile: "ice",
    burst: 2, burstGap: 160, slow: 0.5, slowTime: 3000,
    fused: true, recipe: "寒冰射手 + 雙發射手",
    desc: "連發兩枚冰凍豌豆，大幅降低殭屍速度。"
  },
  spikenut: {
    key: "spikenut", name: "尖刺堅果", icon: "🦔", cost: 175, hp: 500,
    kind: "wallground", dmg: 8, tick: 900,
    fused: true, recipe: "堅果牆 + 地刺",
    desc: "堅固牆壁，殭屍攻擊時會被反傷。"
  },
  sunshooter: {
    key: "sunshooter", name: "陽光射手", icon: "🌞", cost: 200, hp: 110,
    kind: "sunshooter", dmg: 18, cooldown: 1700, range: COLS, projectile: "pea",
    sunAmount: 15, sunInterval: 12000,
    fused: true, recipe: "向日葵 + 豌豆射手",
    desc: "邊產陽光邊射擊，經濟與輸出兼具。"
  },
  minecherry: {
    key: "minecherry", name: "地雷櫻桃", icon: "💣", cost: 250, hp: 999,
    kind: "bomb", dmg: 260, fuse: 700, radius: 1, repeatable: true, cooldownAfter: 6000,
    fused: true, recipe: "櫻桃炸彈 + 地刺",
    desc: "可重複引爆的爆裂陷阱，冷卻後可再次啟動。"
  },
  ironchomper: {
    key: "ironchomper", name: "鐵嘴堅果花", icon: "🥩", cost: 250, hp: 400,
    kind: "melee", dmg: 90, cooldown: 1100,
    fused: true, recipe: "大嘴花 + 堅果牆",
    desc: "血量更厚實的大嘴花，適合長期防守。"
  },
  bouncesquash: {
    key: "bouncesquash", name: "彈跳雙發窩瓜", icon: "🐸", cost: 220, hp: 120,
    kind: "shooter", dmg: 20, cooldown: 1600, range: COLS, projectile: "pea", burst: 2, burstGap: 160,
    squashDmg: 320, squashRange: 1.4,
    fused: true, recipe: "窩瓜 + 雙發射手",
    desc: "平時發射雙重豌豆，殭屍靠近時還會壓扁攻擊。"
  },
  steamshooter: {
    key: "steamshooter", name: "蒸氣射手", icon: "💨", cost: 275, hp: 120,
    kind: "shooter", dmg: 30, cooldown: 1300, range: COLS, projectile: "steam", slow: 0.6, slowTime: 2500,
    fused: true, recipe: "寒冰射手 + 火炬樹樁",
    desc: "噴射高溫蒸氣，兼具傷害與減速效果。"
  }
};

const ZOMBIES = {
  basic:      { key: "basic", name: "普通殭屍", badge: "", hue: 0,   hp: 70,  speed: 0.34, dmg: 22, atk: 800 },
  cone:       { key: "cone", name: "路障殭屍", badge: "🚧", hue: 25,  hp: 140, speed: 0.32, dmg: 22, atk: 800 },
  bucket:     { key: "bucket", name: "鐵桶殭屍", badge: "🪣", hue: 200, hp: 240, speed: 0.30, dmg: 26, atk: 850 },
  flag:       { key: "flag", name: "旗幟殭屍", badge: "🚩", hue: 320, hp: 70,  speed: 0.42, dmg: 22, atk: 800 },
  pole:       { key: "pole", name: "撐竿跳殭屍", badge: "🎋", hue: 90,  hp: 110, speed: 0.46, dmg: 24, atk: 800, vault: true },
  football:   { key: "football", name: "橄欖球殭屍", badge: "🏈", hue: 260, hp: 200, speed: 0.55, dmg: 40, atk: 700 },
  newspaper:  { key: "newspaper", name: "讀報殭屍", badge: "📰", hue: 140, hp: 120, speed: 0.28, dmg: 24, atk: 800, enrage: 0.55 },
  boss:       { key: "boss", name: "噬腦巨人", badge: "👹", hue: 0, hp: 2200, speed: 0.22, dmg: 120, atk: 900, big: true }
};

const ALL_PLANTS = Object.assign({}, PLANTS, FUSED_PLANTS);

function buildWaves(composition, opts) {
  opts = opts || {};
  const pool = [];
  composition.forEach((c) => { for (let i = 0; i < c.count; i++) pool.push(c.type); });
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let t = opts.startDelay || 4000;
  const gap = opts.gap || 3000;
  return pool.map((type) => {
    const entry = { t, row: Math.floor(Math.random() * ROWS), type };
    t += gap + Math.random() * 1400;
    return entry;
  });
}

const LEVELS = [
  { id: 1, name: "第一關：晨曦草坪", desc: "熟悉基本操作", startSun: 75, reward: 60,
    comp: [{ type: "basic", count: 6 }] },
  { id: 2, name: "第二關：路障來襲", desc: "殭屍開始戴上防具", startSun: 75, reward: 75,
    comp: [{ type: "basic", count: 6 }, { type: "cone", count: 3 }] },
  { id: 3, name: "第三關：鐵桶部隊", desc: "更硬的殭屍出現了", startSun: 75, reward: 90,
    comp: [{ type: "basic", count: 6 }, { type: "cone", count: 4 }, { type: "bucket", count: 2 }] },
  { id: 4, name: "第四關：撐竿突襲", desc: "小心會跳過植物的殭屍", startSun: 100, reward: 105,
    comp: [{ type: "basic", count: 5 }, { type: "cone", count: 4 }, { type: "bucket", count: 3 }, { type: "pole", count: 3 }] },
  { id: 5, name: "第五關：全面進攻", desc: "各種殭屍傾巢而出", startSun: 100, reward: 120,
    comp: [{ type: "basic", count: 6 }, { type: "cone", count: 4 }, { type: "bucket", count: 3 }, { type: "football", count: 3 }, { type: "newspaper", count: 3 }] },
  { id: 6, name: "第六關：巨人降臨", desc: "終極 BOSS 戰", startSun: 125, reward: 200, boss: true,
    comp: [{ type: "basic", count: 8 }, { type: "cone", count: 5 }, { type: "bucket", count: 4 }, { type: "football", count: 3 }] }
];

/* ============================================================
   2. 全域狀態
   ============================================================ */
const state = {
  metaSun: 150,
  unlockedLevel: 1,
  unlockedFusions: new Set(),
  labSelected: [null, null],

  // 關卡內狀態
  running: false,
  currentLevel: null,
  sun: 0,
  grid: [], // {plant instance} indexed [row][col]
  zombies: [],
  projectiles: [],
  waveQueue: [],
  waveTimer: 0,
  totalZombies: 0,
  killed: 0,
  selectedSeed: null,
  shovelMode: false,
  seedCooldowns: {},
  lastTs: 0,
  sunSpawnTimer: 0,
  entityId: 1
};

/* ============================================================
   3. DOM 參照 + 畫面切換
   ============================================================ */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function showScreen(id) {
  $$(".screen").forEach((s) => s.classList.remove("active"));
  $("#" + id).classList.add("active");
  if (id === "screen-levels") renderLevelSelect();
  if (id === "screen-lab") renderLab();
  if (id === "screen-almanac") renderAlmanac("plants");
  $("#meta-sun").textContent = state.metaSun;
  $("#lab-sun").textContent = state.metaSun;
}

document.addEventListener("DOMContentLoaded", () => {
  $("#btn-goto-levels").addEventListener("click", () => showScreen("screen-levels"));
  $("#btn-goto-lab").addEventListener("click", () => showScreen("screen-lab"));
  $("#btn-goto-almanac").addEventListener("click", () => showScreen("screen-almanac"));
  $$("[data-goto]").forEach((btn) => btn.addEventListener("click", () => showScreen(btn.dataset.goto)));

  $$(".tab-btn").forEach((btn) => btn.addEventListener("click", () => {
    $$(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderAlmanac(btn.dataset.tab);
  }));

  $("#btn-fuse").addEventListener("click", doFuse);

  $("#btn-pause").addEventListener("click", () => togglePause(true));
  $("#btn-resume").addEventListener("click", () => togglePause(false));
  $("#btn-restart").addEventListener("click", () => { togglePause(false); startLevel(state.currentLevel.id); });
  $("#btn-quit").addEventListener("click", () => { togglePause(false); state.running = false; showScreen("screen-levels"); });

  $("#btn-win-next").addEventListener("click", () => {
    hide("overlay-win");
    const next = state.currentLevel.id + 1;
    if (LEVELS.find((l) => l.id === next)) startLevel(next);
    else showScreen("screen-levels");
  });
  $("#btn-win-menu").addEventListener("click", () => { hide("overlay-win"); showScreen("screen-levels"); });
  $("#btn-lose-retry").addEventListener("click", () => { hide("overlay-lose"); startLevel(state.currentLevel.id); });
  $("#btn-lose-menu").addEventListener("click", () => { hide("overlay-lose"); showScreen("screen-levels"); });

  $("#btn-shovel").addEventListener("click", () => {
    state.shovelMode = !state.shovelMode;
    state.selectedSeed = null;
    $$(".seed-card").forEach((c) => c.classList.remove("selected"));
    $("#btn-shovel").classList.toggle("selected", state.shovelMode);
  });

  window.addEventListener("resize", fitLawn);
  buildLawnDom();
  requestAnimationFrame(loop);
});

function hide(id) { $("#" + id).classList.add("hidden"); }
function show(id) { $("#" + id).classList.remove("hidden"); }

/* ============================================================
   4. 關卡選擇畫面
   ============================================================ */
function renderLevelSelect() {
  const grid = $("#level-grid");
  grid.innerHTML = "";
  LEVELS.forEach((lvl) => {
    const locked = lvl.id > state.unlockedLevel;
    const card = document.createElement("div");
    card.className = "level-card" + (lvl.boss ? " boss" : "") + (locked ? " locked" : "");
    card.innerHTML = `
      <div class="lvl-icon">${lvl.boss ? "👹" : "🧟"}</div>
      <div class="lvl-name">${lvl.name}</div>
      <div class="lvl-desc">${lvl.desc}</div>
      <div class="lvl-stars">${locked ? "🔒 尚未解鎖" : "☀️ 獎勵 +" + lvl.reward}</div>
    `;
    if (!locked) card.addEventListener("click", () => startLevel(lvl.id));
    grid.appendChild(card);
  });
}

/* ============================================================
   5. 融合實驗室
   ============================================================ */
function renderLab() {
  state.labSelected = [null, null];
  updateLabSlots();
  const pool = $("#lab-pool");
  pool.innerHTML = "";
  Object.values(PLANTS).forEach((p) => {
    const card = document.createElement("div");
    card.className = "pool-card";
    card.dataset.key = p.key;
    card.innerHTML = `<div class="card-icon">${p.icon}</div><div>${p.name}</div>`;
    card.addEventListener("click", () => toggleLabPick(p.key));
    pool.appendChild(card);
  });
}

function toggleLabPick(key) {
  const idx = state.labSelected.indexOf(key);
  if (idx >= 0) {
    state.labSelected[idx] = null;
  } else if (!state.labSelected[0]) {
    state.labSelected[0] = key;
  } else if (!state.labSelected[1]) {
    state.labSelected[1] = key;
  } else {
    state.labSelected[0] = state.labSelected[1];
    state.labSelected[1] = key;
  }
  updateLabSlots();
}

function updateLabSlots() {
  $$(".pool-card").forEach((c) => c.classList.toggle("selected", state.labSelected.includes(c.dataset.key)));
  fillSlot("lab-slot-a", state.labSelected[0]);
  fillSlot("lab-slot-b", state.labSelected[1]);
  const recipe = findFusion(state.labSelected[0], state.labSelected[1]);
  const resultSlot = $("#lab-slot-result .lab-slot-card");
  if (recipe) {
    const fp = FUSED_PLANTS[recipe.result];
    resultSlot.className = "lab-slot-card filled";
    resultSlot.innerHTML = `<div class="card-icon">${fp.icon}</div><div>${fp.name}</div>`;
  } else {
    resultSlot.className = "lab-slot-card empty";
    resultSlot.textContent = "？？？";
  }
}

function fillSlot(id, key) {
  const el = $("#" + id + " .lab-slot-card");
  if (!key) { el.className = "lab-slot-card empty"; el.textContent = "尚未選擇"; return; }
  const p = PLANTS[key];
  el.className = "lab-slot-card filled";
  el.innerHTML = `<div class="card-icon">${p.icon}</div><div>${p.name}</div>`;
}

function findFusion(a, b) {
  if (!a || !b) return null;
  return FUSIONS.find((f) => (f.a === a && f.b === b) || (f.a === b && f.b === a)) || null;
}

function doFuse() {
  const [a, b] = state.labSelected;
  const recipe = findFusion(a, b);
  if (!recipe) { alert("這兩株植物暫時無法融合，換個組合試試看吧！"); return; }
  if (state.unlockedFusions.has(recipe.result)) { alert("這個融合植物已經解鎖囉，可以直接在關卡中使用！"); return; }
  const FEE = 80;
  if (state.metaSun < FEE) { alert("陽光不足，需要 " + FEE + " 陽光才能進行融合。完成關卡可以獲得更多陽光！"); return; }
  state.metaSun -= FEE;
  state.unlockedFusions.add(recipe.result);
  $("#lab-sun").textContent = state.metaSun;
  $("#meta-sun").textContent = state.metaSun;
  alert("融合成功！獲得新植物：" + FUSED_PLANTS[recipe.result].name);
}

/* ============================================================
   6. 圖鑑
   ============================================================ */
function renderAlmanac(tab) {
  const body = $("#almanac-body");
  body.innerHTML = "";
  let items = [];
  if (tab === "plants") items = Object.values(PLANTS);
  if (tab === "zombies") items = Object.values(ZOMBIES);
  if (tab === "fusions") items = Object.values(FUSED_PLANTS);
  items.forEach((it) => {
    const div = document.createElement("div");
    div.className = "almanac-item";
    const statLine = it.hp ? `HP ${it.hp}${it.dmg ? " ・ 傷害 " + it.dmg : ""}` : (it.dmg ? "傷害 " + it.dmg : "");
    const extra = it.recipe ? `<div class="a-stats">配方：${it.recipe}</div>` : "";
    div.innerHTML = `
      <div class="card-icon">${it.icon || it.badge || "🧟"}</div>
      <div>
        <div class="a-name">${it.name}</div>
        <div class="a-desc">${it.desc || ""}</div>
        <div class="a-stats">${statLine}</div>
        ${extra}
      </div>`;
    body.appendChild(div);
  });
}

/* ============================================================
   7. 草坪 DOM 建構 + 縮放
   ============================================================ */
function buildLawnDom() {
  const lawn = $("#lawn");
  lawn.style.width = COLS * CELL + "px";
  lawn.style.height = ROWS * CELL + "px";
  lawn.style.gridTemplateColumns = `repeat(${COLS}, ${CELL}px)`;
  lawn.style.gridTemplateRows = `repeat(${ROWS}, ${CELL}px)`;
  lawn.innerHTML = "";
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement("div");
      cell.className = "lawn-cell hoverable";
      cell.dataset.row = r;
      cell.dataset.col = c;
      cell.addEventListener("click", () => onCellClick(r, c));
      lawn.appendChild(cell);
    }
  }
  fitLawn();
}

function fitLawn() {
  const wrap = $("#lawn-wrap");
  if (!wrap) return;
  const availW = wrap.clientWidth - 20;
  const availH = wrap.clientHeight - 20;
  const scale = Math.max(0.45, Math.min(availW / (COLS * CELL), availH / (ROWS * CELL), 1.5));
  $("#lawn").style.transform = `scale(${scale})`;
  $("#fx-layer").style.transform = `scale(${scale})`;
}

/* ============================================================
   8. 開始關卡
   ============================================================ */
function startLevel(id) {
  const lvl = LEVELS.find((l) => l.id === id);
  if (!lvl) return;
  state.currentLevel = lvl;
  state.sun = lvl.startSun;
  state.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  state.zombies = [];
  state.projectiles = [];
  state.waveQueue = buildWaves(lvl.comp, { startDelay: 3500, gap: 3000 })
    .concat(lvl.boss ? [{ t: (lvl.comp.reduce((s, c) => s + c.count, 0) * 3000) + 6000, row: 2, type: "boss" }] : []);
  state.waveTimer = 0;
  state.totalZombies = state.waveQueue.length;
  state.killed = 0;
  state.selectedSeed = null;
  state.shovelMode = false;
  state.seedCooldowns = {};
  state.sunSpawnTimer = 4000;
  state.running = true;

  $("#hud-level-name").textContent = lvl.name + (lvl.boss ? " 👹" : "");
  $("#wave-fill").style.width = "0%";
  $("#btn-shovel").classList.remove("selected");
  hide("overlay-win"); hide("overlay-lose"); hide("overlay-pause");
  buildLawnDom();
  clearLawnEntities();
  renderSeedbank();
  showScreen("screen-game");
  state.lastTs = 0;
}

function clearLawnEntities() {
  $$(".entity, .projectile, .sun-token").forEach((el) => el.remove());
}

/* ============================================================
   9. 種子欄
   ============================================================ */
function renderSeedbank() {
  const bank = $("#seedbank");
  bank.innerHTML = "";
  const list = Object.values(PLANTS).concat(
    Array.from(state.unlockedFusions).map((k) => FUSED_PLANTS[k])
  );
  list.forEach((p) => {
    const card = document.createElement("div");
    card.className = "seed-card";
    card.dataset.key = p.key;
    card.innerHTML = `
      <div class="card-icon">${p.icon}</div>
      <div>${p.name}</div>
      <div class="seed-cost">☀${p.cost}</div>
      <div class="cooldown-mask" style="transform:scaleY(0)"></div>
    `;
    card.addEventListener("click", () => selectSeed(p.key));
    bank.appendChild(card);
  });
  updateSeedbankUI();
}

function selectSeed(key) {
  const card = $(`.seed-card[data-key="${key}"]`);
  if (card.classList.contains("disabled") || card.classList.contains("cooling")) return;
  state.shovelMode = false;
  $("#btn-shovel").classList.remove("selected");
  state.selectedSeed = (state.selectedSeed === key) ? null : key;
  $$(".seed-card").forEach((c) => c.classList.toggle("selected", c.dataset.key === state.selectedSeed));
}

function updateSeedbankUI() {
  $$(".seed-card").forEach((card) => {
    const key = card.dataset.key;
    const p = ALL_PLANTS[key];
    const cd = state.seedCooldowns[key] || 0;
    const cooling = cd > 0;
    card.classList.toggle("cooling", cooling);
    card.classList.toggle("disabled", state.sun < p.cost && !cooling);
    const mask = card.querySelector(".cooldown-mask");
    const ratio = cooling ? Math.min(1, cd / seedCooldownDuration(p)) : 0;
    mask.style.transform = `scaleY(${ratio})`;
  });
  $("#hud-sun").textContent = Math.floor(state.sun);
}

function seedCooldownDuration(p) { return p.kind === "bomb" ? (p.repeatable ? 800 : 6000) : 3200; }

/* ============================================================
   10. 種植 / 鏟除
   ============================================================ */
function onCellClick(r, c) {
  if (!state.running) return;
  if (state.shovelMode) {
    if (state.grid[r][c]) removePlant(r, c);
    return;
  }
  if (!state.selectedSeed) return;
  const p = ALL_PLANTS[state.selectedSeed];
  if (state.grid[r][c]) return;
  if (state.sun < p.cost) return;
  if (state.seedCooldowns[p.key] > 0) return;

  state.sun -= p.cost;
  state.seedCooldowns[p.key] = seedCooldownDuration(p);
  const inst = {
    id: state.entityId++, key: p.key, def: p, row: r, col: c,
    hp: p.hp, maxHp: p.hp, cooldown: Math.random() * 400, fuse: p.fuse || 0,
    exploded: false, el: null, attackTimer: 0
  };
  state.grid[r][c] = inst;
  inst.el = createEntityEl("plant-entity", p.icon);
  positionEl(inst.el, c + 0.5, r + 0.5);
  $("#lawn").appendChild(inst.el);
  attachHpBar(inst);
  updateSeedbankUI();
}

function removePlant(r, c) {
  const inst = state.grid[r][c];
  if (!inst) return;
  if (inst.el) inst.el.remove();
  state.grid[r][c] = null;
}

/* ============================================================
   11. 實體 DOM 輔助
   ============================================================ */
function createEntityEl(cls, icon) {
  const el = document.createElement("div");
  el.className = "entity " + cls;
  el.textContent = icon;
  return el;
}
function positionEl(el, colUnits, rowUnits) {
  el.style.left = (colUnits * CELL - 20) + "px";
  el.style.top = (rowUnits * CELL - 24) + "px";
}
function attachHpBar(inst) {
  const bar = document.createElement("div");
  bar.className = "hp-bar";
  const fill = document.createElement("div");
  fill.className = "hp-bar-fill";
  bar.appendChild(fill);
  inst.el.appendChild(bar);
  inst.hpFill = fill;
}
function updateHpBar(inst) {
  if (inst.hpFill) inst.hpFill.style.width = Math.max(0, (inst.hp / inst.maxHp) * 100) + "%";
}

function popText(colUnits, rowUnits, text, color) {
  const el = document.createElement("div");
  el.className = "fx-pop";
  el.textContent = text;
  el.style.left = (colUnits * CELL) + "px";
  el.style.top = (rowUnits * CELL) + "px";
  if (color) el.style.color = color;
  $("#lawn").appendChild(el);
  setTimeout(() => el.remove(), 900);
}

/* ============================================================
   12. 陽光（天降 + 收集）
   ============================================================ */
function spawnSunToken(colUnits, rowUnits, amount) {
  const el = document.createElement("div");
  el.className = "sun-token";
  el.textContent = "☀️";
  el.style.left = (colUnits * CELL - 15) + "px";
  el.style.top = (rowUnits * CELL - 15) + "px";
  $("#lawn").appendChild(el);
  const timeout = setTimeout(() => el.remove(), 7000);
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    clearTimeout(timeout);
    state.sun += amount;
    popText(colUnits, rowUnits, "+" + amount, "#ffd54f");
    updateSeedbankUI();
    el.remove();
  });
}

/* ============================================================
   13. 主要遊戲迴圈
   ============================================================ */
function loop(ts) {
  requestAnimationFrame(loop);
  if (!state.running) return;
  if (!state.lastTs) state.lastTs = ts;
  let dt = (ts - state.lastTs) / 1000;
  dt = Math.min(dt, 0.05);
  state.lastTs = ts;
  const dtMs = dt * 1000;

  // 種子冷卻
  Object.keys(state.seedCooldowns).forEach((k) => {
    state.seedCooldowns[k] = Math.max(0, state.seedCooldowns[k] - dtMs);
  });
  updateSeedbankUI();

  // 天降陽光
  state.sunSpawnTimer -= dtMs;
  if (state.sunSpawnTimer <= 0) {
    state.sunSpawnTimer = 7000 + Math.random() * 4000;
    spawnSunToken(1 + Math.random() * (COLS - 2), 1 + Math.random() * (ROWS - 2), 25);
  }

  // 出怪排程
  state.waveTimer += dtMs;
  while (state.waveQueue.length && state.waveQueue[0].t <= state.waveTimer) {
    const w = state.waveQueue.shift();
    spawnZombie(w.type, w.row);
  }
  const progress = state.totalZombies ? (state.killed / state.totalZombies) : 0;
  $("#wave-fill").style.width = Math.min(100, progress * 100) + "%";

  updatePlants(dt, dtMs);
  updateProjectiles(dt);
  updateZombies(dt, dtMs);
  checkWinLose();
}

/* ---------- 植物行為 ---------- */
function updatePlants(dt, dtMs) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const inst = state.grid[r][c];
      if (!inst) continue;
      const def = inst.def;

      if (def.kind === "producer" || def.kind === "sunshooter") {
        inst.cooldown -= dtMs;
        if (inst.cooldown <= 0) {
          inst.cooldown = def.sunInterval;
          spawnSunToken(c + 0.5 + (Math.random() * 0.4 - 0.2), r + 0.5, def.sunAmount);
        }
      }
      if (def.kind === "shooter" || def.kind === "sunshooter") {
        inst.attackTimer -= dtMs;
        if (inst.attackTimer <= 0 && findZombieAhead(r, c)) {
          inst.attackTimer = def.cooldown;
          fireBurst(inst, r, c);
        }
      }
      if (def.kind === "ground" || def.kind === "wallground") {
        inst.attackTimer -= dtMs;
        if (inst.attackTimer <= 0) {
          const z = state.zombies.find((z) => z.row === r && !z.dead && Math.abs(z.x - c) < 0.55);
          if (z) {
            inst.attackTimer = def.tick;
            damageZombie(z, def.dmg);
          } else {
            inst.attackTimer = 150;
          }
        }
      }
      if (def.kind === "melee") {
        inst.attackTimer -= dtMs;
        if (inst.attackTimer <= 0) {
          const z = state.zombies.find((zz) => zz.row === r && !zz.dead && zz.attacking && Math.floor(zz.x) === c);
          if (z) {
            inst.attackTimer = def.cooldown;
            damageZombie(z, def.dmg);
            popText(c + 0.5, r, "咬！", "#ff8a8a");
          } else {
            inst.attackTimer = 120;
          }
        }
      }
      if (def.kind === "bomb") {
        if (!inst.armed) { inst.armed = true; inst.fuseTimer = def.fuse; }
        if (!inst.exploded) {
          inst.fuseTimer -= dtMs;
          if (inst.fuseTimer <= 0) explodeBomb(inst, r, c);
        } else if (def.repeatable) {
          inst.cooldown -= dtMs;
          if (inst.cooldown <= 0) {
            const nearby = state.zombies.some((z) => z.row >= r - def.radius && z.row <= r + def.radius && !z.dead && Math.abs(z.x - c) <= def.radius + 0.6);
            if (nearby) explodeBomb(inst, r, c);
          }
        }
      }
      if (def.kind === "squash" || (def.kind === "shooter" && def.squashDmg)) {
        if (!inst.usedSquash) {
          const dmgRange = def.squashRange || def.range;
          const z = state.zombies.find((z) => z.row === r && !z.dead && z.x <= c + (dmgRange || 1.6) && z.x >= c - 0.3);
          if (z) {
            inst.usedSquash = true;
            damageZombie(z, def.squashDmg || def.dmg, true);
            popText(c + 0.5, r, "壓扁！", "#e05353");
            if (def.kind === "squash") {
              removePlant(r, c);
            }
          }
        }
      }
      updateHpBar(inst);
      if (inst.hp <= 0 && def.kind !== "bomb") removePlant(r, c);
    }
  }
}

function findZombieAhead(r, c) {
  return state.zombies.some((z) => z.row === r && !z.dead && z.x > c);
}

function fireBurst(inst, r, c) {
  const def = inst.def;
  const shots = def.burst || 1;
  for (let i = 0; i < shots; i++) {
    setTimeout(() => {
      if (!state.running) return;
      if (!state.grid[r][c] || state.grid[r][c].id !== inst.id) return;
      spawnProjectile(r, c, def);
    }, i * (def.burstGap || 0));
  }
}

function spawnProjectile(r, c, def) {
  const proj = {
    id: state.entityId++, row: r, x: c + 0.6, speed: 6.2, dmg: def.dmg,
    type: def.projectile || "pea", slow: def.slow, slowTime: def.slowTime,
    el: createEntityEl("", "")
  };
  proj.el.className = "projectile " + (proj.type === "fire" ? "fire" : proj.type === "ice" || proj.type === "steam" ? "ice" : "");
  proj.el.style.left = (proj.x * CELL) + "px";
  proj.el.style.top = (r * CELL + CELL / 2 - 7) + "px";
  $("#lawn").appendChild(proj.el);
  state.projectiles.push(proj);
}

function updateProjectiles(dt) {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    // 火炬樹樁轉換
    for (let cc = 0; cc < COLS; cc++) {
      const cell = state.grid[p.row][cc];
      if (cell && cell.def.kind === "torch" && Math.abs(p.x - cc) < 0.4 && !p.ignited) {
        p.ignited = true;
        p.type = "fire";
        p.dmg = Math.round(p.dmg * 1.6);
        p.el.className = "projectile fire";
      }
    }
    p.x += p.speed * dt;
    p.el.style.left = (p.x * CELL) + "px";
    let hit = null;
    for (const z of state.zombies) {
      if (z.dead || z.row !== p.row) continue;
      if (Math.abs(z.x - p.x) < 0.45) { hit = z; break; }
    }
    if (hit) {
      damageZombie(hit, p.dmg);
      if (p.slow) applySlow(hit, p.slow, p.slowTime);
      p.el.remove();
      state.projectiles.splice(i, 1);
      continue;
    }
    if (p.x > COLS + 0.5) { p.el.remove(); state.projectiles.splice(i, 1); }
  }
}

function explodeBomb(inst, r, c) {
  inst.exploded = true;
  const rad = inst.def.radius || 1;
  state.zombies.forEach((z) => {
    if (z.dead) return;
    if (Math.abs(z.row - r) <= rad && Math.abs(z.x - c) <= rad + 0.6) {
      damageZombie(z, inst.def.dmg);
    }
  });
  popText(c + 0.5, r, "💥", "#e05353");
  if (inst.def.repeatable) {
    inst.cooldown = inst.def.cooldownAfter;
  } else {
    removePlant(r, c);
  }
}

/* ---------- 殭屍行為 ---------- */
function spawnZombie(type, row) {
  const def = ZOMBIES[type];
  const z = {
    id: state.entityId++, type, def, row, x: COLS + 0.3,
    hp: def.hp, maxHp: def.hp, speed: def.speed, dead: false,
    attacking: false, attackTimer: 0, vaultUsed: !def.vault, enraged: false,
    el: createEntityEl("zombie-entity walk", def.badge ? def.name[0] : "🧟")
  };
  z.el.textContent = "🧟";
  if (def.badge) {
    const badge = document.createElement("span");
    badge.textContent = def.badge;
    badge.style.position = "absolute";
    badge.style.right = "-6px";
    badge.style.top = "-10px";
    badge.style.fontSize = "16px";
    z.el.appendChild(badge);
  }
  if (def.hue) z.el.style.filter = `hue-rotate(${def.hue}deg) drop-shadow(2px 3px 2px rgba(0,0,0,.35))`;
  if (def.big) { z.el.style.fontSize = "56px"; z.el.style.zIndex = 4; }
  attachHpBar(z);
  $("#lawn").appendChild(z.el);
  positionEl(z.el, z.x, row + 0.5);
  state.zombies.push(z);
}

function applySlow(z, factor, time) {
  z.slowMul = factor;
  z.slowTimer = time;
}

function damageZombie(z, dmg, ignoreArmor) {
  z.hp -= dmg;
  updateHpBar(z);
  popText(z.x, z.row, "-" + dmg, "#ffffff");
  if (z.def.enrage && !z.enraged && z.hp / z.maxHp <= z.def.enrage) {
    z.enraged = true;
    z.speed = z.def.speed * 1.9;
  }
  if (z.hp <= 0 && !z.dead) {
    z.dead = true;
    z.el.remove();
    state.killed++;
  }
}

function updateZombies(dt, dtMs) {
  for (let i = state.zombies.length - 1; i >= 0; i--) {
    const z = state.zombies[i];
    if (z.dead) { state.zombies.splice(i, 1); continue; }

    if (z.slowTimer > 0) {
      z.slowTimer -= dtMs;
      if (z.slowTimer <= 0) z.slowMul = 1;
    }
    const speedMul = z.slowMul && z.slowTimer > 0 ? z.slowMul : 1;

    const frontCol = Math.floor(z.x);
    const plant = (frontCol >= 0 && frontCol < COLS) ? state.grid[z.row][frontCol] : null;
    const isSkippedPlant = plant && z.vaultSkipId === plant.id;
    const blocked = plant && !isSkippedPlant && plant.def.kind !== "ground" && (z.x - frontCol) < 0.55;

    if (blocked && z.def.vault && !z.vaultUsed) {
      // 撐竿跳過這一株植物：記下該植物 id，之後不再視為阻擋
      z.vaultUsed = true;
      z.vaultSkipId = plant.id;
      z.attacking = false;
      z.el.classList.remove("attacking");
      z.el.classList.add("walk");
      z.x -= z.speed * speedMul * dt;
    } else if (blocked) {
      z.attacking = true;
      z.el.classList.add("attacking");
      z.el.classList.remove("walk");
      z.attackTimer -= dtMs;
      if (z.attackTimer <= 0) {
        z.attackTimer = z.def.atk;
        const dmg = z.def.big ? 9999 : z.def.dmg;
        plant.hp -= dmg;
        popText(frontCol + 0.5, z.row, "-" + Math.min(dmg, plant.maxHp), "#ff8a8a");
        if (plant.hp <= 0) {
          removePlant(z.row, frontCol);
          z.attacking = false;
        }
      }
    } else {
      z.attacking = false;
      z.el.classList.remove("attacking");
      z.el.classList.add("walk");
      z.x -= z.speed * speedMul * dt;
    }
    positionEl(z.el, z.x, z.row + 0.5);
  }
}

/* ============================================================
   14. 勝負判定
   ============================================================ */
function checkWinLose() {
  if (!state.running) return;
  const lost = state.zombies.some((z) => z.x <= -0.15);
  if (lost) {
    state.running = false;
    show("overlay-lose");
    return;
  }
  const allSpawned = state.waveQueue.length === 0;
  if (allSpawned && state.zombies.length === 0 && state.totalZombies > 0) {
    state.running = false;
    state.metaSun += state.currentLevel.reward;
    state.unlockedLevel = Math.max(state.unlockedLevel, Math.min(LEVELS.length, state.currentLevel.id + 1));
    $("#win-reward").textContent = "獲得 " + state.currentLevel.reward + " 陽光獎勵！可用於融合實驗室。";
    show("overlay-win");
  }
}

/* ============================================================
   15. 暫停
   ============================================================ */
function togglePause(paused) {
  if (paused) { state.running = false; show("overlay-pause"); }
  else { state.running = true; state.lastTs = 0; hide("overlay-pause"); }
}

})();
