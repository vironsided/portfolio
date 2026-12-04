// EMBLEMA's module: what lies on the table, what the phone shows, the briefing. Facts only (see index.html).
const R = 'rooms/emblema/';
export default {
  intro: { img: R + 'helmet.jpg', vo: R + 'vo1.mp3', sub: 'Helmet off. This module holds EMBLEMA, my own hardware product.', ms: 4000 },
  table: R + 'table.jpg',
  tableVo: R + 'vo2.mp3',
  tableLine: 'On the table: the emblem itself, prints from the app and the spec sheet. Pick up the phone to see the app.',
  items: [
    { type: 'emblem', video: R + 'hop.mp4', big: R + 'emblem.mp4', x: 52, y: 47, w: 16, label: 'The emblem · a 480 × 480 round display, 60 fps' },
    { type: 'print', img: R + 'home.jpg', x: 67, y: 27, w: 7.5, rot: -8, label: 'App · Home: what is playing, the library' },
    { type: 'print', img: R + 'dynamic.jpg', x: 76.5, y: 33, w: 7.2, rot: 7, label: 'App · Dynamic: animations that follow the speed' },
    { type: 'print', img: R + 'device.jpg', x: 44, y: 76, w: 7.2, rot: 10, label: 'App · Device: Bluetooth LE, power, brightness' },
    { type: 'card', x: 27, y: 74, w: 15, rot: -4, label: 'Spec sheet', html: `<b>EMBLEMA · spec</b>
      Display · 480 × 480 round, 60 fps<hr>Controller · ESP32-S3<hr>Firmware · C++ (PlatformIO), my own animation codec<hr>
      Link · Bluetooth LE, Wi-Fi upload<hr>App · Flutter, iOS and Android, home-screen widget<hr>Store · Supabase, Apple in-app purchase check<hr>Boards · KiCad` },
  ],
  phone: { x: 66, y: 68, w: 6.8, rot: 14, screens: [
    { img: R + 'home.jpg', vo: R + 'vo3.mp3', sub: 'The app. The emblem in the car is connected: I pick an animation from the library and it plays on the boot lid.', ms: 5200 },
    { img: R + 'dynamic.jpg', tap: [30, 96], vo: R + 'vo4.mp3', sub: 'Dynamic: the animation can change with the car’s speed, or hold one still frame while driving.', ms: 4800 },
    { img: R + 'device.jpg', tap: [50, 96], vo: R + 'vo5.mp3', sub: 'Device: the emblem pairs over Bluetooth LE; display power, brightness and storage are here.', ms: 4800 },
  ] },
  slides: [
    { k: 'the idea', h: 'A car badge that can change', p: 'EMBLEMA replaces the badge on the boot lid with a round 480 × 480 display that plays any emblem or animation.' },
    { k: 'what I built', h: 'Hardware, firmware, app, store', p: 'ESP32-S3 firmware in C++ (PlatformIO) with my own animation codec, the circuit boards in KiCad, the enclosure, a Flutter app for iOS and Android, and the store backend.' },
    { k: 'how it is used', h: 'Pick it, send it, drive', p: 'The owner picks an emblem in the app or right from the iPhone home-screen widget. It goes to the emblem over Bluetooth LE or Wi-Fi and plays at 60 frames per second.' },
    { k: 'the store', h: 'Animation packs', p: 'A Supabase store with Apple in-app purchase verification, and a way for authors to submit and sell their own animations.' },
    { k: 'status', h: 'A working prototype', p: 'The prototype works, and the app runs on my iPhone.' },
  ],
};
