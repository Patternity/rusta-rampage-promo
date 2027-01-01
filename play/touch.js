// Thumbs instead of a keyboard. The left half of the screen is a stick to run with,
// the right half one to aim and shoot, each begins where the thumb comes down. The
// game sees all of it as one more gamepad; see src/touch.rs for the other side.
window.thumbs = (() => {
  // Laptops with a touchscreen keep their keys. Many phones claim to have a precise pointer
  // as well, because of a pen or for no reason at all, so that alone says nothing.
  const phone = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const on = navigator.maxTouchPoints > 0 && (phone || matchMedia('(pointer: coarse)').matches) || phone && 'ontouchstart' in window;
  // Places of the standard gamepad.
  const [SOUTH, EAST, WEST, NORTH, SELECT, START] = [0, 1, 2, 3, 8, 9];
  const [TAPS, ROOM, RUN] = [0, 1, 2];
  const REACH = 52;

  const buttons = Array.from({ length: 16 }, () => ({ held: false, fresh: false }));
  const sticks = { left: null, right: null };
  let scene = TAPS;
  const press = at => Object.assign(buttons[at], { held: true, fresh: true });

  const thumbs = {
    on,
    /// Fills in the values of a gamepad.
    read: values => {
      buttons.forEach((b, i) => {
        // Even the shortest tap is seen once.
        values[i] = b.held || b.fresh ? 1 : 0;
        b.fresh = false;
      });
      const left = performance.now() < ran.until ? ran : sticks.left;
      [left, sticks.right].forEach((stick, i) => {
        values[16 + i * 2] = stick ? stick.x : 0;
        values[17 + i * 2] = stick ? stick.y : 0;
      });
    },
    scene: () => {},
    begin: () => {},
  };
  if (!on) return thumbs;

  const style = document.createElement('style');
  style.textContent = `
html,body{touch-action:none;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#thumbs{position:fixed;inset:0;touch-action:none;font:700 11px/1 system-ui,sans-serif;color:#fff3dc;letter-spacing:.06em;text-transform:uppercase}
#thumbs b{position:absolute;display:grid;place-content:center;border-radius:50%;background:#170a2199;border:2px solid #fff3dc66;box-sizing:border-box}
#thumbs b.held{background:#ffd22ecc;color:#170a21;border-color:#ffd22e}
#thumbs b.ready{border-color:#33d15c;box-shadow:0 0 18px #33d15c;background:#1d5a2fcc}
#thumbs .ring,#thumbs .knob{position:absolute;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%)}
#thumbs .ring{width:${REACH * 2}px;height:${REACH * 2}px;border:2px solid #fff3dc55;background:#170a2144}
#thumbs .knob{width:46px;height:46px;background:#fff3dc88}
#thumbs .rest{opacity:.45}
#turn{position:fixed;inset:0;display:none;place-content:center;justify-items:center;gap:22px;background:#170a21;color:#fff3dc;font:600 20px/1.4 system-ui,sans-serif;text-align:center}
#turn i{width:46px;height:82px;border:5px solid #ffd22e;border-radius:12px;animation:turn 2.4s ease-in-out infinite}
@keyframes turn{0%,25%{transform:none}60%,100%{transform:rotate(-90deg)}}
@media(prefers-reduced-motion:reduce){#turn i{animation:none;transform:rotate(-90deg)}}
@media(orientation:portrait){#turn{display:grid}}`;
  document.head.append(style);

  const pad = document.createElement('div');
  pad.id = 'thumbs';
  pad.hidden = true;
  const turn = document.createElement('div');
  turn.id = 'turn';
  turn.innerHTML = '<i></i><span>Turn your phone sideways</span>';

  const edge = (side, px) => `calc(env(safe-area-inset-${side}, 0px) + ${px}px)`;
  const button = (words, at, size, place, scenes) => {
    const b = document.createElement('b');
    b.textContent = words;
    Object.assign(b.style, { width: `${size}px`, height: `${size}px`, ...place });
    pad.append(b);
    return { b, at, scenes };
  };
  const all = [
    button('dash', SOUTH, 70, { right: edge('right', 18), bottom: edge('bottom', 62) }, [RUN]),
    button('vibes', NORTH, 62, { right: edge('right', 98), bottom: edge('bottom', 40) }, [RUN]),
    button('touch', NORTH, 74, { right: edge('right', 24), bottom: edge('bottom', 62) }, [ROOM]),
    button('pause', START, 50, { right: edge('right', 12), top: '27%' }, [RUN]),
    button('menu', EAST, 50, { right: edge('right', 12), top: '27%' }, [ROOM]),
    button('home', WEST, 50, { right: edge('right', 72), top: '27%' }, []),
    button('keep', SELECT, 50, { right: edge('right', 132), top: '27%' }, []),
  ];
  const [, vibes, , , , home, keep] = all;

  const spot = (kind, x, y) => {
    const e = document.createElement('div');
    e.className = kind;
    Object.assign(e.style, { left: `${x}px`, top: `${y}px` });
    pad.append(e);
    return e;
  };
  // Faint rings show where thumbs belong, until they have been there.
  const rest = {};
  const invite = () => {
    for (const side of ['left', 'right']) rest[side]?.remove();
    rest.left = spot('ring rest', innerWidth * 0.14, innerHeight * 0.68);
    rest.right = spot('ring rest', innerWidth * 0.7, innerHeight * 0.68);
  };

  // Two quick taps with a thumb are a button as well: left to dash, right for good vibes.
  const taps = {};
  const QUICK = 260, NEAR = 70, STILL = 16;
  const twice = { left: SOUTH, right: NORTH };
  // Where the left thumb ran last, a dash goes on that way.
  let ran = { x: 0, y: 0, at: -1e9, until: 0 };

  // What every finger holds: a button or a stick.
  const fingers = new Map();
  const let_go = id => {
    const held = fingers.get(id);
    if (!held) return;
    fingers.delete(id);
    if (held.button) {
      buttons[held.button.at].held = false;
      held.button.b.classList.remove('held');
    } else {
      const now = performance.now();
      // Only a short touch in place counts, not every stop of a stick.
      taps[held.side] = !held.moved && now - held.since < QUICK ? { x: held.x, y: held.y, at: now } : null;
      held.ring.remove();
      held.knob.remove();
      sticks[held.side] = null;
    }
  };
  const let_all_go = () => {
    [...fingers.keys()].forEach(let_go);
    // Nothing that was meant for the last page happens on the next one.
    buttons.forEach(b => { b.fresh = false; });
  };

  pad.addEventListener('pointerdown', event => {
    event.preventDefault();
    const { clientX: x, clientY: y, pointerId: id } = event;
    try { pad.setPointerCapture(id); } catch {}
    const near = all.find(({ b }) => {
      if (b.hidden) return false;
      const r = b.getBoundingClientRect();
      // Thumbs are not precise.
      return Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width / 2 + 7;
    });
    if (near) {
      press(near.at);
      near.b.classList.add('held');
      fingers.set(id, { button: near });
      return;
    }
    const side = x < innerWidth / 2 ? 'left' : 'right';
    // Nobody aims in the room.
    if (sticks[side] || (side === 'right' && scene === ROOM)) return;
    rest[side]?.remove();
    const before = taps[side];
    taps[side] = null;
    const now = performance.now();
    if (scene === RUN && before && now - before.at < QUICK && Math.hypot(x - before.x, y - before.y) < NEAR) {
      // Pressed and let go at once, the thumb goes on as a stick.
      buttons[twice[side]].fresh = true;
      if (side === 'left' && now - ran.at < 1500) ran.until = now + 130;
    }
    fingers.set(id, { side, x, y, since: now, moved: false, ring: spot('ring', x, y), knob: spot('knob', x, y) });
    sticks[side] = { x: 0, y: 0 };
  });
  pad.addEventListener('pointermove', event => {
    const held = fingers.get(event.pointerId);
    if (!held?.side) return;
    let [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
    const far = Math.hypot(dx, dy);
    held.moved ||= far > STILL;
    if (far > REACH) {
      // The stick comes along, so that turning around never takes a long way back.
      const more = (far - REACH) / far;
      held.x += dx * more;
      held.y += dy * more;
      [dx, dy] = [dx * (1 - more), dy * (1 - more)];
      Object.assign(held.ring.style, { left: `${held.x}px`, top: `${held.y}px` });
    }
    Object.assign(held.knob.style, { left: `${held.x + dx}px`, top: `${held.y + dy}px` });
    sticks[held.side] = { x: dx / REACH, y: dy / REACH };
    if (held.side === 'left' && held.moved) ran = { x: dx / far, y: dy / far, at: performance.now(), until: 0 };
  });
  for (const what of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(what, event => let_go(event.pointerId));
  // Otherwise browsers scroll, zoom or offer to save a picture.
  for (const what of ['touchstart', 'touchmove', 'touchend']) pad.addEventListener(what, event => event.preventDefault(), { passive: false });
  for (const what of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(what, event => event.preventDefault());

  // A finger that moves up or down a page turns the wheel.
  const game = document.querySelector('canvas');
  let from = null;
  game.addEventListener('touchstart', event => { from = event.touches.length === 1 ? event.touches[0].clientY : null; });
  game.addEventListener('touchmove', event => {
    if (from === null) return;
    const steps = Math.trunc((from - event.touches[0].clientY) / 44);
    if (!steps) return;
    from -= steps * 44;
    wasm_exports.mouse_wheel(0, -steps);
  });

  /// The game tells what it shows.
  let last = '';
  thumbs.scene = (now, can_boost, can_leave, can_keep) => {
    const state = [now, can_boost, can_leave, can_keep].join();
    if (state === last) return;
    last = state;
    if (now !== scene) {
      let_all_go();
      scene = now;
      pad.hidden = scene === TAPS;
      for (const side of ['left', 'right']) rest[side]?.remove();
      if (scene === RUN) invite();
    }
    for (const { b, scenes } of all) b.hidden = !scenes.includes(scene);
    home.b.hidden = scene !== RUN || !can_leave;
    keep.b.hidden = scene !== RUN || !can_keep;
    vibes.b.classList.toggle('ready', !!can_boost);
  };

  // A run waits while nobody can see or hold it.
  const wait = () => {
    let_all_go();
    if (scene === RUN) press(START), buttons[START].held = false;
  };
  matchMedia('(orientation: portrait)').addEventListener('change', event => event.matches && wait());
  document.addEventListener('visibilitychange', () => document.hidden && wait());

  // Has to be called from a tap, browsers insist on it.
  thumbs.begin = () => {
    document.body.append(pad, turn);
    const page = document.documentElement;
    const whole = page.requestFullscreen ?? page.webkitRequestFullscreen;
    // Phones from Apple have none for pages. It is fine without.
    Promise.resolve(whole?.call(page, { navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  };
  return thumbs;
})();
