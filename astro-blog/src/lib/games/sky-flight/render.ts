import { finish, position, type Flight, type Marker } from './course';
import mio from './art/mio.svg?url';
import island from './art/island.svg?url';
import glove from './art/glove.svg?url';
import star from './art/star.svg?url';
import storm from './art/storm.svg?url';
import bat from './art/bat.svg?url';
import rock from './art/rock.svg?url';

const sprites = { mio, island, glove, star, storm, bat, rock };
const art = {} as Record<keyof typeof sprites, HTMLCanvasElement>;
export async function loadArt() {
  await Promise.all((Object.keys(sprites) as (keyof typeof sprites)[]).map(async key => {
    const image = new Image();
    image.src = sprites[key];
    await image.decode();
    // Rasterize once so that the changing perspective never needs to
    // re-render the vector artwork at a new resolution on every frame.
    const bitmap = document.createElement('canvas');
    bitmap.width = image.naturalWidth;
    bitmap.height = image.naturalHeight;
    bitmap.getContext('2d')!.drawImage(image, 0, 0);
    art[key] = bitmap;
  }));
}

type Context = CanvasRenderingContext2D;
const tau = 2 * Math.PI;
const wrap = (v: number, period: number) => ((v % period) + period) % period;
const fade = (v: number) => Math.max(0, Math.min(1, v));
const rainbow = ['#ff6379', '#ff9c4d', '#ffdf54', '#75e49a', '#48c9ff', '#a890fb'];
const height = 600;
export const sideY = (y: number) => 324 + 192 * y;

function sprite(c: Context, name: keyof typeof art, x: number, y: number, size: number, angle = 0) {
  const img = art[name];
  const h = size * img.height / img.width;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.drawImage(img, -size / 2, -h / 2, size, h);
  c.restore();
}

function orb(c: Context, x: number, y: number, radius: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, radius, 0, tau);
  c.fill();
}

function twinkle(c: Context, x: number, y: number, r: number, color = 'white') {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  for (const s of [1, -1]) {
    c.quadraticCurveTo(x + s * r * .09, y - s * r * .12, x + s * r * .8, y);
    c.quadraticCurveTo(x + s * r * .09, y + s * r * .12, x, y + s * r);
  }
  c.fill();
}

function cloud(c: Context, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  for (const [dx, dy, r] of [[-50, 0, 20], [-25, -10, 26], [5, -22, 38], [36, -6, 27], [60, 4, 16]]) {
    orb(c, dx, dy, r, '#d5f3ff');
    orb(c, dx, dy - 5, r * .94, '#fff');
  }
  c.restore();
}

function sky(c: Context, w: number, t: number, pitch: number) {
  const g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, '#2aa6f4');
  g.addColorStop(.5, '#7be0ff');
  g.addColorStop(1, '#fff8ce');
  c.fillStyle = g;
  c.fillRect(0, 0, w, height);
  // The light changes over the course, from a clear morning to sunset.
  const dusk = fade((t - 13) / 18);
  if (dusk) {
    const sunset = c.createLinearGradient(0, 0, 0, height);
    sunset.addColorStop(0, '#655acb');
    sunset.addColorStop(.52, '#ff9fb0');
    sunset.addColorStop(1, '#ffe684');
    c.globalAlpha = dusk;
    c.fillStyle = sunset;
    c.fillRect(0, 0, w, height);
    c.globalAlpha = 1;
  }
  const sunX = w * .78;
  const sunY = 55 + dusk * 285 - pitch;
  const light = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, w * .56);
  light.addColorStop(0, '#fffde6a6');
  light.addColorStop(1, '#ffffff00');
  c.fillStyle = light;
  c.fillRect(0, 0, w, height);
  if (dusk) orb(c, sunX, sunY, 46 * dusk, '#fff7bb');
  c.fillStyle = '#ffffff17';
  for (let i = 0; i < 15; i++) {
    const a = i * tau / 15;
    c.beginPath();
    c.moveTo(sunX, sunY);
    for (const b of [a, a + .14]) c.lineTo(sunX + w * 2 * Math.cos(b), sunY + w * 2 * Math.sin(b));
    c.fill();
  }
  // Several depths of rolling cloud banks.
  for (let layer = 0; layer < 3; layer++) {
    const space = 89 + layer * 29;
    const offset = wrap(t * (8 + 10 * layer), space * 9);
    const base = 485 + 71 * layer - pitch;
    c.fillStyle = ['#ffffff99', '#ecfaff', '#fff'][layer];
    c.beginPath();
    c.rect(0, base, w, 200);
    for (let i = -1; i * space < w + offset + 150; i++) {
      const x = i * space - offset;
      const r = space * (.93 + .32 * Math.cos(i * tau * 2 / 9 + layer * 4));
      c.moveTo(x + r, base);
      c.arc(x, base, r, 0, tau);
    }
    c.fill();
  }
}

function sideScenery(c: Context, w: number, t: number, menu: boolean) {
  for (let i = 0; i < 9; i++) {
    c.globalAlpha = i % 2 ? .55 : .82;
    const x = wrap((i * .39 + .13) * (w + 320) - t * (i % 2 ? 16 : 31), w + 320) - 160;
    cloud(c, x, 94 + i * 79 % 330, .6 + (i % 4) * .28);
  }
  c.globalAlpha = 1;
  if (!menu) {
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = .58;
      const x = wrap((w + 400) * (i + .5) / 3 - t * 63, w + 400) - 200;
      sprite(c, 'island', x, 430 + (i % 2) * 42, 125 + 55 * i);
    }
    c.globalAlpha = 1;
    cloud(c, wrap(w - t * 98, w + 500) - 250, 626, 2.8);
  }
  for (let i = 0; i < 38; i++) {
    const x = wrap(i * 157 - t * 45, w);
    twinkle(c, x, 72 + i * 293 % 480, 5 + 4 * Math.sin(i * 173 + t * 2));
  }
}

function pilot(c: Context, x: number, y: number, size: number, t: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size / 336, size / 336);
  c.globalAlpha *= .82;
  for (let i = 0; i < 6; i++) {
    c.strokeStyle = rainbow[i];
    c.lineWidth = 10;
    c.beginPath();
    const h = 23 + i * 9;
    c.moveTo(-65, h);
    c.bezierCurveTo(-220, h + 55, -250, h - 24 + 21 * Math.sin(t * 4), -700, h + 70);
    c.stroke();
  }
  for (let i = 0; i < 15; i++) {
    twinkle(c, -120 - wrap(i * 53 + t * 214, 456), 56 + Math.sin(i * 7) * 43, 4 + i % 5 * 3);
  }
  c.restore();
  sprite(c, 'mio', x, y, size, angle);
}

function gate(c: Context, x: number, y: number, radius: number) {
  c.save();
  c.translate(x, y);
  c.scale(radius / 100, radius / 100);
  for (const [i, color] of rainbow.entries()) {
    c.strokeStyle = color;
    c.lineWidth = 10;
    c.beginPath();
    c.arc(0, 0, 100 - 9 * i, Math.PI, tau);
    c.stroke();
  }
  cloud(c, -82, 6, .46);
  cloud(c, 82, 6, .46);
  sprite(c, 'star', 0, -80, 46);
  c.restore();
}

function titleScene(c: Context, w: number, t: number) {
  const size = Math.min(w * .34, 355);
  const right = w * .83;
  const islandSize = Math.min(w * .31, 315);
  const y = 347 + 6 * Math.sin(t * 1.4);
  sprite(c, 'island', right, y, islandSize);
  cloud(c, w * .96, 470, 1.4);
  cloud(c, 10, 475, 1.6);
  const line = (u: number) => ({
    x: w * (.33 + u * .39),
    y: 311 - Math.sin(u * Math.PI) * 65 + 9 * Math.cos(u * tau + t * 1.8),
  });
  for (let i = 0; i < 32; i++) {
    const { x, y } = line(i / 32);
    orb(c, x, y, 2.7, 'white');
  }
  for (const u of [.19, .5, .81]) {
    const { x, y } = line(u);
    sprite(c, 'star', x, y, size * .16, Math.sin(t * 2 + u * 8) * .18);
    twinkle(c, x + size * .08, y - size * .06, 8 + Math.sin(t * 3 + u * 8) * 6);
  }
  pilot(c, .208 * w, 300 + Math.sin(t * 2) * 10, size, t, -.14 + Math.sin(t * 1.7) * .04);
}

function drawItem(c: Context, item: Marker, x: number, y: number, unit: number, t: number) {
  const angle = Math.sin(t * 4 + item.at);
  if (item.kind === 'star') {
    orb(c, x, y, unit * .16, '#fffabd66');
    sprite(c, 'star', x, y, unit * .24, angle * .16);
    twinkle(c, x + unit * .1, y - unit * .1, unit * .048 * (1 + angle));
  } else {
    const size = { bat: .77, rock: .56, storm: .68 }[item.kind];
    sprite(c, item.kind, x, y, unit * size, item.kind === 'rock' ? 0 : angle * .09);
  }
}

function side(c: Context, w: number, f: Flight, tilt: number) {
  const scale = Math.min(1, w / 850);
  const x = w * .21;
  const dx = w * .242;
  const goalX = x + (finish - f.time) * dx;
  if (goalX < w + 200) {
    for (let y = 90; y < 610; y += 26) orb(c, goalX, y, 7, 'white');
    gate(c, goalX, 197, 122 * scale);
  }
  for (const item of f.items) {
    const px = x + (item.at - f.time) * dx;
    if (item.taken || px < -100 || px > w + 100) continue;
    drawItem(c, item, px, sideY(position(item, f.time).y), 192 * Math.max(.75, scale), f.time);
  }
  if (f.time < f.immuneUntil && Math.floor(f.time * 7) % 2) c.globalAlpha = .5;
  pilot(c, x, sideY(f.y), 141 * Math.max(.64, scale), f.time, -.06 + tilt * .21);
  c.globalAlpha = 1;
}

// Project each cross-section from Mio's eye position. The player's hands
// and the aiming ring stay in screen space as the world slides past.
function front(c: Context, w: number, f: Flight, tilt: number) {
  const cx = w / 2, cy = 310;
  const lens = Math.min(w * .55, 410);
  const unit = (seconds: number) => lens / (1 + seconds * 2.15);
  const px = (x: number, u: number) => cx + (x - f.x) * u;
  const py = (y: number, u: number) => cy + (y - f.y) * u;
  for (let i = 0; i < 24; i++) {
    const z = wrap(i * .37 - f.time, 8.88) - .24;
    const u = unit(z);
    const x = px((i % 2 ? 1 : -1) * (3.4 + i % 5), u);
    const y = py(i % 3 ? 2.5 : -2.2, u);
    c.globalAlpha = fade((8.6 - z) / 3) * .88;
    if (i % 7 === 2) sprite(c, 'island', x, y, 2.15 * u);
    else cloud(c, x, y, u / 60);
  }
  c.globalAlpha = 1;
  // Wind streaks on the edges of the flyable space provide depth cues.
  for (let i = 0; i < 60; i++) {
    const a = i * 2.4;
    const z = wrap(i * 1.37 - f.time, 3.3) - .28;
    const x = 2.45 * Math.cos(a), y = 2.45 * Math.sin(a);
    c.beginPath();
    c.moveTo(px(x, unit(z)), py(y, unit(z)));
    c.lineTo(px(x, unit(z + .085)), py(y, unit(z + .085)));
    c.strokeStyle = '#ffffff9c';
    c.lineWidth = 2.5;
    c.stroke();
  }
  const remaining = finish - f.time;
  if (remaining < 7) {
    c.globalAlpha = fade(7 - remaining);
    const u = unit(remaining);
    gate(c, px(0, u), py(1.5, u), u * 5.4);
    c.globalAlpha = 1;
  }
  for (const item of f.items) {
    const dt = item.at - f.time;
    if (item.taken || dt > 5 || dt < -.32) continue;
    const p = position(item, f.time);
    const u = unit(dt);
    c.globalAlpha = fade(5 - dt) * fade((dt + .32) * 5);
    drawItem(c, item, px(p.x, u), py(p.y, u), u, f.time);
  }
  c.globalAlpha = 1;
  for (const width of [6, 3]) {
    c.beginPath();
    c.arc(cx, cy, 23, 0, tau);
    c.strokeStyle = width === 6 ? '#1f597996' : '#fff';
    c.lineWidth = width;
    c.stroke();
  }
  orb(c, cx, cy, 3, 'white');
  const size = Math.min(212, w * .26);
  for (const sign of [1, -1]) {
    c.save();
    c.translate(cx, 0);
    c.scale(sign, 1);
    sprite(c, 'glove', -w * .5 + size * .28, 600 - size * (.10 + .05 * Math.sin(f.time * 3 + sign) + sign * f.x * .08), size, tilt * .25);
    c.restore();
  }
  if (f.time <= 3.1) return;
  // Show position within the limits even when no close markers are visible.
  c.fillStyle = '#153e695c';
  c.beginPath();
  c.roundRect(cx - 49, 505, 98, 78, 16);
  c.fill();
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
    orb(c, cx + x * 30, 544 + y * 23, 2.6, '#fff9');
  }
  orb(c, cx + f.x * 36, 544 + f.y * 28, 8, 'white');
  orb(c, cx + f.x * 36, 544 + f.y * 28, 5, '#ff5370');
}

export function paint(c: Context, f: Flight | null, t: number, tilt: number, sparkle: number) {
  if (!c.canvas.width || !c.canvas.height) return;
  const scale = c.canvas.height / height;
  const w = c.canvas.width / scale;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  sky(c, w, f?.time ?? 0, f?.mode === 'front' ? f.y * 72 : 0);
  if (f?.mode === 'front') front(c, w, f, tilt);
  else {
    sideScenery(c, w, t, !f);
    if (f) side(c, w, f, tilt);
    else titleScene(c, w, t);
  }
  if (!f) return;
  if (f.immuneUntil - t > 1.25) {
    c.fillStyle = '#ff436c42';
    c.fillRect(0, 0, w, height);
  }
  if (sparkle > 0) {
    for (let i = 0; i < 9; i++) {
      const a = i * tau / 9;
      const r = 47 + (1 - sparkle) * 56;
      const x = f.mode === 'side' ? w * .21 : w / 2;
      const y = f.mode === 'side' ? sideY(f.y) : 310;
      twinkle(c, x + Math.cos(a) * r, y + Math.sin(a) * r, sparkle * 16, i % 2 ? '#fff' : '#ffdf23');
    }
  }
}
