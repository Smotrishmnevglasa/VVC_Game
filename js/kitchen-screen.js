// Экран 2. Кухня: гость с заказом, миссии дня, прилавок с доской, подача.
import * as S from './state.js';
import { STATIONS, SHIFT_SIZE, RANKS, FRY, STOVE } from './config.js';
import { layoutCounter, fullOrder, emptyBoard, portionCount, groupedLayers, tapIngredient, removeLayer, isEmpty, score, reaction, doneness, addCooked } from './kitchen.js';
import { applyResult, missionDone } from './missions.js';
import { openBook } from './book.js';
import { h, icon, toast } from './ui.js';

export function renderKitchen(app, root) {
  const day = app.ensureDay();
  if (day.done || day.idx >= SHIFT_SIZE) { app.go('summary'); return; }

  const w = app.week;
  const rank = app.rank();
  const guest = w.guests.find((g) => g.id === day.guests[day.idx]);
  const order = fullOrder(guest, w);
  const ing = (id) => w.ingredients.find((x) => x.id === id);
  const board = emptyBoard();
  const art = w.counter && w.counter.img ? w.counter : null; // нарисованный прилавок
  const person = personFor(guest, w, day);

  // --- Гость: заказ только словами, состав блюда в книге рецептов
  // Гость заезжает слева; после подачи в облачке его реакция, рядом лицо-эмоция.
  const bubbleText = h('p', { class: 'bubble-text' }, `«${guest.text}»`);
  const bubble = h('div', { class: 'bubble', 'aria-live': 'polite' }, bubbleText);
  const face = h('div', { class: 'face', 'aria-hidden': 'true' });
  const guestPic = h('div', { class: 'guest-pic arrive' },
    h('img', { src: person.img, alt: person.fem ? 'Гостья за стойкой' : 'Гость за стойкой' }),
    face,
    bubble,
  );
  const guestEl = h('section', { class: w.guestHall ? 'guest has-hall' : 'guest' },
    w.guestHall ? h('img', { class: 'guest-hall', src: w.guestHall, alt: '' }) : null,
    guestPic,
    h('button', { type: 'button', class: 'book-btn', onclick: (e) => openBook(app, e.currentTarget), 'aria-label': 'Книга рецептов', title: 'Книга рецептов' }, icon('book')),
  );

  // --- Миссии дня всегда на виду
  const missions = day.missions.map((id) => w.missions.find((m) => m.id === id)).filter(Boolean);
  const missionsEl = h('ul', { class: 'k-missions', 'aria-label': 'Миссии дня' });
  function drawMissions(d, changed = []) {
    missionsEl.replaceChildren(...missions.map((m) => {
      const done = missionDone(d, m);
      return h('li', { class: `${done ? 'is-done' : ''} ${changed.includes(m.id) ? 'is-up' : ''}` },
        h('span', { class: 'k-m-text' }, m.text),
        h('b', {}, done ? icon('check') : `${Math.min(d.progress[m.id] || 0, m.target)}/${m.target}`));
    }));
  }
  drawMissions(day);

  // --- Доска сборки
  const boardEl = h('section', { class: 'board', 'aria-label': 'Доска сборки' });
  const serveBtn = h('button', { class: 'btn btn-primary serve', disabled: true, onclick: serve }, 'Подать');

  function drawBoard(pop) {
    boardEl.replaceChildren();
    drawBins();
    if (isEmpty(board)) {
      boardEl.append(h('p', { class: 'board-empty' }, 'Загляни в книгу рецептов и собери, что просит гость'));
      serveBtn.disabled = true;
      return;
    }
    serveBtn.disabled = false;
    const hint = h('p', { class: 'board-hint' }, 'Нажми на слой, чтобы убрать');
    const base = board.base ? ing(board.base) : null;

    // Модель сборки: если у основы есть картинки низа и верха (булка), рисуем блюдо сбоку.
    if (base && base.layer && base.layerTop) {
      const model = h('div', { class: 'model' });
      const part = (x, src, cls, isPop, portion) => h('button', {
        type: 'button', class: `part part-${x.kind} ${x.id === 'cheese' ? 'part-cheese' : ''} ${cls} ${isPop ? 'pop' : ''}`,
        style: src && x.layerOverlap ? `--overlap: ${x.layerOverlap}%` : null,
        onclick: () => { removeLayer(board, x.id, portion); drawBoard(); }, 'aria-label': `Убрать: ${x.name}`,
      }, ...(src ? [h('img', { src, alt: '' })] : [1, 2, 3].map(() => h('img', { src: x.img, alt: '' }))));
      model.append(part(base, base.layer, '', pop === base.id));
      board.layers.forEach((portion, index) => {
        const x = ing(portion.id);
        const added = pop === x.id && index === board.layers.length - 1;
        model.append(part(x, x.layer, `${x.layer ? '' : 'part-icons'} ${cookCls(portion)}`, added, portion));
      });
      model.append(part(base, base.layerTop, `part-top${pop && pop !== base.id ? ' lift' : ''}`, pop === base.id));
      boardEl.append(h('div', { class: 'model-area' }, model), hint);
      fitModel(model);
      return;
    }

    const stack = h('ol', { class: 'stack-layers' });
    const layer = (x, qty, cls) => h('li', { class: `layer ${cls || ''} ${pop === x.id ? 'pop' : ''}` },
      h('button', { type: 'button', onclick: () => { removeLayer(board, x.id); drawBoard(); }, 'aria-label': `Убрать: ${x.name}` },
        h('img', { src: x.img, alt: '' }), h('span', {}, x.name), qty > 1 ? h('b', { class: 'more' }, '×2') : null));
    if (board.base) stack.append(layer(base, 1, 'layer-base'));
    groupedLayers(board).forEach((l) => stack.append(layer(ing(l.id), l.qty, cookCls(l))));
    boardEl.append(stack, hint);
  }

  // --- Прилавок: лотки с едой вокруг доски. Закрытые ингредиенты видны под замком.
  const bins = new Map();
  const counter = h('section', { class: `counter ${art ? 'has-art' : ''}`, 'aria-label': 'Прилавок с ингредиентами' });
  if (art) {
    counter.style.backgroundImage = `url("${art.img}")`;
    if (art.ratio) counter.style.aspectRatio = art.ratio;
  }
  layoutCounter(w.ingredients).forEach(({ ing: x, row, col }) => {
    const pos = { gridRow: row, gridColumn: col };
    if (!x) { counter.append(h('div', { class: 'bin is-empty', style: pos, 'aria-hidden': 'true' }, art ? null : h('span', { class: 'bin-tray' }))); return; }
    const locked = (x.minRank || 1) > rank.id;
    const st = STATIONS.find((s) => s.id === x.station);
    const rankName = locked ? RANKS[x.minRank - 1].name : '';
    const el = h('button', {
      type: 'button',
      class: `bin bin-${x.kind} ${locked ? 'is-locked' : ''}`,
      style: pos,
      'aria-label': locked ? `${x.name}, откроется на ранге ${rankName}` : x.name,
      onclick: () => {
        if (locked) { toast(`${x.name} откроется на ранге ${rankName}${st ? ` вместе со станцией «${st.name}»` : ''}`); return; }
        if (x.cook === 'fry') { toPan(x); return; }
        const r = tapIngredient(board, x);
        if (r === 'max') { toast(x.kind === 'base' ? 'Основа уже на доске' : 'Уже побольше'); return; }
        drawBoard(x.id);
      },
    },
      art ? null : h('span', { class: 'bin-tray' }, ...pile(x),
        locked ? h('span', { class: 'bin-lock' }, icon('lock'), rankName) : null),
      !art || art.labels ? h('span', { class: 'bin-name' }, x.name) : null,
      art && locked ? h('span', { class: 'bin-lock' }, icon('lock'), rankName) : null,
      h('b', { class: 'bin-count' }),
    );
    bins.set(x.id, el);
    counter.append(el);
  });
  boardEl.style.gridRow = '2 / 5';
  boardEl.style.gridColumn = '2 / 5';
  counter.append(boardEl);

  function drawBins() {
    bins.forEach((el, id) => {
      const qty = board.base === id ? 1 : portionCount(board, id);
      const frying = pans.some((p) => p.item?.id === id);
      el.classList.toggle('is-on', qty > 0);
      el.classList.toggle('is-frying', frying);
      const count = el.querySelector('.bin-count');
      count.replaceChildren(frying ? icon('flame') : qty > 1 ? '×2' : qty ? '✓' : '');
    });
  }

  // --- Плита справа от прилавка: белок жарится на сковороде, потом его снимают на доску.
  const stoveConfig = w.stove || {};
  const customStoveArt = stoveConfig.img && stoveConfig.img !== STOVE.img;
  const sc = { ...STOVE, ...stoveConfig };
  sc.img ||= STOVE.img;
  if (customStoveArt || stoveConfig.pans) sc.barTop = stoveConfig.barTop;
  if (customStoveArt && stoveConfig.panImg === undefined) sc.panImg = 'img/scenes/pan.svg';
  const [rw, rh] = sc.ratio.split('/').map(Number);
  const stoveEl = h('section', { class: 'stove', 'aria-label': 'Плита' });
  stoveEl.style.backgroundImage = `url("${sc.img}")`;
  stoveEl.style.aspectRatio = sc.ratio;
  const pans = sc.pans.map(([x, y, d], i) => {
    const hPct = d * rw / rh; // высота сковороды в % высоты плиты
    const food = h('span', { class: `pan-food${sc.panImg ? ' pan-food-offset' : ''}`, 'aria-hidden': 'true' });
    const emptyLabel = `Сковорода ${i + 1}: пусто`;
    const el = h('button', {
      type: 'button', class: 'pan', style: { left: `${x - d / 2}%`, top: `${y - hPct / 2}%`, width: `${d}%` },
      onclick: () => takeOff(pans[i]), 'aria-label': emptyLabel,
    },
      h('span', { class: 'pan-glow' }),
      sc.panImg ? h('img', { class: 'pan-img', src: sc.panImg, alt: '' }) : null,
      food,
      h('span', { class: 'pan-fx', 'aria-hidden': 'true' }, ...Array.from({ length: 6 }, (_, k) => h('i', { class: `fx fx-${k + 1}` }))),
    );
    const fill = h('i', { class: 'fry-fill' });
    const label = h('span', { class: 'fry-label' });
    const barTop = sc.barTop ?? y + hPct / 2 + 1.5;
    const bar = h('div', { class: 'fry', style: { left: `${x - d * 0.42}%`, top: `${barTop}%`, width: `${d * 0.84}%` } },
      h('div', { class: 'fry-track' },
        h('i', { class: 'fry-zone', style: { left: `${FRY.okFrom * 100}%`, width: `${(FRY.okTo - FRY.okFrom) * 100}%` } }),
        fill),
      label);
    stoveEl.append(el, bar);
    return { el, food, bar, fill, label, emptyLabel, item: null, state: '' };
  });
  stoveEl.append(h('p', { class: 'stove-hint' }, 'Сними еду, когда бегунок в зелёной зоне'));

  function drawPan(p) {
    p.el.classList.toggle('is-on', !!p.item);
    p.bar.classList.toggle('is-on', !!p.item);
    if (!p.item) {
      p.food.replaceChildren();
      p.food.style.removeProperty('--sear');
      p.food.style.removeProperty('--food-filter');
      p.el.className = 'pan';
      p.el.setAttribute('aria-label', p.emptyLabel);
      p.state = '';
      return;
    }
    const x = ing(p.item.id);
    const [raw, seared] = x.fryArt || [x.img];
    p.food.replaceChildren(...Array.from({ length: p.item.qty }, (_, k) =>
      h('span', { class: `food food-${p.item.qty}-${k + 1}` },
        h('img', { src: raw, alt: '' }),
        seared ? h('img', { class: 'food-seared', src: seared, alt: '' }) : null)));
    p.el.setAttribute('aria-label', `Снять со сковороды: ${x.name}`);
  }

  function drawFry(p, now) {
    const prog = Math.min(1, (now - p.item.start) / FRY.ms);
    const st = doneness(prog);
    p.fill.style.left = `${prog * 100}%`;
    const hasFryArt = !!p.item.fryArt;
    if (hasFryArt && (st === 'raw' || st !== p.state)) {
      p.food.style.setProperty('--sear', Math.min(1, prog / FRY.okFrom));
    }
    const filter = hasFryArt && st === 'raw' ? 'none' : fryFilter(prog);
    p.food.style.setProperty('--food-filter', filter);
    if (st !== p.state) {
      p.state = st;
      p.el.className = `pan is-on st-${st}`;
      p.bar.className = `fry is-on st-${st}`;
      p.label.textContent = { raw: 'Жарится…', ok: 'Готово! Снимай', burnt: 'Горит!' }[st];
    }
  }

  let fryHints = 0;
  function toPan(x) {
    const onBoard = portionCount(board, x.id);
    const same = pans.find((p) => p.item?.id === x.id);
    if (same) {
      if (onBoard + same.item.qty >= 2) { toast('Уже побольше'); return; }
      same.item.qty = 2;
      drawPan(same); drawBins();
      toast(`${x.name}: две порции на сковороде`);
      return;
    }
    if (onBoard >= 2) { toast('Уже побольше'); return; }
    const free = pans.find((p) => !p.item);
    if (!free) { toast('Обе сковороды заняты'); return; }
    free.item = { id: x.id, qty: 1, start: performance.now(), fryArt: x.fryArt };
    drawPan(free); drawBins(); loop();
    if (panel === 0 && fryHints < 2) { fryHints += 1; toast(`${x.name} жарится на плите справа →`); }
  }

  function takeOff(p) {
    if (served) return;
    if (!p.item) { toast('Тапни по мясу на прилавке, и оно окажется здесь'); return; }
    const x = ing(p.item.id);
    const cook = doneness(Math.min(1, (performance.now() - p.item.start) / FRY.ms));
    addCooked(board, p.item.id, p.item.qty, cook);
    p.item = null;
    drawPan(p);
    drawBoard(x.id);
    updateStoveBtn();
    toast({ ok: `${x.name} на доске`, raw: `${x.name} сыровато, но уже на доске`, burnt: `${x.name} подгорело. Можно убрать с доски и пожарить заново` }[cook]);
  }

  let raf = 0;
  function loop() {
    if (raf) return;
    const step = (now) => {
      raf = 0;
      if (!track.isConnected || served) return;
      const busy = pans.filter((p) => p.item);
      busy.forEach((p) => drawFry(p, now));
      updateStoveBtn();
      if (busy.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  // --- Прилавок и плита рядом, листаются свайпом. Кнопка рядом с «Подать» переключает их.
  const track = h('div', { class: 'k-track' },
    h('div', { class: 'k-panel' }, counter),
    h('div', { class: 'k-panel' }, stoveEl),
  );
  let panel = 0;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.addEventListener('scroll', () => {
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (i !== panel) { panel = i; updateStoveBtn(); serveBar.classList.toggle('on-stove', panel === 1 && !served); }
  }, { passive: true });
  const stoveLabel = h('span', {});
  const stoveIcon = h('span', {});
  const stoveBtn = h('button', {
    type: 'button', class: 'btn stove-btn',
    onclick: () => track.scrollTo({ left: (panel ? 0 : 1) * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' }),
  }, stoveIcon, stoveLabel, h('i', { class: 'stove-dot' }));
  let btnKey = '';
  function updateStoveBtn() {
    const states = pans.map((p) => (p.item ? p.state : ''));
    const st = states.includes('burnt') ? 'burnt' : states.includes('ok') ? 'ok' : states.includes('raw') ? 'raw' : '';
    const key = `${panel}-${st}`;
    if (key === btnKey) return;
    btnKey = key;
    stoveBtn.className = `btn stove-btn ${st ? `st-${st}` : ''}`;
    stoveIcon.replaceChildren(icon(panel ? 'board' : 'cooktop'));
    stoveLabel.textContent = panel ? 'Прилавок' : 'Плита';
    stoveBtn.setAttribute('aria-label', panel ? 'К прилавку' : `К плите${st ? `: ${{ raw: 'жарится', ok: 'готово', burnt: 'горит' }[st]}` : ''}`);
  }
  updateStoveBtn();

  // --- Подача: гость пробует и реагирует, миссии обновляются прямо на экране
  let served = false;
  function serve() {
    if (served) { next(); return; }
    served = true;
    const res = score(board, order, w);
    const result = {
      guestId: guest.id,
      text: guest.text,
      dish: order.dish,
      baseOk: board.base === order.base,
      items: groupedLayers(board).map((l) => l.id),
      accuracy: res.accuracy,
      tone: res.tone,
    };
    let changed = [];
    S.update((s) => {
      changed = applyResult(s.day, w, result);
      s.day.results.push(result);
      s.day.idx += 1;
    });
    const d = S.get().day;

    guestPic.classList.remove('arrive');
    guestPic.classList.add(`react-${res.tone}`);
    face.innerHTML = FACES[res.tone];
    bubble.classList.add(`bubble-${res.tone}`);
    bubbleText.textContent = `«${reaction(res, w, person.fem)}»`;
    bubble.append(h('span', { class: `verdict-chip v-${res.tone}` }, `${res.verdict} ${res.accuracy}%`));
    fitBubble(bubbleText);
    drawMissions(d, changed);
    counter.classList.add('is-served');
    stoveEl.classList.add('is-served');

    const last = d.idx >= SHIFT_SIZE;
    serveBtn.textContent = last ? 'Итог смены' : 'Следующий гость';
    serveBtn.disabled = false;
    serveBtn.focus({ preventScroll: true });
  }

  // Гость уходит вправо, следующий заезжает слева.
  function next() {
    const last = S.get().day.idx >= SHIFT_SIZE;
    serveBtn.disabled = true;
    guestPic.classList.add('leave');
    const go = () => app.go(last ? 'summary' : 'kitchen');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) go();
    else setTimeout(go, 380);
  }

  const serveBar = h('div', { class: 'serve-bar' }, stoveBtn, serveBtn);

  // --- Сборка экрана
  root.classList.add('is-kitchen');
  root.append(
    h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', onclick: () => app.go('home'), 'aria-label': 'На главную' }, icon('back')),
      h('h2', {}, `Гость ${day.idx + 1} из ${SHIFT_SIZE}`),
      h('ol', { class: 'dots', 'aria-hidden': 'true' },
        ...Array.from({ length: SHIFT_SIZE }, (_, i) => h('li', { class: i < day.idx ? `done res-${day.results[i]?.tone}` : i === day.idx ? 'now' : '' }))),
    ),
    h('div', { class: 'kitchen' },
      guestEl,
      missionsEl,
      track,
      serveBar,
    ),
  );
  drawBoard();
  fitBubble(bubbleText);
}

// Кто пришёл: у гостя своя картинка (поле img) или человек из people недели.
// Люди идут по кругу со сдвигом на день, поэтому один и тот же не приходит два раза подряд.
function personFor(guest, week, day) {
  if (guest.img) return { img: guest.img, fem: !!guest.fem };
  const people = (week.people && week.people.length ? week.people : ['img/scenes/guest.jpg'])
    .map((p) => (typeof p === 'string' ? { img: p } : p));
  const seed = [...(day.date || '')].reduce((n, c) => n + c.charCodeAt(0), 0);
  return people[(day.idx + seed) % people.length];
}

// Лица-эмоции гостя: доволен, так себе, недоволен.
const FACE = (fill, mouth, extra = '') => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="${fill}" stroke="#4A3328" stroke-width="2.5"/>${extra}<circle cx="17" cy="20" r="2.6" fill="#4A3328"/><circle cx="31" cy="20" r="2.6" fill="#4A3328"/><path d="${mouth}" fill="none" stroke="#4A3328" stroke-width="2.8" stroke-linecap="round"/></svg>`;
const FACES = {
  great: FACE('#9BD27A', 'M15 28c4 6 14 6 18 0', '<ellipse cx="12" cy="28" rx="3.5" ry="2.2" fill="#F49A9A"/><ellipse cx="36" cy="28" rx="3.5" ry="2.2" fill="#F49A9A"/>'),
  good: FACE('#F6CF4C', 'M16 31h16'),
  bad: FACE('#F08F7A', 'M15 34c4-6 14-6 18 0', '<path d="M12 13l8 3M36 13l-8 3" stroke="#4A3328" stroke-width="2.4" stroke-linecap="round"/>'),
};

// Уменьшаем шрифт, пока текст не влезет в облачко.
function fitBubble(el) {
  requestAnimationFrame(() => {
    const box = el.parentElement;
    const room = () => box.clientHeight - (box.querySelector('.verdict-chip')?.offsetHeight || 0) - 14;
    let size = 16;
    el.style.fontSize = size + 'px';
    while (size > 11 && (el.scrollHeight > room() || el.scrollWidth > box.clientWidth)) {
      size -= 0.5;
      el.style.fontSize = size + 'px';
    }
  });
}

// Прожарка на доске: сырое светлее и розовее, подгоревшее темнее.
function cookCls(l) {
  return l.cook && l.cook !== 'ok' ? `cook-${l.cook}` : '';
}

// Цвет еды на сковороде по ходу жарки.
function fryFilter(p) {
  if (p < FRY.okFrom) {
    const k = 1 - p / FRY.okFrom;
    return `brightness(${(1 + 0.45 * k).toFixed(3)}) saturate(${(1 + 0.5 * k).toFixed(3)}) hue-rotate(${(-14 * k).toFixed(1)}deg)`;
  }
  if (p <= FRY.okTo) return 'none';
  const q = Math.min(1, (p - FRY.okTo) / (1 - FRY.okTo));
  return `brightness(${(1 - 0.6 * q).toFixed(3)}) saturate(${(1 - 0.6 * q).toFixed(3)})`;
}

// Пропорции стопки меняются с каждым слоем, в том числе после загрузки картинок.
function fitModel(model) {
  const measure = () => {
    model.style.removeProperty('--model-ratio');
    if (model.offsetWidth) model.style.setProperty('--model-ratio', model.offsetHeight / model.offsetWidth);
  };
  model.addEventListener('load', measure, true);
  requestAnimationFrame(measure);
}

// Горка из нескольких одинаковых картинок, чтобы лоток выглядел полным.
function pile(x) {
  const n = x.kind === 'sauce' ? 2 : 3;
  return Array.from({ length: n }, (_, i) => h('img', { class: `pile pile-${n}-${i + 1}`, src: x.img, alt: '' }));
}
