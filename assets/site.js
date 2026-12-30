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
