// Экран 3. Магазин за баллы и оплата следующего заказа.
import * as S from './state.js';
import { POINTS_TTL_DAYS } from './config.js';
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

  const buy = (item) => {
    if (S.get().points < item.price) return;
    S.update((st) => {
      st.points -= item.price;
      st.cart.push({ id: item.id, name: item.name, price: item.price, img: item.img, label: item.label });
    });
    toast(`${item.name} приедет со следующей доставкой`);
    app.refresh();
  };

  const removeFromCart = (i) => {
    S.update((st) => {
      const [it] = st.cart.splice(i, 1);
      if (it) st.points += it.price;
    });
    app.refresh();
  };

  const reservePay = () => {
    S.update((st) => { st.payNext += st.points; st.points = 0; });
    app.refresh();
  };

  const cancelPay = () => {
    S.update((st) => { st.points += st.payNext; st.payNext = 0; });
    app.refresh();
  };

  const itemCard = (item) => {
    const lack = item.price - s.points;
    return h('article', { class: `card shop-item shop-${item.kind}` },
      h('div', { class: 'shop-item-top' },
        h('img', { src: item.img, alt: item.name }),
        h('div', {},
          h('p', { class: 'caps' }, item.label),
          h('h3', {}, item.name),
          h('span', { class: 'badge-points' }, pts(item.price)),
        ),
      ),
      h('button', { class: 'btn btn-primary', disabled: lack > 0, onclick: () => buy(item) },
        lack > 0 ? `Нужно ещё ${pts(lack)}` : 'Добавить к следующему заказу'),
    );
  };

  root.append(
    h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', onclick: () => app.go('home'), 'aria-label': 'На главную' }, icon('back')),
      h('h2', {}, 'Магазин за баллы'),
    ),
    h('div', { class: 'stack pad' },
      h('section', { class: 'card card-warm balance' },
        h('p', { class: 'caps caps-orange' }, 'Баланс'),
        h('p', { class: 'balance-num' }, pts(s.points)),
        h('p', { class: 'muted small' }, `Баллы сгорят, если не заказать до ${fmtDate(expiryDate(s.lastOrderDate))}`),
      ),

      ...w.shop.map(itemCard),
      h('p', { class: 'muted center small' }, 'Основное меню за деньги. Блюда за баллы приедут со следующей доставкой'),

      s.cart.length ? h('section', { class: 'card' },
        h('h3', {}, 'К следующему заказу'),
        h('ul', { class: 'cart' }, ...s.cart.map((it, i) => h('li', {},
          h('img', { src: it.img, alt: '' }),
          h('span', {}, it.name),
          h('span', { class: 'muted small' }, pts(it.price)),
          h('button', { class: 'link', onclick: () => removeFromCart(i) }, 'Убрать'),
        ))),
      ) : null,

      h('section', { class: 'card pay' },
        h('h3', {}, 'Оплатить следующий заказ баллами'),
        h('p', { class: 'pay-rate' }, '1 балл = 1 ₽'),
        s.payNext > 0
          ? h('div', {},
              h('p', {}, `Спишем ${s.payNext} ₽ со следующего заказа`),
              h('button', { class: 'btn btn-ghost', onclick: cancelPay }, 'Вернуть баллы'))
          : h('button', { class: 'btn btn-secondary', disabled: s.points <= 0, onclick: reservePay },
              s.points > 0 ? `Списать ${pts(s.points)} = ${s.points} ₽` : 'Пока нечего списать'),
      ),
    ),
  );
}
