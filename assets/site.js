// Every part stands alone: a page out of the cache may be older than this file.
{
  const use = document.querySelector('#blaster use');
  const sprite = use.getAttribute('href').split('#')[0];
  const picked = kind => document.querySelector(`input[name=${kind}]:checked`);
  const assemble = () => {
    const [frame, ammo] = [picked('frame'), picked('ammo')];
    use.setAttribute('href', `${sprite}#${ammo.value}-${frame.value}`);
    // Names are English in the game itself too.
    document.querySelector('#name').textContent = `${ammo.value} ${frame.value}`;
    document.querySelector('#about').textContent = `${frame.dataset.about} ${ammo.dataset.about}`;
  };
  document.querySelector('.bench').addEventListener('change', assemble);
  document.querySelector('#mix').addEventListener('click', () => {
    for (const kind of ['frame', 'ammo']) {
      const all = [...document.querySelectorAll(`input[name=${kind}]:not(:checked)`)];
      all[Math.floor(Math.random() * all.length)].checked = true;
    }
    assemble();
  });
  assemble();
}

{
  // Videos load and play only while they are visible, and never against the
  // wish for less motion.
  const words = document.documentElement.lang === 'ru' ? ['Включить видео', 'Остановить видео'] : ['Play video', 'Pause video'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = v => {
    // Small screens and careful connections get the small one, if there is one.
    const small = v.clientWidth < 700 || navigator.connection?.saveData;
    if (!v.src) v.src = small && v.dataset.small || v.dataset.src;
    v.play().catch(() => {});
  };
  const seen = new IntersectionObserver(list => {
    for (const { target: v, isIntersecting } of list) {
      if (!isIntersecting) v.pause();
      else if (!calm && !v.stopped) start(v);
    }
  }, { threshold: 0.35 });
  for (const film of document.querySelectorAll('.film')) {
    const v = film.querySelector('video');
    const button = film.querySelector('button');
    const show = () => {
      film.classList.toggle('on', !v.paused);
      button.setAttribute('aria-label', words[v.paused ? 0 : 1]);
    };
    v.addEventListener('play', show);
    v.addEventListener('pause', show);
    button.addEventListener('click', () => {
      v.stopped = !v.paused;
      if (v.paused) start(v);
      else v.pause();
    });
    seen.observe(v);
  }

  // The trailer runs silently and is heard while the mouse is on it. Browsers
  // allow sound only after a click somewhere on the page, so there is a button.
  const box = document.querySelector('.trailer');
  const button = box?.querySelector('.sound');
  if (button) {
    const v = box.querySelector('video');
    // What the visitor does with the controls counts more than the mouse.
    let [over, chosen, stopped, refused, near] = [false, false, false, false, false];
    let [wanted, volume] = [true, v.volume];
    const quiet = muted => {
      wanted = v.muted = muted;
    };
    const hint = () => { button.hidden = !v.muted || chosen; };
    const run = () => v.play().catch(() => {});
    const loud = async () => {
      quiet(false);
      try {
        await v.play();
      } catch (e) {
        // Refused: go on without sound. Leaving in the meantime is no refusal.
        if (e.name === 'NotAllowedError') {
          refused = true;
          quiet(true);
          run();
        }
      }
      hint();
    };
    quiet(true);
    if (!calm) hint();
    new IntersectionObserver(([{ isIntersecting }]) => {
      near = isIntersecting;
      if (!near) v.pause();
      else if (!stopped && (!calm || v.currentTime)) run();
    }, { threshold: 0.35 }).observe(v);
    box.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      over = true;
      if (!chosen && !stopped && !refused && !calm) loud();
    });
    box.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse') return;
      over = false;
      if (!chosen) quiet(true);
      hint();
    });
    // The first click anywhere may give the permission.
    document.addEventListener('pointerup', () => { refused = false; }, true);
    // Still silent under the mouse means that sound was refused: then the first
    // click asks for it and is no pause. The controls at the bottom stay theirs.
    v.addEventListener('click', e => {
      if (!over || !v.muted || chosen || stopped || calm || e.offsetY > v.clientHeight - 80) return;
      e.preventDefault();
      loud();
    });
    button.addEventListener('click', () => {
      [chosen, stopped] = [true, false];
      loud();
    });
    v.addEventListener('volumechange', () => {
      if (v.muted !== wanted || v.volume !== volume) chosen = true;
      volume = v.volume;
      hint();
    });
    v.addEventListener('pause', () => { if (near && !document.hidden) stopped = true; });
    v.addEventListener('play', () => {
      // Whoever starts it by hand wants to hear it.
      if (stopped && over && !chosen && !refused) loud();
      stopped = false;
    });
  }
}
