// Заказ, сборка на доске и подсчёт точности.
import { ACCURACY, FRY } from './config.js';

// Ячейки по краю прилавка 5×5. В центре (ряды 2-4, колонки 2-4) доска.
const EDGE = [
  ...[1, 2, 3, 4, 5].map((c) => [1, c]),
  [2, 1], [3, 1], [4, 1], [2, 5], [3, 5], [4, 5],
  ...[1, 2, 3, 4, 5].map((c) => [5, c]),
];

// Раскладка прилавка. Если у ингредиентов есть slot [ряд, колонка], ставим туда:
// так прилавок совпадает с нарисованной картинкой. Иначе раскладываем по типу.
export function layoutCounter(ingredients) {
  const key = (r, c) => `${r}-${c}`;
  const placed = new Map();
  const free = [];
  ingredients.forEach((i) => {
    if (i.slot && !placed.has(key(...i.slot))) placed.set(key(...i.slot), i);
    else free.push(i);
  });
  if (free.length) {
    const order = ['protein', 'grain', 'side', 'dessert', 'sauce', 'base'];
    free.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    EDGE.forEach(([r, c]) => { if (!placed.has(key(r, c)) && free.length) placed.set(key(r, c), free.shift()); });
    if (free.length) console.warn('На прилавке 16 лотков, не влезли:', free.map((i) => i.id));
  }
  return EDGE.map(([row, col]) => ({ ing: placed.get(key(row, col)) || null, row, col }));
}

// Заказ гостя = рецепт из книги + просьбы: «без», «побольше», «добавьте».
export function fullOrder(guest, week) {
  const recipe = week.recipes.find((r) => r.id === guest.recipe);
  const no = guest.no || [];
  const add = guest.add || [];
  return {
    recipe,
    dish: recipe.dish,
    base: week.dishes[recipe.dish].base,
    need: [...recipe.items.filter((id) => !no.includes(id)), ...add],
    no,
    more: guest.more || [],
    add,
  };
}

// Ранг, с которого доступен рецепт: по самому «старшему» ингредиенту.
export function recipeRank(recipe, week) {
  const ids = [...recipe.items, week.dishes[recipe.dish].base];
  return Math.max(1, ...ids.map((id) => week.ingredients.find((x) => x.id === id)?.minRank || 1));
}

// Каждая порция занимает своё место в стопке слоёв, от низа к верху.
export function emptyBoard() {
  return { base: null, layers: [] };
}

export function portionCount(board, id) {
  return board.layers.filter((layer) => layer.id === id).length;
}

export function groupedLayers(board) {
  const groups = new Map();
  for (const layer of board.layers) {
    const group = groups.get(layer.id);
    if (!group) {
      groups.set(layer.id, { ...layer, qty: 1 });
      continue;
    }
    group.qty += 1;
    if (layer.cook && layer.cook !== 'ok') group.cook = layer.cook;
  }
  return [...groups.values()];
}

export function tapIngredient(board, ing) {
  if (ing.kind === 'base') {
    if (board.base === ing.id) return 'max';
    board.base = ing.id; // другая подложка заменяет текущую
    return 'base';
  }
  const qty = portionCount(board, ing.id);
  if (qty >= 2) return 'max';
  board.layers.push({ id: ing.id });
  return qty ? 'more' : 'add';
}

// Степень прожарки по доле времени на сковороде.
export function doneness(p) {
  if (p < FRY.okFrom) return 'raw';
  if (p <= FRY.okTo) return 'ok';
  return 'burnt';
}

// Каждая снятая со сковороды порция становится новым слоем.
export function addCooked(board, id, qty, cook) {
  const count = Math.min(qty, 2 - portionCount(board, id));
  for (let i = 0; i < count; i++) board.layers.push({ id, cook });
}

export function removeLayer(board, id, portion) {
  if (portion) {
    board.layers = board.layers.filter((layer) => layer !== portion);
    return;
  }
  if (board.base === id) board.base = null;
  board.layers = board.layers.filter((l) => l.id !== id);
}

export function isEmpty(board) {
  return !board.base && board.layers.length === 0;
}

// Точность: старт 100, штрафы из config, минимум 0.
export function score(board, order, week) {
  const name = (id) => (week.ingredients.find((x) => x.id === id)?.name || id).toLowerCase();
  const lines = [];
  let acc = ACCURACY.start;
  const minus = (type, id, text, d) => { acc -= d; lines.push({ type, id, text, delta: -d }); };
  const layers = groupedLayers(board);
  const onBoard = layers.map((l) => l.id);

  if (board.base !== order.base) {
    minus('noBase', order.base, `Нет основы: ${name(order.base)}`, ACCURACY.missing);
    if (board.base) minus('wrongBase', board.base, `Не та основа: ${name(board.base)}`, ACCURACY.extra);
  }
  for (const id of order.need) {
    if (!onBoard.includes(id)) minus('missing', id, `Не хватает: ${name(id)}`, ACCURACY.missing);
  }
  for (const id of order.more) {
    const l = layers.find((x) => x.id === id);
    if (l && l.qty < 2) minus('notMore', id, `Мало: ${name(id)}, просили побольше`, ACCURACY.notMore);
  }
  for (const l of layers) {
    if (!order.need.includes(l.id) || !l.cook || l.cook === 'ok') continue;
    if (l.cook === 'raw') minus('raw', l.id, `Не дожарено: ${name(l.id)}`, ACCURACY.cook);
    else minus('burnt', l.id, `Подгорело: ${name(l.id)}`, ACCURACY.cook);
  }
  for (const id of onBoard) {
    if (order.no.includes(id)) minus('forbidden', id, `Просили без: ${name(id)}`, ACCURACY.forbidden);
    else if (!order.need.includes(id)) minus('extra', id, `Лишнее: ${name(id)}`, ACCURACY.extra);
  }

  acc = Math.max(0, acc);
  let verdict = 'Гость недоволен';
  let tone = 'bad';
  if (acc >= ACCURACY.exactFrom) { verdict = 'Точно!'; tone = 'great'; }
  else if (acc >= ACCURACY.goodFrom) { verdict = 'Хорошо'; tone = 'good'; }
  return { accuracy: acc, verdict, tone, lines };
}

// Реакция гостя: одна живая фраза по самой заметной ошибке.
// Названия стоят в именительном падеже, поэтому фразы построены так, чтобы склонять не пришлось.
const PERFECT = ['То что надо! Спасибо!', 'Идеально, приду ещё!', 'Ммм, прям как я люблю!'];
const PRIORITY = ['forbidden', 'wrongBase', 'noBase', 'missing', 'burnt', 'raw', 'notMore', 'extra'];

// fem: гостья, тогда «просила», «заказывала».
export function reaction(res, week, fem = false) {
  if (res.accuracy === 100) return PERFECT[Math.floor(Math.random() * PERFECT.length)];
  const name = (id) => (week.ingredients.find((x) => x.id === id)?.name || id).toLowerCase();
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const a = fem ? 'а' : '';
  const main = PRIORITY.map((t) => res.lines.find((l) => l.type === t)).find(Boolean);
  let why = '';
  if (main) {
    const n = name(main.id);
    why = {
      forbidden: `Ой, тут ${n}, а я просил${a} без!`,
      wrongBase: `Я заказывал${a} другое блюдо!`,
      noBase: 'А на чём это всё?',
      missing: `А где ${n}?`,
      burnt: 'Ой, подгорело!',
      raw: 'Сыровато… Не дожарили',
      notMore: `${cap(n)} есть, но я просил${a} побольше`,
      extra: `А ${n} тут зачем?`,
    }[main.type];
  }
  if (res.tone === 'great' && main?.type === 'burnt') return 'Вкусно, но чуть подгорело';
  if (res.tone === 'great' && main?.type === 'raw') return 'Вкусно, но чуть сыровато';
  if (res.tone === 'great') return `Вкусно! ${why}`;
  if (res.tone === 'good') return `Неплохо. ${why}`;
  return why || 'Так не пойдёт…';
}
