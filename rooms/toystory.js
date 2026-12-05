// ToyStory's module: the wedding on the table (prints from the sample album), the guest's phone in English. Facts from the CV.
const R = 'rooms/toystory/';
export default {
  intro: { img: 'rooms/common/helmet.jpg', vo: R + 'vo1.mp3', sub: 'ToyStory, my own product: a wedding seen through every guest’s eyes.', ms: 4200 },
  table: 'rooms/common/table.jpg',
  tableVo: R + 'vo2.mp3',
  tableLine: 'On the table: prints from a sample wedding album, and what it takes. Pick up the phone, as a guest would.',
  items: [
    { type: 'print', img: R + 'ph3.jpg', x: 54, y: 43, w: 8.5, rot: -6, label: 'Shot by a guest' },
    { type: 'print', img: R + 'ph4.jpg', x: 64, y: 30, w: 8.5, rot: 8, label: 'Shot by a guest' },
    { type: 'print', img: R + 'ph6.jpg', x: 76, y: 38, w: 8.5, rot: -3, label: 'Shot by a guest' },
    { type: 'print', img: R + 'ph5.jpg', x: 45, y: 74, w: 8.5, rot: 10, label: 'Shot by a guest' },
    { type: 'card', x: 27, y: 72, w: 15, rot: -4, label: 'How it works', html: `<b>toystory.az</b>
      A QR code on every table; no app to install<hr>5 to 25 shots per guest, a 20-second video wish<hr>Live chat during the wedding<hr>
      The couple gets the album, all as a ZIP<hr>Next.js, TypeScript, PostgreSQL, Socket.IO<hr>250+ tests · Vitest, Playwright` },
  ],
  phone: { x: 66, y: 68, w: 6.8, rot: 14, screens: [
    { img: R + 'landing.jpg', vo: R + 'vo3.mp3', sub: 'A QR code on every table. A guest scans it, and the phone becomes the wedding’s film camera. Nothing to install.', ms: 5400 },
    { img: R + 'camera.jpg', tap: [50, 47], vo: R + 'vo4.mp3', sub: 'The camera opens right in the browser, with a set number of shots, like film.', ms: 4600 },
    { img: R + 'camera2.jpg', tap: [50, 89.8], vo: R + 'vo5.mp3', sub: 'The guest says who they are, so every photo is signed.', ms: 4600,
      type: Object.assign([{ x: 9.8, y: 85.6, text: 'Aunt Leyla' }], { submit: [50, 94.2] }) },
    { img: R + 'landing5.jpg', tap: [50, 50], vo: R + 'vo6.mp3', sub: 'A twenty-second video wish, and nothing is lost on a weak connection: the video uploads piece by piece.', ms: 5200 },
    { img: R + 'album.jpg', tap: [50, 50], vo: R + 'vo7.mp3', sub: 'After the wedding the couple gets the album: every guest’s photos and videos.', ms: 4600 },
    { img: R + 'album1.jpg', tap: [50, 60], vo: R + 'vo8.mp3', sub: 'It has been used at real weddings since November, and was tested with 350 guests uploading at once.', ms: 5200 },
  ] },
  slides: [
    { k: 'the idea', h: 'A wedding through every guest’s eyes', p: 'Guests scan a QR code on their table, take photos and videos in the browser with no app to install, and chat live. The couple gets the album right after the wedding.' },
    { k: 'what I built', h: 'The whole product', p: 'Next.js and TypeScript, a custom Socket.IO server, PostgreSQL with Drizzle, an ffmpeg video worker, and an admin panel for tables, QR cards and moderation.' },
    { k: 'quality', h: 'Over 250 tests', p: 'Vitest and Playwright. Load-tested with 350 guests uploading at once.' },
    { k: 'status', h: 'In use', p: 'Used at real weddings since November 2026. I co-founded it and run it.' },
  ],
};
