// Экран 3. Магазин за баллы и оплата следующего заказа.
import * as S from './state.js';
import { POINTS_TTL_DAYS } from './config.js';
import { renderMenu } from './menu.js';
import { h, icon, pts, fmtDate, toast } from './ui.js';

function expiryDate(lastOrderISO) {
  const [y, m, d] = lastOrderISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + POINTS_TTL_DAYS);
  return dt;
}

export function renderShop(app, root) {
  const s = S.get();
  const w = app.week;

  const refresh = (focusId, event) => {
    const scrollTop = root.querySelector('.menu-scroll').scrollTop;
    app.refresh();
    root.querySelector('.menu-scroll').scrollTop = scrollTop;
    if (event.detail === 0) document.getElementById(focusId)?.focus();
  };

  const buy = (item, event) => {
    if (S.get().points < item.price) return;
    S.update((st) => {
      st.points -= item.price;
      st.cart.push({ id: item.id, name: item.name, price: item.price, img: item.img, label: item.label });
    });
    toast(`${item.name} приедет со следующей доставкой`);
    refresh(`shop-${item.id}`, event);
  };

  const removeFromCart = (i, event) => {
    S.update((st) => {
      const [it] = st.cart.splice(i, 1);
      if (it) st.points += it.price;
    });
    refresh(S.get().cart.length ? 'shop-cart-title' : 'shop-dishes-title', event);
  };

  const reservePay = (event) => {
    S.update((st) => { st.payNext += st.points; st.points = 0; });
    refresh('shop-pay', event);
  };

  const cancelPay = (event) => {
    S.update((st) => { st.points += st.payNext; st.payNext = 0; });
    refresh('shop-pay', event);
  };

  const itemCard = (item) => {
    const lack = item.price - s.points;
    const featured = item.kind === 'week';
    const discount = item.oldPrice > item.price ? Math.round(100 * (1 - item.price / item.oldPrice)) : 0;
    return h('article', { class: `shop-product ${featured ? 'shop-feature' : 'shop-compact'}`, id: `shop-${item.id}`, tabindex: '-1' },
      h('div', { class: 'shop-product-copy' },
        featured ? h('p', { class: 'caps shop-product-label' }, item.label) : null,
        h('h3', {}, item.name),
        h('p', { class: 'shop-price' }, pts(item.price)),
        discount > 0 ? h('p', { class: 'shop-offer' },
          h('del', { 'aria-label': `Старая цена: ${pts(item.oldPrice)}` }, pts(item.oldPrice)),
          h('span', { class: 'shop-discount', 'aria-label': `Скидка ${discount}%` }, `−${discount}%`),
        ) : null,
      ),
      h('div', { class: 'shop-product-art' }, h('img', { src: item.img, alt: '' })),
      h('button', { type: 'button', class: 'menu-action shop-buy', disabled: lack > 0, onclick: (e) => buy(item, e) },
        lack > 0 ? `Нужно ещё ${pts(lack)}` : 'Добавить к заказу'),
    );
  };

  renderMenu(app, root,
    h('h1', { class: 'menu-title', tabindex: '-1' }, 'Магазин ', h('br'), 'за баллы'),
    h('section', { class: 'shop-wallet', 'aria-label': 'Баланс и оплата баллами' },
      h('div', { class: 'shop-wallet-top' },
        h('div', {},
          h('h2', { class: 'shop-balance' }, pts(s.points)),
          h('p', { class: 'shop-expiry' }, `Баллы действуют до ${fmtDate(expiryDate(s.lastOrderDate))}`),
        ),
        h('p', { class: 'shop-rate' }, icon('coins'), '1 балл = 1 ₽'),
      ),
      s.payNext > 0 ? h('p', { class: 'shop-reserved' }, `Спишем ${s.payNext} ₽ со следующего заказа`) : null,
      h('button', {
        type: 'button', class: 'menu-action wallet-action', id: 'shop-pay',
        disabled: s.points <= 0 && !s.payNext,
        onclick: s.payNext > 0 ? cancelPay : reservePay,
      }, s.payNext > 0 ? 'Вернуть баллы' : s.points > 0 ? `Списать ${s.points} ₽ с заказа` : 'Пока нечего списать'),
    ),
    h('section', { class: 'shop-dishes' },
      h('div', { class: 'shop-section-head' },
        h('h2', { class: 'menu-subtitle', id: 'shop-dishes-title', tabindex: '-1' }, 'Блюда за баллы'),
        h('p', { class: 'menu-caption' }, 'Доставим со следующим заказом')),
      ...w.shop.map(itemCard),
    ),
    s.cart.length ? h('section', { class: 'shop-cart' },
      h('h2', { class: 'menu-subtitle', id: 'shop-cart-title', tabindex: '-1' }, 'К следующему заказу'),
      h('ul', {}, ...s.cart.map((it, i) => h('li', {},
        h('img', { src: it.img, alt: '' }),
        h('div', { class: 'shop-cart-item' }, h('b', {}, it.name), h('span', { class: 'menu-caption' }, pts(it.price))),
        h('button', { type: 'button', class: 'link', 'aria-label': `Убрать из заказа: ${it.name}`, onclick: (e) => removeFromCart(i, e) }, 'Убрать'),
      ))),
    ) : null,
  );
}
