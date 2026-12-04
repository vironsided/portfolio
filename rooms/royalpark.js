// Royal Park's module: the complex on the table (architects' renders, a drone flight), the CRM on a tablet.
// Screens are local demo data; the admin's purple accent is recoloured to the site's sky blue. Facts only.
const R = 'rooms/royalpark/';
export default {
  intro: { img: 'rooms/common/helmet.jpg', vo: R + 'vo1.mp3', sub: 'Royal Park. A villa community in Baku runs its daily life on the CRM I built.', ms: 4200 },
  table: 'rooms/common/table.jpg',
  tableVo: R + 'vo2.mp3',
  tableLine: 'On the table: the complex itself, from the architects’ renders and the drone. Pick up the tablet to see the system.',
  items: [
    { type: 'video', video: R + 'drone.mp4', x: 54, y: 46, w: 21, rot: -3, label: 'Royal Park from a drone' },
    { type: 'print', img: R + 'r-sign.jpg', x: 72, y: 26, w: 12, rot: 7, label: 'The entrance · Royal Park, Baku' },
    { type: 'print', img: R + 'r-aerial.jpg', x: 79, y: 45, w: 11, rot: -6, label: 'The villas from above' },
    { type: 'print', img: R + 'r-villa.jpg', x: 41, y: 75, w: 11, rot: 9, label: 'A villa' },
    { type: 'print', img: R + 'r-club.jpg', x: 29, y: 64, w: 10.5, rot: -8, label: 'The club house' },
    { type: 'print', img: R + 'r-tennis.jpg', x: 47, y: 18, w: 9.5, rot: -4, label: 'Sports courts' },
  ],
  phone: { kind: 'tablet', aspect: 1440 / 900, x: 64, y: 72, w: 17, rot: 12, screens: [
    { img: R + 'login.jpg', vo: R + 'vo3.mp3', sub: 'I sign in as root. There are four access levels: root, admin, operator and resident.', ms: 5200,
      type: Object.assign([{ x: 39.8, y: 47.3, text: 'root' }, { x: 39.8, y: 60, text: 'password', mask: true }], { submit: [50, 70.2] }) },
    { img: R + 'dashboard.jpg', tap: [50, 70.2], vo: R + 'vo4.mp3', sub: 'The dashboard: users, blocks, payments over the year and the latest activity.', ms: 4600 },
    { img: R + 'blocks.jpg', tap: [6, 34.7], vo: R + 'vo5.mp3', sub: 'Blocks and houses: the plan of the complex, each block with its villas.', ms: 4400 },
    { img: R + 'residents.jpg', tap: [6, 48.9], vo: R + 'vo6.mp3', sub: 'Every resident and every house, with contacts and status.', ms: 4000 },
    { img: R + 'invoices.jpg', tap: [6, 97], vo: R + 'vo7.mp3', sub: 'Utility billing: meter readings and tariffs turn into monthly invoices.', ms: 4400 },
    { img: R + 'tariffs.jpg', tap: [6, 41.8], vo: R + 'vo8.mp3', sub: 'Tariffs by block, with stepped prices for electricity, water and gas.', ms: 4400 },
    { img: R + 'bills.jpg', tap: [8, 30], vo: R + 'vo9.mp3', sub: 'And the resident’s side: the bills, paid online by card, Apple Pay or Google Pay.', ms: 4800 },
  ] },
  slides: [
    { k: 'the client', h: 'A villa community in Baku', p: 'Royal Park runs its daily life on this CRM: utility billing, online payments, maintenance requests, the security gate, sales and admin panels.' },
    { k: 'what I built', h: 'From an empty repository to production', p: 'A FastAPI backend with about 150 REST endpoints over 28 PostgreSQL tables, JWT and four access levels, the web panels, and a Flutter resident app for iOS and Android.' },
    { k: 'real money', h: 'Card payments', p: 'The AzeriCard gateway with Apple Pay and Google Pay: authorization, pre-authorization, reversal, status checks, callbacks and reconciliation.' },
    { k: 'the gate', h: 'Security', p: 'Vehicle access by licence plate, barrier control and QR codes for guests.' },
    { k: 'quality', h: 'Tested and shipped', p: '58 pytest tests on the payment and access logic, Docker Compose and Alembic migrations, and the interface in Azerbaijani, Russian and English.' },
  ],
};
