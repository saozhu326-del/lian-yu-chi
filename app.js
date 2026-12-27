  (() => {
    'use strict';

    /* =========================================================
       练与吃 · 单文件本地应用
       数据统一保存在 localStorage；体重与训练负重统一按 kg 存储。
       ========================================================= */

    const APP_NAME = '练与吃';
    const STORAGE_KEY = 'lian-yu-chi:v1';
    const RESTORE_ROLLBACK_KEY = 'lian-yu-chi:before-restore:v1';
    const DATA_VERSION = 1;
    const MIN_RECORD_DATE = '2000-01-01';
    const MAX_RECORD_DATE = '2100-12-31';

    const MEALS = [
      { id: 'breakfast', name: '早餐', short: '早', mark: 'breakfast' },
      { id: 'lunch', name: '午餐', short: '午', mark: 'lunch' },
      { id: 'dinner', name: '晚餐', short: '晚', mark: 'dinner' },
      { id: 'snack', name: '加餐', short: '加', mark: 'snack' }
    ];
    const MEAL_MAP = Object.fromEntries(MEALS.map(m => [m.id, m]));

    const GOAL_KEYS = ['protein', 'carbs', 'veg', 'calories', 'fat'];
    const GOALS = {
      protein: { metric: 'protein', label: '蛋白质', unit: 'g', range: false, decimals: 1, maxValue: 100000, typeHint: '单项 · 达到即达标' },
      carbs: { metric: 'carbs', label: '碳水', unit: 'g', range: false, decimals: 1, maxValue: 100000, typeHint: '单项 · 达到即达标' },
      veg: { metric: 'veg', label: '蔬菜', unit: 'g', range: true, decimals: 1, maxValue: 100000, typeHint: '区间目标' },
      calories: { metric: 'kcal', label: '热量', unit: 'kcal', range: true, decimals: 0, maxValue: 1000000, typeHint: '区间目标' },
      fat: { metric: 'fat', label: '脂肪', unit: 'g', range: false, decimals: 1, maxValue: 100000, typeHint: '单项 · 目标可自填' }
    };
    const NUTRIENT_KEYS = ['kcal', 'protein', 'carbs', 'fat', 'veg'];
    const NUTRIENT_LABELS = { kcal: '热量', protein: '蛋白质', carbs: '碳水', fat: '脂肪', veg: '蔬菜' };
    const BASIS_INFO = {
      '100g': { unit: 'g', label: '每 100 g', short: '每100 g', per: '每 100 g', priceSuffix: '/ 100 g' },
      '100ml': { unit: 'ml', label: '每 100 ml', short: '每100 ml', per: '每 100 ml', priceSuffix: '/ 100 ml' },
      '个': { unit: '个', label: '每个', short: '每个', per: '每个', priceSuffix: '/ 个' },
      '根': { unit: '根', label: '每根', short: '每根', per: '每根', priceSuffix: '/ 根' },
      '碗': { unit: '碗', label: '每碗', short: '每碗', per: '每碗', priceSuffix: '/ 碗' }
    };
    const BASIS_KEYS = ['100g', '100ml', '个', '根', '碗'];
    const COUNT_BASES = ['个', '根', '碗'];
    const PRICE_MODES = ['per100g', 'per100ml', 'jin', 'kg', 'piece', 'box'];
    const PACK_UNITS = ['g', 'kg', 'ml', '个', '根', '碗'];
    const SUPPLEMENT_FOODS = {
      protein: ['b-egg', 'b-chicken-raw', 'b-tofu'],
      carbs: ['b-rice-cooked', 'b-bun']
    };
    const PREP_STARTER_ROWS = [
      { foodId: 'b-rice-cooked', qty: 200, mealId: 'breakfast' },
      { foodId: 'b-rice-cooked', qty: 400, mealId: 'lunch' },
      { foodId: 'b-rice-cooked', qty: 400, mealId: 'dinner' },
      { foodId: 'b-chicken-raw', qty: 200, mealId: 'unassigned' },
      { foodId: 'b-egg', qty: 3, mealId: 'unassigned' },
      { foodId: 'b-milk', qty: 500, mealId: 'unassigned' },
      { foodId: 'b-spinach', qty: 200, mealId: 'unassigned' },
      { foodId: 'b-tomato', qty: 150, mealId: 'unassigned' },
      { foodId: 'b-cucumber', qty: 100, mealId: 'unassigned' },
      { foodId: 'b-banana', qty: 1, mealId: 'unassigned' },
      { foodId: 'b-peanut', qty: 20, mealId: 'unassigned' },
      { foodId: 'b-oil', qty: 30, mealId: 'unassigned' }
    ];

    const DAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const DAY_SHORT = ['日', '一', '二', '三', '四', '五', '六'];
    const PLAN_ORDER = [1, 2, 3, 4, 5, 6, 0];

    const EXERCISES = {
      pushup: { id: 'pushup', name: '俯卧撑', metric: 'reps', unitLabel: '次', kindHint: '可记录脚垫高、慢下放等变式', variants: ['标准', '脚垫高', '慢下放', '脚垫高＋慢下放'] },
      squat: { id: 'squat', name: '深蹲', metric: 'reps', unitLabel: '次', kindHint: '可记书包重量' },
      lunge: { id: 'lunge', name: '分腿蹲', metric: 'reps', unitLabel: '次/侧', kindHint: '左右腿分别记数 · 可选负重' },
      backpackRow: { id: 'backpackRow', name: '书包划船', metric: 'reps', unitLabel: '次', kindHint: '可记负重 kg' },
      situp: { id: 'situp', name: '仰卧起坐', metric: 'reps', unitLabel: '次', kindHint: '徒手 · 可选负重' },
      plank: { id: 'plank', name: '平板支撑', metric: 'sec', unitLabel: '秒', kindHint: '按秒计时 · 累计秒数' }
    };
    const EXERCISE_ORDER = ['pushup', 'squat', 'lunge', 'backpackRow', 'situp', 'plank'];
    const DEFAULT_VARIANT = '标准';
    const DEFAULT_REST_SEC = 90;
    const RUN_FEEL_OPTIONS = ['轻松', '适中', '吃力', '很累'];
    const HOME_STRENGTH_EXERCISES = [
      { exerciseId: 'pushup', sets: 4, setsMax: 5, target: 8, targetMin: 8, targetMax: 20 },
      { exerciseId: 'squat', sets: 4, setsMax: 4, target: 15, targetMin: 15, targetMax: 25 },
      { exerciseId: 'lunge', sets: 3, setsMax: 3, target: 10, targetMin: 10, targetMax: 15 },
      { exerciseId: 'backpackRow', sets: 4, setsMax: 4, target: 10, targetMin: 10, targetMax: 15 },
      { exerciseId: 'situp', sets: 3, setsMax: 3, target: 15, targetMin: 15, targetMax: 20 },
      { exerciseId: 'plank', sets: 3, setsMax: 3, target: 30, targetMin: 30, targetMax: 60 }
    ];
    const POST_RUN_SNACK_SUGGESTIONS = [
      { foodId: 'b-rice-cooked', qty: 200 },
      { foodId: 'b-banana', qty: 1 },
      { foodId: 'b-egg', qty: 1 }
    ];

    const BUILTIN_FOODS = [
      {
        id: 'b-rice-raw', name: '生大米', aliases: ['大米', '生米', '米'], category: '主食',
        basis: '100g', state: '生', kcal: 346, protein: 7.4, carbs: 77.9, fat: 0.8, veg: 0, estimated: true, price: null, pricing: null, servingGrams: null
      },
      {
        id: 'b-rice-cooked', name: '熟米饭', aliases: ['米饭', '白米饭', '大米饭'], category: '主食',
        basis: '100g', state: '熟', kcal: 116, protein: 2.6, carbs: 25.9, fat: 0.3, veg: 0, estimated: true, price: null
      },
      {
        id: 'b-chicken-raw', name: '生鸡胸肉', aliases: ['鸡胸肉', '鸡胸', '鸡肉'], category: '蛋白',
        basis: '100g', state: '生', kcal: 118, protein: 24.6, carbs: 0, fat: 1.9, veg: 0, estimated: true, price: null
      },
      {
        id: 'b-chicken-cooked', name: '熟鸡胸肉', aliases: ['鸡胸肉', '鸡胸', '鸡肉'], category: '蛋白',
        basis: '100g', state: '熟', kcal: 165, protein: 31, carbs: 0, fat: 3.6, veg: 0, estimated: true, price: null
      },
      {
        id: 'b-egg', name: '鸡蛋', aliases: ['水煮蛋', '白煮蛋', '蛋'], category: '蛋白',
        basis: '个', state: '去壳约 50 g', kcal: 72, protein: 6.3, carbs: 0.4, fat: 4.8, veg: 0, estimated: true, price: null, servingGrams: 50, pricing: null
      },
      {
        id: 'b-milk', name: '牛奶', aliases: ['全脂牛奶', '纯牛奶', '奶'], category: '蛋白',
        basis: '100ml', state: '全脂', kcal: 65, protein: 3.3, carbs: 4.8, fat: 3.6, veg: 0, estimated: true, price: null
      },
      {
        id: 'b-bun', name: '馒头', aliases: ['白馒头', '馍'], category: '主食',
        basis: '100g', state: '熟', kcal: 223, protein: 7, carbs: 47, fat: 1.1, veg: 0, estimated: true, price: null
      },
      {
        id: 'b-tofu', name: '豆腐', aliases: ['北豆腐', '老豆腐'], category: '蛋白',
        basis: '100g', state: '北豆腐', kcal: 98, protein: 12.2, carbs: 1.5, fat: 4.8, veg: 0, estimated: true, price: null
      },
      {
        id: 'b-banana', name: '香蕉', aliases: ['芭蕉'], category: '蔬果',
        basis: '根', state: '生 · 可食部', kcal: 93, protein: 1.4, carbs: 22, fat: 0.2, veg: 0, estimated: true, price: null, servingGrams: 100, pricing: null
      },
      {
        id: 'b-peanut', name: '花生', aliases: ['花生米', '炒花生', '花生仁'], category: '其他',
        basis: '100g', state: '炒 · 可食部', kcal: 589, protein: 24.1, carbs: 21.7, fat: 48, veg: 0, estimated: true, price: null
      },
      {
        id: 'b-oil', name: '食用油', aliases: ['烹调油', '植物油', '花生油', '菜籽油', '油'], category: '其他',
        basis: '100g', state: '烹调油', kcal: 899, protein: 0, carbs: 0, fat: 99.9, veg: 0, estimated: true, price: null
      },
      {
        id: 'b-spinach', name: '菠菜', aliases: ['赤根菜'], category: '蔬果',
        basis: '100g', state: '生 · 可食部', kcal: 24, protein: 2.6, carbs: 3.7, fat: 0.3, veg: 100, estimated: true, price: null
      },
      {
        id: 'b-youcai', name: '油菜', aliases: ['小油菜', '青菜', '上海青'], category: '蔬果',
        basis: '100g', state: '生 · 可食部', kcal: 15, protein: 1.8, carbs: 3.8, fat: 0.3, veg: 100, estimated: true, price: null
      },
      {
        id: 'b-tomato', name: '西红柿', aliases: ['番茄'], category: '蔬果',
        basis: '100g', state: '生 · 可食部', kcal: 20, protein: 0.9, carbs: 4, fat: 0.2, veg: 100, estimated: true, price: null
      },
      {
        id: 'b-cucumber', name: '黄瓜', aliases: ['青瓜'], category: '蔬果',
        basis: '100g', state: '生 · 可食部', kcal: 16, protein: 0.8, carbs: 2.9, fat: 0.2, veg: 100, estimated: true, price: null
      },
      {
        id: 'b-carrot', name: '胡萝卜', aliases: ['红萝卜'], category: '蔬果',
        basis: '100g', state: '生 · 可食部', kcal: 39, protein: 1, carbs: 8.8, fat: 0.2, veg: 100, estimated: true, price: null
      },
      {
        id: 'b-salt', name: '食盐', aliases: ['盐'], category: '其他',
        basis: '100g', state: '调味', kcal: 0, protein: 0, carbs: 0, fat: 0, veg: 0, estimated: true, price: null, pricing: null, servingGrams: null
      }
    ];
    const BUILTIN_FOOD_MAP = Object.fromEntries(BUILTIN_FOODS.map(f => [f.id, f]));
    const FOOD_FILTERS = ['全部', '主食', '蛋白', '蔬果', '其他', '我的食物'];
    const STARTER_RICE_GRAMS = { breakfast: 200, lunch: 400, dinner: 400, snack: 0 };

    const ICONS = {
      settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.36a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.64 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.64a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.1 4.65a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.36 9c.13.6.68 1.02 1.3 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"/>',
      'chevron-left': '<path d="m15 18-6-6 6-6"/>',
      'chevron-right': '<path d="m9 18 6-6-6-6"/>',
      'chevron-down': '<path d="m6 9 6 6 6-6"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
      scale: '<path d="M5 20h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2a4.8 4.8 0 0 0-7.6 0H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2Z"/><path d="M8.5 13a3.5 3.5 0 0 1 7 0"/><path d="M12 13l1.6-2.5"/>',
      bowl: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z"/><path d="M7 20h10"/><path d="M9 7.5c0-2 1.5-2.2 1.5-4.5M14 7.5c0-2 1.5-2.2 1.5-4.5"/>',
      utensils: '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 3v18M17 3c-2 2-2.2 5.4 0 7.5V21M17 3v7"/>',
      dumbbell: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
      run: '<circle cx="16" cy="4.5" r="1.8"/><path d="m14 8-3 4 3 2 1 5"/><path d="m11 12-4 2-2 4"/><path d="m14 8 4 1 2 3"/><path d="m13 19-3 2"/>',
      trend: '<path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 2 5-6"/><path d="M16 7h3v3"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',
      moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.7 8.7 0 1 0 20.5 14.2Z"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      minus: '<path d="M5 12h14"/>',
      trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l.8 13h9.4l.8-13M10 11v5.5M14 11v5.5"/>',
      copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
      check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
      close: '<path d="M6 6l12 12M18 6 6 18"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
      download: '<path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 20h16"/>',
      upload: '<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M4 20h16"/>',
      'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
      'arrow-up-right': '<path d="M7 17 17 7M8 7h9v9"/>',
      'arrow-down-right': '<path d="m7 7 10 10M17 8v9H8"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>',
      shield: '<path d="M12 3 5 6v5c0 4.6 2.8 8 7 10 4.2-2 7-5.4 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
      receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
      spark: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
      leaf: '<path d="M20 4C11 4 5 8 5 15c0 3 2 5 5 5 7 0 10-7 10-16Z"/><path d="M4 20c3-5 7-8 12-10"/>',
      home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z"/><path d="M9 21v-7h6v7"/>',
      lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 8A7 7 0 0 1 18.7 7M17.9 16A7 7 0 0 1 5.3 17"/>',
      bookmark: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.5-4.2L5.5 21V4.5a1 1 0 0 1 1-1Z"/><path d="M9 8.5h6"/>',
      pot: '<path d="M4 9.5h16v6.8a4.2 4.2 0 0 1-4.2 4.2H8.2A4.2 4.2 0 0 1 4 16.3V9.5ZM2.5 9.5h19"/><path d="M8 6c0-1.2.8-1.5.8-2.7M12 6c0-1.2.8-1.5.8-2.7M16 6c0-1.2.8-1.5.8-2.7"/>',
      tag: '<path d="M20 13.2 13.2 20l-9.2-9.2V4.8h6L20 13.2Z"/><circle cx="8" cy="8" r="1.2"/>',
      wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 17.5v-10Z"/><path d="M4 8h13.5a2.5 2.5 0 0 1 0 5H15"/><circle cx="15.5" cy="10.5" r=".7" fill="currentColor" stroke="none"/>'
    };

    const BRAND_SVG = '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 12.5h15a7.5 7.5 0 0 1-15 0Z" fill="#F7EFD9"/><path d="M12 11.5c-.5-3.9 1.6-6.3 5.7-6.8-.2 3.9-2.2 6-5.7 6.8Z" fill="#EFC16F"/><path d="M12 12c-2.2-1.2-3.9-1-5.4.1" stroke="#F7EFD9" stroke-width="1.5" stroke-linecap="round"/></svg>';

    function icon(name, size = 22, extraClass = '') {
      const body = ICONS[name] || ICONS.info;
      return `<svg class="${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    }

    /* ---------- Runtime state ---------- */
    let state;
    let selectedDate = '';
    let activeTab = 'today';
    let lastKnownToday = '';
    let trendRange = 7;
    let supplementNutrient = 'protein';
    let weightSelectedDate = null;
    let weekReportOffset = 0;
    let activeStrengthEdit = null;
    let strengthOpBusy = false;
    const runtime = { blocked: false, writeFailed: false, loadIssue: null };
    const modalStack = [];
    let layerSeq = 0;
    let toastTimer = null;
    let lastFocusedBeforeModal = null;

    /* ---------- Small utilities ---------- */
    const pad2 = n => String(n).padStart(2, '0');
    const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
    const isPlainObject = v => Object.prototype.toString.call(v) === '[object Object]';
    const isFiniteNumber = v => typeof v === 'number' && Number.isFinite(v);
    const isInteger = v => typeof v === 'number' && Number.isInteger(v);
    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

    function esc(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function uid(prefix) {
      return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    }

    function cleanNum(value, dp = 2) {
      const n = Number(value);
      if (!Number.isFinite(n)) return 0;
      const factor = 10 ** dp;
      return Math.round((n + (n >= 0 ? Number.EPSILON : -Number.EPSILON)) * factor) / factor;
    }

    function plainNum(value, dp = 2) {
      if (value == null || !Number.isFinite(Number(value))) return '';
      return String(cleanNum(Number(value), dp));
    }

    function fmtNum(value, decimals = 1, minDecimals = 0) {
      if (value == null || !Number.isFinite(Number(value))) return '—';
      const rounded = cleanNum(Number(value), decimals);
      return rounded.toLocaleString('zh-CN', { minimumFractionDigits: minDecimals, maximumFractionDigits: decimals });
    }

    function signedNum(diff, decimals = 0, thousands = true) {
      const rounded = cleanNum(diff, decimals);
      const abs = Math.abs(rounded);
      const body = thousands ? fmtNum(abs, decimals) : plainNum(abs, decimals);
      if (rounded > 0) return `+${body}`;
      if (rounded < 0) return `−${body}`;
      return body;
    }

    /* ---------- Local-date helpers (never use UTC dates for records) ---------- */
    function todayStr() {
      const d = new Date();
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    }

    function parseDateParts(str) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
      if (!m) return null;
      const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
      const dt = new Date(y, mo - 1, d, 12, 0, 0, 0);
      if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
      return { y, m: mo, d, dt };
    }

    function isValidDateStr(str, minYear = 2000, maxYear = 2100) {
      const p = parseDateParts(str);
      return !!p && p.y >= minYear && p.y <= maxYear;
    }

    function daySerial(str) {
      const p = parseDateParts(str);
      return Math.floor(Date.UTC(p.y, p.m - 1, p.d) / 86400000);
    }

    function addDays(str, delta) {
      const p = parseDateParts(str);
      const dt = new Date(p.y, p.m - 1, p.d + delta, 12, 0, 0, 0);
      return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
    }

    function daysBetween(a, b) {
      return daySerial(a) - daySerial(b);
    }

    function weekdayOf(str) {
      return parseDateParts(str).dt.getDay();
    }

    function shortDate(str) {
      const p = parseDateParts(str);
      return `${p.m}月${p.d}日`;
    }

    function slashDate(str) {
      const p = parseDateParts(str);
      return `${p.m}/${p.d}`;
    }

    function dateWithWeekday(str) {
      const p = parseDateParts(str);
      return `${p.m}月${p.d}日 ${DAY_NAMES[p.dt.getDay()]}`;
    }

    function dateBarLabel(str) {
      const t = todayStr();
      const base = dateWithWeekday(str);
      if (str === t) return `今天 · ${base}`;
      if (str === addDays(t, -1)) return `昨天 · ${base}`;
      if (str === addDays(t, 1)) return `明天 · ${base}`;
      return base;
    }

    function fullDateLabel(str) {
      const p = parseDateParts(str);
      return `${p.y}年${p.m}月${p.d}日 ${DAY_NAMES[p.dt.getDay()]}`;
    }

    /* ---------- Units ---------- */
    function weightUnit() {
      return state.settings.weightUnit === 'jin' ? 'jin' : 'kg';
    }

    function weightUnitLabel(unit = weightUnit()) {
      return unit === 'jin' ? '斤' : 'kg';
    }

    function kgToDisplay(kg, unit = weightUnit()) {
      return unit === 'jin' ? kg * 2 : kg;
    }

    function displayToKg(value, unit = weightUnit()) {
      return unit === 'jin' ? value / 2 : value;
    }

    function formatWeight(kg, withUnit = true, decimals = 1) {
      if (!isFiniteNumber(kg)) return '--';
      const text = fmtNum(kgToDisplay(kg), decimals);
      return withUnit ? `${text} ${weightUnitLabel()}` : text;
    }

    function formatWeightMean(kg, withUnit = true) {
      if (!isFiniteNumber(kg)) return '--';
      const text = fmtNum(kgToDisplay(kg), 2);
      return withUnit ? `${text} ${weightUnitLabel()}` : text;
    }

    function formatWeightInput(kg, unit = weightUnit()) {
      if (!isFiniteNumber(kg)) return '';
      return plainNum(kgToDisplay(kg, unit), 2);
    }

    function formatWeightFull(kg, unit = weightUnit()) {
      if (!isFiniteNumber(kg)) return '--';
      return `${plainNum(kgToDisplay(kg, unit), 2)} ${weightUnitLabel(unit)}`;
    }

    function formatLoad(kg) {
      if (!isFiniteNumber(kg) || kg <= 0) return '';
      return `${plainNum(kgToDisplay(kg), 2)} ${weightUnitLabel()}`;
    }

    function formatWeightDelta(deltaKg, withUnit = true) {
      if (!isFiniteNumber(deltaKg)) return '--';
      const displayDelta = kgToDisplay(deltaKg);
      const body = signedNum(displayDelta, 2, false);
      return withUnit ? `${body} ${weightUnitLabel()}` : body;
    }

    /* ---------- Defaults ---------- */
    function defaultGoals() {
      return {
        protein: { enabled: true, min: 100, max: null },
        carbs: { enabled: true, min: 330, max: null },
        veg: { enabled: true, min: 400, max: 500 },
        calories: { enabled: true, min: 2500, max: 2600 },
        fat: { enabled: false, min: null, max: null }
      };
    }

    function cloneGoals(goals) {
      const out = {};
      for (const key of GOAL_KEYS) {
        const g = goals && goals[key] ? goals[key] : { enabled: false, min: null, max: null };
        out[key] = { enabled: !!g.enabled, min: g.min == null ? null : Number(g.min), max: GOALS[key].range && g.max != null ? Number(g.max) : null };
      }
      return out;
    }

    function homeStrengthExercisesCopy() {
      return HOME_STRENGTH_EXERCISES.map(ex => ({ exerciseId: ex.exerciseId, sets: ex.sets, setsMax: ex.setsMax, target: ex.target, targetMin: ex.targetMin, targetMax: ex.targetMax }));
    }

    function buildWeeklyTemplatePlan() {
      const plan = {};
      for (let day = 0; day <= 6; day++) {
        if ([1, 3, 5].includes(day)) plan[day] = { type: 'strength', exercises: homeStrengthExercisesCopy() };
        else if ([2, 4, 6].includes(day)) plan[day] = { type: 'run', plannedKm: null };
        else plan[day] = { type: 'rest' };
      }
      return plan;
    }

    function defaultPlan() {
      return buildWeeklyTemplatePlan();
    }

    function clonePlan(plan) {
      return JSON.parse(JSON.stringify(plan || defaultPlan()));
    }

    function blankState() {
      return {
        version: DATA_VERSION,
        settings: { onboarded: false, heightCm: 173, weightUnit: 'jin', dailyBudget: null, reportMinWeightDays: 3, goals: defaultGoals() },
        weights: {},
        dietCompleteDays: {},
        meals: {},
        customFoods: [],
        mealTemplates: [],
        mealPrepDrafts: {},
        foodOverrides: {},
        workouts: {},
        plan: defaultPlan(),
        planRule: null,
        planOverrides: {},
        planSkips: {},
        strengthDrafts: {},
        runSnackDrafts: {}
      };
    }

    function emptyMeal() {
      return { status: 'draft', items: [] };
    }

    function emptyDayMeals() {
      const day = {};
      for (const meal of MEALS) day[meal.id] = emptyMeal();
      return day;
    }

    /* ---------- Backup validation ---------- */
    const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;

    function validateNutrients(obj, where, push) {
      const out = {};
      for (const key of NUTRIENT_KEYS) {
        const value = obj[key];
        if (value === null || value === undefined) {
          out[key] = null;
        } else if (isFiniteNumber(value) && value >= 0 && value <= 1000000) {
          out[key] = value;
        } else {
          push(`${where}的${NUTRIENT_LABELS[key]}数值无效。`);
          out[key] = null;
        }
      }
      return out;
    }

    function isCountBasis(basis) {
      return COUNT_BASES.includes(basis);
    }

    function isBasisKey(basis) {
      return typeof basis === 'string' && hasOwn(BASIS_INFO, basis);
    }

    function defaultPriceModeForBasis(basis) {
      if (basis === '100g') return 'jin';
      if (basis === '100ml') return 'box';
      return 'piece';
    }

    function legacyModeForBasis(basis) {
      if (basis === '100g') return 'per100g';
      if (basis === '100ml') return 'per100ml';
      return 'piece';
    }

    function sanitizePricing(pricing, where, push) {
      if (pricing === null || pricing === undefined) return null;
      if (!isPlainObject(pricing)) {
        push(`${where}的计价方式格式无效。`);
        return null;
      }
      const mode = pricing.mode;
      if (!PRICE_MODES.includes(mode)) {
        push(`${where}的计价方式无法识别。`);
        return null;
      }
      if (!isFiniteNumber(pricing.amount) || pricing.amount < 0 || pricing.amount > 10000000) {
        push(`${where}的价格金额无效。`);
        return null;
      }
      let packNet = null;
      let packUnit = '';
      if (mode === 'box') {
        if (pricing.packNet !== null && pricing.packNet !== undefined) {
          if (isFiniteNumber(pricing.packNet) && pricing.packNet > 0 && pricing.packNet <= 10000000) packNet = cleanNum(pricing.packNet, 3);
          else push(`${where}的盒装净含量无效。`);
        }
        if (pricing.packUnit !== null && pricing.packUnit !== undefined && pricing.packUnit !== '') {
          if (typeof pricing.packUnit === 'string' && PACK_UNITS.includes(pricing.packUnit)) packUnit = pricing.packUnit;
          else push(`${where}的盒装净含量单位无效。`);
        }
      }
      return { mode, amount: cleanNum(pricing.amount, 4), packNet, packUnit };
    }

    function sanitizeOptionalGrams(value, where, label, push) {
      if (value === null || value === undefined) return null;
      if (isFiniteNumber(value) && value > 0 && value <= 100000) return cleanNum(value, 3);
      push(`${where}的${label}无效。`);
      return null;
    }

    function sanitizePotInfo(info, where, push) {
      if (!isPlainObject(info)) {
        push(`${where}的分餐记录格式无效。`);
        return null;
      }
      if (!isFiniteNumber(info.cookedNetG) || info.cookedNetG <= 0 || info.cookedNetG > 1000000
        || !isFiniteNumber(info.eatenG) || info.eatenG <= 0 || info.eatenG > 1000000) {
        push(`${where}的整锅熟重或本次熟重无效。`);
        return null;
      }
      const batchCost = info.batchCost === null || info.batchCost === undefined
        ? null
        : (isFiniteNumber(info.batchCost) && info.batchCost >= 0 && info.batchCost <= 100000000 ? cleanNum(info.batchCost, 4) : null);
      if (info.batchCost !== null && info.batchCost !== undefined && batchCost === null) push(`${where}的整锅成本无效。`);
      const allocations = [];
      if (Array.isArray(info.rawAllocations)) {
        for (const raw of info.rawAllocations.slice(0, 50)) {
          if (!isPlainObject(raw) || typeof raw.name !== 'string' || !raw.name.trim() || raw.name.trim().length > 60
            || !isFiniteNumber(raw.grams) || raw.grams < 0 || raw.grams > 1000000) {
            push(`${where}的食材分摊明细无效。`);
            continue;
          }
          const costOk = raw.cost === null || raw.cost === undefined || (isFiniteNumber(raw.cost) && raw.cost >= 0 && raw.cost <= 100000000);
          if (!costOk) push(`${where}的食材分摊成本无效。`);
          allocations.push({ name: raw.name.trim(), grams: cleanNum(raw.grams, 2), cost: costOk && raw.cost != null ? cleanNum(raw.cost, 4) : null });
        }
      }
      return { cookedNetG: cleanNum(info.cookedNetG, 2), eatenG: cleanNum(info.eatenG, 2), batchCost, rawAllocations: allocations };
    }

    function sanitizeItemRecord(it, where, push) {
      if (!isPlainObject(it)) { push(`${where}格式无效。`); return null; }
      const basisInfo = isBasisKey(it.basis) ? BASIS_INFO[it.basis] : null;
      const ok = typeof it.id === 'string' && ID_RE.test(it.id)
        && typeof it.foodId === 'string' && it.foodId.length > 0 && it.foodId.length <= 100
        && typeof it.name === 'string' && it.name.trim().length > 0 && it.name.trim().length <= 60
        && !!basisInfo
        && it.unit === basisInfo.unit
        && isFiniteNumber(it.qty) && it.qty > 0 && it.qty <= 100000
        && (it.state === undefined || (typeof it.state === 'string' && it.state.length <= 32))
        && typeof it.estimated === 'boolean'
        && (it.price === null || it.price === undefined || (isFiniteNumber(it.price) && it.price >= 0 && it.price <= 10000000));
      if (!ok) { push(`${where}的食物数据无效。`); return null; }
      const nut = validateNutrients(it, where, push);
      const pricing = it.pricing === undefined ? null : sanitizePricing(it.pricing, where, push);
      const servingGrams = sanitizeOptionalGrams(it.servingGrams, where, '每份可食克重', push);
      const refServingGrams = sanitizeOptionalGrams(it.refServingGrams, where, '参考每份可食克重', push);
      const clean = {
        id: it.id, foodId: it.foodId, name: it.name.trim(), qty: cleanNum(it.qty, 3), unit: it.unit, basis: it.basis,
        state: typeof it.state === 'string' ? it.state : '', estimated: it.estimated,
        kcal: nut.kcal, protein: nut.protein, carbs: nut.carbs, fat: nut.fat, veg: nut.veg,
        price: it.price === undefined ? null : it.price, pricing, servingGrams, refServingGrams
      };
      if (it.kind === 'pot') {
        const potInfo = sanitizePotInfo(it.potInfo, where, push);
        if (potInfo) { clean.kind = 'pot'; clean.potInfo = potInfo; }
      }
      return clean;
    }

    function sanitizePlanExercise(ex, where, push, seen) {
      if (!isPlainObject(ex) || !hasOwn(EXERCISES, ex.exerciseId)) {
        push(`${where}包含无法识别的动作。`);
        return null;
      }
      const preset = EXERCISES[ex.exerciseId];
      if (seen && seen.has(ex.exerciseId)) {
        push(`${where}的力量计划里有重复动作「${preset.name}」。`);
        return null;
      }
      if (!isInteger(ex.sets) || ex.sets < 1 || ex.sets > 20) {
        push(`${where}「${preset.name}」的起始组数需为 1–20 的整数。`);
        return null;
      }
      const setsMax = ex.setsMax === undefined || ex.setsMax === null ? ex.sets : ex.setsMax;
      if (!isInteger(setsMax) || setsMax < ex.sets || setsMax > 20) {
        push(`${where}「${preset.name}」的最多组数需为不小于起始组数且不超过 20 的整数。`);
        return null;
      }
      let targetMin;
      let targetMax;
      const hasRange = (ex.targetMin !== undefined && ex.targetMin !== null) || (ex.targetMax !== undefined && ex.targetMax !== null);
      if (hasRange) {
        targetMin = ex.targetMin !== undefined && ex.targetMin !== null ? ex.targetMin : ex.target;
        targetMax = ex.targetMax !== undefined && ex.targetMax !== null ? ex.targetMax : targetMin;
      } else {
        targetMin = ex.target;
        targetMax = ex.target;
      }
      if (!isInteger(targetMin) || targetMin < 1 || targetMin > 9999) {
        push(`${where}「${preset.name}」的目标下限需为 1–9999 的整数。`);
        return null;
      }
      if (!isInteger(targetMax) || targetMax < 1 || targetMax > 9999 || targetMin > targetMax) {
        push(`${where}「${preset.name}」的目标上限需为不小于下限且不超过 9999 的整数。`);
        return null;
      }
      if (seen) seen.add(ex.exerciseId);
      return { exerciseId: preset.id, sets: ex.sets, setsMax, target: targetMin, targetMin, targetMax };
    }

    function sanitizePlanDay(p, where, push) {
      if (!isPlainObject(p) || !['strength', 'run', 'rest'].includes(p.type)) {
        push(`${where}格式无效。`);
        return null;
      }
      if (p.type === 'strength') {
        if (!Array.isArray(p.exercises) || p.exercises.length < 1 || p.exercises.length > 6) {
          push(`${where}的力量计划需要 1–6 个动作。`);
          return null;
        }
        const exs = [];
        const seen = new Set();
        for (const ex of p.exercises) {
          const clean = sanitizePlanExercise(ex, where, push, seen);
          if (!clean) return null;
          exs.push(clean);
        }
        return { type: 'strength', exercises: exs };
      }
      if (p.type === 'run') {
        if (!(p.plannedKm === null || p.plannedKm === undefined || (isFiniteNumber(p.plannedKm) && p.plannedKm > 0 && p.plannedKm <= 1000))) {
          push(`${where}的跑步计划距离无效。`);
          return null;
        }
        return { type: 'run', plannedKm: p.plannedKm == null ? null : cleanNum(p.plannedKm, 2) };
      }
      return { type: 'rest' };
    }

    function draftRawField(value) {
      return typeof value === 'string' && value.length <= 16 ? value : '';
    }

    function sanitizeStrengthDraft(inputDraft, date, where, push) {
      if (!isPlainObject(inputDraft) || inputDraft.date !== date) {
        push(`${where}格式无效。`);
        return null;
      }
      if (!isFiniteNumber(inputDraft.startedAt) || inputDraft.startedAt < 0 || inputDraft.startedAt > 9999999999999) {
        push(`${where}的开始时间无效。`);
        return null;
      }
      if (!Array.isArray(inputDraft.exercises) || inputDraft.exercises.length > 20) {
        push(`${where}的动作列表无效。`);
        return null;
      }
      const exercises = [];
      const seen = new Set();
      let ok = true;
      for (const ex of inputDraft.exercises) {
        if (!isPlainObject(ex) || !hasOwn(EXERCISES, ex.exerciseId) || seen.has(ex.exerciseId) || !Array.isArray(ex.sets) || ex.sets.length < 1 || ex.sets.length > 30) {
          push(`${where}包含无法识别的动作、重复动作或组数。`);
          ok = false;
          break;
        }
        const preset = EXERCISES[ex.exerciseId];
        let variant = typeof ex.variant === 'string' && ex.variant.trim() && ex.variant.trim().length <= 20 ? ex.variant.trim() : DEFAULT_VARIANT;
        if (preset.variants && !preset.variants.includes(variant)) variant = DEFAULT_VARIANT;
        const sets = [];
        for (const s of ex.sets) {
          if (!isPlainObject(s)) { push(`${where}「${preset.name}」的某一组草稿格式无效。`); ok = false; break; }
          const done = s.done === true;
          sets.push({
            value: draftRawField(s.value), left: draftRawField(s.left), right: draftRawField(s.right),
            load: draftRawField(s.load), rir: draftRawField(s.rir),
            done, completedAt: done && isFiniteNumber(s.completedAt) ? s.completedAt : null
          });
        }
        if (!ok) break;
        seen.add(ex.exerciseId);
        const plannedSets = isInteger(ex.plannedSets) && ex.plannedSets >= 1 && ex.plannedSets <= 30 ? ex.plannedSets : sets.length;
        const setsMax = isInteger(ex.setsMax) && ex.setsMax >= plannedSets && ex.setsMax <= 30 ? ex.setsMax : plannedSets;
        const targetMin = isInteger(ex.targetMin) && ex.targetMin >= 1 && ex.targetMin <= 9999 ? ex.targetMin : null;
        const targetMax = targetMin != null && isInteger(ex.targetMax) && ex.targetMax >= targetMin && ex.targetMax <= 9999 ? ex.targetMax : targetMin;
        exercises.push({ exerciseId: preset.id, variant, plannedSets, setsMax, targetMin, targetMax, sets });
      }
      if (!ok) return null;
      const ids = exercises.map(ex => ex.exerciseId);
      const activeExerciseId = typeof inputDraft.activeExerciseId === 'string' && ids.includes(inputDraft.activeExerciseId) ? inputDraft.activeExerciseId : (ids[0] || null);
      const restStartedAt = isFiniteNumber(inputDraft.restStartedAt) && inputDraft.restStartedAt >= 0 && inputDraft.restStartedAt <= 9999999999999 ? inputDraft.restStartedAt : null;
      const restEndsAt = restStartedAt != null && isFiniteNumber(inputDraft.restEndsAt) && inputDraft.restEndsAt >= 0 && inputDraft.restEndsAt <= 9999999999999 ? inputDraft.restEndsAt : null;
      const restTotalSec = restEndsAt != null && isInteger(inputDraft.restTotalSec) && inputDraft.restTotalSec >= 1 && inputDraft.restTotalSec <= 3600 ? inputDraft.restTotalSec : DEFAULT_REST_SEC;
      return {
        date, startedAt: inputDraft.startedAt, updatedAt: isFiniteNumber(inputDraft.updatedAt) ? inputDraft.updatedAt : inputDraft.startedAt,
        activeExerciseId, restStartedAt: restEndsAt == null ? null : restStartedAt, restEndsAt, restTotalSec: restEndsAt == null ? DEFAULT_REST_SEC : restTotalSec, exercises
      };
    }

    function validateState(input) {
      const errors = [];
      const push = msg => { if (errors.length < 9) errors.push(msg); };
      if (!isPlainObject(input)) {
        return { ok: false, errors: ['数据内容不是有效的对象。'] };
      }
      if (input.version !== DATA_VERSION) push('数据版本不受支持，需要 version 为 1。');
      if (input.app !== undefined && input.app !== APP_NAME) push('这不是《练与吃》的备份文件。');

      const out = blankState();
      out.settings = { onboarded: false, heightCm: null, weightUnit: 'kg', dailyBudget: null, reportMinWeightDays: 3, goals: defaultGoals() };
      out.weights = {};
      out.meals = {};
      out.customFoods = [];
      out.mealTemplates = [];
      out.mealPrepDrafts = {};
      out.foodOverrides = {};
      out.workouts = {};
      out.plan = {};

      /* settings */
      if (!isPlainObject(input.settings)) {
        push('缺少个人设置（settings）。');
      } else {
        const s = input.settings;
        if (typeof s.onboarded !== 'boolean') push('设置中的 onboarded 必须为布尔值。');
        else out.settings.onboarded = s.onboarded;
        if (s.heightCm === null) out.settings.heightCm = null;
        else if (isFiniteNumber(s.heightCm) && s.heightCm >= 50 && s.heightCm <= 250) out.settings.heightCm = s.heightCm;
        else push('身高应为 50–250 cm 的数字，或留空（null）。');
        if (s.weightUnit === 'kg' || s.weightUnit === 'jin') out.settings.weightUnit = s.weightUnit;
        else push('体重单位必须是 kg 或 jin。');
        if (s.dailyBudget === null || s.dailyBudget === undefined) out.settings.dailyBudget = null;
        else if (isFiniteNumber(s.dailyBudget) && s.dailyBudget >= 0 && s.dailyBudget <= 10000000) out.settings.dailyBudget = cleanNum(s.dailyBudget, 2);
        else push('每日饮食预算必须是不小于 0 的数字，或留空。');
        if (s.reportMinWeightDays === undefined || s.reportMinWeightDays === null) out.settings.reportMinWeightDays = 3;
        else if (isInteger(s.reportMinWeightDays) && s.reportMinWeightDays >= 1 && s.reportMinWeightDays <= 7) out.settings.reportMinWeightDays = s.reportMinWeightDays;
        else push('周报体重趋势判断门槛（reportMinWeightDays）必须为 1–7 的整数。');
        if (!isPlainObject(s.goals)) {
          push('缺少每日目标（settings.goals）。');
        } else {
          for (const key of GOAL_KEYS) {
            const g = s.goals[key];
            const meta = GOALS[key];
            if (!isPlainObject(g)) { push(`每日目标缺少「${meta.label}」。`); continue; }
            const clean = { enabled: !!g.enabled, min: null, max: null };
            if (typeof g.enabled !== 'boolean') push(`「${meta.label}」的开关必须为布尔值。`);
            for (const bound of ['min', 'max']) {
              if (bound === 'max' && !meta.range) continue;
              const raw = g[bound];
              if (raw === null || raw === undefined) clean[bound] = null;
              else if (isFiniteNumber(raw) && raw >= 0 && raw <= meta.maxValue) clean[bound] = raw;
              else push(`「${meta.label}」的目标数值无效。`);
            }
            if (meta.range && clean.min != null && clean.max != null && clean.min > clean.max) {
              push(`「${meta.label}」最低值不能大于最高值。`);
            }
            out.settings.goals[key] = clean;
          }
        }
      }

      /* weights */
      if (!isPlainObject(input.weights)) {
        push('缺少体重记录（weights）。');
      } else {
        const keys = Object.keys(input.weights);
        if (keys.length > 20000) push('体重记录数量过多。');
        for (const date of keys.slice(0, 20000)) {
          if (!isValidDateStr(date)) { push(`体重记录中的日期「${date}」无效。`); continue; }
          const rec = input.weights[date];
          if (!isPlainObject(rec) || !isFiniteNumber(rec.kg) || rec.kg < 20 || rec.kg > 400) {
            push(`${date} 的体重应为 20–400 kg 的数字。`);
            continue;
          }
          let note = '';
          if (rec.note !== undefined && rec.note !== null) {
            if (typeof rec.note !== 'string' || rec.note.length > 40) { push(`${date} 的体重备注格式无效或超过 40 个字。`); continue; }
            note = rec.note.trim();
          }
          const cleanWeight = { kg: cleanNum(rec.kg, 3), updatedAt: isFiniteNumber(rec.updatedAt) ? rec.updatedAt : Date.now() };
          if (note) cleanWeight.note = note;
          out.weights[date] = cleanWeight;
        }
      }

      /* daily diet completeness marks (explicitly checked by user; missing/false = not counted) */
      if (input.dietCompleteDays !== undefined && input.dietCompleteDays !== null) {
        if (!isPlainObject(input.dietCompleteDays)) {
          push('饮食记全标记（dietCompleteDays）格式无效。');
        } else {
          const completeDates = Object.keys(input.dietCompleteDays);
          if (completeDates.length > 5000) push('饮食记全标记数量过多。');
          for (const date of completeDates.slice(0, 5000)) {
            if (!isValidDateStr(date) || typeof input.dietCompleteDays[date] !== 'boolean') {
              push(`${date} 的饮食记全标记格式无效。`);
              continue;
            }
            if (input.dietCompleteDays[date] === true) out.dietCompleteDays[date] = true;
          }
        }
      }

      /* meals */
      if (!isPlainObject(input.meals)) {
        push('缺少饮食记录（meals）。');
      } else {
        const dates = Object.keys(input.meals);
        if (dates.length > 5000) push('饮食记录日期数量过多。');
        let totalItems = 0;
        for (const date of dates.slice(0, 5000)) {
          if (!isValidDateStr(date)) { push(`饮食记录中的日期「${date}」无效。`); continue; }
          const day = input.meals[date];
          if (!isPlainObject(day)) { push(`${date} 的饮食数据格式无效。`); continue; }
          const cleanDay = {};
          for (const meal of MEALS) {
            if (!hasOwn(day, meal.id)) continue;
            const m = day[meal.id];
            if (!isPlainObject(m) || (m.status !== 'draft' && m.status !== 'confirmed') || !Array.isArray(m.items)) {
              push(`${date} ${meal.name}的数据格式无效。`);
              continue;
            }
            if (m.items.length > 100) { push(`${date} ${meal.name}的食物项过多。`); continue; }
            const items = [];
            for (let idx = 0; idx < m.items.length; idx++) {
              const it = m.items[idx];
              const cleanItem = sanitizeItemRecord(it, `${date} ${meal.name}第 ${idx + 1} 项`, push);
              if (cleanItem) items.push(cleanItem);
            }
            totalItems += items.length;
            cleanDay[meal.id] = { status: m.status, items };
          }
          if (totalItems > 40000) { push('食物记录项总数过多。'); break; }
          out.meals[date] = cleanDay;
        }
      }

      /* custom foods */
      if (!Array.isArray(input.customFoods)) {
        push('缺少自定义食物列表（customFoods）。');
      } else if (input.customFoods.length > 500) {
        push('自定义食物数量过多。');
      } else {
        const seenFoodIds = new Set();
        for (let idx = 0; idx < input.customFoods.length; idx++) {
          const f = input.customFoods[idx];
          const where = `自定义食物第 ${idx + 1} 项`;
          if (!isPlainObject(f)) { push(`${where}格式无效。`); continue; }
          const ok = typeof f.id === 'string' && ID_RE.test(f.id) && !seenFoodIds.has(f.id)
            && typeof f.name === 'string' && f.name.trim().length > 0 && f.name.trim().length <= 40
            && isBasisKey(f.basis)
            && (f.state === undefined || (typeof f.state === 'string' && f.state.length <= 32))
            && typeof f.estimated === 'boolean'
            && (f.price === null || f.price === undefined || (isFiniteNumber(f.price) && f.price >= 0 && f.price <= 10000000));
          if (!ok) { push(`${where}的名称、编号、口径或单价无效。`); continue; }
          const nut = validateNutrients(f, where, push);
          const pricing = f.pricing === undefined ? null : sanitizePricing(f.pricing, where, push);
          const servingGrams = sanitizeOptionalGrams(f.servingGrams, where, '每份可食克重', push);
          seenFoodIds.add(f.id);
          out.customFoods.push({
            id: f.id, name: f.name.trim(), basis: f.basis, state: typeof f.state === 'string' ? f.state : '',
            estimated: f.estimated, kcal: nut.kcal, protein: nut.protein, carbs: nut.carbs, fat: nut.fat, veg: nut.veg,
            price: f.price === undefined ? null : f.price, pricing, servingGrams
          });
        }
      }

      /* built-in food local overrides */
      if (input.foodOverrides !== undefined && input.foodOverrides !== null) {
        if (!isPlainObject(input.foodOverrides)) {
          push('内置食材本地参考（foodOverrides）格式无效。');
        } else {
          for (const [foodId, ov] of Object.entries(input.foodOverrides)) {
            const base = BUILTIN_FOOD_MAP[foodId];
            const where = `内置食材「${foodId}」的本地参考`;
            if (!base) { push(`本地参考中存在无法识别的食材编号「${foodId}」。`); continue; }
            if (!isPlainObject(ov)) { push(`${where}格式无效。`); continue; }
            let stateText = base.state || '';
            if (ov.state !== undefined) {
              if (typeof ov.state === 'string' && ov.state.length <= 32) stateText = ov.state;
              else push(`${where}的生熟/备注无效。`);
            }
            let estimated = !!base.estimated;
            if (ov.estimated !== undefined) {
              if (typeof ov.estimated === 'boolean') estimated = ov.estimated;
              else push(`${where}的估算标记无效。`);
            }
            const nutrientSource = {};
            for (const key of NUTRIENT_KEYS) nutrientSource[key] = ov[key] !== undefined ? ov[key] : (base[key] == null ? null : base[key]);
            const nut = validateNutrients(nutrientSource, where, push);
            const servingSource = hasOwn(ov, 'servingGrams') ? ov.servingGrams : (base.servingGrams == null ? null : base.servingGrams);
            const servingGrams = sanitizeOptionalGrams(servingSource, where, '每份可食克重', push);
            const pricing = ov.pricing === undefined ? null : sanitizePricing(ov.pricing, where, push);
            out.foodOverrides[foodId] = {
              state: stateText, estimated, kcal: nut.kcal, protein: nut.protein, carbs: nut.carbs, fat: nut.fat, veg: nut.veg,
              servingGrams, pricing
            };
          }
        }
      }

      /* meal templates */
      if (input.mealTemplates !== undefined && input.mealTemplates !== null) {
        if (!Array.isArray(input.mealTemplates) || input.mealTemplates.length > 100) {
          push('常吃套餐列表（mealTemplates）格式无效或数量过多。');
        } else {
          const seenTemplateIds = new Set();
          for (let idx = 0; idx < input.mealTemplates.length; idx++) {
            const t = input.mealTemplates[idx];
            const where = `常吃套餐第 ${idx + 1} 项`;
            if (!isPlainObject(t)) { push(`${where}格式无效。`); continue; }
            const ok = typeof t.id === 'string' && ID_RE.test(t.id) && !seenTemplateIds.has(t.id)
              && typeof t.name === 'string' && t.name.trim().length > 0 && t.name.trim().length <= 40
              && Array.isArray(t.items) && t.items.length >= 1 && t.items.length <= 100;
            if (!ok) { push(`${where}的名称、编号或食材列表无效。`); continue; }
            const refs = [];
            for (let r = 0; r < t.items.length; r++) {
              const ref = t.items[r];
              const rw = `${where}第 ${r + 1} 项食材`;
              if (!isPlainObject(ref) || typeof ref.foodId !== 'string' || !ref.foodId || ref.foodId.length > 100
                || typeof ref.name !== 'string' || !ref.name.trim() || ref.name.trim().length > 60
                || !isFiniteNumber(ref.qty) || ref.qty <= 0 || ref.qty > 100000
                || !isBasisKey(ref.basis) || ref.unit !== BASIS_INFO[ref.basis].unit) {
                push(`${rw}格式无效。`);
                continue;
              }
              const servingGrams = sanitizeOptionalGrams(ref.servingGrams, rw, '每份可食克重', push);
              const fallback = sanitizeItemRecord(ref.fallback, `${rw}的快照`, push);
              if (!fallback) continue;
              refs.push({ foodId: ref.foodId, name: ref.name.trim(), qty: cleanNum(ref.qty, 3), basis: ref.basis, unit: ref.unit, servingGrams, fallback });
            }
            if (refs.length !== t.items.length) continue;
            seenTemplateIds.add(t.id);
            out.mealTemplates.push({
              id: t.id, name: t.name.trim(), createdAt: isFiniteNumber(t.createdAt) ? t.createdAt : Date.now(),
              updatedAt: isFiniteNumber(t.updatedAt) ? t.updatedAt : (isFiniteNumber(t.createdAt) ? t.createdAt : Date.now()), items: refs
            });
          }
        }
      }

      /* per-day meal-prep drafts (never counted as eaten) */
      if (input.mealPrepDrafts !== undefined && input.mealPrepDrafts !== null) {
        if (!isPlainObject(input.mealPrepDrafts)) {
          push('全天备餐草稿（mealPrepDrafts）格式无效。');
        } else {
          const draftDates = Object.keys(input.mealPrepDrafts);
          if (draftDates.length > 2000) push('全天备餐草稿数量过多。');
          for (const date of draftDates.slice(0, 2000)) {
            if (!isValidDateStr(date)) { push(`备餐草稿中的日期「${date}」无效。`); continue; }
            const d = input.mealPrepDrafts[date];
            if (!isPlainObject(d) || !Array.isArray(d.items) || d.items.length > 100) { push(`${date} 的备餐草稿格式无效。`); continue; }
            const ids = new Set();
            const rows = [];
            for (let i = 0; i < d.items.length; i++) {
              const it = d.items[i];
              const rw = `${date} 备餐草稿第 ${i + 1} 项`;
              if (!isPlainObject(it) || typeof it.id !== 'string' || !ID_RE.test(it.id) || ids.has(it.id)
                || typeof it.foodId !== 'string' || !it.foodId || it.foodId.length > 100
                || typeof it.name !== 'string' || !it.name.trim() || it.name.trim().length > 60
                || !isFiniteNumber(it.qty) || it.qty <= 0 || it.qty > 100000
                || !isBasisKey(it.basis) || it.unit !== BASIS_INFO[it.basis].unit
                || !(it.mealId === 'unassigned' || hasOwn(MEAL_MAP, it.mealId))
                || typeof it.checked !== 'boolean') {
                push(`${rw}格式无效。`);
                continue;
              }
              const servingGrams = sanitizeOptionalGrams(it.servingGrams, rw, '每份可食克重', push);
              ids.add(it.id);
              rows.push({
                id: it.id, foodId: it.foodId, name: it.name.trim(), qty: cleanNum(it.qty, 3), basis: it.basis, unit: it.unit,
                servingGrams, mealId: it.mealId, checked: it.checked
              });
            }
            if (rows.length !== d.items.length) continue;
            const applied = {};
            for (const meal of MEALS) applied[meal.id] = !!(isPlainObject(d.applied) && d.applied[meal.id] === true);
            out.mealPrepDrafts[date] = { items: rows, applied, updatedAt: isFiniteNumber(d.updatedAt) ? d.updatedAt : Date.now() };
          }
        }
      }

      /* workouts */
      if (!isPlainObject(input.workouts)) {
        push('缺少训练记录（workouts）。');
      } else {
        const dates = Object.keys(input.workouts);
        let totalLogs = 0;
        const seenLogIds = new Set();
        for (const date of dates) {
          if (!isValidDateStr(date)) { push(`训练记录中的日期「${date}」无效。`); continue; }
          const logs = input.workouts[date];
          if (!Array.isArray(logs)) { push(`${date} 的训练记录格式无效。`); continue; }
          if (logs.length > 30) { push(`${date} 的训练记录条数过多。`); continue; }
          const cleanLogs = [];
          for (let idx = 0; idx < logs.length; idx++) {
            const log = logs[idx];
            const where = `${date} 的第 ${idx + 1} 条训练`;
            totalLogs++;
            if (totalLogs > 5000) { push('训练记录总数过多。'); break; }
            if (!isPlainObject(log)) { push(`${where}格式无效。`); continue; }
            const baseOk = typeof log.id === 'string' && ID_RE.test(log.id) && !seenLogIds.has(log.id)
              && log.date === date
              && isFiniteNumber(log.createdAt) && log.createdAt >= 0 && log.createdAt <= 9999999999999;
            if (!baseOk) { push(`${where}的编号、日期或记录时间无效。`); continue; }
            if (log.type === 'strength') {
              if (!Array.isArray(log.exercises) || log.exercises.length < 1 || log.exercises.length > 20) {
                push(`${where}的力量动作列表无效。`);
                continue;
              }
              const exs = [];
              const seenEx = new Set();
              let exOk = true;
              for (const ex of log.exercises) {
                const hasKnownId = isPlainObject(ex) && hasOwn(EXERCISES, ex.exerciseId);
                if (!hasKnownId || seenEx.has(ex.exerciseId) || !Array.isArray(ex.sets) || ex.sets.length < 1 || ex.sets.length > 30) {
                  push(`${where}包含无法识别的动作或组数。`); exOk = false; break;
                }
                const preset = EXERCISES[ex.exerciseId];
                let variant = typeof ex.variant === 'string' && ex.variant.trim() ? ex.variant.trim().slice(0, 20) : null;
                if (variant && preset.variants && !preset.variants.includes(variant)) variant = DEFAULT_VARIANT;
                const sets = [];
                for (const set of ex.sets) {
                  const maxValue = preset.metric === 'sec' ? 86400 : 100000;
                  const loadOk = set && (set.loadKg === null || set.loadKg === undefined || (isFiniteNumber(set.loadKg) && set.loadKg >= 0 && set.loadKg <= 1000));
                  const rirOk = set && (set.rir === null || set.rir === undefined || (isInteger(set.rir) && set.rir >= 0 && set.rir <= 50));
                  if (!isPlainObject(set) || !loadOk || !rirOk) {
                    push(`${where}「${preset.name}」的某一组次数、负重或余力无效。`); exOk = false; break;
                  }
                  const cleanSet = {};
                  if (preset.id === 'lunge' && (set.left !== undefined || set.right !== undefined)) {
                    if (!isInteger(set.left) || set.left < 1 || set.left > maxValue || !isInteger(set.right) || set.right < 1 || set.right > maxValue) {
                      push(`${where}「${preset.name}」的某一组左右腿次数无效。`); exOk = false; break;
                    }
                    cleanSet.left = set.left;
                    cleanSet.right = set.right;
                  } else {
                    if (!isInteger(set.value) || set.value < 1 || set.value > maxValue) {
                      push(`${where}「${preset.name}」的某一组次数或秒数无效。`); exOk = false; break;
                    }
                    cleanSet.value = set.value;
                  }
                  cleanSet.loadKg = set.loadKg == null || set.loadKg === 0 ? null : cleanNum(set.loadKg, 3);
                  if (set.rir !== null && set.rir !== undefined) cleanSet.rir = set.rir;
                  sets.push(cleanSet);
                }
                if (!exOk) break;
                seenEx.add(ex.exerciseId);
                const cleanEx = { exerciseId: preset.id, name: preset.name, metric: preset.metric, unitLabel: preset.unitLabel, sets };
                if (variant) cleanEx.variant = variant;
                exs.push(cleanEx);
              }
              if (!exOk) continue;
              const cleanLog = {
                id: log.id, date, type: 'strength', createdAt: log.createdAt,
                updatedAt: isFiniteNumber(log.updatedAt) ? log.updatedAt : log.createdAt, exercises: exs
              };
              if (isFiniteNumber(log.startedAt) && log.startedAt >= 0 && log.startedAt <= 9999999999999) cleanLog.startedAt = log.startedAt;
              if (isFiniteNumber(log.endedAt) && log.endedAt >= 0 && log.endedAt <= 9999999999999) cleanLog.endedAt = log.endedAt;
              if (isInteger(log.durationSec) && log.durationSec > 0 && log.durationSec <= 604800) cleanLog.durationSec = log.durationSec;
              if (log.endedEarly === true) cleanLog.endedEarly = true;
              seenLogIds.add(log.id);
              cleanLogs.push(cleanLog);
            } else if (log.type === 'run') {
              if (!isFiniteNumber(log.distanceKm) || log.distanceKm <= 0 || log.distanceKm > 1000
                || !isInteger(log.durationSec) || log.durationSec <= 0 || log.durationSec > 604800) {
                push(`${where}的跑步公里数或用时无效。`); continue;
              }
              if (log.feel !== undefined && log.feel !== null && log.feel !== '' && !RUN_FEEL_OPTIONS.includes(log.feel)) {
                push(`${where}的跑步主观感受无法识别。`); continue;
              }
              seenLogIds.add(log.id);
              const cleanRun = {
                id: log.id, date, type: 'run', createdAt: log.createdAt,
                updatedAt: isFiniteNumber(log.updatedAt) ? log.updatedAt : log.createdAt,
                distanceKm: cleanNum(log.distanceKm, 3), durationSec: log.durationSec
              };
              if (log.feel) cleanRun.feel = log.feel;
              cleanLogs.push(cleanRun);
            } else {
              push(`${where}的运动类型无效。`);
            }
          }
          out.workouts[date] = cleanLogs;
        }
      }

      /* weekly plan */
      if (!isPlainObject(input.plan)) {
        push('缺少周计划（plan）。');
      } else {
        for (let day = 0; day <= 6; day++) {
          const p = input.plan[day] ?? input.plan[String(day)];
          const clean = sanitizePlanDay(p, `周计划中的${DAY_NAMES[day]}`, push);
          if (clean) out.plan[day] = clean;
        }
      }

      /* optional alternate-day run rule */
      if (input.planRule !== undefined && input.planRule !== null) {
        if (!isPlainObject(input.planRule) || input.planRule.type !== 'alternateRun' || !isValidDateStr(input.planRule.startDate, 2000, 2100)) {
          push('每隔一天跑步规则（planRule）格式无效。');
        } else {
          out.planRule = { type: 'alternateRun', startDate: input.planRule.startDate };
        }
      }

      /* temporary single-date schedule adjustments */
      if (input.planOverrides !== undefined && input.planOverrides !== null) {
        if (!isPlainObject(input.planOverrides)) {
          push('临时日程调整（planOverrides）格式无效。');
        } else {
          const keys = Object.keys(input.planOverrides);
          if (keys.length > 2000) push('临时日程调整数量过多。');
          for (const date of keys.slice(0, 2000)) {
            if (!isValidDateStr(date)) { push(`临时日程中的日期「${date}」无效。`); continue; }
            const clean = sanitizePlanDay(input.planOverrides[date], `${date} 的临时日程`, push);
            if (clean) out.planOverrides[date] = clean;
          }
        }
      }

      /* skipped planned days */
      if (input.planSkips !== undefined && input.planSkips !== null) {
        if (!isPlainObject(input.planSkips)) {
          push('跳过安排（planSkips）格式无效。');
        } else {
          const keys = Object.keys(input.planSkips);
          if (keys.length > 2000) push('跳过安排的数量过多。');
          for (const date of keys.slice(0, 2000)) {
            const skip = input.planSkips[date];
            if (!isValidDateStr(date) || !isPlainObject(skip) || !['strength', 'run', 'rest'].includes(skip.type) || !isFiniteNumber(skip.at)) {
              push(`${date} 的跳过标记格式无效。`);
              continue;
            }
            out.planSkips[date] = { at: skip.at, type: skip.type };
          }
        }
      }

      /* in-progress strength drafts */
      if (input.strengthDrafts !== undefined && input.strengthDrafts !== null) {
        if (!isPlainObject(input.strengthDrafts)) {
          push('力量训练草稿（strengthDrafts）格式无效。');
        } else {
          const dates = Object.keys(input.strengthDrafts);
          if (dates.length > 200) push('力量训练草稿数量过多。');
          for (const date of dates.slice(0, 200)) {
            if (!isValidDateStr(date)) { push(`力量训练草稿的日期「${date}」无效。`); continue; }
            const clean = sanitizeStrengthDraft(input.strengthDrafts[date], date, `${date} 的力量训练草稿`, push);
            if (clean) out.strengthDrafts[date] = clean;
          }
        }
      }

      /* optional post-run snack drafts */
      if (input.runSnackDrafts !== undefined && input.runSnackDrafts !== null) {
        if (!isPlainObject(input.runSnackDrafts)) {
          push('跑后加餐草稿（runSnackDrafts）格式无效。');
        } else {
          const keys = Object.keys(input.runSnackDrafts);
          if (keys.length > 500) push('跑后加餐草稿数量过多。');
          for (const logId of keys.slice(0, 500)) {
            const d = input.runSnackDrafts[logId];
            const where = `跑后加餐草稿 ${logId}`;
            if (!ID_RE.test(logId) || !isPlainObject(d) || !isValidDateStr(d.date) || !Array.isArray(d.items) || d.items.length < 1 || d.items.length > 10) {
              push(`${where}格式无效。`);
              continue;
            }
            const items = [];
            let ok = true;
            for (const item of d.items) {
              if (!isPlainObject(item) || typeof item.foodId !== 'string' || !item.foodId || item.foodId.length > 100 || !isFiniteNumber(item.qty) || item.qty <= 0 || item.qty > 100000 || typeof item.checked !== 'boolean') {
                push(`${where}的某一项格式无效。`); ok = false; break;
              }
              items.push({ foodId: item.foodId, qty: cleanNum(item.qty, 3), checked: item.checked });
            }
            if (!ok) continue;
            out.runSnackDrafts[logId] = {
              date: d.date, createdAt: isFiniteNumber(d.createdAt) ? d.createdAt : Date.now(),
              updatedAt: isFiniteNumber(d.updatedAt) ? d.updatedAt : Date.now(), items
            };
          }
        }
      }

      if (errors.length) return { ok: false, errors };
      return { ok: true, state: out };
    }

    function buildBackupObject() {
      return { app: APP_NAME, schema: DATA_VERSION, exportedAt: new Date().toISOString(), data: state };
    }

    function persistState() {
      try {
        if (runtime.blocked) throw new Error('storage blocked');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        runtime.writeFailed = false;
        return true;
      } catch (err) {
        runtime.writeFailed = true;
        // A failed write must not leave the previous success toast as the only visible feedback.
        setTimeout(() => {
          if (runtime.writeFailed) showToast('保存到本机失败：本次更改仅在当前页面有效，请立即到设置导出 JSON 备份', 'error');
        }, 0);
        return false;
      } finally {
        updateStorageBanner();
      }
    }

    function loadStoredState() {
      let raw = null;
      try {
        raw = localStorage.getItem(STORAGE_KEY);
      } catch (err) {
        runtime.blocked = true;
        state = blankState();
        return;
      }
      if (raw == null) {
        state = blankState();
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        const result = validateState(parsed);
        if (result.ok) {
          state = result.state;
        } else {
          state = blankState();
          runtime.loadIssue = '检测到本机原有数据无法读取，暂未加载。可到设置用 JSON 备份恢复；继续记录会覆盖原数据。';
        }
      } catch (err) {
        state = blankState();
        runtime.loadIssue = '检测到本机原有数据无法读取，暂未加载。可到设置用 JSON 备份恢复；继续记录会覆盖原数据。';
      }
    }

    /* ---------- Food and meal data ---------- */
    function basisUnit(basis) {
      return isBasisKey(basis) ? BASIS_INFO[basis].unit : 'g';
    }

    function applyFoodOverride(base) {
      const ov = state && state.foodOverrides ? state.foodOverrides[base.id] : null;
      if (!ov) return base;
      return {
        ...base, state: ov.state, estimated: ov.estimated,
        kcal: ov.kcal, protein: ov.protein, carbs: ov.carbs, fat: ov.fat, veg: ov.veg,
        servingGrams: ov.servingGrams == null ? null : ov.servingGrams,
        pricing: ov.pricing == null ? null : { ...ov.pricing }, price: null, overridden: true
      };
    }

    function getCoreFood(id) {
      return hasOwn(BUILTIN_FOOD_MAP, id) ? applyFoodOverride(BUILTIN_FOOD_MAP[id]) : null;
    }

    function allFoods() {
      return [...state.customFoods, ...BUILTIN_FOODS.map(applyFoodOverride)];
    }

    function findFoodById(id) {
      const custom = state.customFoods.find(f => f.id === id);
      if (custom) return custom;
      if (hasOwn(BUILTIN_FOOD_MAP, id)) return applyFoodOverride(BUILTIN_FOOD_MAP[id]);
      return null;
    }

    function isBuiltinFoodId(id) {
      return hasOwn(BUILTIN_FOOD_MAP, id) && !state.customFoods.some(f => f.id === id);
    }

    function isOverriddenBuiltin(id) {
      return hasOwn(BUILTIN_FOOD_MAP, id) && hasOwn(state.foodOverrides, id);
    }

    function customFoodsOnly() {
      return state.customFoods;
    }

    function foodAliases(food) {
      if (Array.isArray(food.aliases)) return food.aliases;
      const builtin = BUILTIN_FOOD_MAP[food.id];
      return builtin && builtin.aliases ? builtin.aliases : [];
    }

    function foodCategory(food) {
      if (food.category) return food.category;
      return '我的';
    }

    function normalizePricingSnapshot(p) {
      if (!isPlainObject(p) || !PRICE_MODES.includes(p.mode) || !isFiniteNumber(p.amount) || p.amount < 0 || p.amount > 10000000) return null;
      let packNet = isFiniteNumber(p.packNet) && p.packNet > 0 && p.packNet <= 10000000 ? cleanNum(p.packNet, 3) : null;
      let packUnit = typeof p.packUnit === 'string' && PACK_UNITS.includes(p.packUnit) ? p.packUnit : '';
      if (p.mode !== 'box') { packNet = null; packUnit = ''; }
      return { mode: p.mode, amount: cleanNum(p.amount, 4), packNet, packUnit };
    }

    function foodPricing(food) {
      if (!food) return null;
      if (food.pricing && typeof food.pricing === 'object') {
        const p = normalizePricingSnapshot(food.pricing);
        if (p) return p;
      }
      if (isFiniteNumber(food.price)) {
        return { mode: legacyModeForBasis(food.basis), amount: cleanNum(food.price, 4), packNet: null, packUnit: '' };
      }
      return null;
    }

    function itemPricingSnapshot(item) {
      if (!item) return null;
      if (item.pricing && typeof item.pricing === 'object') {
        const p = normalizePricingSnapshot(item.pricing);
        if (p) return p;
      }
      if (isFiniteNumber(item.price)) {
        return { mode: legacyModeForBasis(item.basis), amount: cleanNum(item.price, 4), packNet: null, packUnit: '' };
      }
      return null;
    }

    function isPriceModeAllowed(mode, basis) {
      if (!PRICE_MODES.includes(mode)) return false;
      if (basis === '100g') return ['jin', 'kg', 'box', 'per100g'].includes(mode);
      if (basis === '100ml') return ['box', 'per100ml'].includes(mode);
      if (isCountBasis(basis)) return ['jin', 'kg', 'piece', 'box'].includes(mode);
      return false;
    }

    function priceModeLabel(mode, basis) {
      const unit = isBasisKey(basis) ? BASIS_INFO[basis].unit : '份';
      if (mode === 'jin') return '元/斤';
      if (mode === 'kg') return '元/kg';
      if (mode === 'piece') return `元/${unit}`;
      if (mode === 'box') return '元/盒';
      if (mode === 'per100g') return '元/100 g';
      if (mode === 'per100ml') return '元/100 ml';
      return '未设价';
    }

    function priceModeOptionsForBasis(basis, currentMode = '') {
      if (basis === '100g') {
        return [['jin', '元/斤（500 g）'], ['kg', '元/kg'], ['box', '元/盒'], ['per100g', '元/100 g']].map(([v, l]) => ({ value: v, label: l }));
      }
      if (basis === '100ml') {
        return [['box', '元/盒'], ['per100ml', '元/100 ml']].map(([v, l]) => ({ value: v, label: l }));
      }
      const u = isBasisKey(basis) ? BASIS_INFO[basis].unit : '个';
      const opts = [['piece', `元/${u}`], ['jin', '元/斤（按可食克重）'], ['kg', '元/kg（按可食克重）'], ['box', '元/盒（按净含量）']];
      return opts.map(([v, l]) => ({ value: v, label: l }));
    }

    function resolvePricing(pricing, basis, servingGrams = null) {
      const fail = (reason, detail) => ({ ok: false, costPerBasis: null, reason, detail });
      if (!pricing) return fail('missing_price', '缺单价');
      if (!PRICE_MODES.includes(pricing.mode) || !isFiniteNumber(pricing.amount) || pricing.amount < 0) return fail('missing_price', '缺单价');
      const amount = pricing.amount;
      const mode = pricing.mode;
      if (mode === 'per100g') return basis === '100g' ? { ok: true, costPerBasis: amount, reason: null, detail: '' } : fail('missing_conversion', '计价口径与食材不一致');
      if (mode === 'per100ml') return basis === '100ml' ? { ok: true, costPerBasis: amount, reason: null, detail: '' } : fail('missing_conversion', '计价口径与食材不一致');
      if (mode === 'piece') return isCountBasis(basis) ? { ok: true, costPerBasis: amount, reason: null, detail: '' } : fail('missing_conversion', '按份计价需要按个/根/碗记录');
      if (mode === 'jin' || mode === 'kg') {
        const mass = mode === 'jin' ? 500 : 1000;
        if (basis === '100g') return { ok: true, costPerBasis: amount * (100 / mass), reason: null, detail: '' };
        if (isCountBasis(basis)) {
          if (!(isFiniteNumber(servingGrams) && servingGrams > 0)) return fail('missing_conversion', `按${mode === 'jin' ? '斤' : 'kg'}计价缺每份可食克重`);
          return { ok: true, costPerBasis: amount * (servingGrams / mass), reason: null, detail: '' };
        }
        return fail('missing_conversion', `每100 ml无法直接换算为${mode === 'jin' ? '斤' : 'kg'}价`);
      }
      if (mode === 'box') {
        if (!(isFiniteNumber(pricing.packNet) && pricing.packNet > 0) || !pricing.packUnit) return fail('missing_conversion', '盒装缺净含量或单位');
        const net = pricing.packNet;
        const pu = pricing.packUnit;
        let basisUnits = null;
        if (basis === '100g') {
          if (pu === 'g' || pu === 'kg') basisUnits = (pu === 'kg' ? net * 1000 : net) / 100;
          else if (isCountBasis(pu)) {
            if (!(isFiniteNumber(servingGrams) && servingGrams > 0)) return fail('missing_conversion', '盒装按份换算缺每份可食克重');
            basisUnits = (net * servingGrams) / 100;
          }
        } else if (basis === '100ml') {
          if (pu === 'ml') basisUnits = net / 100;
        } else if (isCountBasis(basis)) {
          if (pu === basis) basisUnits = net;
          else if (pu === 'g' || pu === 'kg') {
            if (!(isFiniteNumber(servingGrams) && servingGrams > 0)) return fail('missing_conversion', '盒装按重量换算缺每份可食克重');
            basisUnits = (pu === 'kg' ? net * 1000 : net) / servingGrams;
          } else if (isCountBasis(pu)) {
            return fail('missing_conversion', '盒装净含量单位与食材份量单位不一致');
          }
        }
        if (!(isFiniteNumber(basisUnits) && basisUnits > 0)) return fail('missing_conversion', '盒装净含量单位无法换算');
        return { ok: true, costPerBasis: amount / basisUnits, reason: null, detail: '' };
      }
      return fail('missing_price', '缺单价');
    }

    function pricingSummaryText(pricing, basis) {
      if (!pricing) return '未设单价';
      const label = priceModeLabel(pricing.mode, basis);
      let suffix = '';
      if (pricing.mode === 'box') {
        suffix = pricing.packNet > 0 && pricing.packUnit
          ? `（${plainNum(pricing.packNet, 2)} ${pricing.packUnit}/盒）`
          : '（净含量/单位未填）';
      }
      return `¥${fmtNum(pricing.amount, 2, 2)}${label.replace('元', '')}${suffix}`;
    }

    function priceReasonText(info) {
      if (!info || info.ok) return '';
      return info.reason === 'missing_price' ? '缺单价' : `缺换算比例：${info.detail || '无法换算'}`;
    }

    function priceConversionText(pricing, basis, servingGrams = null) {
      const res = resolvePricing(pricing, basis, servingGrams);
      if (!res.ok) return `未计价 · ${priceReasonText(res)}`;
      const unit = isCountBasis(basis) ? `/${BASIS_INFO[basis].unit}` : (basis === '100ml' ? '/100 ml' : '/100 g');
      return `折合 ¥${fmtNum(res.costPerBasis, 2, 2)}${unit}`;
    }

    function priceEditorHTML(pricing, basis) {
      const p = pricing ? normalizePricingSnapshot(pricing) : null;
      let mode = p && isPriceModeAllowed(p.mode, basis) ? p.mode : defaultPriceModeForBasis(basis);
      const opts = priceModeOptionsForBasis(basis, mode);
      if (!opts.some(o => o.value === mode)) opts.unshift({ value: mode, label: priceModeLabel(mode, basis) });
      if (mode === 'box' && !opts.some(o => o.value === 'box')) opts.push({ value: 'box', label: '元/盒' });
      const amount = p ? plainNum(p.amount, 4) : '';
      const boxNet = p && p.mode === 'box' && isFiniteNumber(p.packNet) && p.packNet > 0 ? plainNum(p.packNet, 2) : '';
      const boxUnit = p && p.mode === 'box' && p.packUnit ? p.packUnit : '';
      return `<div class="price-fields" data-price-editor data-basis="${basis}">
        <div class="custom-two">
          <div class="field">
            <label>计价方式</label>
            <select class="input" data-price-mode>${opts.map(o => `<option value="${o.value}"${o.value === mode ? ' selected' : ''}>${o.label}</option>`).join('')}</select>
          </div>
          <div class="field">
            <label>单价 <span class="field-aside" data-price-mode-hint>${priceModeLabel(mode, basis)}</span></label>
            <input class="input" type="number" inputmode="decimal" step="any" min="0" data-price-amount value="${amount}" placeholder="留空表示未设价">
          </div>
        </div>
        <div class="price-box-fields" data-box-fields${mode === 'box' ? '' : ' hidden'}>
          <div class="custom-two">
            <div class="field">
              <label>每盒净含量</label>
              <input class="input" type="number" inputmode="decimal" step="any" min="0" data-pack-net value="${boxNet}" placeholder="如 250 或 10">
            </div>
            <div class="field">
              <label>净含量单位</label>
              <select class="input" data-pack-unit>
                <option value="">请选择单位</option>
                ${PACK_UNITS.map(u => `<option value="${u}"${u === boxUnit ? ' selected' : ''}>${u}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
        <p class="price-editor-preview" data-price-preview></p>
      </div>`;
    }

    function readPriceEditor(editorEl) {
      if (!editorEl) return { ok: true, pricing: null };
      const modeEl = editorEl.querySelector('[data-price-mode]');
      const amountEl = editorEl.querySelector('[data-price-amount]');
      const mode = modeEl ? modeEl.value : '';
      const raw = amountEl ? amountEl.value.trim() : '';
      if (!PRICE_MODES.includes(mode)) return { ok: false, error: '请选择有效的计价方式。' };
      if (raw === '') return { ok: true, pricing: null };
      const amount = Number(raw);
      if (!Number.isFinite(amount) || amount < 0 || amount > 10000000) return { ok: false, error: '单价请填写不小于 0 的数字，或留空表示未设价。' };
      let packNet = null;
      let packUnit = '';
      if (mode === 'box') {
        const netRaw = (editorEl.querySelector('[data-pack-net]') || {}).value || '';
        const net = Number(String(netRaw).trim());
        if (String(netRaw).trim() !== '') {
          if (!Number.isFinite(net) || net <= 0 || net > 10000000) return { ok: false, error: '盒装净含量请填写大于 0 的数字，或留空（将显示未计价）。' };
          packNet = cleanNum(net, 3);
        }
        const unitEl = editorEl.querySelector('[data-pack-unit]');
        packUnit = unitEl && PACK_UNITS.includes(unitEl.value) ? unitEl.value : '';
      }
      return { ok: true, pricing: { mode, amount: cleanNum(amount, 4), packNet, packUnit } };
    }

    function syncPriceEditorUI(editorEl, servingGrams = null) {
      if (!editorEl) return;
      const basis = editorEl.dataset.basis || '100g';
      const modeEl = editorEl.querySelector('[data-price-mode]');
      const boxEl = editorEl.querySelector('[data-box-fields]');
      const hintEl = editorEl.querySelector('[data-price-mode-hint]');
      const prevEl = editorEl.querySelector('[data-price-preview]');
      const mode = modeEl ? modeEl.value : '';
      if (boxEl) boxEl.hidden = mode !== 'box';
      if (hintEl) hintEl.textContent = priceModeLabel(mode, basis);
      if (!prevEl) return;
      const read = readPriceEditor(editorEl);
      if (!read.ok) {
        prevEl.textContent = read.error;
        prevEl.classList.add('warn');
        return;
      }
      if (!read.pricing) {
        prevEl.textContent = '未设价：这一项会显示「未计价 · 缺单价」，不会被当作 0 元。';
        prevEl.classList.add('warn');
        return;
      }
      const res = resolvePricing(read.pricing, basis, servingGrams);
      prevEl.textContent = `${pricingSummaryText(read.pricing, basis)} · ${priceConversionText(read.pricing, basis, servingGrams)}`;
      prevEl.classList.toggle('warn', !res.ok);
    }

    function foodOverrideFromEffective(food) {
      return {
        state: food.state || '', estimated: !!food.estimated,
        kcal: food.kcal == null ? null : food.kcal, protein: food.protein == null ? null : food.protein,
        carbs: food.carbs == null ? null : food.carbs, fat: food.fat == null ? null : food.fat, veg: food.veg == null ? null : food.veg,
        servingGrams: isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? food.servingGrams : null,
        pricing: foodPricing(food)
      };
    }

    function saveFoodPricing(foodId, pricing) {
      const norm = pricing ? normalizePricingSnapshot(pricing) : null;
      const custom = state.customFoods.find(f => f.id === foodId);
      if (custom) {
        custom.pricing = norm;
        custom.price = null;
        return true;
      }
      const base = BUILTIN_FOOD_MAP[foodId];
      if (!base) return false;
      const existing = state.foodOverrides[foodId];
      if (existing) {
        existing.pricing = norm;
      } else {
        const eff = applyFoodOverride(base);
        state.foodOverrides[foodId] = { ...foodOverrideFromEffective(eff), pricing: norm };
      }
      return true;
    }

    function makeItemFromFood(food, qty, options) {
      const opts = options && typeof options === 'object' ? options : {};
      const basis = food.basis;
      const info = isBasisKey(basis) ? BASIS_INFO[basis] : null;
      if (!info) return null;
      const count = isCountBasis(basis);
      const refServingGrams = count && isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? cleanNum(food.servingGrams, 3) : null;
      let servingGrams = null;
      if (count) {
        if (hasOwn(opts, 'servingGrams')) {
          servingGrams = isFiniteNumber(opts.servingGrams) && opts.servingGrams > 0 ? cleanNum(opts.servingGrams, 3) : null;
        } else {
          servingGrams = refServingGrams;
        }
      }
      const pricing = hasOwn(opts, 'pricing') ? (opts.pricing ? normalizePricingSnapshot(opts.pricing) : null) : foodPricing(food);
      return {
        id: uid('i'),
        foodId: food.id,
        name: food.name,
        qty: cleanNum(qty, 3),
        unit: info.unit,
        basis,
        state: food.state || '',
        estimated: !!food.estimated,
        kcal: food.kcal == null ? null : food.kcal,
        protein: food.protein == null ? null : food.protein,
        carbs: food.carbs == null ? null : food.carbs,
        fat: food.fat == null ? null : food.fat,
        veg: food.veg == null ? null : food.veg,
        price: null,
        pricing: pricing ? { ...pricing } : null,
        servingGrams,
        refServingGrams
      };
    }

    function itemChosenServing(item) {
      if (!item || !isCountBasis(item.basis)) return null;
      if (isFiniteNumber(item.servingGrams) && item.servingGrams > 0) return item.servingGrams;
      if (item.refServingGrams == null) {
        const food = findFoodById(item.foodId);
        if (food && isFiniteNumber(food.servingGrams) && food.servingGrams > 0) return food.servingGrams;
      }
      return null;
    }

    function itemNutrientScale(item) {
      if (!isCountBasis(item.basis)) return 1;
      if (isFiniteNumber(item.refServingGrams) && item.refServingGrams > 0 && isFiniteNumber(item.servingGrams) && item.servingGrams > 0) {
        return item.servingGrams / item.refServingGrams;
      }
      return 1;
    }

    function itemDisplayEdibleGrams(item, qtyOverride) {
      const qty = qtyOverride == null ? item.qty : qtyOverride;
      if (isCountBasis(item.basis)) {
        const g = itemChosenServing(item);
        return g ? qty * g : null;
      }
      return item.basis === '100g' ? qty : null;
    }

    function factorFor(qty, basis) {
      return isCountBasis(basis) ? qty : qty / 100;
    }

    function calculateItemLike(item, qtyOverride, pricingOverride) {
      const qty = qtyOverride == null ? item.qty : qtyOverride;
      const count = isCountBasis(item.basis);
      const scale = itemNutrientScale(item);
      const nutrientFactor = count ? qty * scale : qty / 100;
      const costFactor = count ? qty : qty / 100;
      const pricing = pricingOverride === undefined ? itemPricingSnapshot(item) : (pricingOverride ? normalizePricingSnapshot(pricingOverride) : null);
      const costServing = count && isFiniteNumber(item.servingGrams) && item.servingGrams > 0 ? item.servingGrams : null;
      const costInfo = resolvePricing(pricing, item.basis, costServing);
      const out = {
        factor: nutrientFactor, cost: costInfo.ok ? costInfo.costPerBasis * costFactor : null, costInfo,
        edibleG: count ? (isFiniteNumber(item.servingGrams) && item.servingGrams > 0 ? qty * item.servingGrams : null) : (item.basis === '100g' ? qty : null)
      };
      for (const key of NUTRIENT_KEYS) out[key] = item[key] == null ? null : item[key] * nutrientFactor;
      return out;
    }

    function emptyAgg() {
      const agg = {};
      for (const key of [...NUTRIENT_KEYS, 'cost']) agg[key] = { value: 0, missing: 0 };
      return agg;
    }

    function aggregateItems(items) {
      const agg = emptyAgg();
      for (const item of items) {
        const c = calculateItemLike(item);
        for (const key of [...NUTRIENT_KEYS, 'cost']) {
          if (c[key] == null) agg[key].missing += 1;
          else agg[key].value += c[key];
        }
      }
      for (const key of [...NUTRIENT_KEYS, 'cost']) agg[key].value = cleanNum(agg[key].value, key === 'cost' ? 4 : 3);
      return agg;
    }

    function mergeAgg(target, part) {
      for (const key of [...NUTRIENT_KEYS, 'cost']) {
        target[key].value = cleanNum(target[key].value + part[key].value, key === 'cost' ? 4 : 3);
        target[key].missing += part[key].missing;
      }
      return target;
    }

    function getDayDiet(date) {
      const agg = emptyAgg();
      let confirmedMeals = 0;
      let confirmedItems = 0;
      const day = state.meals[date];
      if (day) {
        for (const meal of MEALS) {
          const m = day[meal.id];
          if (m && m.status === 'confirmed') {
            confirmedMeals += 1;
            confirmedItems += m.items.length;
            mergeAgg(agg, aggregateItems(m.items));
          }
        }
      }
      return { agg, confirmedMeals, confirmedItems };
    }

    function metricText(agg, metric, decimals, withPlus = true) {
      const value = cleanNum(agg[metric].value, decimals);
      const plus = withPlus && agg[metric].missing > 0 ? '+' : '';
      return `${fmtNum(value, decimals)}${plus}`;
    }

    function goalHasTarget(goal) {
      return !!(goal && goal.enabled && (goal.min != null || goal.max != null));
    }

    function goalTargetText(goalKey, goal, includeUnit = true, explicitUnset = '未设目标') {
      const meta = GOALS[goalKey];
      if (!goalHasTarget(goal)) return explicitUnset;
      const unit = includeUnit ? ` ${meta.unit}` : '';
      if (goal.min != null && goal.max != null) return `${fmtNum(goal.min, meta.decimals)}–${fmtNum(goal.max, meta.decimals)}${unit}`;
      if (goal.min != null) return `${fmtNum(goal.min, meta.decimals)}${unit}`;
      return `≤ ${fmtNum(goal.max, meta.decimals)}${unit}`;
    }

    function evalGoal(goalKey, agg) {
      const meta = GOALS[goalKey];
      const goal = state.settings.goals[goalKey];
      if (!goalHasTarget(goal)) {
        return { configured: false, tone: 'off', text: '未设目标', pct: 0, actual: cleanNum(agg[meta.metric].value, meta.decimals), missing: agg[meta.metric].missing };
      }
      const actual = cleanNum(agg[meta.metric].value, meta.decimals);
      const missing = agg[meta.metric].missing;
      const min = goal.min;
      const max = goal.max;
      let pctBase = max != null ? max : min;
      let pct = 0;
      if (pctBase != null && pctBase > 0) pct = clamp((actual / pctBase) * 100, 0, 100);
      if (missing > 0) {
        return { configured: true, tone: 'pending', text: '待补充', pct, actual, missing };
      }
      const eps = 1e-9;
      let tone = 'within', text = '';
      if (min != null && max != null) {
        if (actual < min - eps) { tone = 'under'; text = `还差 ${fmtNum(min - actual, meta.decimals)} ${meta.unit}`; }
        else if (actual > max + eps) { tone = 'over'; text = `超出 ${fmtNum(actual - max, meta.decimals)} ${meta.unit}`; }
        else { tone = 'within'; text = '已在范围内'; }
      } else if (min != null) {
        if (actual < min - eps) { tone = 'under'; text = `还差 ${fmtNum(min - actual, meta.decimals)} ${meta.unit}`; }
        else { tone = 'within'; text = '已达标'; }
      } else if (max != null) {
        if (actual > max + eps) { tone = 'over'; text = `超出 ${fmtNum(actual - max, meta.decimals)} ${meta.unit}`; }
        else { tone = 'within'; text = '未超出上限'; }
      }
      if (tone === 'within' && pctBase === 0) pct = 100;
      return { configured: true, tone, text, pct, actual, missing };
    }

    function costLabel(agg) {
      return `¥${fmtNum(agg.cost.value, 2, 2)}`;
    }

    function deepClone(value) {
      return JSON.parse(JSON.stringify(value));
    }

    function templateRefFromItem(item) {
      return {
        foodId: item.foodId,
        name: item.name,
        qty: item.qty,
        basis: item.basis,
        unit: item.unit,
        servingGrams: isCountBasis(item.basis) && isFiniteNumber(item.servingGrams) && item.servingGrams > 0 ? item.servingGrams : null,
        fallback: deepClone(item)
      };
    }

    function resolvedServingForRef(ref) {
      if (!isCountBasis(ref.basis)) return null;
      if (isFiniteNumber(ref.servingGrams) && ref.servingGrams > 0) return ref.servingGrams;
      const food = findFoodById(ref.foodId);
      if (food && isFiniteNumber(food.servingGrams) && food.servingGrams > 0) return food.servingGrams;
      return null;
    }

    function resolveTemplateRef(ref, overrides = {}) {
      const qty = overrides.qty != null ? overrides.qty : ref.qty;
      if (!(isFiniteNumber(qty) && qty > 0)) return null;
      const hasServingOverride = hasOwn(overrides, 'servingGrams');
      const serving = hasServingOverride ? overrides.servingGrams : resolvedServingForRef(ref);
      const fallback = ref.fallback || null;
      if (fallback && fallback.kind === 'pot') {
        const item = deepClone(fallback);
        item.id = uid('i');
        item.qty = cleanNum(qty, 3);
        return item;
      }
      const food = findFoodById(ref.foodId);
      if (food) {
        const options = isCountBasis(food.basis) ? { servingGrams: serving } : {};
        return makeItemFromFood(food, qty, options);
      }
      if (fallback) {
        const item = deepClone(fallback);
        item.id = uid('i');
        item.qty = cleanNum(qty, 3);
        if (isCountBasis(item.basis) && hasServingOverride) {
          if (!(isFiniteNumber(item.refServingGrams) && item.refServingGrams > 0) && isFiniteNumber(item.servingGrams) && item.servingGrams > 0) {
            item.refServingGrams = item.servingGrams;
          }
          item.servingGrams = isFiniteNumber(serving) && serving > 0 ? cleanNum(serving, 3) : null;
        }
        return item;
      }
      return null;
    }

    function createStarterPrepDraft() {
      const items = [];
      for (const row of PREP_STARTER_ROWS) {
        const food = findFoodById(row.foodId);
        if (!food) continue;
        const serving = isCountBasis(food.basis) && isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? food.servingGrams : null;
        items.push({
          id: uid('prep'), foodId: food.id, name: food.name, qty: row.qty, basis: food.basis, unit: BASIS_INFO[food.basis].unit,
          servingGrams: serving, mealId: row.mealId, checked: true
        });
      }
      return { items, applied: { breakfast: false, lunch: false, dinner: false, snack: false }, updatedAt: Date.now() };
    }

    function resolvePrepRow(row) {
      const food = findFoodById(row.foodId);
      if (!food) return null;
      const options = isCountBasis(food.basis) ? { servingGrams: row.servingGrams == null ? null : row.servingGrams } : {};
      return makeItemFromFood(food, row.qty, options);
    }

    function todaysIngredientIds(date) {
      const ids = new Set();
      const day = state.meals[date];
      if (day) for (const meal of MEALS) {
        const m = day[meal.id];
        if (m && Array.isArray(m.items)) for (const item of m.items) ids.add(item.foodId);
      }
      const prep = state.mealPrepDrafts[date];
      if (prep && Array.isArray(prep.items)) for (const row of prep.items) if (row.checked) ids.add(row.foodId);
      return ids;
    }

    function buildSupplementInfo(nutrientKey, date, diet) {
      const meta = GOALS[nutrientKey];
      const goal = state.settings.goals[nutrientKey];
      if (!goalHasTarget(goal) || goal.min == null) return { nutrientKey, status: 'no_goal', label: meta.label, unit: meta.unit };
      if (diet.agg[meta.metric].missing > 0) return { nutrientKey, status: 'pending', label: meta.label, unit: meta.unit, target: goal.min };
      const actual = cleanNum(diet.agg[meta.metric].value, meta.decimals);
      const target = cleanNum(goal.min, meta.decimals);
      if (actual >= target - 1e-9) return { nutrientKey, status: 'met', label: meta.label, unit: meta.unit, actual, target };
      const gap = cleanNum(target - actual, meta.decimals);
      const existingIds = todaysIngredientIds(date);
      const valid = [];
      const unavailable = [];
      const coreIds = SUPPLEMENT_FOODS[nutrientKey] || [];
      let order = 0;
      for (const foodId of coreIds) {
        const food = getCoreFood(foodId);
        if (!food) continue;
        const valuePerBasis = food[meta.metric];
        const hasIngredient = existingIds.has(foodId);
        const pricing = foodPricing(food);
        if (!(isFiniteNumber(valuePerBasis) && valuePerBasis > 0)) {
          unavailable.push({ foodId, name: food.name, reason: `缺少有效的${meta.label}数据`, hasIngredient });
          order += 1;
          continue;
        }
        let qty = null;
        let portionText = '';
        let portionSub = '';
        if (isCountBasis(food.basis)) {
          qty = Math.max(1, Math.ceil(gap / valuePerBasis - 1e-9));
          const word = foodId === 'b-egg' ? '枚' : food.basis;
          portionText = `${qty} ${word}`;
          const g = isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? qty * food.servingGrams : null;
          portionSub = g ? `约 ${fmtNum(g, 0)} g 可食` : '每份可食克重待补充';
        } else if (food.basis === '100g') {
          const grams = Math.max(5, Math.ceil((gap / valuePerBasis * 100) / 5 - 1e-9) * 5);
          qty = grams;
          portionText = `${fmtNum(grams, 0)} g`;
          portionSub = `每 100 g 含 ${fmtNum(valuePerBasis, 1)} g ${meta.label}`;
        } else if (food.basis === '100ml') {
          const ml = Math.max(10, Math.ceil((gap / valuePerBasis * 100) / 10 - 1e-9) * 10);
          qty = ml;
          portionText = `${fmtNum(ml, 0)} ml`;
          portionSub = `每 100 ml 含 ${fmtNum(valuePerBasis, 1)} g ${meta.label}`;
        } else {
          unavailable.push({ foodId, name: food.name, reason: '份量口径无法换算', hasIngredient });
          order += 1;
          continue;
        }
        const opts = isCountBasis(food.basis) ? { servingGrams: isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? food.servingGrams : null } : {};
        const item = makeItemFromFood(food, qty, opts);
        const calc = item ? calculateItemLike(item) : null;
        if (!calc || calc[meta.metric] == null || calc[meta.metric] <= 0) {
          unavailable.push({ foodId, name: food.name, reason: `缺少有效的${meta.label}数据`, hasIngredient });
          order += 1;
          continue;
        }
        const costKnown = calc.cost != null;
        const priority = costKnown ? (hasIngredient ? 0 : 1) : (hasIngredient ? 2 : 3);
        valid.push({
          foodId, name: food.name, basis: food.basis, unit: food.unit || BASIS_INFO[food.basis].unit, qty,
          servingGrams: isCountBasis(food.basis) ? (isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? food.servingGrams : null) : null,
          portionText, portionSub, selectedActual: cleanNum(calc[meta.metric], 1), over: cleanNum(calc[meta.metric] - gap, 1),
          costKnown, costValue: costKnown ? calc.cost : null, costInfo: calc.costInfo,
          kcal: calc.kcal == null ? null : cleanNum(calc.kcal, 0), protein: calc.protein == null ? null : cleanNum(calc.protein, 1),
          carbs: calc.carbs == null ? null : cleanNum(calc.carbs, 1), fat: calc.fat == null ? null : cleanNum(calc.fat, 1),
          veg: calc.veg == null ? null : cleanNum(calc.veg, 1), edibleG: itemDisplayEdibleGrams(item, qty),
          hasIngredient, pricing, pricingSummary: pricingSummaryText(pricing, food.basis), priority, order
        });
        order += 1;
      }
      valid.sort((a, b) => (a.priority - b.priority) || (a.order - b.order));
      return {
        nutrientKey, status: 'gap', label: meta.label, unit: meta.unit, actual, target, gap,
        priced: valid.filter(c => c.costKnown), unpriced: valid.filter(c => !c.costKnown), unavailable
      };
    }

    function ensureMealDay(date) {
      if (!state.meals[date]) state.meals[date] = emptyDayMeals();
      for (const meal of MEALS) {
        if (!state.meals[date][meal.id]) state.meals[date][meal.id] = emptyMeal();
      }
      return state.meals[date];
    }

    function ensureStarterDrafts(date) {
      if (date !== todayStr() || hasOwn(state.meals, date)) return false;
      const day = emptyDayMeals();
      for (const meal of MEALS) {
        const qty = STARTER_RICE_GRAMS[meal.id];
        if (qty > 0) {
          const item = makeItemFromFood(BUILTIN_FOOD_MAP['b-rice-cooked'], qty, null);
          day[meal.id] = { status: 'draft', items: [item] };
        }
      }
      state.meals[date] = day;
      return true;
    }

    /* ---------- Goals form ---------- */
    function goalsFormHTML(goals, idPrefix = 'goal') {
      return `<div class="goals-form" data-goals-form>${GOAL_KEYS.map(key => {
        const meta = GOALS[key];
        const g = goals[key] || { enabled: false, min: null, max: null };
        const disabled = g.enabled ? '' : ' disabled';
        const id = `${idPrefix}-${key}`;
        const minLabel = meta.range ? '最低' : (key === 'fat' ? '自填' : '目标');
        const hint = meta.range ? (key === 'veg' ? '下限–上限' : '最低–最高') : (key === 'fat' ? '可留空' : '留空则不计');
        const minInput = `<div class="input-unit"><input id="${id}-min" type="number" inputmode="decimal" step="any" min="0" data-goal-key="${key}" data-goal-bound="min" value="${g.min == null ? '' : plainNum(g.min, 4)}" placeholder="${minLabel}" aria-label="${meta.label}${meta.range ? '最低值' : '目标'}"${disabled}><span>${meta.unit}</span></div>`;
        const maxInput = meta.range ? `<span class="range-sep">至</span><div class="input-unit"><input id="${id}-max" type="number" inputmode="decimal" step="any" min="0" data-goal-key="${key}" data-goal-bound="max" value="${g.max == null ? '' : plainNum(g.max, 4)}" placeholder="最高" aria-label="${meta.label}最高值"${disabled}><span>${meta.unit}</span></div>` : `<span class="goal-hint">${hint}</span>`;
        return `<div class="goal-edit${g.enabled ? '' : ' is-off'}" data-goal-row="${key}">
          <div class="goal-edit-head">
            <div class="goal-edit-name"><strong>${meta.label}</strong><span>${key === 'fat' ? '记录实际克数 · 目标可自填' : meta.typeHint}</span></div>
            <label class="switch" aria-label="${meta.label}目标开关"><input type="checkbox" data-goal-enabled="${key}"${g.enabled ? ' checked' : ''}><span class="switch-track"></span></label>
          </div>
          <div class="goal-bounds">${minInput}${maxInput}</div>
        </div>`;
      }).join('')}</div>`;
    }

    function syncGoalRow(root, key) {
      const row = root.querySelector(`[data-goal-row="${key}"]`);
      if (!row) return;
      const enabledEl = row.querySelector(`[data-goal-enabled="${key}"]`);
      const enabled = !!(enabledEl && enabledEl.checked);
      row.classList.toggle('is-off', !enabled);
      row.querySelectorAll('input[data-goal-bound]').forEach(input => { input.disabled = !enabled; });
    }

    function syncAllGoalRows(root) {
      for (const key of GOAL_KEYS) syncGoalRow(root, key);
    }

    function readGoalsForm(root) {
      const goals = {};
      let error = '';
      for (const key of GOAL_KEYS) {
        const meta = GOALS[key];
        const enabledEl = root.querySelector(`[data-goal-enabled="${key}"]`);
        const enabled = !!(enabledEl && enabledEl.checked);
        const g = { enabled, min: null, max: null };
        for (const bound of ['min', 'max']) {
          if (bound === 'max' && !meta.range) continue;
          const el = root.querySelector(`[data-goal-key="${key}"][data-goal-bound="${bound}"]`);
          const raw = el ? el.value.trim() : '';
          if (raw === '') continue;
          const n = Number(raw);
          const label = bound === 'min' ? (meta.range ? '最低值' : '目标') : '最高值';
          if (!Number.isFinite(n) || n < 0) {
            if (enabled && !error) error = `「${meta.label}」${label}请填写不小于 0 的数字，或留空。`;
            continue;
          }
          if (n > meta.maxValue) {
            if (enabled && !error) error = `「${meta.label}」${label}过大，请检查是否填错单位。`;
            continue;
          }
          g[bound] = cleanNum(n, 3);
        }
        if (enabled && meta.range && g.min != null && g.max != null && g.min > g.max && !error) {
          error = `「${meta.label}」最低值不能大于最高值。`;
        }
        goals[key] = g;
      }
      return { goals, error };
    }

    /* ---------- Weight data ---------- */
    function getWeightsInRange(start, end) {
      const out = [];
      for (const date of Object.keys(state.weights)) {
        if (date < start || date > end || !isValidDateStr(date)) continue;
        const rec = state.weights[date];
        if (rec && isFiniteNumber(rec.kg)) out.push({ date, kg: rec.kg, note: rec.note || '', updatedAt: rec.updatedAt || null });
      }
      out.sort((a, b) => a.date.localeCompare(b.date));
      return out;
    }

    function weightWindowStats(end, weeksAgo = 0) {
      const windowEnd = addDays(end, -7 * weeksAgo);
      const windowStart = addDays(windowEnd, -6);
      const records = getWeightsInRange(windowStart, windowEnd);
      const count = records.length;
      const mean = count >= 1 ? records.reduce((sum, r) => sum + r.kg, 0) / count : null;
      return { start: windowStart, end: windowEnd, records, count, mean };
    }

    function sevenDayStats(end) {
      const cur = weightWindowStats(end, 0);
      const prev = weightWindowStats(end, 1);
      const enough = cur.count >= 4 && prev.count >= 4 && cur.mean != null && prev.mean != null;
      const delta = enough ? cur.mean - prev.mean : null;
      let verdict = 'insufficient';
      if (enough) {
        if (Math.abs(delta) <= 0.2 + 1e-9) verdict = 'steady';
        else if (delta > 0) verdict = 'up';
        else verdict = 'down';
      }
      return { cur, prev, enough, delta, verdict };
    }

    function latestWeightUpTo(end) {
      let latest = null;
      for (const date of Object.keys(state.weights)) {
        if (date > end || !isValidDateStr(date)) continue;
        const rec = state.weights[date];
        if (rec && isFiniteNumber(rec.kg) && (!latest || date > latest.date)) latest = { date, kg: rec.kg };
      }
      return latest;
    }

    function trendVerdictText(verdict) {
      if (verdict === 'steady') return '大致稳定';
      if (verdict === 'up') return '有所上升';
      if (verdict === 'down') return '有所下降';
      return '暂不判断';
    }

    function trendNoteHTML(stats) {
      if (stats.enough) {
        const deltaText = formatWeightDelta(stats.delta, true);
        const verdict = trendVerdictText(stats.verdict);
        const iconName = stats.verdict === 'up' ? 'arrow-up-right' : stats.verdict === 'down' ? 'arrow-down-right' : 'check';
        return `<div class="trend-note ${stats.verdict}">${icon(iconName, 15)}<span>两个 7 日均值相比 ${deltaText}，${verdict}。仅作个人记录对比，体重变化不等同于肌肉或脂肪变化。</span></div>`;
      }
      let message = '记录还少，暂不判断趋势；已有称重仍按日期显示真实点位和 7 日均值。近 7 天与前 7 天各至少 4 天有称重后再比较两个 7 日均值。';
      if (stats.cur.mean == null) message = '近 7 天还没有称重，图上暂无可用点位；有记录后会按日期显示真实称重与 7 日均值。';
      else if (stats.cur.count >= 4 && stats.prev.count < 4) message = '前 7 天称重记录不足，暂不判断趋势；图上仍显示近 7 天均值。两个 7 天窗口各至少 4 天有称重后再比较。';
      else if (stats.cur.count < 4) message = `近 7 天只有 ${stats.cur.count} 天称重，已按已有记录显示均值；样本少，暂不判断趋势。`;
      return `<div class="trend-note">${icon('info', 15)}<span>${message}</span></div>`;
    }

    function dualWeightText(kg, decimals = 2) {
      if (!isFiniteNumber(kg)) return '—';
      return `${fmtNum(kg, decimals)} kg（${fmtNum(kg * 2, decimals)} 斤）`;
    }

    function signedDualWeight(delta, decimals = 2) {
      if (!isFiniteNumber(delta)) return '—';
      const kgValue = cleanNum(delta, decimals);
      const jinValue = cleanNum(delta * 2, decimals);
      const signed = value => value > 0 ? `+${fmtNum(value, decimals)}` : value < 0 ? `−${fmtNum(-value, decimals)}` : fmtNum(0, decimals);
      return `${signed(kgValue)} kg（${signed(jinValue)} 斤）`;
    }

    function buildWeightChartModel(endDate, days) {
      const startDate = addDays(endDate, -(days - 1));
      const dates = [];
      for (let i = 0; i < days; i++) dates.push(addDays(startDate, i));
      const actualMap = new Map(getWeightsInRange(startDate, endDate).map(r => [r.date, r]));
      const points = dates.map((date, index) => {
        // Each plotted date reads the preceding 6 calendar days as well (7 days including the date itself).
        const windowStart = addDays(date, -6);
        const win = getWeightsInRange(windowStart, date);
        const ma = win.length >= 1 ? win.reduce((sum, r) => sum + r.kg, 0) / win.length : null;
        const rec = actualMap.get(date) || null;
        return {
          date, index, actual: rec ? rec.kg : null, actualRec: rec, actualNote: rec && rec.note ? rec.note : '',
          ma, windowCount: win.length, windowStart
        };
      });
      return {
        startDate, endDate, days, dates, points,
        actualPoints: points.filter(p => p.actual != null),
        maPoints: points.filter(p => p.ma != null)
      };
    }

    function selectedWeightChartPoint(model) {
      if (weightSelectedDate) {
        const picked = model.points.find(p => p.date === weightSelectedDate && (p.actual != null || p.ma != null));
        if (picked) return picked;
      }
      for (let i = model.points.length - 1; i >= 0; i--) {
        const p = model.points[i];
        if (p.actual != null || p.ma != null) return p;
      }
      return null;
    }

    function weightChartHTML(endDate, days, compact = false, preModel = null) {
      const model = preModel || buildWeightChartModel(endDate, days);
      const { startDate, points, actualPoints, maPoints } = model;
      const displayValues = [...actualPoints.map(p => p.actual), ...maPoints.map(p => p.ma)].map(kg => kgToDisplay(kg));
      if (!displayValues.length) return '';

      let minD = Math.min(...displayValues);
      let maxD = Math.max(...displayValues);
      const span = maxD - minD;
      if (span < 0.8) {
        const mid = (minD + maxD) / 2;
        minD = mid - 0.4;
        maxD = mid + 0.4;
      } else {
        const pad = span * 0.14;
        minD -= pad;
        maxD += pad;
      }

      const W = 340;
      const H = compact ? 168 : 232;
      const padL = 40, padR = 11, padT = compact ? 10 : 16, padB = compact ? 22 : 27;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const x = index => padL + (days <= 1 ? plotW / 2 : (index / (days - 1)) * plotW);
      const y = kg => padT + ((maxD - kgToDisplay(kg)) / (maxD - minD)) * plotH;
      const focusPoint = compact ? null : selectedWeightChartPoint(model);
      const parts = [];
      parts.push(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`近 ${days} 天体重趋势图，${shortDate(startDate)}至${shortDate(endDate)}，真实称重 ${actualPoints.length} 天，7 日均值 ${maPoints.length} 个点`)}" xmlns="http://www.w3.org/2000/svg">`);
      const tickCount = 4;
      for (let t = 0; t < tickCount; t++) {
        const frac = t / (tickCount - 1);
        const yy = padT + frac * plotH;
        const val = maxD - frac * (maxD - minD);
        parts.push(`<line x1="${padL}" y1="${yy.toFixed(1)}" x2="${W - padR}" y2="${yy.toFixed(1)}" stroke="${t === tickCount - 1 ? '#DCE5DD' : '#E9EFE8'}" stroke-width="1"/>`);
        parts.push(`<text x="${padL - 6}" y="${(yy + 3.3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#7E8E85" font-variant-numeric="tabular-nums">${fmtNum(val, 1)}</text>`);
      }
      if (focusPoint) {
        const xx = x(focusPoint.index).toFixed(1);
        parts.push(`<line x1="${xx}" y1="${padT}" x2="${xx}" y2="${H - padB}" stroke="#A9C9B7" stroke-width="1" stroke-dasharray="3 4"/>`);
      }
      // Trailing 7-calendar-day mean: contiguous runs with at least one record in the window form a bold line; empty windows break it.
      const segments = [];
      let current = [];
      for (const p of points) {
        if (p.ma != null) current.push(p);
        else if (current.length) { segments.push(current); current = []; }
      }
      if (current.length) segments.push(current);
      const lineSegments = segments.filter(seg => seg.length >= 2);
      if (lineSegments.length) {
        const d = lineSegments.map(seg => seg.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.index).toFixed(1)} ${y(p.ma).toFixed(1)}`).join(' ')).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="#176B54" stroke-width="${compact ? 2.7 : 3.4}" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
      for (const p of maPoints) {
        parts.push(`<circle cx="${x(p.index).toFixed(1)}" cy="${y(p.ma).toFixed(1)}" r="${compact ? 2.4 : 2.8}" fill="#176B54" stroke="#fff" stroke-width="1.3"><title>${esc(`${shortDate(p.date)} 截至当天 7 日均值 ${formatWeightMean(p.ma)}（样本 ${p.windowCount}/7 天）`)}</title></circle>`);
      }
      for (const p of actualPoints) {
        const r = compact ? 4.2 : 4.6;
        parts.push(`<circle cx="${x(p.index).toFixed(1)}" cy="${y(p.actual).toFixed(1)}" r="${r}" fill="#F8D9A8" stroke="#D79B43" stroke-width="1.6"><title>${esc(`${shortDate(p.date)} 真实称重 ${formatWeight(p.actual)}${p.actualNote ? ` · ${p.actualNote}` : ''}`)}</title></circle>`);
      }
      if (!compact) {
        for (const p of points) {
          if (p.actual == null && p.ma == null) continue;
          const hitY = p.actual != null ? y(p.actual) : y(p.ma);
          parts.push(`<circle class="weight-hit" pointer-events="all" cx="${x(p.index).toFixed(1)}" cy="${hitY.toFixed(1)}" r="13" fill="transparent" data-action="weight-point" data-date="${p.date}" tabindex="0" role="button" aria-label="${esc(`${shortDate(p.date)} 查看当天体重与7日均值详情`)}"></circle>`);
          if (p.actual != null && p.ma != null) {
            parts.push(`<circle class="weight-hit" pointer-events="all" cx="${x(p.index).toFixed(1)}" cy="${y(p.ma).toFixed(1)}" r="9" fill="transparent" data-action="weight-point" data-date="${p.date}" tabindex="0" role="button" aria-label="${esc(`${shortDate(p.date)} 查看7日均值详情`)}"></circle>`);
          }
        }
      }
      let labelIndices;
      if (days <= 7) {
        if (compact) labelIndices = [0, Math.floor((days - 1) / 2), days - 1];
        else labelIndices = points.map(p => p.index);
      } else if (days <= 30) {
        labelIndices = compact ? [0, 14, 29] : [0, 7, 14, 22, 29];
      } else {
        labelIndices = compact ? [0, 45, 89] : [0, 22, 44, 66, 89];
      }
      const uniqueIndices = [...new Set(labelIndices)].filter(i => i >= 0 && i < days).sort((a, b) => a - b);
      for (const i of uniqueIndices) {
        const anchor = i === 0 ? 'start' : i === days - 1 ? 'end' : 'middle';
        const xx = i === 0 ? padL : i === days - 1 ? W - padR : x(i);
        parts.push(`<text x="${xx.toFixed(1)}" y="${H - 6}" text-anchor="${anchor}" font-size="9.5" fill="#7E8E85">${esc(slashDate(model.dates[i]))}</text>`);
      }
      parts.push('</svg>');
      parts.push(`<div class="chart-legend"><span class="legend-item"><span class="legend-dot actual-light"></span>真实称重（浅点）</span><span class="legend-item"><span class="legend-line mean-bold"></span>截至当天 7 日均值（线）</span></div>`);
      return `<div class="weight-chart${compact ? ' compact' : ''}">${parts.join('')}</div>`;
    }

    function weightChartSideSummaryHTML(model) {
      const actualCount = model.actualPoints.length;
      const latestMa = [...model.maPoints].reverse()[0] || null;
      if (!actualCount && !latestMa) return '';
      let note = '';
      if (actualCount === 0) note = '所选区间内没有真实称重；均值点由区间开始前 6 天内已有记录带入，窗口里没有记录就断开。';
      else if (actualCount === 1) note = '只有 1 个真实称重点：均值由该点推算，样本少，仅展示已有数值，不作趋势结论。';
      else if (actualCount < 3) note = '真实称重点不足 3 天，仅展示已有数值与均值，不据此判断增重或减重。';
      return `<aside class="chart-side-summary" aria-label="趋势图文字摘要">
        <div class="side-kicker">图边摘要</div>
        <div class="side-label">${latestMa ? `截至 ${shortDate(latestMa.date)} 的 7 日均值` : '7 日均值'}</div>
        <div class="side-value">${latestMa ? formatWeightMean(latestMa.ma) : '—'}</div>
        <div class="side-sub">${latestMa ? `样本 ${latestMa.windowCount}/7 天` : '区间内暂无均值点'}</div>
        <div class="side-divider"></div>
        <div class="side-line">真实称重 <b>${actualCount} 天</b></div>
        <div class="side-line">均值点 <b>${model.maPoints.length} 天</b></div>
        ${latestMa && latestMa.actual == null ? `<div class="side-line muted">${shortDate(latestMa.date)} 未称重，均值来自前 7 天已有记录</div>` : ''}
        ${note ? `<p class="side-note">${esc(note)}</p>` : ''}
      </aside>`;
    }

    function weightPointDetailHTML(model) {
      const p = selectedWeightChartPoint(model);
      if (!p) return '';
      const rawMain = p.actual != null ? dualWeightText(p.actual, 2) : '未称重';
      const meanMain = p.ma != null ? dualWeightText(p.ma, 2) : '—';
      const noteText = p.actual != null ? (p.actualNote ? `备注：${p.actualNote}` : '当天代表值（无备注）') : '当天没有真实称重记录';
      return `<div class="chart-point-detail" id="weightPointDetail" aria-live="polite">
        <div class="detail-head"><strong>${dateWithWeekday(p.date)}</strong><span>点图日期详情</span></div>
        <div class="detail-grid">
          <div class="detail-item"><small>原始体重（kg 保存）</small><strong>${esc(rawMain)}</strong><span>${esc(noteText)}</span></div>
          <div class="detail-item"><small>截至当天 7 日均值</small><strong>${esc(meanMain)}</strong><span>${p.ma != null ? `样本 ${p.windowCount}/7 天（${shortDate(p.windowStart)}–${shortDate(p.date)}）` : '该日往前 7 天没有称重，均值断开'}</span></div>
        </div>
      </div>`;
    }
    const REPORT_STEADY_KG = 0.2;

    function reportMinWeightDays() {
      const n = state.settings && state.settings.reportMinWeightDays;
      return isInteger(n) && n >= 1 && n <= 7 ? n : 3;
    }

    function weekRangeShortLabel(weekStart) {
      const end = addDays(weekStart, 6);
      return `${Number(weekStart.slice(5, 7))}月${Number(weekStart.slice(8, 10))}日–${Number(end.slice(5, 7))}月${Number(end.slice(8, 10))}日`;
    }

    function weekRangeSlashLabel(weekStart) {
      const end = addDays(weekStart, 6);
      return `${Number(weekStart.slice(5, 7))}/${Number(weekStart.slice(8, 10))}–${Number(end.slice(5, 7))}/${Number(end.slice(8, 10))}`;
    }

    function latestCompleteWeekMonday() {
      return addDays(weekStartMonday(todayStr()), -7);
    }

    function reportWeekMaxOffset() {
      const latest = latestCompleteWeekMonday();
      let earliest = null;
      const consider = d => { if (isValidDateStr(d) && d <= todayStr() && (!earliest || d < earliest)) earliest = d; };
      for (const d of Object.keys(state.weights || {})) consider(d);
      for (const d of Object.keys(state.meals || {})) consider(d);
      for (const d of Object.keys(state.workouts || {})) consider(d);
      for (const d of Object.keys(state.dietCompleteDays || {})) consider(d);
      let weeksSince = 0;
      if (earliest) {
        const em = weekStartMonday(earliest);
        const diffDays = daysBetweenDates(em, latest);
        if (diffDays > 0) weeksSince = Math.floor(diffDays / 7);
      }
      return Math.max(8, Math.min(260, weeksSince));
    }

    function buildWeekReportStats(weekStart, minDays) {
      const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
      const end = dates[6];
      const days = [];
      let weighDays = 0;
      let weightSum = 0;
      let checkedDays = 0;
      let kcalSum = 0, kcalDays = 0;
      let proteinSum = 0, proteinDays = 0;
      let costKnown = 0, costMissing = 0, confirmedItems = 0, confirmedMeals = 0;
      const checkedAggs = [];
      for (const date of dates) {
        const rec = state.weights[date] && isFiniteNumber(state.weights[date].kg) ? state.weights[date] : null;
        if (rec) { weighDays += 1; weightSum += rec.kg; }
        const checked = !!(state.dietCompleteDays && state.dietCompleteDays[date] === true);
        const diet = getDayDiet(date);
        if (checked) {
          checkedDays += 1;
          checkedAggs.push(diet.agg);
          if (diet.agg.kcal.missing === 0) { kcalSum += diet.agg.kcal.value; kcalDays += 1; }
          if (diet.agg.protein.missing === 0) { proteinSum += diet.agg.protein.value; proteinDays += 1; }
        }
        costKnown += diet.agg.cost.value;
        costMissing += diet.agg.cost.missing;
        confirmedItems += diet.confirmedItems;
        confirmedMeals += diet.confirmedMeals;
        days.push({
          date, checked, weighKg: rec ? rec.kg : null, weightNote: rec && rec.note ? rec.note : '',
          confirmedMeals: diet.confirmedMeals, confirmedItems: diet.confirmedItems,
          kcalMissing: diet.agg.kcal.missing, proteinMissing: diet.agg.protein.missing
        });
      }
      const meanKg = weighDays > 0 ? cleanNum(weightSum / weighDays, 4) : null;
      const goalRates = {};
      for (const key of GOAL_KEYS) {
        const goal = state.settings.goals[key];
        if (!goalHasTarget(goal)) { goalRates[key] = { configured: false, valid: 0, met: 0, percent: null }; continue; }
        const metric = GOALS[key].metric;
        let valid = 0, met = 0;
        for (const agg of checkedAggs) {
          if (agg[metric].missing !== 0) continue;
          valid += 1;
          if (evalGoal(key, agg).tone === 'within') met += 1;
        }
        goalRates[key] = { configured: true, valid, met, percent: valid > 0 ? cleanNum(met / valid * 100, 1) : null };
      }
      const logs = [];
      for (const date of dates) for (const log of getLogsForDate(date)) logs.push(log);
      const strengthLogs = logs.filter(l => l.type === 'strength');
      const runLogs = logs.filter(l => l.type === 'run');
      const exerciseSets = {};
      for (const id of EXERCISE_ORDER) exerciseSets[id] = 0;
      let totalSets = 0;
      for (const log of strengthLogs) {
        for (const ex of log.exercises) {
          if (!hasOwn(exerciseSets, ex.exerciseId)) continue;
          exerciseSets[ex.exerciseId] += ex.sets.length;
          totalSets += ex.sets.length;
        }
      }
      const totalKm = cleanNum(runLogs.reduce((sum, l) => sum + l.distanceKm, 0), 3);
      const totalSec = runLogs.reduce((sum, l) => sum + l.durationSec, 0);
      const paceSec = runLogs.length > 0 && totalKm > 0 ? runPaceSec(totalKm, totalSec) : null;
      return {
        weekStart, end, dates, minDays: minDays || reportMinWeightDays(), days,
        weight: { days: weighDays, meanKg, insufficient: weighDays < (minDays || reportMinWeightDays()) },
        diet: {
          checkedDays, kcalDays, avgKcal: kcalDays > 0 ? cleanNum(kcalSum / kcalDays, 1) : null,
          proteinDays, avgProtein: proteinDays > 0 ? cleanNum(proteinSum / proteinDays, 2) : null, goalRates
        },
        strength: { logs: strengthLogs.length, totalSets, exerciseSets },
        run: { logs: runLogs.length, totalKm, totalSec, paceSec },
        cost: { known: cleanNum(costKnown, 2), missing: costMissing, confirmedItems, confirmedMeals }
      };
    }

    function buildReportNarrative(report) {
      const A = report.older, B = report.newer;
      const labelCount = (n, unit = '次') => n > 0 ? `${n} ${unit}` : '未记录';
      const coverage = `最近完整周（${weekRangeShortLabel(B.weekStart)}）称重 ${B.weight.days}/7 天、标记「当天饮食已记全」${B.diet.checkedDays}/7 天；前一完整周（${weekRangeShortLabel(A.weekStart)}）称重 ${A.weight.days}/7 天、饮食记全 ${A.diet.checkedDays}/7 天。训练实际记录：最近完整周力量 ${labelCount(B.strength.logs)}、跑步 ${labelCount(B.run.logs)}；前一完整周力量 ${labelCount(A.strength.logs)}、跑步 ${labelCount(A.run.logs)}。未记录的力量/跑步不等于实际为零。`;
      let weightObs = '';
      if (A.weight.days === 0 && B.weight.days === 0) {
        weightObs = '体重：两周都没有称重记录（未记录不是 0 kg），没有可用均值，也不判断增重或减重趋势。';
      } else if (A.weight.insufficient || B.weight.insufficient) {
        const aText = A.weight.meanKg != null ? dualWeightText(A.weight.meanKg) : '未记录';
        const bText = B.weight.meanKg != null ? dualWeightText(B.weight.meanKg) : '未记录';
        weightObs = `体重：最近完整周称重 ${B.weight.days}/7 天，均值 ${bText}；前一完整周称重 ${A.weight.days}/7 天，均值 ${aText}。按当前展示规则，任一周称重少于 ${report.minDays} 天即视为样本少：已有数值照常展示${report.diffKg != null ? `，两周均值数值差为 ${signedDualWeight(report.diffKg)}` : ''}，但暂不判断增重或减重趋势。`;
      } else if (report.diffKg == null) {
        weightObs = '体重：两周都达到当前称重天数门槛，但缺少可比较的均值。';
      } else if (Math.abs(report.diffKg) <= REPORT_STEADY_KG + 1e-9) {
        weightObs = `体重：最近完整周均值 ${dualWeightText(B.weight.meanKg)}，前一完整周均值 ${dualWeightText(A.weight.meanKg)}；两周均值相差 ${signedDualWeight(report.diffKg)}，变化不明显（展示规则：相差不超过 0.2 kg 描述为小幅波动）。体重受水分、进食、排便和训练恢复等影响，不等同于肌肉或脂肪变化。`;
      } else {
        const dir = report.diffKg > 0 ? '上升' : '下降';
        const absKg = Math.abs(report.diffKg);
        weightObs = `体重：最近完整周均值 ${dualWeightText(B.weight.meanKg)}，前一完整周均值 ${dualWeightText(A.weight.meanKg)}，均值${dir} ${fmtNum(absKg, 2)} kg（${fmtNum(absKg * 2, 2)} 斤）。按当前规则（每周至少 ${report.minDays} 天称重）可以比较已有数值；但体重${report.diffKg > 0 ? '上升' : '下降'}不等同于${report.diffKg > 0 ? '长了肌肉或脂肪增加' : '减掉了脂肪或肌肉' }，可能来自水分、胃肠内容、糖原和训练恢复等变化，仅作个人记录对照。`;
      }
      if (report.steadyPrompt) {
        weightObs += ` 按当前规则，已连续约 ${report.steadyWeeks} 个完整周的体重均值变化不明显（相邻周差不超过 0.2 kg）。可以先核对记录完整度与计划执行情况，不必用单次称重下结论；本应用不会自动加饭、改目标或减少跑步。`;
      }
      const dietSeg = (label, w) => {
        if (w.diet.checkedDays === 0) return `${label}没有勾选「当天饮食已记全」，未计入日均和达标率（未记录不当作 0）`;
        const kc = w.diet.kcalDays > 0 ? `${fmtNum(w.diet.avgKcal, 0)} kcal（n=${w.diet.kcalDays} 天数据完整）` : '数据待补充（0 天可用，不按 0 计）';
        const pr = w.diet.proteinDays > 0 ? `${fmtNum(w.diet.avgProtein, 1)} g（n=${w.diet.proteinDays} 天数据完整）` : '数据待补充（0 天可用，不按 0 计）';
        return `${label}已标记记全 ${w.diet.checkedDays} 天，日均热量 ${kc}、日均蛋白质 ${pr}`;
      };
      const dietObs = `饮食：${dietSeg('最近完整周', B)}；${dietSeg('前一完整周', A)}。日均和达标率的分母只包括已勾选当天饮食已记全、且该营养素数据完整的日期；各目标达标率的分母见上表达标条目。`;
      let action;
      if (A.weight.insufficient || B.weight.insufficient) {
        action = `下周可以做的一件事：选一个固定时段称重，争取每周至少 ${report.minDays} 天有记录（规则可调整），先把体重均值补到足以比较。`;
      } else if (report.steadyPrompt) {
        action = '下周可以做的一件事：先核对记录完整度（称重天数、饮食记全标记）和计划执行情况（力量/跑步实际记录），再决定是否要手动调整；本应用不会自动加饭、改目标或减少跑步。';
      } else if (A.diet.checkedDays === 0 && B.diet.checkedDays === 0) {
        action = '下周可以做的一件事：每天结束前花一分钟勾选「当天饮食已记全」，让热量、蛋白质日均与达标率有明确分母。';
      } else if (A.strength.logs + B.strength.logs === 0 && A.run.logs + B.run.logs === 0) {
        action = '下周可以做的一件事：先完成并记录一次自己安排的力量或跑步训练，让周报也能看到训练执行情况。';
      } else {
        action = '下周可以做的一件事：保持同样的称重与饮食记录节奏，只看 7 日均值和记录覆盖是否稳定，不因单日体重波动自动调整饮食或训练。';
      }
      return { coverage, observations: `${weightObs} ${dietObs}`, action };
    }

    function buildWeeklyReport(offset = weekReportOffset) {
      const minDays = reportMinWeightDays();
      const maxOffset = reportWeekMaxOffset();
      const safeOffset = clamp(Number.isFinite(Number(offset)) ? Math.floor(Number(offset)) : 0, 0, maxOffset);
      const newerStart = addDays(latestCompleteWeekMonday(), -7 * safeOffset);
      const olderStart = addDays(newerStart, -7);
      const newer = buildWeekReportStats(newerStart, minDays);
      const older = buildWeekReportStats(olderStart, minDays);
      const diffKg = older.weight.meanKg != null && newer.weight.meanKg != null ? cleanNum(newer.weight.meanKg - older.weight.meanKg, 4) : null;
      const third = buildWeekReportStats(addDays(olderStart, -7), minDays);
      const series = [newer, older, third];
      let stablePairs = 0;
      for (let i = 0; i < 2; i++) {
        const a = series[i], b = series[i + 1];
        if (a.weight.days >= minDays && b.weight.days >= minDays && a.weight.meanKg != null && b.weight.meanKg != null && Math.abs(a.weight.meanKg - b.weight.meanKg) <= REPORT_STEADY_KG + 1e-9) stablePairs += 1;
        else break;
      }
      const report = {
        offset: safeOffset, maxOffset, weekStart: newerStart, older, newer, diffKg, minDays,
        stablePairs, steadyPrompt: stablePairs >= 1, steadyWeeks: stablePairs >= 2 ? 3 : (stablePairs === 1 ? 2 : 0)
      };
      report.summary = buildReportNarrative(report);
      return report;
    }

    function reportGoalRatesHTML(stats) {
      const rows = [];
      for (const key of GOAL_KEYS) {
        const rate = stats.diet.goalRates[key];
        if (!rate || !rate.configured) continue;
        const percent = rate.percent != null ? `${fmtNum(rate.percent, 1)}%` : '—';
        rows.push(`<div class="report-rate-line"><span>${GOALS[key].label}达标</span><b>${rate.valid > 0 ? `${rate.met}/${rate.valid} 天 · ${percent}` : '—（0 天可用）'}</b></div>`);
      }
      return rows.length ? rows.join('') : '<div class="report-rate-line"><span>饮食目标</span><b>未设目标</b></div>';
    }

    function weekReportColumnHTML(roleLabel, w) {
      const weightBig = w.weight.meanKg != null ? `${fmtNum(w.weight.meanKg, 2)}<small>kg</small>` : '—';
      const weightJin = w.weight.meanKg != null ? `${fmtNum(w.weight.meanKg * 2, 2)} 斤` : '未记录';
      const weightBadge = w.weight.days === 0 ? '<span class="report-badge muted">未记录 · 不当作 0</span>' : (w.weight.insufficient ? `<span class="report-badge warn">样本少（少于 ${w.minDays} 天）· 暂不判断趋势</span>` : '<span class="report-badge ok">达到当前称重门槛</span>');
      const kcalText = w.diet.checkedDays === 0 ? '未计入（已记全 0 天）' : (w.diet.kcalDays === 0 ? '数据待补充（0 天可用）' : `${fmtNum(w.diet.avgKcal, 0)} kcal <span>n=${w.diet.kcalDays} 天</span>`);
      const proteinText = w.diet.checkedDays === 0 ? '未计入（已记全 0 天）' : (w.diet.proteinDays === 0 ? '数据待补充（0 天可用）' : `${fmtNum(w.diet.avgProtein, 1)} g <span>n=${w.diet.proteinDays} 天</span>`);
      const strengthText = w.strength.logs > 0 ? `${w.strength.logs} 次 <span>共 ${w.strength.totalSets} 组</span>` : '未记录';
      const runText = w.run.logs > 0 ? `<strong>${formatKm(w.run.totalKm)} km</strong><br>${formatDuration(w.run.totalSec)}<span> · 周配速 ${formatPace(w.run.paceSec)}/km</span>` : '未记录';
      const costText = w.cost.confirmedItems > 0
        ? `已知 ¥${fmtNum(w.cost.known, 2, 2)}${w.cost.missing > 0 ? `<span class="report-unpriced">另有 ${w.cost.missing} 项未计价</span>` : '<span class="report-priced">全部已计价</span>'}`
        : '未记录已确认餐次（不当作 ¥0）';
      return `<div class="report-week-col">
        <div class="report-col-head"><span>${roleLabel}</span><strong>${weekRangeShortLabel(w.weekStart)}</strong></div>
        <div class="report-metric weight-metric">
          <div class="report-metric-label">平均体重</div>
          <div class="report-weight-big">${weightBig}</div>
          <div class="report-weight-sub">${weightJin} · 称重 <strong>${w.weight.days}/7 天</strong></div>
          ${weightBadge}
        </div>
        <div class="report-metric">
          <div class="report-metric-label">饮食日均 <small>仅已记全日</small></div>
          <div class="report-value-line"><span>热量</span><b>${kcalText}</b></div>
          <div class="report-value-line"><span>蛋白质</span><b>${proteinText}</b></div>
        </div>
        <div class="report-metric">
          <div class="report-metric-label">饮食达标率 <small>已勾选且数据完整</small></div>
          ${reportGoalRatesHTML(w)}
        </div>
        <div class="report-metric">
          <div class="report-metric-label">力量训练</div>
          <div class="report-value-main">${strengthText}</div>
        </div>
        <div class="report-metric">
          <div class="report-metric-label">跑步合计 <small>按总用时 ÷ 总距离</small></div>
          <div class="report-run-value">${runText}</div>
        </div>
        <div class="report-metric">
          <div class="report-metric-label">已知餐费</div>
          <div class="report-cost-value">${costText}</div>
        </div>
      </div>`;
    }

    function reportCoverageCardHTML(roleLabel, w) {
      const toggles = w.days.map(day => {
        const checked = day.checked;
        return `<button type="button" class="report-day-toggle${checked ? ' is-checked' : ''}" data-action="toggle-diet-complete" data-date="${day.date}" role="switch" aria-checked="${checked}" aria-label="${esc(`${dateWithWeekday(day.date)} 当天饮食已记全`)}">
          <span class="rdt-week">${DAY_SHORT[weekdayOf(day.date)]}</span>
          <span class="rdt-date">${Number(day.date.slice(8, 10))}</span>
          <span class="rdt-box">${checked ? icon('check', 12) : ''}</span>
          <span class="rdt-label">${checked ? '已记全' : '未勾选'}</span>
        </button>`;
      }).join('');
      return `<div class="report-coverage-week">
        <div class="report-cover-head"><strong>${roleLabel} · ${weekRangeShortLabel(w.weekStart)}</strong><span>称重 ${w.weight.days}/7 天 · 饮食记全 ${w.diet.checkedDays}/7 天</span></div>
        <div class="report-day-toggles">${toggles}</div>
      </div>`;
    }

    function reportExerciseSetsTableHTML(report) {
      const rows = EXERCISE_ORDER.map(id => {
        const aText = report.older.strength.logs > 0 ? `${report.older.strength.exerciseSets[id] || 0} 组` : '未记录';
        const bText = report.newer.strength.logs > 0 ? `${report.newer.strength.exerciseSets[id] || 0} 组` : '未记录';
        return `<tr><th>${EXERCISES[id].name}</th><td>${aText}</td><td>${bText}</td></tr>`;
      }).join('');
      return `<div class="report-subcard">
        <div class="report-subhead">各动作实际组数 <span>分腿蹲每组左右各算 1 组，不拆成两组</span></div>
        <table class="report-ex-table">
          <thead><tr><th>动作</th><th>${weekRangeSlashLabel(report.older.weekStart)}</th><th>${weekRangeSlashLabel(report.newer.weekStart)}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p class="report-table-note">某一周有力量记录时，表中未出现的动作显示 0 组；整周没有力量记录时显示「未记录」，不把未记录当作真实 0。</p>
      </div>`;
    }

    function weeklyReportHTML() {
      const report = buildWeeklyReport(weekReportOffset);
      const options = Array.from({ length: report.maxOffset + 1 }, (_, i) => {
        const s = addDays(latestCompleteWeekMonday(), -7 * i);
        return `<option value="${i}"${i === report.offset ? ' selected' : ''}>${i === 0 ? '最近两个完整周 · ' : ''}${weekRangeSlashLabel(s)}（较新周）</option>`;
      }).join('');
      const diffText = report.diffKg == null ? '—（缺少其中一周均值）' : signedDualWeight(report.diffKg, 2);
      const ruleOptions = Array.from({ length: 7 }, (_, i) => i + 1).map(n => `<option value="${n}"${n === report.minDays ? ' selected' : ''}>${n}</option>`).join('');
      return `<section class="card weekly-report-card" id="weeklyReport" aria-labelledby="weekly-report-title">
        <div class="report-head">
          <div><p class="eyebrow">周报 · 双周对照</p><h2 class="card-title" id="weekly-report-title">两周记录回顾</h2><p class="report-sub">默认最近两个完整的周一至周日；可按周切换历史，所有数值随所选周的记录重算。</p></div>
        </div>
        <div class="report-nav">
          <button class="report-nav-btn" type="button" data-action="report-week-prev"${report.offset >= report.maxOffset ? ' disabled' : ''}>${icon('chevron-left', 15)}更早</button>
          <select class="report-week-select" id="reportWeekSelect" data-report-week-select aria-label="选择要查看的历史周">${options}</select>
          <button class="report-nav-btn" type="button" data-action="report-week-next"${report.offset <= 0 ? ' disabled' : ''}>较新${icon('chevron-right', 15)}</button>
        </div>
        <div class="report-range-line"><span>${weekRangeShortLabel(report.older.weekStart)} 前一完整周</span><span class="range-vs">对照</span><span>${weekRangeShortLabel(report.newer.weekStart)} 最近完整周</span></div>
        <div class="report-rule-row">
          <label for="reportMinDays">体重趋势判断规则：每周至少 <select id="reportMinDays" data-report-min-days aria-label="每周至少多少天称重才判断趋势">${ruleOptions}</select> 天称重，才判断增重/减重趋势；少于该天数只展示已有数值并标注样本少。</label>
          <p>当前规则：每周至少 ${report.minDays} 天；可随时调整。即使达到门槛，也不把体重上升直接等同于长了肌肉或脂肪增加。</p>
        </div>
        <div class="report-diff-strip"><div><small>均值之差</small><strong>${esc(diffText)}</strong></div><span>最近完整周 − 前一完整周</span></div>
        <div class="report-compare-grid">
          ${weekReportColumnHTML('前一完整周', report.older)}
          ${weekReportColumnHTML('最近完整周', report.newer)}
        </div>
        ${reportExerciseSetsTableHTML(report)}
        <div class="report-subcard">
          <div class="report-subhead">记录覆盖 · 当天饮食已记全开关 <span>只有勾选才计入日均和达标率，并标明分母</span></div>
          ${reportCoverageCardHTML('前一完整周', report.older)}
          ${reportCoverageCardHTML('最近完整周', report.newer)}
          <p class="report-note">「当天饮食已记全」必须由你主动勾选：未勾选的日子不计入热量/蛋白质日均与达标率，也不当作 0。若勾选了但某营养素仍有待补充值，该营养素的分母只统计数据完整的日子；若已记全且当天没有已确认食物，热量 0 kcal 才作为真实零值计入。</p>
        </div>
        <div class="report-narrative">
          <div class="report-subhead">周总结 · 可核对</div>
          <div class="narrative-step"><span class="narr-no">1</span><div><h3>记录覆盖了几天</h3><p>${esc(report.summary.coverage)}</p></div></div>
          <div class="narrative-step"><span class="narr-no">2</span><div><h3>观察到哪些变化</h3><p>${esc(report.summary.observations)}</p></div></div>
          <div class="narrative-step"><span class="narr-no">3</span><div><h3>下周可以做的一件事</h3><p>${esc(report.summary.action)}</p></div></div>
          ${report.steadyPrompt ? `<button class="btn btn-secondary btn-small report-preview-btn" type="button" data-action="report-preview-adjust">${icon('spark', 15)}预览下周调整（只读，不改数据）</button>` : ''}
          <p class="report-note">周报只读取记录并给出可核对的文字总结，不会自动加饭、修改营养目标、改变预算或减少跑步。任何调整都需要你之后自己手动决定。</p>
        </div>
      </section>`;
    }

    function openReportAdjustPreview(report) {
      const goalLines = GOAL_KEYS.filter(k => goalHasTarget(state.settings.goals[k])).map(k => `${GOALS[k].label} ${goalTargetText(k, state.settings.goals[k], true)}`);
      const planCounts = { strength: 0, run: 0, rest: 0 };
      for (let d = 0; d <= 6; d++) { const p = state.plan[d] || { type: 'rest' }; planCounts[p.type] = (planCounts[p.type] || 0) + 1; }
      const layer = openLayer({
        label: '预览下周调整',
        html: `${modalHeaderHTML('预览下周调整', '只读预览 · 不会自动加饭、改目标或减少跑步')}
          <div class="modal-body">
            <div class="report-preview-callout">${icon('lock', 16)}<span><strong>以下是预览，不是已生效的调整。</strong>关闭后所有设置、周计划、饮食和训练安排保持原样；需要调整时请由你手动到设置或周计划中修改并确认。</span></div>
            <div class="report-preview-card">
              <h3>① 记录先补完整</h3>
              <p>最近完整周称重 ${report.newer.weight.days}/7 天、饮食已记全 ${report.newer.diet.checkedDays}/7 天；前一完整周称重 ${report.older.weight.days}/7 天、饮食已记全 ${report.older.diet.checkedDays}/7 天。</p>
              <p><b>预览：</b>下周固定一个时段称重，争取至少 ${report.minDays} 天（你可以在周报里调整判断门槛）；每天结束前勾选「当天饮食已记全」。</p>
            </div>
            <div class="report-preview-card">
              <h3>② 饮食目标 · 预览保持不变</h3>
              <p>${goalLines.length ? esc(goalLines.join(' · ')) : '目前没有设置饮食目标'}</p>
              <p><b>预览：</b>保持当前目标和预算，<b>不自动加饭、不自动修改目标</b>。若你结合自己的情况想调整，请之后手动到设置里修改。</p>
            </div>
            <div class="report-preview-card">
              <h3>③ 训练与跑步 · 预览保持当前周计划</h3>
              <p>当前周模板：力量 ${planCounts.strength} 天、跑步 ${planCounts.run} 天、休息 ${planCounts.rest} 天。最近完整周实际记录：力量 ${report.newer.strength.logs > 0 ? `${report.newer.strength.logs} 次` : '未记录'}，跑步 ${report.newer.run.logs > 0 ? `${report.newer.run.logs} 次` : '未记录'}。</p>
              <p><b>预览：</b>保持当前周计划和跑步安排，<b>不自动减少或增加跑步</b>，也不修改目标；请对照计划核实记录是否完整、执行是否有出入。</p>
            </div>
            <p class="mini-note">两三周体重均值变化不明显并不直接说明方案无效，也不等于需要加餐或减量。先确认记录是否齐全、实际执行是否稳定，再自行决定下一步。</p>
          </div>
          <div class="modal-footer"><button class="btn btn-primary btn-block" type="button" data-report-preview-close>关闭预览（不改动任何数据）</button></div>`
      });
      layer.el.addEventListener('click', e => {
        if (e.target.closest('[data-report-preview-close]')) closeLayer(layer, 'closed');
      });
    }

    /* ---------- Training data ---------- */
    function daysBetweenDates(startDate, endDate) {
      const [sy, sm, sd] = startDate.split('-').map(Number);
      const [ey, em, ed] = endDate.split('-').map(Number);
      return Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000);
    }

    function weekStartMonday(date) {
      const wd = weekdayOf(date);
      return addDays(date, wd === 0 ? -6 : 1 - wd);
    }

    function isAlternateRuleOn(date) {
      return !!(state.planRule && state.planRule.type === 'alternateRun' && date >= state.planRule.startDate);
    }

    function isPlanOverridden(date) {
      return !!(state.planOverrides && hasOwn(state.planOverrides, date));
    }

    function getPlanDay(date) {
      if (isPlanOverridden(date)) return state.planOverrides[date];
      if (isAlternateRuleOn(date)) {
        return daysBetweenDates(state.planRule.startDate, date) % 2 === 0
          ? { type: 'run', plannedKm: null }
          : { type: 'rest' };
      }
      return state.plan[weekdayOf(date)] || { type: 'rest' };
    }

    function planOriginLabel(date) {
      if (isPlanOverridden(date)) return '临时调整 · 仅这一天';
      if (isAlternateRuleOn(date)) return '隔日跑规则';
      return '周计划';
    }

    function isPlanSkipped(date) {
      const skip = state.planSkips && state.planSkips[date];
      return !!(skip && skip.type === getPlanDay(date).type);
    }

    function planSkipCount() {
      return Object.keys(state.planSkips || {}).length;
    }


    function logOrderKey(log) {
      return `${log.date}~${String(log.createdAt).padStart(16, '0')}~${log.id}`;
    }

    function newLogCutoff(date) {
      return `${date}~9999999999999~~~~~~`;
    }

    function getLogsForDate(date) {
      return Array.isArray(state.workouts[date]) ? state.workouts[date] : [];
    }

    function sortedLogsForDate(date) {
      return [...getLogsForDate(date)].sort((a, b) => logOrderKey(b).localeCompare(logOrderKey(a)));
    }

    function findLogById(id) {
      for (const date of Object.keys(state.workouts)) {
        const logs = state.workouts[date];
        if (!Array.isArray(logs)) continue;
        const found = logs.find(l => l.id === id);
        if (found) return { date, log: found };
      }
      return null;
    }

    function findLastExerciseRecord(exerciseId, cutoffKey, excludeId = null) {
      let best = null;
      for (const date of Object.keys(state.workouts)) {
        const logs = state.workouts[date];
        if (!Array.isArray(logs)) continue;
        for (const log of logs) {
          if (log.type !== 'strength' || (excludeId && log.id === excludeId)) continue;
          const key = logOrderKey(log);
          if (key >= cutoffKey) continue;
          const exercise = log.exercises.find(ex => ex.exerciseId === exerciseId);
          if (!exercise) continue;
          if (!best || key > best.key) best = { key, date: log.date, log, exercise };
        }
      }
      return best;
    }

    function findPreviousRun(log) {
      let best = null;
      const cutoff = logOrderKey(log);
      for (const date of Object.keys(state.workouts)) {
        const logs = state.workouts[date];
        if (!Array.isArray(logs)) continue;
        for (const other of logs) {
          if (other.type !== 'run' || other.id === log.id) continue;
          const key = logOrderKey(other);
          if (key >= cutoff) continue;
          if (!best || key > best.key) best = { key, log: other };
        }
      }
      return best;
    }

    function runPaceSec(distanceKm, durationSec) {
      return Math.round(durationSec / distanceKm);
    }

    function formatPace(sec) {
      if (!isFiniteNumber(sec) || sec < 0) return '--′--″';
      const m = Math.floor(sec / 60);
      const s = Math.round(sec) % 60;
      return `${m}′${pad2(s)}″`;
    }

    function formatDuration(totalSec) {
      const sec = Math.max(0, Math.round(totalSec));
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
    }

    function formatKm(km) {
      return Number(km).toFixed(2);
    }

    function formatPlanTarget(ex) {
      const preset = EXERCISES[ex.exerciseId];
      if (!preset) return '';
      const minSets = ex.sets || 1;
      const maxSets = isInteger(ex.setsMax) && ex.setsMax > minSets ? ex.setsMax : minSets;
      const setsText = maxSets > minSets ? `${minSets}–${maxSets} 组` : `${minSets} 组`;
      const minT = ex.targetMin != null ? ex.targetMin : ex.target;
      const maxT = ex.targetMax != null ? ex.targetMax : minT;
      const targetText = maxT != null && maxT !== minT ? `${minT}–${maxT}` : `${minT}`;
      let tail;
      if (preset.metric === 'sec') tail = `${targetText} 秒`;
      else if (preset.id === 'lunge') tail = `${targetText} 次/侧`;
      else tail = `${targetText} 次`;
      return `${setsText} × ${tail}`;
    }

    function formatChineseDuration(totalSec) {
      const sec = Math.max(0, Math.round(totalSec));
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      if (h > 0) return `${h} 小时${m > 0 ? ` ${m} 分` : ''}${s > 0 ? ` ${s} 秒` : ''}`;
      if (m > 0) return `${m} 分${s > 0 ? ` ${s} 秒` : ''}`;
      return `${s} 秒`;
    }

    function runPaceSec(distanceKm, durationSec) {
      return Math.round(durationSec / distanceKm);
    }

    function formatPace(sec) {
      if (!isFiniteNumber(sec) || sec < 0) return '--′--″';
      const total = Math.round(sec);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${m}′${pad2(s)}″`;
    }

    function formatDuration(totalSec) {
      const sec = Math.max(0, Math.round(totalSec));
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
    }

    function formatKm(km) {
      return Number(km).toFixed(2);
    }

    function formatClockMMSS(ms) {
      const total = Math.max(0, Math.ceil(ms / 1000));
      return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
    }

    function exerciseVariant(exercise) {
      return exercise && typeof exercise.variant === 'string' && exercise.variant.trim() ? exercise.variant : DEFAULT_VARIANT;
    }

    function isSideSet(set) {
      return !!set && isFiniteNumber(set.left) && isFiniteNumber(set.right);
    }

    function findLastExerciseRecord(exerciseId, cutoffKey, excludeId = null, variant = null) {
      let best = null;
      const wantedVariant = variant == null ? null : (variant || DEFAULT_VARIANT);
      for (const date of Object.keys(state.workouts)) {
        const logs = state.workouts[date];
        if (!Array.isArray(logs)) continue;
        for (const log of logs) {
          if (log.type !== 'strength' || (excludeId && log.id === excludeId)) continue;
          const key = logOrderKey(log);
          if (key >= cutoffKey) continue;
          const exercise = log.exercises.find(ex => ex.exerciseId === exerciseId && (wantedVariant == null || exerciseVariant(ex) === wantedVariant));
          if (!exercise) continue;
          if (!best || key > best.key) best = { key, date: log.date, log, exercise };
        }
      }
      return best;
    }

    function findPreviousRun(log) {
      let best = null;
      const cutoff = logOrderKey(log);
      for (const date of Object.keys(state.workouts)) {
        const logs = state.workouts[date];
        if (!Array.isArray(logs)) continue;
        for (const other of logs) {
          if (other.type !== 'run' || other.id === log.id) continue;
          const key = logOrderKey(other);
          if (key >= cutoff) continue;
          if (!best || key > best.key) best = { key, log: other };
        }
      }
      return best;
    }

    function sumSetValues(exercise) {
      return exercise.sets.reduce((sum, s) => sum + (isSideSet(s) ? s.left + s.right : s.value), 0);
    }

    function lungeTotals(exercise) {
      let left = 0;
      let right = 0;
      for (const s of exercise.sets) {
        if (isSideSet(s)) { left += s.left; right += s.right; }
        else if (isFiniteNumber(s.value)) { left += s.value; right += s.value; }
      }
      return { left, right };
    }

    function exerciseSetsText(exercise) {
      const preset = EXERCISES[exercise.exerciseId];
      if (!preset || !Array.isArray(exercise.sets)) return '';
      if (preset.id === 'lunge') {
        return exercise.sets.map(s => isSideSet(s) ? `左 ${s.left} / 右 ${s.right} 次` : `${s.value} 次/侧`).join('、');
      }
      const unit = preset.metric === 'sec' ? '秒' : '次';
      return `${exercise.sets.map(s => s.value).join('、')} ${unit}`;
    }

    function exerciseTotalText(exercise) {
      const preset = EXERCISES[exercise.exerciseId];
      if (!preset || !Array.isArray(exercise.sets) || !exercise.sets.length) return '共 0 组';
      if (preset.id === 'lunge') {
        const t = lungeTotals(exercise);
        return `共 ${exercise.sets.length} 组 · 左 ${t.left} 次 / 右 ${t.right} 次`;
      }
      const total = exercise.sets.reduce((sum, s) => sum + (isFiniteNumber(s.value) ? s.value : 0), 0);
      if (preset.metric === 'sec') {
        return `共 ${exercise.sets.length} 组 · ${total} 秒${total >= 60 ? `（${formatChineseDuration(total)}）` : ''}`;
      }
      return `共 ${exercise.sets.length} 组 · ${total} 次`;
    }

    function exerciseLoadsText(exercise) {
      const hasLoad = exercise.sets.some(s => s.loadKg != null && s.loadKg > 0);
      if (!hasLoad) return '';
      const values = exercise.sets.map(s => (s.loadKg != null && s.loadKg > 0 ? plainNum(kgToDisplay(s.loadKg), 2) : '0'));
      const allLoaded = exercise.sets.every(s => s.loadKg != null && s.loadKg > 0);
      return `负重 ${values.join(' / ')} ${weightUnitLabel()}${allLoaded ? '' : '（0 为自重）'}`;
    }

    function exerciseRirText(exercise) {
      const hasRir = exercise.sets.some(s => s.rir != null);
      if (!hasRir) return '';
      return `余力（当时还能做几次）${exercise.sets.map(s => (s.rir == null ? '—' : s.rir)).join(' / ')} 次`;
    }

    function setPerformanceText(set, preset) {
      if (!set) return '';
      let text;
      if (preset.id === 'lunge') text = isSideSet(set) ? `左 ${set.left} / 右 ${set.right} 次` : `${set.value} 次/侧`;
      else if (preset.metric === 'sec') text = `${set.value} 秒`;
      else text = `${set.value} 次`;
      if (set.loadKg != null && set.loadKg > 0) text += ` · ${formatLoad(set.loadKg)}`;
      return text;
    }

    function lastSetPerformanceText(last, setIndex) {
      if (!last || !last.exercise || !Array.isArray(last.exercise.sets)) return '';
      const set = last.exercise.sets[setIndex];
      if (!set) return '';
      const preset = EXERCISES[last.exercise.exerciseId];
      return preset ? setPerformanceText(set, preset) : '';
    }

    function lastRecordSummary(last) {
      if (!last) return '';
      const ex = last.exercise;
      const load = exerciseLoadsText(ex);
      const variant = exerciseVariant(ex);
      const variantText = variant !== DEFAULT_VARIANT ? `「${variant}」` : '';
      return `${shortDate(last.date)}${variantText} · ${exerciseSetsText(ex)} · ${exerciseTotalText(ex)}${load ? ` · ${load}` : ''}`;
    }

    function compareExerciseForLog(exercise, log) {
      const variant = exerciseVariant(exercise);
      const prev = findLastExerciseRecord(exercise.exerciseId, logOrderKey(log), log.id, variant);
      if (!prev) return { first: true, text: `首次记录${variant !== DEFAULT_VARIANT ? `「${variant}」` : ''} · 下次可对比` };
      const preset = EXERCISES[exercise.exerciseId];
      const prevEx = prev.exercise;
      const setsDiff = exercise.sets.length - prevEx.sets.length;
      const setsPart = setsDiff === 0 ? '组数持平' : `组数 ${signedNum(setsDiff, 0)}`;
      if (preset.id === 'lunge') {
        const cur = lungeTotals(exercise);
        const old = lungeTotals(prevEx);
        const dl = cur.left - old.left;
        const dr = cur.right - old.right;
        const lPart = dl === 0 ? '左腿持平' : `左腿 ${signedNum(dl, 0)} 次`;
        const rPart = dr === 0 ? '右腿持平' : `右腿 ${signedNum(dr, 0)} 次`;
        return { first: false, text: `较上次同动作同变式：${lPart} · ${rPart} · ${setsPart}` };
      }
      const curTotal = exercise.sets.reduce((sum, s) => sum + (isFiniteNumber(s.value) ? s.value : 0), 0);
      const prevTotal = prevEx.sets.reduce((sum, s) => sum + (isFiniteNumber(s.value) ? s.value : 0), 0);
      const diff = curTotal - prevTotal;
      const unit = preset.metric === 'sec' ? '秒' : '次';
      const totalLabel = preset.metric === 'sec' ? '总秒数' : '总次数';
      const totalPart = diff === 0 ? `${totalLabel}持平` : `${totalLabel} ${signedNum(diff, 0)} ${unit}`;
      return { first: false, text: `较上次同动作同变式：${totalPart} · ${setsPart}` };
    }

    function compareRunForLog(log) {
      const prev = findPreviousRun(log);
      if (!prev) return { first: true, text: '首次跑步记录，下次可对比配速。' };
      const deltaKm = cleanNum(log.distanceKm - prev.log.distanceKm, 2);
      const distPart = deltaKm === 0 ? '距离持平' : `距离 ${deltaKm > 0 ? '+' : '−'}${Math.abs(deltaKm).toFixed(2)} km`;
      const curPace = runPaceSec(log.distanceKm, log.durationSec);
      const prevPace = runPaceSec(prev.log.distanceKm, prev.log.durationSec);
      const paceDiff = curPace - prevPace;
      const pacePart = paceDiff === 0 ? '配速持平' : `配速${paceDiff < 0 ? '快' : '慢'} ${formatPace(Math.abs(paceDiff))}/km`;
      return { first: false, text: `较上次：${distPart} · ${pacePart}` };
    }

    function workoutCreatedLabel(log) {
      const d = new Date(log.createdAt);
      if (Number.isNaN(d.getTime())) return '';
      return `记录于 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }

    function workoutBrief(log) {
      if (log.type === 'run') {
        return `${formatKm(log.distanceKm)} km · ${formatDuration(log.durationSec)} · ${formatPace(runPaceSec(log.distanceKm, log.durationSec))}/km${log.feel ? ` · ${log.feel}` : ''}`;
      }
      const totalSets = log.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
      const names = log.exercises.map(ex => ex.name);
      const namePart = names.length > 2 ? `${names.slice(0, 2).join('、')}等 ${names.length} 个动作` : names.join('、');
      return `${namePart} · ${totalSets} 组${log.durationSec ? ` · ${formatDuration(log.durationSec)}` : ''}`;
    }

    function workoutComparisonLine(log) {
      if (log.type === 'run') {
        const cmp = compareRunForLog(log);
        return cmp.first ? '首次跑步记录，下次可对比配速' : cmp.text;
      }
      if (!log.exercises.length) return '';
      const first = log.exercises[0];
      const cmp = compareExerciseForLog(first, log);
      return cmp.first ? `${first.name}首次记录，下次可对比` : `${first.name} ${cmp.text}`;
    }

    function strengthPlannedSummary(planDay) {
      if (planDay.type !== 'strength') return '';
      return planDay.exercises.map(ex => `${EXERCISES[ex.exerciseId].name} ${formatPlanTarget(ex)}`).join('、');
    }

    /* =========================================================
       Rendering · main tabs
       ========================================================= */
    const appMain = document.getElementById('appMain');
    const storageBannerHost = document.getElementById('storageBanner');
    const modalRoot = document.getElementById('modalRoot');
    const toastEl = document.getElementById('toast');

    function updateStorageBanner() {
      if (!storageBannerHost) return;
      let message = '';
      let kind = '';
      if (runtime.writeFailed) {
        message = runtime.blocked
          ? '当前浏览器禁止本地存储，记录只保留在这个页面。刷新、关闭或换设备后不会保留，请立即到设置导出 JSON 备份。'
          : '保存到本机失败，可能是存储空间不足或被浏览器限制。本次更改仅在当前页面有效，请立即到设置导出 JSON 备份。';
        kind = runtime.blocked ? 'blocked' : 'write';
      } else if (runtime.blocked) {
        message = '当前浏览器禁止本地存储，记录只保留在这个页面。刷新或关闭后不会保留，请到设置导出 JSON 备份。';
        kind = 'blocked';
      } else if (runtime.loadIssue) {
        message = runtime.loadIssue;
        kind = 'load';
      }
      if (!message) {
        storageBannerHost.innerHTML = '';
        return;
      }
      storageBannerHost.innerHTML = `<div class="storage-banner" role="alert">
        ${icon('info', 17)}
        <div class="storage-banner-copy">
          <div>${message}</div>
          <div class="storage-banner-actions">
            <button type="button" data-banner-action="open-settings">去设置导出 / 恢复</button>
            ${kind === 'load' ? '<button type="button" data-banner-action="dismiss-load">忽略提示</button>' : ''}
          </div>
        </div>
      </div>`;
    }

    function showToast(message, type = 'default') {
      if (!toastEl) return;
      clearTimeout(toastTimer);
      toastEl.textContent = message;
      toastEl.className = `toast show${type === 'error' ? ' error' : ''}`;
      toastTimer = setTimeout(() => { toastEl.className = 'toast'; }, type === 'error' ? 3200 : 2300);
    }

    function preferredMealForNow() {
      const h = new Date().getHours();
      if (h < 10) return 'breakfast';
      if (h < 15) return 'lunch';
      if (h < 20) return 'dinner';
      return 'snack';
    }

    function dateBarHTML() {
      const today = todayStr();
      const isToday = selectedDate === today;
      const atMin = selectedDate <= MIN_RECORD_DATE;
      return `<div class="date-bar" aria-label="选择记录日期">
        <button class="date-arrow" type="button" data-action="date-prev" aria-label="前一天"${atMin ? ' disabled' : ''}>${icon('chevron-left', 22)}</button>
        <div class="date-center">
          ${icon('calendar', 18)}
          <span class="date-label">${esc(dateBarLabel(selectedDate))}</span>
          <input class="date-native" type="date" data-main-date value="${selectedDate}" min="${MIN_RECORD_DATE}" max="${today}" aria-label="选择日期，当前 ${esc(dateBarLabel(selectedDate))}">
        </div>
        <button class="date-arrow" type="button" data-action="date-next" aria-label="后一天"${isToday ? ' disabled' : ''}>${icon('chevron-right', 22)}</button>
      </div>
      ${!isToday ? `<div class="return-today-row"><button class="return-today" type="button" data-action="return-today">${icon('sun', 14)}回到今天</button></div>` : ''}`;
    }

    function pageTitleRowHTML(title, desc, actionsHTML = '') {
      return `<div class="page-title-row">
        <div><h1 class="page-title">${esc(title)}</h1>${desc ? `<p class="page-desc">${esc(desc)}</p>` : ''}</div>
        ${actionsHTML ? `<div class="page-title-actions">${actionsHTML}</div>` : ''}
      </div>`;
    }

    function onboardingBannerHTML() {
      if (state.settings.onboarded) return '';
      return `<div class="setup-banner">
        <div class="setup-banner-copy"><strong>先花 30 秒确认起点</strong>身高、起始称重日期与每日目标都可以自己改。</div>
        <button class="btn btn-primary btn-small" type="button" data-action="open-onboarding">继续设置</button>
      </div>`;
    }

    function macroValueText(agg, metric, decimals) {
      return metricText(agg, metric, decimals, true);
    }

    function macroPlainText(agg, metric, decimals, unit) {
      if (agg[metric].missing > 0) return '待补充';
      return `${fmtNum(agg[metric].value, decimals)} ${unit}`;
    }

    function nutrientTileHTML(goalKey, agg, dark = false) {
      const meta = GOALS[goalKey];
      const goal = state.settings.goals[goalKey];
      const ev = evalGoal(goalKey, agg);
      const hasTarget = goalHasTarget(goal);
      const target = hasTarget ? `<span>/ ${esc(goalTargetText(goalKey, goal, true))}</span>` : '<span>未设目标</span>';
      const cls = dark ? `macro-tile ${ev.tone}` : `nutrient-tile ${ev.tone}`;
      return `<div class="${cls}">
        <div class="macro-head"><span class="macro-name">${meta.label}</span><span class="macro-status ${ev.tone}">${esc(ev.text)}</span></div>
        <div class="macro-val"><strong>${macroValueText(agg, meta.metric, meta.decimals)}</strong>${target}</div>
        <div class="progress-track" role="progressbar" aria-label="${meta.label}目标进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ev.pct)}"><span class="progress-fill" style="width:${ev.pct.toFixed(1)}%"></span></div>
      </div>`;
    }

    function nutritionHeroHTML(diet, isToday) {
      const kcalGoal = state.settings.goals.calories;
      const kcalEv = evalGoal('calories', diet.agg);
      const hasKcalTarget = goalHasTarget(kcalGoal);
      const kcalValue = metricText(diet.agg, 'kcal', 0, true);
      const targetLine = hasKcalTarget ? `目标 ${goalTargetText('calories', kcalGoal, true)}` : '未设热量目标';
      const confirmLine = diet.confirmedMeals > 0
        ? `已确认 ${diet.confirmedMeals} 餐 · 草稿与计划不计入`
        : '还没有已确认的餐次，草稿不会计入';
      return `<section class="card nutrition-card" aria-labelledby="nutrition-title">
        <div class="nutri-top">
          <div><p class="eyebrow light">吃够了吗</p><h2 class="nutri-title" id="nutrition-title">${isToday ? '今日营养' : '当日营养'}</h2></div>
          <button class="nutri-link" type="button" data-action="go-tab" data-tab="diet">${diet.confirmedMeals > 0 ? '看饮食' : '去记录'}${icon('chevron-right', 14)}</button>
        </div>
        <div class="nutri-main">
          <div class="nutri-big-wrap">
            <div class="nutri-big">${kcalValue}<span class="unit">kcal</span></div>
            <div class="nutri-target">${targetLine}</div>
          </div>
          <span class="status-pill ${kcalEv.tone}">${esc(kcalEv.text)}</span>
        </div>
        <div class="progress-track nutri-progress" role="progressbar" aria-label="热量目标进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(kcalEv.pct)}"><span class="progress-fill" style="width:${kcalEv.pct.toFixed(1)}%"></span></div>
        <div class="nutri-macros">
          ${['protein', 'carbs', 'veg', 'fat'].map(key => nutrientTileHTML(key, diet.agg, true)).join('')}
        </div>
        <div class="nutri-foot">${icon('info', 13)}<span>${confirmLine}</span></div>
      </section>`;
    }

    function dietSummaryHTML(diet) {
      const kcalGoal = state.settings.goals.calories;
      const kcalEv = evalGoal('calories', diet.agg);
      const hasKcalTarget = goalHasTarget(kcalGoal);
      const missingCost = diet.agg.cost.missing;
      const costRight = missingCost > 0
        ? `<span class="unpriced-chip">${missingCost} 项未计价</span>`
        : `<span class="all-priced">${diet.confirmedItems > 0 ? '全部已计价' : '暂无支出'}</span>`;
      return `<section class="card diet-summary" aria-labelledby="diet-summary-title">
        <div class="diet-summary-top">
          <div>
            <p class="eyebrow" id="diet-summary-title">已确认摄入</p>
            <div class="diet-kcal-row">
              <div class="diet-kcal">${metricText(diet.agg, 'kcal', 0, true)}<small>kcal</small></div>
              <span class="status-pill ${kcalEv.tone}">${esc(kcalEv.text)}</span>
            </div>
            <p class="mini-note">${hasKcalTarget ? `热量目标 ${goalTargetText('calories', kcalGoal, true)}` : '未设热量目标，仍会记录实际摄入'}</p>
          </div>
          <span class="count-chip">已确认 ${diet.confirmedMeals}/4 餐</span>
        </div>
        <div class="progress-track diet-progress" role="progressbar" aria-label="热量目标进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(kcalEv.pct)}"><span class="progress-fill${kcalEv.tone === 'over' ? ' over' : ''}" style="width:${kcalEv.pct.toFixed(1)}%"></span></div>
        <div class="nutrient-grid">
          ${['protein', 'carbs', 'veg', 'fat'].map(key => nutrientTileHTML(key, diet.agg, false)).join('')}
        </div>
        <div class="cost-strip">
          <span class="cost-label">${icon('receipt', 15)}已知成本 <strong>${costLabel(diet.agg)}</strong></span>
          ${costRight}
        </div>
        ${budgetLineHTML(diet)}
        <p class="mini-note">只统计已确认餐次；草稿、未确认的修改和训练计划都不计入。</p>
      </section>`;
    }

    function budgetLineHTML(diet) {
      const budget = state.settings.dailyBudget;
      const known = diet.agg.cost.value;
      const missing = diet.agg.cost.missing;
      let text = budget == null ? '未设预算' : (known > budget + 1e-9
        ? `日预算 ¥${fmtNum(budget, 2, 2)} · 按已知费用超出 ¥${fmtNum(known - budget, 2, 2)}`
        : `日预算 ¥${fmtNum(budget, 2, 2)} · 按已知费用还剩 ¥${fmtNum(budget - known, 2, 2)}`);
      if (missing > 0) text += `（另有 ${missing} 项未计价）`;
      return `<div class="budget-line"><span>${icon('wallet', 14)} ${text}</span><button class="text-link" type="button" data-action="edit-budget">${budget == null ? '设预算' : '改预算'}${icon('chevron-right', 12)}</button></div>`;
    }

    function spendingCardHTML(date, diet, isToday) {
      const known = diet.agg.cost.value;
      const unpriced = diet.agg.cost.missing;
      const budget = state.settings.dailyBudget;
      const over = budget != null && known > budget + 1e-9;
      const pct = budget == null ? 0 : (budget > 0 ? clamp((known / budget) * 100, 0, 100) : (known > 0 ? 100 : 0));
      const costChip = unpriced > 0
        ? `<span class="spend-chip warn">${unpriced} 项未计价</span>`
        : `<span class="spend-chip ok">${diet.confirmedItems > 0 ? '全部已计价' : '暂无未计价'}</span>`;
      let budgetValue = '未设预算';
      let budgetClass = 'muted';
      let compareLabel = '预算对照';
      let compareText = '设置预算后显示剩余或超出';
      let compareClass = 'muted';
      if (budget != null) {
        budgetValue = `¥${fmtNum(budget, 2, 2)}`;
        budgetClass = '';
        if (over) {
          compareLabel = '已超出预算';
          compareText = `超出 ¥${fmtNum(known - budget, 2, 2)}`;
          compareClass = 'over';
        } else {
          compareLabel = unpriced > 0 ? '预算内剩余（按已知费用）' : '预算内剩余';
          compareText = `还剩 ¥${fmtNum(budget - known, 2, 2)}`;
          compareClass = 'good';
        }
      }
      return `<section class="card spending-card" aria-labelledby="spending-title">
        <div class="card-head">
          <div><p class="eyebrow">预算与花费</p><h2 class="card-title" id="spending-title">${isToday ? '今天花了多少' : '当天花了多少'}</h2></div>
          <button class="text-link" type="button" data-action="edit-budget">${budget == null ? '设预算' : '改预算'}${icon('chevron-right', 13)}</button>
        </div>
        <div class="spend-main">
          <div class="spend-big">¥${fmtNum(known, 2, 2)}</div>
          <div class="spend-side">${costChip}<span class="spend-chip">已确认 ${diet.confirmedMeals} 餐</span></div>
        </div>
        <div class="spend-budget-row"><span>自设日预算</span><strong class="${budgetClass}">${budgetValue}</strong></div>
        <div class="spend-budget-row"><span>${compareLabel}</span><strong class="${compareClass}">${compareText}</strong></div>
        ${budget != null ? `<div class="progress-track spend-progress" role="progressbar" aria-label="日预算使用进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span class="progress-fill${over ? ' over' : ''}" style="width:${pct.toFixed(1)}%"></span></div>` : ''}
        ${unpriced > 0 && budget != null ? `<p class="mini-note">另有 ${unpriced} 项未计价，实际花费可能高于已知费用；预算对照只按已知费用计算。</p>` : ''}
        <div class="spend-foot">
          <span>${diet.confirmedItems > 0 ? `共 ${diet.confirmedItems} 项已确认食物 · 只统计已确认餐次` : '还没有已确认餐次，草稿不计入花费'}</span>
          <button class="text-link" type="button" data-action="open-price-book">本地单价${icon('chevron-right', 12)}</button>
        </div>
      </section>`;
    }

    function macroOrPending(value, unit = 'g') {
      return value == null ? '待补充' : `${fmtNum(value, 1)} ${unit}`;
    }

    function supplementCandidateHTML(c, nutrientKey, isUnpricedGroup = false) {
      const label = nutrientKey === 'protein' ? '蛋白质' : '碳水';
      const otherParts = [];
      if (nutrientKey !== 'protein') otherParts.push(`蛋白 ${macroOrPending(c.protein)}`);
      if (nutrientKey !== 'carbs') otherParts.push(`碳水 ${macroOrPending(c.carbs)}`);
      otherParts.push(`脂肪 ${macroOrPending(c.fat)}`, `蔬菜 ${macroOrPending(c.veg)}`);
      const badges = [];
      if (c.hasIngredient) badges.push('<span class="cand-badge">今天已有</span>');
      if (c.costKnown) badges.push('<span class="cand-badge local">本地有价</span>');
      if (isUnpricedGroup) badges.push('<span class="cand-badge warn">未计价</span>');
      const overText = c.over > 0.05 ? `比缺口多 ${fmtNum(c.over, 1)} g` : '刚好补足缺口';
      const costHTML = c.costKnown
        ? `<strong>约 ¥${fmtNum(c.costValue, 2, 2)}</strong>`
        : '<strong class="unpriced">未计价</strong>';
      const note = c.costKnown
        ? `按本地单价估算 · ${overText}`
        : `${priceReasonText(c.costInfo)} · 仍列出供参考，不计入费用比较`;
      return `<div class="candidate-card" data-candidate-card="${c.foodId}">
        <div class="cand-head">
          <div class="cand-name-wrap">
            <span class="cand-name">${esc(c.name)}</span>
            <div class="cand-tags">${badges.join('')}</div>
          </div>
          <div class="cand-portion">${esc(c.portionText)}<small>${esc(c.portionSub)}</small></div>
        </div>
        <div class="cand-metrics">
          <div class="cand-metric"><span>实际${label}</span><strong>${fmtNum(c.selectedActual, 1)} g</strong></div>
          <div class="cand-metric"><span>预计费用</span>${costHTML}</div>
          <div class="cand-metric"><span>热量</span><strong>${c.kcal == null ? '待补充' : `${fmtNum(c.kcal, 0)} kcal`}</strong></div>
        </div>
        <div class="cand-other">${otherParts.join(' · ')}</div>
        <div class="cand-foot">
          <span class="cand-note${c.costKnown ? '' : ' warn'}">${esc(note)}</span>
          <button class="btn ${isUnpricedGroup ? 'btn-secondary' : 'btn-primary'} cand-btn" type="button" data-action="supp-draft" data-food-id="${c.foodId}" data-qty="${plainNum(c.qty, 3)}" data-serving="${c.servingGrams == null ? '' : plainNum(c.servingGrams, 3)}" data-nutrient="${nutrientKey}">生成草稿</button>
        </div>
      </div>`;
    }

    function supplementCardHTML(date, diet) {
      const nutrientKey = supplementNutrient === 'carbs' ? 'carbs' : 'protein';
      const info = buildSupplementInfo(nutrientKey, date, diet);
      let body = '';
      if (info.status === 'no_goal') {
        body = `<div class="supp-empty">${icon('info', 17)}<div><strong>还没有设置${info.label}下限目标</strong>先在设置里填写${info.label}目标，才能按真实已吃计算缺口；这里不会自行猜一个数。</div></div>`;
      } else if (info.status === 'pending') {
        body = `<div class="supp-empty">${icon('info', 17)}<div><strong>食物数据还不完整</strong>今天已确认的食物里有${info.label}数值待补充，暂不计算缺口和补足份量。</div></div>`;
      } else if (info.status === 'met') {
        body = `<div class="supp-empty">${icon('check', 17)}<div><strong>${info.label}已达标，不需要补足</strong>已吃 ${fmtNum(info.actual, 1)} g，目标下限 ${fmtNum(info.target, 1)} g。没有硬凑推荐。</div></div>`;
      } else if (!info.priced.length && !info.unpriced.length && !info.unavailable.length) {
        body = `<div class="supp-empty">${icon('info', 17)}<div><strong>暂时没有可比较的方案</strong>候选食材的数据不足，先补全后再计算。</div></div>`;
      } else {
        const parts = [];
        parts.push(`<div class="supp-gap"><strong>${fmtNum(info.gap, 1)} g</strong><span>还差这么多${info.label}</span><small>已吃 ${fmtNum(info.actual, 1)} / 目标 ${fmtNum(info.target, 1)} g · 只比较${info.label}，以下方案互为替代，任选其一。</small></div>`);
        if (info.priced.length) {
          if (info.unpriced.length || info.unavailable.length) parts.push('<div class="cand-divider">有本地单价 · 优先</div>');
          parts.push(`<div class="cand-list">${info.priced.map(c => supplementCandidateHTML(c, nutrientKey, false)).join('')}</div>`);
        }
        if (info.unpriced.length) {
          parts.push('<div class="cand-divider">缺价方案 · 未计价单列</div>');
          parts.push(`<div class="cand-list">${info.unpriced.map(c => supplementCandidateHTML(c, nutrientKey, true)).join('')}</div>`);
        }
        if (info.unavailable.length) {
          parts.push('<div class="cand-divider">食物数据不全 · 暂不计算</div>');
          parts.push(`<div class="cand-list">${info.unavailable.map(c => `<div class="candidate-card unavailable" data-candidate-card="${c.foodId}"><div class="cand-head"><div class="cand-name-wrap"><span class="cand-name">${esc(c.name)}</span><div class="cand-tags">${c.hasIngredient ? '<span class="cand-badge">今天已有</span>' : ''}<span class="cand-badge warn">数据不全</span></div></div></div><div class="cand-other">${esc(c.reason)}，不给份量和费用数值。</div></div>`).join('')}</div>`);
        }
        parts.push('<p class="supp-note">仅比较选中的营养素。选中「生成草稿」只把这一种替代方案放进某一餐的未确认草稿；确认本餐后才计入已吃与花费。</p>');
        body = parts.join('');
      }
      return `<section class="card supplement-card" aria-labelledby="supp-title">
        <div class="card-head">
          <div><p class="eyebrow">吃够了没</p><h2 class="card-title" id="supp-title">还差多少，怎么补</h2></div>
          <div class="supp-tabs" role="group" aria-label="选择要比较的营养素">
            <button type="button" data-action="supp-tab" data-nutrient="protein" class="${nutrientKey === 'protein' ? 'active' : ''}" aria-pressed="${nutrientKey === 'protein'}">蛋白质</button>
            <button type="button" data-action="supp-tab" data-nutrient="carbs" class="${nutrientKey === 'carbs' ? 'active' : ''}" aria-pressed="${nutrientKey === 'carbs'}">碳水</button>
          </div>
        </div>
        ${body}
      </section>`;
    }

    function dietToolsHTML() {
      return `<div class="diet-tools" aria-label="饮食工具">
        <button class="diet-tool" type="button" data-action="open-templates"><span class="diet-tool-icon">${icon('bookmark', 17)}</span><span>常吃套餐</span></button>
        <button class="diet-tool" type="button" data-action="open-pot"><span class="diet-tool-icon">${icon('pot', 17)}</span><span>一锅分餐</span></button>
        <button class="diet-tool" type="button" data-action="open-price-book"><span class="diet-tool-icon">${icon('tag', 17)}</span><span>本地单价</span></button>
      </div>`;
    }

    function planTypeLabel(type) {
      return type === 'strength' ? '力量' : type === 'run' ? '跑步' : '休息';
    }

    function planTypeDayLabel(type) {
      return type === 'strength' ? '力量日' : type === 'run' ? '跑步日' : '休息日';
    }

    function planBadgeHTML(type) {
      const cls = type === 'run' ? 'run' : type === 'rest' ? 'rest' : '';
      const ic = type === 'strength' ? 'dumbbell' : type === 'run' ? 'run' : 'moon';
      return `<span class="day-badge ${cls}">${icon(ic, 13)}${planTypeLabel(type)}</span>`;
    }

    function planBodyHTML(date, planDay, showLast) {
      if (planDay.type === 'strength') {
        const cutoff = newLogCutoff(date);
        return `<ul class="plan-list">
          ${planDay.exercises.map(ex => {
            const preset = EXERCISES[ex.exerciseId];
            let lastLine = '';
            if (showLast) {
              const last = findLastExerciseRecord(ex.exerciseId, cutoff, null, null);
              lastLine = `<span class="plan-last">${last ? `上次：${esc(lastRecordSummary(last))}` : '还没有记录，等你第一次完成。'}</span>`;
            }
            return `<li class="plan-item">
              <div class="plan-item-main"><strong>${preset.name}</strong><span class="plan-kind-hint">${preset.kindHint}</span>${lastLine}</div>
              <span class="plan-target">${formatPlanTarget(ex)}</span>
            </li>`;
          }).join('')}
        </ul>`;
      }
      if (planDay.type === 'run') {
        const planned = planDay.plannedKm != null ? `计划 ${fmtNum(planDay.plannedKm, 2)} km` : '轻松跑';
        return `<div class="plan-callout run">
          <div class="plan-illust">${icon('run', 22)}</div>
          <div class="plan-callout-copy">
            <div class="plan-callout-title">${planned}</div>
            <p class="plan-callout-text">计划只作距离提示，不预设配速。按实际完成的公里数与用时保存后，才会计入完成。</p>
          </div>
        </div>`;
      }
      return `<div class="plan-callout rest">
        <div class="plan-illust">${icon('moon', 21)}</div>
        <div class="plan-callout-copy">
          <div class="plan-callout-title">今天休息，恢复也是训练的一部分</div>
          <p class="plan-callout-text">散步、拉伸或好好睡一觉都可以。想动一动，也可以手动记录一次训练。</p>
        </div>
      </div>`;
    }

    function planStatusHTML(logs, linkAction = '') {
      if (logs.length) {
        const compareLine = workoutComparisonLine(logs[0]);
        return `<div class="plan-status done">
          <div class="plan-status-main">
            <div class="plan-status-line"><span class="plan-status-dot"></span><span>已记录 ${logs.length} 条训练 · 计划本身不计入</span></div>
            <p class="plan-recent">最近：${esc(workoutBrief(logs[0]))}</p>
            ${compareLine ? `<p class="plan-recent plan-recent-compare">${icon('trend', 13)}<span>${esc(compareLine)}</span></p>` : ''}
          </div>
          ${linkAction ? `<button class="text-link" type="button" data-action="${linkAction}" data-tab="training">查看训练${icon('arrow-right', 14)}</button>` : ''}
        </div>`;
      }
      return `<div class="plan-status">
        <div class="plan-status-line"><span class="plan-status-dot"></span><span>尚未记录 · 计划不计入完成</span></div>
      </div>`;
    }

    function planActionButtonsHTML(planDay, hasLogs, compact = true) {
      const size = compact ? ' btn-small' : '';
      if (planDay.type === 'strength') {
        return `<div class="card-actions">
          <button class="btn btn-primary${size}" type="button" data-action="open-strength-log">${hasLogs ? '再练一组力量' : '开始力量训练'}</button>
          <button class="btn btn-secondary${size}" type="button" data-action="open-run-log">${hasLogs ? '再记一次跑步' : '记录跑步'}</button>
        </div>`;
      }
      if (planDay.type === 'run') {
        return `<div class="card-actions">
          <button class="btn btn-primary${size}" type="button" data-action="open-run-log">${hasLogs ? '再记一次跑步' : '记录跑步'}</button>
          <button class="btn btn-secondary${size}" type="button" data-action="open-strength-log">${hasLogs ? '再练力量' : '记录力量'}</button>
        </div>`;
      }
      return `<div class="card-actions">
        <button class="btn btn-secondary${size}" type="button" data-action="open-workout-choice">${hasLogs ? '再记一次训练' : '想练的话，手动记录一次'}</button>
      </div>`;
    }

    function strengthDraftDoneCount(draft) {
      if (!draft || !Array.isArray(draft.exercises)) return 0;
      return draft.exercises.reduce((sum, ex) => sum + ex.sets.filter(s => s.done).length, 0);
    }

    function todayTrainingCardHTML(date, planDay, logs) {
      const isToday = date === todayStr();
      const draft = state.strengthDrafts && state.strengthDrafts[date];
      return `<section class="card training-card" aria-labelledby="today-training-title">
        <div class="card-head">
          <div>
            <p class="eyebrow">${DAY_NAMES[weekdayOf(date)]} · ${planTypeDayLabel(planDay.type)}</p>
            <div class="plan-heading-line"><h2 class="card-title" id="today-training-title">${isToday ? '今日训练计划' : '当日训练计划'}</h2>${planBadgeHTML(planDay.type)}</div>
          </div>
          <button class="text-link" type="button" data-action="edit-plan">调整计划${icon('chevron-right', 13)}</button>
        </div>
        ${draft ? `<div class="today-draft-banner"><span><strong>力量训练草稿未完成</strong>已完成 ${strengthDraftDoneCount(draft)} 组，确认结束前不计入历史</span><button class="btn btn-primary btn-small" type="button" data-action="resume-strength" data-date="${date}">继续训练</button></div>` : ''}
        ${planBodyHTML(date, planDay, false)}
        ${planStatusHTML(logs, 'go-tab')}
        ${planActionButtonsHTML(planDay, logs.length > 0)}
      </section>`;
    }

    function weekCalendarHTML(date) {
      const weekStart = weekStartMonday(date);
      const today = todayStr();
      const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
      const end = days[6];
      const label = `${Number(weekStart.slice(5, 7))}月${Number(weekStart.slice(8, 10))}日 – ${Number(end.slice(5, 7))}月${Number(end.slice(8, 10))}日`;
      const canNext = addDays(weekStart, 7) <= addDays(today, 42);
      return `<section class="card week-calendar-card" aria-label="一周训练日历">
        <div class="week-cal-head">
          <div><p class="eyebrow">一周日历</p><div class="week-cal-range">${label}</div></div>
          <div class="week-cal-nav">
            <button type="button" class="week-nav-btn" data-action="cal-week" data-delta="-7" aria-label="上一周">${icon('chevron-left', 17)}</button>
            <button type="button" class="week-today-btn" data-action="cal-today" aria-label="回到今天">今天</button>
            <button type="button" class="week-nav-btn" data-action="cal-week" data-delta="7" aria-label="下一周"${canNext ? '' : ' disabled'}>${icon('chevron-right', 17)}</button>
          </div>
        </div>
        <div class="week-cal-grid">
          ${days.map(d => {
            const plan = getPlanDay(d);
            const logs = getLogsForDate(d);
            const skipped = isPlanSkipped(d);
            const selected = d === date;
            const isToday = d === today;
            const future = d > today;
            const glyph = skipped ? '跳过' : (plan.type === 'strength' ? '力' : plan.type === 'run' ? '跑' : '休');
            const aria = `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日 ${DAY_NAMES[weekdayOf(d)]}，${skipped ? '已跳过，' : ''}${planTypeDayLabel(plan.type)}${logs.length ? `，实际记录 ${logs.length} 条` : ''}${future ? '，未来计划' : ''}`;
            return `<button type="button" class="week-cal-day ${plan.type}${selected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}${future ? ' is-future' : ''}${skipped ? ' is-skipped' : ''}" data-action="cal-select" data-date="${d}" aria-pressed="${selected}" aria-label="${esc(aria)}">
              <span class="wcd-week">${DAY_SHORT[weekdayOf(d)]}</span>
              <span class="wcd-num">${Number(d.slice(8, 10))}</span>
              <span class="wcd-tag">${glyph}</span>
              ${logs.length ? '<span class="wcd-done" aria-hidden="true">✓</span>' : ''}
              ${isToday ? '<span class="wcd-today-dot" aria-hidden="true"></span>' : ''}
            </button>`;
          }).join('')}
        </div>
        <div class="week-cal-legend"><span><i class="legend-dot strength"></i>力量</span><span><i class="legend-dot run"></i>跑步</span><span><i class="legend-dot rest"></i>休息</span><span class="week-cal-tip">未来日期可看和调整计划，不记实际成绩</span></div>
      </section>`;
    }

    function otherStrengthDraftsHTML(currentDate) {
      const dates = Object.keys(state.strengthDrafts || {}).filter(d => d !== currentDate && isValidDateStr(d)).sort().reverse();
      const editing = activeStrengthEdit && activeStrengthEdit.date !== currentDate ? activeStrengthEdit : null;
      if (!dates.length && !editing) return '';
      return `<section class="card draft-other-card" aria-label="未完成的力量训练">
        <div class="draft-other-title">${icon('dumbbell', 16)}<strong>未完成的力量训练</strong></div>
        ${editing ? `<div class="draft-other-row"><div><strong>${shortDate(editing.date)} · 正在编辑历史记录</strong><span>修改尚未保存</span></div><button class="btn btn-secondary btn-small" type="button" data-action="resume-str-editing" data-date="${editing.date}">回到编辑</button></div>` : ''}
        ${dates.map(d => {
          const dr = state.strengthDrafts[d];
          return `<div class="draft-other-row"><div><strong>${shortDate(d)} ${DAY_NAMES[weekdayOf(d)]}</strong><span>已完成 ${strengthDraftDoneCount(dr)} 组 · 草稿不计入历史</span></div><button class="btn btn-secondary btn-small" type="button" data-action="resume-strength" data-date="${d}">继续训练</button></div>`;
        }).join('')}
      </section>`;
    }

    function renderTraining() {
      const date = selectedDate;
      const today = todayStr();
      const isToday = date === today;
      const future = date > today;
      const planDay = getPlanDay(date);
      const logs = sortedLogsForDate(date);
      const skipped = isPlanSkipped(date);
      const origin = planOriginLabel(date);
      const isEditingThis = activeStrengthEdit && activeStrengthEdit.date === date;
      const draftPanel = isEditingThis ? renderStrengthEditPanel() : (state.strengthDrafts && state.strengthDrafts[date] ? renderActiveStrengthPanel(date) : '');
      const pendingSets = planDay.type === 'strength' ? planDay.exercises.reduce((sum, ex) => sum + ex.sets, 0) : 0;
      return `${pageTitleRowHTML('训练', '按周历安排，按实际记录', `<button class="btn btn-secondary btn-small" type="button" data-action="edit-plan">${icon('settings', 15)}调整周计划</button>`)}
        ${weekCalendarHTML(date)}
        ${otherStrengthDraftsHTML(date)}
        ${draftPanel}
        <section class="card training-plan-card" aria-labelledby="training-plan-title">
          <div class="card-head">
            <div><p class="eyebrow">${origin} · ${DAY_NAMES[weekdayOf(date)]}</p><div class="plan-heading-line"><h2 class="card-title" id="training-plan-title">${isToday ? '今天' : future ? '计划' : '当天'} · ${planTypeDayLabel(planDay.type)}</h2>${planBadgeHTML(planDay.type)}</div></div>
          </div>
          ${skipped ? `<div class="plan-skipped-banner">${icon('info', 15)}<span>已标记跳过这一天的计划，不会产生实际训练记录；周模板没有改变。</span><button class="text-link" type="button" data-action="restore-skip" data-date="${date}">恢复安排</button></div>` : ''}
          ${planBodyHTML(date, planDay, !future)}
          ${future ? `<div class="future-plan-note">${icon('calendar', 15)}<span>这是未来计划，仅供查看和提前调整；到了当天才记录实际完成。${planDay.type === 'strength' ? `参考共 ${pendingSets} 个计划组。` : ''}</span></div>` : `${planStatusHTML(logs)}${planActionButtonsHTML(planDay, logs.length > 0, false)}`}
          <div class="day-plan-tools">
            <button class="day-plan-tool" type="button" data-action="adjust-day" data-date="${date}">${icon('edit', 13)}调整这一天</button>
            <button class="day-plan-tool" type="button" data-action="swap-day" data-date="${date}">${icon('calendar', 13)}临时换日</button>
            ${planDay.type !== 'rest' ? `<button class="day-plan-tool${skipped ? ' is-restoring' : ''}" type="button" data-action="${skipped ? 'restore-skip' : 'skip-day'}" data-date="${date}">${skipped ? '恢复这一天' : '跳过这一天'}</button>` : ''}
          </div>
        </section>
        <div class="section-head"><h2>${isToday ? '今天练得怎么样' : future ? '训练记录' : '当天训练记录'}</h2><span class="section-count">${logs.length} 条记录</span></div>
        ${logs.length
          ? `<div class="log-list">${logs.map(logCardHTML).join('')}</div>`
          : `<div class="empty-inline">${icon('dumbbell', 22)}<span>${future ? '未来日期还没有记录；先按安排准备。' : '这一天还没有训练记录。计划不会自动计入完成，填写实际完成的组数或跑步数据后才会保存。已完成的历史记录也可以在这里补记、修改或删除。'}</span></div>`}
        <p class="mini-note">力量开始后逐组填写并点「完成」，只统计实际完成的组；同一动作、同一变式才对比上次。跑步按总秒数 ÷ 公里数四舍五入到秒，再换成「分′秒″/km」。计划、草稿和改量都不会改写已保存的成绩。</p>`;
    }

    function todayWeightCardHTML(endDate) {
      const latest = latestWeightUpTo(endDate);
      const stats = sevenDayStats(endDate);
      const head = `<div class="card-head">
        <div><p class="eyebrow">身体变化</p><h2 class="card-title" id="home-weight-title">最近体重趋势</h2></div>
        <button class="text-link" type="button" data-action="go-tab" data-tab="trends">看趋势${icon('chevron-right', 13)}</button>
      </div>`;
      if (!latest) {
        return `<section class="card weight-card" aria-labelledby="home-weight-title">
          ${head}
          <div class="empty-state">
            <div class="empty-illust">${icon('scale', 26)}</div>
            <h3>还没有称重记录</h3>
            <p>选一个固定的时间称重，记下第一条。只有真实保存的称重才会出现在这里。</p>
            <button class="btn btn-primary btn-small" type="button" data-action="quick-weight">${icon('plus', 16)}记第一次体重</button>
          </div>
        </section>`;
      }
      const recentRecords = getWeightsInRange(addDays(endDate, -13), endDate);
      const chart = recentRecords.length ? weightChartHTML(endDate, 14, true) : `<div class="chart-empty">${icon('calendar', 19)}<span>近 14 天没有称重，可到趋势查看更早记录。</span></div>`;
      const latestValue = `<div class="stat-value">${fmtNum(kgToDisplay(latest.kg), 1)}<small>${weightUnitLabel()}</small></div>`;
      const meanValue = stats.cur.mean != null ? `<div class="stat-value">${fmtNum(kgToDisplay(stats.cur.mean), 2)}<small>${weightUnitLabel()}</small></div>` : '<div class="stat-value">--</div>';
      const meanSub = `${stats.cur.count}/7 天有称重`;
      return `<section class="card weight-card" aria-labelledby="home-weight-title">
        ${head}
        <div class="weight-overview">
          <div class="weight-stat">
            <div class="stat-label">最新体重 · ${shortDate(latest.date)}</div>
            ${latestValue}
            <div class="stat-sub">截至 ${shortDate(endDate)}</div>
          </div>
          <div class="weight-stat">
            <div class="stat-label">近 7 天均值</div>
            ${meanValue}
            <div class="stat-sub">${meanSub}</div>
          </div>
        </div>
        ${chart}
        ${trendNoteHTML(stats)}
      </section>`;
    }

    function renderToday() {
      const today = todayStr();
      const isToday = selectedDate === today;
      const diet = getDayDiet(selectedDate);
      const planDay = getPlanDay(selectedDate);
      const logs = sortedLogsForDate(selectedDate);
      const prefMeal = preferredMealForNow();
      return `<h1 class="sr-only">${isToday ? '今天' : dateWithWeekday(selectedDate)} · 练与吃</h1>
        ${onboardingBannerHTML()}
        ${dateBarHTML()}
        <section class="quick-actions" aria-label="快捷记录">
          <button class="quick-btn weight" type="button" data-action="quick-weight">
            <span class="quick-icon">${icon('scale', 21)}</span>
            <span class="quick-copy"><span class="quick-title">记体重</span><span class="quick-sub">${weightUnitLabel() === '斤' ? '斤数自动换算' : '按公斤记录'}</span></span>
          </button>
          <button class="quick-btn meal" type="button" data-action="quick-meal">
            <span class="quick-icon">${icon('bowl', 21)}</span>
            <span class="quick-copy"><span class="quick-title">记一餐</span><span class="quick-sub">默认加到${MEAL_MAP[prefMeal].name}</span></span>
          </button>
          <button class="quick-btn workout" type="button" data-action="quick-training">
            <span class="quick-icon">${icon('dumbbell', 21)}</span>
            <span class="quick-copy"><span class="quick-title">记训练</span><span class="quick-sub">力量 / 跑步</span></span>
          </button>
        </section>
        ${nutritionHeroHTML(diet, isToday)}
        ${spendingCardHTML(selectedDate, diet, isToday)}
        ${supplementCardHTML(selectedDate, diet)}
        ${todayTrainingCardHTML(selectedDate, planDay, logs)}
        ${todayWeightCardHTML(selectedDate)}
        <p class="page-footnote">记录只保存在这台设备的当前浏览器中。记得定期到设置导出 JSON 备份。</p>`;
    }

    function itemEnergyHTML(value) {
      if (value == null) return '<div class="item-energy pending"><strong>热量待补充</strong></div>';
      return `<div class="item-energy"><strong>${fmtNum(value, 0)}</strong><span>kcal</span></div>`;
    }

    function mealItemHTML(item, mealId) {
      const c = calculateItemLike(item);
      const info = isBasisKey(item.basis) ? BASIS_INFO[item.basis] : { per: item.basis, unit: item.unit };
      const isPot = item.kind === 'pot';
      const tags = isPot
        ? `<span class="tag warm">整锅分餐</span><span class="tag">${info.per}</span><span class="tag estimate">均匀混合估算</span>`
        : `${item.state ? `<span class="tag warm">${esc(item.state)}</span>` : ''}<span class="tag">${info.per}</span><span class="tag ${item.estimated ? 'estimate' : 'package'}">${item.estimated ? '参考估算' : '包装标示'}</span>`;
      const macroText = `蛋白 ${c.protein == null ? '待补充' : `${fmtNum(c.protein, 1)} g`} · 碳水 ${c.carbs == null ? '待补充' : `${fmtNum(c.carbs, 1)} g`} · 脂肪 ${c.fat == null ? '待补充' : `${fmtNum(c.fat, 1)} g`} · 蔬菜 ${c.veg == null ? '待补充' : `${fmtNum(c.veg, 1)} g`}`;
      const pricing = itemPricingSnapshot(item);
      const priceText = pricingSummaryText(pricing, item.basis);
      const costHTML = c.cost == null
        ? `<span class="cost-sum unpriced">未计价 · ${esc(priceReasonText(c.costInfo))}</span>`
        : `<span class="cost-sum">小计 ¥${fmtNum(c.cost, 2, 2)}</span>`;
      let potLine = '';
      if (isPot && item.potInfo) {
        const allocs = Array.isArray(item.potInfo.rawAllocations) ? item.potInfo.rawAllocations : [];
        const allocText = allocs.slice(0, 6).map(a => `折合${a.name} ${fmtNum(a.grams, 1)} g`).join(' · ');
        const more = allocs.length > 6 ? ` 等 ${allocs.length} 项` : '';
        potLine = `<div class="item-macros">整锅熟重 ${fmtNum(item.potInfo.cookedNetG, 0)} g · 本次 ${fmtNum(item.potInfo.eatenG, 0)} g · 剩余约 ${fmtNum(Math.max(0, item.potInfo.cookedNetG - item.potInfo.eatenG), 0)} g${allocText ? `；${allocText}${more}` : ''}</div>`;
      }
      let servingRow = '';
      if (isCountBasis(item.basis)) {
        const servingVal = itemChosenServing(item);
        const edible = itemDisplayEdibleGrams(item);
        servingRow = `<div class="item-serving-row"><label>每${info.unit}可食 <input class="serving-input" type="number" inputmode="decimal" step="any" min="0" data-item-serving-g data-meal="${mealId}" data-item-id="${esc(item.id)}" value="${servingVal == null ? '' : plainNum(servingVal, 2)}" placeholder="待补充" aria-label="${esc(item.name)}每${info.unit}可食克重"></label><span>g</span>${edible != null ? `<span>· 本项约 ${fmtNum(edible, 0)} g 可食</span>` : '<span>· 克重待补充</span>'}</div>`;
      }
      return `<div class="meal-item" data-item-id="${esc(item.id)}">
        <div class="item-head">
          <div class="item-title-line"><span class="item-name">${esc(item.name)}</span>${tags}</div>
          <button class="item-remove" type="button" data-action="remove-item" data-meal="${mealId}" data-item-id="${esc(item.id)}" aria-label="移除${esc(item.name)}">${icon('close', 16)}</button>
        </div>
        <div class="item-calc">
          <div class="stepper">
            <button class="step-btn" type="button" data-action="item-step" data-meal="${mealId}" data-item-id="${esc(item.id)}" data-dir="-1" aria-label="减少${esc(item.name)}用量">${icon('minus', 15)}</button>
            <div class="qty-wrap">
              <input class="qty-input" type="number" inputmode="decimal" step="any" min="0" data-item-qty="${esc(item.id)}" data-meal="${mealId}" value="${plainNum(item.qty, 3)}" aria-label="${esc(item.name)}用量，单位${info.unit}">
              <span class="qty-unit">${info.unit}</span>
            </div>
            <button class="step-btn" type="button" data-action="item-step" data-meal="${mealId}" data-item-id="${esc(item.id)}" data-dir="1" aria-label="增加${esc(item.name)}用量">${icon('plus', 15)}</button>
          </div>
          ${itemEnergyHTML(c.kcal)}
        </div>
        <div class="item-macros">${macroText}</div>
        ${potLine}
        ${servingRow}
        <div class="item-cost">
          <span class="item-price-text">${esc(priceText)}</span>
          <button class="price-edit-btn" type="button" data-action="edit-item-price" data-meal="${mealId}" data-item-id="${esc(item.id)}">${icon('edit', 12)}${pricing ? '改价' : '设价'}</button>
          ${costHTML}
        </div>
      </div>`;
    }

    function mealCardHTML(meal, date, storedMeal) {
      const m = storedMeal || emptyMeal();
      const items = Array.isArray(m.items) ? m.items : [];
      const hasItems = items.length > 0;
      const status = m.status === 'confirmed' ? 'confirmed' : 'draft';
      const agg = aggregateItems(items);
      const badgeText = status === 'confirmed' ? '已确认 · 计入合计' : hasItems ? '草稿 · 不计入' : '未记录';
      const badgeClass = status === 'confirmed' ? 'confirmed' : hasItems ? 'draft' : '';
      const kcalHTML = agg.kcal.missing > 0
        ? '<span class="pending" style="font-weight:700;color:#95601C;">本餐热量待补充</span>'
        : `<strong>${fmtNum(agg.kcal.value, 0)}</strong> kcal`;
      const costHTML = agg.cost.missing > 0
        ? `已知成本 <strong>¥${fmtNum(agg.cost.value, 2, 2)}</strong> · ${agg.cost.missing} 项未计价`
        : `成本 <strong>¥${fmtNum(agg.cost.value, 2, 2)}</strong>`;
      const itemsHTML = hasItems
        ? items.map(item => mealItemHTML(item, meal.id)).join('')
        : '<div class="meal-empty">还没有食物。可以添加食物，或复制昨天已确认的这一餐。</div>';
      let hint = '';
      if (status === 'confirmed') hint = `<div class="meal-hint confirmed">${icon('check', 13)}<span>已计入合计。改量或删项后会转为草稿，需要重新确认。</span></div>`;
      else if (hasItems) hint = `<div class="meal-hint">${icon('info', 13)}<span>草稿不计入合计。点击「确认本餐」后才会计入。</span></div>`;
      const confirmBtn = status === 'confirmed'
        ? `<button class="btn btn-confirmed btn-small" type="button" disabled>${icon('check', 16)}已确认</button>`
        : `<button class="btn btn-primary btn-small" type="button" data-action="confirm-meal" data-meal="${meal.id}"${hasItems ? '' : ' disabled'}>确认本餐</button>`;
      return `<article class="card meal-card" data-meal-card="${meal.id}" aria-label="${meal.name}">
        <div class="meal-head">
          <div class="meal-title-wrap">
            <span class="meal-mark ${meal.mark}">${icon(meal.id === 'snack' ? 'spark' : meal.id === 'breakfast' ? 'sun' : meal.id === 'lunch' ? 'bowl' : 'utensils', 18)}</span>
            <h3 class="meal-title">${meal.name}</h3>
            <span class="meal-state ${badgeClass}">${badgeText}</span>
          </div>
          <div class="meal-head-actions">
            <button class="meal-save-btn" type="button" data-action="save-meal-template" data-meal="${meal.id}" aria-label="把${meal.name}存为常吃套餐"${hasItems ? '' : ' disabled'}>${icon('bookmark', 14)}存套餐</button>
            <button class="copy-btn" type="button" data-action="copy-yesterday" data-meal="${meal.id}" aria-label="复制昨天已确认的${meal.name}">${icon('copy', 14)}复制昨天</button>
          </div>
        </div>
        ${hasItems ? `<div class="meal-items">${itemsHTML}</div>
          <div class="meal-sum">
            <div class="meal-kcal">${kcalHTML}</div>
            <div class="meal-cost">${costHTML}</div>
          </div>
          <div class="meal-macros">蛋白 ${macroPlainText(agg, 'protein', 1, 'g')} · 碳水 ${macroPlainText(agg, 'carbs', 1, 'g')} · 脂肪 ${macroPlainText(agg, 'fat', 1, 'g')} · 蔬菜 ${macroPlainText(agg, 'veg', 1, 'g')}</div>`
        : itemsHTML}
        <div class="meal-actions">
          <button class="btn btn-secondary btn-small" type="button" data-action="add-food" data-meal="${meal.id}">${icon('plus', 15)}添加食物</button>
          ${confirmBtn}
        </div>
        ${hint}
      </article>`;
    }

    function starterCardHTML() {
      return `<div class="starter-card">
        <div><strong>想从示例草稿开始？</strong><p>熟米饭 早餐 200 g、午餐 400 g、晚餐 400 g。只放进草稿，确认前不计入。</p></div>
        <button class="btn btn-small" type="button" data-action="load-starter">载入草稿</button>
      </div>`;
    }

    function renderDiet() {
      const date = selectedDate;
      const diet = getDayDiet(date);
      const day = state.meals[date];
      const itemCount = MEALS.reduce((sum, meal) => sum + ((day && day[meal.id] && Array.isArray(day[meal.id].items)) ? day[meal.id].items.length : 0), 0);
      return `${pageTitleRowHTML('饮食', '先看已吃够没，再编辑草稿与餐次', `<button class="btn btn-secondary btn-small" type="button" data-action="open-library">${icon('plus', 15)}食物库</button>`)}
        ${dateBarHTML()}
        ${dietToolsHTML()}
        ${dietSummaryHTML(diet)}
        ${itemCount === 0 ? starterCardHTML() : ''}
        <div class="section-head"><h2>餐次草稿与记录</h2><span class="section-count">确认后才计入</span></div>
        ${MEALS.map(meal => mealCardHTML(meal, date, day && day[meal.id] ? day[meal.id] : null)).join('')}
        <p class="page-footnote">每个食物保留添加时的营养快照。修改自定义食物只影响之后新增的分量，不会改写历史餐次。</p>`;
    }

    function logCardHTML(log) {
      if (log.type === 'run') {
        const pace = runPaceSec(log.distanceKm, log.durationSec);
        const cmp = compareRunForLog(log);
        const snackDraft = state.runSnackDrafts && state.runSnackDrafts[log.id];
        let snackPrompt = '';
        if (snackDraft) {
          const picked = snackDraft.items.filter(it => it.checked).length;
          const foodNames = snackDraft.items.map(it => {
            const f = findFoodById(it.foodId);
            return f ? `${f.name} ${qtyLabelForFood(f, it.qty)}` : '';
          }).filter(Boolean).slice(0, 3).join('、');
          snackPrompt = `<div class="run-snack-prompt">
            <div><strong>跑后加餐草稿</strong><span>${picked > 0 ? `已勾选 ${picked} 项，未确认前不记入` : '默认不勾选 · 用户确认吃过才记入'}${foodNames ? ` · 如 ${esc(foodNames)}` : ''}</span></div>
            <button class="btn btn-secondary btn-small" type="button" data-action="open-run-snack" data-log-id="${esc(log.id)}">${picked > 0 ? '继续确认' : '查看草稿'}</button>
          </div>`;
        }
        return `<article class="card log-card run-log" data-log-card="${esc(log.id)}">
          <div class="log-head">
            <div class="log-type"><span class="log-icon">${icon('run', 20)}</span><div><h3 class="log-title">跑步</h3><div class="log-sub">${workoutCreatedLabel(log)} · 按实际记录</div></div></div>
            <div class="log-actions">
              <button class="mini-icon-btn" type="button" data-action="log-edit" data-log-id="${esc(log.id)}" data-date="${log.date}" aria-label="编辑这次跑步">${icon('edit', 18)}</button>
              <button class="mini-icon-btn danger" type="button" data-action="log-delete" data-log-id="${esc(log.id)}" data-date="${log.date}" aria-label="删除这次跑步">${icon('trash', 18)}</button>
            </div>
          </div>
          <div class="run-metrics">
            <div class="run-metric"><div class="metric-label">距离</div><div class="metric-value">${formatKm(log.distanceKm)}<small>km</small></div></div>
            <div class="run-metric"><div class="metric-label">用时</div><div class="metric-value">${formatDuration(log.durationSec)}</div></div>
            <div class="run-metric"><div class="metric-label">配速</div><div class="metric-value">${formatPace(pace)}<small>/km</small></div></div>
          </div>
          ${log.feel ? `<div class="log-feel-line"><span>主观感受</span><strong>${esc(log.feel)}</strong></div>` : ''}
          <div class="log-compare${cmp.first ? ' first' : ''}">${icon(cmp.first ? 'info' : 'trend', 14)}<span>${esc(cmp.text)}</span></div>
          ${snackPrompt}
        </article>`;
      }
      const totalSets = log.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
      const subParts = [workoutCreatedLabel(log), `${log.exercises.length} 个动作`, `${totalSets} 组`];
      if (log.durationSec) subParts.push(`实际用时 ${formatDuration(log.durationSec)}`);
      if (log.endedEarly) subParts.push('提前结束');
      return `<article class="card log-card" data-log-card="${esc(log.id)}">
        <div class="log-head">
          <div class="log-type"><span class="log-icon">${icon('dumbbell', 20)}</span><div><h3 class="log-title">力量训练</h3><div class="log-sub">${esc(subParts.join(' · '))}</div></div></div>
          <div class="log-actions">
            <button class="mini-icon-btn" type="button" data-action="log-edit" data-log-id="${esc(log.id)}" data-date="${log.date}" aria-label="编辑这次力量训练">${icon('edit', 18)}</button>
            <button class="mini-icon-btn danger" type="button" data-action="log-delete" data-log-id="${esc(log.id)}" data-date="${log.date}" aria-label="删除这次力量训练">${icon('trash', 18)}</button>
          </div>
        </div>
        ${log.exercises.map(ex => {
          const cmp = compareExerciseForLog(ex, log);
          const loads = exerciseLoadsText(ex);
          const rir = exerciseRirText(ex);
          const variant = exerciseVariant(ex);
          return `<div class="exercise-log">
            <div class="exercise-log-top"><span class="exercise-log-name">${ex.name}${variant !== DEFAULT_VARIANT ? `<span class="log-variant-tag">${esc(variant)}</span>` : ''}</span><span class="exercise-log-total">${exerciseTotalText(ex)}</span></div>
            <div class="exercise-log-sets">${esc(exerciseSetsText(ex))}</div>
            ${loads ? `<div class="exercise-log-load">${esc(loads)}</div>` : ''}
            ${rir ? `<div class="exercise-log-load">${esc(rir)}</div>` : ''}
            <div class="exercise-compare${cmp.first ? ' first' : ''}">${icon(cmp.first ? 'spark' : 'trend', 12)}<span>${esc(cmp.text)}</span></div>
          </div>`;
        }).join('')}
      </article>`;
    }

    function weightRowHTML(rec) {
      const note = rec.note ? `<span class="weight-note-tag">${esc(rec.note)}</span>` : '';
      const equiv = weightUnit() === 'jin' ? `${plainNum(rec.kg, 2)} kg` : `${plainNum(rec.kg * 2, 1)} 斤`;
      return `<div class="weight-row">
        <div class="weight-row-date"><strong>${shortDate(rec.date)} ${DAY_NAMES[weekdayOf(rec.date)]}</strong><span>${rec.date}${note}</span></div>
        <div class="weight-row-value"><div class="weight-row-main">${fmtNum(kgToDisplay(rec.kg), 2)}<small>${weightUnitLabel()}</small></div><div class="weight-row-equiv">≈ ${equiv}</div></div>
        <div class="weight-row-actions">
          <button class="mini-icon-btn" type="button" data-action="weight-edit" data-date="${rec.date}" aria-label="修改${shortDate(rec.date)}的体重">${icon('edit', 18)}</button>
          <button class="mini-icon-btn danger" type="button" data-action="weight-delete" data-date="${rec.date}" aria-label="删除${shortDate(rec.date)}的体重">${icon('trash', 18)}</button>
        </div>
      </div>`;
    }

    function renderTrends() {
      const end = todayStr();
      const range = [7, 30, 90].includes(trendRange) ? trendRange : 7;
      const start = addDays(end, -(range - 1));
      const records = getWeightsInRange(start, end);
      const stats = sevenDayStats(end);
      const latest = latestWeightUpTo(end);
      const model = buildWeightChartModel(end, range);
      const hasChart = model.actualPoints.length > 0 || model.maPoints.length > 0;
      const chart = hasChart ? weightChartHTML(end, range, false, model) : '';
      const meanText = stats.cur.mean != null ? `${fmtNum(kgToDisplay(stats.cur.mean), 2)}<small>${weightUnitLabel()}</small>` : '暂无数据';
      const meanSub = `${stats.cur.count}/7 天有称重${stats.cur.mean == null ? ' · 暂无均值' : ''}`;
      let deltaValue = '--';
      let deltaClass = '';
      let deltaVerdict = stats.cur.count > 0 ? '暂不判断变化' : '数据不足';
      if (stats.enough) {
        deltaClass = stats.verdict;
        deltaValue = `${signedNum(kgToDisplay(stats.delta), 2, false)}<small>${weightUnitLabel()}</small>`;
        deltaVerdict = trendVerdictText(stats.verdict);
      }
      return `${pageTitleRowHTML('趋势', '看长期变化，不被单日体重牵着走', `<button class="btn btn-primary btn-small" type="button" data-action="quick-weight">${icon('plus', 15)}记体重</button>`)}
        <section class="card trend-card" aria-labelledby="trend-range-label">
          <div class="trend-toolbar">
            <div class="segmented" role="group" aria-label="图表时间范围">
              ${[7, 30, 90].map(n => `<button type="button" data-action="trend-range" data-range="${n}" class="${range === n ? 'active' : ''}" aria-pressed="${range === n}">近 ${n} 天</button>`).join('')}
            </div>
            <span class="trend-window" id="trend-range-label">${slashDate(start)} – ${slashDate(end)}</span>
          </div>
          <div class="trend-hero">
            <div class="trend-mean-block">
              <div class="stat-label">近 7 天均值</div>
              <div class="trend-mean">${meanText}</div>
              <div class="trend-mean-sub">${meanSub}</div>
            </div>
            <div class="trend-delta-block">
              <div class="delta-label">较前 7 天</div>
              <div class="delta-value ${deltaClass}">${deltaValue}</div>
              <div class="delta-verdict">${deltaVerdict}</div>
            </div>
          </div>
          ${hasChart ? `<div class="trend-chart-layout">${chart}${weightChartSideSummaryHTML(model)}</div>${weightPointDetailHTML(model)}` : `<div class="chart-empty">${icon('calendar', 20)}<span>近 ${range} 天还没有称重记录。切换范围，或记一次体重。</span></div>`}
          ${trendNoteHTML(stats)}
          <p class="method-note">浅色圆点＝真实称重；粗线＝截至每个日期、往前 7 个自然日（含当天）内有记录日期的算术平均，样本可以是 1–7 天。窗口内没有记录就断开；即使绘图区间开始时没有当天称重，也会读取之前 6 天已有记录。点圆点可看当天原始体重、均值与样本天数。趋势结论仍要求近 7 天与前 7 天各至少 4 天有称重；周报的样本门槛可单独调整。</p>
        </section>
        ${weeklyReportHTML()}
        <div class="section-head"><h2>称重记录</h2><span class="section-count">近 ${range} 天 · ${records.length} 条</span></div>
        <div class="card records-card">
          ${records.length ? [...records].reverse().map(weightRowHTML).join('') : '<div class="record-empty">这段时间还没有称重记录。</div>'}
        </div>
        <p class="page-footnote">统一按 kg 保存原值 · 当前按 ${weightUnit() === 'jin' ? '市斤（斤）' : 'kg'} 显示${latest ? ` · 最近一次 ${shortDate(latest.date)}` : ' · 还没有称重'}。每天保留一条代表体重；修改备注、替换或删除后，7 日均值、趋势图与涉及该日期的周报会按日期重新计算。</p>`;
    }

    function renderApp({ resetScroll = false } = {}) {
      const today = todayStr();
      if (activeTab === 'training') {
        const maxTrainingDate = addDays(today, 42);
        if (selectedDate > maxTrainingDate) selectedDate = maxTrainingDate;
        if (selectedDate < MIN_RECORD_DATE) selectedDate = today;
      } else if (selectedDate > today) {
        selectedDate = today;
      }
      const scrollY = window.scrollY || 0;
      if (activeTab === 'diet') appMain.innerHTML = renderDiet();
      else if (activeTab === 'training') appMain.innerHTML = renderTraining();
      else if (activeTab === 'trends') appMain.innerHTML = renderTrends();
      else appMain.innerHTML = renderToday();
      document.querySelectorAll('.nav-item').forEach(btn => {
        const isActive = btn.dataset.tab === activeTab;
        btn.classList.toggle('active', isActive);
        if (isActive) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
      updateStorageBanner();
      if (resetScroll) window.scrollTo(0, 0);
      else window.scrollTo(0, scrollY);
    }

    /* =========================================================
       Modal manager
       ========================================================= */
    function focusableIn(root) {
      return [...root.querySelectorAll('button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter(el => el.getClientRects().length > 0 && !el.closest('[hidden]'));
    }

    function openLayer({ html = '', className = '', label = '', dismissible = true, onClose = null }) {
      if (!modalStack.length) lastFocusedBeforeModal = document.activeElement;
      const layer = {
        id: ++layerSeq,
        el: document.createElement('div'),
        panel: null,
        dismissible: dismissible !== false,
        onClose: typeof onClose === 'function' ? onClose : null,
        closed: false
      };
      layer.el.className = 'modal-layer';
      layer.el.dataset.layerId = String(layer.id);
      layer.el.innerHTML = `<div class="modal-backdrop" data-modal-backdrop></div><section class="modal-panel ${className}" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</section>`;
      layer.panel = layer.el.querySelector('.modal-panel');
      modalRoot.appendChild(layer.el);
      modalStack.push(layer);
      document.documentElement.classList.add('modal-open');
      requestAnimationFrame(() => {
        if (modalStack[modalStack.length - 1] !== layer) return;
        const preferred = layer.el.querySelector('[autofocus]');
        const firstInput = layer.el.querySelector('.modal-body input:not([disabled]):not([type="hidden"]), .modal-body select:not([disabled]), .modal-body textarea:not([disabled])');
        const target = preferred || firstInput || focusableIn(layer.panel)[0];
        if (target) {
          try { target.focus({ preventScroll: true }); } catch (err) { /* no-op */ }
        }
      });
      return layer;
    }

    function setLayerHTML(layer, html) {
      layer.panel.innerHTML = html;
    }

    function closeLayer(layer, result) {
      if (!layer || layer.closed) return;
      layer.closed = true;
      const idx = modalStack.indexOf(layer);
      if (idx >= 0) modalStack.splice(idx, 1);
      layer.el.remove();
      if (!modalStack.length) {
        document.documentElement.classList.remove('modal-open');
        if (lastFocusedBeforeModal && document.contains(lastFocusedBeforeModal)) {
          try { lastFocusedBeforeModal.focus({ preventScroll: true }); } catch (err) { /* no-op */ }
        }
        lastFocusedBeforeModal = null;
      }
      if (layer.onClose) {
        try { layer.onClose(result); } catch (err) { console.error(err); }
      }
      if (modalStack.length) {
        const top = modalStack[modalStack.length - 1];
        if (!top.el.contains(document.activeElement)) {
          requestAnimationFrame(() => {
            if (modalStack[modalStack.length - 1] !== top) return;
            const target = top.el.querySelector('[autofocus]') || focusableIn(top.panel)[0];
            if (target) {
              try { target.focus({ preventScroll: true }); } catch (err) { /* no-op */ }
            }
          });
        }
      }
    }

    function closeAllLayers() {
      while (modalStack.length) {
        const top = modalStack[modalStack.length - 1];
        top.closed = true;
        modalStack.pop();
        top.el.remove();
        if (top.onClose) {
          try { top.onClose(undefined); } catch (err) { console.error(err); }
        }
      }
      document.documentElement.classList.remove('modal-open');
      lastFocusedBeforeModal = null;
    }

    function modalHeaderHTML(title, subtitle = '', closeAttr = 'data-modal-close') {
      return `<div class="modal-head">
        <div><h2>${esc(title)}</h2>${subtitle ? `<p class="modal-sub">${subtitle}</p>` : ''}</div>
        <button class="modal-close" type="button" ${closeAttr} aria-label="关闭">${icon('close', 19)}</button>
      </div>`;
    }

    function confirmDialog({ title, message = '', confirmText = '确认', cancelText = '取消', danger = false, warning = '' }) {
      return new Promise(resolve => {
        let settled = false;
        let layer = null;
        const finish = value => {
          if (settled) return;
          settled = true;
          closeLayer(layer, value === true);
          resolve(value === true);
        };
        layer = openLayer({
          label: title,
          dismissible: true,
          onClose: result => {
            if (!settled) {
              settled = true;
              resolve(result === true);
            }
          },
          html: `<div class="dialog-body">
            <div class="dialog-icon${danger ? ' danger' : ''}">${icon(danger ? 'trash' : 'info', 23)}</div>
            <h2 class="dialog-title">${esc(title)}</h2>
            <div class="dialog-message">${message}</div>
            ${warning ? `<div class="dialog-warning">${warning}</div>` : ''}
          </div>
          <div class="dialog-actions">
            <button class="btn btn-ghost btn-grow" type="button" data-dialog-cancel>${esc(cancelText)}</button>
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-grow" type="button" data-dialog-confirm>${esc(confirmText)}</button>
          </div>`
        });
        layer.el.classList.add('center');
        layer.el.addEventListener('click', e => {
          if (e.target.closest('[data-dialog-confirm]')) finish(true);
          else if (e.target.closest('[data-dialog-cancel]')) finish(false);
        });
      });
    }

    function messageDialog({ title, html = '', confirmText = '知道了', tone = 'info' }) {
      return new Promise(resolve => {
        let layer = null;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          closeLayer(layer, true);
          resolve(true);
        };
        layer = openLayer({
          label: title,
          dismissible: true,
          onClose: () => { if (!done) { done = true; resolve(true); } },
          html: `<div class="dialog-body">
            <div class="dialog-icon${tone === 'danger' ? ' danger' : tone === 'warn' ? ' warn' : ''}">${icon(tone === 'danger' ? 'info' : tone === 'warn' ? 'info' : 'info', 23)}</div>
            <h2 class="dialog-title">${esc(title)}</h2>
            <div class="dialog-message">${html}</div>
          </div>
          <div class="dialog-actions"><button class="btn btn-primary btn-grow" type="button" data-dialog-ok>${esc(confirmText)}</button></div>`
        });
        layer.el.classList.add('center');
        layer.el.addEventListener('click', e => { if (e.target.closest('[data-dialog-ok]')) finish(); });
      });
    }

    modalRoot.addEventListener('click', e => {
      const top = modalStack[modalStack.length - 1];
      if (!top) return;
      if (e.target.closest('[data-modal-backdrop]') && top.dismissible) closeLayer(top);
      else if (e.target.closest('[data-modal-close]') && top.dismissible) closeLayer(top);
    });

    document.addEventListener('keydown', e => {
      if (!modalStack.length) return;
      const top = modalStack[modalStack.length - 1];
      if (e.key === 'Escape') {
        if (top.dismissible) {
          e.preventDefault();
          closeLayer(top);
        }
        return;
      }
      if (e.key === 'Tab') {
        const list = focusableIn(top.panel);
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!top.el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    });

    /* =========================================================
       Onboarding
       ========================================================= */
    function obConversionText(raw, unit) {
      const n = Number(String(raw).trim());
      if (String(raw).trim() === '' || !Number.isFinite(n) || n <= 0) {
        return '输入体重后自动显示换算，保存时统一按 kg 记录。';
      }
      const kg = displayToKg(n, unit);
      if (unit === 'jin') return `${plainNum(n, 1)} 斤 ≈ ${plainNum(kg, 2)} kg · 保存时统一按 kg 记录。`;
      return `${plainNum(n, 2)} kg ≈ ${plainNum(kg * 2, 1)} 斤 · 保存时统一按 kg 记录。`;
    }

    function openOnboarding() {
      const startUnit = state.settings.weightUnit === 'kg' ? 'kg' : 'jin';
      const draft = {
        step: 1,
        unit: startUnit,
        height: state.settings.heightCm == null ? '' : String(state.settings.heightCm),
        weight: startUnit === 'jin' ? '112.8' : '56.4',
        date: todayStr(),
        recordWeight: true,
        goals: cloneGoals(state.settings.goals)
      };
      let saving = false;
      const layer = openLayer({
        className: 'modal-onboard',
        label: '设置练与吃的起点',
        dismissible: false,
        html: ''
      });

      function errorEl() { return layer.el.querySelector('[data-ob-error]'); }
      function showError(message) {
        const el = errorEl();
        if (!el) return;
        el.textContent = message;
        el.hidden = false;
        el.scrollIntoView({ block: 'nearest' });
      }

      function stepOneHTML() {
        const label = weightUnitLabel(draft.unit);
        const top = `<div class="ob-panel-top"><span class="ob-kicker"><span class="brand-logo">${BRAND_SVG}</span>${APP_NAME}</span><span class="ob-step">第 1 步 / 共 2 步</span></div>`;
        return `<div class="modal-body">
          ${top}
          <h2 class="ob-title">先确认你的起点</h2>
          <p class="ob-lead">下面只是预填示例，还没有保存。点击最后的「保存并开始」之前，不会写入任何称重、饮食或训练记录。</p>
          <div class="field">
            <label for="obHeight">身高 <span class="field-aside">选填</span></label>
            <div class="input-unit"><input id="obHeight" type="number" inputmode="decimal" step="0.1" min="50" max="250" value="${esc(draft.height)}" placeholder="如 173"><span>cm</span></div>
          </div>
          <div class="field">
            <div class="field-label"><span>起始体重</span><span class="field-aside">统一按 kg 保存</span></div>
            <div class="segmented wide" role="group" aria-label="体重显示单位" style="margin-bottom:8px;">
              ${['jin', 'kg'].map(u => `<button type="button" class="${draft.unit === u ? 'active' : ''}" data-ob-unit="${u}" aria-pressed="${draft.unit === u}">${u === 'jin' ? '斤' : '公斤'}</button>`).join('')}
            </div>
            <div class="weight-big-wrap">
              <input class="weight-big-input" id="obWeight" type="number" inputmode="decimal" step="0.1" min="0" value="${esc(draft.weight)}" placeholder="体重" aria-label="起始体重，单位${label}"${draft.recordWeight ? '' : ' disabled'}>
              <span class="weight-big-unit">${label}</span>
            </div>
            <p class="field-help" id="obWeightHelp">${esc(obConversionText(draft.weight, draft.unit))}</p>
          </div>
          <label class="check-row">
            <input type="checkbox" id="obRecordWeight"${draft.recordWeight ? ' checked' : ''}>
            <span>把这次体重记为起始称重<small>取消勾选则暂不写入称重记录，只保存身高、单位和目标。</small></span>
          </label>
          <div class="field">
            <label for="obDate">称重日期 <span class="field-aside">请确认</span></label>
            <input class="input" id="obDate" type="date" value="${draft.date}" min="${MIN_RECORD_DATE}" max="${todayStr()}"${draft.recordWeight ? '' : ' disabled'}>
            <p class="field-help">默认今天，可改为过去实际称重的本地日期。保存后仍可修改或删除。</p>
          </div>
          <div class="ob-note">不会推断你的年龄、性别或目标体重。这里只保存你确认的内容；示例周计划与目标都可以之后修改或关闭。</div>
        </div>
        <div class="modal-footer"><div class="modal-footer-stack">
          <div class="form-error" data-ob-error role="alert" hidden></div>
          <div class="footer-actions">
            <button class="btn btn-ghost" type="button" data-ob="skip">稍后设置</button>
            <button class="btn btn-primary btn-grow" type="button" data-ob="next">下一步</button>
          </div>
        </div></div>`;
      }

      function stepTwoHTML() {
        const top = `<div class="ob-panel-top"><span class="ob-kicker"><span class="brand-logo">${BRAND_SVG}</span>${APP_NAME}</span><span class="ob-step">第 2 步 / 共 2 步</span></div>`;
        return `<div class="modal-body">
          ${top}
          <h2 class="ob-title">每天想吃到什么程度？</h2>
          <p class="ob-lead">以下是可选的示例目标，不是根据你推算出来的建议。可以修改数字、留空，或关掉某一项；之后也能随时在设置里调整。</p>
          <div class="ob-goals-intro"><strong>每日目标</strong><button type="button" data-ob="clear-goals">全部关闭</button></div>
          ${goalsFormHTML(draft.goals, 'ob')}
          <div class="ob-note">示例：蛋白质 100 g、碳水 330 g、蔬菜 400–500 g、热量 2500–2600 kcal。脂肪只记录实际克数，目标可自填。目标留空或关闭后，首页只展示实际摄入，不判断是否吃够。</div>
        </div>
        <div class="modal-footer"><div class="modal-footer-stack">
          <div class="form-error" data-ob-error role="alert" hidden></div>
          <div class="footer-actions">
            <button class="btn btn-ghost" type="button" data-ob="back">上一步</button>
            <button class="btn btn-primary btn-grow" type="button" data-ob="save">保存并开始</button>
          </div>
        </div></div>`;
      }

      function renderStep() {
        layer.panel.innerHTML = draft.step === 1 ? stepOneHTML() : stepTwoHTML();
      }

      function stepOneError() {
        const heightRaw = String(draft.height == null ? '' : draft.height).trim();
        if (heightRaw !== '') {
          const h = Number(heightRaw);
          if (!Number.isFinite(h) || h < 50 || h > 250) return '身高请填写 50–250 cm 的数字，或留空。';
        }
        if (draft.recordWeight) {
          if (!isValidDateStr(draft.date, 2000, 2100) || draft.date > todayStr()) return '请选择不晚于今天的有效称重日期。';
          const w = Number(draft.weight);
          if (String(draft.weight).trim() === '' || !Number.isFinite(w)) return '请填写起始体重，或取消勾选「把这次体重记为起始称重」。';
          const kg = displayToKg(w, draft.unit);
          if (kg < 20 || kg > 400) return `体重换算后应在 20–400 kg 之间，请检查数值和单位（当前为${weightUnitLabel(draft.unit)}）。`;
        }
        return '';
      }

      function readStepOne(validate = true) {
        const root = layer.el;
        const heightRaw = root.querySelector('#obHeight').value.trim();
        const weightInput = root.querySelector('#obWeight');
        const dateInput = root.querySelector('#obDate');
        const recordInput = root.querySelector('#obRecordWeight');
        draft.height = heightRaw;
        draft.weight = weightInput.value.trim();
        draft.date = dateInput.value || draft.date;
        draft.recordWeight = recordInput.checked;
        if (!validate) return true;
        const err = stepOneError();
        if (err) { showError(err); return false; }
        return true;
      }

      function applyOnboarding() {
        const heightValue = draft.height === '' ? null : cleanNum(Number(draft.height), 1);
        const baselineKg = draft.recordWeight ? cleanNum(displayToKg(Number(draft.weight), draft.unit), 3) : null;
        state.settings.heightCm = heightValue;
        state.settings.weightUnit = draft.unit;
        state.settings.goals = cloneGoals(draft.goals);
        state.settings.onboarded = true;
        if (draft.recordWeight && baselineKg != null) {
          state.weights[draft.date] = { kg: baselineKg, updatedAt: Date.now() };
        }
        const t = todayStr();
        selectedDate = t;
        persistState();
        closeLayer(layer, 'saved');
        activeTab = 'today';
        renderApp({ resetScroll: true });
        showToast(runtime.writeFailed ? '设置已保存在当前页面；本机存储失败，请尽快导出 JSON 备份' : '设置已保存，开始记录吧');
      }

      layer.el.addEventListener('input', e => {
        if (e.target.id === 'obWeight') {
          draft.weight = e.target.value;
          const help = layer.el.querySelector('#obWeightHelp');
          if (help) help.textContent = obConversionText(e.target.value, draft.unit);
        } else if (e.target.id === 'obHeight') {
          draft.height = e.target.value;
        }
      });

      layer.el.addEventListener('change', e => {
        if (e.target.matches('[data-goal-enabled]')) {
          syncGoalRow(layer.el, e.target.dataset.goalEnabled);
        } else if (e.target.id === 'obRecordWeight') {
          draft.recordWeight = e.target.checked;
          const weightInput = layer.el.querySelector('#obWeight');
          const dateInput = layer.el.querySelector('#obDate');
          if (weightInput) weightInput.disabled = !draft.recordWeight;
          if (dateInput) dateInput.disabled = !draft.recordWeight;
        } else if (e.target.id === 'obDate') {
          draft.date = e.target.value;
        }
      });

      layer.el.addEventListener('click', async e => {
        const unitBtn = e.target.closest('[data-ob-unit]');
        if (unitBtn) {
          const nextUnit = unitBtn.dataset.obUnit;
          if (nextUnit === draft.unit) return;
          readStepOne(false);
          const oldUnit = draft.unit;
          const rawWeight = draft.weight;
          if (rawWeight !== '' && Number.isFinite(Number(rawWeight))) {
            draft.weight = plainNum(kgToDisplay(displayToKg(Number(rawWeight), oldUnit), nextUnit), 2);
          }
          draft.unit = nextUnit;
          renderStep();
          return;
        }
        const btn = e.target.closest('[data-ob]');
        if (!btn) return;
        const action = btn.dataset.ob;
        if (action === 'skip') {
          closeLayer(layer, 'skip');
          ensureStarterDrafts(todayStr());
          renderApp({ resetScroll: true });
          showToast('已跳过初始设置，可随时点右上角设置继续');
          return;
        }
        if (action === 'next') {
          if (!readStepOne(true)) return;
          draft.step = 2;
          renderStep();
          return;
        }
        if (action === 'back') {
          const result = readGoalsForm(layer.el);
          draft.goals = result.goals;
          draft.step = 1;
          renderStep();
          return;
        }
        if (action === 'clear-goals') {
          layer.el.querySelectorAll('[data-goal-enabled]').forEach(cb => { cb.checked = false; });
          syncAllGoalRows(layer.el);
          return;
        }
        if (action === 'save') {
          if (saving) return;
          const stepErr = stepOneError();
          if (stepErr) {
            draft.step = 1;
            renderStep();
            showError(stepErr);
            return;
          }
          const goalResult = readGoalsForm(layer.el);
          if (goalResult.error) {
            showError(goalResult.error);
            return;
          }
          draft.goals = goalResult.goals;
          if (draft.recordWeight) {
            const baselineKg = cleanNum(displayToKg(Number(draft.weight), draft.unit), 3);
            const existing = state.weights[draft.date];
            if (existing) {
              saving = true;
              const ok = await confirmDialog({
                title: '修改这一天的体重？',
                message: `<strong>${shortDate(draft.date)}</strong> 已有体重 <strong>${formatWeightFull(existing.kg)}</strong>。要用 <strong>${formatWeightFull(baselineKg, draft.unit)}</strong> 替换为起始称重吗？`,
                confirmText: '替换并保存',
                cancelText: '先不替换'
              });
              saving = false;
              if (!ok) return;
            }
          }
          applyOnboarding();
        }
      });

      renderStep();
    }

    /* =========================================================
       Settings + backup
       ========================================================= */
    function exportBackup() {
      try {
        const backup = buildBackupObject();
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `练与吃-备份-${todayStr()}.json`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        showToast('已生成 JSON 备份，请在浏览器的下载位置查看');
      } catch (err) {
        showToast('导出失败：浏览器没有允许生成下载文件', 'error');
      }
    }

    function backupCounts(candidate) {
      let confirmedMeals = 0, confirmedItems = 0, draftMeals = 0, draftItems = 0;
      let weightCount = 0, weightSum = 0;
      for (const rec of Object.values(candidate.weights)) {
        if (rec && isFiniteNumber(rec.kg)) { weightCount += 1; weightSum += rec.kg; }
      }
      for (const day of Object.values(candidate.meals)) {
        for (const m of Object.values(day)) {
          if (m.status === 'confirmed') { confirmedMeals += 1; confirmedItems += m.items.length; }
          else if (m.items.length) { draftMeals += 1; draftItems += m.items.length; }
        }
      }
      let strengthLogs = 0, runLogs = 0, strengthSets = 0, runKm = 0, runSec = 0;
      for (const arr of Object.values(candidate.workouts)) {
        for (const log of arr) {
          if (log.type === 'run') { runLogs += 1; runKm += log.distanceKm; runSec += log.durationSec; }
          else if (log.type === 'strength') {
            strengthLogs += 1;
            for (const ex of log.exercises) strengthSets += ex.sets.length;
          }
        }
      }
      return {
        weights: weightCount, weightMeanKg: weightCount ? cleanNum(weightSum / weightCount, 4) : null,
        confirmedMeals, confirmedItems, draftMeals, draftItems,
        strengthLogs, runLogs, strengthSets, runKm: cleanNum(runKm, 3), runSec,
        customFoods: candidate.customFoods.length, mealTemplates: candidate.mealTemplates.length,
        mealPrepDrafts: Object.keys(candidate.mealPrepDrafts || {}).length,
        dietCompleteDays: Object.keys(candidate.dietCompleteDays || {}).length
      };
    }

    function backupSummaryHTML(candidate, exportedAt) {
      const c = backupCounts(candidate);
      const exportLabel = exportedAt && !Number.isNaN(new Date(exportedAt).getTime())
        ? new Date(exportedAt).toLocaleString('zh-CN', { hour12: false })
        : '未标明';
      const agg = emptyAgg();
      for (const day of Object.values(candidate.meals)) {
        for (const m of Object.values(day)) {
          if (m.status === 'confirmed' && m.items.length) mergeAgg(agg, aggregateItems(m.items));
        }
      }
      const weightSummary = c.weights > 0 ? `${dualWeightText(c.weightMeanKg, 2)}（全部 ${c.weights} 条记录）` : '未记录';
      const dietSummary = c.confirmedItems > 0
        ? `热量 ${metricText(agg, 'kcal', 0, true)} kcal · 蛋白质 ${metricText(agg, 'protein', 1, true)} g · 已知餐费 ${costLabel(agg)}${agg.cost.missing ? `（${agg.cost.missing} 项未计价）` : ''}`
        : '未记录已确认食物';
      const trainingSummary = `力量 ${c.strengthLogs} 次（共 ${c.strengthSets} 组）· 跑步 ${c.runLogs} 次${c.runLogs ? `（合计 ${formatKm(c.runKm)} km · ${formatDuration(c.runSec)}）` : ''}`;
      const goals = GOAL_KEYS.filter(k => goalHasTarget(candidate.settings.goals[k])).map(k => `${GOALS[k].label} ${goalTargetText(k, candidate.settings.goals[k], true)}`);
      const s = candidate.settings;
      return `<div class="dialog-summary backup-preview">
        <b>备份版本</b> schema ${DATA_VERSION} · 应用数据版本 ${DATA_VERSION} · 兼容当前版本<br>
        <b>导出时间</b> ${esc(exportLabel)}<br>
        <b>记录数</b> 体重 ${c.weights} 条；已确认饮食 ${c.confirmedMeals} 餐 / ${c.confirmedItems} 项，草稿 ${c.draftMeals} 餐 / ${c.draftItems} 项；训练 ${c.strengthLogs + c.runLogs} 条；自定义食物 ${c.customFoods} 项；常吃套餐 ${c.mealTemplates} 份；备餐草稿 ${c.mealPrepDrafts} 个；饮食记全标记 ${c.dietCompleteDays} 天<br>
        <b>汇总核对</b> 平均体重 ${esc(weightSummary)}；已确认饮食合计：${esc(dietSummary)}；${esc(trainingSummary)}<br>
        <b>当前设置</b> 显示单位 ${s.weightUnit === 'jin' ? '市斤（斤）' : 'kg'} · 每日预算 ${s.dailyBudget == null ? '未设' : `¥${fmtNum(s.dailyBudget, 2, 2)}`} · 周报称重门槛 ${esc(String(s.reportMinWeightDays || 3))} 天<br>
        <b>每日目标</b> ${goals.length ? esc(goals.join('；')) : '未设目标'}
      </div>`;
    }

    function readRollbackSnapshot() {
      try {
        const raw = localStorage.getItem(RESTORE_ROLLBACK_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!isPlainObject(parsed) || !isPlainObject(parsed.state) || !isFiniteNumber(parsed.savedAt)) return null;
        return parsed;
      } catch (err) { return null; }
    }

    function rollbackSnapshotLineHTML() {
      const snap = readRollbackSnapshot();
      if (!snap) return '';
      const checked = validateState(snap.state);
      const at = new Date(snap.savedAt).toLocaleString('zh-CN', { hour12: false });
      if (!checked.ok) return `<div class="storage-state-line warn"><span class="dot"></span>发现一份导入前回退快照，但快照校验失败，无法恢复；当前数据未改动。</div>`;
      const c = backupCounts(checked.state);
      return `<div class="storage-state-line rollback-line"><span class="dot"></span><div><strong>导入前本地回退快照</strong>：${esc(at)} · 体重 ${c.weights} 条 · 已确认餐 ${c.confirmedMeals} 个 · 训练 ${c.strengthLogs + c.runLogs} 条<br><button class="btn btn-secondary btn-small" type="button" data-settings-action="restore-snapshot">恢复到导入前数据</button></div></div>`;
    }

    async function handleImportFile(file) {
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        await messageDialog({ title: '无法恢复这份备份', tone: 'danger', html: '<p>文件超过 5 MB，不像是一份《练与吃》的 JSON 备份。当前数据没有被修改。</p>' });
        return;
      }
      let text = '';
      try {
        text = await file.text();
      } catch (err) {
        await messageDialog({ title: '无法读取文件', tone: 'danger', html: '<p>浏览器没有允许读取这个文件。当前数据没有被修改，请重新选择备份文件。</p>' });
        return;
      }
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        await messageDialog({ title: '无法恢复这份备份', tone: 'danger', html: '<p>文件不是有效的 JSON 格式，当前数据没有被修改。</p>' });
        return;
      }
      if (!isPlainObject(parsed) || parsed.app !== APP_NAME || parsed.schema !== DATA_VERSION || !hasOwn(parsed, 'data')) {
        await messageDialog({
          title: '无法恢复这份备份', tone: 'danger',
          html: '<p>这不是有效的《练与吃》备份文件，需要包含应用名「练与吃」、schema 为 1 和 data。当前数据没有被修改。</p>'
        });
        return;
      }
      const result = validateState(parsed.data);
      if (!result.ok) {
        const list = result.errors.map(msg => `<li>${esc(msg)}</li>`).join('');
        await messageDialog({
          title: '备份校验未通过', tone: 'danger',
          html: `<p>发现以下问题，当前数据没有被修改：</p><ul class="dialog-error-list">${list}</ul>`
        });
        return;
      }
      const candidate = result.state;
      const ok = await confirmDialog({
        title: '恢复这份备份？',
        danger: true,
        confirmText: '覆盖并恢复',
        cancelText: '先不恢复',
        message: `<p>备份版本与字段校验通过。请先核对下面的记录数与汇总；恢复会<strong>覆盖当前站点上的全部设置、周计划、草稿和实际记录</strong>。</p>${backupSummaryHTML(candidate, parsed.exportedAt)}`,
        warning: '确认后，应用会先把当前本地数据另存为一份「导入前回退快照」，再写入备份。原备份文件不会被修改；旧版 file:// 数据仍留在旧入口，不会被读取或删除。'
      });
      if (!ok) return;
      const previous = {
        state: deepClone(state), selectedDate, lastKnownToday, activeTab, trendRange,
        supplementNutrient, weightSelectedDate, weekReportOffset, runtime: { ...runtime }
      };
      try {
        localStorage.setItem(RESTORE_ROLLBACK_KEY, JSON.stringify({ savedAt: Date.now(), state: previous.state }));
      } catch (err) {
        await messageDialog({
          title: '无法保存导入前的回退快照', tone: 'danger',
          html: '<p>当前数据没有被修改，备份文件也没有被改动。浏览器本机存储空间不足或被禁用，无法建立回退快照。请先在设置中导出当前数据的 JSON 备份，再重试恢复。</p>'
        });
        return;
      }
      closeAllLayers();
      state = candidate;
      selectedDate = todayStr();
      lastKnownToday = selectedDate;
      activeTab = 'today';
      trendRange = 7;
      supplementNutrient = 'protein';
      weightSelectedDate = null;
      weekReportOffset = 0;
      runtime.loadIssue = null;
      const saved = persistState();
      if (!saved) {
        state = previous.state;
        selectedDate = previous.selectedDate;
        lastKnownToday = previous.lastKnownToday;
        activeTab = previous.activeTab;
        trendRange = previous.trendRange;
        supplementNutrient = previous.supplementNutrient;
        weightSelectedDate = previous.weightSelectedDate;
        weekReportOffset = previous.weekReportOffset;
        Object.assign(runtime, previous.runtime);
        renderApp({ resetScroll: true });
        await messageDialog({
          title: '备份没有写入成功', tone: 'danger',
          html: '<p>新备份无法保存到本机（可能是空间不足或被浏览器限制）。已回到导入前的数据，原备份文件没有被修改。</p>'
        });
        return;
      }
      renderApp({ resetScroll: true });
      showToast('备份已校验并恢复；导入前数据已保存为本地回退快照，可在设置中恢复');
    }

    function storageStateLineHTML() {
      if (runtime.blocked) return '<div class="storage-state-line warn"><span class="dot"></span>本机存储被禁用：数据仅在当前页面有效，请导出备份</div>';
      if (runtime.writeFailed) return '<div class="storage-state-line warn"><span class="dot"></span>最近一次保存到本机失败：请立即导出备份</div>';
      if (runtime.loadIssue) return '<div class="storage-state-line warn"><span class="dot"></span>本机旧数据未读取：可从下方恢复备份</div>';
      return '<div class="storage-state-line"><span class="dot"></span>本机存储可用 · 更改会自动保存</div>';
    }

    function openSettings() {
      const unit = weightUnit();
      const layer = openLayer({
        className: 'modal-tall',
        label: '设置',
        html: `${modalHeaderHTML('设置', '目标、预算、单位与本地数据备份')}
          <div class="modal-body settings-body">
            <section class="settings-section">
              <h3>个人偏好</h3>
              <div class="field">
                <label for="settingsHeight">身高 <span class="field-aside">选填</span></label>
                <div class="input-unit"><input id="settingsHeight" type="number" inputmode="decimal" step="0.1" min="50" max="250" value="${state.settings.heightCm == null ? '' : esc(String(state.settings.heightCm))}" placeholder="如 173"><span>cm</span></div>
              </div>
              <div class="settings-unit-row">
                <span>体重与负重单位</span>
                <div class="segmented" role="group" aria-label="体重与负重显示单位">
                  <button type="button" data-settings-unit="jin" class="${unit === 'jin' ? 'active' : ''}" aria-pressed="${unit === 'jin'}">斤</button>
                  <button type="button" data-settings-unit="kg" class="${unit === 'kg' ? 'active' : ''}" aria-pressed="${unit === 'kg'}">公斤</button>
                </div>
              </div>
              <p class="field-help">切换只改变显示和输入单位；历史体重与训练负重统一按 kg 保存。</p>
              <div class="field" style="margin-top:12px;">
                <label for="settingsBudget">每日饮食预算 <span class="field-aside">选填 · 留空表示不设预算</span></label>
                <div class="input-unit"><input id="settingsBudget" type="number" inputmode="decimal" step="any" min="0" value="${state.settings.dailyBudget == null ? '' : plainNum(state.settings.dailyBudget, 2)}" placeholder="如 50"><span>元 / 天</span></div>
                <p class="field-help">只用来对照当天已知饮食费用，不会限制你记录；有未计价项时，实际花费可能更高。</p>
              </div>
            </section>
            <section class="settings-section">
              <div class="settings-head-row"><h3>每日目标</h3><button type="button" data-settings-action="reset-goals">恢复示例值</button></div>
              <p class="field-help" style="margin:0 0 9px;">示例：蛋白质 100 g、碳水 330 g、蔬菜 400–500 g、热量 2500–2600 kcal。都可以修改、留空或关闭；脂肪只记录实际克数，目标可自填。示例只作初始参考。</p>
              ${goalsFormHTML(state.settings.goals, 'settings')}
            </section>
            <section class="settings-section">
              <h3>数据与备份</h3>
              <div class="storage-info"><strong>只存在这台设备的当前站点存储里。</strong> file:// 文件、电脑 localhost 和手机 HTTPS 站点是彼此独立的浏览器存储，不会自动互通；换站点、浏览器、移动文件、清理站点数据或换设备后，记录可能看不到。请通过 JSON 导出/导入迁移，不能保证存储永久不丢，也不会跨设备同步。本应用不上传数据。</div>
              <div class="backup-actions">
                <button class="btn btn-primary" type="button" data-settings-action="export">${icon('download', 16)}导出 JSON</button>
                <label class="btn btn-secondary file-btn">${icon('upload', 16)}从 JSON 恢复<input class="sr-only" id="backupFileInput" type="file" accept=".json,application/json,text/plain" aria-label="选择要恢复的 JSON 备份"></label>
              </div>
              <p class="field-help">恢复前会校验版本并展示记录数、单位、目标与汇总；确认后先把当前本地数据保存为回退快照，再替换当前数据。任何情况下都不上传文件；请勿把导出的个人 JSON 放进公开部署目录。</p>
              ${storageStateLineHTML()}
              ${rollbackSnapshotLineHTML()}
            </section>
          </div>
          <div class="modal-footer"><div class="modal-footer-stack">
            <div class="form-error" data-settings-error role="alert" hidden></div>
            <div class="footer-actions"><button class="btn btn-primary btn-grow" type="button" data-settings-action="save">保存设置</button></div>
          </div></div>`
      });

      function showSettingsError(message) {
        const el = layer.el.querySelector('[data-settings-error]');
        if (!el) return;
        el.textContent = message;
        el.hidden = false;
        el.scrollIntoView({ block: 'nearest' });
      }

      layer.el.addEventListener('change', async e => {
        if (e.target.id === 'backupFileInput') {
          const file = e.target.files && e.target.files[0];
          e.target.value = '';
          if (file) await handleImportFile(file);
        } else if (e.target.matches('[data-goal-enabled]')) {
          syncGoalRow(layer.el, e.target.dataset.goalEnabled);
        }
      });

      layer.el.addEventListener('click', async e => {
        const unitBtn = e.target.closest('[data-settings-unit]');
        if (unitBtn) {
          layer.el.querySelectorAll('[data-settings-unit]').forEach(btn => {
            const active = btn === unitBtn;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
          });
          return;
        }
        const btn = e.target.closest('[data-settings-action]');
        if (!btn) return;
        const action = btn.dataset.settingsAction;
        if (action === 'reset-goals') {
          const defaults = defaultGoals();
          for (const key of GOAL_KEYS) {
            const cb = layer.el.querySelector(`[data-goal-enabled="${key}"]`);
            const minInput = layer.el.querySelector(`[data-goal-key="${key}"][data-goal-bound="min"]`);
            const maxInput = layer.el.querySelector(`[data-goal-key="${key}"][data-goal-bound="max"]`);
            if (cb) cb.checked = defaults[key].enabled;
            if (minInput) minInput.value = defaults[key].min == null ? '' : String(defaults[key].min);
            if (maxInput) maxInput.value = defaults[key].max == null ? '' : String(defaults[key].max);
            syncGoalRow(layer.el, key);
          }
          return;
        }
        if (action === 'export') {
          exportBackup();
          return;
        }
        if (action === 'restore-snapshot') {
          const snap = readRollbackSnapshot();
          if (!snap) { showSettingsError('没有可用的导入前回退快照。'); return; }
          const checked = validateState(snap.state);
          if (!checked.ok) {
            await messageDialog({ title: '回退快照无法恢复', tone: 'danger', html: '<p>这份本地回退快照未通过校验，当前数据没有被修改。可改用之前导出的 JSON 备份恢复。</p>' });
            return;
          }
          const at = new Date(snap.savedAt).toLocaleString('zh-CN', { hour12: false });
          const yes = await confirmDialog({
            title: '恢复到导入前的本地数据？', danger: true, confirmText: '恢复回退快照', cancelText: '保留当前数据',
            message: `<p>将用 <strong>${esc(at)}</strong> 保存的本地回退快照覆盖当前数据。</p>${backupSummaryHTML(checked.state, new Date(snap.savedAt).toISOString())}`
          });
          if (!yes) return;
          const beforeRollback = deepClone(state);
          state = checked.state;
          selectedDate = todayStr();
          lastKnownToday = selectedDate;
          activeTab = 'today';
          runtime.loadIssue = null;
          if (!persistState()) {
            state = beforeRollback;
            renderApp();
            showSettingsError('无法写入回退快照，当前数据保持不变。请检查浏览器存储空间。');
            return;
          }
          try { localStorage.removeItem(RESTORE_ROLLBACK_KEY); } catch (err) { /* ignore */ }
          closeAllLayers();
          renderApp({ resetScroll: true });
          showToast('已恢复导入前的本地数据，回退快照已使用');
          return;
        }
        if (action === 'save') {
          const root = layer.el;
          const heightRaw = root.querySelector('#settingsHeight').value.trim();
          let height = null;
          if (heightRaw !== '') {
            const h = Number(heightRaw);
            if (!Number.isFinite(h) || h < 50 || h > 250) {
              showSettingsError('身高请填写 50–250 cm 的数字，或留空。');
              return;
            }
            height = cleanNum(h, 1);
          }
          const goalResult = readGoalsForm(root);
          if (goalResult.error) {
            showSettingsError(goalResult.error);
            return;
          }
          const budgetRaw = root.querySelector('#settingsBudget').value.trim();
          let dailyBudget = null;
          if (budgetRaw !== '') {
            const b = Number(budgetRaw);
            if (!Number.isFinite(b) || b < 0 || b > 10000000) {
              showSettingsError('每日饮食预算请填写不小于 0 的数字，或留空表示不设预算。');
              return;
            }
            dailyBudget = cleanNum(b, 2);
          }
          const activeUnitBtn = root.querySelector('[data-settings-unit].active');
          const nextUnit = activeUnitBtn && activeUnitBtn.dataset.settingsUnit === 'kg' ? 'kg' : 'jin';
          state.settings.heightCm = height;
          state.settings.weightUnit = nextUnit;
          state.settings.dailyBudget = dailyBudget;
          state.settings.goals = goalResult.goals;
          state.settings.onboarded = true;
          persistState();
          closeLayer(layer, 'saved');
          renderApp();
          showToast(runtime.writeFailed ? '设置已保存在当前页面；写入本机失败，请尽快导出备份' : '设置已保存，目标与单位已更新');
        }
      });
    }

    /* =========================================================
       Weight modal
       ========================================================= */
    function openWeightModal({ date = selectedDate, editDate = null } = {}) {
      const today = todayStr();
      const original = editDate ? state.weights[editDate] || null : null;
      let entryUnit = weightUnit();
      let busy = false;
      let initDate = editDate || date || today;
      if (!isValidDateStr(initDate) || initDate > today) initDate = today;
      const initValue = original ? formatWeightInput(original.kg, entryUnit) : '';
      const noteOptions = ['晨起', '晨起空腹', '饭后', '运动后', '睡前', '排便后'];
      const layer = openLayer({
        label: original ? '修改体重' : '记体重',
        html: `${modalHeaderHTML(original ? '修改体重' : '记体重', '可用 kg 或市斤输入；始终按 kg 保存原值，切换显示不改写历史 kg')}
          <div class="modal-body">
            <div class="field">
              <label for="weightDate">称重日期 <span class="field-aside">可补记过去</span></label>
              <input class="input" id="weightDate" type="date" min="${MIN_RECORD_DATE}" max="${today}" value="${initDate}">
            </div>
            <div class="field">
              <label for="weightValue">体重 <span class="field-aside" id="weightUnitDesc">本次输入单位：${weightUnitLabel(entryUnit)}（保存后也作为显示单位）</span></label>
              <div class="segmented wide weight-entry-units" role="group" aria-label="本次体重输入单位" style="margin-bottom:8px;">
                ${['kg', 'jin'].map(u => `<button type="button" data-weight-unit="${u}" class="${entryUnit === u ? 'active' : ''}" aria-pressed="${entryUnit === u}">${u === 'kg' ? 'kg（公斤）' : '市斤（斤）'}</button>`).join('')}
              </div>
              <div class="weight-big-wrap">
                <input class="weight-big-input" id="weightValue" type="number" inputmode="decimal" step="0.1" min="0" value="${esc(initValue)}" placeholder="${entryUnit === 'jin' ? '如 112.8' : '如 56.4'}" autofocus>
                <span class="weight-big-unit" id="weightBigUnit">${weightUnitLabel(entryUnit)}</span>
              </div>
              <p class="field-help" id="weightHelper">${esc(obConversionText(initValue, entryUnit))}</p>
              <p class="field-help weight-conversion-note">换算固定为 1 kg = 2 市斤。这里切换只影响本次输入和之后显示；已保存记录保留 kg 原值，不会反复换算写回。</p>
            </div>
            <div class="field">
              <label for="weightNote">备注 <span class="field-aside">选填 · 最多 30 字</span></label>
              <input class="input" id="weightNote" type="text" maxlength="30" autocomplete="off" list="weightNoteOptions" value="${esc(original && original.note ? original.note : '')}" placeholder="如：晨起、饭后、运动后">
              <datalist id="weightNoteOptions">${noteOptions.map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
              <div class="weight-note-chips" aria-label="常用备注">${noteOptions.slice(0, 5).map(n => `<button type="button" class="weight-note-chip" data-weight-note="${esc(n)}">${esc(n)}</button>`).join('')}</div>
            </div>
            ${original ? `<div class="editor-info">正在修改 ${shortDate(editDate)} 的代表值：当前保存 <strong>${dualWeightText(original.kg, 2)}</strong>${original.note ? ` · 备注「${esc(original.note)}」` : ''}。修改保存后相关日期的均值、趋势图与周报会重新计算。</div>` : ''}
            <div class="form-error" id="weightError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-weight-action="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-weight-action="save">${original ? '保存修改' : '保存体重'}</button>
          </div>`
      });

      const valueInput = layer.el.querySelector('#weightValue');
      const noteInput = layer.el.querySelector('#weightNote');
      const helpEl = layer.el.querySelector('#weightHelper');

      function showWeightError(message) {
        const el = layer.el.querySelector('#weightError');
        el.textContent = message;
        el.hidden = false;
        el.scrollIntoView({ block: 'nearest' });
      }
      function hideWeightError() {
        const el = layer.el.querySelector('#weightError');
        if (el) { el.hidden = true; el.textContent = ''; }
      }
      function syncUnitUI() {
        layer.el.querySelectorAll('[data-weight-unit]').forEach(btn => {
          const active = btn.dataset.weightUnit === entryUnit;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        layer.el.querySelector('#weightBigUnit').textContent = weightUnitLabel(entryUnit);
        layer.el.querySelector('#weightUnitDesc').textContent = `本次输入单位：${weightUnitLabel(entryUnit)}（保存后也作为显示单位）`;
        valueInput.placeholder = entryUnit === 'jin' ? '如 112.8' : '如 56.4';
        helpEl.textContent = obConversionText(valueInput.value, entryUnit);
      }

      layer.el.addEventListener('input', e => {
        if (e.target.id === 'weightValue') { helpEl.textContent = obConversionText(e.target.value, entryUnit); hideWeightError(); }
        else if (e.target.id === 'weightNote') hideWeightError();
      });

      layer.el.addEventListener('click', async e => {
        const unitBtn = e.target.closest('[data-weight-unit]');
        if (unitBtn) {
          const nextUnit = unitBtn.dataset.weightUnit === 'kg' ? 'kg' : 'jin';
          if (nextUnit === entryUnit) return;
          const raw = valueInput.value.trim();
          const numeric = Number(raw);
          if (raw !== '' && Number.isFinite(numeric) && numeric > 0) {
            const kgValue = displayToKg(numeric, entryUnit);
            valueInput.value = plainNum(kgToDisplay(kgValue, nextUnit), 2);
          }
          entryUnit = nextUnit;
          syncUnitUI();
          hideWeightError();
          return;
        }
        const chip = e.target.closest('[data-weight-note]');
        if (chip) { noteInput.value = chip.dataset.weightNote; hideWeightError(); return; }
        const btn = e.target.closest('[data-weight-action]');
        if (!btn) return;
        if (btn.dataset.weightAction === 'cancel') { closeLayer(layer); return; }
        if (busy) return;
        const dateVal = layer.el.querySelector('#weightDate').value;
        const rawVal = valueInput.value.trim();
        const unitText = weightUnitLabel(entryUnit);
        if (!isValidDateStr(dateVal) || dateVal > today || dateVal < MIN_RECORD_DATE) {
          showWeightError('请选择不晚于今天的有效称重日期。');
          return;
        }
        const value = Number(rawVal);
        if (rawVal === '' || !Number.isFinite(value) || value <= 0) {
          showWeightError(`请输入有效的体重数字（当前单位：${unitText}）。`);
          return;
        }
        const kg = displayToKg(value, entryUnit);
        if (kg < 20 || kg > 400) {
          showWeightError(`换算后体重应在 20–400 kg 之间，请检查数值和单位（当前为${unitText}）。`);
          return;
        }
        const note = noteInput.value.trim();
        if (note.length > 30) { showWeightError('备注最多 30 个字。'); return; }
        const finalKg = cleanNum(kg, 3);
        const existing = state.weights[dateVal];
        const collision = existing && (!original || dateVal !== editDate);
        if (collision) {
          busy = true;
          const ok = await confirmDialog({
            title: `${shortDate(dateVal)} 要替换当天代表值吗？`,
            message: `<strong>${shortDate(dateVal)} ${DAY_NAMES[weekdayOf(dateVal)]}</strong> 当天已有一条代表体重 <strong>${dualWeightText(existing.kg, 2)}</strong>${existing.note ? `（备注：${esc(existing.note)}）` : ''}。<br>要用本次输入 <strong>${dualWeightText(finalKg, 2)}</strong>${note ? `（备注：${esc(note)}）` : ''} <strong>替换当天的代表值</strong>吗？<p style="margin-top:6px;">每天只保留一条代表值，原记录不会另存；替换后涉及这一天的 7 日均值、趋势图与周报会按日期重新计算。</p>`,
            confirmText: '替换当天代表值', cancelText: '先不替换', danger: true
          });
          busy = false;
          if (!ok) return;
        }
        if (original && editDate !== dateVal) delete state.weights[editDate];
        const saved = { kg: finalKg, updatedAt: Date.now() };
        if (note) saved.note = note;
        state.weights[dateVal] = saved;
        // Only the display/entry preference changes here; every stored weight stays in kg.
        state.settings.weightUnit = entryUnit;
        persistState();
        closeLayer(layer, 'saved');
        if (activeTab === 'today') selectedDate = dateVal;
        renderApp();
        showToast(collision ? '已替换当天代表值；均值、趋势与周报已按日期重算' : (original ? '体重记录已更新；相关均值、趋势与周报已重算' : '体重已按 kg 原值保存'));
      });
      syncUnitUI();
    }

    async function deleteWeight(date) {
      const rec = state.weights[date];
      if (!rec) return;
      const ok = await confirmDialog({
        title: '删除这条称重记录？',
        danger: true,
        confirmText: '删除记录',
        cancelText: '保留',
        message: `将删除 <strong>${shortDate(date)} ${DAY_NAMES[weekdayOf(date)]}</strong> 的代表体重 <strong>${dualWeightText(rec.kg, 2)}</strong>${rec.note ? `（备注：${esc(rec.note)}）` : ''}。删除后，涉及该日期的 7 日均值、趋势图与周报会按日期重新计算；没有称重的日期保持未记录，不会补成 0 kg。`
      });
      if (!ok) return;
      delete state.weights[date];
      if (weightSelectedDate === date) weightSelectedDate = null;
      persistState();
      renderApp();
      showToast('已删除称重记录；相关 7 日均值、趋势图与周报已按日期重算');
    }

    /* =========================================================
       Meal actions
       ========================================================= */
    function addFoodToMeal(date, mealId, food, qty, options) {
      const day = ensureMealDay(date);
      const item = makeItemFromFood(food, qty, options || {});
      if (!item) return null;
      day[mealId].items.push(item);
      day[mealId].status = 'draft';
      persistState();
      return item;
    }

    function confirmMeal(mealId) {
      const day = state.meals[selectedDate];
      const m = day && day[mealId];
      const meal = MEAL_MAP[mealId];
      if (!m || !m.items.length) {
        showToast('先添加食物，再确认本餐', 'error');
        return;
      }
      m.status = 'confirmed';
      persistState();
      renderApp();
      showToast(`${meal.name}已确认，计入当日合计`);
    }

    function stepMealItem(mealId, itemId, direction) {
      const m = state.meals[selectedDate] && state.meals[selectedDate][mealId];
      if (!m) return;
      const item = m.items.find(it => it.id === itemId);
      if (!item) return;
      const step = isCountBasis(item.basis) ? 1 : 50;
      const current = Number(item.qty) || 0;
      let next = cleanNum(current + direction * step, 3);
      if (next <= 0) {
        if (direction < 0) { showToast('用量需大于 0；不想吃这一项可以直接移除'); return; }
        next = step;
      }
      if (next > 100000) { showToast('用量过大，请检查单位', 'error'); return; }
      item.qty = next;
      let wasConfirmed = false;
      if (m.status === 'confirmed') { m.status = 'draft'; wasConfirmed = true; }
      persistState();
      renderApp();
      if (wasConfirmed) showToast(`${MEAL_MAP[mealId].name}已转为草稿，确认后才会重新计入合计`);
    }

    function handleQtyChange(input) {
      const mealId = input.dataset.meal;
      const itemId = input.dataset.itemQty;
      const m = state.meals[selectedDate] && state.meals[selectedDate][mealId];
      const item = m && m.items.find(it => it.id === itemId);
      if (!m || !item) return;
      const raw = input.value.trim();
      const qty = Number(raw);
      if (raw === '' || !Number.isFinite(qty) || qty <= 0 || qty > 100000) {
        showToast('用量请填写大于 0 且不超过 100000 的数字', 'error');
        renderApp();
        return;
      }
      const nextQty = cleanNum(qty, 3);
      if (nextQty === item.qty) {
        input.value = plainNum(item.qty, 3);
        return;
      }
      item.qty = nextQty;
      let wasConfirmed = false;
      if (m.status === 'confirmed') { m.status = 'draft'; wasConfirmed = true; }
      persistState();
      renderApp();
      if (wasConfirmed) showToast(`${MEAL_MAP[mealId].name}已转为草稿，确认后才会重新计入合计`);
    }

    function handleServingGramsChange(input) {
      const mealId = input.dataset.meal;
      const itemId = input.dataset.itemId;
      const m = state.meals[selectedDate] && state.meals[selectedDate][mealId];
      const item = m && m.items.find(it => it.id === itemId);
      if (!m || !item || !isCountBasis(item.basis)) return;
      const raw = input.value.trim();
      const food = findFoodById(item.foodId);
      const oldDisplay = itemChosenServing(item);
      if (raw === '') {
        if ((isFiniteNumber(item.refServingGrams) && item.refServingGrams > 0) || (food && isFiniteNumber(food.servingGrams) && food.servingGrams > 0)) {
          showToast('每份可食克重需大于 0；如不清楚可先保留原值', 'error');
          renderApp();
          return;
        }
        if (item.refServingGrams == null) item.refServingGrams = null;
        item.servingGrams = null;
      } else {
        const grams = Number(raw);
        if (!Number.isFinite(grams) || grams <= 0 || grams > 100000) {
          showToast('每份可食克重请填写大于 0 的数字', 'error');
          renderApp();
          return;
        }
        if (item.refServingGrams == null) {
          // 老的内置份量记录缺少参考克重时，用食材的参考克重作为基准；没有参考克重的自定义份量不强行按克重缩放营养。
          if (food && isFiniteNumber(food.servingGrams) && food.servingGrams > 0) item.refServingGrams = cleanNum(food.servingGrams, 3);
        }
        item.servingGrams = cleanNum(grams, 3);
      }
      let wasConfirmed = false;
      if (m.status === 'confirmed') { m.status = 'draft'; wasConfirmed = true; }
      persistState();
      renderApp();
      if (wasConfirmed) showToast(`${MEAL_MAP[mealId].name}已转为草稿，确认后才会重新计入合计`);
    }

    async function removeMealItem(mealId, itemId) {
      const day = state.meals[selectedDate];
      const m = day && day[mealId];
      if (!m) return;
      const idx = m.items.findIndex(it => it.id === itemId);
      if (idx < 0) return;
      const item = m.items[idx];
      const meal = MEAL_MAP[mealId];
      let wasConfirmed = false;
      if (m.status === 'confirmed') {
        const ok = await confirmDialog({
          title: `从已确认的${meal.name}中移除？`,
          message: `将移除「<strong>${esc(item.name)}</strong>」。本餐会回到草稿，重新确认前不计入当日合计。`,
          confirmText: '移除并转为草稿',
          cancelText: '保留',
          danger: true
        });
        if (!ok) return;
        wasConfirmed = true;
      }
      m.items.splice(idx, 1);
      if (wasConfirmed) m.status = 'draft';
      persistState();
      renderApp();
      showToast(wasConfirmed ? '已移除，本餐转为草稿，请重新确认' : '已从草稿移除');
    }

    async function copyYesterdayMeal(mealId) {
      const meal = MEAL_MAP[mealId];
      const prevDate = addDays(selectedDate, -1);
      const src = state.meals[prevDate] && state.meals[prevDate][mealId];
      if (!src || src.status !== 'confirmed' || !src.items.length) {
        showToast(`昨天没有已确认的${meal.name}可复制`);
        return;
      }
      const cur = state.meals[selectedDate] && state.meals[selectedDate][mealId];
      if (cur && cur.items.length) {
        const ok = await confirmDialog({
          title: `用昨天的${meal.name}替换？`,
          message: `将用昨天（${shortDate(prevDate)}）已确认的${meal.name}替换当前${meal.name}${cur.status === 'confirmed' ? '。当前已确认，替换后会先变为草稿，合计中暂不计入' : ''}。复制后可以改量、删项，确认后才计入。`,
          confirmText: '复制并替换',
          cancelText: '先不替换'
        });
        if (!ok) return;
      }
      const day = ensureMealDay(selectedDate);
      day[mealId] = { status: 'draft', items: src.items.map(it => ({ ...it, id: uid('i') })) };
      persistState();
      renderApp();
      showToast(`已复制昨天已确认的${meal.name}，改好后请重新确认`);
    }

    async function loadStarterDrafts() {
      const dayNow = state.meals[selectedDate];
      const existingCount = dayNow ? MEALS.reduce((sum, meal) => sum + ((dayNow[meal.id] && dayNow[meal.id].items.length) || 0), 0) : 0;
      if (existingCount > 0) {
        const ok = await confirmDialog({
          title: '载入示例草稿并替换？',
          message: '当前日期已有食物草稿或记录。载入示例会替换这一天全部餐次，替换后都处于未确认草稿状态，原已确认餐次会暂时从合计中移除。',
          confirmText: '替换为示例草稿',
          cancelText: '不替换'
        });
        if (!ok) return;
      }
      const day = emptyDayMeals();
      for (const meal of MEALS) {
        const qty = STARTER_RICE_GRAMS[meal.id];
        if (qty > 0) day[meal.id] = { status: 'draft', items: [makeItemFromFood(BUILTIN_FOOD_MAP['b-rice-cooked'], qty, null)] };
      }
      state.meals[selectedDate] = day;
      persistState();
      renderApp();
      showToast('已载入熟米饭 200 / 400 / 400 g 草稿，修改后确认才计入');
    }

    /* =========================================================
       Food library + quantity + custom foods
       ========================================================= */
    function normalizeSearch(str) {
      return String(str || '').toLowerCase().replace(/\s+/g, '');
    }

    function foodSummaryLine(food) {
      const pieces = [];
      pieces.push(food.kcal == null ? '热量 待补充' : `${fmtNum(food.kcal, 0)} kcal`);
      pieces.push(`蛋白 ${food.protein == null ? '待补充' : `${fmtNum(food.protein, 1)} g`}`);
      pieces.push(`碳水 ${food.carbs == null ? '待补充' : `${fmtNum(food.carbs, 1)} g`}`);
      pieces.push(`脂肪 ${food.fat == null ? '待补充' : `${fmtNum(food.fat, 1)} g`}`);
      pieces.push(`蔬菜 ${food.veg == null ? '待补充' : `${fmtNum(food.veg, 1)} g`}`);
      return pieces.join(' · ');
    }

    function foodTagsHTML(food, detail = false) {
      const tags = [];
      if (food.state) tags.push(`<span class="tag warm">${esc(food.state)}</span>`);
      tags.push(`<span class="tag">${BASIS_INFO[food.basis].short}</span>`);
      tags.push(`<span class="tag ${food.estimated ? 'estimate' : 'package'}">${food.estimated ? (detail ? '参考估算' : '估算') : (detail ? '包装标示' : '包装')}</span>`);
      if (food.overridden) tags.push('<span class="tag estimate">已本地修改</span>');
      if (NUTRIENT_KEYS.some(k => food[k] == null)) tags.push('<span class="tag warn">含待补充</span>');
      return tags.join('');
    }

    function filterAndSortFoods(query, filter) {
      let list;
      if (filter === '我的食物') list = [...state.customFoods];
      else if (filter === '全部') list = allFoods();
      else list = BUILTIN_FOODS.filter(f => f.category === filter);
      const tokens = String(query || '').toLowerCase().split(/\s+/).map(t => t.trim()).filter(Boolean);
      if (!tokens.length) return list;
      return list.filter(food => {
        const haystack = [food.name, ...foodAliases(food)].map(s => String(s).toLowerCase()).join('|');
        return tokens.every(token => haystack.includes(token));
      });
    }

    function isCustomFoodId(id) {
      return state.customFoods.some(f => f.id === id);
    }

    function openFoodSearch({ date = selectedDate, meal = preferredMealForNow() } = {}) {
      const mealId = MEAL_MAP[meal] ? meal : preferredMealForNow();
      const targetDate = isValidDateStr(date) && date <= todayStr() ? date : todayStr();
      let filter = '全部';
      let query = '';
      const layer = openLayer({
        className: 'modal-tall modal-food',
        label: '食物库',
        html: `${modalHeaderHTML('添加食物', '先选食物，再选择餐次和实际用量')}
          <div class="food-search-bar">
            <div class="search-box">
              ${icon('search', 19)}
              <input id="foodQuery" type="search" inputmode="search" autocomplete="off" placeholder="搜索米饭、鸡胸肉、鸡蛋、番茄…" aria-label="搜索食物" autofocus>
            </div>
            <div class="filter-chips" role="group" aria-label="食物分类">
              ${FOOD_FILTERS.map(f => `<button class="filter-chip${f === '全部' ? ' active' : ''}" type="button" data-food-filter="${f}">${f}</button>`).join('')}
            </div>
          </div>
          <div class="modal-body food-body">
            <div class="food-count" id="foodCount"></div>
            <div class="food-list" id="foodResults"></div>
          </div>
          <div class="modal-footer food-footer">
            <div class="modal-footer-stack">
              <button class="btn btn-secondary btn-block" type="button" data-food-action="new-custom">${icon('plus', 16)}新建自定义食物</button>
              <p class="food-footer-note">内置营养值为常见参考估算，实际随品种、生熟和烹调变化。可自建食物并按包装修正；未知项目会标为「待补充」。</p>
            </div>
          </div>`
      });

      function updateFilterButtons() {
        layer.el.querySelectorAll('[data-food-filter]').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.foodFilter === filter);
        });
      }

      function refreshAfterCustomChange(savedFood) {
        if (savedFood && isCustomFoodId(savedFood.id)) {
          filter = '我的食物';
          query = '';
          const input = layer.el.querySelector('#foodQuery');
          if (input) input.value = '';
          updateFilterButtons();
        }
        renderResults();
      }

      function renderResults() {
        const resultsEl = layer.el.querySelector('#foodResults');
        const countEl = layer.el.querySelector('#foodCount');
        if (!resultsEl || !countEl) return;
        const list = filterAndSortFoods(query, filter);
        const qText = query.trim();
        countEl.textContent = qText ? `「${qText}」找到 ${list.length} 项` : `${filter} · ${list.length} 项`;
        if (!list.length) {
          const title = qText ? `没有找到「${esc(qText)}」` : (filter === '我的食物' ? '还没有自定义食物' : '这里还没有食物');
          resultsEl.innerHTML = `<div class="food-empty">
            <strong>${title}</strong>
            ${filter === '我的食物' ? '可以按包装或自己的做法新建一项。' : '换个关键词试试，或者新建自定义食物。'}
            <br><button class="btn btn-secondary btn-small" type="button" data-food-action="new-custom">${icon('plus', 15)}新建自定义食物</button>
          </div>`;
          return;
        }
        resultsEl.innerHTML = list.map(food => {
          return `<div class="food-row">
            <button class="food-main" type="button" data-food-pick="${esc(food.id)}">
              <span class="food-info">
                <span class="food-name-line"><span class="food-name">${esc(food.name)}</span>${foodTagsHTML(food)}</span>
                <span class="food-sub">${esc(foodSummaryLine(food))}</span>
              </span>
              <span class="food-plus">${icon('plus', 18)}</span>
            </button>
            <div class="food-side-edit"><button class="food-edit-btn" type="button" data-food-edit="${esc(food.id)}" aria-label="编辑${esc(food.name)}的参考值与本地单价">${icon('edit', 17)}</button></div>
          </div>`;
        }).join('');
      }

      function openCreateCustom() {
        openCustomFoodModal({
          food: null,
          onSaved: savedFood => refreshAfterCustomChange(savedFood)
        });
      }

      layer.el.addEventListener('input', e => {
        if (e.target.id === 'foodQuery') {
          query = e.target.value;
          renderResults();
        }
      });

      layer.el.addEventListener('click', e => {
        const filterBtn = e.target.closest('[data-food-filter]');
        if (filterBtn) {
          filter = filterBtn.dataset.foodFilter;
          updateFilterButtons();
          renderResults();
          return;
        }
        const actionBtn = e.target.closest('[data-food-action]');
        if (actionBtn && actionBtn.dataset.foodAction === 'new-custom') {
          openCreateCustom();
          return;
        }
        const pickBtn = e.target.closest('[data-food-pick]');
        if (pickBtn) {
          const food = allFoods().find(f => f.id === pickBtn.dataset.foodPick);
          if (food) openFoodQuantity({ date: targetDate, meal: mealId, food, parentLayer: layer });
          return;
        }
        const editBtn = e.target.closest('[data-food-edit]');
        if (editBtn) {
          const food = findFoodById(editBtn.dataset.foodEdit);
          if (food) {
            openCustomFoodModal({
              food: JSON.parse(JSON.stringify(food)),
              onSaved: savedFood => refreshAfterCustomChange(savedFood)
            });
          }
        }
      });

      renderResults();
      return layer;
    }

    function openFoodQuantity({ date, meal, food, parentLayer = null }) {
      const info = BASIS_INFO[food.basis];
      const count = isCountBasis(food.basis);
      const refServing = count && isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? cleanNum(food.servingGrams, 3) : null;
      const initServing = refServing;
      const initQty = count ? 1 : 100;
      const initPricing = foodPricing(food);
      let mealId = MEAL_MAP[meal] ? meal : 'snack';
      const quickValues = count ? [0.5, 1, 2] : food.basis === '100ml' ? [100, 200, 250, 300] : [50, 100, 150, 200, 300];
      const layer = openLayer({
        label: `添加${food.name}`,
        html: `${modalHeaderHTML(food.name, '选择餐次并填写实际用量，保存为可编辑草稿')}
          <div class="modal-body">
            <div class="qty-tags">${foodTagsHTML(food, true)}</div>
            <div class="field-label qty-meal-label"><span>记入哪一餐</span><span class="field-aside">${shortDate(date)} · 保存后仍可改量</span></div>
            <div class="qty-meals" role="group" aria-label="选择餐次">
              ${MEALS.map(m => `<button class="qty-meal-btn${m.id === mealId ? ' active' : ''}" type="button" data-qmeal="${m.id}" aria-pressed="${m.id === mealId}">${m.name}</button>`).join('')}
            </div>
            <div class="field-label"><label for="foodQty">实际用量 <span class="field-aside">营养按${info.label} 折算</span></label></div>
            <div class="qty-stepper-wrap">
              <button class="qty-big-btn" type="button" data-qstep="-1" aria-label="减少用量">${icon('minus', 20)}</button>
              <div class="qty-big-field"><input id="foodQty" type="number" inputmode="decimal" step="any" min="0" value="${initQty}" autofocus aria-label="实际用量，单位${info.unit}"><span>${info.unit}</span></div>
              <button class="qty-big-btn" type="button" data-qstep="1" aria-label="增加用量">${icon('plus', 20)}</button>
            </div>
            <div class="qty-quick" aria-label="常用用量">
              ${quickValues.map(v => `<button type="button" data-qquick="${v}">${plainNum(v, 2)} ${info.unit}</button>`).join('')}
            </div>
            ${count ? `<div class="field" id="foodServingField" style="margin-bottom:11px;">
              <label for="foodServing">每${info.unit}可食克重 <span class="field-aside">可自定义</span></label>
              <div class="input-unit"><input id="foodServing" type="number" inputmode="decimal" step="any" min="0" value="${initServing == null ? '' : plainNum(initServing, 2)}" placeholder="如 50"><span>g / ${info.unit}</span></div>
              <p class="field-help">按${info.unit}记录时使用；改克重会按比例调整营养。${refServing != null ? '' : '留空时按斤/kg 或按重量盒装价会显示未计价。'}</p>
            </div>` : ''}
            <div class="qty-preview" id="qtyPreview" aria-live="polite"></div>
            <div class="field" style="margin-top:12px;">
              <div class="form-subhead"><strong>这一项的单价（选填）</strong><span>可与本地单价不同</span></div>
              ${priceEditorHTML(initPricing, food.basis)}
            </div>
            <label class="check-row compact" id="saveLocalPriceRow">
              <input type="checkbox" id="foodSaveLocalPrice" checked>
              <span>同时存为「${esc(food.name)}」的本地单价<small>只影响以后新增的记录与补足建议，不会改动历史餐次。</small></span>
            </label>
          </div>
          <div class="modal-footer"><div class="modal-footer-stack">
            <div class="form-error" id="qtyError" role="alert" hidden></div>
            <div class="footer-actions">
              <button class="btn btn-ghost" type="button" data-qaction="cancel">取消</button>
              <button class="btn btn-primary btn-grow" type="button" id="qtyAddBtn" data-qaction="add">加入${MEAL_MAP[mealId].name}草稿</button>
            </div>
          </div></div>`
      });

      const qtyInput = layer.el.querySelector('#foodQty');
      const servingInput = layer.el.querySelector('#foodServing');
      const previewEl = layer.el.querySelector('#qtyPreview');
      const errorEl = layer.el.querySelector('#qtyError');
      let priceEditor = layer.el.querySelector('[data-price-editor]');

      function hideError() { errorEl.hidden = true; errorEl.textContent = ''; }
      function showError(message) { errorEl.textContent = message; errorEl.hidden = false; errorEl.scrollIntoView({ block: 'nearest' }); }

      function readServing() {
        if (!count) return { ok: true, value: null };
        const raw = servingInput.value.trim();
        if (raw === '') {
          if (refServing != null) return { ok: false, error: `每${info.unit}可食克重需大于 0；不清楚时可先保留默认 ${plainNum(refServing, 2)} g。` };
          return { ok: true, value: null };
        }
        const n = Number(raw);
        if (!Number.isFinite(n) || n <= 0 || n > 100000) return { ok: false, error: `每${info.unit}可食克重请填写大于 0 的数字。` };
        return { ok: true, value: cleanNum(n, 3) };
      }

      function currentQty() {
        const raw = qtyInput.value.trim();
        const n = Number(raw);
        return raw !== '' && Number.isFinite(n) && n > 0 && n <= 100000 ? cleanNum(n, 3) : null;
      }

      function updatePreview() {
        const qty = currentQty();
        const servingRes = readServing();
        syncPriceEditorUI(priceEditor, servingRes.ok ? servingRes.value : null);
        const priceRead = readPriceEditor(priceEditor);
        if (qty == null || !servingRes.ok || !priceRead.ok) {
          previewEl.innerHTML = `<div class="qty-preview-top"><div class="qty-preview-kcal pending">等有效用量</div><div class="qty-preview-side">填好用量后<br>自动显示营养与成本</div></div>
            <div class="qty-macros">${['蛋白', '碳水', '脂肪', '蔬菜'].map(name => `<div><strong>--</strong>${name}</div>`).join('')}</div>`;
          return;
        }
        const opts = count ? { servingGrams: servingRes.value, pricing: priceRead.pricing } : { pricing: priceRead.pricing };
        const item = makeItemFromFood(food, qty, opts);
        const c = calculateItemLike(item);
        const kcalHTML = c.kcal == null
          ? '<div class="qty-preview-kcal pending">热量待补充</div>'
          : `<div class="qty-preview-kcal">${fmtNum(c.kcal, 0)}<small>kcal</small></div>`;
        const costText = c.cost == null ? `成本未计价 · ${priceReasonText(c.costInfo)}` : `成本 ¥${fmtNum(c.cost, 2, 2)}`;
        const edibleNote = count && servingRes.value != null ? `${plainNum(qty, 2)} ${info.unit} × ${plainNum(servingRes.value, 1)} g = 可食 ${fmtNum(qty * servingRes.value, 0)} g<br>` : '';
        const macroCells = [['蛋白', c.protein], ['碳水', c.carbs], ['脂肪', c.fat], ['蔬菜', c.veg]].map(([label, value]) => {
          const v = value == null ? '待补充' : `${fmtNum(value, 1)} g`;
          return `<div><strong>${v}</strong>${label}</div>`;
        }).join('');
        previewEl.innerHTML = `<div class="qty-preview-top">${kcalHTML}<div class="qty-preview-side">${edibleNote}按 ${plainNum(qty, 2)} ${info.unit} 计算<br>${costText}</div></div>
          <div class="qty-macros">${macroCells}</div>
          <p class="qty-preview-note">${isCountBasis(food.basis) && refServing != null ? '每份克重改变时，营养按相对参考克重的比例估算。' : (food.estimated ? '参考估算值，可按包装在编辑食材里修正。' : '营养值来自包装标示。')}草稿保存后仍可调整。</p>`;
      }

      function syncMealButtons() {
        layer.el.querySelectorAll('[data-qmeal]').forEach(btn => {
          const active = btn.dataset.qmeal === mealId;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        const addBtn = layer.el.querySelector('#qtyAddBtn');
        if (addBtn) addBtn.textContent = `加入${MEAL_MAP[mealId].name}草稿`;
      }

      layer.el.addEventListener('input', e => {
        if (e.target.id === 'foodQty' || e.target.id === 'foodServing' || e.target.closest('[data-price-editor]')) {
          hideError();
          updatePreview();
        }
      });
      layer.el.addEventListener('change', e => {
        if (e.target.id === 'foodServing' || e.target.closest('[data-price-editor]')) {
          hideError();
          updatePreview();
        }
      });

      layer.el.addEventListener('click', e => {
        const mealBtn = e.target.closest('[data-qmeal]');
        if (mealBtn) {
          mealId = mealBtn.dataset.qmeal;
          syncMealButtons();
          return;
        }
        const stepBtn = e.target.closest('[data-qstep]');
        if (stepBtn) {
          const dir = Number(stepBtn.dataset.qstep);
          const step = count ? 1 : 50;
          const cur = currentQty() == null ? initQty : currentQty();
          const next = cleanNum(cur + dir * step, 3);
          if (next <= 0) return;
          if (next > 100000) { showError('用量过大，请检查单位。'); return; }
          qtyInput.value = plainNum(next, 3);
          hideError();
          updatePreview();
          return;
        }
        const quickBtn = e.target.closest('[data-qquick]');
        if (quickBtn) {
          qtyInput.value = quickBtn.dataset.qquick;
          hideError();
          updatePreview();
          return;
        }
        const actionBtn = e.target.closest('[data-qaction]');
        if (!actionBtn) return;
        if (actionBtn.dataset.qaction === 'cancel') {
          closeLayer(layer);
          return;
        }
        if (actionBtn.dataset.qaction === 'add') {
          const qty = currentQty();
          if (qty == null) { showError('请输入大于 0 且不超过 100000 的实际用量。'); return; }
          const servingRes = readServing();
          if (!servingRes.ok) { showError(servingRes.error); return; }
          const priceRead = readPriceEditor(priceEditor);
          if (!priceRead.ok) { showError(priceRead.error); return; }
          const shouldSaveLocal = layer.el.querySelector('#foodSaveLocalPrice').checked;
          let localSaved = false;
          if (shouldSaveLocal && priceRead.pricing) localSaved = saveFoodPricing(food.id, priceRead.pricing);
          const opts = count ? { servingGrams: servingRes.value, pricing: priceRead.pricing } : { pricing: priceRead.pricing };
          addFoodToMeal(date, mealId, food, qty, opts);
          const mealName = MEAL_MAP[mealId].name;
          closeLayer(layer, 'added');
          if (parentLayer && !parentLayer.closed) closeLayer(parentLayer, 'selected');
          renderApp();
          showToast(`已把${food.name}加入${mealName}草稿，确认后计入${localSaved ? '；已更新本地单价' : ''}`);
        }
      });

      updatePreview();
    }

    function parseOptionalNutrient(raw, label) {
      const text = String(raw || '').trim();
      if (text === '') return { ok: true, value: null };
      const n = Number(text);
      if (!Number.isFinite(n) || n < 0 || n > 1000000) {
        return { ok: false, error: `${label}请填写不小于 0 的数字，或留空标为待补充。` };
      }
      return { ok: true, value: cleanNum(n, 3) };
    }

    function openCustomFoodModal({ food = null, onSaved = null } = {}) {
      const editing = !!food;
      const builtin = editing && isBuiltinFoodId(food.id);
      const hasOverride = builtin && isOverriddenBuiltin(food.id);
      let currentBasis = editing ? food.basis : '100g';
      const initialPricing = editing ? foodPricing(food) : null;
      const initialCount = isCountBasis(currentBasis);
      const initialUnit = initialCount ? BASIS_INFO[currentBasis].unit : '';
      const initialServing = editing && isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? plainNum(food.servingGrams, 2) : '';
      const title = editing ? (builtin ? '编辑食材参考' : '编辑自定义食物') : '新建自定义食物';
      const subtitle = builtin
        ? '内置食材可本地修改营养参考值、每份可食克重和单价；只影响之后新增的记录与补足建议'
        : '按包装或自己的做法填写；未知营养项留空，会标为待补充';
      const basisLabel = basis => isCountBasis(basis) ? `每${BASIS_INFO[basis].unit}` : BASIS_INFO[basis].label;
      const layer = openLayer({
        className: 'modal-tall',
        label: title,
        html: `${modalHeaderHTML(title, subtitle)}
          <div class="modal-body">
            ${builtin ? `<div class="editor-info">正在修改内置食材「${esc(food.name)}」的本地参考。历史餐次和已保存的模板快照不会被改写。</div>` : ''}
            <div class="field">
              <label for="foodName">名称 <span class="field-aside">${builtin ? '内置食材' : '必填'}</span></label>
              <input class="input" id="foodName" type="text" maxlength="30" autocomplete="off" placeholder="如：燕麦片、某品牌酸奶" value="${editing ? esc(food.name) : ''}"${builtin ? ' disabled' : ''}>
            </div>
            <div class="custom-two">
              <div class="field">
                <label for="foodBasis">计量口径</label>
                <select class="input" id="foodBasis"${builtin ? ' disabled' : ''}>
                  ${BASIS_KEYS.map(b => `<option value="${b}"${b === currentBasis ? ' selected' : ''}>${BASIS_INFO[b].label}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="foodState">生熟 / 备注</label>
                <input class="input" id="foodState" type="text" maxlength="24" placeholder="如：熟、包装" value="${editing ? esc(food.state || '') : ''}">
              </div>
            </div>
            <div class="field" id="foodServingField" style="margin-top:12px;"${initialCount ? '' : ' hidden'}>
              <label for="foodEditorServing">每<span data-serving-unit>${initialCount ? initialUnit : '份'}</span>可食克重 <span class="field-aside">按个 / 根 / 碗记录时可用</span></label>
              <div class="input-unit"><input id="foodEditorServing" type="number" inputmode="decimal" step="any" min="0" value="${initialServing}" placeholder="可留空"><span>g / <span data-serving-unit>${initialCount ? initialUnit : '份'}</span></span></div>
              <p class="field-help">营养参考值按上面所选口径填写。自定义每份可食克重后，会按克重比例折算营养；“按斤/按 kg/按重量盒装”的换算也使用这个克重。留空时相关换算显示未计价。</p>
            </div>
            <div class="field" style="margin-top:12px;">
              <div class="form-subhead"><strong>本地单价（选填）</strong><span>1 斤 = 500 g · 可留空</span></div>
              <div id="foodPriceEditorHost">${priceEditorHTML(initialPricing, currentBasis)}</div>
              <p class="field-help">支持元/斤、元/kg、元/个（按份量单位）、元/盒。盒装须填净含量与单位；缺价格、净含量、单位或换算克重时，新记录会显示未计价。</p>
            </div>
            <div class="form-subhead"><strong>营养参考值</strong><span id="foodNutrientBasis">按${basisLabel(currentBasis)}填写 · 未知留空</span></div>
            <div class="custom-grid">
              <div class="field"><label for="customKcal">热量 <span class="field-aside">kcal</span></label><input class="input" id="customKcal" type="number" inputmode="decimal" step="any" min="0" placeholder="待补充" value="${editing && food.kcal != null ? plainNum(food.kcal, 2) : ''}"></div>
              <div class="field"><label for="customProtein">蛋白质 <span class="field-aside">g</span></label><input class="input" id="customProtein" type="number" inputmode="decimal" step="any" min="0" placeholder="待补充" value="${editing && food.protein != null ? plainNum(food.protein, 2) : ''}"></div>
              <div class="field"><label for="customCarbs">碳水 <span class="field-aside">g</span></label><input class="input" id="customCarbs" type="number" inputmode="decimal" step="any" min="0" placeholder="待补充" value="${editing && food.carbs != null ? plainNum(food.carbs, 2) : ''}"></div>
              <div class="field"><label for="customFat">脂肪 <span class="field-aside">g</span></label><input class="input" id="customFat" type="number" inputmode="decimal" step="any" min="0" placeholder="待补充" value="${editing && food.fat != null ? plainNum(food.fat, 2) : ''}"></div>
              <div class="field full"><label for="customVeg">蔬菜 <span class="field-aside">g / 按所选口径</span></label><input class="input" id="customVeg" type="number" inputmode="decimal" step="any" min="0" placeholder="待补充" value="${editing && food.veg != null ? plainNum(food.veg, 2) : ''}"></div>
            </div>
            <label class="check-row compact">
              <input type="checkbox" id="customFromPackage"${editing && food.estimated === false ? ' checked' : ''}>
              <span>数值来自包装标示<small>不勾选则标为「参考估算」。请按实际产品填写；营养值修改只影响以后新增的记录。</small></span>
            </label>
            <div class="custom-note">${editing
              ? '<b>历史快照不变。</b>已经放进草稿或已确认餐次保留添加时的营养与价格快照；本次修改只影响以后新增的记录、模板预览和补足建议。'
              : '<b>不会凑目标。</b>请照包装或实际使用的食材填写；空着的项目会显示「待补充」，不会被当成 0。'}</div>
            ${builtin && hasOverride ? `<button class="text-danger" type="button" data-custom-action="delete">${icon('refresh', 15)}恢复内置默认值</button>` : ''}
            ${!builtin && editing ? `<button class="text-danger" type="button" data-custom-action="delete">${icon('trash', 15)}删除这个自定义食物</button>` : ''}
          </div>
          <div class="modal-footer"><div class="modal-footer-stack">
            <div class="form-error" data-custom-error role="alert" hidden></div>
            <div class="footer-actions">
              <button class="btn btn-ghost" type="button" data-custom-action="cancel">取消</button>
              <button class="btn btn-primary btn-grow" type="button" data-custom-action="save">${builtin ? '保存本地参考' : '保存食物'}</button>
            </div>
          </div></div>`
      });

      const host = layer.el.querySelector('#foodPriceEditorHost');
      const servingField = layer.el.querySelector('#foodServingField');
      const servingInput = layer.el.querySelector('#foodEditorServing');

      function currentPriceEditor() { return host.querySelector('[data-price-editor]'); }
      function servingValueOrNull() {
        if (!isCountBasis(currentBasis)) return null;
        const raw = servingInput.value.trim();
        if (raw === '') return null;
        const n = Number(raw);
        return Number.isFinite(n) && n > 0 && n <= 100000 ? cleanNum(n, 3) : null;
      }
      function syncPricePreview() {
        const editor = currentPriceEditor();
        if (!editor) return;
        syncPriceEditorUI(editor, servingValueOrNull());
      }
      function showCustomError(message) {
        const el = layer.el.querySelector('[data-custom-error]');
        el.textContent = message;
        el.hidden = false;
        el.scrollIntoView({ block: 'nearest' });
      }

      layer.el.addEventListener('input', e => {
        if (e.target.closest('#foodPriceEditorHost') || e.target.id === 'foodEditorServing') syncPricePreview();
      });
      layer.el.addEventListener('change', e => {
        if (e.target.id === 'foodBasis') {
          const oldBasis = currentBasis;
          const newBasis = BASIS_KEYS.includes(e.target.value) ? e.target.value : '100g';
          if (newBasis === oldBasis) return;
          const oldRead = readPriceEditor(currentPriceEditor());
          currentBasis = newBasis;
          const count = isCountBasis(newBasis);
          const unit = count ? BASIS_INFO[newBasis].unit : '';
          servingField.hidden = !count;
          layer.el.querySelectorAll('[data-serving-unit]').forEach(el => { el.textContent = count ? unit : '份'; });
          const basisText = `按${count ? `每${unit}` : BASIS_INFO[newBasis].label}填写 · 未知留空`;
          layer.el.querySelector('#foodNutrientBasis').textContent = basisText;
          if (count && oldBasis === '100g' && servingInput.value.trim() === '' && food && isFiniteNumber(food.servingGrams) && food.servingGrams > 0) {
            servingInput.value = plainNum(food.servingGrams, 2);
          }
          let p = oldRead.ok ? oldRead.pricing : null;
          if (p && !isPriceModeAllowed(p.mode, newBasis)) p = { ...p, mode: defaultPriceModeForBasis(newBasis) };
          host.innerHTML = priceEditorHTML(p, newBasis);
          syncPricePreview();
        } else if (e.target.closest('#foodPriceEditorHost')) {
          syncPricePreview();
        }
      });

      layer.el.addEventListener('click', async e => {
        const btn = e.target.closest('[data-custom-action]');
        if (!btn) return;
        const action = btn.dataset.customAction;
        if (action === 'cancel') { closeLayer(layer); return; }
        if (action === 'delete') {
          if (!editing) return;
          if (builtin) {
            const ok = await confirmDialog({
              title: '恢复内置默认值？',
              message: `将清除「<strong>${esc(food.name)}</strong>」的本地营养参考、每份可食克重与本地单价，只影响之后新增的记录和补足建议；历史餐次保留当时快照。`,
              confirmText: '恢复默认值', cancelText: '保留修改', danger: true
            });
            if (!ok) return;
            delete state.foodOverrides[food.id];
            const baseFood = applyFoodOverride(BUILTIN_FOOD_MAP[food.id]);
            persistState();
            closeLayer(layer, baseFood);
            if (typeof onSaved === 'function') onSaved(baseFood);
            showToast('已恢复内置默认值，历史餐次保持不变');
          } else {
            const ok = await confirmDialog({
              title: '删除这个自定义食物？',
              message: `将删除自定义食物「<strong>${esc(food.name)}</strong>」。已经记录或放进草稿的餐次使用快照，不会改变；只是之后不能再从食物库添加这一项。`,
              confirmText: '删除自定义食物', cancelText: '保留', danger: true
            });
            if (!ok) return;
            const idx = state.customFoods.findIndex(f => f.id === food.id);
            if (idx >= 0) state.customFoods.splice(idx, 1);
            persistState();
            closeLayer(layer, null);
            if (typeof onSaved === 'function') onSaved(null);
            showToast('已删除自定义食物，历史餐次保持不变');
          }
          return;
        }
        if (action === 'save') {
          const root = layer.el;
          const name = builtin ? food.name : root.querySelector('#foodName').value.trim();
          if (!name) { showCustomError('请填写自定义食物名称。'); return; }
          if (name.length > 30) { showCustomError('名称请控制在 30 个字以内。'); return; }
          const basis = builtin ? food.basis : (BASIS_KEYS.includes(root.querySelector('#foodBasis').value) ? root.querySelector('#foodBasis').value : '100g');
          const rawState = root.querySelector('#foodState').value.trim();
          if (rawState.length > 24) { showCustomError('生熟或备注请控制在 24 个字以内。'); return; }
          const count = isCountBasis(basis);
          let servingGrams = null;
          if (count) {
            const raw = servingInput.value.trim();
            if (raw !== '') {
              const n = Number(raw);
              if (!Number.isFinite(n) || n <= 0 || n > 100000) { showCustomError('每份可食克重请填写大于 0 的数字，或留空表示缺少克重换算。'); return; }
              servingGrams = cleanNum(n, 3);
            }
          }
          const priceRead = readPriceEditor(currentPriceEditor());
          if (!priceRead.ok) { showCustomError(priceRead.error); return; }
          const labels = { protein: '蛋白质', carbs: '碳水', fat: '脂肪', veg: '蔬菜', kcal: '热量' };
          const nut = {};
          for (const key of NUTRIENT_KEYS) {
            const res = parseOptionalNutrient(root.querySelector(`#custom${key[0].toUpperCase()}${key.slice(1)}`).value, labels[key]);
            if (!res.ok) { showCustomError(res.error); return; }
            nut[key] = res.value;
          }
          const estimated = !root.querySelector('#customFromPackage').checked;
          let savedFood;
          if (builtin) {
            state.foodOverrides[food.id] = {
              state: rawState, estimated, kcal: nut.kcal, protein: nut.protein, carbs: nut.carbs, fat: nut.fat, veg: nut.veg,
              servingGrams: count ? servingGrams : null, pricing: priceRead.pricing
            };
            savedFood = applyFoodOverride(BUILTIN_FOOD_MAP[food.id]);
            persistState();
            closeLayer(layer, savedFood);
            if (typeof onSaved === 'function') onSaved(savedFood);
            showToast('本地参考已保存，只影响之后新增的记录与补足建议');
          } else {
            savedFood = {
              id: editing ? food.id : uid('custom'), name, basis, state: rawState, estimated,
              kcal: nut.kcal, protein: nut.protein, carbs: nut.carbs, fat: nut.fat, veg: nut.veg,
              servingGrams: count ? servingGrams : null, pricing: priceRead.pricing, price: null
            };
            if (editing) {
              const idx = state.customFoods.findIndex(f => f.id === food.id);
              if (idx >= 0) state.customFoods[idx] = savedFood;
              else state.customFoods.unshift(savedFood);
            } else {
              state.customFoods.unshift(savedFood);
            }
            persistState();
            closeLayer(layer, savedFood);
            if (typeof onSaved === 'function') onSaved(savedFood);
            showToast(editing ? '自定义食物已更新，仅影响之后添加的份量' : '自定义食物已保存，可从「我的食物」添加');
          }
        }
      });

      syncPricePreview();
    }

    function openBudgetModal() {
      const current = state.settings.dailyBudget;
      const diet = getDayDiet(todayStr());
      const layer = openLayer({
        label: '每日饮食预算',
        html: `${modalHeaderHTML('每日饮食预算', '用于对照当天已知花费，不会限制你记录饮食')}
          <div class="modal-body">
            <div class="editor-info">今天已确认 ${diet.confirmedMeals} 餐，已知费用 ${costLabel(diet.agg)}${diet.agg.cost.missing > 0 ? `，另有 ${diet.agg.cost.missing} 项未计价` : ''}。预算只按已知费用对照；有未计价项时，实际花费可能更高。</div>
            <div class="field">
              <label for="budgetInput">每日预算 <span class="field-aside">单位：元 · 留空表示不设预算</span></label>
              <div class="input-unit"><input id="budgetInput" type="number" inputmode="decimal" step="any" min="0" value="${current == null ? '' : plainNum(current, 2)}" placeholder="如 50" autofocus><span>元 / 天</span></div>
              <p class="field-help">给自己设一个可调整的参考线，不作为节食或健康建议。之后可在首页或设置里随时修改、留空关闭。</p>
            </div>
            <div class="form-error" id="budgetError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-budget-action="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-budget-action="save">保存预算</button>
          </div>`
      });
      layer.el.addEventListener('click', e => {
        const btn = e.target.closest('[data-budget-action]');
        if (!btn) return;
        if (btn.dataset.budgetAction === 'cancel') { closeLayer(layer); return; }
        const raw = layer.el.querySelector('#budgetInput').value.trim();
        let next = null;
        if (raw !== '') {
          const n = Number(raw);
          if (!Number.isFinite(n) || n < 0 || n > 10000000) {
            const err = layer.el.querySelector('#budgetError');
            err.textContent = '每日预算请填写不小于 0 的数字，或留空表示不设预算。';
            err.hidden = false;
            return;
          }
          next = cleanNum(n, 2);
        }
        state.settings.dailyBudget = next;
        persistState();
        closeLayer(layer, 'saved');
        renderApp();
        showToast(next == null ? '已关闭每日饮食预算' : `每日饮食预算已设为 ¥${fmtNum(next, 2, 2)}`);
      });
    }

    function openItemPriceModal({ mealId, itemId, date = selectedDate }) {
      const day = state.meals[date];
      const meal = day && day[mealId];
      const item = meal && meal.items.find(it => it.id === itemId);
      if (!item) return;
      const initialPricing = itemPricingSnapshot(item);
      const servingForPricing = isCountBasis(item.basis) && isFiniteNumber(item.servingGrams) && item.servingGrams > 0 ? item.servingGrams : null;
      const layer = openLayer({
        label: '修改这一项单价',
        html: `${modalHeaderHTML('修改这一项单价', '只修改这条记录的价格快照，不影响本地单价或其他餐次')}
          <div class="modal-body">
            <div class="editor-info"><strong>${esc(item.name)}</strong> · ${plainNum(item.qty, 2)} ${esc(item.unit)}${isCountBasis(item.basis) ? `（每${esc(item.unit)}可食 ${servingForPricing == null ? '克重待补充' : `${plainNum(servingForPricing, 1)} g`}）` : ''}<br>这里改价会立即重算本餐与当天的已知费用；只影响这条记录。以后用到的价格请到「本地单价」修改。</div>
            ${priceEditorHTML(initialPricing, item.basis)}
            <div class="form-error" id="itemPriceError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-item-price-action="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-item-price-action="save">保存本项价格</button>
          </div>`
      });
      const editor = layer.el.querySelector('[data-price-editor]');
      function refreshPreview() {
        syncPriceEditorUI(editor, servingForPricing);
        const read = readPriceEditor(editor);
        const err = layer.el.querySelector('#itemPriceError');
        err.hidden = true;
        if (!read.ok) { err.textContent = read.error; err.hidden = false; return read; }
        return read;
      }
      layer.el.addEventListener('input', e => { if (e.target.closest('[data-price-editor]')) refreshPreview(); });
      layer.el.addEventListener('change', e => { if (e.target.closest('[data-price-editor]')) refreshPreview(); });
      layer.el.addEventListener('click', e => {
        const btn = e.target.closest('[data-item-price-action]');
        if (!btn) return;
        if (btn.dataset.itemPriceAction === 'cancel') { closeLayer(layer); return; }
        const read = readPriceEditor(editor);
        if (!read.ok) {
          const err = layer.el.querySelector('#itemPriceError');
          err.textContent = read.error;
          err.hidden = false;
          return;
        }
        item.pricing = read.pricing ? { ...read.pricing } : null;
        item.price = null;
        persistState();
        closeLayer(layer, 'saved');
        renderApp();
        const chk = calculateItemLike(item);
        showToast(chk.cost == null ? `本项已设为未计价：${priceReasonText(chk.costInfo)}` : `本项价格已更新，小计约 ¥${fmtNum(chk.cost, 2, 2)}`);
      });
      refreshPreview();
    }

    function openPriceBook() {
      const coreIds = [...new Set([...(SUPPLEMENT_FOODS.protein || []), ...(SUPPLEMENT_FOODS.carbs || [])])];
      let search = '';
      const layer = openLayer({
        className: 'modal-tall',
        label: '本地单价',
        html: `${modalHeaderHTML('本地单价', '设置食材的常用价、每份可食克重与盒装规格')}
          <div class="modal-body">
            <div class="pricebook-intro">这里保存之后新增记录默认使用的本地单价：元/斤（1 斤 = 500 g）、元/kg、元/个（按实际份量单位）和元/盒。缺价格、盒装净含量/单位或每份可食克重时，会显示「未计价」。<b>修改不会改写历史餐次的价格快照。</b></div>
            <div class="search-box">${icon('search', 18)}<input id="priceBookSearch" type="search" autocomplete="off" placeholder="搜索食材，如 鸡蛋、鸡胸肉、大米…" aria-label="搜索本地单价食材"></div>
            <div id="priceBookLists"></div>
          </div>`
      });

      function matchFood(food, q) {
        if (!q) return true;
        return [food.name, ...foodAliases(food)].some(s => String(s).toLowerCase().includes(q));
      }
      function rowHTML(food) {
        const pricing = foodPricing(food);
        const serving = isCountBasis(food.basis) && isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? food.servingGrams : null;
        const res = resolvePricing(pricing, food.basis, serving);
        let status;
        if (!pricing) status = '未设单价 · 未计价（缺单价）';
        else if (res.ok) status = `${pricingSummaryText(pricing, food.basis)} · ${priceConversionText(pricing, food.basis, serving)}`;
        else status = `${pricingSummaryText(pricing, food.basis)} · 未计价（${priceReasonText(res)}）`;
        const servingText = isCountBasis(food.basis) ? `每${BASIS_INFO[food.basis].unit}可食 ${serving != null ? `${fmtNum(serving, 1)} g` : '克重待补充'}` : '';
        return `<div class="pricebook-row" data-pricebook-food="${esc(food.id)}">
          <div class="pricebook-info"><strong>${esc(food.name)} <span class="tag">${BASIS_INFO[food.basis].short}</span>${food.overridden ? ' <span class="tag estimate">已本地修改</span>' : ''}</strong><span class="${!pricing || !res.ok ? 'warn' : ''}">${esc(status)}${servingText ? ` · ${esc(servingText)}` : ''}</span></div>
          <button class="pricebook-edit" type="button" data-pricebook-edit="${esc(food.id)}">编辑</button>
        </div>`;
      }
      function renderLists() {
        const host = layer.el.querySelector('#priceBookLists');
        if (!host) return;
        const q = normalizeSearch(search);
        const core = coreIds.map(getCoreFood).filter(Boolean).filter(f => matchFood(f, q));
        const others = [...state.customFoods, ...BUILTIN_FOODS.filter(f => !coreIds.includes(f.id)).map(applyFoodOverride)].filter(f => !coreIds.includes(f.id)).filter(f => matchFood(f, q));
        let html = '';
        if (core.length) html += `<div class="pricebook-group-title">补足比较常用食材 · 优先使用这些参考和价格</div><div class="pricebook-list">${core.map(rowHTML).join('')}</div>`;
        if (others.length) html += `<div class="pricebook-group-title">其他食材</div><div class="pricebook-list">${others.map(rowHTML).join('')}</div>`;
        if (!html) html = '<div class="food-empty"><strong>没有找到匹配的食材</strong>换个关键词再搜，或在食物库中新建自定义食物。</div>';
        host.innerHTML = html;
      }
      layer.el.addEventListener('input', e => {
        if (e.target.id === 'priceBookSearch') { search = e.target.value; renderLists(); }
      });
      layer.el.addEventListener('click', e => {
        const btn = e.target.closest('[data-pricebook-edit]');
        if (!btn) return;
        const food = findFoodById(btn.dataset.pricebookEdit);
        if (!food) return;
        openCustomFoodModal({ food: deepClone(food), onSaved: () => renderLists() });
      });
      renderLists();
    }


    function openSaveTemplateModal({ date = selectedDate, mealId }) {
      const day = state.meals[date];
      const meal = MEAL_MAP[mealId];
      const stored = day && day[mealId];
      if (!stored || !stored.items.length) { showToast(`先给${meal.name}添加食物，再存为套餐`, 'error'); return; }
      const agg = aggregateItems(stored.items);
      const defaultName = `${meal.name}套餐`;
      const layer = openLayer({
        label: '存为常吃套餐',
        html: `${modalHeaderHTML('存为常吃套餐', '把这一餐保存成之后可勾选、改量、确认入账的模板')}
          <div class="modal-body">
            <div class="editor-info">来自 <strong>${shortDate(date)} ${meal.name}</strong>，共 ${stored.items.length} 项${agg.kcal.missing > 0 ? '，热量待补充' : `，约 ${fmtNum(agg.kcal.value, 0)} kcal`}。这里保存的是食材引用与份量，不是已入账记录；以后使用时按当时的营养参考与本地单价生成快照。</div>
            <div class="field">
              <label for="templateName">套餐名称 <span class="field-aside">必填</span></label>
              <input class="input" id="templateName" type="text" maxlength="30" autocomplete="off" value="${esc(defaultName)}" placeholder="如：训练日早餐" autofocus>
              <p class="field-help">套餐会出现在饮食页的「常吃套餐」抽屉里。之后仍可单独改量或删除套餐，不会改动今天已保存的餐次。</p>
            </div>
            <div class="form-error" id="templateNameError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-template-save-action="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-template-save-action="save">保存套餐</button>
          </div>`
      });
      layer.el.addEventListener('click', e => {
        const btn = e.target.closest('[data-template-save-action]');
        if (!btn) return;
        if (btn.dataset.templateSaveAction === 'cancel') { closeLayer(layer); return; }
        const name = layer.el.querySelector('#templateName').value.trim();
        if (!name) { const er = layer.el.querySelector('#templateNameError'); er.textContent = '请填写套餐名称。'; er.hidden = false; return; }
        if (state.mealTemplates.length >= 100) { const er = layer.el.querySelector('#templateNameError'); er.textContent = '最多保存 100 份常吃套餐。'; er.hidden = false; return; }
        const now = Date.now();
        const tpl = { id: uid('tpl'), name, createdAt: now, updatedAt: now, items: stored.items.map(templateRefFromItem) };
        state.mealTemplates.unshift(tpl);
        persistState();
        closeLayer(layer, tpl);
        renderApp();
        showToast(`已把${meal.name}存为套餐「${name}」，共 ${tpl.items.length} 项`);
      });
    }

    function openSupplementDraftModal({ foodId, qty, servingGrams, nutrientKey }) {
      const food = getCoreFood(foodId);
      if (!food) return;
      const q = Number(qty);
      if (!(Number.isFinite(q) && q > 0)) return;
      let serving = null;
      if (isCountBasis(food.basis)) {
        const s = Number(servingGrams);
        serving = Number.isFinite(s) && s > 0 ? s : (isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? food.servingGrams : null);
      }
      const opts = isCountBasis(food.basis) ? { servingGrams: serving } : {};
      const item = makeItemFromFood(food, q, opts);
      if (!item) return;
      const calc = calculateItemLike(item);
      const label = nutrientKey === 'carbs' ? '碳水' : '蛋白质';
      let targetMeal = preferredMealForNow();
      let busy = false;
      const layer = openLayer({
        label: '生成补足草稿',
        html: `${modalHeaderHTML('生成补足草稿', '只放进所选餐的草稿，不直接计入已吃与花费')}
          <div class="modal-body">
            <div class="editor-preview">
              <div class="editor-preview-top">
                <div class="editor-preview-kcal" style="font-family:var(--font-sans);font-size:20px;letter-spacing:0;">${esc(food.name)}</div>
                <div class="editor-preview-side">${qtyLabelForFood(food, q)}${serving != null ? `<br>可食约 ${fmtNum(q * serving, 0)} g` : ''}<br>${calc.cost == null ? `未计价 · ${esc(priceReasonText(calc.costInfo))}` : `约 ¥${fmtNum(calc.cost, 2, 2)}`}</div>
              </div>
              <div class="editor-preview-macros"><span>${label} <b>${calc[nutrientKey] == null ? '待补充' : `${fmtNum(calc[nutrientKey], 1)} g`}</b></span><span>热量 <b>${calc.kcal == null ? '待补充' : `${fmtNum(calc.kcal, 0)} kcal`}</b></span><span>碳水 <b>${calc.carbs == null ? '待补充' : `${fmtNum(calc.carbs, 1)} g`}</b></span><span>脂肪 <b>${calc.fat == null ? '待补充' : `${fmtNum(calc.fat, 1)} g`}</b></span></div>
            </div>
            <div class="mini-note" style="margin-top:-4px;margin-bottom:10px;">这是${label}补足方案，不是整日建议；其他候选不会一起加入。</div>
            <div class="field-label"><span>先放入哪一餐的草稿</span><span class="field-aside">${shortDate(selectedDate)} · 仅生成草稿</span></div>
            <div class="editor-meals" role="group" aria-label="选择生成草稿的餐次">
              ${MEALS.map(m => `<button class="editor-meal-btn${m.id === targetMeal ? ' active' : ''}" type="button" data-supp-meal="${m.id}" aria-pressed="${m.id === targetMeal}">${m.name}</button>`).join('')}
            </div>
            <div class="editor-info" data-supp-meal-note></div>
            <div class="form-error" id="suppDraftError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-supp-action="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-supp-action="add" id="suppDraftAdd">生成${MEAL_MAP[targetMeal].name}草稿</button>
          </div>`
      });

      function syncMealUI() {
        layer.el.querySelectorAll('[data-supp-meal]').forEach(btn => {
          const on = btn.dataset.suppMeal === targetMeal;
          btn.classList.toggle('active', on);
          btn.setAttribute('aria-pressed', String(on));
        });
        const meal = MEAL_MAP[targetMeal];
        const stored = state.meals[selectedDate] && state.meals[selectedDate][targetMeal];
        const hasItems = stored && stored.items.length > 0;
        layer.el.querySelector('#suppDraftAdd').textContent = `生成${meal.name}草稿`;
        layer.el.querySelector('[data-supp-meal-note]').innerHTML = hasItems
          ? (stored.status === 'confirmed'
            ? `当前${meal.name}已有 ${stored.items.length} 项且已确认。加入后本餐会回到未确认草稿，<strong>原来的已确认内容也暂不计入</strong>，需要你到饮食页确认本餐后才入账。`
            : `当前${meal.name}已有 ${stored.items.length} 项草稿。加入后仍为未确认草稿，需要你到饮食页确认本餐后才入账；确认前不计入已吃与花费。`)
          : `只会把「${food.name}」放进${meal.name}的未确认草稿，不自动确认，也不计入花费。`;
      }
      layer.el.addEventListener('click', e => {
        const mealBtn = e.target.closest('[data-supp-meal]');
        if (mealBtn) { targetMeal = mealBtn.dataset.suppMeal; syncMealUI(); return; }
        const btn = e.target.closest('[data-supp-action]');
        if (!btn) return;
        if (btn.dataset.suppAction === 'cancel') { closeLayer(layer); return; }
        if (busy) return;
        busy = true;
        const day = ensureMealDay(selectedDate);
        day[targetMeal].items.push(item);
        day[targetMeal].status = 'draft';
        persistState();
        closeLayer(layer, 'added');
        renderApp();
        showToast(`已生成${MEAL_MAP[targetMeal].name}草稿：${food.name} ${qtyLabelForFood(food, q)}。确认本餐后才计入已吃与花费`);
      });
      syncMealUI();
    }

    function qtyLabelForFood(food, qty) {
      const count = isCountBasis(food.basis);
      const unit = food.id === 'b-egg' ? '枚' : (count ? BASIS_INFO[food.basis].unit : (food.basis === '100g' ? 'g' : 'ml'));
      return `${plainNum(qty, 2)} ${unit}`;
    }

    function openTemplatesDrawer({ date = selectedDate, initialTab = 'templates' } = {}) {
      const targetDate = isValidDateStr(date) && date <= todayStr() ? date : todayStr();
      let view = ['templates', 'prep', 'copy'].includes(initialTab) ? initialTab : 'templates';
      let editor = null;
      let busy = false;
      const layer = openLayer({ className: 'modal-tall', label: '常吃套餐', html: '' });

      function workingFromRefs(refs) {
        return refs.map(ref => {
          const isCount = isCountBasis(ref.basis);
          let serving = null;
          if (isCount) serving = resolvedServingForRef(ref);
          return { ref: deepClone(ref), checked: true, qty: ref.qty, servingGrams: serving };
        });
      }

      function openTemplateEditor(tpl) {
        editor = { mode: 'template', title: tpl.name, targetMeal: preferredMealForNow(), working: workingFromRefs(tpl.items), applied: {}, returnView: 'templates' };
        view = 'editor';
        renderDrawer();
      }
      function openCopyEditor(mealId) {
        const meal = MEAL_MAP[mealId];
        const prevDate = addDays(targetDate, -1);
        const src = state.meals[prevDate] && state.meals[prevDate][mealId];
        if (!src || src.status !== 'confirmed' || !src.items.length) { showToast(`昨天没有已确认的${meal.name}可复制`, 'error'); return; }
        const refs = src.items.map(templateRefFromItem).map(ref => {
          const food = findFoodById(ref.foodId);
          if (isCountBasis(ref.basis) && ref.servingGrams == null && food && isFiniteNumber(food.servingGrams) && food.servingGrams > 0) ref.servingGrams = food.servingGrams;
          return ref;
        });
        editor = { mode: 'copy', title: `复制昨天${meal.name}`, targetMeal: mealId, working: workingFromRefs(refs), applied: {}, returnView: 'copy' };
        view = 'editor';
        renderDrawer();
      }

      function editorPreviewHTML() {
        const items = editor.working.filter(r => r.checked).map(r => resolveTemplateRef(r.ref, { qty: r.qty, servingGrams: r.servingGrams })).filter(Boolean);
        const agg = aggregateItems(items);
        const kcalHTML = agg.kcal.missing > 0 ? '热量待补充' : `${fmtNum(agg.kcal.value, 0)}<small>kcal</small>`;
        const costText = agg.cost.missing > 0 ? `已知成本 ${costLabel(agg)} · ${agg.cost.missing} 项未计价` : `成本 ${costLabel(agg)}`;
        return `<div class="editor-preview" data-editor-preview>
          <div class="editor-preview-top">
            <div class="editor-preview-kcal${agg.kcal.missing > 0 ? ' pending' : ''}">${kcalHTML}</div>
            <div class="editor-preview-side">已勾选 ${items.length} 项<br>${costText}</div>
          </div>
          <div class="editor-preview-macros"><span>蛋白 <b>${metricText(agg, 'protein', 1, true)} g</b></span><span>碳水 <b>${metricText(agg, 'carbs', 1, true)} g</b></span><span>脂肪 <b>${metricText(agg, 'fat', 1, true)} g</b></span><span>蔬菜 <b>${metricText(agg, 'veg', 1, true)} g</b></span></div>
        </div>`;
      }

      function renderEditorPanel() {
        const rows = editor.working.map((row, idx) => {
          const food = findFoodById(row.ref.foodId);
          const name = food ? food.name : row.ref.name;
          const basis = row.ref.basis;
          const info = isBasisKey(basis) ? BASIS_INFO[basis] : { unit: row.ref.unit };
          const count = isCountBasis(basis);
          const qty = Number(row.qty);
          const temp = qty > 0 ? resolveTemplateRef(row.ref, { qty, servingGrams: row.servingGrams }) : null;
          const calc = temp ? calculateItemLike(temp) : null;
          const costNote = !temp ? '食材不可用' : (calc.cost == null ? `未计价 · ${priceReasonText(calc.costInfo)}` : `约 ¥${fmtNum(calc.cost, 2, 2)}`);
          const kcalNote = calc && calc.kcal == null ? '热量待补充' : (calc ? `${fmtNum(calc.kcal, 0)} kcal` : '');
          return `<div class="editor-row${row.checked ? '' : ' is-unchecked'}" data-editor-row="${idx}">
            <div class="editor-row-top">
              <input type="checkbox" data-tpl-check="${idx}"${row.checked ? ' checked' : ''} aria-label="勾选${esc(name)}">
              <span class="editor-row-name">${esc(name)}</span>
              <span class="editor-row-tags">${temp ? `${kcalNote} · ${costNote}` : '食材不可用'}</span>
            </div>
            <div class="editor-row-controls">
              <label class="editor-qty">数量 <input type="number" inputmode="decimal" step="any" min="0" data-tpl-qty="${idx}" value="${plainNum(row.qty, 3)}" aria-label="${esc(name)}数量">${esc(info.unit)}</label>
              ${count ? `<label class="editor-qty serving">每${esc(info.unit)}可食 <input type="number" inputmode="decimal" step="any" min="0" data-tpl-serving="${idx}" value="${row.servingGrams == null ? '' : plainNum(row.servingGrams, 2)}" placeholder="待填">g</label>` : ''}
            </div>
            ${count && row.servingGrams == null ? '<div class="editor-row-note warn">每份可食克重未填：按斤/kg 或按重量盒装计价会显示未计价。</div>' : ''}
          </div>`;
        }).join('');
        const applied = !!editor.applied[editor.targetMeal];
        const target = MEAL_MAP[editor.targetMeal];
        const stored = state.meals[targetDate] && state.meals[targetDate][editor.targetMeal];
        const hasExisting = stored && stored.items.length > 0;
        layer.panel.innerHTML = `${modalHeaderHTML(editor.title, '勾选食材、微调数量和每份可食克重；确认后替换并计入所选餐')}
          <div class="modal-body">
            <div class="field-label"><span>入账到哪一餐</span><span class="field-aside">${shortDate(targetDate)} · 确认后直接计入</span></div>
            <div class="editor-meals" role="group" aria-label="选择入账餐次">
              ${MEALS.map(m => `<button class="editor-meal-btn${m.id === editor.targetMeal ? ' active' : ''}" type="button" data-editor-meal="${m.id}" aria-pressed="${m.id === editor.targetMeal}"${editor.applied[m.id] ? ' disabled' : ''}>${m.name}${editor.applied[m.id] ? ' ✓' : ''}</button>`).join('')}
            </div>
            ${applied ? `<div class="applied-note">${icon('check', 15)}<span>${target.name}已写入一次。本次打开期间同一餐不会重复入账；切到其他餐可继续。</span></div>` : ''}
            ${editorPreviewHTML()}
            <div class="editor-rows">${rows}</div>
            <p class="mini-note">${editor.mode === 'copy' ? '来源：昨天已确认的同一餐。' : '来源：常吃套餐；按当前营养参考与本地单价重新取价。'}${hasExisting && !applied ? `当前${target.name}已有 ${stored.items.length} 项，入账时会先确认，并用勾选项替换整餐，不会追加重复项。` : '入账会替换所选餐的全部内容并直接确认；原有已确认内容会从合计中移除。'}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-drawer-action="editor-back">返回</button>
            <button class="btn btn-primary btn-grow" type="button" data-drawer-action="editor-apply"${applied ? ' disabled' : ''}>${applied ? '本餐已入账' : `确认入账到${target.name}`}</button>
          </div>`;
      }

      function prepStatHTML(title, agg, actual) {
        const kcalHTML = agg.kcal.missing > 0 ? '热量待补充' : `${fmtNum(agg.kcal.value, 0)}<small>kcal</small>`;
        const costHTML = agg.cost.missing > 0 ? `已知 ${costLabel(agg)} · ${agg.cost.missing} 项未计价` : `费用 ${costLabel(agg)}`;
        return `<div class="prep-stat${actual ? ' actual' : ''}">
          <div class="title">${title}</div>
          <div class="kcal">${kcalHTML}</div>
          <div class="macros">蛋白 ${metricText(agg, 'protein', 1, true)} g · 碳水 ${metricText(agg, 'carbs', 1, true)} g<br>脂肪 ${metricText(agg, 'fat', 1, true)} g · 蔬菜 ${metricText(agg, 'veg', 1, true)} g</div>
          <div class="cost${agg.cost.missing > 0 ? ' warn' : ''}">${costHTML}</div>
        </div>`;
      }

      function prepViewHTML() {
        const draft = state.mealPrepDrafts[targetDate];
        if (!draft) {
          return `<div class="drawer-intro">可选的全天备餐草稿：先规划，不写入日记；只有确认某一餐时才会写入那一餐。</div>
            <div class="prep-empty"><strong>还没有这一天的备餐草稿</strong>示例：熟米饭 1000 g（早 200 / 午 400 / 晚 400）、生鸡胸肉 200 g、鸡蛋 3 个、牛奶 500 ml、菠菜 200 g、西红柿 150 g、黄瓜 100 g、香蕉 1 根、花生 20 g、食用油 30 g。
              <ul class="prep-ingredient-list"><li><span>米饭分配</span><b>早 200 · 午 400 · 晚 400 g</b></li><li><span>其余食材</span><b>载入后可自由分到任意一餐</b></li><li><span>香蕉 / 鸡蛋</span><b>1 根默认 100 g · 1 个默认 50 g 可食，可修改</b></li></ul>
              <button class="btn btn-primary btn-small" type="button" data-drawer-action="load-prep" style="margin-top:12px;">载入全天备餐草稿</button>
            </div>`;
        }
        const checkedRows = draft.items.filter(r => r.checked);
        const planItems = checkedRows.map(resolvePrepRow).filter(Boolean);
        const planAgg = aggregateItems(planItems);
        const actualDiet = getDayDiet(targetDate);
        const unassignedCount = checkedRows.filter(r => r.mealId === 'unassigned').length;
        const rowsHTML = draft.items.map((row, idx) => {
          const food = findFoodById(row.foodId);
          const name = food ? food.name : row.name;
          const info = isBasisKey(row.basis) ? BASIS_INFO[row.basis] : { unit: row.unit };
          const count = isCountBasis(row.basis);
          const temp = resolvePrepRow(row);
          const calc = temp ? calculateItemLike(temp) : null;
          const costNote = !temp ? '食材不可用' : (calc.cost == null ? `未计价 · ${priceReasonText(calc.costInfo)}` : `约 ¥${fmtNum(calc.cost, 2, 2)}`);
          const kcalNote = !temp ? '' : (calc.kcal == null ? '热量待补充' : `${fmtNum(calc.kcal, 0)} kcal`);
          return `<div class="prep-row${row.checked ? '' : ' is-unchecked'}${row.mealId === 'unassigned' ? ' is-unassigned' : ''}" data-prep-id="${esc(row.id)}">
            <div class="prep-top">
              <input type="checkbox" data-prep-check="${idx}"${row.checked ? ' checked' : ''} aria-label="勾选${esc(name)}">
              <span class="prep-name">${esc(name)}</span>
              <span class="prep-cost-mini${calc && calc.cost != null ? '' : ' warn'}">${temp ? `${kcalNote} · ${costNote}` : '食材不可用'}</span>
            </div>
            <div class="prep-controls">
              <label class="editor-qty"><input type="number" inputmode="decimal" step="any" min="0" data-prep-qty="${idx}" value="${plainNum(row.qty, 3)}" aria-label="${esc(name)}数量">${esc(info.unit)}</label>
              ${count ? `<label class="prep-serving">每${esc(info.unit)}可食 <input type="number" inputmode="decimal" step="any" min="0" data-prep-serving="${idx}" value="${row.servingGrams == null ? '' : plainNum(row.servingGrams, 2)}" placeholder="待填">g</label>` : ''}
              <select class="prep-meal-select" data-prep-meal="${idx}" aria-label="${esc(name)}分配到哪一餐">
                <option value="unassigned"${row.mealId === 'unassigned' ? ' selected' : ''}>未分配</option>
                ${MEALS.map(m => `<option value="${m.id}"${row.mealId === m.id ? ' selected' : ''}>${m.name}</option>`).join('')}
              </select>
            </div>
          </div>`;
        }).join('');
        const mealCards = MEALS.map(meal => {
          const rows = draft.items.filter(r => r.checked && r.mealId === meal.id);
          const items = rows.map(resolvePrepRow).filter(Boolean);
          const agg = aggregateItems(items);
          const applied = !!draft.applied[meal.id];
          const kcal = agg.kcal.missing > 0 ? '热量待补充' : `${fmtNum(agg.kcal.value, 0)} kcal`;
          return `<div class="prep-meal-card${applied ? ' applied' : ''}">
            <strong>${meal.name}${applied ? ' · 已入账' : ''}</strong>
            <span>${rows.length ? `${rows.length} 项 · ${kcal}` : '没有分配到已勾选食材'}</span>
            <button class="btn ${applied ? 'btn-confirmed' : 'btn-primary'} btn-small" type="button" data-drawer-action="apply-prep" data-meal="${meal.id}"${applied || !rows.length ? ' disabled' : ''}>${applied ? '本餐已入账 ✓' : `确认${meal.name}入账`}</button>
          </div>`;
        }).join('');
        return `<div class="drawer-intro">全天备餐草稿只做规划，不计入已吃。左侧看<b>全天计划</b>，右侧看当天<b>实际已吃</b>；勾选食材、修改数量或每份可食克重，再给鸡蛋、鸡胸肉等自由选餐。确认一餐会替换并直接确认该餐，同一备餐草稿的同一餐只写入一次。</div>
          <div class="prep-summary">
            ${prepStatHTML(`全天计划 · 已勾选 ${checkedRows.length} 项`, planAgg, false)}
            ${prepStatHTML(`实际已吃 · 已确认 ${actualDiet.confirmedMeals} 餐`, actualDiet.agg, true)}
          </div>
          ${unassignedCount ? `<div class="prep-warning">还有 ${unassignedCount} 项已勾选食材未分餐：会计入「全天计划」，但不会写入任何一餐。请用每行右侧的选择框分配。</div>` : ''}
          <div class="prep-rows">${rowsHTML}</div>
          <div class="prep-meals">${mealCards}</div>
          <p class="mini-note">实际已吃包含当天所有已确认餐次，不只是这份草稿。修改草稿不会改动已入账的餐次；每个备餐草稿的同一餐仅有这一次入账机会。</p>
          <div class="prep-footer-actions"><button class="btn btn-secondary btn-small" type="button" data-drawer-action="reset-prep">重置为示例草稿</button><button class="btn btn-ghost btn-small" type="button" data-drawer-action="clear-prep">清除备餐草稿</button></div>`;
      }

      function renderDrawer() {
        if (view === 'editor' && editor) { renderEditorPanel(); return; }
        const head = modalHeaderHTML('常吃套餐', '把常吃的组合、昨天的餐或全天备餐变成可确认的入账清单');
        const tabs = `<div class="drawer-tabs" role="tablist" aria-label="常吃套餐功能">
          <button type="button" role="tab" data-drawer-tab="templates" class="${view === 'templates' ? 'active' : ''}" aria-selected="${view === 'templates'}">我的套餐</button>
          <button type="button" role="tab" data-drawer-tab="prep" class="${view === 'prep' ? 'active' : ''}" aria-selected="${view === 'prep'}">全天备餐</button>
          <button type="button" role="tab" data-drawer-tab="copy" class="${view === 'copy' ? 'active' : ''}" aria-selected="${view === 'copy'}">复制昨天</button>
        </div>`;
        let body = '';
        if (view === 'templates') {
          const templates = state.mealTemplates;
          let listHTML;
          if (!templates.length) {
            listHTML = `<div class="tpl-empty"><strong>还没有常吃套餐</strong>在饮食页任意一餐点右上角「存套餐」，就能保存整餐为模板；下次在这里勾选食材、改量、确认入账。<br><button class="btn btn-secondary btn-small" type="button" data-drawer-tab="copy" style="margin-top:10px;">先去复制昨天一餐</button></div>`;
          } else {
            listHTML = `<div class="tpl-list">${templates.map(tpl => {
              const items = tpl.items.map(ref => resolveTemplateRef(ref)).filter(Boolean);
              const agg = aggregateItems(items);
              const kcalText = agg.kcal.missing > 0 ? '热量待补充' : `${fmtNum(agg.kcal.value, 0)} kcal`;
              const costText = agg.cost.missing > 0 ? `${costLabel(agg)} + ${agg.cost.missing} 项未计价` : `约 ${costLabel(agg)}`;
              return `<div class="tpl-card" data-template-id="${esc(tpl.id)}">
                <div class="tpl-top"><div><h3 class="tpl-name">${esc(tpl.name)}</h3><div class="tpl-stats">${tpl.items.length} 项 · ${kcalText} · ${costText}<br>蛋白 ${metricText(agg, 'protein', 1, true)} g · 碳水 ${metricText(agg, 'carbs', 1, true)} g · 脂肪 ${metricText(agg, 'fat', 1, true)} g</div></div></div>
                <div class="tpl-actions">
                  <button class="btn btn-primary btn-small" type="button" data-drawer-action="use-template" data-template-id="${esc(tpl.id)}">勾选并使用</button>
                  <button class="btn btn-secondary btn-small tpl-del" type="button" data-drawer-action="delete-template" data-template-id="${esc(tpl.id)}" aria-label="删除套餐${esc(tpl.name)}">${icon('trash', 16)}</button>
                </div>
              </div>`;
            }).join('')}</div>`;
          }
          body = `<div class="drawer-intro">套餐只是模板，不是已吃记录。预览按当前营养参考与本地单价计算；入账前可以勾选食材、微调数量和每份可食克重。点击确认会<b>替换所选餐并直接确认</b>，同一餐只写入一次，不会追加重复项。</div>${listHTML}`;
        } else if (view === 'copy') {
          const prevDate = addDays(targetDate, -1);
          const prevDay = state.meals[prevDate];
          body = `<div class="drawer-intro">从昨天（${shortDate(prevDate)}）<b>已确认</b>的同一餐开始，勾选食材、微调数量后确认入账。未确认的草稿不能当作昨天已吃记录复制。</div>
            <div class="copy-yesterday-grid">${MEALS.map(meal => {
              const src = prevDay && prevDay[meal.id];
              const ok = src && src.status === 'confirmed' && src.items.length > 0;
              const summary = ok ? `${src.items.length} 项 · 可复制` : (src && src.items.length ? '昨天未确认，不能复制' : '昨天没有记录');
              return `<button class="copy-meal-card" type="button" data-drawer-action="copy-meal" data-meal="${meal.id}"${ok ? '' : ' disabled'}><strong>复制昨天${meal.name}</strong><span>${summary}</span><span class="go">${ok ? '选择食材与用量 →' : ''}</span></button>`;
            }).join('')}</div>
            <p class="mini-note">复制昨天进入清单后，同样可以取消勾选某些食材、改量、改每份可食克重；确认后会替换并直接确认今日所选餐。</p>`;
        } else {
          body = prepViewHTML();
        }
        layer.panel.innerHTML = `${head}${tabs}<div class="modal-body">${body}</div>`;
      }

      async function applyEditor() {
        const checked = editor.working.filter(r => r.checked);
        if (!checked.length) { showToast('至少勾选一项食材再入账', 'error'); return; }
        const items = [];
        for (const row of checked) {
          const item = resolveTemplateRef(row.ref, { qty: row.qty, servingGrams: row.servingGrams });
          if (!item) { showToast('有食材已不可用，请取消勾选或返回重选', 'error'); return; }
          items.push(item);
        }
        const target = editor.targetMeal;
        const stored = state.meals[targetDate] && state.meals[targetDate][target];
        if (stored && stored.items.length) {
          const ok = await confirmDialog({
            title: `替换并确认${MEAL_MAP[target].name}？`,
            message: `将用这份${editor.mode === 'copy' ? '昨天的餐' : '套餐'}里勾选的 <strong>${items.length} 项</strong>，替换当前${MEAL_MAP[target].name}已有的 <strong>${stored.items.length} 项</strong>，并直接确认计入${shortDate(targetDate)}的合计。每个餐次只会写入一次，不会追加重复项。`,
            confirmText: '替换并确认入账', cancelText: '先不入账'
          });
          if (!ok) return;
        }
        const day = ensureMealDay(targetDate);
        day[target] = { status: 'confirmed', items };
        editor.applied[target] = true;
        persistState();
        renderApp();
        renderDrawer();
        showToast(`${MEAL_MAP[target].name}已入账 ${items.length} 项，并确认计入${shortDate(targetDate)}合计`);
      }

      async function applyPrepMeal(mealId) {
        const draft = state.mealPrepDrafts[targetDate];
        if (!draft) return;
        if (draft.applied[mealId]) { showToast(`${MEAL_MAP[mealId].name}已经入账过一次，不会重复写入`); return; }
        const rows = draft.items.filter(r => r.checked && r.mealId === mealId);
        if (!rows.length) { showToast(`备餐草稿里没有分配到${MEAL_MAP[mealId].name}的已勾选食材`, 'error'); return; }
        const items = [];
        for (const row of rows) {
          const item = resolvePrepRow(row);
          if (!item) { showToast(`「${row.name}」已不可用，请取消勾选或重新载入草稿`, 'error'); return; }
          items.push(item);
        }
        const stored = state.meals[targetDate] && state.meals[targetDate][mealId];
        if (stored && stored.items.length) {
          const ok = await confirmDialog({
            title: `确认${MEAL_MAP[mealId].name}入账？`,
            message: `将用备餐草稿里分配到${MEAL_MAP[mealId].name}的 <strong>${items.length} 项</strong>，替换当前${MEAL_MAP[mealId].name}已有的 <strong>${stored.items.length} 项</strong>，并直接确认计入${shortDate(targetDate)}合计。这份备餐草稿的${MEAL_MAP[mealId].name}只会入账这一次。`,
            confirmText: '替换并确认入账', cancelText: '先不入账'
          });
          if (!ok) return;
        }
        const day = ensureMealDay(targetDate);
        day[mealId] = { status: 'confirmed', items };
        draft.applied[mealId] = true;
        draft.updatedAt = Date.now();
        persistState();
        renderApp();
        renderDrawer();
        showToast(`${MEAL_MAP[mealId].name}已入账 ${items.length} 项并确认；本餐不会重复入账`);
      }

      layer.el.addEventListener('change', e => {
        if (view === 'editor' && editor) {
          const check = e.target.closest('[data-tpl-check]');
          if (check) { const idx = Number(check.dataset.tplCheck); if (editor.working[idx]) editor.working[idx].checked = check.checked; renderDrawer(); return; }
          const qtyEl = e.target.closest('[data-tpl-qty]');
          if (qtyEl) {
            const idx = Number(qtyEl.dataset.tplQty); const n = Number(qtyEl.value);
            if (!(Number.isFinite(n) && n > 0 && n <= 100000)) { showToast('数量请填写大于 0 且不超过 100000 的数字', 'error'); renderDrawer(); return; }
            editor.working[idx].qty = cleanNum(n, 3); renderDrawer(); return;
          }
          const servingEl = e.target.closest('[data-tpl-serving]');
          if (servingEl) {
            const idx = Number(servingEl.dataset.tplServing); const row = editor.working[idx]; const raw = servingEl.value.trim();
            const food = findFoodById(row.ref.foodId);
            if (raw === '') {
              if (resolvedServingForRef(row.ref) != null || (food && isFiniteNumber(food.servingGrams) && food.servingGrams > 0)) { showToast('每份可食克重需大于 0；不清楚可保留默认值', 'error'); renderDrawer(); return; }
              row.servingGrams = null; renderDrawer(); return;
            }
            const n = Number(raw);
            if (!(Number.isFinite(n) && n > 0 && n <= 100000)) { showToast('每份可食克重请填写大于 0 的数字', 'error'); renderDrawer(); return; }
            row.servingGrams = cleanNum(n, 3); renderDrawer(); return;
          }
          return;
        }
        if (view === 'prep') {
          const draft = state.mealPrepDrafts[targetDate];
          if (!draft) return;
          const check = e.target.closest('[data-prep-check]');
          if (check) { const idx = Number(check.dataset.prepCheck); if (draft.items[idx]) draft.items[idx].checked = check.checked; draft.updatedAt = Date.now(); persistState(); renderApp(); renderDrawer(); return; }
          const mealSel = e.target.closest('[data-prep-meal]');
          if (mealSel) { const idx = Number(mealSel.dataset.prepMeal); if (draft.items[idx]) draft.items[idx].mealId = mealSel.value; draft.updatedAt = Date.now(); persistState(); renderApp(); renderDrawer(); return; }
          const qtyEl = e.target.closest('[data-prep-qty]');
          if (qtyEl) {
            const idx = Number(qtyEl.dataset.prepQty); const n = Number(qtyEl.value);
            if (!(Number.isFinite(n) && n > 0 && n <= 100000)) { showToast('备餐数量请填写大于 0 且不超过 100000 的数字', 'error'); renderDrawer(); return; }
            draft.items[idx].qty = cleanNum(n, 3); draft.updatedAt = Date.now(); persistState(); renderApp(); renderDrawer(); return;
          }
          const servingEl = e.target.closest('[data-prep-serving]');
          if (servingEl) {
            const idx = Number(servingEl.dataset.prepServing); const row = draft.items[idx]; const raw = servingEl.value.trim();
            const food = findFoodById(row.foodId);
            if (raw === '') {
              if (food && isFiniteNumber(food.servingGrams) && food.servingGrams > 0) { showToast('每份可食克重需大于 0；不清楚可保留默认值', 'error'); renderDrawer(); return; }
              row.servingGrams = null; draft.updatedAt = Date.now(); persistState(); renderApp(); renderDrawer(); return;
            }
            const n = Number(raw);
            if (!(Number.isFinite(n) && n > 0 && n <= 100000)) { showToast('每份可食克重请填写大于 0 的数字', 'error'); renderDrawer(); return; }
            row.servingGrams = cleanNum(n, 3); draft.updatedAt = Date.now(); persistState(); renderApp(); renderDrawer(); return;
          }
        }
      });

      layer.el.addEventListener('click', async e => {
        const tab = e.target.closest('[data-drawer-tab]');
        if (tab) { view = tab.dataset.drawerTab; editor = null; renderDrawer(); return; }
        const editorMeal = e.target.closest('[data-editor-meal]');
        if (editorMeal && view === 'editor' && editor) {
          if (editorMeal.disabled) return;
          editor.targetMeal = editorMeal.dataset.editorMeal;
          renderDrawer();
          return;
        }
        const btn = e.target.closest('[data-drawer-action]');
        if (!btn || btn.disabled || busy) return;
        const action = btn.dataset.drawerAction;
        if (action === 'use-template') {
          const tpl = state.mealTemplates.find(t => t.id === btn.dataset.templateId);
          if (tpl) openTemplateEditor(tpl);
          return;
        }
        if (action === 'delete-template') {
          const tpl = state.mealTemplates.find(t => t.id === btn.dataset.templateId);
          if (!tpl) return;
          busy = true;
          const ok = await confirmDialog({ title: `删除套餐「${tpl.name}」？`, message: '只删除这份常吃套餐模板，不会改动已经保存或已入账的任何餐次。', confirmText: '删除套餐', cancelText: '保留', danger: true });
          busy = false;
          if (!ok) return;
          const idx = state.mealTemplates.findIndex(t => t.id === tpl.id);
          if (idx >= 0) state.mealTemplates.splice(idx, 1);
          persistState();
          renderDrawer();
          showToast('已删除常吃套餐，历史餐次不受影响');
          return;
        }
        if (action === 'copy-meal') { openCopyEditor(btn.dataset.meal); return; }
        if (action === 'editor-back') { const back = editor ? editor.returnView : 'templates'; editor = null; view = back; renderDrawer(); return; }
        if (action === 'editor-apply') {
          if (!editor || editor.applied[editor.targetMeal]) return;
          busy = true;
          try { await applyEditor(); } finally { busy = false; }
          return;
        }
        if (action === 'load-prep') {
          state.mealPrepDrafts[targetDate] = createStarterPrepDraft();
          persistState();
          renderApp();
          renderDrawer();
          showToast('已载入全天备餐草稿；只是计划，确认某餐后才入账');
          return;
        }
        if (action === 'reset-prep') {
          busy = true;
          const ok = await confirmDialog({ title: '重置为示例备餐草稿？', message: '当前备餐草稿的勾选、改量、分餐与已入账标记会清空，恢复为示例食材和米饭早/午/晚分配。已经计入日记的餐次不会被撤回。', confirmText: '重置草稿', cancelText: '保留当前草稿' });
          busy = false;
          if (!ok) return;
          state.mealPrepDrafts[targetDate] = createStarterPrepDraft();
          persistState();
          renderApp();
          renderDrawer();
          showToast('备餐草稿已重置为示例；已入账餐次保持不变');
          return;
        }
        if (action === 'clear-prep') {
          busy = true;
          const ok = await confirmDialog({ title: '清除备餐草稿？', message: '只清除这一天的备餐计划，已经确认入账的餐次会继续保留在日记里。', confirmText: '清除草稿', cancelText: '保留', danger: true });
          busy = false;
          if (!ok) return;
          delete state.mealPrepDrafts[targetDate];
          persistState();
          renderDrawer();
          showToast('已清除备餐草稿，已入账餐次不受影响');
          return;
        }
        if (action === 'apply-prep') {
          busy = true;
          try { await applyPrepMeal(btn.dataset.meal); } finally { busy = false; }
        }
      });

      renderDrawer();
    }

    function potDirectFoods() {
      const foods = [...state.customFoods, ...BUILTIN_FOODS.map(applyFoodOverride)];
      const preferred = ['b-rice-cooked', 'b-chicken-cooked', 'b-bun'];
      const seen = new Set();
      const out = [];
      for (const id of preferred) {
        const f = getCoreFood(id);
        if (f && f.basis === '100g') { out.push(f); seen.add(f.id); }
      }
      for (const f of foods) {
        if (seen.has(f.id) || f.basis !== '100g') continue;
        const text = `${f.name} ${f.state || ''}`;
        if (/熟|即食|卤|烤|蒸|包装/.test(text)) { out.push(f); seen.add(f.id); }
      }
      return out;
    }

    function pickFoodForPot({ excludeIds = [] } = {}) {
      return new Promise(resolve => {
        let settled = false;
        let query = '';
        let layer;
        const all = allFoods().filter(f => !excludeIds.includes(f.id));
        layer = openLayer({
          className: 'modal-tall',
          label: '添加食材、调料或油',
          html: `${modalHeaderHTML('添加食材 / 调料 / 油', '按可食重量加入生食材、调料和用油；同一种食材只加一行')}
            <div class="food-search-bar"><div class="search-box">${icon('search', 18)}<input id="potFoodSearch" type="search" autocomplete="off" placeholder="搜索，如 生大米、鸡胸肉、食用油、盐…" aria-label="搜索食材" autofocus></div></div>
            <div class="modal-body food-body"><div class="food-list" id="potFoodList"></div></div>`,
          onClose: result => { if (!settled) { settled = true; resolve(result || null); } }
        });
        function renderList() {
          const host = layer.el.querySelector('#potFoodList');
          if (!host) return;
          const q = normalizeSearch(query);
          const list = all.filter(f => !q || [f.name, ...foodAliases(f)].some(s => String(s).toLowerCase().includes(q)));
          if (!list.length) { host.innerHTML = '<div class="food-empty"><strong>没有找到匹配的食材</strong>可以换个关键词，或先到食物库新建自定义食物。</div>'; return; }
          host.innerHTML = list.map(food => `<div class="food-row">
            <button class="food-main" type="button" data-pot-food-pick="${esc(food.id)}">
              <span class="food-info"><span class="food-name-line"><span class="food-name">${esc(food.name)}</span>${foodTagsHTML(food)}</span><span class="food-sub">${esc(foodSummaryLine(food))}</span></span>
              <span class="food-plus">${icon('plus', 18)}</span>
            </button>
          </div>`).join('');
        }
        layer.el.addEventListener('input', e => { if (e.target.id === 'potFoodSearch') { query = e.target.value; renderList(); } });
        layer.el.addEventListener('click', e => {
          const btn = e.target.closest('[data-pot-food-pick]');
          if (!btn) return;
          settled = true;
          const id = btn.dataset.potFoodPick;
          closeLayer(layer, id);
          resolve(id);
        });
        renderList();
      });
    }

    function openPotFlow({ date = selectedDate, meal = preferredMealForNow() } = {}) {
      const targetDate = isValidDateStr(date) && date <= todayStr() ? date : todayStr();
      let mode = 'pot';
      let mealId = MEAL_MAP[meal] ? meal : preferredMealForNow();
      let potName = '';
      let potRows = [];
      let potCookedNet = null;
      let potEaten = null;
      let cookedFoodId = 'b-rice-cooked';
      let cookedGrams = null;
      let busy = false;

      const layer = openLayer({ className: 'modal-tall', label: '一锅分餐', html: '' });

      function computePotData() {
        const rowsInfo = potRows.map((row, idx) => {
          const food = findFoodById(row.foodId);
          if (!food) return { idx, row, food: null, valid: false, error: '食材已不存在，请移除这一行。' };
          const grams = Number(row.grams);
          let error = '';
          if (!(Number.isFinite(grams) && grams > 0 && grams <= 1000000)) error = '可食重量需大于 0';
          let qty = null;
          if (!error) {
            if (food.basis === '100g') qty = cleanNum(grams, 3);
            else if (food.basis === '100ml') error = '每 100 ml 无法直接按克重折算（缺换算比例）';
            else if (isCountBasis(food.basis)) {
              if (!(isFiniteNumber(food.servingGrams) && food.servingGrams > 0)) error = `每${food.basis}可食克重待补充，无法按克重折算`;
              else qty = cleanNum(grams / food.servingGrams, 4);
            } else error = '计量口径无法按克重折算';
          }
          if (error) return { idx, row, food, grams: Number.isFinite(grams) ? grams : null, valid: false, error };
          const item = isCountBasis(food.basis)
            ? makeItemFromFood(food, qty, { servingGrams: food.servingGrams })
            : makeItemFromFood(food, qty);
          const calc = item ? calculateItemLike(item) : null;
          if (!calc) return { idx, row, food, grams, valid: false, error: '无法计算这一行' };
          return { idx, row, food, grams, qty, item, calc, valid: true, error: '' };
        });
        const rowsOk = rowsInfo.length > 0 && rowsInfo.every(r => r.valid);
        const net = potCookedNet == null ? NaN : Number(potCookedNet);
        const eaten = potEaten == null ? NaN : Number(potEaten);
        const netValid = Number.isFinite(net) && net > 0 && net <= 1000000;
        const eatenValid = Number.isFinite(eaten) && eaten > 0 && eaten <= 1000000;
        const over = netValid && eatenValid && eaten > net + 1e-9;
        let batchTotals = null;
        let batchCost = null;
        let needPriceCount = 0;
        let ratio = null;
        if (rowsOk) {
          batchTotals = {};
          for (const key of NUTRIENT_KEYS) {
            if (rowsInfo.some(r => r.calc[key] == null)) batchTotals[key] = null;
            else batchTotals[key] = cleanNum(rowsInfo.reduce((sum, r) => sum + r.calc[key], 0), 3);
          }
          needPriceCount = rowsInfo.filter(r => r.calc.cost == null).length;
          batchCost = needPriceCount === 0 ? cleanNum(rowsInfo.reduce((sum, r) => sum + r.calc.cost, 0), 4) : null;
          if (netValid && eatenValid && !over) ratio = eaten / net;
        }
        return { rowsInfo, rowsOk, net, netValid, eaten, eatenValid, over, batchTotals, batchCost, needPriceCount, ratio, canAdd: rowsOk && netValid && eatenValid && !over };
      }

      function potResultHTML(data) {
        if (!data.rowsOk) return `<div class="pot-warning">先添加食材、调料或用油，并把每行可食重量填成大于 0 的数字；每 100 ml 计量的液体不能直接按克重折算。</div>`;
        if (!data.netValid) return `<div class="pot-warning">整锅做熟后的净重必须大于 0 g，才能按比例分摊。</div>`;
        if (!data.eatenValid) return `<div class="pot-warning">请填写这次吃的熟重大于 0 g。</div>`;
        if (data.over) return `<div class="pot-warning">这次吃的熟重 ${fmtNum(data.eaten, 1)} g 超过整锅熟重 ${fmtNum(data.net, 1)} g，请检查；调整前不会生成分摊记录。</div>`;
        const per100 = {};
        const portion = {};
        for (const key of NUTRIENT_KEYS) {
          if (data.batchTotals[key] == null) { per100[key] = null; portion[key] = null; }
          else { per100[key] = data.batchTotals[key] / data.net * 100; portion[key] = data.batchTotals[key] * data.ratio; }
        }
        const portionCost = data.batchCost == null ? null : data.batchCost * data.ratio;
        const allocs = data.rowsInfo.map(r => ({
          foodId: r.food.id, name: r.food.name, grams: cleanNum(r.grams * data.ratio, 2),
          cost: r.calc.cost == null ? null : cleanNum(r.calc.cost * data.ratio, 4)
        }));
        const kcalHTML = portion.kcal == null ? '热量待补充' : `${fmtNum(portion.kcal, 0)}<small>kcal</small>`;
        const costHTML = portionCost == null
          ? `<div class="pot-result-cost unpriced"><small>本次成本 · 未计价</small>整锅有 ${data.needPriceCount} 项缺价或缺换算</div>`
          : `<div class="pot-result-cost"><small>本次成本 · 约</small>¥${fmtNum(portionCost, 2, 2)}</div>`;
        const macros = [['蛋白', portion.protein, 'g'], ['碳水', portion.carbs, 'g'], ['脂肪', portion.fat, 'g'], ['蔬菜', portion.veg, 'g']].map(([label, v, u]) => `<span>${label} <b>${v == null ? '待补充' : `${fmtNum(v, 1)} ${u}`}</b></span>`).join('');
        const remaining = cleanNum(data.net - data.eaten, 2);
        const remainingText = remaining <= 1e-9 ? '刚好分完' : `剩余 <strong>${fmtNum(remaining, 1)} g</strong><span>按本次 ${fmtNum(data.eaten, 1)} g 为 1 份，约 ${fmtNum(remaining / data.eaten, 1)} 份</span>`;
        return `<div class="pot-result" data-pot-result>
          <div class="pot-result-top"><div class="pot-result-kcal${portion.kcal == null ? ' pending' : ''}">${kcalHTML}</div>${costHTML}</div>
          <div class="pot-result-macros">${macros}</div>
          <p class="pot-result-note">按本次熟重占整锅熟重的 ${fmtNum(data.ratio * 100, 1)}% 分摊营养与成本 · 均匀混合估算，不代表每一勺成分完全一致。</p>
        </div>
        <div class="pot-remain">${remainingText}</div>
        <div class="pot-breakdown"><strong>本次折合的生料 / 调料（均匀混合估算）</strong><ul>${allocs.map(a => `<li><span>${esc(a.name)} <b>${fmtNum(a.grams, 1)} g</b></span><span>${a.cost == null ? '未计价' : `约 ¥${fmtNum(a.cost, 2, 2)}`}</span></li>`).join('')}</ul></div>
        <p class="mini-note" style="margin:-4px 1px 10px;">生成的是一条按熟重分摊的「一锅分餐」草稿，不会把上面的生料、调料和成品分别再入账，避免重复。${portionCost == null ? ' 整锅有食材未计价，因此本次成本也标为未计价。' : ''}</p>`;
      }

      function potPanelHTML() {
        const data = computePotData();
        const rowsHTML = data.rowsInfo.length ? data.rowsInfo.map(ri => {
          let meta = '';
          if (!ri.valid) meta = `<div class="pot-row-meta warn">${esc(ri.error)}</div>`;
          else {
            const kcalText = ri.calc.kcal == null ? '热量待补充' : `${fmtNum(ri.calc.kcal, 0)} kcal`;
            const costText = ri.calc.cost == null ? `未计价 · ${priceReasonText(ri.calc.costInfo)}` : `约 ¥${fmtNum(ri.calc.cost, 2, 2)}`;
            const servingNote = ri.food.basis === '100g' ? '' : `（按每${ri.food.basis === '100ml' ? '100 ml' : BASIS_INFO[ri.food.basis].unit}可食 ${plainNum(ri.food.servingGrams, 1)} g 折算）`;
            meta = `<div class="pot-row-meta">可食 ${fmtNum(ri.grams, 1)} g${servingNote} · ${kcalText} · ${costText}</div>`;
          }
          return `<div class="pot-row" data-pot-row="${ri.idx}">
            <span class="pot-row-name">${esc(ri.food ? ri.food.name : '未知食材')}</span>
            <input class="pot-grams" type="number" inputmode="decimal" step="any" min="0" data-pot-grams="${ri.idx}" value="${Number.isFinite(Number(ri.row.grams)) ? plainNum(ri.row.grams, 2) : ''}" placeholder="可食克重" aria-label="${esc(ri.food ? ri.food.name : '食材')}可食重量，单位克">
            <span class="pot-unit">g</span>
            <button class="pot-row-remove" type="button" data-pot-action="remove-row" data-pot-row="${ri.idx}" aria-label="移除${esc(ri.food ? ri.food.name : '这一行')}">${icon('close', 15)}</button>
            ${meta}
          </div>`;
        }).join('') : '<div class="prep-empty" style="margin-bottom:8px;"><strong>还没有食材</strong>点击下方按钮，把每种生食材、调料和用油按行加入，并填可食重量。</div>';
        return `<div class="modal-body">
          <div class="field-label"><span>记入哪一餐</span><span class="field-aside">${shortDate(targetDate)} · 生成草稿后仍需确认本餐</span></div>
          <div class="editor-meals" role="group" aria-label="选择入账餐次">
            ${MEALS.map(m => `<button class="editor-meal-btn${m.id === mealId ? ' active' : ''}" type="button" data-pot-meal="${m.id}" aria-pressed="${m.id === mealId}">${m.name}</button>`).join('')}
          </div>
          <div class="drawer-intro">整锅分摊：把每种生食材、调料和用油的可食重量、整锅做熟后的净重、这次吃的熟重填好。按 <b>所吃熟重 ÷ 整锅熟重</b> 分摊整锅营养与成本，结果标明<b>均匀混合估算</b>。这里只生成一条分摊草稿，不会把生料和成品分别入账。</div>
          <div class="field">
            <label for="potName">这一锅叫什么 <span class="field-aside">选填 · 显示在记录里</span></label>
            <input class="input" id="potName" type="text" maxlength="40" autocomplete="off" value="${esc(potName)}" placeholder="如：鸡胸肉焖饭（默认：一锅分餐）">
          </div>
          <div class="field-label"><span>食材、调料与用油</span><span class="field-aside">可食重量（g）</span></div>
          <div class="pot-rows">${rowsHTML}</div>
          <button class="btn btn-secondary btn-block pot-add-btn" type="button" data-pot-action="add-row">${icon('plus', 16)}添加生食材 / 调料 / 油</button>
          <div class="pot-numbers">
            <div class="field">
              <label for="potCookedNet">整锅做熟后净重 <span class="field-aside">g</span></label>
              <div class="input-unit"><input id="potCookedNet" type="number" inputmode="decimal" step="any" min="0" value="${potCookedNet == null || !Number.isFinite(Number(potCookedNet)) ? '' : plainNum(potCookedNet, 2)}" placeholder="必须大于 0"><span>g</span></div>
            </div>
            <div class="field">
              <label for="potEaten">这次吃的熟重 <span class="field-aside">g</span></label>
              <div class="input-unit"><input id="potEaten" type="number" inputmode="decimal" step="any" min="0" value="${potEaten == null || !Number.isFinite(Number(potEaten)) ? '' : plainNum(potEaten, 2)}" placeholder="实际盛出的熟重"><span>g</span></div>
            </div>
          </div>
          ${potResultHTML(data)}
          <div class="form-error" id="potError" role="alert" hidden></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" type="button" data-pot-action="cancel">取消</button>
          <button class="btn btn-primary btn-grow" type="button" data-pot-action="add"${data.canAdd ? '' : ' disabled'}>加入${MEAL_MAP[mealId].name}草稿</button>
        </div>`;
      }

      function directData() {
        const food = findFoodById(cookedFoodId);
        const grams = cookedGrams == null ? NaN : Number(cookedGrams);
        const valid = !!(food && food.basis === '100g' && Number.isFinite(grams) && grams > 0 && grams <= 100000);
        const item = valid ? makeItemFromFood(food, grams) : null;
        const calc = item ? calculateItemLike(item) : null;
        return { food, grams, valid, item, calc };
      }

      function directPanelHTML() {
        const foods = potDirectFoods();
        if (!foods.some(f => f.id === cookedFoodId)) cookedFoodId = foods.length ? foods[0].id : 'b-rice-cooked';
        const d = directData();
        let result = `<div class="pot-warning">选择熟饭或熟食条目，并填写实际盛出的熟重大于 0 g。</div>`;
        if (d.valid) {
          const c = d.calc;
          const kcalHTML = c.kcal == null ? '热量待补充' : `${fmtNum(c.kcal, 0)}<small>kcal</small>`;
          const costHTML = c.cost == null
            ? `<div class="pot-result-cost unpriced"><small>本项成本 · 未计价</small>${esc(priceReasonText(c.costInfo))}</div>`
            : `<div class="pot-result-cost"><small>本项成本 · 约</small>¥${fmtNum(c.cost, 2, 2)}</div>`;
          const macros = [['蛋白', c.protein], ['碳水', c.carbs], ['脂肪', c.fat], ['蔬菜', c.veg]].map(([label, v]) => `<span>${label} <b>${v == null ? '待补充' : `${fmtNum(v, 1)} g`}</b></span>`).join('');
          result = `<div class="pot-result" data-pot-result>
            <div class="pot-result-top"><div class="pot-result-kcal${c.kcal == null ? ' pending' : ''}">${kcalHTML}</div>${costHTML}</div>
            <div class="pot-result-macros">${macros}</div>
            <p class="pot-result-note">直接称熟饭：只记这一项熟食 ${fmtNum(d.grams, 1)} g，不再按生米或整锅比例重复折算。</p>
          </div>`;
        }
        return `<div class="modal-body">
          <div class="field-label"><span>记入哪一餐</span><span class="field-aside">${shortDate(targetDate)} · 生成草稿后仍需确认本餐</span></div>
          <div class="editor-meals" role="group" aria-label="选择入账餐次">
            ${MEALS.map(m => `<button class="editor-meal-btn${m.id === mealId ? ' active' : ''}" type="button" data-pot-meal="${m.id}" aria-pressed="${m.id === mealId}">${m.name}</button>`).join('')}
          </div>
          <div class="drawer-intro">厨房秤直接称熟饭：只选一个<b>熟饭/熟食条目</b>，填实际熟重后单独入账。本方式不读取整锅分摊里的任何生料，也不会同时写生米和熟饭；与「整锅分摊」互斥。</div>
          <div class="pot-direct-card">
            <div class="field">
              <label for="potCookedFood">选择熟饭或熟食条目 <span class="field-aside">按每 100 g 熟重记录</span></label>
              <select class="input" id="potCookedFood">
                ${foods.map(f => `<option value="${esc(f.id)}"${f.id === cookedFoodId ? ' selected' : ''}>${esc(f.name)}${f.state ? ` · ${esc(f.state)}` : ''}${f.overridden ? ' · 已本地修改' : ''}</option>`).join('')}
              </select>
              <p class="field-help">例如「熟米饭」按实际熟重直接记录；本方式不会假设熟饭与生米等重。需要自定义熟食可先在食物库新建，或到食物库编辑参考。</p>
            </div>
            <div class="field">
              <label for="potCookedGrams">实际盛出的熟重 <span class="field-aside">g</span></label>
              <div class="input-unit"><input id="potCookedGrams" type="number" inputmode="decimal" step="any" min="0" value="${cookedGrams == null || !Number.isFinite(Number(cookedGrams)) ? '' : plainNum(cookedGrams, 2)}" placeholder="如 250"><span>g</span></div>
            </div>
          </div>
          ${result}
          <div class="form-error" id="potError" role="alert" hidden></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" type="button" data-pot-action="cancel">取消</button>
          <button class="btn btn-primary btn-grow" type="button" data-pot-action="add"${d.valid ? '' : ' disabled'}>加入${MEAL_MAP[mealId].name}草稿</button>
        </div>`;
      }

      function renderPotPanel() {
        layer.panel.innerHTML = `${modalHeaderHTML('一锅分餐', '生料整锅按熟重比例分摊，或直接称熟饭单独记录；两种方式互斥')}
          <div class="pot-mode-tabs" role="tablist" aria-label="分餐方式">
            <button type="button" role="tab" data-pot-mode="pot" class="${mode === 'pot' ? 'active' : ''}" aria-selected="${mode === 'pot'}">整锅分摊（生料）</button>
            <button type="button" role="tab" data-pot-mode="cooked" class="${mode === 'cooked' ? 'active' : ''}" aria-selected="${mode === 'cooked'}">直接称熟饭</button>
          </div>
          ${mode === 'pot' ? potPanelHTML() : directPanelHTML()}`;
      }

      layer.el.addEventListener('input', e => {
        if (e.target.id === 'potName') potName = e.target.value;
      });

      layer.el.addEventListener('change', async e => {
        const t = e.target;
        const tab = t.closest('[data-pot-mode]');
        if (tab) return;
        if (t.matches('[data-pot-grams]')) {
          const idx = Number(t.dataset.potGrams);
          if (potRows[idx]) {
            const raw = t.value.trim();
            potRows[idx].grams = raw === '' ? NaN : Number(raw);
          }
          renderPotPanel();
          return;
        }
        if (t.id === 'potCookedNet') { const raw = t.value.trim(); potCookedNet = raw === '' ? null : Number(raw); renderPotPanel(); return; }
        if (t.id === 'potEaten') { const raw = t.value.trim(); potEaten = raw === '' ? null : Number(raw); renderPotPanel(); return; }
        if (t.id === 'potCookedFood') { cookedFoodId = t.value; renderPotPanel(); return; }
        if (t.id === 'potCookedGrams') { const raw = t.value.trim(); cookedGrams = raw === '' ? null : Number(raw); renderPotPanel(); return; }
      });

      layer.el.addEventListener('click', async e => {
        const modeBtn = e.target.closest('[data-pot-mode]');
        if (modeBtn && modeBtn.dataset.potMode !== mode) {
          mode = modeBtn.dataset.potMode;
          potName = (layer.el.querySelector('#potName') && layer.el.querySelector('#potName').value) || potName;
          renderPotPanel();
          return;
        }
        const mealBtn = e.target.closest('[data-pot-meal]');
        if (mealBtn) {
          mealId = mealBtn.dataset.potMeal;
          potName = (layer.el.querySelector('#potName') && layer.el.querySelector('#potName').value) || potName;
          renderPotPanel();
          return;
        }
        const btn = e.target.closest('[data-pot-action]');
        if (!btn || btn.disabled || busy) return;
        const action = btn.dataset.potAction;
        if (action === 'cancel') { closeLayer(layer); return; }
        if (action === 'remove-row') {
          const idx = Number(btn.dataset.potRow);
          potRows.splice(idx, 1);
          potName = (layer.el.querySelector('#potName') && layer.el.querySelector('#potName').value) || potName;
          renderPotPanel();
          return;
        }
        if (action === 'add-row') {
          potName = (layer.el.querySelector('#potName') && layer.el.querySelector('#potName').value) || potName;
          const exclude = potRows.map(r => r.foodId);
          const picked = await pickFoodForPot({ excludeIds: exclude });
          if (!picked) return;
          if (potRows.some(r => r.foodId === picked)) return;
          potRows.push({ foodId: picked, grams: 100 });
          renderPotPanel();
          return;
        }
        if (action === 'add') {
          if (mode === 'pot') {
            const data = computePotData();
            const errEl = layer.el.querySelector('#potError');
            if (!data.canAdd) {
              if (errEl) { errEl.textContent = '请先检查：整锅熟重和本次熟重都须大于 0，本次不能超过整锅，且每行食材重量与换算有效。'; errEl.hidden = false; errEl.scrollIntoView({ block: 'nearest' }); }
              return;
            }
            busy = true;
            const per100 = {};
            for (const key of NUTRIENT_KEYS) per100[key] = data.batchTotals[key] == null ? null : data.batchTotals[key] / data.net * 100;
            const allocs = data.rowsInfo.map(r => ({
              name: r.food.name, grams: cleanNum(r.grams * data.ratio, 2), cost: r.calc.cost == null ? null : cleanNum(r.calc.cost * data.ratio, 4)
            }));
            const dishName = potName.trim() || '一锅分餐';
            const item = {
              id: uid('pot'), foodId: uid('potdish'), name: dishName.slice(0, 60), qty: cleanNum(data.eaten, 3), unit: 'g', basis: '100g',
              state: '均匀混合估算', estimated: true,
              kcal: per100.kcal, protein: per100.protein, carbs: per100.carbs, fat: per100.fat, veg: per100.veg,
              price: null, pricing: data.batchCost == null ? null : { mode: 'per100g', amount: cleanNum(data.batchCost / data.net * 100, 4), packNet: null, packUnit: '' },
              servingGrams: null, refServingGrams: null, kind: 'pot',
              potInfo: { cookedNetG: cleanNum(data.net, 2), eatenG: cleanNum(data.eaten, 2), batchCost: data.batchCost == null ? null : cleanNum(data.batchCost, 4), rawAllocations: allocs }
            };
            const day = ensureMealDay(targetDate);
            day[mealId].items.push(item);
            day[mealId].status = 'draft';
            persistState();
            closeLayer(layer, 'added');
            renderApp();
            showToast(`已把 ${fmtNum(data.eaten, 1)} g 分餐加入${MEAL_MAP[mealId].name}草稿，确认本餐后才计入；未重复添加生料`);
            return;
          }
          const d = directData();
          const errEl = layer.el.querySelector('#potError');
          if (!d.valid) {
            if (errEl) { errEl.textContent = '请选择按每 100 g 记录的熟食条目，并填写大于 0 的实际熟重。'; errEl.hidden = false; errEl.scrollIntoView({ block: 'nearest' }); }
            return;
          }
          busy = true;
          const day = ensureMealDay(targetDate);
          day[mealId].items.push(d.item);
          day[mealId].status = 'draft';
          persistState();
          closeLayer(layer, 'added');
          renderApp();
          showToast(`已把${d.food.name} ${fmtNum(d.grams, 1)} g 加入${MEAL_MAP[mealId].name}草稿，确认本餐后才计入；未同时添加生料`);
        }
      });

      renderPotPanel();
    }


    /* =========================================================
       Workout choice + strength logger
       ========================================================= */
    function openWorkoutChoice({ date = selectedDate } = {}) {
      const planDay = getPlanDay(date);
      const layer = openLayer({
        label: '记录训练',
        html: `${modalHeaderHTML('记录训练', `${esc(dateBarLabel(date))} · 选一种实际完成的训练`)}
          <div class="modal-body">
            <div class="picker-list">
              <button class="picker-item" type="button" data-workout-choice="strength">
                <span><strong>力量训练</strong><small>${planDay.type === 'strength' ? `带入当天计划 ${planDay.exercises.length} 个动作与组数，可增删；实际值留空待填。` : '从常用动作开始，逐组填实际次数或秒数，负重选填。'}</small></span>
                ${icon('chevron-right', 18)}
              </button>
              <button class="picker-item" type="button" data-workout-choice="run">
                <span><strong>跑步</strong><small>${planDay.type === 'run' && planDay.plannedKm != null ? `当天计划 ${fmtNum(planDay.plannedKm, 2)} km，仅作提示；填写实际公里数和用时。` : '填写实际公里数和用时，自动换算每公里配速。'}</small></span>
                ${icon('chevron-right', 18)}
              </button>
            </div>
            <p class="mini-note">保存后才会出现在当日记录里；计划本身不计入完成，也不会改变饮食目标。</p>
          </div>
          <div class="modal-footer"><button class="btn btn-ghost btn-block" type="button" data-modal-close>取消</button></div>`
      });
      layer.el.addEventListener('click', e => {
        const btn = e.target.closest('[data-workout-choice]');
        if (!btn) return;
        const choice = btn.dataset.workoutChoice;
        closeLayer(layer, choice);
        if (choice === 'strength') startStrengthSession(date);
        else openRunLogger({ date });
      });
    }

    function logCutoffKeyAt(date, timestamp) {
      return `${date}~${String(timestamp).padStart(16, '0')}~~~~~~`;
    }

    function defaultStrengthSetModel() {
      return { value: '', left: '', right: '', load: '', rir: '', done: false, completedAt: null };
    }

    function draftExerciseFromPlan(ex) {
      const preset = EXERCISES[ex.exerciseId];
      const plannedSets = clamp(isInteger(ex.sets) ? ex.sets : 3, 1, 30);
      const setsMax = isInteger(ex.setsMax) && ex.setsMax >= plannedSets ? Math.min(ex.setsMax, 30) : plannedSets;
      const targetMin = isInteger(ex.targetMin) ? ex.targetMin : (isInteger(ex.target) ? ex.target : null);
      const targetMax = isInteger(ex.targetMax) ? ex.targetMax : targetMin;
      return {
        exerciseId: ex.exerciseId,
        variant: DEFAULT_VARIANT,
        plannedSets,
        setsMax,
        targetMin,
        targetMax,
        sets: Array.from({ length: plannedSets }, () => defaultStrengthSetModel())
      };
    }

    function createStrengthDraft(date) {
      const planDay = getPlanDay(date);
      const source = planDay.type === 'strength' && planDay.exercises && planDay.exercises.length ? planDay.exercises : HOME_STRENGTH_EXERCISES;
      const exercises = source.map(draftExerciseFromPlan);
      const now = Date.now();
      return {
        date, startedAt: now, updatedAt: now,
        activeExerciseId: exercises.length ? exercises[0].exerciseId : null,
        restStartedAt: null, restEndsAt: null, restTotalSec: DEFAULT_REST_SEC,
        exercises
      };
    }

    function createStrengthEditModel(log) {
      const unit = weightUnit();
      return {
        exercises: log.exercises.map(ex => {
          const preset = EXERCISES[ex.exerciseId];
          return {
            exerciseId: ex.exerciseId,
            variant: exerciseVariant(ex),
            plannedSets: ex.sets.length,
            setsMax: ex.sets.length,
            targetMin: null,
            targetMax: null,
            sets: ex.sets.map(s => {
              const sides = isSideSet(s);
              const legacyBoth = preset.id === 'lunge' && !sides && isFiniteNumber(s.value);
              return {
                value: preset.id === 'lunge' ? '' : String(s.value ?? ''),
                left: sides ? String(s.left) : (legacyBoth ? String(s.value) : ''),
                right: sides ? String(s.right) : (legacyBoth ? String(s.value) : ''),
                load: s.loadKg != null && s.loadKg > 0 ? formatWeightInput(s.loadKg, unit) : '',
                rir: s.rir != null ? String(s.rir) : '',
                done: false, completedAt: null
              };
            })
          };
        })
      };
    }

    function parseStrictIntInput(raw, min, max) {
      const s = String(raw == null ? '' : raw).trim();
      if (!/^\d+$/.test(s)) return null;
      const n = Number(s);
      if (!Number.isSafeInteger(n) || n < min || n > max) return null;
      return n;
    }

    function parseStrengthSetForLog(exModel, setModel, setIndex, unit = weightUnit()) {
      const preset = EXERCISES[exModel.exerciseId];
      const out = {};
      if (preset.id === 'lunge') {
        const left = parseStrictIntInput(setModel.left, 1, 100000);
        const right = parseStrictIntInput(setModel.right, 1, 100000);
        if (left == null || right == null) {
          return { ok: false, error: `第 ${setIndex + 1} 组：左腿和右腿次数都要填写为 1–100000 的整数；一组必须同时记录两侧。` };
        }
        out.left = left;
        out.right = right;
      } else {
        const maxVal = preset.metric === 'sec' ? 86400 : 100000;
        const value = parseStrictIntInput(setModel.value, 1, maxVal);
        if (value == null) {
          return { ok: false, error: `第 ${setIndex + 1} 组：${preset.metric === 'sec' ? '秒数' : '次数'}请填写 1–${maxVal} 的整数。` };
        }
        out.value = value;
      }
      let loadKg = null;
      const loadRaw = String(setModel.load == null ? '' : setModel.load).trim();
      if (loadRaw !== '') {
        const loadVal = Number(loadRaw);
        const maxLoad = unit === 'jin' ? 1000 : 500;
        if (!Number.isFinite(loadVal) || loadVal < 0 || loadVal > maxLoad) {
          return { ok: false, error: `第 ${setIndex + 1} 组：负重请填 0–${maxLoad} ${weightUnitLabel(unit)}，或留空表示自重。` };
        }
        if (loadVal > 0) loadKg = cleanNum(displayToKg(loadVal, unit), 3);
      }
      out.loadKg = loadKg;
      const rirRaw = String(setModel.rir == null ? '' : setModel.rir).trim();
      if (rirRaw !== '') {
        const rir = parseStrictIntInput(rirRaw, 0, 50);
        if (rir == null) return { ok: false, error: `第 ${setIndex + 1} 组：剩余可做次数请填 0–50 的整数，或留空。` };
        out.rir = rir;
      }
      return { ok: true, set: out };
    }

    function strengthSetFieldsHTML(exModel, setModel, setIndex, disabled = false) {
      const preset = EXERCISES[exModel.exerciseId];
      const dis = disabled ? ' disabled' : '';
      const dataAttrs = `data-sw-field`;
      let mainFields;
      if (preset.id === 'lunge') {
        mainFields = `<label class="sw-field"><span>左腿次数</span><input class="sw-input" type="number" inputmode="numeric" step="1" min="1" placeholder="左" value="${esc(String(setModel.left == null ? '' : setModel.left))}" data-sw-field="left" data-ex-id="${exModel.exerciseId}" data-set-index="${setIndex}"${dis}></label>
          <label class="sw-field"><span>右腿次数</span><input class="sw-input" type="number" inputmode="numeric" step="1" min="1" placeholder="右" value="${esc(String(setModel.right == null ? '' : setModel.right))}" data-sw-field="right" data-ex-id="${exModel.exerciseId}" data-set-index="${setIndex}"${dis}></label>`;
      } else {
        const label = preset.metric === 'sec' ? '秒数' : '次数';
        mainFields = `<label class="sw-field"><span>${label}</span><input class="sw-input" type="number" inputmode="numeric" step="1" min="1" placeholder="${preset.metric === 'sec' ? '秒' : '次'}" value="${esc(String(setModel.value == null ? '' : setModel.value))}" data-sw-field="value" data-ex-id="${exModel.exerciseId}" data-set-index="${setIndex}"${dis}></label>`;
      }
      const loadLabel = preset.id === 'squat' ? '书包负重' : '负重';
      const hint = weightUnitLabel();
      return `<div class="sw-fields${preset.id === 'lunge' ? ' has-sides' : ''}">
        ${mainFields}
        <label class="sw-field"><span>${loadLabel}（${esc(hint)}）</span><input class="sw-input" type="number" inputmode="decimal" step="any" min="0" placeholder="选填" value="${esc(String(setModel.load == null ? '' : setModel.load))}" data-sw-field="load" data-ex-id="${exModel.exerciseId}" data-set-index="${setIndex}"${dis}></label>
        <label class="sw-field"><span>剩余可做（次）</span><input class="sw-input" type="number" inputmode="numeric" step="1" min="0" placeholder="选填" value="${esc(String(setModel.rir == null ? '' : setModel.rir))}" data-sw-field="rir" data-ex-id="${exModel.exerciseId}" data-set-index="${setIndex}"${dis}></label>
      </div>`;
    }

    function draftExerciseGuideText(exModel) {
      const preset = EXERCISES[exModel.exerciseId];
      const minSets = exModel.plannedSets || exModel.sets.length;
      const maxSets = exModel.setsMax && exModel.setsMax > minSets ? exModel.setsMax : minSets;
      const setsText = maxSets > minSets ? `${minSets}–${maxSets} 组` : `${minSets} 组`;
      if (exModel.targetMin == null) return `计划 ${setsText} · 按自己节奏完成`;
      const maxT = exModel.targetMax != null ? exModel.targetMax : exModel.targetMin;
      const range = maxT !== exModel.targetMin ? `${exModel.targetMin}–${maxT}` : `${exModel.targetMin}`;
      const unit = preset.metric === 'sec' ? '秒' : (preset.id === 'lunge' ? '次/侧' : '次');
      return `计划 ${setsText} × ${range} ${unit}`;
    }

    function restTimerBarHTML(draft) {
      if (!draft.restEndsAt) return '';
      const remaining = Math.max(0, draft.restEndsAt - Date.now());
      const totalMs = Math.max(1, (draft.restTotalSec || DEFAULT_REST_SEC) * 1000);
      const pct = Math.max(0, Math.min(100, remaining / totalMs * 100));
      const ended = remaining <= 0;
      return `<div class="rest-timer-bar${ended ? ' ended' : ''}" id="restTimerBar" data-date="${draft.date}" role="timer">
        <div class="rest-top">
          <div class="rest-time-wrap"><span class="rest-title">${ended ? '休息结束' : '组间休息'}</span><strong data-rest-clock>${formatClockMMSS(remaining)}</strong></div>
          <span class="rest-hint">${ended ? '可以开始下一组' : '按结束时间计算'}</span>
        </div>
        <div class="rest-progress"><span data-rest-fill style="width:${pct.toFixed(1)}%"></span></div>
        <div class="rest-actions">
          <button class="rest-adjust rest-minus" type="button" data-sw-action="rest-minus">−15 秒</button>
          <button class="rest-skip" type="button" data-sw-action="rest-skip">${ended ? '知道了' : '跳过'}</button>
          <button class="rest-adjust rest-plus" type="button" data-sw-action="rest-plus">+15 秒</button>
        </div>
      </div>`;
    }

    function updateRestTimerUI() {
      const bar = document.getElementById('restTimerBar');
      if (!bar) return;
      const date = bar.dataset.date;
      const draft = state.strengthDrafts && state.strengthDrafts[date];
      if (!draft || !draft.restEndsAt) return;
      const remaining = Math.max(0, draft.restEndsAt - Date.now());
      const totalMs = Math.max(1, (draft.restTotalSec || DEFAULT_REST_SEC) * 1000);
      const pct = Math.max(0, Math.min(100, remaining / totalMs * 100));
      const ended = remaining <= 0;
      bar.classList.toggle('ended', ended);
      const clock = bar.querySelector('[data-rest-clock]');
      const fill = bar.querySelector('[data-rest-fill]');
      const title = bar.querySelector('.rest-title');
      const hint = bar.querySelector('.rest-hint');
      const skip = bar.querySelector('.rest-skip');
      if (clock) clock.textContent = formatClockMMSS(remaining);
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      if (title) title.textContent = ended ? '休息结束' : '组间休息';
      if (hint) hint.textContent = ended ? '可以开始下一组' : '按结束时间计算';
      if (skip) skip.textContent = ended ? '知道了' : '跳过';
    }

    function showStrengthPanelError(message) {
      const el = document.getElementById('strengthWorkoutError');
      if (!el) { showToast(message, 'error'); return; }
      el.textContent = message;
      el.hidden = false;
      el.scrollIntoView({ block: 'nearest' });
    }

    function hideStrengthPanelError() {
      const el = document.getElementById('strengthWorkoutError');
      if (el) { el.hidden = true; el.textContent = ''; }
    }

    function scrollToStrengthPanel() {
      requestAnimationFrame(() => {
        const panel = document.getElementById('strengthWorkoutPanel');
        if (!panel) return;
        const top = window.scrollY + panel.getBoundingClientRect().top - 82;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      });
    }

    function variantSelectHTML(exModel, disabled = false) {
      const preset = EXERCISES[exModel.exerciseId];
      if (!preset.variants) return '';
      const cur = exModel.variant || DEFAULT_VARIANT;
      return `<label class="variant-picker"><span>变式</span><select data-sw-variant="${preset.id}" aria-label="${preset.name}变式"${disabled ? ' disabled' : ''}>${preset.variants.map(v => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
    }

    function renderActiveStrengthPanel(date) {
      const draft = state.strengthDrafts && state.strengthDrafts[date];
      if (!draft) return '';
      const cutoff = logCutoffKeyAt(date, draft.startedAt);
      const exercises = draft.exercises;
      let activeId = draft.activeExerciseId;
      if (!activeId || !exercises.some(ex => ex.exerciseId === activeId)) activeId = exercises.length ? exercises[0].exerciseId : null;
      const activeEx = exercises.find(ex => ex.exerciseId === activeId) || null;
      const others = exercises.filter(ex => ex.exerciseId !== activeId);
      const doneTotal = strengthDraftDoneCount(draft);
      const plannedTotal = exercises.reduce((sum, ex) => sum + (ex.plannedSets || ex.sets.length), 0);
      const pendingCount = exercises.reduce((sum, ex) => sum + ex.sets.filter(s => !s.done).length, 0);
      let activeHTML = `<div class="empty-exercises">还没有动作。点击下方「添加动作」从常用动作中选一个开始。</div>`;
      if (activeEx) {
        const preset = EXERCISES[activeEx.exerciseId];
        const variant = activeEx.variant || DEFAULT_VARIANT;
        const last = findLastExerciseRecord(preset.id, cutoff, null, variant);
        const doneCount = activeEx.sets.filter(s => s.done).length;
        const rows = activeEx.sets.map((set, i) => {
          const lastText = lastSetPerformanceText(last, i);
          if (set.done) {
            return `<div class="active-set-row is-done" data-set-index="${i}">
              <span class="sw-set-no"><small>第</small>${i + 1}<small>组</small></span>
              <div class="sw-last-line"><span>上次同变式 ${lastText ? esc(lastText) : '—'}</span><span class="sw-done-mark">${icon('check', 13)}已完成</span></div>
              ${strengthSetFieldsHTML(activeEx, set, i, true)}
              <button class="sw-undo-btn" type="button" data-sw-action="undo-set" data-ex-id="${preset.id}" data-set-index="${i}">撤销</button>
            </div>`;
          }
          return `<div class="active-set-row" data-set-index="${i}">
            <span class="sw-set-no"><small>第</small>${i + 1}<small>组</small></span>
            <div class="sw-last-line"><span>上次同动作同变式 <strong>${lastText ? esc(lastText) : '暂无记录'}</strong></span></div>
            ${strengthSetFieldsHTML(activeEx, set, i, false)}
            <button class="sw-complete-btn" type="button" data-sw-action="complete-set" data-ex-id="${preset.id}" data-set-index="${i}">${icon('check', 14)}完成</button>
          </div>`;
        }).join('');
        const variantHTML = preset.variants
          ? variantSelectHTML(activeEx, doneCount > 0)
          : `<span class="variant-static">${esc(variant)}</span>`;
        activeHTML = `<div class="active-exercise-card" data-active-exercise="${preset.id}">
          <div class="active-ex-head">
            <div class="active-ex-title"><span class="active-badge">当前动作</span><h3>${preset.name}</h3><p>${preset.kindHint}</p></div>
            <div class="active-variant-wrap">${variantHTML}</div>
          </div>
          <div class="active-goal-line">${icon('spark', 14)}<span>${esc(draftExerciseGuideText(activeEx))}</span><em>目标范围只供参考，不预勾完成</em></div>
          <div class="active-last-summary"><b>上次同动作同变式${preset.variants ? `「${esc(variant)}」` : ''}</b>${last ? esc(lastRecordSummary(last)) : '暂无记录，这次会建立该变式的第一条基准。'}</div>
          <div class="active-set-list">${rows}</div>
          <div class="active-ex-actions">
            <button class="add-set-btn" type="button" data-sw-action="add-set" data-ex-id="${preset.id}">${icon('plus', 14)}新增一组</button>
            ${preset.variants && doneCount > 0 ? '<span class="variant-lock-note">已有完成组；要换变式请先撤销该动作的完成组</span>' : ''}
          </div>
        </div>`;
      }
      const othersHTML = others.length ? `<div class="other-exercises">
        <div class="other-ex-title">其他动作 · 点选切换为当前动作</div>
        ${others.map(ex => {
          const preset = EXERCISES[ex.exerciseId];
          const done = ex.sets.filter(s => s.done).length;
          const total = ex.sets.length;
          return `<button class="other-exercise-item${done === total ? ' all-done' : ''}" type="button" data-sw-action="select-ex" data-ex-id="${ex.exerciseId}">
            <span><strong>${preset.name}</strong><small>${done}/${total} 组已完成 · ${esc(ex.variant || DEFAULT_VARIANT)}</small></span>
            <span class="other-ex-status">${done === total ? '全部完成' : `${total - done} 组待做`}${icon('chevron-right', 14)}</span>
          </button>`;
        }).join('')}
      </div>` : '';
      const addExBtn = exercises.length < EXERCISE_ORDER.length ? `<button class="btn btn-secondary btn-grow add-exercise-btn" type="button" data-sw-action="add-exercise">${icon('plus', 16)}添加其他动作</button>` : '';
      return `<section class="card strength-session-card" id="strengthWorkoutPanel" data-date="${date}" aria-label="正在进行的居家力量训练">
        <div class="session-head">
          <div><p class="eyebrow">居家力量 · 进行中 · ${shortDate(date)} ${DAY_NAMES[weekdayOf(date)]}</p><h2>力量训练进行中</h2><p class="session-sub">开始于 ${new Date(draft.startedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })} · 每次填写、完成都会保存草稿，可随时离开后继续</p></div>
          <span class="session-live">进行中</span>
        </div>
        ${restTimerBarHTML(draft)}
        <div class="session-progress-strip"><span>已完成 <strong>${doneTotal}</strong> 组</span><span>计划参考 ${plannedTotal} 组</span><span>草稿不计入历史</span></div>
        ${activeHTML}
        ${othersHTML}
        ${addExBtn}
        <div class="form-error" id="strengthWorkoutError" role="alert" hidden></div>
        <div class="session-footer">
          <p class="session-foot-note">只保存已点「完成」的组；提前结束不会把未完成组算进去。秒数与次数分动作统计，不合并。</p>
          <div class="session-foot-actions">
            <button class="btn btn-ghost" type="button" data-sw-action="discard">放弃草稿</button>
            <button class="btn btn-primary btn-grow" type="button" data-sw-action="finish">${pendingCount > 0 ? '提前结束并保存' : '结束并保存'}</button>
          </div>
        </div>
      </section>`;
    }

    function renderStrengthEditPanel() {
      const edit = activeStrengthEdit;
      if (!edit) return '';
      const model = edit.model;
      const original = edit.original;
      const cutoff = logOrderKey(original);
      const rowsHTML = model.exercises.map(exModel => {
        const preset = EXERCISES[exModel.exerciseId];
        const variant = exModel.variant || DEFAULT_VARIANT;
        const last = findLastExerciseRecord(preset.id, cutoff, original.id, variant);
        const setRows = exModel.sets.map((s, i) => `<div class="edit-set-row">
          <span class="sw-set-no"><small>第</small>${i + 1}<small>组</small></span>
          ${strengthSetFieldsHTML(exModel, s, i, false)}
          <button class="set-remove" type="button" data-sw-action="edit-remove-set" data-ex-id="${preset.id}" data-set-index="${i}" aria-label="移除${preset.name}第 ${i + 1} 组"${exModel.sets.length <= 1 ? ' disabled' : ''}>${icon('minus', 15)}</button>
        </div>`).join('');
        return `<div class="edit-ex-block" data-edit-ex="${preset.id}">
          <div class="edit-ex-head">
            <div class="exercise-form-title"><strong>${preset.name}</strong><span class="tag">${preset.kindHint}</span></div>
            <div class="edit-ex-tools">${variantSelectHTML(exModel, false)}<button class="text-danger edit-remove-ex" type="button" data-sw-action="edit-remove-ex" data-ex-id="${preset.id}">移除动作</button></div>
          </div>
          <div class="last-record"><b>上次同动作同变式${preset.variants ? `「${esc(variant)}」` : ''}</b>${last ? esc(lastRecordSummary(last)) : '暂无记录。'}</div>
          <div class="edit-set-list">${setRows}</div>
          <button class="add-set-btn" type="button" data-sw-action="edit-add-set" data-ex-id="${preset.id}">${icon('plus', 14)}添加一组</button>
        </div>`;
      }).join('');
      const addEx = model.exercises.length < EXERCISE_ORDER.length ? `<button class="btn btn-secondary btn-grow add-exercise-btn" type="button" data-sw-action="add-exercise">${icon('plus', 16)}添加动作</button>` : '';
      return `<section class="card strength-session-card strength-edit-card" id="strengthWorkoutPanel" aria-label="编辑力量训练记录">
        <div class="session-head">
          <div><p class="eyebrow">编辑历史力量记录</p><h2>修改这次训练</h2><p class="session-sub">修改后保存会更新这条记录并重新计算对比；不会改动周计划和其他记录。</p></div>
        </div>
        <div class="field">
          <label for="swEditDate">训练日期 <span class="field-aside">可补记或调整到不晚于今天</span></label>
          <input class="input" id="swEditDate" type="date" min="${MIN_RECORD_DATE}" max="${todayStr()}" value="${edit.date}">
        </div>
        ${model.exercises.length ? rowsHTML : '<div class="empty-exercises">还没有动作，点击下方按钮添加。</div>'}
        ${addEx}
        <div class="form-error" id="strengthWorkoutError" role="alert" hidden></div>
        <div class="session-footer">
          <p class="session-foot-note">整行留空会忽略；同一动作的每一组仍分别记录次数/秒数、负重和余力。</p>
          <div class="session-foot-actions">
            <button class="btn btn-ghost" type="button" data-sw-action="cancel-edit">取消编辑</button>
            <button class="btn btn-primary btn-grow" type="button" data-sw-action="save-edit">保存修改</button>
          </div>
        </div>
      </section>`;
    }

    function startStrengthSession(date = selectedDate) {
      if (date > todayStr()) { showToast('未来日期只能查看和调整计划，不能开始实际训练', 'error'); return; }
      activeStrengthEdit = null;
      activeTab = 'training';
      selectedDate = date;
      if (!state.strengthDrafts[date]) {
        state.strengthDrafts[date] = createStrengthDraft(date);
        persistState();
      }
      renderApp({ resetScroll: false });
      scrollToStrengthPanel();
    }

    function resumeStrengthSession(date) {
      if (date > todayStr()) return;
      activeStrengthEdit = null;
      activeTab = 'training';
      selectedDate = date;
      renderApp({ resetScroll: false });
      scrollToStrengthPanel();
    }

    function beginStrengthEdit(log) {
      activeStrengthEdit = { date: log.date, logId: log.id, original: deepClone(log), model: createStrengthEditModel(log) };
      activeTab = 'training';
      selectedDate = log.date;
      renderApp({ resetScroll: false });
      scrollToStrengthPanel();
    }

    function activeStrengthDraftContext() {
      if (activeStrengthEdit && activeStrengthEdit.date === selectedDate) return { model: activeStrengthEdit.model, isEdit: true, date: selectedDate };
      const draft = state.strengthDrafts && state.strengthDrafts[selectedDate];
      if (draft) return { model: draft, isEdit: false, date: selectedDate };
      return null;
    }

    function handleStrengthFieldInput(input) {
      const ctx = activeStrengthDraftContext();
      if (!ctx) return;
      const ex = ctx.model.exercises.find(e => e.exerciseId === input.dataset.exId);
      const setIndex = Number(input.dataset.setIndex);
      const set = ex && ex.sets[setIndex];
      const field = input.dataset.swField;
      if (!set || (!ctx.isEdit && set.done)) return;
      if (['value', 'left', 'right', 'load', 'rir'].includes(field)) {
        set[field] = input.value;
        if (!ctx.isEdit) { ctx.model.updatedAt = Date.now(); persistState(); }
        hideStrengthPanelError();
      }
    }

    function handleStrengthVariantChange(select) {
      const ctx = activeStrengthDraftContext();
      if (!ctx) return;
      const ex = ctx.model.exercises.find(e => e.exerciseId === select.dataset.swVariant);
      const preset = EXERCISES[ex && ex.exerciseId];
      if (!ex || !preset || !preset.variants) return;
      if (!ctx.isEdit && ex.sets.some(s => s.done)) return;
      const next = preset.variants.includes(select.value) ? select.value : DEFAULT_VARIANT;
      ex.variant = next;
      if (!ctx.isEdit) { ctx.model.updatedAt = Date.now(); persistState(); }
      renderApp();
    }

    function completeStrengthSet(date, exerciseId, setIndex) {
      const draft = state.strengthDrafts && state.strengthDrafts[date];
      if (!draft) return;
      const ex = draft.exercises.find(e => e.exerciseId === exerciseId);
      const set = ex && ex.sets[setIndex];
      if (!ex || !set || set.done) return;
      const parsed = parseStrengthSetForLog(ex, set, setIndex, weightUnit());
      if (!parsed.ok) { showStrengthPanelError(`「${EXERCISES[exerciseId].name}」${parsed.error}`); return; }
      if ('left' in parsed.set) { set.left = String(parsed.set.left); set.right = String(parsed.set.right); set.value = ''; }
      else { set.value = String(parsed.set.value); set.left = ''; set.right = ''; }
      set.load = String(set.load == null ? '' : set.load).trim();
      set.rir = parsed.set.rir != null ? String(parsed.set.rir) : '';
      set.done = true;
      set.completedAt = Date.now();
      const now = Date.now();
      draft.activeExerciseId = exerciseId;
      draft.updatedAt = now;
      draft.restStartedAt = now;
      draft.restEndsAt = now + DEFAULT_REST_SEC * 1000;
      draft.restTotalSec = DEFAULT_REST_SEC;
      hideStrengthPanelError();
      persistState();
      renderApp({ resetScroll: false });
      updateRestTimerUI();
    }

    function undoStrengthSet(date, exerciseId, setIndex) {
      const draft = state.strengthDrafts && state.strengthDrafts[date];
      if (!draft) return;
      const ex = draft.exercises.find(e => e.exerciseId === exerciseId);
      const set = ex && ex.sets[setIndex];
      if (!ex || !set || !set.done) return;
      set.done = false;
      set.completedAt = null;
      draft.activeExerciseId = exerciseId;
      draft.restStartedAt = null;
      draft.restEndsAt = null;
      draft.restTotalSec = DEFAULT_REST_SEC;
      draft.updatedAt = Date.now();
      hideStrengthPanelError();
      persistState();
      renderApp({ resetScroll: false });
    }

    function addStrengthSet(date, exerciseId) {
      const ctx = activeStrengthDraftContext();
      if (!ctx) return;
      const ex = ctx.model.exercises.find(e => e.exerciseId === exerciseId);
      if (!ex) return;
      if (ex.sets.length >= 30) { showToast('每个动作最多记录 30 组', 'error'); return; }
      ex.sets.push(defaultStrengthSetModel());
      if (!ctx.isEdit) {
        ctx.model.activeExerciseId = exerciseId;
        ctx.model.updatedAt = Date.now();
        persistState();
      }
      hideStrengthPanelError();
      renderApp({ resetScroll: false });
      requestAnimationFrame(() => {
        const panel = document.getElementById('strengthWorkoutPanel');
        if (!panel) return;
        const rows = panel.querySelectorAll('.active-set-row');
        const lastRow = rows[rows.length - 1];
        const input = lastRow && lastRow.querySelector('input[data-sw-field]:not([disabled])');
        if (input) {
          try { lastRow.scrollIntoView({ block: 'nearest' }); input.focus({ preventScroll: true }); } catch (err) { /* no-op */ }
        }
      });
    }

    async function addStrengthExercise() {
      const ctx = activeStrengthDraftContext();
      if (!ctx) return;
      const existing = ctx.model.exercises.map(ex => ex.exerciseId);
      const cutoff = ctx.isEdit ? logOrderKey(activeStrengthEdit.original) : logCutoffKeyAt(ctx.date, ctx.model.startedAt);
      const picked = await pickExerciseDialog(existing, cutoff);
      if (!picked) return;
      const fresh = { exerciseId: picked, variant: DEFAULT_VARIANT, plannedSets: 3, setsMax: 3, targetMin: null, targetMax: null, sets: Array.from({ length: 3 }, () => defaultStrengthSetModel()) };
      ctx.model.exercises.push(fresh);
      if (!ctx.isEdit) {
        ctx.model.activeExerciseId = picked;
        ctx.model.updatedAt = Date.now();
        persistState();
      }
      renderApp({ resetScroll: false });
      if (!ctx.isEdit) scrollToStrengthPanel();
    }

    function removeStrengthEditSet(exerciseId, setIndex) {
      if (!activeStrengthEdit) return;
      const ex = activeStrengthEdit.model.exercises.find(e => e.exerciseId === exerciseId);
      if (!ex || ex.sets.length <= 1 || !ex.sets[setIndex]) return;
      ex.sets.splice(setIndex, 1);
      renderApp({ resetScroll: false });
    }

    function removeStrengthEditExercise(exerciseId) {
      if (!activeStrengthEdit) return;
      const idx = activeStrengthEdit.model.exercises.findIndex(e => e.exerciseId === exerciseId);
      if (idx >= 0) activeStrengthEdit.model.exercises.splice(idx, 1);
      renderApp({ resetScroll: false });
    }

    function openStrengthSummary(log) {
      const totalSets = log.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
      const rows = log.exercises.map(ex => {
        const cmp = compareExerciseForLog(ex, log);
        const loads = exerciseLoadsText(ex);
        const rir = exerciseRirText(ex);
        const variant = exerciseVariant(ex);
        return `<div class="summary-exercise">
          <div class="summary-ex-top"><strong>${esc(ex.name)}${variant !== DEFAULT_VARIANT ? `<span class="log-variant-tag">${esc(variant)}</span>` : ''}</strong><span>${esc(exerciseTotalText(ex))}</span></div>
          <div class="summary-ex-sets">${esc(exerciseSetsText(ex))}</div>
          ${loads ? `<div class="summary-ex-extra">${esc(loads)}</div>` : ''}
          ${rir ? `<div class="summary-ex-extra">${esc(rir)}</div>` : ''}
          <div class="summary-compare${cmp.first ? ' first' : ''}">${icon(cmp.first ? 'spark' : 'trend', 13)}<span>${esc(cmp.text)}</span></div>
        </div>`;
      }).join('');
      const start = new Date(log.startedAt || log.createdAt);
      const end = new Date(log.endedAt || log.updatedAt || log.createdAt);
      const timeRange = `${pad2(start.getHours())}:${pad2(start.getMinutes())}–${pad2(end.getHours())}:${pad2(end.getMinutes())}`;
      const layer = openLayer({
        label: '训练总结',
        html: `${modalHeaderHTML(log.endedEarly ? '提前结束 · 已保存' : '训练完成 · 已保存', `${shortDate(log.date)} · ${timeRange} · 只统计实际完成的组`)}
          <div class="modal-body">
            <div class="summary-hero">
              <div class="summary-stat"><small>实际用时</small><strong>${formatDuration(log.durationSec || 1)}</strong></div>
              <div class="summary-stat"><small>完成组数</small><strong>${totalSets}<span> 组</span></strong></div>
            </div>
            ${log.endedEarly ? '<div class="summary-early-note">本次选择了提前结束：未点「完成」的计划组没有保存，也不会算作完成。</div>' : ''}
            <div class="summary-list">${rows}</div>
            <p class="mini-note">各动作的次数或秒数分别显示，不会把秒数和次数相加。对比只和上一次同动作、同变式的历史记录比较。</p>
          </div>
          <div class="modal-footer"><button class="btn btn-primary btn-block" type="button" data-summary-close>完成</button></div>`
      });
      layer.el.addEventListener('click', e => {
        if (e.target.closest('[data-summary-close]')) closeLayer(layer, 'closed');
      });
    }

    async function finishStrengthDraft(date) {
      if (strengthOpBusy) return;
      const draft = state.strengthDrafts && state.strengthDrafts[date];
      if (!draft) return;
      const doneCount = strengthDraftDoneCount(draft);
      if (doneCount === 0) { showStrengthPanelError('还没有完成任何一组。先填写数据并点对应组的「完成」；整组未完成的计划不会保存成记录。'); return; }
      const pendingCount = draft.exercises.reduce((sum, ex) => sum + ex.sets.filter(s => !s.done).length, 0);
      if (pendingCount > 0) {
        strengthOpBusy = true;
        const ok = await confirmDialog({
          title: '提前结束这次训练？',
          message: `还有 <strong>${pendingCount} 组</strong>没有点完成（包括还没练的计划组）。提前结束只保存已完成的 <strong>${doneCount} 组</strong>，未完成组不计入成绩；实际用时按开始训练到现在计算。`,
          confirmText: '提前结束并保存', cancelText: '继续训练'
        });
        strengthOpBusy = false;
        if (!ok) return;
      }
      const exercises = [];
      for (const exModel of draft.exercises) {
        const sets = [];
        for (let i = 0; i < exModel.sets.length; i++) {
          const set = exModel.sets[i];
          if (!set.done) continue;
          const parsed = parseStrengthSetForLog(exModel, set, i, weightUnit());
          if (!parsed.ok) { showStrengthPanelError(`「${EXERCISES[exModel.exerciseId].name}」${parsed.error}`); return; }
          sets.push(parsed.set);
        }
        if (!sets.length) continue;
        const preset = EXERCISES[exModel.exerciseId];
        exercises.push({ exerciseId: preset.id, name: preset.name, metric: preset.metric, unitLabel: preset.unitLabel, variant: exModel.variant || DEFAULT_VARIANT, sets });
      }
      if (!exercises.length) { showStrengthPanelError('还没有有效的完成组，无法保存。'); return; }
      const now = Date.now();
      const durationSec = Math.max(1, Math.round((now - draft.startedAt) / 1000));
      const newLog = {
        id: uid('w'), date, type: 'strength', createdAt: draft.startedAt, updatedAt: now,
        startedAt: draft.startedAt, endedAt: now, durationSec, exercises
      };
      if (pendingCount > 0) newLog.endedEarly = true;
      if (state.planSkips && state.planSkips[date]) delete state.planSkips[date];
      if (!state.workouts[date]) state.workouts[date] = [];
      state.workouts[date].push(newLog);
      delete state.strengthDrafts[date];
      persistState();
      selectedDate = date;
      activeTab = 'training';
      renderApp({ resetScroll: false });
      openStrengthSummary(newLog);
    }

    async function discardStrengthDraft(date) {
      const draft = state.strengthDrafts && state.strengthDrafts[date];
      if (!draft) return;
      const ok = await confirmDialog({
        title: '放弃这次力量训练草稿？',
        message: `这场草稿已完成 <strong>${strengthDraftDoneCount(draft)} 组</strong>、还有 ${draft.exercises.reduce((sum, ex) => sum + ex.sets.filter(s => !s.done).length, 0)} 组未完成。放弃后已填和已完成的组都不会写入训练历史；周计划和其他记录不变。`,
        confirmText: '放弃草稿', cancelText: '保留草稿', danger: true
      });
      if (!ok) return;
      delete state.strengthDrafts[date];
      persistState();
      renderApp({ resetScroll: false });
      showToast('已放弃这场力量草稿，未写入训练历史');
    }

    function saveStrengthEdit() {
      if (strengthOpBusy || !activeStrengthEdit) return;
      const edit = activeStrengthEdit;
      const original = edit.original;
      const model = edit.model;
      const dateEl = document.getElementById('swEditDate');
      const dateVal = dateEl ? dateEl.value : edit.date;
      if (!isValidDateStr(dateVal, 2000, 2100) || dateVal < MIN_RECORD_DATE || dateVal > todayStr()) {
        showStrengthPanelError('请选择不晚于今天的有效训练日期。');
        return;
      }
      const unit = weightUnit();
      const exercises = [];
      for (const exModel of model.exercises) {
        const preset = EXERCISES[exModel.exerciseId];
        const sets = [];
        for (let i = 0; i < exModel.sets.length; i++) {
          const s = exModel.sets[i];
          const rawFields = [s.value, s.left, s.right, s.load, s.rir].map(v => String(v == null ? '' : v).trim());
          if (rawFields.every(v => v === '')) continue;
          const parsed = parseStrengthSetForLog(exModel, s, i, unit);
          if (!parsed.ok) { showStrengthPanelError(`「${preset.name}」${parsed.error}`); return; }
          sets.push(parsed.set);
        }
        if (!sets.length) continue;
        exercises.push({ exerciseId: preset.id, name: preset.name, metric: preset.metric, unitLabel: preset.unitLabel, variant: exModel.variant || DEFAULT_VARIANT, sets });
      }
      if (!exercises.length) { showStrengthPanelError('至少填写一个动作的一组数据；整项留空的动作不会保存。'); return; }
      const now = Date.now();
      const newLog = { ...deepClone(original), date: dateVal, updatedAt: now, exercises };
      const oldArr = state.workouts[original.date] || [];
      const idx = oldArr.findIndex(l => l.id === original.id);
      if (idx >= 0) oldArr.splice(idx, 1);
      if (oldArr.length) state.workouts[original.date] = oldArr;
      else delete state.workouts[original.date];
      if (!state.workouts[dateVal]) state.workouts[dateVal] = [];
      state.workouts[dateVal].push(newLog);
      persistState();
      activeStrengthEdit = null;
      selectedDate = dateVal;
      activeTab = 'training';
      renderApp({ resetScroll: original.date !== dateVal });
      const totalSets = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
      showToast(`力量训练记录已更新 · ${totalSets} 组${runtime.writeFailed ? '（本机保存失败，请导出备份）' : ''}`);
    }

    async function handleStrengthAction(btn) {
      const action = btn.dataset.swAction;
      const date = selectedDate;
      const exId = btn.dataset.exId || '';
      const setIndex = Number(btn.dataset.setIndex);
      if (action === 'select-ex') {
        const draft = state.strengthDrafts && state.strengthDrafts[date];
        if (draft && draft.exercises.some(e => e.exerciseId === exId)) {
          draft.activeExerciseId = exId;
          draft.updatedAt = Date.now();
          persistState();
          renderApp({ resetScroll: false });
        }
      } else if (action === 'complete-set') {
        completeStrengthSet(date, exId, setIndex);
      } else if (action === 'undo-set') {
        undoStrengthSet(date, exId, setIndex);
      } else if (action === 'add-set') {
        addStrengthSet(date, exId);
      } else if (action === 'add-exercise') {
        await addStrengthExercise();
      } else if (action === 'edit-add-set') {
        addStrengthSet(date, exId);
      } else if (action === 'edit-remove-set') {
        removeStrengthEditSet(exId, setIndex);
      } else if (action === 'edit-remove-ex') {
        removeStrengthEditExercise(exId);
      } else if (action === 'discard') {
        await discardStrengthDraft(date);
      } else if (action === 'finish') {
        await finishStrengthDraft(date);
      } else if (action === 'rest-skip') {
        const draft = state.strengthDrafts && state.strengthDrafts[date];
        if (draft) {
          draft.restStartedAt = null; draft.restEndsAt = null; draft.restTotalSec = DEFAULT_REST_SEC; draft.updatedAt = Date.now();
          persistState();
          renderApp({ resetScroll: false });
        }
      } else if (action === 'rest-minus' || action === 'rest-plus') {
        const draft = state.strengthDrafts && state.strengthDrafts[date];
        if (draft && draft.restEndsAt) {
          const now = Date.now();
          const delta = action === 'rest-plus' ? 15 : -15;
          const oldEnd = draft.restEndsAt;
          if (action === 'rest-plus') {
            if (oldEnd <= now) { draft.restStartedAt = now; draft.restEndsAt = now + 15000; draft.restTotalSec = 15; }
            else { draft.restEndsAt = oldEnd + 15000; draft.restTotalSec = Math.min(3600, (draft.restTotalSec || DEFAULT_REST_SEC) + 15); }
          } else if (oldEnd > now) {
            draft.restEndsAt = Math.max(now, oldEnd - 15000);
            draft.restTotalSec = Math.max(15, (draft.restTotalSec || DEFAULT_REST_SEC) - 15);
          }
          draft.updatedAt = now;
          persistState();
          renderApp({ resetScroll: false });
        }
      } else if (action === 'cancel-edit') {
        activeStrengthEdit = null;
        renderApp({ resetScroll: false });
      } else if (action === 'save-edit') {
        saveStrengthEdit();
      }
    }

    function pickExerciseDialog(existingIds, cutoffKey) {
      const choices = EXERCISE_ORDER.filter(id => !existingIds.includes(id));
      if (!choices.length) {
        showToast('6 个常用动作都已加入');
        return Promise.resolve(null);
      }
      return new Promise(resolve => {
        let settled = false;
        let layer = null;
        layer = openLayer({
          label: '添加动作',
          html: `${modalHeaderHTML('添加动作', '从 6 个常用动作中选一个，加入后可继续填写实际组数')}
            <div class="modal-body">
              <div class="picker-list">
                ${choices.map(id => {
                  const preset = EXERCISES[id];
                  const last = findLastExerciseRecord(id, cutoffKey);
                  return `<button class="picker-item" type="button" data-pick-exercise="${id}">
                    <span><strong>${preset.name}</strong><small>${preset.kindHint}${last ? ` · 上次：${esc(lastRecordSummary(last))}` : ' · 暂无记录'}</small></span>
                    ${icon('chevron-right', 18)}
                  </button>`;
                }).join('')}
              </div>
            </div>`,
          onClose: result => {
            if (!settled) { settled = true; resolve(result || null); }
          }
        });
        layer.el.addEventListener('click', e => {
          const btn = e.target.closest('[data-pick-exercise]');
          if (!btn) return;
          settled = true;
          const picked = btn.dataset.pickExercise;
          closeLayer(layer, picked);
          resolve(picked);
        });
      });
    }

    /* =========================================================
       Run logger
       ========================================================= */
    function openRunLogger({ date = selectedDate, log = null } = {}) {
      const original = log || null;
      const isEditing = !!original;
      const editDate = original ? original.date : null;
      const formDate = original ? original.date : date;
      const initKm = original ? plainNum(original.distanceKm, 3) : '';
      const duration = original ? original.durationSec : null;
      const initHour = duration != null ? String(Math.floor(duration / 3600)) : '';
      const initMin = duration != null ? String(Math.floor((duration % 3600) / 60)) : '';
      const initSec = duration != null ? String(duration % 60) : '';
      const initFeel = original && original.feel ? original.feel : '';
      const planDay = getPlanDay(formDate);
      const plannedHint = !isEditing && planDay.type === 'run' && planDay.plannedKm != null
        ? `<div class="planned-hint">当天计划 ${fmtNum(planDay.plannedKm, 2)} km。只作参考，请填实际公里数与用时，保存后才计入完成。</div>`
        : '';
      let saving = false;
      const layer = openLayer({
        label: isEditing ? '编辑跑步' : '记录跑步',
        html: `${modalHeaderHTML(isEditing ? '编辑跑步' : '记录跑步', isEditing ? '修改公里数或用时后，会按总秒数重新计算配速和与上次的对比。' : '填写实际公里数与用时（时、分、秒），自动换算每公里配速。')}
          <div class="modal-body">
            <div class="field">
              <label for="runDate">训练日期 <span class="field-aside">可补记过去</span></label>
              <input class="input" id="runDate" type="date" min="${MIN_RECORD_DATE}" max="${todayStr()}" value="${formDate}">
            </div>
            ${plannedHint}
            <div class="run-form-fields">
              <div class="field">
                <label for="runKm">距离</label>
                <div class="input-unit"><input id="runKm" type="number" inputmode="decimal" step="0.01" min="0" placeholder="实际公里数" value="${initKm}" autofocus><span>km</span></div>
              </div>
              <div class="field">
                <div class="field-label"><span>用时</span><span class="field-aside">时、分、秒均填整数；分和秒 0–59</span></div>
                <div class="time-inputs run-time-inputs">
                  <div class="input-unit"><input id="runHour" type="number" inputmode="numeric" step="1" min="0" max="167" placeholder="0" value="${initHour}" aria-label="用时小时"><span>时</span></div>
                  <div class="input-unit"><input id="runMin" type="number" inputmode="numeric" step="1" min="0" max="59" placeholder="0" value="${initMin}" aria-label="用时分钟"><span>分</span></div>
                  <div class="input-unit"><input id="runSec" type="number" inputmode="numeric" step="1" min="0" max="59" placeholder="0" value="${initSec}" aria-label="用时秒数"><span>秒</span></div>
                </div>
              </div>
              <div class="field">
                <label for="runFeel">主观感受 <span class="field-aside">选填</span></label>
                <select class="input" id="runFeel">
                  <option value="">不填写</option>
                  ${RUN_FEEL_OPTIONS.map(v => `<option value="${v}"${v === initFeel ? ' selected' : ''}>${v}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="pace-preview">
              <div class="pace-row">
                <span class="pace-label">每公里配速</span>
                <strong class="pace-value" id="runPacePreview">--′--″</strong>
                <span class="pace-unit">/km</span>
              </div>
              <small>总秒数 = 时×3600 + 分×60 + 秒；配速 = 总秒数 ÷ 公里数，四舍五入到秒后再转成分′秒″/km（不是把 4 分 45 秒当成 4.45 分钟）。保存后才计入训练记录。</small>
            </div>
            <div class="form-error" id="runError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-run-action="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-run-action="save">${isEditing ? '保存修改' : '保存跑步记录'}</button>
          </div>`
      });

      const kmInput = layer.el.querySelector('#runKm');
      const hourInput = layer.el.querySelector('#runHour');
      const minInput = layer.el.querySelector('#runMin');
      const secInput = layer.el.querySelector('#runSec');
      const feelInput = layer.el.querySelector('#runFeel');
      const pacePreview = layer.el.querySelector('#runPacePreview');
      const errorEl = layer.el.querySelector('#runError');

      function showRunError(message) {
        errorEl.textContent = message;
        errorEl.hidden = false;
        errorEl.scrollIntoView({ block: 'nearest' });
      }
      function hideRunError() { errorEl.hidden = true; errorEl.textContent = ''; }

      function readDuration() {
        const hRaw = hourInput.value.trim();
        const mRaw = minInput.value.trim();
        const sRaw = secInput.value.trim();
        if ((hRaw !== '' && !/^\d+$/.test(hRaw)) || (mRaw !== '' && !/^\d+$/.test(mRaw)) || (sRaw !== '' && !/^\d+$/.test(sRaw))) {
          return { ok: false, message: '用时的时、分、秒请填写整数（可留空表示 0）。' };
        }
        const h = hRaw === '' ? 0 : Number(hRaw);
        const m = mRaw === '' ? 0 : Number(mRaw);
        const s = sRaw === '' ? 0 : Number(sRaw);
        if (h > 167) return { ok: false, message: '小时数过大，请检查用时（最多 167 时）。' };
        if (m > 59) return { ok: false, message: '分钟请填写 0–59 的整数；超过 1 小时请填到「时」。' };
        if (s > 59) return { ok: false, message: '秒数请填写 0–59 的整数。' };
        const totalSec = h * 3600 + m * 60 + s;
        if (totalSec > 604800) return { ok: false, message: '用时过长，请检查输入。' };
        return { ok: true, totalSec, h, m, s };
      }

      function updateRunPreview() {
        const kmRaw = kmInput.value.trim();
        const km = Number(kmRaw);
        const durationResult = readDuration();
        if (kmRaw === '' || !Number.isFinite(km) || km <= 0 || km > 200 || !durationResult.ok || durationResult.totalSec <= 0) {
          pacePreview.textContent = '--′--″';
          return;
        }
        pacePreview.textContent = formatPace(runPaceSec(km, durationResult.totalSec));
      }

      layer.el.addEventListener('input', e => {
        if (['runKm', 'runHour', 'runMin', 'runSec'].includes(e.target.id)) {
          hideRunError();
          updateRunPreview();
        }
      });

      layer.el.addEventListener('click', e => {
        const btn = e.target.closest('[data-run-action]');
        if (!btn) return;
        if (btn.dataset.runAction === 'cancel') { closeLayer(layer); return; }
        if (saving) return;
        const dateVal = layer.el.querySelector('#runDate').value;
        if (!isValidDateStr(dateVal, 2000, 2100) || dateVal < MIN_RECORD_DATE || dateVal > todayStr()) {
          showRunError('请选择不晚于今天的有效训练日期。');
          return;
        }
        const kmRaw = kmInput.value.trim();
        const km = Number(kmRaw);
        if (kmRaw === '' || !Number.isFinite(km) || km <= 0) {
          showRunError('距离必须大于 0 km，才能计算每公里配速并保存；0 km 不会保存。');
          return;
        }
        if (km > 200) { showRunError('距离不能超过 200 km，请检查输入。'); return; }
        const durationResult = readDuration();
        if (!durationResult.ok) { showRunError(durationResult.message); return; }
        const totalSec = durationResult.totalSec;
        if (totalSec <= 0) {
          showRunError('用时必须大于 0 秒，不能保存零用时的跑步。');
          return;
        }
        saving = true;
        const oldDate = selectedDate;
        const finalKm = cleanNum(km, 3);
        const now = Date.now();
        const feel = RUN_FEEL_OPTIONS.includes(feelInput.value) ? feelInput.value : '';
        const newLog = {
          id: original ? original.id : uid('w'),
          date: dateVal,
          type: 'run',
          createdAt: original ? original.createdAt : now,
          updatedAt: now,
          distanceKm: finalKm,
          durationSec: totalSec
        };
        if (feel) newLog.feel = feel;
        if (original) {
          const oldArr = state.workouts[editDate] || [];
          const idx = oldArr.findIndex(l => l.id === original.id);
          if (idx >= 0) oldArr.splice(idx, 1);
          if (oldArr.length) state.workouts[editDate] = oldArr;
          else delete state.workouts[editDate];
        }
        if (!state.workouts[dateVal]) state.workouts[dateVal] = [];
        state.workouts[dateVal].push(newLog);
        const fresh = !original;
        if (fresh) {
          state.runSnackDrafts[newLog.id] = {
            date: dateVal, createdAt: now, updatedAt: now,
            items: POST_RUN_SNACK_SUGGESTIONS.map(s => ({ foodId: s.foodId, qty: s.qty, checked: false }))
          };
        } else if (state.runSnackDrafts && state.runSnackDrafts[newLog.id]) {
          state.runSnackDrafts[newLog.id].date = dateVal;
          state.runSnackDrafts[newLog.id].updatedAt = now;
        }
        persistState();
        closeLayer(layer, 'saved');
        selectedDate = dateVal;
        renderApp({ resetScroll: oldDate !== dateVal });
        showToast(`${original ? '跑步记录已更新' : '已记录跑步'} · ${formatKm(finalKm)} km · ${formatPace(runPaceSec(finalKm, totalSec))}/km${runtime.writeFailed ? '（本机保存失败，请导出备份）' : ''}`);
        if (fresh) openRunSnackModal(newLog.id);
      });

      updateRunPreview();
    }

    function openRunSnackModal(logId) {
      const draft = state.runSnackDrafts && state.runSnackDrafts[logId];
      if (!draft) return;
      let busy = false;
      const itemsHTML = draft.items.map((it, idx) => {
        const food = findFoodById(it.foodId);
        if (!food) {
          return `<div class="run-snack-row is-missing"><span>这一项食材已不可用，跳过即可。</span></div>`;
        }
        const count = isCountBasis(food.basis);
        const opts = count ? { servingGrams: isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? food.servingGrams : null } : {};
        const calc = calculateItemLike(makeItemFromFood(food, it.qty, opts));
        const kcalText = calc.kcal == null ? '热量待补充' : `约 ${fmtNum(calc.kcal, 0)} kcal`;
        const costText = calc.cost == null ? '未计价' : `约 ¥${fmtNum(calc.cost, 2, 2)}`;
        return `<label class="run-snack-row">
          <input type="checkbox" data-run-snack-check="${idx}"${it.checked ? ' checked' : ''}>
          <span class="run-snack-info"><strong>${esc(food.name)}</strong><small>${esc(qtyLabelForFood(food, it.qty))} · ${kcalText}</small></span>
          <span class="run-snack-cost${calc.cost == null ? ' unpriced' : ''}">${costText}</span>
        </label>`;
      }).join('');
      const layer = openLayer({
        label: '跑后加餐草稿',
        onClose: result => { if (result !== 'confirmed') renderApp({ resetScroll: false }); },
        html: `${modalHeaderHTML('跑后加餐草稿', `${shortDate(draft.date)} 跑步后可选补给 · 例如熟米饭 200 g，默认不勾选`)}
          <div class="modal-body">
            <div class="editor-info"><strong>这是可选草稿，不是自动任务。</strong>所有项目默认未勾选；不勾选或点「暂不加餐」不会写入饮食。只有你主动勾选并点确认，才会记入${shortDate(draft.date)}的加餐；不会自动修改任何营养目标或预算。</div>
            <div class="run-snack-list">${itemsHTML}</div>
            <p class="mini-note">参考份量按当前食材库与本地单价估算。若当天加餐原本已有未确认草稿，新加的项目会并入该餐草稿，仍需到饮食页确认本餐。</p>
            <div class="form-error" id="runSnackError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-run-snack-action="later">暂不加餐</button>
            <button class="btn btn-primary btn-grow" type="button" data-run-snack-action="confirm" id="runSnackConfirmBtn">确认吃过</button>
          </div>`
      });
      const confirmBtn = layer.el.querySelector('#runSnackConfirmBtn');
      function syncButton() {
        const checked = draft.items.filter(it => it.checked && findFoodById(it.foodId)).length;
        confirmBtn.disabled = checked === 0;
        confirmBtn.textContent = checked === 0 ? '请先勾选吃过的项目' : `确认吃过 · 记入加餐（${checked} 项）`;
      }
      layer.el.addEventListener('change', e => {
        const cb = e.target.closest('[data-run-snack-check]');
        if (!cb) return;
        const idx = Number(cb.dataset.runSnackCheck);
        if (draft.items[idx]) {
          draft.items[idx].checked = cb.checked;
          draft.updatedAt = Date.now();
          persistState();
        }
        const err = layer.el.querySelector('#runSnackError');
        if (err) err.hidden = true;
        syncButton();
      });
      layer.el.addEventListener('click', e => {
        const btn = e.target.closest('[data-run-snack-action]');
        if (!btn || busy) return;
        if (btn.dataset.runSnackAction === 'later') { closeLayer(layer, 'later'); return; }
        if (btn.disabled) return;
        const chosen = draft.items.filter(it => it.checked && findFoodById(it.foodId));
        if (!chosen.length) { const err = layer.el.querySelector('#runSnackError'); err.textContent = '还没有勾选任何吃过的项目。'; err.hidden = false; return; }
        const newItems = [];
        for (const it of chosen) {
          const food = findFoodById(it.foodId);
          const count = isCountBasis(food.basis);
          const opts = count ? { servingGrams: isFiniteNumber(food.servingGrams) && food.servingGrams > 0 ? food.servingGrams : null } : {};
          const item = makeItemFromFood(food, it.qty, opts);
          if (item) newItems.push(item);
        }
        if (!newItems.length) return;
        busy = true;
        const day = ensureMealDay(draft.date);
        const snack = day.snack;
        const hadItems = snack.items.length > 0;
        const wasConfirmed = snack.status === 'confirmed';
        const directConfirm = !hadItems || wasConfirmed;
        for (const item of newItems) snack.items.push(item);
        snack.status = directConfirm ? 'confirmed' : 'draft';
        delete state.runSnackDrafts[logId];
        persistState();
        closeLayer(layer, 'confirmed');
        renderApp({ resetScroll: false });
        showToast(directConfirm
          ? `已确认吃过，记入${shortDate(draft.date)}加餐并计入实际摄入；未修改营养目标`
          : `已加入加餐草稿；该餐原有未确认内容，请到饮食页确认本餐后计入；未修改营养目标`);
      });
      syncButton();
    }

    async function deleteWorkoutLog(date, logId) {
      const logs = state.workouts[date];
      if (!Array.isArray(logs)) return;
      const log = logs.find(l => l.id === logId);
      if (!log) return;
      const isRun = log.type === 'run';
      if (activeStrengthEdit && activeStrengthEdit.logId === logId) activeStrengthEdit = null;
      const detail = isRun
        ? `<strong>${formatKm(log.distanceKm)} km</strong>、用时 ${formatDuration(log.durationSec)} 的跑步记录`
        : `<strong>${log.exercises.length} 个动作、${log.exercises.reduce((sum, ex) => sum + ex.sets.length, 0)} 组</strong>的逐组数据`;
      const ok = await confirmDialog({
        title: isRun ? '删除这次跑步记录？' : '删除这次力量训练？',
        danger: true,
        confirmText: '删除训练记录',
        cancelText: '保留',
        message: `将删除 <strong>${shortDate(date)}</strong> 的${detail}。周计划、饮食目标和称重记录不受影响。`
      });
      if (!ok) return;
      const idx = logs.findIndex(l => l.id === logId);
      if (idx >= 0) logs.splice(idx, 1);
      if (!logs.length) delete state.workouts[date];
      if (isRun && state.runSnackDrafts && state.runSnackDrafts[logId]) delete state.runSnackDrafts[logId];
      persistState();
      renderApp();
      showToast('训练记录已删除，周计划保持不变');
    }

    /* =========================================================
       Weekly plan editor
       ========================================================= */
    function planToEditorModel(plan) {
      const model = {};
      for (let d = 0; d <= 6; d++) {
        const p = plan[d] || { type: 'rest' };
        if (p.type === 'strength') {
          model[d] = {
            type: 'strength',
            exercises: p.exercises.map(ex => ({
              exerciseId: ex.exerciseId,
              sets: String(ex.sets),
              setsMax: String(ex.setsMax != null ? ex.setsMax : ex.sets),
              targetMin: String(ex.targetMin != null ? ex.targetMin : ex.target),
              targetMax: String(ex.targetMax != null ? ex.targetMax : (ex.targetMin != null ? ex.targetMin : ex.target))
            }))
          };
        } else if (p.type === 'run') {
          model[d] = { type: 'run', plannedKm: p.plannedKm == null ? '' : String(p.plannedKm) };
        } else model[d] = { type: 'rest' };
      }
      return model;
    }

    function planDefaultsForExercise(id) {
      const home = HOME_STRENGTH_EXERCISES.find(ex => ex.exerciseId === id);
      const src = home || { sets: 3, setsMax: 3, targetMin: 10, targetMax: 10 };
      return {
        exerciseId: id,
        sets: String(src.sets),
        setsMax: String(src.setsMax),
        targetMin: String(src.targetMin),
        targetMax: String(src.targetMax)
      };
    }

    function openPlanEditor() {
      let selectedDay = weekdayOf(selectedDate);
      const basePlan = clonePlan(state.plan);
      let model = planToEditorModel(basePlan);
      let notice = '';
      let planBusy = false;
      const layer = openLayer({ className: 'modal-tall', label: '调整周计划', html: '' });
      const today = todayStr();
      const defaultAltStart = selectedDate > today ? selectedDate : today;

      function defaultStrengthPlanExercises() {
        return HOME_STRENGTH_EXERCISES.map(ex => planDefaultsForExercise(ex.exerciseId));
      }

      function syncPlanFromDOM() {
        const cur = model[selectedDay];
        if (!cur) return;
        if (cur.type === 'strength' && Array.isArray(cur.exercises)) {
          layer.el.querySelectorAll('[data-plan-ex-index]').forEach(input => {
            const idx = Number(input.dataset.planExIndex);
            const field = input.dataset.planField;
            if (cur.exercises[idx] && ['sets', 'setsMax', 'targetMin', 'targetMax'].includes(field)) cur.exercises[idx][field] = input.value;
          });
        } else if (cur.type === 'run') {
          const runInput = layer.el.querySelector('#planRunKm');
          if (runInput) cur.plannedKm = runInput.value;
        }
      }

      function templatesHTML() {
        const ruleOn = state.planRule && state.planRule.type === 'alternateRun';
        return `<div class="plan-template-box">
          <div class="plan-template-title">可选模板 <span>选择周模板后仍需点「保存周计划」</span></div>
          <button class="plan-template-btn" type="button" data-plan-template="week">
            <span class="pt-icon">${icon('calendar', 17)}</span>
            <span class="pt-copy"><strong>周一三五力量 · 周二四六跑步 · 周日休息</strong><small>力量日采用居家力量计划：俯卧撑、深蹲、分腿蹲、书包划船、仰卧起坐、平板支撑；目标范围可再编辑。</small></span>
            ${icon('chevron-right', 15)}
          </button>
          <div class="plan-alt-row">
            <label for="planAltRunStart">每隔一天跑步，从</label>
            <input type="date" id="planAltRunStart" min="${addDays(today, -365)}" max="${addDays(today, 365)}" value="${defaultAltStart}">
          </div>
          <button class="plan-template-btn alt" type="button" data-plan-template="alternate">
            <span class="pt-icon">${icon('run', 17)}</span>
            <span class="pt-copy"><strong>从指定日期起，每隔一天安排跑步</strong><small>起始日跑、次日休息、再下一天跑……其余天为休息；不会叠加周一三五力量。</small></span>
            ${icon('chevron-right', 15)}
          </button>
          <p class="plan-template-note">两个模板不会自动叠加：启用隔日跑后，从起始日起只按隔日规则安排跑步/休息；启用周模板或保存周计划会停用隔日跑。模板和临时调整只改计划，不改已保存的实际成绩。</p>
          ${ruleOn ? `<div class="plan-rule-banner">${icon('info', 14)}<span>当前生效：每隔一天跑步（从 ${state.planRule.startDate} 起）。保存周计划会停用这个规则。</span></div>` : ''}
          ${notice ? `<div class="plan-notice">${esc(notice)}</div>` : ''}
        </div>`;
      }

      function strengthEditorHTML(cur) {
        const used = new Set(cur.exercises.map(ex => ex.exerciseId));
        const remaining = EXERCISE_ORDER.filter(id => !used.has(id));
        const list = cur.exercises.length
          ? cur.exercises.map((ex, idx) => {
              const preset = EXERCISES[ex.exerciseId];
              const unit = preset.metric === 'sec' ? '秒' : (preset.id === 'lunge' ? '次/侧' : '次');
              return `<div class="plan-ex-row">
                <div class="plan-ex-head">
                  <div><strong>${preset.name}</strong><span class="plan-ex-hint">${preset.kindHint}</span></div>
                  <button type="button" data-plan-action="remove-exercise" data-ex-index="${idx}" aria-label="移除${preset.name}">${icon('close', 15)}</button>
                </div>
                <div class="plan-ex-fields plan-range-fields">
                  <div class="plan-mini-field"><label>起始组</label><input type="number" inputmode="numeric" step="1" min="1" max="20" data-plan-ex-index="${idx}" data-plan-field="sets" value="${esc(String(ex.sets))}" aria-label="${preset.name}起始组数"></div>
                  <div class="plan-mini-field"><label>最多组</label><input type="number" inputmode="numeric" step="1" min="1" max="20" data-plan-ex-index="${idx}" data-plan-field="setsMax" value="${esc(String(ex.setsMax))}" aria-label="${preset.name}最多组数"></div>
                  <div class="plan-mini-field"><label>下限(${unit})</label><input type="number" inputmode="numeric" step="1" min="1" max="9999" data-plan-ex-index="${idx}" data-plan-field="targetMin" value="${esc(String(ex.targetMin))}" aria-label="${preset.name}每组目标下限，单位${unit}"></div>
                  <div class="plan-mini-field"><label>上限(${unit})</label><input type="number" inputmode="numeric" step="1" min="1" max="9999" data-plan-ex-index="${idx}" data-plan-field="targetMax" value="${esc(String(ex.targetMax))}" aria-label="${preset.name}每组目标上限，单位${unit}"></div>
                </div>
              </div>`;
            }).join('')
          : '<div class="empty-exercises">这一天还没有计划动作。从下方选一个动作添加；保存时至少要有一个动作。</div>';
        return `<div class="plan-editor-heading"><strong>${DAY_NAMES[selectedDay]} · 力量动作</strong><span>起始组会生成对应空白组；目标范围只供参考</span></div>
          ${list}
          <div class="plan-add-row">
            ${remaining.length
              ? `<select id="planAddSelect" aria-label="选择要添加的动作">${remaining.map(id => `<option value="${id}">${EXERCISES[id].name} · ${EXERCISES[id].metric === 'sec' ? '按秒' : '按次'}</option>`).join('')}</select><button class="btn btn-secondary btn-small" type="button" data-plan-action="add-exercise">${icon('plus', 15)}添加</button>`
              : '<span class="field-help">6 个常用动作都已加入。</span>'}
          </div>
          <p class="field-help">分腿蹲目标按每侧次数记录，但每次训练可分别填左右腿；平板支撑按秒数记录。编辑这里只改计划，不改动历史成绩。</p>`;
      }

      function runEditorHTML(cur) {
        return `<div class="plan-editor-heading"><strong>${DAY_NAMES[selectedDay]} · 跑步计划</strong><span>只设距离提示，不预设配速</span></div>
          <div class="field">
            <label for="planRunKm">计划距离 <span class="field-aside">选填 · km</span></label>
            <div class="input-unit"><input id="planRunKm" type="number" inputmode="decimal" step="0.1" min="0" max="200" placeholder="留空表示只写跑步日" value="${esc(String(cur.plannedKm == null ? '' : cur.plannedKm))}"><span>km</span></div>
            <p class="field-help">计划距离不会自动算作完成，也不会预填实际公里或配速。</p>
          </div>
          <div class="plan-editor-info">实际跑步时填写公里和用时分秒，保存后才计入完成；每公里配速由总秒数自动计算。</div>`;
      }

      function renderPlanPanel() {
        const cur = model[selectedDay];
        if (cur.type === 'strength' && !Array.isArray(cur.exercises)) cur.exercises = [];
        if (cur.type === 'run' && cur.plannedKm === undefined) cur.plannedKm = '';
        const prevBody = layer.el.querySelector('.modal-body');
        const prevScroll = prevBody ? prevBody.scrollTop : 0;
        layer.panel.innerHTML = `${modalHeaderHTML('调整周计划', '按星期安排，只影响之后的计划展示，不会改写已保存的训练记录')}
          <div class="modal-body">
            ${templatesHTML()}
            <div class="plan-editor-heading"><strong>按星期编辑周计划</strong><span>保存后生效</span></div>
            <div class="plan-day-tabs" role="tablist" aria-label="选择星期">
              ${PLAN_ORDER.map(d => `<button class="plan-day-tab${d === selectedDay ? ' active' : ''}" type="button" role="tab" aria-selected="${d === selectedDay}" data-plan-day="${d}"><span>${DAY_SHORT[d]}</span><small>${planTypeLabel(model[d].type)}</small></button>`).join('')}
            </div>
            <div class="plan-type-seg" role="group" aria-label="当天安排">
              ${[['strength', '力量训练'], ['run', '跑步'], ['rest', '休息']].map(([type, label]) => `<button class="plan-type-btn${cur.type === type ? ' active' : ''}" type="button" data-plan-type="${type}" aria-pressed="${cur.type === type}">${label}</button>`).join('')}
            </div>
            ${cur.type === 'strength' ? strengthEditorHTML(cur) : cur.type === 'run' ? runEditorHTML(cur) : `<div class="plan-editor-info">${DAY_NAMES[selectedDay]}安排休息。计划只是安排、不计入完成，当天仍可手动记录力量或跑步。休息日不需要凑训练量。</div>`}
            <div class="form-error" data-plan-error role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-plan-action="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-plan-action="save">保存周计划</button>
          </div>`;
        const newBody = layer.el.querySelector('.modal-body');
        if (newBody && prevScroll > 0) newBody.scrollTop = prevScroll;
      }

      layer.el.addEventListener('input', e => {
        const cur = model[selectedDay];
        if (e.target.matches('[data-plan-ex-index]') && cur.type === 'strength') {
          const idx = Number(e.target.dataset.planExIndex);
          const field = e.target.dataset.planField;
          if (cur.exercises[idx] && ['sets', 'setsMax', 'targetMin', 'targetMax'].includes(field)) cur.exercises[idx][field] = e.target.value;
        } else if (e.target.id === 'planRunKm' && cur.type === 'run') {
          cur.plannedKm = e.target.value;
        }
      });

      layer.el.addEventListener('click', async e => {
        if (planBusy) return;
        const templateBtn = e.target.closest('[data-plan-template]');
        if (templateBtn) {
          const kind = templateBtn.dataset.planTemplate;
          if (kind === 'week') {
            model = planToEditorModel(buildWeeklyTemplatePlan());
            notice = '已载入「周一三五力量 · 周二四六跑步 · 周日休息」模板。点击「保存周计划」后生效；保存时会停用隔日跑规则并清除临时调整/跳过标记，不改已保存成绩。';
            renderPlanPanel();
            return;
          }
          if (kind === 'alternate') {
            const startInput = layer.el.querySelector('#planAltRunStart');
            const startDate = startInput ? startInput.value : '';
            const minDate = addDays(todayStr(), -365);
            const maxDate = addDays(todayStr(), 365);
            if (!isValidDateStr(startDate, 2000, 2100) || startDate < minDate || startDate > maxDate) {
              notice = '请选择有效的隔日跑起始日期（一年内）。';
              renderPlanPanel();
              const err = layer.el.querySelector('[data-plan-error]');
              if (err) { err.textContent = '请选择有效的隔日跑起始日期（今天前后一年内）。'; err.hidden = false; }
              return;
            }
            planBusy = true;
            const ok = await confirmDialog({
              title: '启用每隔一天跑步模板？',
              message: `从 <strong>${startDate}</strong> 起，每隔一天安排跑步、其余天休息；生效日及以后<b>不会叠加</b>周一三五力量或原周模板。当前生效的周模板、临时换日和跳过标记会被替换；已保存的实际训练成绩、体重和饮食记录都不变。当前编辑器里未保存的周计划修改不会保存。`,
              confirmText: '启用隔日跑模板', cancelText: '先不启用'
            });
            planBusy = false;
            if (!ok) return;
            state.planRule = { type: 'alternateRun', startDate };
            state.planOverrides = {};
            state.planSkips = {};
            persistState();
            closeLayer(layer, 'saved');
            renderApp({ resetScroll: false });
            showToast(`已启用每隔一天跑步模板（从 ${startDate} 起）；不会叠加周力量安排，历史成绩不变`);
            return;
          }
        }
        const dayBtn = e.target.closest('[data-plan-day]');
        if (dayBtn) {
          syncPlanFromDOM();
          selectedDay = Number(dayBtn.dataset.planDay);
          renderPlanPanel();
          return;
        }
        const typeBtn = e.target.closest('[data-plan-type]');
        if (typeBtn) {
          syncPlanFromDOM();
          const nextType = typeBtn.dataset.planType;
          const cur = model[selectedDay];
          if (cur.type !== nextType) {
            cur.type = nextType;
            if (nextType === 'strength' && (!Array.isArray(cur.exercises) || cur.exercises.length === 0)) cur.exercises = defaultStrengthPlanExercises();
            if (nextType === 'run' && cur.plannedKm === undefined) cur.plannedKm = '';
          }
          renderPlanPanel();
          return;
        }
        const btn = e.target.closest('[data-plan-action]');
        if (!btn) return;
        syncPlanFromDOM();
        const action = btn.dataset.planAction;
        const cur = model[selectedDay];
        if (action === 'cancel') { closeLayer(layer); return; }
        if (action === 'add-exercise') {
          if (cur.type !== 'strength') return;
          const select = layer.el.querySelector('#planAddSelect');
          if (!select) return;
          const id = select.value;
          if (!id || !EXERCISES[id] || cur.exercises.some(ex => ex.exerciseId === id)) return;
          cur.exercises.push(planDefaultsForExercise(id));
          renderPlanPanel();
          return;
        }
        if (action === 'remove-exercise') {
          if (cur.type !== 'strength') return;
          const idx = Number(btn.dataset.exIndex);
          if (cur.exercises[idx]) cur.exercises.splice(idx, 1);
          renderPlanPanel();
          return;
        }
        if (action === 'save') {
          let error = '';
          let errorDay = selectedDay;
          const cleanPlan = {};
          for (let d = 0; d <= 6; d++) {
            const day = model[d];
            if (day.type === 'strength') {
              if (!Array.isArray(day.exercises) || !day.exercises.length) {
                if (!error) { error = `${DAY_NAMES[d]}的力量计划至少需要 1 个动作。`; errorDay = d; }
                continue;
              }
              const exs = [];
              const seen = new Set();
              let dayOk = true;
              for (const ex of day.exercises) {
                const preset = EXERCISES[ex.exerciseId];
                const getRaw = f => String(ex[f] == null ? '' : ex[f]).trim();
                const setsRaw = getRaw('sets'), setsMaxRaw = getRaw('setsMax'), minRaw = getRaw('targetMin'), maxRaw = getRaw('targetMax');
                const sets = Number(setsRaw), setsMax = Number(setsMaxRaw), targetMin = Number(minRaw), targetMax = Number(maxRaw);
                if (!/^\d+$/.test(setsRaw) || !isInteger(sets) || sets < 1 || sets > 20) { if (!error) { error = `${DAY_NAMES[d]}「${preset.name}」的起始组数需为 1–20 的整数。`; errorDay = d; } dayOk = false; break; }
                if (!/^\d+$/.test(setsMaxRaw) || !isInteger(setsMax) || setsMax < sets || setsMax > 20) { if (!error) { error = `${DAY_NAMES[d]}「${preset.name}」的最多组数需为不小于起始组数且不超过 20 的整数。`; errorDay = d; } dayOk = false; break; }
                if (!/^\d+$/.test(minRaw) || !isInteger(targetMin) || targetMin < 1 || targetMin > 9999) { if (!error) { error = `${DAY_NAMES[d]}「${preset.name}」的目标下限需为 1–9999 的整数。`; errorDay = d; } dayOk = false; break; }
                if (!/^\d+$/.test(maxRaw) || !isInteger(targetMax) || targetMax < targetMin || targetMax > 9999) { if (!error) { error = `${DAY_NAMES[d]}「${preset.name}」的目标上限需为不小于下限且不超过 9999 的整数。`; errorDay = d; } dayOk = false; break; }
                if (seen.has(ex.exerciseId)) { if (!error) { error = `${DAY_NAMES[d]}的力量计划里有重复动作「${preset.name}」。`; errorDay = d; } dayOk = false; break; }
                seen.add(ex.exerciseId);
                exs.push({ exerciseId: ex.exerciseId, sets, setsMax, target: targetMin, targetMin, targetMax });
              }
              if (dayOk) cleanPlan[d] = { type: 'strength', exercises: exs };
            } else if (day.type === 'run') {
              const raw = String(day.plannedKm == null ? '' : day.plannedKm).trim();
              if (raw === '') cleanPlan[d] = { type: 'run', plannedKm: null };
              else {
                const km = Number(raw);
                if (!Number.isFinite(km) || km <= 0 || km > 200) { if (!error) { error = `${DAY_NAMES[d]}的计划距离请填写大于 0 且不超过 200 km 的数字，或留空。`; errorDay = d; } }
                else cleanPlan[d] = { type: 'run', plannedKm: cleanNum(km, 2) };
              }
            } else cleanPlan[d] = { type: 'rest' };
          }
          if (error) {
            selectedDay = errorDay;
            renderPlanPanel();
            const errEl = layer.el.querySelector('[data-plan-error]');
            if (errEl) { errEl.textContent = error; errEl.hidden = false; errEl.scrollIntoView({ block: 'nearest' }); }
            return;
          }
          if (state.planRule && state.planRule.type === 'alternateRun') {
            planBusy = true;
            const ok = await confirmDialog({
              title: '保存周计划并停用隔日跑？',
              message: '当前启用了「每隔一天跑步」模板。保存这份按周计划后，会停用隔日跑规则，并按新的周模板生效；临时换日和跳过标记会清除。已保存的实际训练成绩不变。',
              confirmText: '停用隔日跑并保存', cancelText: '先不保存'
            });
            planBusy = false;
            if (!ok) return;
          }
          state.plan = cleanPlan;
          state.planRule = null;
          state.planOverrides = {};
          state.planSkips = {};
          persistState();
          closeLayer(layer, 'saved');
          renderApp({ resetScroll: false });
          showToast('周计划已更新；临时调整与跳过标记已清除，已保存的训练成绩不变');
        }
      });

      renderPlanPanel();
    }

    function openDayAdjustModal(date = selectedDate) {
      const current = getPlanDay(date);
      const hadOverride = isPlanOverridden(date);
      let type = current.type;
      let plannedKm = current.type === 'run' && current.plannedKm != null ? String(current.plannedKm) : '';
      let strengthEx = current.type === 'strength' ? deepClone(current.exercises) : homeStrengthExercisesCopy();
      const layer = openLayer({ label: '调整这一天', html: '' });

      function renderPanel() {
        const strengthList = strengthEx.map(ex => `<li><span>${EXERCISES[ex.exerciseId].name}</span><b>${formatPlanTarget(ex)}</b></li>`).join('');
        layer.panel.innerHTML = `${modalHeaderHTML('调整这一天', `${dateWithWeekday(date)} · 只影响这一天，周模板不变`)}
          <div class="modal-body">
            <div class="editor-info">修改只保存为当天的临时安排，不改周计划模板，也不影响任何已保存的训练成绩。${hadOverride ? ' 这一天目前已经是临时调整。' : ''}</div>
            <div class="plan-type-seg" role="group" aria-label="这一天安排">
              ${[['strength', '力量训练'], ['run', '跑步'], ['rest', '休息']].map(([t, label]) => `<button class="plan-type-btn${type === t ? ' active' : ''}" type="button" data-day-type="${t}" aria-pressed="${type === t}">${label}</button>`).join('')}
            </div>
            ${type === 'strength' ? `<div class="day-adjust-info"><strong>力量安排 · ${strengthEx.length} 个动作</strong><ul class="day-adjust-plan-list">${strengthList}</ul><p>${current.type === 'strength' ? '沿用当前这一天的力量安排。' : '从居家力量计划带入，不叠加原计划；动作与目标范围可在「调整周计划」编辑模板。'}</p></div>`
              : type === 'run' ? `<div class="field"><label for="dayPlannedKm">跑步计划距离 <span class="field-aside">选填 · km</span></label><div class="input-unit"><input id="dayPlannedKm" type="number" inputmode="decimal" step="0.1" min="0" max="200" placeholder="留空表示只写跑步日" value="${esc(plannedKm)}"><span>km</span></div><p class="field-help">只改这一天的距离提示，不会预填实际成绩。</p></div>`
              : `<div class="plan-editor-info">这一天临时调整为休息。不会产生训练完成，也不会改写周模板；想保留原安排可点「恢复模板」或取消。</div>`}
            <div class="form-error" id="dayAdjustError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            ${hadOverride ? '<button class="btn btn-ghost" type="button" data-day-adjust="reset">恢复模板</button>' : ''}
            <button class="btn btn-ghost" type="button" data-day-adjust="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-day-adjust="save">保存这一天</button>
          </div>`;
      }

      layer.el.addEventListener('input', e => {
        if (e.target.id === 'dayPlannedKm') plannedKm = e.target.value;
      });
      layer.el.addEventListener('click', e => {
        const typeBtn = e.target.closest('[data-day-type]');
        if (typeBtn) { type = typeBtn.dataset.dayType; renderPanel(); return; }
        const btn = e.target.closest('[data-day-adjust]');
        if (!btn) return;
        const action = btn.dataset.dayAdjust;
        if (action === 'cancel') { closeLayer(layer); return; }
        if (action === 'reset') {
          delete state.planOverrides[date];
          if (state.planSkips) delete state.planSkips[date];
          persistState();
          closeLayer(layer, 'reset');
          renderApp({ resetScroll: false });
          showToast('已恢复这一天的模板安排，实际训练成绩不变');
          return;
        }
        let override;
        let error = '';
        if (type === 'strength') {
          if (!strengthEx.length) error = '力量安排至少需要一个动作。';
          else override = { type: 'strength', exercises: deepClone(strengthEx) };
        } else if (type === 'run') {
          const raw = String(plannedKm == null ? '' : plannedKm).trim();
          if (raw === '') override = { type: 'run', plannedKm: null };
          else {
            const km = Number(raw);
            if (!Number.isFinite(km) || km <= 0 || km > 200) error = '跑步计划距离请填写大于 0 且不超过 200 km 的数字，或留空。';
            else override = { type: 'run', plannedKm: cleanNum(km, 2) };
          }
        } else override = { type: 'rest' };
        if (error) {
          const err = layer.el.querySelector('#dayAdjustError');
          err.textContent = error; err.hidden = false; err.scrollIntoView({ block: 'nearest' });
          return;
        }
        state.planOverrides[date] = override;
        if (state.planSkips) delete state.planSkips[date];
        persistState();
        closeLayer(layer, 'saved');
        renderApp({ resetScroll: false });
        showToast(`已把 ${shortDate(date)} 临时调整为${planTypeDayLabel(type)}，仅这一天生效，周模板和实际成绩不变`);
      });
      renderPanel();
    }

    function openSwapDayModal(sourceDate = selectedDate) {
      const today = todayStr();
      const minDate = MIN_RECORD_DATE;
      const maxDate = addDays(today, 13);
      let defaultTarget = addDays(sourceDate, 1);
      if (defaultTarget > maxDate) defaultTarget = addDays(sourceDate, -1);
      if (defaultTarget < minDate) defaultTarget = sourceDate;
      const layer = openLayer({
        label: '临时换日',
        html: `${modalHeaderHTML('临时换日', `${dateWithWeekday(sourceDate)} ↔ 另一天 · 只交换两天的安排`)}
          <div class="modal-body">
            <div class="editor-info">把这一天的计划与另一天对调，只保存为两天的临时调整，<strong>不会改周模板，也不会改任何已保存的成绩</strong>。周末或未来日期的临时安排也可以提前查看。</div>
            <div class="swap-current"><small>${shortDate(sourceDate)} 当前安排</small>${planBadgeHTML(getPlanDay(sourceDate).type)}</div>
            <div class="field">
              <label for="swapTargetDate">与哪一天交换 <span class="field-aside">过去或未来 13 天内</span></label>
              <input class="input" id="swapTargetDate" type="date" min="${minDate}" max="${maxDate}" value="${defaultTarget}">
            </div>
            <div class="form-error" id="swapDayError" role="alert" hidden></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" type="button" data-swap-action="cancel">取消</button>
            <button class="btn btn-primary btn-grow" type="button" data-swap-action="save">交换两天安排</button>
          </div>`
      });
      layer.el.addEventListener('click', e => {
        const btn = e.target.closest('[data-swap-action]');
        if (!btn) return;
        if (btn.dataset.swapAction === 'cancel') { closeLayer(layer); return; }
        const input = layer.el.querySelector('#swapTargetDate');
        const target = input ? input.value : '';
        const err = layer.el.querySelector('#swapDayError');
        const fail = msg => { err.textContent = msg; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
        if (!isValidDateStr(target, 2000, 2100) || target < minDate || target > maxDate) { fail('请选择有效日期（不早于可记录范围，且不超过今天后 13 天）。'); return; }
        if (target === sourceDate) { fail('交换目标不能是同一天，请选择另一天。'); return; }
        const sourcePlan = deepClone(getPlanDay(sourceDate));
        const targetPlan = deepClone(getPlanDay(target));
        state.planOverrides[sourceDate] = targetPlan;
        state.planOverrides[target] = sourcePlan;
        if (state.planSkips) { delete state.planSkips[sourceDate]; delete state.planSkips[target]; }
        persistState();
        closeLayer(layer, 'swapped');
        selectedDate = target;
        activeTab = 'training';
        renderApp({ resetScroll: false });
        showToast(`已临时交换 ${shortDate(sourceDate)} 与 ${shortDate(target)} 的安排；周模板与历史成绩不变`);
      });
    }

    async function skipPlanDate(date) {
      const plan = getPlanDay(date);
      if (plan.type === 'rest') { showToast('这一天本来就是休息日，不需要跳过'); return; }
      const ok = await confirmDialog({
        title: '跳过这一天的安排？',
        message: `将把 <strong>${shortDate(date)} ${DAY_NAMES[weekdayOf(date)]}</strong> 标记为跳过${planTypeDayLabel(plan.type)}。只影响这一天的计划显示，不产生实际训练记录，也不会改周模板；之后可以点「恢复安排」。`,
        confirmText: '跳过这一天', cancelText: '先不跳过'
      });
      if (!ok) return;
      state.planSkips[date] = { at: Date.now(), type: plan.type };
      persistState();
      renderApp({ resetScroll: false });
      showToast(`已跳过 ${shortDate(date)} 的${planTypeLabel(plan.type)}安排；不会生成训练记录，可随时恢复`);
    }

    /* =========================================================
       Navigation + events + init
       ========================================================= */
    function switchTab(tab) {
      if (!['today', 'diet', 'training', 'trends'].includes(tab)) return;
      if (tab === 'today') selectedDate = todayStr();
      activeTab = tab;
      renderApp({ resetScroll: true });
    }

    document.querySelector('.bottom-nav').addEventListener('click', e => {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      switchTab(btn.dataset.tab);
    });

    document.querySelector('.topbar').addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'open-settings') openSettings();
      else if (btn.dataset.action === 'brand-home') switchTab('today');
    });

    storageBannerHost.addEventListener('click', e => {
      const btn = e.target.closest('[data-banner-action]');
      if (!btn) return;
      if (btn.dataset.bannerAction === 'open-settings') openSettings();
      else if (btn.dataset.bannerAction === 'dismiss-load') {
        runtime.loadIssue = null;
        updateStorageBanner();
      }
    });

    appMain.addEventListener('click', e => {
      const dateInput = e.target.closest('input[data-main-date]');
      if (dateInput && typeof dateInput.showPicker === 'function') {
        try { dateInput.showPicker(); } catch (err) { /* native picker unavailable; the date input still works */ }
      }
    });

    appMain.addEventListener('input', e => {
      const field = e.target.closest('[data-sw-field]');
      if (field) handleStrengthFieldInput(field);
    });

    appMain.addEventListener('change', e => {
      const target = e.target;
      if (target.matches('[data-main-date]')) {
        const val = target.value;
        const today = todayStr();
        if (!isValidDateStr(val, 2000, 2100) || val > today || val < MIN_RECORD_DATE) {
          showToast('请选择不晚于今天的有效日期', 'error');
          target.value = selectedDate;
          return;
        }
        if (val !== selectedDate) {
          selectedDate = val;
          renderApp({ resetScroll: true });
        }
      } else if (target.matches('[data-item-qty]')) {
        handleQtyChange(target);
      } else if (target.matches('[data-item-serving-g]')) {
        handleServingGramsChange(target);
      } else if (target.matches('[data-sw-variant]')) {
        handleStrengthVariantChange(target);
      } else if (target.matches('[data-report-week-select]')) {
        const n = Number(target.value);
        if (Number.isFinite(n)) {
          weekReportOffset = Math.max(0, Math.floor(n));
          renderApp({ resetScroll: false });
        }
      } else if (target.matches('[data-report-min-days]')) {
        const n = Number(target.value);
        if (isInteger(n) && n >= 1 && n <= 7) {
          state.settings.reportMinWeightDays = n;
          persistState();
          renderApp({ resetScroll: false });
          showToast(`周报展示规则已更新：每周至少 ${n} 天称重才判断体重趋势；不改任何目标或计划`);
        }
      }
    });

    appMain.addEventListener('click', async e => {
      const swBtn = e.target.closest('[data-sw-action]');
      if (swBtn) {
        if (!swBtn.disabled) await handleStrengthAction(swBtn);
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.action;
      const today = todayStr();
      if (action === 'date-prev') {
        if (selectedDate > MIN_RECORD_DATE) {
          selectedDate = addDays(selectedDate, -1);
          renderApp({ resetScroll: true });
        }
      } else if (action === 'date-next') {
        if (selectedDate < today) {
          selectedDate = addDays(selectedDate, 1);
          if (selectedDate > today) selectedDate = today;
          renderApp({ resetScroll: true });
        }
      } else if (action === 'return-today') {
        selectedDate = today;
        renderApp({ resetScroll: true });
      } else if (action === 'quick-weight') {
        openWeightModal({ date: selectedDate });
      } else if (action === 'quick-meal') {
        activeTab = 'diet';
        renderApp({ resetScroll: true });
        openFoodSearch({ date: selectedDate, meal: preferredMealForNow() });
      } else if (action === 'quick-training') {
        openWorkoutChoice({ date: selectedDate });
      } else if (action === 'open-workout-choice') {
        openWorkoutChoice({ date: selectedDate });
      } else if (action === 'open-library') {
        openFoodSearch({ date: selectedDate, meal: preferredMealForNow() });
      } else if (action === 'supp-tab') {
        const next = btn.dataset.nutrient === 'carbs' ? 'carbs' : 'protein';
        if (next !== supplementNutrient) {
          supplementNutrient = next;
          renderApp();
        }
      } else if (action === 'supp-draft') {
        openSupplementDraftModal({ foodId: btn.dataset.foodId, qty: btn.dataset.qty, servingGrams: btn.dataset.serving, nutrientKey: btn.dataset.nutrient });
      } else if (action === 'edit-budget') {
        openBudgetModal();
      } else if (action === 'open-price-book') {
        openPriceBook();
      } else if (action === 'edit-item-price') {
        openItemPriceModal({ mealId: btn.dataset.meal, itemId: btn.dataset.itemId, date: selectedDate });
      } else if (action === 'open-templates') {
        openTemplatesDrawer({ date: selectedDate, initialTab: 'templates' });
      } else if (action === 'save-meal-template') {
        openSaveTemplateModal({ date: selectedDate, mealId: btn.dataset.meal });
      } else if (action === 'open-pot') {
        openPotFlow({ date: selectedDate, meal: preferredMealForNow() });
      } else if (action === 'go-tab') {
        const tab = btn.dataset.tab;
        if (['today', 'diet', 'training', 'trends'].includes(tab)) {
          if (tab === 'today') selectedDate = today;
          activeTab = tab;
          renderApp({ resetScroll: true });
        }
      } else if (action === 'open-settings') {
        openSettings();
      } else if (action === 'open-onboarding') {
        openOnboarding();
      } else if (action === 'open-strength-log') {
        startStrengthSession(selectedDate);
      } else if (action === 'open-run-log') {
        openRunLogger({ date: selectedDate });
      } else if (action === 'edit-plan') {
        openPlanEditor();
      } else if (action === 'cal-select') {
        const d = btn.dataset.date;
        if (isValidDateStr(d) && d >= MIN_RECORD_DATE && d <= addDays(today, 42)) {
          selectedDate = d;
          activeTab = 'training';
          renderApp({ resetScroll: true });
        }
      } else if (action === 'cal-week') {
        const delta = Number(btn.dataset.delta) === 7 ? 7 : -7;
        let next = addDays(selectedDate, delta);
        const maxDate = addDays(today, 42);
        if (next > maxDate) next = maxDate;
        if (next < MIN_RECORD_DATE) next = MIN_RECORD_DATE;
        selectedDate = next;
        activeTab = 'training';
        renderApp({ resetScroll: true });
      } else if (action === 'cal-today') {
        selectedDate = today;
        activeTab = 'training';
        renderApp({ resetScroll: true });
      } else if (action === 'adjust-day') {
        openDayAdjustModal(selectedDate);
      } else if (action === 'swap-day') {
        openSwapDayModal(selectedDate);
      } else if (action === 'skip-day') {
        await skipPlanDate(selectedDate);
      } else if (action === 'restore-skip') {
        if (state.planSkips && state.planSkips[selectedDate]) delete state.planSkips[selectedDate];
        persistState();
        renderApp({ resetScroll: false });
        showToast('已恢复这一天的计划安排，不会产生自动完成记录');
      } else if (action === 'resume-strength') {
        resumeStrengthSession(btn.dataset.date);
      } else if (action === 'resume-str-editing') {
        if (activeStrengthEdit) { selectedDate = activeStrengthEdit.date; activeTab = 'training'; renderApp({ resetScroll: false }); scrollToStrengthPanel(); }
      } else if (action === 'open-run-snack') {
        openRunSnackModal(btn.dataset.logId);
      } else if (action === 'add-food') {
        openFoodSearch({ date: selectedDate, meal: btn.dataset.meal });
      } else if (action === 'copy-yesterday') {
        await copyYesterdayMeal(btn.dataset.meal);
      } else if (action === 'confirm-meal') {
        confirmMeal(btn.dataset.meal);
      } else if (action === 'load-starter') {
        await loadStarterDrafts();
      } else if (action === 'item-step') {
        stepMealItem(btn.dataset.meal, btn.dataset.itemId, Number(btn.dataset.dir));
      } else if (action === 'remove-item') {
        await removeMealItem(btn.dataset.meal, btn.dataset.itemId);
      } else if (action === 'trend-range') {
        const next = Number(btn.dataset.range);
        if ([7, 30, 90].includes(next)) {
          trendRange = next;
          weightSelectedDate = null;
          renderApp();
        }
      } else if (action === 'weight-point') {
        const d = btn.dataset.date;
        if (isValidDateStr(d)) {
          weightSelectedDate = d;
          renderApp({ resetScroll: false });
        }
      } else if (action === 'toggle-diet-complete') {
        const d = btn.dataset.date;
        if (isValidDateStr(d) && d <= today) {
          const next = !(state.dietCompleteDays && state.dietCompleteDays[d] === true);
          if (!state.dietCompleteDays) state.dietCompleteDays = {};
          if (next) state.dietCompleteDays[d] = true;
          else delete state.dietCompleteDays[d];
          persistState();
          renderApp({ resetScroll: false });
          showToast(next ? `${shortDate(d)} 已标记「当天饮食已记全」，计入周报日均与达标率分母` : `${shortDate(d)} 已取消「当天饮食已记全」，不再计入日均与达标率`);
        }
      } else if (action === 'report-week-prev') {
        const maxOffset = reportWeekMaxOffset();
        if (weekReportOffset < maxOffset) {
          weekReportOffset += 1;
          renderApp({ resetScroll: false });
        }
      } else if (action === 'report-week-next') {
        if (weekReportOffset > 0) {
          weekReportOffset -= 1;
          renderApp({ resetScroll: false });
        }
      } else if (action === 'report-preview-adjust') {
        openReportAdjustPreview(buildWeeklyReport(weekReportOffset));
      } else if (action === 'weight-edit') {
        openWeightModal({ editDate: btn.dataset.date });
      } else if (action === 'weight-delete') {
        await deleteWeight(btn.dataset.date);
      } else if (action === 'log-edit') {
        const date = btn.dataset.date;
        const logId = btn.dataset.logId;
        const logs = state.workouts[date] || [];
        const found = logs.find(l => l.id === logId);
        if (found) {
          const copy = JSON.parse(JSON.stringify(found));
          if (copy.type === 'run') openRunLogger({ log: copy });
          else beginStrengthEdit(copy);
        }
      } else if (action === 'log-delete') {
        await deleteWorkoutLog(btn.dataset.date, btn.dataset.logId);
      }
    });

    function checkDayRollover() {
      const t = todayStr();
      if (t === lastKnownToday) return;
      const wasOnOldToday = selectedDate === lastKnownToday || selectedDate > t;
      lastKnownToday = t;
      if (wasOnOldToday) selectedDate = t;
      if (!modalStack.length) renderApp();
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { checkDayRollover(); updateRestTimerUI(); }
    });
    window.addEventListener('focus', updateRestTimerUI);
    setInterval(checkDayRollover, 60000);
    setInterval(updateRestTimerUI, 250);

    function init() {
      const brandLogo = document.getElementById('brandLogo');
      if (brandLogo) brandLogo.innerHTML = BRAND_SVG;
      const settingsIcon = document.getElementById('settingsIcon');
      if (settingsIcon) settingsIcon.innerHTML = icon('settings', 21);
      const navIcons = { today: 'sun', diet: 'bowl', training: 'dumbbell', trends: 'trend' };
      document.querySelectorAll('[data-nav-icon]').forEach(el => {
        el.innerHTML = icon(navIcons[el.dataset.navIcon] || 'info', 21);
      });

      loadStoredState();
      const t = todayStr();
      selectedDate = t;
      lastKnownToday = t;
      renderApp({ resetScroll: true });
      if (!state.settings.onboarded) {
        openOnboarding();
        if (runtime.loadIssue) {
          messageDialog({
            title: '本机原有数据无法读取',
            tone: 'warn',
            html: '<p>浏览器里原有的一份数据未能通过校验，所以这次先以空白数据启动，原始内容还没有被主动删除。</p><p>如果之前导出过 JSON 备份，可以关闭此提示后，到右上角「设置 → 数据与备份」恢复。继续保存新记录会覆盖原来无法读取的数据。</p>'
          });
        }
      }
    }

    /* ---------- PWA update bridge: save drafts before prompting a refresh ---------- */
    function pwaDraftCounts() {
      let strength = 0, meal = 0;
      for (const draft of Object.values(state.strengthDrafts || {})) {
        if (draft && Array.isArray(draft.exercises)) strength += 1;
      }
      for (const day of Object.values(state.meals || {})) {
        for (const m of Object.values(day)) if (m && m.status === 'draft' && Array.isArray(m.items) && m.items.length) meal += 1;
      }
      return {
        strength, meal,
        prep: Object.keys(state.mealPrepDrafts || {}).length,
        runSnack: Object.keys(state.runSnackDrafts || {}).length
      };
    }

    function pwaPrepareUpdate() {
      if (modalStack.length) return { ok: false, reason: 'modal-open' };
      const active = document.activeElement;
      if (active && typeof active.matches === 'function' && active.matches('[data-item-qty],[data-item-serving-g],[data-sw-variant]')) {
        try { active.dispatchEvent(new Event('change', { bubbles: true })); } catch (err) { /* commit attempt only */ }
      }
      const saved = persistState();
      if (!saved) return { ok: false, reason: runtime.blocked ? 'storage-blocked' : 'write-failed' };
      return { ok: true, savedAt: Date.now(), drafts: pwaDraftCounts() };
    }

    async function pwaPromptUpdate() {
      const prepared = pwaPrepareUpdate();
      if (!prepared.ok) return prepared;
      const d = prepared.drafts;
      const time = new Date(prepared.savedAt).toLocaleTimeString('zh-CN', { hour12: false });
      const confirmed = await confirmDialog({
        title: '新版本已准备好',
        message: `已先将当前记录与草稿保存到本机（${esc(time)}）：力量草稿 ${d.strength} 份、饮食草稿 ${d.meal} 个、备餐草稿 ${d.prep} 个、跑后加餐草稿 ${d.runSnack} 个。<br>刷新只会加载新版本静态资源并更新离线缓存，不会清除个人记录、设置或草稿。`,
        confirmText: '刷新并更新', cancelText: '稍后'
      });
      return { ok: true, confirmed, savedAt: prepared.savedAt, drafts: d };
    }

    window.LYC_PWA_BRIDGE = Object.freeze({
      prepareUpdate: pwaPrepareUpdate,
      promptUpdate: pwaPromptUpdate,
      notify: (message, type) => showToast(message, type === 'error' ? 'error' : 'default'),
      hasOpenModal: () => modalStack.length > 0,
      getStateSummary: () => pwaDraftCounts()
    });

    init();
  })();
