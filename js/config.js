// Постоянные настройки игры. Неделя меняется через data/week-N.json, этот файл не трогаем.

export const RANKS = [
  { id: 1, name: 'Поварёнок', weeks: 0, mult: 1,    opens: 'кухня: бургеры и боулы' },
  { id: 2, name: 'Повар',     weeks: 2, mult: 1.25, opens: 'гриль и новые ингредиенты' },
  { id: 3, name: 'Су-шеф',    weeks: 4, mult: 1.5,  opens: 'вок и новые ингредиенты' },
  { id: 4, name: 'Шеф',       weeks: 8, mult: 2,    opens: 'десертная стойка' },
];

// Станции: гриль, вок, десертная стойка. Ранг открывает станцию, а станция просто
// добавляет новые ингредиенты на прилавок (у ингредиента в week-N.json поле station и minRank).
export const STATIONS = [
  { id: 'grill',   name: 'Гриль',   minRank: 2, img: 'img/scenes/grill.jpg' },
  { id: 'wok',     name: 'Вок',     minRank: 3, img: 'img/scenes/wok.jpg' },
  { id: 'dessert', name: 'Десерты', minRank: 4, img: 'img/scenes/desserts.jpg' },
];

// Точность. Числа черновые.
export const ACCURACY = {
  start: 100,
  missing: 20,   // нет нужного ингредиента
  forbidden: 25, // положили то, что просили не класть
  extra: 10,     // лишний ингредиент
  notMore: 10,   // просили побольше, положили один раз
  cook: 10,      // белок сырой или подгорел
  exactFrom: 90, // «Точно!»
  goodFrom: 70,  // «Хорошо», от этого порога заказ идёт в зачёт миссий
};

export const SHIFT_SIZE = 5;
export const MISSIONS_PER_DAY = 3;
export const MISSION_POINTS = 10;  // базовых баллов за миссию, до 30 в день
export const POINTS_TTL_DAYS = 30; // баллы живут 30 дней от последнего заказа
export const RANK_BAR_HEAD_START = 0.3; // шкала ранга стартует с 30%

// Жарка. Белок (cook: "fry" в week-N.json) сначала жарится на плите справа от прилавка.
// Доля времени: до okFrom сырое, от okFrom до okTo готово, дальше подгорает.
export const FRY = { ms: 7000, okFrom: 0.5, okTo: 0.8 };

// Плита по умолчанию: наша картинка и две сковороды. Неделя может задать свою картинку
// в week-N.json: "stove": { "img": "...", "pans": [[x, y, d], ...] }, всё в процентах ширины/высоты.
export const STOVE = {
  img: 'img/scenes/stove.svg',
  ratio: '4 / 5',
  pans: [[27, 37.5, 40], [73, 37.5, 40]], // центр x%, центр y%, диаметр в % ширины
  panImg: 'img/scenes/pan.svg', // null, если сковороды уже нарисованы на картинке плиты
};
