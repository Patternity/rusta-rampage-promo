// What the game needs from a browser. The other side is src/web/mod.rs.
{
  const text = new TextEncoder();
  const part = (at, count) => new Uint8Array(wasm_memory.buffer, at, count);
  const started = performance.now();
  // For measuring: ?--demo&--wave&9&stats
  const stats = location.search.includes('stats');

  const SITE = 'https://patternity.dev/rusta-rampage-promo/#get';

  const register = [];
  const register_plugin = imports => {
    register.forEach(more => more(imports));
    if (thumbs.on) {
      // Small screens have many dots. More than two for each unit cost a lot and nobody sees them.
      window.dpi_scale = imports.env.dpi_scale = () => Math.min(devicePixelRatio || 1, 2);
    }
    imports.env.rusta_random = (to, count) => {
      // Not into the memory directly, some browsers refuse that.
      const bytes = new Uint8Array(count);
      crypto.getRandomValues(bytes);
      part(to, count).set(bytes);
    };
    imports.env.rusta_query = (to, most) => {
      // Links from elsewhere often bring something of their own along.
      const all = decodeURIComponent(location.search.slice(1)).split('&').filter(a => a !== 'stats');
      const wanted = all[0]?.startsWith('--') ? all.join('&') : '';
      const bytes = text.encode(wanted).slice(0, most);
      part(to, bytes.length).set(bytes);
      return bytes.length;
    };
  };

  // Files of the player, in the memory of the browser. Some allow none.
  const FILES = 'rusta-rampage/';
  const string = (at, length) => new TextDecoder().decode(part(at, length).slice());
  let packed;
  // Places of the values: 17 buttons without the last one, then 4 axes.
  const pads = () => [...navigator.getGamepads?.() ?? []].slice(0, 4);
  register.push(imports => Object.assign(imports.env, {
    rusta_files: () => {
      const files = {};
      try {
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith(FILES)) files[key.slice(FILES.length)] = localStorage[key];
        }
      } catch {}
      packed = text.encode(JSON.stringify(files));
      return packed.length;
    },
    rusta_files_to: to => part(to, packed.length).set(packed),
    rusta_keep: (name, nameLength, at, length) => {
      try {
        localStorage[FILES + string(name, nameLength)] = string(at, length);
        return 1;
      } catch {
        return 0;
      }
    },
    rusta_site: () => {
      // Some browsers open no second page from inside of a game.
      if (!window.open(SITE, '_blank')) location.href = SITE;
    },
    rusta_pads: to => {
      let there = 0;
      const values = new Float32Array(wasm_memory.buffer, to, 80);
      pads().forEach((pad, place) => {
        if (!pad?.connected || pad.mapping !== 'standard') return;
        there |= 1 << place;
        for (let i = 0; i < 16; i++) values[place * 20 + i] = pad.buttons[i]?.value ?? 0;
        for (let i = 0; i < 4; i++) values[place * 20 + 16 + i] = pad.axes[i] ?? 0;
      });
      if (!there && thumbs.on) {
        thumbs.read(values.subarray(0, 20));
        there = 1;
      }
      return there;
    },
    rusta_touch: () => thumbs.on,
    rusta_scene: (...now) => thumbs.scene(...now),
    rusta_rumble: (place, power, ms) => {
      pads()[place]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: power, weakMagnitude: power }).catch(() => {});
    },
  }));

  // Browsers allow sound only after a touch, a click or a key.
  let sound;
  const listen = () => {
    // Phones also interrupt it, for a call.
    if (sound) return sound.state !== 'running' && sound.resume();
    if (!window.wasm_exports?.rusta_sound) return;
    sound = new AudioContext({ sampleRate: 44100 });
    const speaker = sound.createScriptProcessor(2048, 0, 2);
    speaker.onaudioprocess = ({ outputBuffer: out }) => {
      const at = wasm_exports.rusta_sound(out.length);
      const from = new Int16Array(wasm_memory.buffer, at, out.length * 2);
      const [left, right] = [out.getChannelData(0), out.getChannelData(1)];
      for (let i = 0; i < out.length; i++) {
        left[i] = from[i * 2] / 32768;
        right[i] = from[i * 2 + 1] / 32768;
      }
      if (stats) rusta.loud = Math.max(rusta.loud ?? 0, ...left);
    };
    speaker.connect(sound.destination);
  };
  for (const what of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(what, listen, true);
  // The game stands still on a page that nobody sees, and so does the music.
  document.addEventListener('visibilitychange', () => document.hidden ? sound?.suspend() : sound?.resume());

  // The right button plays. Only on the game, everywhere else the menu stays.
  document.querySelector('canvas').addEventListener('contextmenu', event => event.preventDefault());

  const on_init = () => {
    window.rusta = { ready: performance.now() - started, frames: [] };
    // The game prepares everything inside of its first picture.
    const after = (pictures, then) => requestAnimationFrame(() => pictures ? after(pictures - 1, then) : then());
    after(3, () => {
      rusta.first = performance.now() - started;
      document.querySelector('#wait')?.remove();
      document.querySelector('canvas').focus();
    });
    if (stats) {
      // How long the processor is busy with a picture, next to how often they come.
      rusta.work = [];
      const real = wasm_exports;
      wasm_exports = { ...real, frame() {
        const from = performance.now();
        real.frame();
        rusta.work.push(performance.now() - from);
      } };
      let last = performance.now();
      const count = now => {
        rusta.frames.push(now - last);
        last = now;
        requestAnimationFrame(count);
      };
      requestAnimationFrame(count);
    }
  };
  miniquad_add_plugin({ register_plugin, on_init, name: 'rusta', version: 1 });
}
