import { advance, clamp, finish, newFlight, starCount, type Flight, type Mode } from './course';
import { loadArt, paint } from './render';

export function setup() {
  const sky = document.querySelector<HTMLElement>('#sky')!;
  const canvas = sky.querySelector('canvas')!;
  const context = canvas.getContext('2d', { alpha: false })!;
  const element = (id: string) => sky.querySelector<HTMLElement>('#' + id)!;
  const menu = element('menu'), hud = element('hud'), pause = element('pause');
  const overlay = element('overlay'), again = element('again'), hint = element('hint');
  const bar = element('progress'), count = element('count'), hearts = element('hearts');
  const sound = element('sound'), wide = element('wide');
  let flight: Flight | null = null;
  let playing = false;
  let loaded = false;
  let tilt = 0, sparkle = 0, menuTime = 0;
  const keys = new Set<string>();
  const target = { x: 0, y: 0 };
  let drag: { id: number; x: number; y: number } | null = null;
  let audio: AudioContext | undefined;
  let audible = true;

  function chime(notes: number[]) {
    if (!audible || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    const ctx = audio;
    notes.forEach((hz, i) => {
      const at = ctx.currentTime + i * .093;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(.001, at);
      gain.gain.linearRampToValueAtTime(.075, at + .01);
      gain.gain.exponentialRampToValueAtTime(.001, at + .23);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + .25);
    });
  }

  function draw() {
    if (loaded) paint(context, flight, flight?.time ?? menuTime, tilt, sparkle);
  }
  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    draw();
  }).observe(sky);

  function updateScore(f: Flight) {
    hearts.textContent = '♥'.repeat(f.hearts) + '♡'.repeat(3 - f.hearts);
    hearts.setAttribute('aria-label', 'ハート' + f.hearts + 'つ');
    count.textContent = String(f.stars);
  }

  function start(mode: Mode) {
    flight = newFlight(mode);
    target.x = target.y = sparkle = tilt = 0;
    menu.hidden = overlay.hidden = true;
    hud.hidden = pause.hidden = hint.hidden = false;
    hint.textContent = mode === 'front' ? '上下左右にドラッグして 星にあわせよう' : '上下にドラッグして 星をとろう';
    playing = true;
    canvas.classList.add('playing');
    updateScore(flight);
    chime([523, 659, 784]);
    if (!sky.classList.contains('wide')) {
      if (sky.clientHeight + 90 > window.innerHeight) wide.click();
      else sky.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  function stop(reason: 'pause' | 'clear' | 'miss') {
    if (!flight || !playing) return;
    playing = false;
    keys.clear();
    drag = null;
    canvas.classList.remove('playing');
    pause.hidden = hint.hidden = true;
    element('message').textContent = { pause: 'ひとやすみ', clear: 'ゴール！', miss: 'ざんねん！' }[reason];
    element('total').textContent = flight.stars + ' / ' + starCount;
    again.textContent = reason === 'pause' ? 'つづける' : 'もういちど';
    again.onclick = () => {
      if (!flight) return;
      if (reason !== 'pause') return start(flight.mode);
      playing = true;
      overlay.hidden = true;
      pause.hidden = false;
      canvas.classList.add('playing');
    };
    overlay.hidden = false;
    again.focus({ preventScroll: true });
    if (reason === 'clear') chime([523, 659, 784, 1047, 784, 1047]);
    if (reason === 'miss') chime([392, 330, 262]);
  }

  element('back').onclick = () => {
    const mode = flight!.mode;
    flight = null;
    hud.hidden = overlay.hidden = true;
    menu.hidden = false;
    element(mode).focus({ preventScroll: true });
    draw();
  };
  pause.onclick = () => stop('pause');
  sound.onclick = () => {
    audible = !audible;
    sound.setAttribute('aria-pressed', String(audible));
    chime([784]);
  };
  wide.onclick = () => {
    const active = sky.classList.toggle('wide');
    wide.setAttribute('aria-pressed', String(active));
    wide.setAttribute('aria-label', active ? 'もとの大きさ' : '大きくあそぶ');
  };
  window.addEventListener('blur', () => stop('pause'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop('pause');
  });

  canvas.onpointerdown = (e) => {
    if (!playing || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    steer(e);
  };
  function steer(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    const bounds = canvas.getBoundingClientRect();
    if (flight?.mode === 'side') {
      target.y = clamp(((e.clientY - bounds.top) / bounds.height - .54) / .32);
    } else {
      const unit = Math.min(bounds.height, bounds.width) * .24;
      target.x = clamp(target.x + (e.clientX - drag.x) / unit);
      target.y = clamp(target.y + (e.clientY - drag.y) / unit);
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
  }
  canvas.onpointermove = steer;
  canvas.onlostpointercapture = (e) => { if (drag?.id === e.pointerId) drag = null; };

  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'Escape' && !e.repeat) {
      if (playing) stop('pause');
      else if (sky.classList.contains('wide')) wide.click();
    } else if (playing && e.key.startsWith('Arrow')) {
      e.preventDefault();
      keys.add(e.key);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key));
  let actionHeld = false;
  function controls(dt: number) {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
    const held = (n: number) => Boolean(pad?.buttons[n]?.pressed);
    const action = held(0) || held(1) || held(9);
    if (action && !actionHeld) {
      if (playing && held(9)) stop('pause');
      else if (!overlay.hidden) again.click();
      else if (!menu.hidden) start(held(1) ? 'front' : 'side');
    }
    actionHeld = action;
    if (!playing || !flight) return;
    const axis = (index: number, negative: string, positive: string, button: number) => {
      if (keys.has('Arrow' + negative) || held(button)) return -1;
      if (keys.has('Arrow' + positive) || held(button + 1)) return 1;
      const value = pad?.axes[index] ?? 0;
      return Math.abs(value) > .24 ? value : 0;
    };
    const x = axis(0, 'Left', 'Right', 14), y = axis(1, 'Up', 'Down', 12);
    if (x) target.x = clamp(flight.x + x * dt * 2.4);
    if (y) target.y = clamp(flight.y + y * dt * 2.4);
  }

  function tick(f: Flight, dt: number) {
    const before = f.y;
    const item = advance(f, dt, target);
    tilt += ((f.y - before) / (2.4 * dt) - tilt) * Math.min(1, dt * 10);
    sparkle = Math.max(0, sparkle - dt * 2.7);
    if (item) {
      updateScore(f);
      if (item.kind === 'star') {
        sparkle = 1;
        chime([880, 1175]);
      } else chime([262, 147]);
    }
    const progress = f.time / finish * 100;
    bar.style.width = progress + '%';
    bar.parentElement!.setAttribute('aria-valuenow', String(Math.floor(progress)));
    if (f.time > 3.1) hint.hidden = true;
    if (!f.hearts) stop('miss');
    else if (f.time >= finish) stop('clear');
  }

  let previous = 0, lastMenuDraw = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function frame(now: number) {
    const dt = Math.min(.05, (now - previous) / 1000);
    previous = now;
    controls(dt);
    if (playing && flight && dt > 0) {
      tick(flight, dt);
      draw();
    } else if (!flight && !reduced.matches) {
      menuTime += dt;
      if (now - lastMenuDraw > 32 && sky.getBoundingClientRect().bottom > 0) {
        lastMenuDraw = now;
        draw();
      }
    }
    requestAnimationFrame(frame);
  }

  loadArt().then(() => {
    loaded = true;
    element('loading').hidden = true;
    for (const mode of ['side', 'front'] as const) {
      const button = element(mode) as HTMLButtonElement;
      button.disabled = false;
      button.onclick = () => start(mode);
    }
    draw();
    requestAnimationFrame(frame);
  }).catch(() => {
    element('loading').textContent = '読み込めませんでした。ページを更新してください。';
  });
}
