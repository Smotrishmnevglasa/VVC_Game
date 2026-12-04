import { h, icon, pts } from './ui.js';

const TABS = [
  { screen: 'home', label: 'Главная', glyph: 'home' },
  { screen: 'book', label: 'Рецепты', glyph: 'bookOpen' },
  { screen: 'shop', label: 'Магазин', glyph: 'bag' },
];

export function renderMenu(app, root, ...content) {
  const balance = pts(app.points());
  const scroll = h('div', { class: 'menu-scroll' }, ...content);
  const navigate = (screen, event) => {
    if (screen === app.screen) {
      scroll.scrollTop = 0;
      return;
    }
    app.go(screen);
    if (event.detail === 0) root.querySelector('h1')?.focus({ preventScroll: true });
  };

  root.classList.add('menu-screen', `menu-${app.screen}`);
  root.append(
    h('header', { class: 'menu-top' },
      h('button', { type: 'button', class: 'menu-wordmark', 'aria-label': 'Grow Food, на главную', onclick: (e) => navigate('home', e) }, 'Grow Food'),
      h('button', { type: 'button', class: 'menu-points', 'aria-label': `Баланс: ${balance}. Открыть магазин`, onclick: (e) => navigate('shop', e) },
        icon('coin'), balance),
    ),
    scroll,
    h('nav', { class: 'menu-nav', 'aria-label': 'Разделы игры' }, ...TABS.map(({ screen, label, glyph }) =>
      h('button', { type: 'button', class: 'menu-tab', 'aria-current': app.screen === screen ? 'page' : null, onclick: (e) => navigate(screen, e) },
        icon(glyph), h('span', {}, label)),
    )),
  );
}
