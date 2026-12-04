// Переключение экранов: вход, кухня, итог смены, магазин.
import * as S from './state.js';
import { RANKS, STATIONS, RANK_BAR_HEAD_START, SHIFT_SIZE, MISSION_POINTS } from './config.js';
import { newDay, missionDone, settle } from './missions.js';
import { renderKitchen } from './kitchen-screen.js';
import { renderShop } from './shop.js';
import { initDemo } from './demo.js';
import { openBook } from './book.js';
import { h, icon, fmtMult, pts, toast } from './ui.js';

const app = {
  week: null,
  screen: 'home',
  root: null,

  async loadWeek(n) {
    const res = await fetch(`data/week-${n}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Не нашёл data/week-${n}.json`);
    this.week = await res.json();
    S.update((s) => { s.week = n; });
  },

  rank() { return S.currentRank(); },

  // Игровой день: новый, если сменилась дата или неделя.
  ensureDay() {
    const s = S.get();
    // Новый день, если сменились дата или неделя, или в данных недели больше нет гостя или миссии дня.
    const stale = (d) => d.guests.some((id) => !this.week.guests.some((g) => g.id === id))
      || d.missions.some((id) => !this.week.missions.some((m) => m.id === id));
    if (!s.day || s.day.date !== S.todayISO() || s.day.week !== this.week.id || (!s.day.done && stale(s.day))) {
      S.update((st) => { st.day = newDay(this.week, this.rank().id); });
    }
    return S.get().day;
  },

  resetDay() {
    S.update((s) => { s.day = null; });
    this.ensureDay();
  },

  // Закрыть смену и начислить баллы один раз.
  finishShift() {
    const day = this.ensureDay();
    if (day.done) return day;
    const r = settle(day, this.week, this.rank());
    S.update((s) => {
      s.day.done = true;
      s.day.base = r.base;
      s.day.mult = r.mult;
      s.day.earned = r.total;
      s.points += r.total;
    });
    return S.get().day;
  },

  go(name) {
    this.screen = name;
    const root = this.root;
    root.replaceChildren();
    root.className = 'screen';
    root.scrollTop = 0;
    document.getElementById('overlay').replaceChildren();
    if (name === 'home') renderHome(this, root);
    else if (name === 'kitchen') renderKitchen(this, root);
    else if (name === 'summary') renderSummary(this, root);
    else if (name === 'shop') renderShop(this, root);
  },

  refresh() { this.go(this.screen); },
};

// ---------- Экран 1. Вход ----------

// Что откроет ранг: станция и её ингредиенты из данных недели, например «гриль: бекон».
function opensText(r, week) {
  const st = STATIONS.find((x) => x.minRank === r.id);
  const items = week.ingredients.filter((x) => x.minRank === r.id).map((x) => x.name.toLowerCase());
  if (!st) return r.opens;
  return items.length ? `${st.name.toLowerCase()}: ${items.join(', ')}` : st.name.toLowerCase();
}

function rankBar(paidWeeks, week) {
  const r = S.rankOf(paidWeeks);
  const i = RANKS.indexOf(r);
  if (i === RANKS.length - 1) {
    return { from: r, goal: r, fill: 1, ticks: [], note: 'Максимальный ранг. Открыты все ингредиенты' };
  }
  const goal = RANKS[Math.min(i + 2, RANKS.length - 1)];
  const span = goal.weeks - r.weeks;
  const pos = (w) => RANK_BAR_HEAD_START + (1 - RANK_BAR_HEAD_START) * (w - r.weeks) / span;
  const next = RANKS[i + 1];
  const left = next.weeks - paidWeeks;
  const ticks = RANKS.slice(i + 1, RANKS.indexOf(goal)).map((x) => ({ name: x.name, at: pos(x.weeks) }));
  return {
    from: r, goal, fill: pos(paidWeeks), ticks,
    note: `${next.name} через ${left} ${left === 1 ? 'неделю' : left < 5 ? 'недели' : 'недель'} заказов. Откроется ${opensText(next, week)}`,
  };
}

function missionCard(app, m, day) {
  const p = Math.min(day.progress[m.id] || 0, m.target);
  const done = missionDone(day, m);
  return h('li', { class: `mission ${done ? 'is-done' : ''}` },
    h('span', { class: 'mission-check' }, done ? icon('check') : ''),
    h('span', { class: 'mission-text' }, m.text),
    h('span', { class: 'mission-count' }, `${p}/${m.target}`),
    h('span', { class: 'badge-points' }, `+${MISSION_POINTS}`),
  );
}

function renderHome(app, root) {
  const s = S.get();
  const day = app.ensureDay();
  const rank = app.rank();
  const w = app.week;
  const bar = rankBar(s.paidWeeks, w);
  const missions = day.missions.map((id) => w.missions.find((m) => m.id === id)).filter(Boolean);

  let cta;
  if (day.done) {
    cta = h('div', { class: 'cta-block' },
      h('p', { class: 'muted center' }, 'Смена на сегодня закрыта. Новые гости завтра'),
      h('button', { class: 'btn btn-primary', onclick: () => app.go('shop') }, 'В магазин'),
    );
  } else if (day.idx > 0) {
    cta = h('button', { class: 'btn btn-primary', onclick: () => app.go(day.idx >= SHIFT_SIZE ? 'summary' : 'kitchen') },
      day.idx >= SHIFT_SIZE ? 'Итог смены' : `Продолжить · гость ${day.idx + 1} из ${SHIFT_SIZE}`);
  } else {
    cta = h('button', { class: 'btn btn-primary', onclick: () => app.go('kitchen') }, 'Начать готовить');
  }

  root.append(
    h('header', { class: 'hero' },
      h('img', { class: 'hero-img', src: 'img/scenes/kitchen.jpg', alt: '' }),
      h('div', { class: 'hero-row' },
        h('div', {},
          h('p', { class: 'caps' }, 'Кухня Grow Food'),
          h('h1', { class: 'hero-title' }, 'Шеф дня'),
        ),
        h('button', { class: 'points-pill', onclick: () => app.go('shop'), 'aria-label': `Баланс ${pts(s.points)}, открыть магазин` },
          h('span', { class: 'points-num' }, s.points), ' ', h('span', {}, pts(s.points).split(' ')[1])),
      ),
    ),

    h('div', { class: 'stack pad' },
      h('section', { class: 'card rank-card' },
        h('div', { class: 'rank-head' },
          h('h3', {}, bar.from === bar.goal ? bar.from.name : `${bar.from.name} → ${bar.goal.name}`),
          h('span', { class: 'mult' }, `баллы ${fmtMult(rank.mult)}`),
        ),
        h('div', { class: 'rank-bar', role: 'progressbar', 'aria-valuenow': Math.round(bar.fill * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 },
          h('div', { class: 'rank-fill', style: { width: `${Math.round(bar.fill * 100)}%` } }),
          ...bar.ticks.map((t) => h('span', { class: 'rank-tick', style: { left: `${t.at * 100}%` }, title: t.name })),
        ),
        bar.ticks.length ? h('div', { class: 'rank-ticks-labels' },
          ...bar.ticks.map((t) => h('span', { style: { left: `${t.at * 100}%` } }, t.name))) : null,
        h('p', { class: 'muted small' }, bar.note),
      ),

      h('section', {},
        h('div', { class: 'section-head' },
          h('h3', {}, 'Миссии дня'),
          h('span', { class: 'muted small' }, `до ${MISSION_POINTS * 3} баллов ${fmtMult(rank.mult)}`),
        ),
        h('ul', { class: 'missions' }, ...missions.map((m) => missionCard(app, m, day))),
      ),

      cta,
      h('button', { class: 'btn btn-ghost', onclick: () => openBook(app) }, 'Книга рецептов'),
    ),
  );
}

// ---------- Итог смены ----------

function renderSummary(app, root) {
  const day = app.finishShift();
  const w = app.week;
  const s = S.get();
  const missions = day.missions.map((id) => w.missions.find((m) => m.id === id)).filter(Boolean);
  const doneCount = missions.filter((m) => missionDone(day, m)).length;

  root.append(
    h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', onclick: () => app.go('home'), 'aria-label': 'На главную' }, icon('back')),
      h('h2', {}, 'Итог смены'),
    ),
    h('div', { class: 'stack pad' },
      h('section', { class: 'card summary-hero' },
        h('p', { class: 'caps' }, `Выполнено миссий: ${doneCount} из ${missions.length}`),
        h('p', { class: 'formula' },
          h('span', {}, `+${day.base} × ${String(day.mult).replace('.', ',')} =`),
          h('span', { class: 'badge-points big' }, pts(day.earned)),
        ),
        h('p', { class: 'muted small' }, `Баланс: ${pts(s.points)}`),
      ),

      h('section', {},
        h('h3', {}, 'Гости смены'),
        h('ul', { class: 'shift-results' },
          ...day.results.map((r, i) => h('li', { class: `res res-${r.tone}` },
            h('span', { class: 'res-n' }, `${i + 1}`),
            h('span', { class: 'res-dish' }, r.text),
            h('span', { class: 'res-acc' }, `${r.accuracy}%`),
          )),
        ),
      ),

      h('section', {},
        h('h3', {}, 'Миссии дня'),
        h('ul', { class: 'missions' }, ...missions.map((m) => missionCard(app, m, day))),
      ),

      h('p', { class: 'muted center small' }, 'На сегодня смена закрыта. Новые гости и миссии завтра'),
      h('button', { class: 'btn btn-primary', onclick: () => app.go('shop') }, 'В магазин'),
      h('button', { class: 'btn btn-ghost', onclick: () => app.go('home') }, 'На главную'),
    ),
  );
}

// ---------- Запуск ----------

async function start() {
  app.root = document.getElementById('screen');
  S.load();
  try {
    await app.loadWeek(S.get().week || 1);
  } catch (e) {
    app.root.append(h('div', { class: 'pad' },
      h('h2', {}, 'Не удалось загрузить неделю'),
      h('p', { class: 'muted' }, 'Откройте игру через локальный сервер: cd prototype && python3 -m http.server 8000'),
    ));
    console.warn(e);
    return;
  }
  initDemo(app);
  app.go('home');
}

// На десктопе телефон 390×844 целиком уменьшается под высоту окна, раскладка как на телефоне.
function fitPhone() {
  const phone = document.getElementById('phone');
  if (window.innerWidth <= 500) { phone.style.zoom = ''; return; }
  phone.style.zoom = String(Math.min(1, (window.innerHeight - 72) / 864));
}
window.addEventListener('resize', fitPhone);
fitPhone();

window.addEventListener('error', (e) => toast(`Ошибка: ${e.message}`));
start();
