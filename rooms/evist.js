// EVIST's module: an internal system of a state company, so no screens; the work itself on the table. Facts from the CV.
const R = 'rooms/evist/';
export default {
  intro: { img: 'rooms/common/helmet.jpg', vo: R + 'vo1.mp3', sub: 'EVIST: the system of Azerbaijan’s national electricity distributor. I built its reports module from scratch.', ms: 4800 },
  table: 'rooms/common/table.jpg',
  tableVo: R + 'vo2.mp3',
  tableLine: 'It is an internal system, so there are no screens to show. On the table is what the work was.',
  items: [
    { type: 'card', x: 52, y: 40, w: 17, rot: -3, label: 'The reports module', html: `<b>EVIST · reports module</b>
      Azerishiq OJSC, the national electricity distributor<hr>PL/SQL developer · 11/2024 – 06/2025<hr>
      Built from scratch; its analytical reports are used across the company.` },
    { type: 'card', x: 73, y: 30, w: 14, rot: 6, label: 'PL/SQL', html: `<b>PL/SQL</b>Procedures for dynamic reporting and data filtering on large Oracle databases.` },
    { type: 'card', x: 46, y: 74, w: 14, rot: 7, label: 'SQL tuning', html: `<b>SQL tuning</b>Complex queries for internal analytics, rewritten so they answer faster.` },
    { type: 'card', x: 27, y: 72, w: 14, rot: -6, label: 'Why no screenshots', html: `<b>No screenshots</b>An internal system of a state company: its screens and data stay inside.` },
  ],
  slides: [
    { k: 'the client', h: 'Azerishiq', p: 'The national electricity distribution company of Azerbaijan, and EVIST, its internal system.' },
    { k: 'what I built', h: 'The reports module, from scratch', p: 'Its analytical reports are used across the company.' },
    { k: 'how', h: 'Oracle PL/SQL', p: 'PL/SQL procedures for dynamic reporting and data filtering on large Oracle databases, and complex SQL for internal analytics, tuned for shorter response times.' },
  ],
};
