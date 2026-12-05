// Состояние игры. localStorage обёрнут в try/catch: без него игра работает в памяти.
import { RANKS, TUTORIAL_POINTS } from './config.js';

const KEY = 'shef-dnya.v1';

export function todayISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function defaults() {
  return {
    points: 0,
    paidWeeks: 0,             // оплаченные недели, от них растёт ранг
    lastOrderDate: todayISO(),// первая доставка: от неё считаем 30 дней жизни баллов
    cart: [],                 // блюда за баллы к следующему заказу
    payNext: 0,               // баллы, отложенные на оплату следующего заказа (1 балл = 1 ₽)
    tutorialDone: false,
    day: null,                // игровой день: смена, миссии, прогресс
  };
}

let memory = null;

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      delete saved.week;
      return { ...defaults(), ...saved };
    }
  } catch (e) { /* нет доступа к localStorage */ }
  return null;
}

export function load() {
  memory = read() || memory || defaults();
  return memory;
}

export function get() {
  return memory || load();
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* играем без сохранения */ }
}

export function update(fn) {
  fn(get());
  save();
  return memory;
}

export function completeTutorial() {
  if (get().tutorialDone) return false;
  const stored = read();
  if (stored?.tutorialDone) { memory = stored; return false; }
  update((s) => {
    s.tutorialDone = true;
    s.points += TUTORIAL_POINTS;
  });
  return true;
}

export function resetAll() {
  memory = defaults();
  try { localStorage.removeItem(KEY); } catch (e) { /* ничего */ }
  return memory;
}

export function rankOf(paidWeeks) {
  let r = RANKS[0];
  for (const x of RANKS) if (paidWeeks >= x.weeks) r = x;
  return r;
}

export function currentRank() {
  return rankOf(get().paidWeeks);
}
