import * as T from 'three';
import { makeModel } from './model';
import { clear, tau } from './shapes';
import { closet, palette } from './wardrobe';

const canvas = document.querySelector<HTMLCanvasElement>('#model')!;
const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!;
const tabs = [...document.querySelectorAll<HTMLButtonElement>('#parts button')];
const items = [...document.querySelectorAll<HTMLButtonElement>('#items button')];
const colors = [...document.querySelectorAll<HTMLButtonElement>('#colors button')];
const pressed = (el: HTMLButtonElement, on: boolean) => el.setAttribute('aria-pressed', String(on));

function studio() {
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xfff7f6, 0xffdfec, 1.85));
  const key = new T.DirectionalLight(0xfff7eb, 1.94);
  key.position.set(-4, 7, 5);
  const rim = new T.DirectionalLight(0xffe8ce, 2.7);
  rim.position.set(4, 4, -5);
  scene.add(key, rim);
  return scene;
}

export function start(renderer: T.WebGLRenderer) {
  const scene = studio();
  const camera = new T.OrthographicCamera(-700, 700, 800, -800, 1, 6000);
  const model = makeModel();
  scene.add(model);

  const parts = closet.map(() => new T.Group());
  model.add(...parts);
  let slot = 2;
  let spinning = false;
  let closeUp = false;
  const outfit = closet.map((group) => ({ id: 0, color: group.colors[0] }));
  const thumbnails = new Map<number, string[]>();

  function dress(i: number, id: number, color = closet[i].colors[id]) {
    clear(parts[i]);
    closet[i].make(parts[i], id, palette[color][1]);
    outfit[i] = { id, color };
  }

  // Use the same WebGL context for the small renders and the full model.
  function previews() {
    if (thumbnails.has(slot)) return thumbnails.get(slot)!;
    const display = studio();
    const part = new T.Group();
    display.add(part);
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
    renderer.setSize(300, 224, false);
    const group = closet[slot];
    const urls = group.items.map((name, i) => {
      if (name === 'なし') return '';
      group.make(part, i, palette[group.colors[i]][1]);
      part.rotation.y = slot === 4 ? -0.58 : -0.19;
      part.rotation.x = slot === 4 ? 0.36 : 0.15;
      const bounds = new T.Box3().setFromObject(part, true);
      const center = bounds.getCenter(new T.Vector3());
      const size = bounds.getSize(new T.Vector3());
      cam.position.copy(center);
      cam.position.z += 3000;
      cam.top = Math.max(size.y, (size.x * 224) / 300) * 0.57;
      cam.bottom = -cam.top;
      cam.right = (cam.top * 300) / 224;
      cam.left = -cam.right;
      cam.updateProjectionMatrix();
      renderer.render(display, cam);
      const url = canvas.toDataURL();
      clear(part);
      return url;
    });
    thumbnails.set(slot, urls);
    return urls;
  }

  function render() {
    const density = Math.min(Math.max(1.5, devicePixelRatio), 2.5);
    const w = Math.round(canvas.clientWidth * density),
      h = Math.round(canvas.clientHeight * density);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    const zoomViews = [
      [375, 862],
      [375, 862],
      [385, 862],
      [869, 870],
      [1210, 680],
    ];
    const [center, height] = closeUp ? zoomViews[slot] : [734, 1610];
    camera.top = height / 2;
    camera.bottom = -camera.top;
    camera.right = (camera.top * w) / h;
    camera.left = -camera.right;
    camera.position.set(0, -center, 3000);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function refresh() {
    const group = closet[slot];
    const { id, color } = outfit[slot];
    const urls = previews();
    tabs.forEach((el, i) => pressed(el, i === slot));
    items.forEach((el, i) => {
      const img = el.querySelector('img')!;
      if (urls[i]) img.src = urls[i];
      img.hidden = !urls[i];
      el.querySelector('span')!.textContent = group.items[i];
      pressed(el, i === id);
    });
    colors.forEach((el, i) => {
      el.disabled = group.items[id] === 'なし';
      pressed(el, !el.disabled && i === color);
    });
    document.querySelector('#colorName')!.textContent = group.items[id] === 'なし' ? 'なし' : palette[color][0];
    document.querySelector('#choice')!.textContent = group.items[id];
    canvas.setAttribute(
      'aria-label',
      '3Dモデル。左右の矢印キーで回転。' +
        outfit
          .map(
            ({ id, color }, i) =>
              closet[i].name +
              'は' +
              (closet[i].items[id] === 'なし' ? 'なし' : palette[color][0] + 'の' + closet[i].items[id]),
          )
          .join('、'),
    );
    render();
  }
  function zoom(value: boolean) {
    closeUp = value;
    pressed(button('zoom'), value);
    document.querySelector('#stage')!.classList.toggle('close-up', value);
    render();
  }
  tabs.forEach(
    (el, i) =>
      (el.onclick = () => {
        slot = i;

        refresh();
      }),
  );
  items.forEach(
    (el, i) =>
      (el.onclick = () => {
        if (outfit[slot].id !== i) dress(slot, i);
        refresh();
      }),
  );
  colors.forEach(
    (el, i) =>
      (el.onclick = () => {
        dress(slot, outfit[slot].id, i);
        refresh();
      }),
  );

  let frame = 0;
  function spin(value: boolean) {
    spinning = value;
    pressed(button('spin'), value);
    button('spin').querySelector('span')!.textContent = value ? 'とめる' : 'くるくる';
    cancelAnimationFrame(frame);
    let last = performance.now();
    function step(now: number) {
      model.rotation.y += (Math.min(80, now - last) * tau) / 8000;
      last = now;
      render();
      frame = requestAnimationFrame(step);
    }
    if (value) frame = requestAnimationFrame(step);
  }

  function turn(delta: number) {
    spin(false);
    model.rotation.y += delta;
    render();
  }
  button('spin').onclick = () => spin(!spinning);
  button('left').onclick = () => turn(-tau / 8);
  button('right').onclick = () => turn(tau / 8);
  button('front').onclick = () => turn(-model.rotation.y);
  button('zoom').onclick = () => zoom(!closeUp);
  button('shuffle').onclick = () => {
    closet.forEach((group, i) => dress(i, Math.floor(Math.random() * group.items.length)));
    refresh();
  };
  button('reset').onclick = () => {
    closet.forEach((_, i) => dress(i, 0));
    slot = 2;
    spin(false);
    model.rotation.y = 0;
    zoom(false);
    refresh();
  };
  button('photo').onclick = () => {
    const photo = document.createElement('canvas');
    photo.width = 1200;
    photo.height = 1600;
    const ctx = photo.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 0, 1600);
    bg.addColorStop(0, '#ffe5e7');
    bg.addColorStop(0.67, '#fff7e7');
    bg.addColorStop(1, '#f6d9ed');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 1600);
    ctx.fillStyle = '#ffffff80';
    ctx.beginPath();
    ctx.roundRect(117, 49, 966, 1475, [483, 483, 60, 60]);
    ctx.fill();
    for (const [x, y, size] of [
      [215, 367, 30],
      [270, 329, 15],
      [920, 474, 27],
      [972, 517, 16],
      [220, 1140, 18],
      [930, 1250, 31],
    ]) {
      ctx.fillStyle = size > 20 ? '#ffc05e' : '#ff98af';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8,
          r = i % 2 ? size * 0.34 : size;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 1.32);
      }
      ctx.fill();
    }
    for (const [y, w, h, color] of [
      [1491, 464, 74, '#f3cbda'],
      [1475, 464, 74, '#fff'],
      [1491, 175, 23, '#f6e3ec'],
    ] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(600, y, w, h, 0, 0, tau);
      ctx.fill();
    }
    const cam = new T.OrthographicCamera(-600, 600, 800, -800, 1, 6000);
    cam.position.set(0, -740, 3000);
    renderer.setSize(1200, 1600, false);
    renderer.render(scene, cam);
    ctx.drawImage(canvas, 0, 0);
    render();
    const link = document.createElement('a');
    link.download = 'dressup-3d.png';
    link.href = photo.toDataURL();
    link.click();
  };

  let drag: { id: number; x: number; y: number; angle: number; moved: boolean } | undefined;
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return;
    spin(false);
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: model.rotation.y, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x) < 5) return;
    drag.moved = true;
    model.rotation.y = drag.angle + ((e.clientX - drag.x) * tau) / canvas.clientWidth;
    render();
  };
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId || drag.moved || Math.abs(e.clientY - drag.y) > 6) return;
    const rect = canvas.getBoundingClientRect();
    const pointer = new T.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    const ray = new T.Raycaster();
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObject(model)[0];
    if (!hit) return;
    const y = -hit.point.y;
    const area = y < 300 ? 0 : y < 404 ? 1 : y < 563 ? 2 : y < 1220 ? 3 : 4;
    tabs[area].click();
  };
  canvas.onlostpointercapture = () => {
    drag = undefined;
  };
  canvas.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      turn(e.key === 'ArrowLeft' ? -tau / 8 : tau / 8);
    }
  };
  canvas.addEventListener('webglcontextrestored', render);
  new ResizeObserver(render).observe(canvas);
  closet.forEach((_, i) => dress(i, 0));
  refresh();
  document.querySelector('#loading')!.remove();
}
