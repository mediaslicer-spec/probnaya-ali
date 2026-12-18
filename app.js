(() => {
  'use strict';

  /* =========================================================================
   * 1. ЛЁГКОЕ ЗВЁЗДНОЕ НЕБО НА ФОНЕ ВСЕГО САЙТА (1x DPR, пауза во время интро)
   * ========================================================================= */
  const starCanvas = document.getElementById('ali-starfield-canvas');
  const starCtx = starCanvas.getContext('2d');
  let bgStars = [];
  let starLastDraw = 0;
  let introActive = false;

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
    // 30fps для фонового мерцания — идеально плавно и бережёт батарею телефона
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
   * 2. ПЛАВНАЯ 60FPS GPU-ЗАСТАВКА «ПРОБНАЯ АЛИ» (БЕЗ ЛАГОВ И ЗАВИСАНИЯ ОГНЯ!)
   *    - Небо с облаками: отдельный GPU-слой с мягким градиентным краем (translate3d)
   *    - Ракета + реактивный факел: отдельный GPU-слой (translate3d + rotate + scale)
   *    - Искры и дымок: 1x-canvas с заранее запечёнными 64x64 спрайтами (0 shadowBlur!)
   *    Хронометраж (5.15 сек, без пауз и зависаний):
   *      0.00–0.32s: Открывается небо с облаками и верхним переходом в космос
   *      0.28–1.85s: Издалека по красивой дуге прилетает ракета с 4 героями
   *      1.85–3.00s: Летят боком по центру, покачиваются и приветливо машут нам
   *      3.00–3.42s: Энергично разворачиваются носом вверх и сразу стартуют
   *      3.25–4.65s: Плавный мощный взлёт вертикально вверх с огнём — и сразу за огнём
   *                  поднимается шторка неба, мягким градиентом открывая космос!
   *      4.45–5.15s: На чистом космическом фоне плавно появляется интерфейс сайта.
   * ========================================================================= */
  const introOverlay = document.getElementById('ali-intro-overlay');
  const skyCurtain = document.getElementById('ali-intro-sky-curtain');
  const rocketRig = document.getElementById('ali-rocket-rig');
  const rocketFlame = document.getElementById('ali-rocket-flame');
  const rocketImg = document.getElementById('ali-rocket-img');
  const armEls = {
    robbie: document.getElementById('ali-arm-robbie'),
    sparkL: document.getElementById('ali-arm-spark-l'),
    sparkR: document.getElementById('ali-arm-spark-r'),
    astra: document.getElementById('ali-arm-astra'),
    quant: document.getElementById('ali-arm-quant'),
  };
  const skyImg = document.querySelector('.ali-intro-sky-curtain__img');
  const introCanvas = document.getElementById('ali-intro-canvas');
  const introCtx = introCanvas.getContext('2d');
  const siteShell = document.getElementById('ali-site-shell');
  const skipBtn = document.getElementById('ali-skip-intro');
  const replayBtn = document.getElementById('ali-replay-intro-btn');

  // Заранее запечённые спрайты для частиц (один раз при старте — ноль лагов в цикле!)
  function makeStamp(size, drawFn) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    drawFn(c.getContext('2d'), size);
    return c;
  }

  const STAMPS = {
    fire: makeStamp(64, (g, s) => {
      const r = s * 0.5;
      const grad = g.createRadialGradient(r, r, 0, r, r, r);
      grad.addColorStop(0, 'rgba(255, 252, 220, 0.95)');
      grad.addColorStop(0.38, 'rgba(255, 186, 42, 0.78)');
      grad.addColorStop(0.75, 'rgba(255, 92, 22, 0.28)');
      grad.addColorStop(1, 'rgba(255, 64, 16, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    }),
    smoke: makeStamp(64, (g, s) => {
      const r = s * 0.5;
      const grad = g.createRadialGradient(r, r, 0, r, r, r);
      grad.addColorStop(0, 'rgba(255, 240, 220, 0.42)');
      grad.addColorStop(0.55, 'rgba(216, 206, 255, 0.18)');
      grad.addColorStop(1, 'rgba(180, 175, 240, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    }),
    spark: makeStamp(32, (g, s) => {
      const r = s * 0.5;
      g.fillStyle = '#fff5a8';
      g.beginPath();
      g.moveTo(r, 2);
      g.quadraticCurveTo(r, r, s - 2, r);
      g.quadraticCurveTo(r, r, r, s - 2);
      g.quadraticCurveTo(r, r, 2, r);
      g.quadraticCurveTo(r, r, r, 2);
      g.fill();
    }),
    ember: makeStamp(24, (g, s) => {
      const r = s * 0.5;
      const grad = g.createRadialGradient(r, r, 0, r, r, r);
      grad.addColorStop(0, '#fff9c4');
      grad.addColorStop(0.45, '#ffaa24');
      grad.addColorStop(1, 'rgba(255, 110, 20, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    }),
  };

  const TOTAL_DURATION = 5.45;
  const MAX_PARTICLES = 56;
  let introStartTime = 0;
  let introRaf = 0;
  let introCompleted = false;
  let particles = [];
  let lastFrameTime = 0;
  let spawnAccum = 0;
  let sparkleAccum = 0;

  function resizeIntroCanvas() {
    // 1x CSS-разрешение для мягкого огня и искр: 4x меньше пикселей на Retina, выглядит так же мягко!
    introCanvas.width = window.innerWidth;
    introCanvas.height = window.innerHeight;
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeInCubic(t) {
    return t * t * t;
  }

  function spawnExhaust(x, y, dirX, dirY, intensity, dt) {
    spawnAccum += dt * (18 + intensity * 30);
    while (spawnAccum >= 1) {
      spawnAccum -= 1;
      if (particles.length >= MAX_PARTICLES) particles.shift();

      const spread = (Math.random() - 0.5) * (0.34 + intensity * 0.24);
      const cos = Math.cos(spread);
      const sin = Math.sin(spread);
      const speed = 170 + Math.random() * (220 + intensity * 260);
      const roll = Math.random();
      const kind = roll < 0.28 ? 'smoke' : roll < 0.62 ? 'ember' : 'fire';

      particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: (dirX * cos - dirY * sin) * speed,
        vy: (dirX * sin + dirY * cos) * speed,
        life: 0,
        maxLife: kind === 'smoke' ? 0.34 + Math.random() * 0.22 : 0.22 + Math.random() * 0.22,
        size: kind === 'smoke' ? 42 + Math.random() * 34 : kind === 'ember' ? 10 + Math.random() * 10 : 28 + Math.random() * 26,
        kind,
      });
    }
  }

  function spawnWaveSparkle(rx, ry, rw, rh, dt) {
    sparkleAccum += dt * 11;
    while (sparkleAccum >= 1) {
      sparkleAccum -= 1;
      if (particles.length >= MAX_PARTICLES) particles.shift();
      particles.push({
        x: rx + (Math.random() - 0.5) * rw * 0.58,
        y: ry - rh * (0.32 + Math.random() * 0.24),
        vx: (Math.random() - 0.5) * 26,
        vy: -28 - Math.random() * 28,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
        size: 14 + Math.random() * 14,
        kind: 'spark',
      });
    }
  }

  function updateAndDrawParticles(dt, fadeMul) {
    const w = introCanvas.width;
    const h = introCanvas.height;
    introCtx.clearRect(0, 0, w, h);

    if (particles.length === 0) return;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      const u = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;

      const stamp = STAMPS[p.kind];
      let alpha = (1 - u) * fadeMul;
      let sz = p.size;

      if (p.kind === 'spark') {
        alpha = Math.sin(u * Math.PI) * fadeMul;
        sz = p.size * (0.65 + 0.5 * Math.sin(u * Math.PI));
      } else if (p.kind === 'smoke') {
        sz = p.size * (0.85 + u * 1.15);
      } else {
        sz = p.size * (1 - u * 0.42);
      }

      if (alpha <= 0.01) continue;
      introCtx.globalAlpha = alpha;
      introCtx.drawImage(stamp, p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
    }
    introCtx.globalAlpha = 1;
  }

  function finishIntro(immediate = false) {
    if (introCompleted) return;
    introCompleted = true;
    introActive = false;
    if (introRaf) cancelAnimationFrame(introRaf);

    particles = [];
    introCtx.clearRect(0, 0, introCanvas.width, introCanvas.height);

    document.body.classList.remove('is-intro-playing');
    siteShell.classList.add('is-visible');

    if (immediate) {
      introOverlay.classList.add('is-done');
    } else {
      introOverlay.classList.add('is-fading');
      setTimeout(() => {
        if (introCompleted) introOverlay.classList.add('is-done');
      }, 440);
    }

    startMagicStarLoop();
  }

  function renderIntroFrame(now) {
    if (!introActive) return;

    const previewParam = new URLSearchParams(window.location.search).get('previewT');
    const isFrozenPreview = previewParam !== null && !Number.isNaN(Number(previewParam));
    const dt = isFrozenPreview ? 0.016 : Math.min(0.034, Math.max(0.008, (now - lastFrameTime) * 0.001));
    lastFrameTime = now;
    const t = isFrozenPreview ? Number(previewParam) : (now - introStartTime) * 0.001;

    const w = window.innerWidth;
    const h = window.innerHeight;

    // Реальные размеры GPU-контейнера ракеты
    const rw = w <= 680 ? w * 0.86 : Math.min(w * 0.5, 620);
    const rh = rw * (481 / 1204);

    let rx = -w * 0.25;
    let ry = h * 0.68;
    let scale = 0.1;
    let angleDeg = -10;
    let flameScaleX = 0.45;
    let flameScaleY = 0.72;
    let flameAlpha = 0;
    let rocketAlpha = 0;
    let curtainOffsetY = 0; // 0 -> небо закрывает экран; -h * 1.48 -> космос полностью открыт!
    let isWaving = false;
    let emitFire = false;
    let fireIntensity = 0;
    let particleFade = 1;

    const isMobileView = w <= 680;
    const arriveEndScale = isMobileView ? 1.06 : 1.18;
    const wavePeakScale = isMobileView ? 1.13 : 1.30;

    if (t >= 0.26 && t < 1.85) {
      // Фаза 1: Издалека по красивой дуге подлетают к нам ближе к экрану
      const u = easeOutCubic(clamp01((t - 0.26) / 1.59));
      rocketAlpha = clamp01((t - 0.26) / 0.28);
      rx = lerp(-w * 0.1, w * 0.49, u);
      ry = lerp(h * 0.72, h * 0.52, u) - Math.sin(u * Math.PI) * h * 0.065;
      scale = lerp(0.11, arriveEndScale, easeOutCubic(u));
      angleDeg = lerp(-15, -2.5, u);
      flameAlpha = rocketAlpha * 0.92;
      flameScaleX = lerp(0.55, 0.76, u);
      flameScaleY = 0.78;
      emitFire = true;
      fireIntensity = 0.45;
    } else if (t >= 1.85 && t < 3.3) {
      // Фаза 2: Подлетают крупно и близко к экрану и дружно машут нам руками!
      isWaving = true;
      const u = clamp01((t - 1.85) / 1.45);
      rocketAlpha = 1;
      rx = lerp(w * 0.49, w * 0.51, easeInOutCubic(u));
      ry = h * 0.52 + Math.sin(u * Math.PI * 3.0) * 10;
      scale = arriveEndScale + Math.sin(u * Math.PI) * (wavePeakScale - arriveEndScale);
      angleDeg = -2.5 + Math.sin(u * Math.PI * 3.0) * 3.0;
      flameAlpha = 0.88;
      flameScaleX = 0.66;
      flameScaleY = 0.74;
      emitFire = true;
      fireIntensity = 0.32;
    } else if (t >= 3.3) {
      // Фаза 3: Быстрый разворот вертикально вверх -> плавный стремительный взлёт без зависаний!
      const turnU = clamp01((t - 3.3) / 0.42);
      const liftU = clamp01((t - 3.48) / 1.48); // 3.48s -> 4.96s
      const liftEase = liftU * 0.24 + liftU * liftU * 0.48 + easeInCubic(liftU) * 0.28;

      angleDeg = lerp(-2.5, -90, easeInOutCubic(turnU));
      rx = lerp(w * 0.51, w * 0.5, easeInOutCubic(turnU));
      ry = lerp(h * 0.52, -h * 0.56, liftEase);
      scale = lerp(arriveEndScale, 0.76, liftEase);

      const offscreenFade = 1 - clamp01((t - 4.78) / 0.28);
      rocketAlpha = offscreenFade;
      flameAlpha = offscreenFade;
      particleFade = 1 - clamp01((t - 4.72) / 0.38);

      const boost = clamp01(turnU * 0.7 + liftU * 0.9);
      flameScaleX = lerp(0.85, 1.55, boost);
      flameScaleY = lerp(0.84, 1.12, boost);

      emitFire = t < 4.82;
      fireIntensity = lerp(0.65, 1.15, boost);

      const curtainU = clamp01((t - 3.52) / 1.46);
      const curtainEase = curtainU * 0.2 + easeInOutCubic(curtainU) * 0.8;
      curtainOffsetY = lerp(0, -h * 1.34, curtainEase);

      if (t >= 4.75) {
        siteShell.classList.add('is-visible');
      }
    }

    // 1. Двигаем шторку светлого неба на GPU (ноль перерисовок пикселей!)
    skyCurtain.style.transform = `translate3d(0, ${curtainOffsetY.toFixed(1)}px, 0)`;

    // 2. Двигаем ракету и её реактивный факел на GPU
    rocketRig.style.opacity = rocketAlpha.toFixed(3);
    rocketRig.style.transform = `translate3d(${(rx - rw * 0.5).toFixed(1)}px, ${(ry - rh * 0.5).toFixed(1)}px, 0) rotate(${angleDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    rocketFlame.style.opacity = flameAlpha.toFixed(3);
    rocketFlame.style.transform = `translateY(-50%) scaleX(${flameScaleX.toFixed(3)}) scaleY(${flameScaleY.toFixed(3)})`;

    // 2b. Живая GPU-анимация махания руками всех 4 героев (пик — когда подлетели к нам!)
    let waveEnv = 0;
    if (t >= 1.55 && t <= 3.55) {
      const wu = clamp01((t - 1.55) / 2.0);
      // Быстрый выход в махание, активная середина, мягкое затухание перед стартом
      waveEnv = Math.sin(wu * Math.PI);
      waveEnv = Math.pow(waveEnv, 0.55);
    }
    const wavePhase = (t - 1.55) * 14.5; // ~3.5 бодрых и плавных взмаха рукой
    const idleFlutter = t >= 0.3 ? Math.sin(t * 5.2) * 3.2 : 0;

    if (armEls.robbie) {
      const aRob = Math.sin(wavePhase) * 20 * waveEnv + idleFlutter;
      const aSpL = Math.sin(wavePhase * 1.08 + 0.55) * 17 * waveEnv - idleFlutter * 0.8;
      const aSpR = -Math.sin(wavePhase * 1.08 + 0.55) * 18 * waveEnv + idleFlutter * 0.8;
      const aAst = Math.sin(wavePhase * 0.94 + 1.15) * 15 * waveEnv + idleFlutter * 0.6;
      const aQnt = Math.sin(wavePhase * 1.04 + 1.8) * 19 * waveEnv - idleFlutter * 0.9;

      armEls.robbie.style.transform = `rotate(${aRob.toFixed(2)}deg)`;
      armEls.sparkL.style.transform = `rotate(${aSpL.toFixed(2)}deg)`;
      armEls.sparkR.style.transform = `rotate(${aSpR.toFixed(2)}deg)`;
      armEls.astra.style.transform = `rotate(${aAst.toFixed(2)}deg)`;
      armEls.quant.style.transform = `rotate(${aQnt.toFixed(2)}deg)`;
    }

    // 3. Лёгкие спрайтовые частицы огня/искр строго из точки сопла
    const rad = (angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const localNozzleX = -rw * 0.42 * scale;
    const localNozzleY = rh * 0.15 * scale;
    const nozzleX = rx + localNozzleX * cos - localNozzleY * sin;
    const nozzleY = ry + localNozzleX * sin + localNozzleY * cos;

    if (emitFire) {
      spawnExhaust(nozzleX, nozzleY, -cos, -sin, fireIntensity, dt);
    }
    if (isWaving) {
      spawnWaveSparkle(rx, ry, rw * scale, rh * scale, dt);
    }

    updateAndDrawParticles(dt, particleFade);

    if (t >= TOTAL_DURATION && !isFrozenPreview) {
      finishIntro(false);
      return;
    }

    introRaf = requestAnimationFrame(renderIntroFrame);
  }

  function startIntro() {
    introCompleted = false;
    introActive = true;
    particles = [];
    spawnAccum = 0;
    sparkleAccum = 0;

    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.add('is-intro-playing');
    siteShell.classList.remove('is-visible');
    introOverlay.classList.remove('is-done', 'is-fading');
    skyCurtain.style.transform = 'translate3d(0, 0, 0)';
    rocketRig.style.opacity = '0';

    resizeIntroCanvas();
    introStartTime = performance.now();
    lastFrameTime = introStartTime;
    if (introRaf) cancelAnimationFrame(introRaf);
    introRaf = requestAnimationFrame(renderIntroFrame);
  }

  skipBtn.addEventListener('click', () => finishIntro(true));
  replayBtn.addEventListener('click', () => startIntro());

  // Ждём декодирования картинки неба и ракеты (макс 1200мс), чтобы первый кадр сразу был идеальным
  const spaceImgEl = document.querySelector('.ali-space-universe__img');
  const waitDecode = (el) => {
    if (!el) return Promise.resolve();
    if (el.complete && el.naturalWidth) return el.decode ? el.decode().catch(() => {}) : Promise.resolve();
    return new Promise((resolve) => {
      el.addEventListener('load', () => {
        if (el.decode) el.decode().catch(() => {}).finally(resolve);
        else resolve();
      }, { once: true });
      el.addEventListener('error', resolve, { once: true });
    });
  };

  // Ждём только быстрый декор неба и ракеты (макс 700мс), чтобы на телефоне заставка стартовала мгновенно!
  Promise.race([
    Promise.all([
      waitDecode(skyImg),
      waitDecode(rocketImg),
    ]),
    new Promise((r) => setTimeout(r, 700)),
  ]).then(() => {
    startIntro();
  });

  window.addEventListener('resize', () => {
    initStarfield();
    if (introActive) resizeIntroCanvas();
    updateStarImmediatePosition();
  });

  /* =========================================================================
   * 3. ИНТЕРАКТИВНЫЙ ГЕРОЙ-ЭКРАН: 4 ГЕРОЯ, ВЫБОР ВОЗРАСТА И 3D-ЗВЁЗДОЧКА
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
})();
