// Миссии дня, сборка смены и начисление баллов.
import { SHIFT_SIZE, MISSIONS_PER_DAY, MISSION_POINTS, ACCURACY } from './config.js';
import { todayISO } from './state.js';
import { fullOrder } from './kitchen.js';

function shuffle(a) {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Случайные гости с учётом ранга: гости своего ранга выпадают чаще.
function pickGuests(pool, rank, weekRecipe) {
  const eligible = pool.filter((g) => g.minRank <= rank);
  const bag = [];
  eligible.forEach((g) => {
    const w = g.minRank === rank ? 3 : 1;
    for (let i = 0; i < w; i++) bag.push(g);
  });
  const ranked = [...new Set(shuffle(bag))];
  const picked = ranked.slice(0, SHIFT_SIZE);
  const featured = ranked.find((g) => g.recipe === weekRecipe);
  if (featured && !picked.some((g) => g.recipe === weekRecipe)) {
    picked[Math.floor(Math.random() * picked.length)] = featured;
  }
  return picked;
}

// Сколько гостей смены могут закрыть миссию.
function capacity(m, guests, week) {
  const orders = guests.map((g) => fullOrder(g, week));
  switch (m.type) {
    case 'dish': return orders.filter((o) => o.dish === m.dish).length;
    case 'ingredient': return orders.filter((o) => o.need.includes(m.ingredient)).length;
    default: return guests.length; // perfect, exact
  }
}

// Новый игровой день: 5 гостей и 3 миссии, которые реально выполнить с этими гостями.
export function newDay(week, rank) {
  const missionPool = week.missions.filter((m) => (m.minRank || 1) <= rank);
  let best = null;
  for (let attempt = 0; attempt < 300; attempt++) {
    const guests = pickGuests(week.guests, rank, week.weekDish?.recipe);
    const missions = shuffle(missionPool).filter((m) => capacity(m, guests, week) >= m.target).slice(0, MISSIONS_PER_DAY);
    if (missions.length === MISSIONS_PER_DAY) { best = { guests, missions }; break; }
    if (!best || missions.length > best.missions.length) best = { guests, missions };
  }
  return {
    date: todayISO(),
    week: week.id,
    guests: best.guests.map((g) => g.id),
    missions: best.missions.map((m) => m.id),
    progress: Object.fromEntries(best.missions.map((m) => [m.id, 0])),
    idx: 0,
    results: [],
    done: false,
    earned: 0,
    base: 0,
    mult: 1,
  };
}

// Засчитываем поданный заказ в миссии.
export function applyResult(day, week, result) {
  if (result.accuracy < ACCURACY.goodFrom) return [];
  const changed = [];
  for (const id of day.missions) {
    const m = week.missions.find((x) => x.id === id);
    if (!m) continue;
    let ok = false;
    if (m.type === 'dish') ok = result.dish === m.dish && result.baseOk;
    if (m.type === 'ingredient') ok = result.items.includes(m.ingredient);
    if (m.type === 'perfect') ok = result.accuracy === 100;
    if (m.type === 'exact') ok = result.accuracy >= ACCURACY.exactFrom;
    if (ok && day.progress[id] < m.target) {
      day.progress[id] += 1;
      changed.push(id);
    }
  }
  return changed;
}

export function missionDone(day, m) {
  return (day.progress[m.id] || 0) >= m.target;
}

// Итог смены: 10 базовых баллов за миссию, потом × множитель ранга.
export function settle(day, week, rank) {
  const done = day.missions.filter((id) => {
    const m = week.missions.find((x) => x.id === id);
    return m && missionDone(day, m);
  }).length;
  const base = Math.min(done * MISSION_POINTS, MISSIONS_PER_DAY * MISSION_POINTS);
  return { base, mult: rank.mult, total: Math.round(base * rank.mult) };
}
