// Мелкие помощники для разметки.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const ICONS = {
  lock: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M10 3h4l.5 2.5 1.8 1 2.4-.8 2 3.5-1.8 1.7v2.2l1.8 1.7-2 3.5-2.4-.8-1.8 1L14 21h-4l-.5-2.5-1.8-1-2.4.8-2-3.5 1.8-1.7v-2.2L3.3 9.2l2-3.5 2.4.8 1.8-1L10 3Z"/><circle cx="12" cy="12" r="3.2"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  book: `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none">
    <path d="M12 6.5C9.1 4.4 5.9 4.1 2.8 5.2v13.4c3.2-1.1 6.3-.8 9.2 1.3 2.9-2.1 6-2.4 9.2-1.3V5.2c-3.1-1.1-6.3-.8-9.2 1.3Z" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M12 6.5v13.4M5.8 9h2.7m-2.7 3.4h2.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M15 5.2c1.3-.5 2.6-.6 3.9-.5v8l-1.95-1.4L15 12.7Z" fill="#FFC55B"/>
  </svg>`,
  cooktop: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2.7" y="3.2" width="18.6" height="17.6" rx="3.3"/>
    <circle cx="12" cy="10" r="4.1"/>
    <circle cx="12" cy="10" r="1.7" stroke="#A35312"/>
    <path d="M7.3 17.1h2.3m4.8 0h2.3"/>
  </svg>`,
  board: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M7 9h10M7 13h6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  flame: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  forward: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  home: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4.5v-5a1.5 1.5 0 0 0-1.5-1.5h-2A1.5 1.5 0 0 0 9.5 16v5H5a2 2 0 0 1-2-2Z"/></svg>',
  bookOpen: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5.5v15m0-15a8 8 0 0 0-8-1L2.5 5v15l1.5-.5a8 8 0 0 1 8 1 8 8 0 0 1 8-1l1.5.5V5L20 4.5a8 8 0 0 0-8 1Z"/></svg>',
  bag: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14l1.2 12A2 2 0 0 1 18.2 21H5.8a2 2 0 0 1-2-2L5 7Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>',
  chef: '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 19v2h10v-2M7 17H17v-3.4a4.2 4.2 0 1 0-1.2-8.2 4.4 4.4 0 0 0-7.6 0A4.2 4.2 0 1 0 7 13.6V17Z"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9.25"/><path d="M12 11v5m0-8h.01"/></svg>',
  coin: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#FFC55B"/><circle cx="12" cy="12" r="8.2" fill="#E6801B"/><path d="m12 6.8 1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5Z" fill="#FFE19A"/></svg>',
  coins: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="16" cy="9" rx="10.5" ry="4.2"/><path d="M5.5 9v5.5c0 2.3 4.7 4.2 10.5 4.2s10.5-1.9 10.5-4.2V9m-21 6v5.2c0 2.3 4.7 4.2 10.5 4.2s10.5-1.9 10.5-4.2V15m-21 5.5V22c0 2.3 4.7 4.2 10.5 4.2s10.5-1.9 10.5-4.2v-1.5"/></svg>',
};

export function icon(name, cls = '') {
  return h('span', { class: `icon ${cls}`, html: ICONS[name] });
}

export function fmtMult(m) {
  return '×' + String(m).replace('.', ',');
}

export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export function pts(n) {
  return `${n} ${plural(n, 'балл', 'балла', 'баллов')}`;
}

export function fmtDate(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}`;
}

let toastTimer;
export function toast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1600);
}
