// Переключение экранов: вход, кухня, итог смены, магазин.
import * as S from './state.js';
import { RANKS, RANK_BAR_HEAD_START, SHIFT_SIZE, MISSION_POINTS, MISSIONS_PER_DAY, TUTORIAL_POINTS } from './config.js';
import { newDay, missionDone, settle } from './missions.js';
import { renderKitchen } from './kitchen-screen.js';
import { renderShop } from './shop.js';
import { initDemo } from './demo.js';
import { renderBook } from './book.js';
import { renderMenu } from './menu.js';
import { h, icon, fmtMult, plural, pts, toast } from './ui.js';

const app = {
  week: null,
  screen: 'home',
  root: null,

  rank() { return S.currentRank(); },

  points() { return S.get().points; },

  // Старые смены другой недели заменяются. Баланс и ранг хранятся отдельно.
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
    if (name === 'tutorial' && S.get().tutorialDone) name = 'home';
    this.screen = name;
    const root = this.root;
    root.replaceChildren();
    root.className = 'screen';
    root.scrollTop = 0;
    document.getElementById('overlay').replaceChildren();
    if (name === 'home') renderHome(this, root);
    else if (name === 'kitchen') renderKitchen(this, root);
    else if (name === 'tutorial') renderKitchen(this, root, { tutorial: true });
    else if (name === 'tutorial-result') renderTutorialResult(this, root);
    else if (name === 'summary') renderSummary(this, root);
    else if (name === 'book') renderBook(this, root);
    else if (name === 'shop') renderShop(this, root);
  },

  refresh() { this.go(this.screen); },
};

// ---------- Экран 1. Вход ----------

function rankBar(paidWeeks, rank) {
  const from = RANKS[0];
  const goal = RANKS.at(-1);
  const next = RANKS.find((r) => r.id > rank.id);
  const pos = (weeks) => RANK_BAR_HEAD_START + (1 - RANK_BAR_HEAD_START) * Math.min(weeks / goal.weeks, 1);
  const bar = { from, goal, fill: pos(paidWeeks), ticks: RANKS.slice(1).map((r) => ({ rank: r, at: pos(r.weeks) })) };
  if (!next) return bar;
  const left = next.weeks - paidWeeks;
  return {
    ...bar,
    note: `До ранга «${next.name}» · ${left} ${plural(left, 'неделя', 'недели', 'недель')} заказов`,
  };
}

function missionCard(m, day) {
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
  const bar = rankBar(s.paidWeeks, rank);
  const missions = day.missions.map((id) => w.missions.find((m) => m.id === id)).filter(Boolean);

  let destination = 'kitchen';
  let action = 'Начать готовить';
  let shift = `${SHIFT_SIZE} гостей за смену`;
  if (w.tutorial && !s.tutorialDone) {
    destination = 'tutorial';
    action = 'Пройти обучение';
    shift = `Пройди обучение и получи +${pts(TUTORIAL_POINTS)}`;
  } else if (day.done) {
    destination = 'shop';
    action = 'В магазин';
    shift = 'Смена закрыта. Новые гости завтра';
  } else if (day.idx > 0) {
    if (day.idx >= SHIFT_SIZE) {
      destination = 'summary';
      action = 'Итог смены';
      shift = 'Все гости обслужены';
    } else {
      action = 'Продолжить смену';
      shift = `Гость ${day.idx + 1} из ${SHIFT_SIZE}`;
    }
  }

  renderMenu(app, root,
    h('section', { class: 'home-intro' },
      h('img', { class: 'home-art', src: 'img/menu/kitchen.webp', alt: '', width: 800, height: 589, fetchpriority: 'high' }),
      h('h1', { class: 'menu-title', tabindex: '-1' }, 'Шеф дня'),
      h('p', { class: 'home-shift' }, shift),
      h('button', { type: 'button', class: 'menu-action home-play', onclick: () => app.go(destination) }, action, icon('forward')),
    ),
    h('section', { class: 'rank-card', 'aria-label': 'Ранг' },
      h('div', { class: 'rank-head' },
        icon('chef'),
        h('h2', {}, `${bar.from.name} → ${bar.goal.name}`),
        h('span', { class: 'rank-mult', 'aria-label': `Множитель баллов ${rank.mult}` }, fmtMult(rank.mult)),
      ),
      h('div', { class: 'rank-journey' },
        h('div', { class: 'rank-bar', role: 'progressbar', 'aria-label': 'Прогресс до ранга Шеф', 'aria-valuenow': Math.round(bar.fill * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 },
          h('div', { class: 'rank-fill', style: { width: `${bar.fill * 100}%` } }),
        ),
        h('ul', { class: 'rank-stops', 'aria-label': 'Ранги и множители' }, ...bar.ticks.map(({ rank: stop, at }) =>
          h('li', {
            class: `rank-stop${stop.id <= rank.id ? ' is-reached' : ''}`,
            style: { left: `${at * 100}%` },
            'aria-current': stop.id === rank.id ? 'step' : null,
          },
            h('span', { class: 'rank-dot', 'aria-hidden': 'true' }, stop.id <= rank.id ? icon('check') : null),
            h('span', { class: 'rank-stop-label' }, stop.name, h('b', {}, fmtMult(stop.mult))),
          ),
        )),
      ),
      bar.note ? h('p', { class: 'rank-note' }, bar.note) : null,
    ),
    h('section', { class: 'home-missions' },
      h('div', { class: 'home-missions-head' },
        h('h2', { class: 'menu-subtitle' }, 'Миссии дня'),
        h('span', {}, `До ${pts(Math.round(MISSION_POINTS * MISSIONS_PER_DAY * rank.mult))}`),
      ),
      h('ul', { class: 'missions' }, ...missions.map((m) => missionCard(m, day))),
    ),
  );
}

// ---------- Итог смены ----------

function renderTutorialResult(app, root) {
  const day = app.ensureDay();
  const destination = day.done ? 'shop' : day.idx >= SHIFT_SIZE ? 'summary' : 'kitchen';
  const action = { kitchen: day.idx ? 'Продолжить смену' : 'Начать смену', summary: 'Итог смены', shop: 'В магазин' };
  root.append(
    h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', onclick: () => app.go('home'), 'aria-label': 'На главную' }, icon('back')),
      h('h2', {}, 'Обучение пройдено'),
    ),
    h('div', { class: 'stack pad' },
      h('section', { class: 'card summary-hero' },
        h('p', { class: 'formula' }, h('span', { class: 'badge-points big' }, `+${pts(TUTORIAL_POINTS)}`)),
        h('p', { class: 'muted small' }, `Баланс: ${pts(app.points())}`),
      ),
      h('button', { class: 'btn btn-primary', onclick: () => app.go(destination) }, action[destination]),
    ),
  );
}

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
        h('ul', { class: 'missions' }, ...missions.map((m) => missionCard(m, day))),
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
    const res = await fetch('data/week-1.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Не удалось загрузить data/week-1.json');
    app.week = await res.json();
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
