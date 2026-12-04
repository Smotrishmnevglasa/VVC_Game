// Скрытая демо-панель для выступления. Открывается шестерёнкой.
import * as S from './state.js';
import { RANKS } from './config.js';
import { h, icon, fmtMult, pts, toast, ICONS } from './ui.js';

export function initDemo(app) {
  const gear = document.getElementById('demo-gear');
  gear.innerHTML = ICONS.gear;
  gear.addEventListener('click', () => open(app));
}

function open(app) {
  const overlay = document.getElementById('overlay');
  const s = S.get();
  const rank = S.currentRank();
  const close = () => overlay.replaceChildren();

  const setRank = (r) => {
    S.update((st) => { st.paidWeeks = r.weeks; });
    app.resetDay();
    toast(`Ранг: ${r.name}`);
    close();
    app.go('home');
  };

  const setWeek = async (n) => {
    try {
      await app.loadWeek(n);
      app.resetDay();
      toast(`Неделя ${n}`);
      close();
      app.go('home');
    } catch (e) {
      toast(e.message);
    }
  };

  const opens = (r) => {
    const items = app.week.ingredients.filter((x) => (x.minRank || 1) > 1 && x.minRank <= r.id).map((x) => x.name.toLowerCase());
    return items.length ? `+ ${items.join(', ')}` : 'базовая кухня';
  };

  const panel = h('div', { class: 'sheet-backdrop', onclick: (e) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'sheet demo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Демо-панель' },
      h('div', { class: 'demo-head' },
        h('h3', {}, 'Демо-панель'),
        h('button', { class: 'icon-btn', onclick: close, 'aria-label': 'Закрыть' }, icon('close')),
      ),

      h('p', { class: 'caps' }, 'Ранг'),
      h('div', { class: 'demo-ranks' }, ...RANKS.map((r) => h('button', {
        class: `demo-opt ${r.id === rank.id ? 'is-on' : ''}`, onclick: () => setRank(r),
      }, h('b', {}, `${r.name} ${fmtMult(r.mult)}`), h('span', {}, opens(r))))),

      h('p', { class: 'caps' }, 'Неделя'),
      h('div', { class: 'demo-row' }, ...[1, 2].map((n) => h('button', {
        class: `demo-opt ${s.week === n ? 'is-on' : ''}`, onclick: () => setWeek(n),
      }, h('b', {}, `week-${n}.json`)))),

      h('p', { class: 'caps' }, 'Действия'),
      h('div', { class: 'demo-row' },
        h('button', { class: 'demo-opt', onclick: () => { S.update((st) => { st.points += 100; }); toast(`Баланс: ${pts(S.get().points)}`); close(); app.refresh(); } }, h('b', {}, '+100 баллов')),
        h('button', { class: 'demo-opt', onclick: () => { app.resetDay(); toast('День сброшен'); close(); app.go('home'); } }, h('b', {}, 'Сбросить день')),
      ),
      h('button', { class: 'link center-block', onclick: () => { S.resetAll(); app.loadWeek(1).then(() => { app.resetDay(); close(); app.go('home'); toast('Всё сброшено'); }); } }, 'Сбросить всё'),
    ),
  );
  overlay.replaceChildren(panel);
}
