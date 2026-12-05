// Книга рецептов из главного меню и поверх текущего заказа.
import { renderMenu } from './menu.js';
import { h, icon } from './ui.js';

const RULES = [
  ['«Без сыра»', 'Пропусти сыр'],
  ['«Сыра побольше»', 'Нажми на лоток ещё раз'],
  ['«Добавьте бекон»', 'Положи то, чего нет в рецепте'],
  ['Мясо, птица, рыба', 'Сначала обжарь на плите'],
];

function bookContent(app, recipeId) {
  const week = app.week;
  const ingredient = (id) => week.ingredients.find((x) => x.id === id);
  const item = (x, isBase) => h('li', { class: `recipe-ingredient${isBase ? ' is-base' : ''}` },
    h('img', { src: x.img, alt: '' }), h('span', {}, x.name));

  const groups = Object.entries(week.dishes).map(([id, dish]) => {
    const recipes = week.recipes.filter((r) => r.dish === id && (!recipeId || r.id === recipeId));
    if (!recipes.length) return null;
    const base = ingredient(dish.base);
    return h('section', { class: 'recipe-group' },
      h('h2', { class: 'menu-subtitle' }, dish.name),
      h('p', { class: 'menu-caption' }, `Основа · ${base.name.toLowerCase()}`),
      ...recipes.map((r) => {
        const ingredients = r.items.map(ingredient);
        return h('article', { class: 'recipe-entry' },
          h('div', { class: 'recipe-thumb' }, h('img', { src: r.img || ingredients[0]?.img || base.img, alt: '' })),
          h('div', { class: 'recipe-body' },
            h('h3', {}, r.name),
            h('ul', { class: 'recipe-ingredients' }, item(base, true), ...ingredients.map((x) => item(x, false))),
          ),
        );
      }),
    );
  });

  return [
    h('header', { class: 'recipe-hero' },
      h('div', { class: 'recipe-hero-text' },
        h('h1', { class: 'menu-title', id: 'recipe-title', tabindex: '-1' }, 'Книга ', h('br'), 'рецептов'),
        h('p', {}, recipeId ? 'Рецепт для текущего заказа' : 'Меню недели'),
      ),
      h('div', { class: 'recipe-hero-art' }, h('img', { src: 'img/menu/recipe-book.webp', alt: '' })),
    ),
    h('details', { class: 'recipe-help' },
      h('summary', {}, icon('info'), h('span', {}, 'Как понять гостя'), icon('down', 'recipe-help-arrow')),
      h('dl', {}, ...RULES.map(([say, act]) => h('div', {}, h('dt', {}, say), h('dd', {}, act)))),
    ),
    ...groups,
  ];
}

export function renderBook(app, root) {
  renderMenu(app, root, ...bookContent(app));
}

export function openBook(app, trigger, recipeId) {
  const overlay = document.getElementById('overlay');
  const close = () => {
    overlay.replaceChildren();
    trigger?.focus({ preventScroll: true });
  };
  const back = h('button', { type: 'button', class: 'recipe-back', onclick: close }, icon('back'), 'К заказу');
  const sheet = h('section', {
    class: 'recipe-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'recipe-title',
    onkeydown: (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
      if (event.key !== 'Tab') return;
      const last = sheet.querySelector('summary');
      const edge = event.shiftKey ? back : last;
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? last : back).focus();
      }
    },
  }, h('div', { class: 'recipe-sheet-top' }, back), h('div', { class: 'menu-scroll' }, ...bookContent(app, recipeId)));

  overlay.replaceChildren(h('div', {
    class: 'sheet-backdrop recipe-backdrop',
    onclick: (event) => { if (event.target === event.currentTarget) close(); },
  }, sheet));
  back.focus({ preventScroll: true });
}
