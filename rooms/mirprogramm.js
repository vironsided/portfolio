// Mir Programm's module: the studio's site, in Russian for its market, explained in English. Facts from the CV and the code.
const R = 'rooms/mirprogramm/';
export default {
  intro: { img: 'rooms/common/helmet.jpg', vo: R + 'vo1.mp3', sub: 'Mir Programm: a web studio I co-founded. We build websites for small businesses, turnkey.', ms: 4600 },
  table: 'rooms/common/table.jpg',
  tableVo: R + 'vo2.mp3',
  tableLine: 'On the table: the studio’s own site, which I built. It is in Russian, for its market; the captions translate.',
  items: [
    { type: 'print', img: R + 'p-home.jpg', x: 55, y: 43, w: 14, rot: -4, label: 'The first screen: “Websites that bring clients”' },
    { type: 'print', img: R + 'p-scroll2.jpg', x: 74, y: 30, w: 12, rot: 7, label: 'Services, each with its price and time' },
    { type: 'print', img: R + 'p-scroll3.jpg', x: 46, y: 74, w: 12, rot: 9, label: '“Most websites are a template”' },
    { type: 'card', x: 27, y: 72, w: 15, rot: -4, label: 'The site', html: `<b>мирпрограмм.рф</b>
      Web studio · co-founder<hr>Hand-written HTML, CSS and JavaScript<hr>An animated canvas background<hr>
      A request form that saves every lead and e-mails it (PHP)<hr>Hosting · REG.RU, deployed over SSH` },
  ],
  phone: { x: 66, y: 68, w: 6.8, rot: 14, screens: [
    { img: R + 'home.jpg', vo: R + 'vo3.mp3', sub: '“Websites that bring clients.” Landing pages, company sites, shops and mobile apps, turnkey.', ms: 5000 },
    { img: R + 'scroll2.jpg', tap: [50, 92], vo: R + 'vo4.mp3', sub: '“One contractor, every task.” A visitor picks what they need and sees the price and the time.', ms: 5000 },
    { img: R + 'scroll3.jpg', tap: [50, 60], vo: R + 'vo5.mp3', sub: 'Apps, payments and integrations, and custom work that does not fit a template.', ms: 4600 },
  ] },
  slides: [
    { k: 'the studio', h: 'Websites for small businesses', p: 'Mir Programm builds turnkey websites: landing pages, company sites, shops and mobile apps. I co-founded it.' },
    { k: 'what I built', h: 'The studio’s own site', p: 'Hand-written HTML, CSS and JavaScript with an animated canvas background, a request form that saves every lead and e-mails it, on REG.RU hosting.' },
    { k: 'language', h: 'Russian, for its market', p: 'The studio works with clients in Russia, so the site is in Russian; the captions here translate it.' },
  ],
};
