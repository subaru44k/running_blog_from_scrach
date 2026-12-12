import * as T from 'three';
import { ball, piping, profile, surface, tau, type Ring } from './shapes';

const skin = '#ffdbba';

function face() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  c.scale(1024 / 280, 1024 / 280);
  c.translate(280, -40);
  c.fillStyle = skin;
  c.fillRect(-280, 40, 560, 280);
  function ellipse(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fill();
  }
  function line(d: string, color: string, width: number) {
    c.strokeStyle = color;
    c.lineCap = 'round';
    c.lineWidth = width;
    c.stroke(new Path2D(d));
  }
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    const blush = c.createRadialGradient(58, 235, 1, 58, 235, 27);
    blush.addColorStop(0, '#ff9187ae');
    blush.addColorStop(1, '#ff887700');
    ellipse(58, 235, 28, 28, blush);
    line('M23 178 Q 42 166 63 181', '#915238', 3.8);
    line('M23 198 Q 39 184 60 200', '#ba7049', 1.8);
    ellipse(43, 212, 20, 14, '#fffbef');
    const iris = c.createLinearGradient(0, 200, 0, 227);
    iris.addColorStop(0, '#311827');
    iris.addColorStop(0.7, '#80442b');
    iris.addColorStop(1, '#dfa763');
    ellipse(43, 212, 14, 15, iris);
    ellipse(43, 210, 7, 10, '#341b1a');
    ellipse(43 - 5 * s, 206, 4.4, 4.4, 'white');
    ellipse(43 + 6 * s, 218, 2.3, 2.3, '#fff5c9');
    line('M23 207 C 32 192 54 193 63 209 L68 205', '#421f20', 4.5);
    line('M58 202 L63 198', '#421f20', 2.6);
    ellipse(56, 232, 1.6, 1.6, '#fff5e6');
    c.restore();
  }
  line('M-15 259 Q0 272 15 259', '#a3423d', 3);
  line('M-5 268 Q0 270 5 268', '#fff1dd', 1.7);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshPhongMaterial({ map, specular: 0x060505 });
}

function head(g: T.Group) {
  const outline = new T.CatmullRomCurve3(
    [
      [56, 1, -8],
      [75, 57, -9],
      [110, 84, -10],
      [154, 94, -10],
      [198, 89, -6],
      [228, 81, 1],
      [254, 71, 10],
      [277, 51, 21],
      [298, 14, 39],
      [300, 0, 42],
    ].map((p) => new T.Vector3(...p)),
  );
  const paint = face();
  const geo = surface(g, paint, 96, 72, (u, v) => {
    const { x: y, y: r, z } = outline.getPoint(v);
    const a = (u - 0.5) * tau;
    const nose = 8 * Math.exp(-((y - 235) ** 2 / 110 + (a * a) / 0.009));
    return [r * Math.sin(a), y, z + r * 1.07 * Math.cos(a) + nose];
  });
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, (320 + geo.getAttribute('position').getY(i)) / 280);

  for (const s of [-1, 1]) {
    ball(g, skin, [s * 86, 222, 9], 16, 26, 15).rotation.z = -s * 0.25;
    ball(g, '#f5a485', [s * 88, 222, 20], 9, 16, 6);
  }
  // Each half sweeps away from the parting, curls under at the nape.
  const locks = new T.CatmullRomCurve3(
    [
      [42, 0.1, 0],
      [50, 49, 0],
      [70, 80, 0],
      [92, 97, -0.06],
      [108, 104, 0.01],
      [145, 112, 0.52],
      [179, 117, 0.86],
      [209, 121, 1.09],
      [238, 128, 1.18],
      [271, 128, 1.13],
      [296, 110, 1.05],
      [307, 87, 0.92],
      [301, 75, 0.85],
      [278, 69, 0.9],
    ].map((p) => new T.Vector3(...p)),
    false,
    'catmullrom',
  );
  for (const s of [-1, 1]) {
    surface(
      g,
      '#744733',
      112,
      90,
      (u, v) => {
        const { x: y, y: r, z: part } = locks.getPoint(v);
        const t = s > 0 ? u : 1 - u;
        const a = Math.PI * t + (y < 106 ? 0 : part) * (1 - t);
        const groove = Math.cos(t * 10 * tau + 1.5 * Math.sin(v * 7));
        const radius = r * (1 + 0.011 * groove);
        return [
          s * radius * Math.sin(a) + 12 * Math.sin(Math.PI * v) * Math.pow(1 - t, 4),
          y + Math.max(0, v - 0.58) * groove * 4,
          -15 + radius * Math.cos(a) * (1.12 - 0.34 * Math.max(0, v - 0.54) * 2),
        ];
      },
      false,
    );
    for (let i = 0; i < 3; i++) {
      const offset = i * 5;
      const fringe: Ring[] = [
        [84, 2, 3, 9, 79],
        [104, 15, 12, 10 + s * 14, 95],
        [134, 18, 14, 9 + s * (44 + offset), 84 - offset],
        [172, 14, 12, 7 + s * (68 + offset), 60 - offset],
        [198, 9, 8, s * (87 + offset), 44 - offset],
        [239, 8, 7, s * (108 + offset), 38 - offset],
        [278, 6, 6, s * (103 + offset), 37 - offset],
        [302, 1, 1, s * (77 + offset), 32 - offset],
      ];
      profile(g, ['#814e36', '#72412d', '#603425'][i], fringe);
    }
    piping(
      g,
      '#a86c49',
      [
        [10 + s * 20, 100, 103],
        [10 + s * 46, 130, 96],
        [6 + s * 67, 167, 74],
        [s * 87, 191, 53],
      ],
      1.6,
    );
  }
}

export function makeModel() {
  const g = new T.Group();
  head(g);
  profile(g, skin, [
    [254, 31, 34],
    [308, 31, 33],
    [328, 37, 35],
    [345, 80, 49],
    [366, 112, 58],
    [392, 105, 58],
    [423, 79, 47],
  ]);
  for (const s of [-1, 1]) {
    profile(g, skin, [
      [356, 1, 1, 100 * s],
      [368, 26, 31, 110 * s],
      [413, 31, 36, 120 * s],
      [492, 25, 28, 132 * s],
      [561, 22, 22, 150 * s, -5],
      [599, 24, 25, 165 * s, -4],
      [677, 18, 18, 199 * s, 12],
      [721, 15, 14, 218 * s, 23],
      [749, 22, 13, 233 * s, 30],
      [769, 19, 11, 246 * s, 32],
      [778, 2, 2, 249 * s, 32],
    ]);
    for (let i = 0; i < 4; i++) {
      const x = (229 + i * 7) * s,
        y = 750 - i * 2,
        len = [47, 59, 57, 47][i];
      profile(g, skin, [
        [y, 6, 8, x, 34],
        [y + 18, 6, 7, x + s * 11, 34],
        [y + len - 5, 4.7, 5, x + s * (28 + i * 5), 39],
        [y + len, 0, 0, x + s * (30 + i * 5), 40],
      ]);
    }
    profile(g, skin, [
      [733, 1, 1, 223 * s, 33],
      [742, 7, 7, 220 * s, 34],
      [760, 9, 8, 220 * s, 39],
      [785, 6, 6, 231 * s, 45],
      [790, 0, 0, 234 * s, 46],
    ]);
    profile(g, skin, [
      [694, 51, 52, 55 * s],
      [800, 54, 56, 59 * s],
      [920, 44, 47, 54 * s],
      [1008, 36, 39, 49 * s, 4],
      [1050, 34, 34, 50 * s],
      [1114, 37, 39, 55 * s, -9],
      [1220, 26, 28, 48 * s, -5],
      [1307, 19, 22, 43 * s],
      [1358, 22, 22, 43 * s],
      [1386, 20, 20, 43 * s],
    ]);
  }
  return g;
}
