// Книга рецептов: меню недели, как понять гостя и что открывает ранг.
import { STATIONS, RANKS } from './config.js';
import { recipeRank } from './kitchen.js';
import { h, icon } from './ui.js';

export function openBook(app) {
  const w = app.week;
  const rank = app.rank();
  const overlay = document.getElementById('overlay');
  const close = () => overlay.replaceChildren();
  const ing = (id) => w.ingredients.find((x) => x.id === id);
  const lock = (r) => h('span', { class: 'r-lock' }, icon('lock'), `с ранга ${RANKS[r - 1].name}`);

  const item = (x, isBase) => h('li', { class: `r-item ${isBase ? 'is-base' : ''}` }, h('img', { src: x.img, alt: '' }), h('span', {}, x.name));

  const dishes = Object.entries(w.dishes).map(([id, dish]) => {
    const recipes = w.recipes.filter((r) => r.dish === id);
    if (!recipes.length) return null;
    return h('section', { class: 'r-dish' },
      h('p', { class: 'caps' }, `${dish.name} · основа: ${ing(dish.base).name.toLowerCase()}`),
      ...recipes.map((r) => {
        const need = recipeRank(r, w);
        const locked = need > rank.id;
        return h('article', { class: `r-card ${locked ? 'is-locked' : ''}` },
          r.img ? h('img', { class: 'r-pic', src: r.img, alt: '' }) : null,
          h('div', { class: 'r-body' },
            h('h4', {}, r.name, locked ? lock(need) : null),
            h('ul', { class: 'r-items' }, item(ing(dish.base), true), ...r.items.map((x) => item(ing(x)))),
          ),
        );
      }),
    );
  });

  // Что открывает ранг: станция и её ингредиенты.
  const unlocks = STATIONS.map((st) => {
    const items = w.ingredients.filter((x) => x.station === st.id);
    if (!items.length) return null;
    const open = rank.id >= st.minRank;
    return h('li', { class: `r-unlock ${open ? '' : 'is-locked'}` },
      h('img', { src: st.img, alt: '' }),
      h('div', {},
        h('b', {}, `${RANKS[st.minRank - 1].name} · ${st.name}`),
        h('span', {}, items.map((x) => x.name.toLowerCase()).join(', ')),
      ),
      open ? h('span', { class: 'r-open' }, icon('check'), 'открыто') : icon('lock', 'r-lock-icon'),
    );
  }).filter(Boolean);

  const rule = (say, act) => h('li', {}, h('b', {}, say), h('span', {}, act));

  const sheet = h('div', { class: 'sheet-backdrop', onclick: (e) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'sheet book', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Книга рецептов' },
      h('div', { class: 'demo-head' },
        h('h3', {}, 'Книга рецептов'),
        h('button', { class: 'icon-btn', onclick: close, 'aria-label': 'Закрыть' }, icon('close')),
      ),
      h('p', { class: 'muted small' }, 'Гость называет блюдо из меню и говорит, что поменять'),

      h('section', { class: 'r-rules' },
        h('p', { class: 'caps' }, 'Как понять гостя'),
        h('ul', {},
          rule('«без сыра»', 'не клади сыр'),
          rule('«сыра побольше»', 'тапни по лотку ещё раз'),
          rule('«добавьте бекон»', 'положи то, чего нет в рецепте'),
          rule('мясо, птица, рыба', 'сначала жарим на плите справа'),
        ),
      ),
      ...dishes,
      unlocks.length ? h('section', { class: 'r-dish' },
        h('p', { class: 'caps' }, 'Ранг открывает новые ингредиенты'),
        h('ul', { class: 'r-unlocks' }, ...unlocks)) : null,
      h('button', { class: 'btn btn-primary', onclick: close }, 'К плите'),
    ),
  );
  overlay.replaceChildren(sheet);
  sheet.querySelector('.icon-btn').focus({ preventScroll: true });
}
