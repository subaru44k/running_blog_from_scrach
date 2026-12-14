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
  // Share body geometry and the face texture, but keep clothes independent.
  const chat = model.clone();
  const chatParts = closet.map(() => new T.Group());
  chat.add(...chatParts);
  chat.visible = false;
  scene.add(model, chat);
  const root = document.querySelector<HTMLElement>('.d3')!;
  const status = document.querySelector<HTMLElement>('#status')!;
  const steps = [...root.querySelectorAll('#steps svg')];
  const picks = [button('playerPick'), button('chatPick')];
  let timer: number | undefined;
  let page = 0;
  const offset = () => page * items.length;

  const parts = closet.map(() => new T.Group());
  model.add(...parts);
  let slot = 2;
  let spinning = false;
  let closeUp = false;
  const outfit = closet.map((group) => ({ id: 0, color: group.colors[0] }));
  const chatOutfit: typeof outfit = [];
  const reactions = [0, 0];
  const sparkle = root.querySelector<HTMLElement>('.sparkle')!;
  const thumbnails = new Map<string, string[]>();

  function dress(i: number, id: number, color = closet[i].colors[id]) {
    clear(parts[i]);
    closet[i].make(parts[i], id, palette[color][1]);
    outfit[i] = { id, color };
  }

  // Use the same WebGL context for the small renders and the full model.
  function previews() {
    const key = slot + ':' + page;
    if (thumbnails.has(key)) return thumbnails.get(key)!;
    const display = studio();
    const part = new T.Group();
    display.add(part);
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
    renderer.setSize(300, 224, false);
    const group = closet[slot];
    const urls = group.items.slice(offset(), offset() + items.length).map((name, index) => {
      const i = index + offset();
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
    thumbnails.set(key, urls);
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
    const [center, height] = chat.visible
      ? [724, Math.max(1640, (1260 * h) / w)]
      : closeUp
        ? zoomViews[slot]
        : [734, 1610];
    camera.top = height / 2;
    camera.bottom = -camera.top;
    camera.right = (camera.top * w) / h;
    camera.left = -camera.right;
    model.position.x = chat.visible ? -camera.right / 2 : 0;
    chat.position.x = -model.position.x;
    chat.rotation.y = model.rotation.y;
    camera.position.set(0, -center, 3000);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function refresh() {
    const group = closet[slot];
    const { id, color } = outfit[slot];
    const urls = previews();
    document.querySelector('#page')!.textContent = page + 1 + ' / ' + Math.ceil(group.items.length / items.length);
    tabs.forEach((el, i) => pressed(el, i === slot));
    items.forEach((el, i) => {
      const img = el.querySelector('img')!;
      if (urls[i]) img.src = urls[i];
      img.hidden = !urls[i];
      el.querySelector('span')!.textContent = group.items[i + offset()];
      pressed(el, i + offset() === id);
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
  function showSelectedPage() {
    page = Math.floor(outfit[slot].id / items.length);
    refresh();
  }
  function changePage(delta: number) {
    const count = Math.ceil(closet[slot].items.length / items.length);
    page = (page + delta + count) % count;
    refresh();
  }
  button('prev').onclick = () => changePage(-1);
  button('next').onclick = () => changePage(1);
  tabs.forEach((el, i) => {
    el.onclick = () => {
      slot = i;
      showSelectedPage();
    };
  });
  items.forEach((el, i) => {
    el.onclick = () => {
      const id = i + offset();
      if (outfit[slot].id !== id) dress(slot, id);
      refresh();
    };
  });
  colors.forEach((el, i) => {
    el.onclick = () => {
      dress(slot, outfit[slot].id, i);
      showSelectedPage();
    };
  });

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
    showSelectedPage();
  };
  function resetOutfit() {
    closet.forEach((_, i) => dress(i, 0));
    slot = 2;
    spin(false);
    model.rotation.y = 0;
    zoom(false);
    showSelectedPage();
  }
  button('reset').onclick = resetOutfit;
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

  function tryOn(i: number, id: number, color = closet[i].colors[id]) {
    clear(chatParts[i]);
    closet[i].make(chatParts[i], id, palette[color][1]);
  }

  function completeOutfit() {
    if (chat.visible) return;
    clearTimeout(timer);
    spin(false);
    drag = undefined;
    model.rotation.y = 0;
    chat.visible = true;
    root.classList.add('dueling');
    root.dataset.phase = 'choosing';
    zoom(false);
    for (const pick of picks) {
      pick.disabled = true;
      pressed(pick, false);
    }
    delete root.dataset.pick;
    steps.forEach((step) => step.classList.remove('thinking', 'done'));
    // Start fully dressed in a neutral outfit. Audition one alternative before
    // settling on each piece, with a shared accent color across the look.
    const base = [5, 5, 2, 1, 1];
    base.forEach((id, i) => tryOn(i, id, 7));
    const accent = Math.floor(Math.random() * (palette.length - 1));
    chatOutfit.length = 0;
    reactions.fill(0);
    function choose(i: number) {
      if (i === closet.length) {
        root.dataset.phase = 'vote';
        status.textContent = 'どっちのコーデがすき？\nなんどでも えらびなおせるよ';
        picks.forEach((pick) => (pick.disabled = false));
        canvas.setAttribute(
          'aria-label',
          '左はあなた、右はチャットさん。チャットさんのコーデは' +
            chatOutfit
              .map(({ id, color }, index) => palette[color][0] + 'の' + closet[index].items[id])
              .join('、'),
        );
        return;
      }
      const group = closet[i];
      const options = group.items
        .map((_, index) => index)
        .filter((id) => group.items[id] !== 'なし' && id !== base[i] && id !== outfit[i].id);
      const sample = () => options.splice(Math.floor(Math.random() * options.length), 1)[0];
      const candidate = sample();
      const final = sample();
      const color = i === 2 || i === 4 ? accent : group.colors[final];
      steps[i].classList.add('thinking');
      status.textContent = 'チャットさんが' + group.name + 'をえらんでいます…';
      tryOn(i, candidate);
      render();
      timer = window.setTimeout(() => {
        tryOn(i, final, color);
        chatOutfit.push({ id: final, color });
        steps[i].classList.replace('thinking', 'done');
        status.textContent = group.name + 'は ' + group.items[final] + 'に きめたよ';
        render();
        timer = window.setTimeout(() => choose(i + 1), 700);
      }, 950);
    }
    canvas.setAttribute('aria-label', '左はあなた、右はチャットさん。コーデをえらんでいます。');
    choose(0);
    button('edit').focus({ preventScroll: true });
    root.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  button('complete').onclick = completeOutfit;
  function returnToEditor(restart: boolean) {
    clearTimeout(timer);
    spin(false);
    chat.visible = false;
    sparkle.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    chatParts.forEach(clear);
    root.classList.remove('dueling');
    delete root.dataset.phase;
    delete root.dataset.pick;
    model.rotation.y = 0;
    if (restart) resetOutfit();
    else refresh();
    button('complete').focus({ preventScroll: true });
  }
  button('edit').onclick = () => returnToEditor(false);
  button('again').onclick = () => returnToEditor(true);
  function compliment(side: number) {
    const look = side === 0 ? outfit : chatOutfit;
    const item = (index: number) => closet[index].items[look[index].id];
    const shoeColor = palette[look[4].color][0];
    const lines = [
      item(2) + 'と ' + item(3) + 'が ぴったり',
      (shoeColor === 'ネイビー' ? shoeColor : shoeColor + 'いろ') + 'の くつで おでかけしたいね',
      item(0) === 'なし'
        ? item(2) + 'が とっても おにあい'
        : item(0) + 'が よく にあうね',
    ];
    const count = reactions[side]++;
    const cheers =
      side === 0
        ? ['あなたの コーデ すてきだね', 'いろあわせが じょうずだね', 'おしゃれの たつじんだね']
        : [
            'チャットさんの コーデ すてきだね',
            'わあ えらんでくれて ありがとう',
            'すてきな ところを みつけたね',
          ];
    return cheers[count % cheers.length] + '\n' + lines[count % lines.length];
  }

  function celebrate() {
    sparkle.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const [index, symbol] of [...sparkle.children].entries()) {
      symbol.animate(
        [
          { opacity: 0, transform: 'translateY(25px) scale(.35)' },
          { opacity: 1, transform: 'translateY(0) scale(1.15)', offset: 0.35 },
          { opacity: 0, transform: 'translateY(-48px) scale(.8)' },
        ],
        { duration: 1150, delay: index * 55, easing: 'ease-out' },
      );
    }
  }

  picks.forEach((pick, i) => {
    pick.onclick = () => {
      if (root.dataset.phase !== 'vote' && root.dataset.phase !== 'result') return;
      root.dataset.phase = 'result';
      root.dataset.pick = i === 0 ? 'player' : 'chat';
      picks.forEach((other) => pressed(other, other === pick));
      status.textContent = compliment(i);
      celebrate();
    };
  });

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
    if (chat.visible) return;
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
  button('complete').disabled = false;
  document.querySelector('#loading')!.remove();
}
