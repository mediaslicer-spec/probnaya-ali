(() => {
  'use strict';

  /* =========================================================================
   * 1. ЛЁГКОЕ ЗВЁЗДНОЕ НЕБО НА ФОНЕ ВСЕГО САЙТА (1x, 30fps)
   * ========================================================================= */
  const starCanvas = document.getElementById('ali-starfield-canvas');
  const starCtx = starCanvas.getContext('2d');
  let bgStars = [];
  let starLastDraw = 0;

  function initStarfield() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    starCanvas.width = w;
    starCanvas.height = h;

    const count = Math.min(85, Math.max(42, Math.floor((w * h) / 14000)));
    bgStars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.7 + Math.random() * 1.7,
      phase: Math.random() * Math.PI * 2,
      speed: 0.9 + Math.random() * 1.9,
      hue: Math.random() < 0.22 ? '#ffe885' : Math.random() < 0.45 ? '#c4b5fd' : '#ffffff',
      sparkle: Math.random() < 0.16,
    }));
  }

  function renderStarfield(now) {
    requestAnimationFrame(renderStarfield);
    if (now - starLastDraw < 32) return;
    starLastDraw = now;

    const w = starCanvas.width;
    const h = starCanvas.height;
    starCtx.clearRect(0, 0, w, h);
    const t = now * 0.001;

    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      const alpha = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      starCtx.globalAlpha = alpha;
      starCtx.fillStyle = s.hue;

      if (s.sparkle) {
        const len = s.r * 3.1;
        starCtx.beginPath();
        starCtx.moveTo(s.x, s.y - len);
        starCtx.lineTo(s.x + len * 0.26, s.y - len * 0.26);
        starCtx.lineTo(s.x + len, s.y);
        starCtx.lineTo(s.x + len * 0.26, s.y + len * 0.26);
        starCtx.lineTo(s.x, s.y + len);
        starCtx.lineTo(s.x - len * 0.26, s.y + len * 0.26);
        starCtx.lineTo(s.x - len, s.y);
        starCtx.lineTo(s.x - len * 0.26, s.y - len * 0.26);
        starCtx.closePath();
        starCtx.fill();
      } else {
        starCtx.beginPath();
        starCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        starCtx.fill();
      }
    }
    starCtx.globalAlpha = 1;
  }

  initStarfield();
  requestAnimationFrame(renderStarfield);

  /* =========================================================================
   * 2. ВИДЕО-ЗАСТАВКА ИЗ GOOGLE FLOW (16:9 ДЕСКТОП + 9:16 ТЕЛЕФОН)
   *    - Основной интерфейс и его полупрозрачная плашка УЖЕ стабильно отрисованы
   *      под оверлеем, поэтому при исчезновении видео плашка не меняет прозрачность.
   * ========================================================================= */
  const introOverlay = document.getElementById('ali-intro-overlay');
  const introVideo = document.getElementById('ali-intro-video');
  const tapPlayBtn = document.getElementById('ali-tap-play-btn');
  const skipBtn = document.getElementById('ali-skip-intro');
  const replayBtn = document.getElementById('ali-replay-intro-btn');

  let introFinished = false;
  let currentMode = null;
  let hideTimer = null;

  function getVideoAssetsForViewport() {
    const isMobile = window.innerWidth <= 680;
    return {
      mode: isMobile ? 'mobile' : 'desktop',
      src: isMobile ? './assets/video/intro-mobile.mp4?v=flow6' : './assets/video/intro-desktop.mp4?v=flow6',
      poster: isMobile ? './assets/video/intro-poster-mobile.jpg?v=flow6' : './assets/video/intro-poster-desktop.jpg?v=flow6',
    };
  }

  function applyVideoSourceIfNeeded() {
    const cfg = getVideoAssetsForViewport();
    if (currentMode === cfg.mode && introVideo.getAttribute('src') === cfg.src) return;
    currentMode = cfg.mode;
    introVideo.poster = cfg.poster;
    introVideo.src = cfg.src;
    introVideo.load();
  }

  function finishIntro(immediate = false) {
    if (introFinished) return;
    introFinished = true;
    tapPlayBtn.hidden = true;
    document.body.classList.remove('is-intro-playing');

    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }

    if (immediate) {
      introVideo.pause();
      introOverlay.classList.add('is-done');
    } else {
      introOverlay.classList.add('is-fading');
      hideTimer = setTimeout(() => {
        if (introFinished) {
          introVideo.pause();
          introOverlay.classList.add('is-done');
        }
      }, 940);
    }
  }

  function playIntro(fromReplay = false) {
    introFinished = false;
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.add('is-intro-playing');
    introOverlay.classList.remove('is-done', 'is-fading');
    tapPlayBtn.hidden = true;

    applyVideoSourceIfNeeded();
    introVideo.muted = true;
    introVideo.playsInline = true;
    try {
      introVideo.currentTime = 0;
    } catch (_) {}

    const p = introVideo.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Если браузер телефона в строгом энергосбережении заблокировал автоплей — показываем кнопку старта
        if (!introFinished) tapPlayBtn.hidden = false;
      });
    }

    // Если открыли с ?skip=1 — сразу показываем интерфейс
    if (!fromReplay && new URLSearchParams(window.location.search).get('skip') === '1') {
      finishIntro(true);
    }
  }

  // Начинаем плавный кроссфейд в наш точный космический фон за 0.85 сек до конца 8-секундного видео
  introVideo.addEventListener('timeupdate', () => {
    if (introFinished) return;
    const dur = introVideo.duration;
    if (Number.isFinite(dur) && dur > 1 && introVideo.currentTime >= dur - 0.68) {
      finishIntro(false);
    }
  });

  introVideo.addEventListener('ended', () => finishIntro(false));
  introVideo.addEventListener('error', () => finishIntro(true));

  tapPlayBtn.addEventListener('click', () => {
    tapPlayBtn.hidden = true;
    introVideo.muted = true;
    introVideo.play().catch(() => finishIntro(true));
  });

  skipBtn.addEventListener('click', () => finishIntro(true));
  replayBtn.addEventListener('click', () => playIntro(true));

  /* =========================================================================
   * 3. ИНТЕРАКТИВНЫЙ ГЕРОЙ-ЭКРАН: 4 ГЕРОЯ, ВЫБОР ВОЗРАСТА И УСКОРЕННАЯ 3D-ЗВЁЗДОЧКА
   * ========================================================================= */
  const HEROES = [
    {
      name: 'Робби',
      instrumental: 'с Робби',
      ageLabel: '3–4 года',
      role: 'Первые открытия',
      img: './assets/heroes/robbie.webp',
      palmX: 0.135,
      palmY: 0.62,
      lessonTitle: 'Цвета и звёздный счёт до 5',
      lessonDesc: 'Робби поможет посчитать космические огоньки и подобрать пары по цвету.',
    },
    {
      name: 'Спарк',
      instrumental: 'со Спарком',
      ageLabel: '4–5 лет',
      role: 'Любопытный исследователь',
      img: './assets/heroes/spark.webp',
      palmX: 0.375,
      palmY: 0.63,
      lessonTitle: 'Космические слоги и загадки',
      lessonDesc: 'Спарк покажет, как собирать первые слова и замечать спрятанные детали.',
    },
    {
      name: 'Астра',
      instrumental: 'с Астрой',
      ageLabel: '5–6 лет',
      role: 'Юный мыслитель',
      img: './assets/heroes/astra.webp',
      palmX: 0.625,
      palmY: 0.59,
      lessonTitle: 'Логика созвездий и сложение',
      lessonDesc: 'Астра откроет секреты логических цепочек и весёлых примеров на сложение.',
    },
    {
      name: 'Квант',
      instrumental: 'с Квантом',
      ageLabel: '6–7 лет',
      role: 'Уверенный первоклассник',
      img: './assets/heroes/quant.webp',
      palmX: 0.865,
      palmY: 0.60,
      lessonTitle: 'Миссия «Готов к 1 классу»',
      lessonDesc: 'Квант проведёт 5 увлекательных игр на задачи, чтение и уверенность.',
    },
  ];

  const stageEl = document.getElementById('ali-hero-stage');
  const stageGlow = document.getElementById('ali-stage-glow');
  const starEl = document.getElementById('ali-flying-star');
  const trailLayer = document.getElementById('ali-star-trail-layer');
  const burstEl = document.getElementById('ali-star-burst');
  const heroBtns = Array.from(document.querySelectorAll('.dm-sky-catch-hero'));
  const nameBtns = Array.from(document.querySelectorAll('.dm-genius-name'));
  const agePills = Array.from(document.querySelectorAll('.dm-genius-age-pill'));
  const primaryCta = document.getElementById('ali-primary-cta');
  const bottomCta = document.getElementById('ali-bottom-cta');

  let selectedIdx = null;
  let holderIdx = 1;
  let starLoopStarted = false;
  let starAutoTimer = null;
  let starAnimRaf = 0;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  const trailDots = Array.from({ length: 6 }, (_, i) => {
    const d = document.createElement('span');
    d.className = 'dm-sky-star-trail-dot';
    const sz = 11 - i * 1.2;
    d.style.width = `${sz}px`;
    d.style.height = `${sz}px`;
    trailLayer.appendChild(d);
    return d;
  });

  const starPos = { x: 0, y: 0 };

  function getPalmCoords(idx) {
    const rect = stageEl.getBoundingClientRect();
    const h = HEROES[idx];
    return {
      x: rect.width * h.palmX,
      y: rect.height * h.palmY,
    };
  }

  function placeStarAt(x, y, rotDeg = 0, scale = 1) {
    starPos.x = x;
    starPos.y = y;
    starEl.style.opacity = '1';
    starEl.style.transform = `translate3d(${x - 23}px, ${y - 23}px, 0) rotate(${rotDeg}deg) scale(${scale})`;
  }

  function triggerBurst(x, y) {
    burstEl.innerHTML = '';
    burstEl.style.left = `${x}px`;
    burstEl.style.top = `${y}px`;
    for (let i = 0; i < 8; i++) {
      const ray = document.createElement('span');
      ray.className = 'dm-sky-star-burst__ray';
      ray.style.setProperty('--ray-angle', `${i * 45}deg`);
      burstEl.appendChild(ray);
    }
  }

  function syncHeroVisualStates() {
    stageGlow.style.left = `${HEROES[holderIdx].palmX * 100}%`;

    heroBtns.forEach((btn, i) => {
      btn.classList.toggle('is-holding', i === holderIdx);
      btn.classList.toggle('is-selected', selectedIdx === i);
      btn.classList.toggle('is-dimmed', selectedIdx !== null && selectedIdx !== i);
    });

    nameBtns.forEach((btn, i) => {
      btn.classList.toggle('is-lit', i === holderIdx || selectedIdx === i);
    });

    agePills.forEach((pill, i) => {
      const active = selectedIdx === i;
      pill.classList.toggle('is-selected', active);
      pill.setAttribute('aria-checked', String(active));
    });

    if (selectedIdx !== null) {
      primaryCta.textContent = `Начать урок ${HEROES[selectedIdx].instrumental} →`;
    } else {
      primaryCta.textContent = 'Начать бесплатный урок →';
    }
  }

  function flyStarTo(targetIdx, withBurst = true) {
    const start = { x: starPos.x, y: starPos.y };
    const end = getPalmCoords(targetIdx);
    const midX = (start.x + end.x) * 0.5;
    const arcHeight = Math.max(46, Math.abs(end.x - start.x) * 0.34);
    const ctrlY = Math.min(start.y, end.y) - arcHeight;

    const duration = 400;
    const t0 = performance.now();
    if (starAnimRaf) cancelAnimationFrame(starAnimRaf);

    function step(now) {
      const u = clamp01((now - t0) / duration);
      const e = easeInOutCubic(u);
      const inv = 1 - e;
      const x = inv * inv * start.x + 2 * inv * e * midX + e * e * end.x;
      const y = inv * inv * start.y + 2 * inv * e * ctrlY + e * e * end.y;
      const rot = e * 360;
      const sc = 1 + Math.sin(u * Math.PI) * 0.24;

      placeStarAt(x, y, rot, sc);

      trailDots.forEach((dot, idx) => {
        const lag = Math.max(0, e - (idx + 1) * 0.065);
        const linv = 1 - lag;
        const tx = linv * linv * start.x + 2 * linv * lag * midX + lag * lag * end.x;
        const ty = linv * linv * start.y + 2 * linv * lag * ctrlY + lag * lag * end.y;
        dot.style.opacity = String((1 - u) * (1 - idx / trailDots.length) * 0.9);
        dot.style.transform = `translate3d(${tx - 5}px, ${ty - 5}px, 0)`;
      });

      if (u < 1) {
        starAnimRaf = requestAnimationFrame(step);
      } else {
        trailDots.forEach((d) => (d.style.opacity = '0'));
        holderIdx = targetIdx;
        syncHeroVisualStates();

        const targetBtn = heroBtns[targetIdx];
        targetBtn.classList.remove('is-catching');
        void targetBtn.offsetWidth;
        targetBtn.classList.add('is-catching');
        if (withBurst) triggerBurst(end.x, end.y);
      }
    }

    starAnimRaf = requestAnimationFrame(step);
  }

  function updateStarImmediatePosition() {
    if (!starLoopStarted) return;
    const pt = getPalmCoords(holderIdx);
    placeStarAt(pt.x, pt.y, 0, 1);
  }

  function selectHero(idx) {
    selectedIdx = idx;
    if (starAutoTimer) {
      clearInterval(starAutoTimer);
      starAutoTimer = null;
    }
    syncHeroVisualStates();
    flyStarTo(idx, true);
  }

  function startMagicStarLoop() {
    if (starLoopStarted) {
      updateStarImmediatePosition();
      return;
    }
    starLoopStarted = true;
    const initPt = getPalmCoords(holderIdx);
    placeStarAt(initPt.x, initPt.y, 0, 1);
    syncHeroVisualStates();

    starAutoTimer = setInterval(() => {
      if (selectedIdx !== null) return;
      const next = (holderIdx + 1) % HEROES.length;
      flyStarTo(next, false);
    }, 1650);
  }

  heroBtns.forEach((btn, idx) => btn.addEventListener('click', () => selectHero(idx)));
  nameBtns.forEach((btn, idx) => btn.addEventListener('click', () => selectHero(idx)));
  agePills.forEach((pill, idx) => pill.addEventListener('click', () => selectHero(idx)));

  /* =========================================================================
   * 4. МОДАЛЬНЫЕ ОКНА (ПРОБНЫЙ УРОК, ПРОГРАММА И ЦЕНЫ, ВОЙТИ)
   * ========================================================================= */
  const modalBackdrop = document.getElementById('ali-modal-backdrop');
  const modalContent = document.getElementById('ali-modal-content');
  const modalClose = document.getElementById('ali-modal-close');

  function openModal(html) {
    modalContent.innerHTML = html;
    modalBackdrop.hidden = false;
  }

  function closeModal() {
    modalBackdrop.hidden = true;
  }

  modalClose.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalBackdrop.hidden) closeModal();
  });

  function openTrialModal(idx) {
    const hero = HEROES[idx ?? holderIdx];
    openModal(`
      <div class="ali-modal__hero-row">
        <img src="${hero.img}" alt="${hero.name}" class="ali-modal__hero-img" />
        <div>
          <h3 id="ali-modal-title" class="ali-modal__title">Урок ${hero.instrumental} · ${hero.ageLabel}</h3>
          <p class="ali-modal__text" style="margin:0;">${hero.lessonTitle}</p>
        </div>
      </div>
      <p class="ali-modal__text">${hero.lessonDesc}</p>
      <ul class="ali-modal__list">
        <li>5 интерактивных заданий с доброй озвучкой</li>
        <li>Космическая награда — волшебная звезда и значок</li>
        <li>Это отдельная демонстрация дизайна «пробная Али» — основной сайт работает без изменений</li>
      </ul>
      <button type="button" class="dm-primary-btn dm-genius-cta-btn" id="ali-modal-ok-btn">
        Отлично, вернуться к дизайну
      </button>
    `);
    document.getElementById('ali-modal-ok-btn')?.addEventListener('click', closeModal);
  }

  primaryCta.addEventListener('click', () => openTrialModal(selectedIdx));
  bottomCta.addEventListener('click', () => openTrialModal(selectedIdx));

  document.querySelectorAll('.dm-journey-stop').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-journey-idx') || 0);
      selectHero(idx);
      openTrialModal(idx);
    });
  });

  document.getElementById('ali-open-program-btn').addEventListener('click', () => {
    openModal(`
      <h3 id="ali-modal-title" class="ali-modal__title">Программа и цены</h3>
      <p class="ali-modal__text">
        4 возрастных трека (3–4, 4–5, 5–6 и 6–7 лет), 8 направлений развития, 320 уроков и 1 600 интерактивных заданий.
      </p>
      <div class="ali-modal__price-box">
        <strong>499 ₽ / месяц</strong>
        <span style="font-size:13.5px;color:rgba(255,255,255,0.86);">Первый пробный урок — бесплатно, без привязки карты</span>
      </div>
      <ul class="ali-modal__list">
        <li>Робби (3–4 года): 80 уроков · первые открытия</li>
        <li>Спарк (4–5 лет): 80 уроков · слоги, счёт до 10 и память</li>
        <li>Астра (5–6 лет): 80 уроков · чтение слов и логика</li>
        <li>Квант (6–7 лет): 80 уроков · полная готовность к школе</li>
      </ul>
      <button type="button" class="dm-primary-btn dm-genius-cta-btn" id="ali-modal-start-btn">
        Попробовать бесплатный урок →
      </button>
    `);
    document.getElementById('ali-modal-start-btn')?.addEventListener('click', () => openTrialModal(selectedIdx));
  });

  document.getElementById('ali-open-auth-btn').addEventListener('click', () => {
    openModal(`
      <h3 id="ali-modal-title" class="ali-modal__title">Вход в кабинет родителя</h3>
      <p class="ali-modal__text">
        В демонстрационной версии «пробная Али» авторизация изолирована и не влияет на аккаунты основного сайта.
      </p>
      <input type="email" class="ali-modal__input" placeholder="E-mail родителя" />
      <button type="button" class="dm-primary-btn dm-genius-cta-btn" id="ali-modal-auth-ok">
        Продолжить просмотр дизайна
      </button>
    `);
    document.getElementById('ali-modal-auth-ok')?.addEventListener('click', closeModal);
  });

  window.addEventListener('resize', () => {
    initStarfield();
    updateStarImmediatePosition();
  });

  // Запускаем звёздочку и мульт-заставку сразу при открытии
  startMagicStarLoop();
  playIntro(false);
})();
