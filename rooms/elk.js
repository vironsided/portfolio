// Elk Novations' module: their real projects on the table, the website on a tablet. Facts only (CV, package.json).
const R = 'rooms/elk/';
export default {
  intro: { img: 'rooms/common/helmet.jpg', vo: R + 'vo1.mp3', sub: 'Elk Novations: a remodeling company in Virginia, DC and Maryland, and the website I built for them.', ms: 4600 },
  table: 'rooms/common/table.jpg',
  tableVo: R + 'vo2.mp3',
  tableLine: 'On the table: their real projects, before and after, and the numbers. Pick up the tablet to see the site.',
  items: [
    { type: 'print', img: R + 'p-hero.jpg', x: 55, y: 44, w: 13, rot: -4, label: 'A kitchen from their portfolio' },
    { type: 'print', img: R + 'p-bath-before.jpg', x: 71, y: 26, w: 9, rot: -9, label: 'Bathroom · before' },
    { type: 'print', img: R + 'p-bath-after.jpg', x: 80, y: 33, w: 9, rot: 6, label: 'Bathroom · after' },
    { type: 'print', img: R + 'p-navy.jpg', x: 43, y: 75, w: 12, rot: 8, label: 'Kitchen with a navy waterfall island' },
    { type: 'print', img: R + 'p-shaker.jpg', x: 47, y: 18, w: 11, rot: -3, label: 'Grey shaker kitchen' },
    { type: 'card', x: 27, y: 73, w: 15, rot: -4, label: 'The numbers', html: `<b>elknovations.com</b>
      Mobile load (LCP) · 10.6 s → under 2 s<hr>Stack · React 19, Vite, TypeScript, Tailwind<hr>Data · Supabase, edited in an admin CMS<hr>
      Map · completed work near you (Leaflet)<hr>Hosting · Vercel` },
  ],
  phone: { kind: 'tablet', aspect: 1440 / 900, x: 64, y: 72, w: 17, rot: 12, screens: [
    { img: R + 'home.jpg', vo: R + 'vo3.mp3', sub: 'The home page: what they do, the proof, and one tap to start a project.', ms: 4600 },
    { img: R + 'services.jpg', tap: [50, 60], vo: R + 'vo4.mp3', sub: 'Services, each with its scope, so a homeowner sees what fits.', ms: 4200 },
    { img: R + 'work.jpg', tap: [62, 3.8], vo: R + 'vo5.mp3', sub: 'The portfolio: real projects with before and after photos, filtered by room.', ms: 4600 },
    { img: R + 'project.jpg', tap: [30, 40], vo: R + 'vo6.mp3', sub: 'Every project with its photos and scope of work. The owner adds them in the admin, without code.', ms: 5200 },
    { img: R + 'video.jpg', tap: [50, 50], vo: R + 'vo7.mp3', sub: 'And on a phone the page now loads in under two seconds. It used to take ten and a half.', ms: 5000 },
  ] },
  slides: [
    { k: 'the client', h: 'A remodeling company in VA, DC and MD', p: 'Elk Novations renovates kitchens, bathrooms and whole homes. The website is where homeowners find them and ask for a quote.' },
    { k: 'what I built', h: 'A site and its CMS', p: 'A React 19 site with an admin CMS: the owner manages projects, before and after photos and services without code. Data in Supabase, hosted on Vercel.' },
    { k: 'speed', h: 'From 10.6 s to under 2 s', p: 'On mobile the main content used to appear after 10.6 seconds (LCP). After my work it appears in under 2.' },
    { k: 'the map', h: 'Work near you', p: 'A map of completed projects, so a visitor sees jobs done in their own area.' },
  ],
};
