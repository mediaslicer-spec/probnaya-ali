(() => {
  'use strict';

  /* =========================================================================
   * 1. ПОСТОЯННОЕ ЗВЁЗДНОЕ НЕБО НА ФОНЕ ВСЕГО САЙТА
   * ========================================================================= */
  const starCanvas = document.getElementById('ali-starfield-canvas');
  const starCtx = starCanvas.getContext('2d');
  let bgStars = [];

  function initStarfield() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    starCanvas.width = Math.floor(w * dpr);
    starCanvas.height = Math.floor(h * dpr);
    starCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(130, Math.max(55, Math.floor((w * h) / 11000)));
    bgStars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.7 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 2.1,
      hue: Math.random() < 0.22 ? '#ffe885' : Math.random() < 0.45 ? '#c4b5fd' : '#ffffff',
      sparkle: Math.random() < 0.16,
    }));
  }

  function renderStarfield(now) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    starCtx.clearRect(0, 0, w, h);
    const t = now * 0.001;

    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      const alpha = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      starCtx.save();
      starCtx.globalAlpha = alpha;
      starCtx.fillStyle = s.hue;

      if (s.sparkle) {
        const len = s.r * 3.4;
        starCtx.translate(s.x, s.y);
        starCtx.beginPath();
        starCtx.moveTo(0, -len);
        starCtx.quadraticCurveTo(0, 0, len, 0);
        starCtx.quadraticCurveTo(0, 0, 0, len);
        starCtx.quadraticCurveTo(0, 0, -len, 0);
        starCtx.quadraticCurveTo(0, 0, 0, -len);
        starCtx.fill();
      } else {
        starCtx.beginPath();
        starCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        starCtx.fill();
      }
      starCtx.restore();
    }
    requestAnimationFrame(renderStarfield);
  }

  initStarfield();
  requestAnimationFrame(renderStarfield);

  /* =========================================================================
   * 2. КИНЕМАТОГРАФИЧНАЯ ЗАСТАВКА «ПРОБНАЯ АЛИ» (60FPS CANVAS)
   *    0.0–0.65s: Небо с облаками, сверху плавный синий градиент в космос
   *    0.55–2.25s: Издалека прилетает ракета с 4 героями, выходит боком
   *    2.25–3.50s: Герои летят боком по центру и машут нам
   *    3.50–5.55s: Ракета разворачивается вертикально вверх, из-под сопла огонь,
   *                улетает в космос — и сразу за огнём плавным градиентом тянется космос!
   *    5.15–6.00s: На космическом фоне плавно появляется интерфейс сайта.
   * ========================================================================= */
  const introOverlay = document.getElementById('ali-intro-overlay');
  const introCanvas = document.getElementById('ali-intro-canvas');
  const introCtx = introCanvas.getContext('2d');
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');
  const siteShell = document.getElementById('ali-site-shell');
  const skipBtn = document.getElementById('ali-skip-intro');
  const replayBtn = document.getElementById('ali-replay-intro-btn');

  const assets = {
    skyBg: new Image(),
    spaceDesktop: new Image(),
    spaceMobile: new Image(),
    rocket: new Image(),
  };

  assets.skyBg.src = './assets/scenes/sky-intro-desktop.jpg';
  assets.spaceDesktop.src = './assets/scenes/space-bg-desktop.jpg';
  assets.spaceMobile.src = './assets/scenes/space-bg-mobile.jpg';
  assets.rocket.src = './assets/heroes/rocket-heroes.png';

  const TOTAL_DURATION = 5.95; // секунды
  let introStartTime = 0;
  let introRaf = 0;
  let introActive = false;
  let introCompleted = false;
  let flameParticles = [];
  let sparkleParticles = [];
  let introStars = [];
  let lastFrameTime = 0;

  function resizeIntroCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    introCanvas.width = Math.floor(w * dpr);
    introCanvas.height = Math.floor(h * dpr);
    introCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maskCanvas.width = Math.floor(w * dpr);
    maskCanvas.height = Math.floor(h * dpr);
    maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    introStars = Array.from({ length: 110 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.7 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 2.5,
      gold: Math.random() < 0.24,
    }));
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
  function easeInQuad(t) {
    return t * t;
  }
  function easeInExpo(t) {
    return t === 0 ? 0 : Math.pow(2, 8 * (t - 1));
  }

  function drawCover(ctx, img, w, h, offsetY = 0, scaleMul = 1) {
    if (!img.complete || !img.naturalWidth) return;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const viewRatio = w / h;
    let drawW, drawH;
    if (viewRatio > imgRatio) {
      drawW = w * scaleMul;
      drawH = (w / imgRatio) * scaleMul;
    } else {
      drawH = h * scaleMul;
      drawW = h * imgRatio * scaleMul;
    }
    const dx = (w - drawW) * 0.5;
    const dy = (h - drawH) * 0.5 + offsetY;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }

  function spawnExhaust(x, y, dirX, dirY, intensity, dt) {
    const count = Math.max(1, Math.round((14 + intensity * 38) * (dt * 60)));
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * (0.45 + intensity * 0.4);
      const cos = Math.cos(spread);
      const sin = Math.sin(spread);
      const vx = (dirX * cos - dirY * sin) * (150 + Math.random() * (220 + intensity * 360));
      const vy = (dirX * sin + dirY * cos) * (150 + Math.random() * (220 + intensity * 360));
      const kindRoll = Math.random();
      const kind = kindRoll < 0.25 ? 'smoke' : kindRoll < 0.45 ? 'ember' : 'fire';
      flameParticles.push({
        x: x + (Math.random() - 0.5) * (10 + intensity * 18),
        y: y + (Math.random() - 0.5) * (10 + intensity * 18),
        vx,
        vy,
        life: 0,
        maxLife: kind === 'smoke' ? 0.55 + Math.random() * 0.42 : kind === 'ember' ? 0.45 + Math.random() * 0.4 : 0.24 + Math.random() * 0.26,
        size: kind === 'smoke' ? 16 + Math.random() * (22 + intensity * 28) : kind === 'ember' ? 2 + Math.random() * 3.8 : 11 + Math.random() * (16 + intensity * 24),
        kind,
      });
    }
  }

  function spawnWaveSparkles(rx, ry, rw, rh, dt) {
    if (Math.random() > dt * 16) return;
    // Вокруг машущих рук героев (верхняя часть ракеты)
    sparkleParticles.push({
      x: rx + (Math.random() - 0.5) * rw * 0.62,
      y: ry - rh * (0.28 + Math.random() * 0.26),
      vx: (Math.random() - 0.5) * 30,
      vy: -24 - Math.random() * 32,
      life: 0,
      maxLife: 0.65 + Math.random() * 0.35,
      size: 4 + Math.random() * 6,
    });
  }

  function drawSkyBackdrop(ctx, w, h, t) {
    // 1. Базовый градиент небо -> космос сверху (на случай пока грузится картинка)
    const fallbackGrad = ctx.createLinearGradient(0, 0, 0, h);
    fallbackGrad.addColorStop(0, '#090e35');
    fallbackGrad.addColorStop(0.28, '#1748b8');
    fallbackGrad.addColorStop(0.65, '#4da8ff');
    fallbackGrad.addColorStop(1, '#dceeff');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Pixar-фон небо с облаками и переходом в космос сверху
    const driftY = Math.sin(t * 0.5) * 4;
    drawCover(ctx, assets.skyBg, w, h, driftY, 1.03);

    // 3. Усиленный верхний градиент синего в глубокий космос, как в ТЗ
    const topSpaceGrad = ctx.createLinearGradient(0, 0, 0, h * 0.44);
    topSpaceGrad.addColorStop(0, 'rgba(8, 11, 42, 0.88)');
    topSpaceGrad.addColorStop(0.42, 'rgba(18, 36, 118, 0.42)');
    topSpaceGrad.addColorStop(1, 'rgba(38, 112, 232, 0)');
    ctx.fillStyle = topSpaceGrad;
    ctx.fillRect(0, 0, w, h * 0.45);

    // 4. Лёгкие мерцающие звёздочки в самой верхней космической кромке неба
    for (let i = 0; i < introStars.length; i++) {
      const s = introStars[i];
      if (s.y > h * 0.34) continue;
      const heightFade = 1 - s.y / (h * 0.34);
      const twinkle = 0.4 + 0.6 * Math.sin(t * s.speed + s.phase);
      ctx.save();
      ctx.globalAlpha = heightFade * twinkle * 0.85;
      ctx.fillStyle = s.gold ? '#ffe885' : '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCosmicRevealCurtain(ctx, w, h, t, revealEdgeY) {
    // Плавное, абсолютно бесшовное вытягивание космоса через alpha-маску (destination-in)
    if (revealEdgeY >= h + 220) return;

    const spaceImg = w <= 680 ? assets.spaceMobile : assets.spaceDesktop;
    const feather = Math.max(190, h * 0.34);

    maskCtx.save();
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.clearRect(0, 0, w, h);

    // 1. Рисуем космос в оффскрин-буфер
    drawCover(maskCtx, spaceImg, w, h, 0, 1.0);

    const nebula = maskCtx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    nebula.addColorStop(0, 'rgba(8, 12, 42, 0.24)');
    nebula.addColorStop(0.68, 'rgba(7, 10, 34, 0.44)');
    nebula.addColorStop(1, 'rgba(5, 7, 26, 0.62)');
    maskCtx.fillStyle = nebula;
    maskCtx.fillRect(0, 0, w, h);

    // Мерцающие звёзды
    for (let i = 0; i < introStars.length; i++) {
      const s = introStars[i];
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      maskCtx.globalAlpha = alpha;
      maskCtx.fillStyle = s.gold ? '#ffe885' : '#ffffff';
      maskCtx.beginPath();
      maskCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      maskCtx.fill();
    }
    maskCtx.globalAlpha = 1;

    // 2. Применяем плавную вертикальную градиентную маску (0% сверху -> 100% снизу, без шва!)
    maskCtx.globalCompositeOperation = 'destination-in';
    const maskTop = revealEdgeY - feather * 0.65;
    const maskBot = revealEdgeY + feather * 0.75;
    const alphaGrad = maskCtx.createLinearGradient(0, maskTop, 0, maskBot);
    alphaGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    alphaGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.42)');
    alphaGrad.addColorStop(0.78, 'rgba(0, 0, 0, 0.88)');
    alphaGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');
    maskCtx.fillStyle = alphaGrad;
    maskCtx.fillRect(0, maskTop, w, h - maskTop + feather);
    maskCtx.restore();

    // 3. Переносим мягко замаскированный космос поверх неба
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.restore();

    // 4. Лёгкое космическое фиолетово-синее сияние на фронте градиента прямо за огнём ракеты
    const glowGrad = ctx.createRadialGradient(
      w * 0.5,
      revealEdgeY + 28,
      10,
      w * 0.5,
      revealEdgeY + 28,
      Math.max(w * 0.56, 360)
    );
    glowGrad.addColorStop(0, 'rgba(167, 139, 250, 0.28)');
    glowGrad.addColorStop(0.55, 'rgba(99, 102, 241, 0.12)');
    glowGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, revealEdgeY - 220, w, 460);
  }

  function drawRocketFlameCone(ctx, x, y, dirX, dirY, length, width, flicker) {
    const angle = Math.atan2(dirY, dirX);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Внешнее красно-оранжевое пламя
    const outerLen = length * (0.92 + 0.16 * flicker);
    const outerGrad = ctx.createLinearGradient(0, 0, outerLen, 0);
    outerGrad.addColorStop(0, 'rgba(255, 248, 210, 0.96)');
    outerGrad.addColorStop(0.25, 'rgba(255, 196, 46, 0.92)');
    outerGrad.addColorStop(0.62, 'rgba(255, 104, 24, 0.78)');
    outerGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');

    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(-6, -width * 0.44);
    ctx.quadraticCurveTo(outerLen * 0.45, -width * 0.74, outerLen, 0);
    ctx.quadraticCurveTo(outerLen * 0.45, width * 0.74, -6, width * 0.44);
    ctx.closePath();
    ctx.fill();

    // Горячее бело-жёлтое ядро пламени
    const innerLen = length * (0.56 + 0.12 * (1 - flicker));
    const innerGrad = ctx.createLinearGradient(0, 0, innerLen, 0);
    innerGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    innerGrad.addColorStop(0.45, 'rgba(255, 236, 132, 0.96)');
    innerGrad.addColorStop(1, 'rgba(255, 168, 38, 0)');

    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.moveTo(-4, -width * 0.24);
    ctx.quadraticCurveTo(innerLen * 0.5, -width * 0.36, innerLen, 0);
    ctx.quadraticCurveTo(innerLen * 0.5, width * 0.36, -4, width * 0.24);
    ctx.closePath();
    ctx.fill();

    // Ореол света вокруг сопла
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, width * 1.9);
    halo.addColorStop(0, 'rgba(255, 232, 130, 0.75)');
    halo.addColorStop(0.45, 'rgba(255, 128, 32, 0.32)');
    halo.addColorStop(1, 'rgba(255, 96, 20, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, width * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function updateAndDrawParticles(ctx, dt) {
    for (let i = flameParticles.length - 1; i >= 0; i--) {
      const p = flameParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        flameParticles.splice(i, 1);
        continue;
      }
      const u = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.965;
      p.vy *= 0.965;

      ctx.save();
      if (p.kind === 'smoke') {
        const rad = p.size * (0.8 + u * 1.5);
        const alpha = (1 - u) * 0.36;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        g.addColorStop(0, `rgba(255, 238, 215, ${alpha})`);
        g.addColorStop(0.55, `rgba(218, 206, 255, ${alpha * 0.55})`);
        g.addColorStop(1, 'rgba(180, 175, 240, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ember') {
        ctx.globalAlpha = 1 - u;
        ctx.fillStyle = u < 0.4 ? '#fff6b0' : '#ff9824';
        ctx.shadowColor = '#ff7b00';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - u * 0.45), 0, Math.PI * 2);
        ctx.fill();
      } else {
        const rad = p.size * (1 - u * 0.5);
        const alpha = (1 - u) * 0.82;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        g.addColorStop(0, `rgba(255, 252, 224, ${alpha})`);
        g.addColorStop(0.45, `rgba(255, 176, 36, ${alpha * 0.85})`);
        g.addColorStop(1, 'rgba(255, 76, 18, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Искры приветствия возле машущих героев
    for (let i = sparkleParticles.length - 1; i >= 0; i--) {
      const s = sparkleParticles[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparkleParticles.splice(i, 1);
        continue;
      }
      const u = s.life / s.maxLife;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      ctx.save();
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.95;
      ctx.translate(s.x, s.y);
      ctx.fillStyle = '#fff5a8';
      const len = s.size * (0.7 + 0.5 * Math.sin(u * Math.PI));
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.quadraticCurveTo(0, 0, len, 0);
      ctx.quadraticCurveTo(0, 0, 0, len);
      ctx.quadraticCurveTo(0, 0, -len, 0);
      ctx.quadraticCurveTo(0, 0, 0, -len);
      ctx.fill();
      ctx.restore();
    }
  }

  function finishIntro(immediate = false) {
    if (introCompleted) return;
    introCompleted = true;
    introActive = false;
    if (introRaf) cancelAnimationFrame(introRaf);

    document.body.classList.remove('is-intro-playing');
    siteShell.classList.add('is-visible');

    if (immediate) {
      introOverlay.classList.add('is-done');
    } else {
      introOverlay.classList.add('is-fading');
      setTimeout(() => {
        if (introCompleted) introOverlay.classList.add('is-done');
      }, 640);
    }

    // Запускаем живой полёт волшебной звёздочки на сцене
    startMagicStarLoop();
  }

  function renderIntroFrame(now) {
    if (!introActive) return;

    const previewParam = new URLSearchParams(window.location.search).get('previewT');
    const isFrozenPreview = previewParam !== null && !Number.isNaN(Number(previewParam));
    const dt = isFrozenPreview ? 0.016 : Math.min(0.05, Math.max(0.008, (now - lastFrameTime) * 0.001));
    lastFrameTime = now;
    const t = isFrozenPreview ? Number(previewParam) : (now - introStartTime) * 0.001;

    const w = window.innerWidth;
    const h = window.innerHeight;
    introCtx.clearRect(0, 0, w, h);

    // 1. Фон неба с облаками и верхним переходом в космос
    drawSkyBackdrop(introCtx, w, h, t);

    // 2. Расчёт траектории ракеты с 4 героями
    const baseRocketW = Math.min(w * (w <= 640 ? 0.88 : 0.48), 640);
    const rocketRatio =
      assets.rocket.complete && assets.rocket.naturalWidth
        ? assets.rocket.naturalHeight / assets.rocket.naturalWidth
        : 481 / 1204;

    let rx = -w * 0.2;
    let ry = h * 0.66;
    let scale = 0.08;
    let angleDeg = -8;
    let flameIntensity = 0;
    let revealEdgeY = h + 220;
    let showRocket = false;
    let isWavingPhase = false;

    if (t >= 0.45 && t < 2.25) {
      // Фаза 1: Издалека прилетают на ракете по дуге к центру экрана
      showRocket = true;
      const u = easeOutCubic(clamp01((t - 0.45) / 1.8));
      rx = lerp(-w * 0.08, w * 0.48, u);
      ry = lerp(h * 0.72, h * 0.53, u) - Math.sin(u * Math.PI) * h * 0.07;
      scale = lerp(0.09, 1.0, easeOutCubic(u));
      angleDeg = lerp(-16, -2.5, u);
      flameIntensity = lerp(0.28, 0.46, u);
    } else if (t >= 2.25 && t < 3.5) {
      // Фаза 2: Подлетают боком, парят в центре и приветливо машут нам
      showRocket = true;
      isWavingPhase = true;
      const u = clamp01((t - 2.25) / 1.25);
      rx = lerp(w * 0.48, w * 0.52, easeInOutCubic(u));
      ry = h * 0.53 + Math.sin(u * Math.PI * 3.2) * 11;
      scale = 1.0 + Math.sin(u * Math.PI) * 0.045;
      angleDeg = -2.5 + Math.sin(u * Math.PI * 3.2) * 3.4;
      flameIntensity = 0.36;
    } else if (t >= 3.5) {
      // Фаза 3: Разворот вертикально носом вверх -> мощный огонь -> взлёт в космос!
      showRocket = true;
      const turnU = clamp01((t - 3.5) / 0.52);
      const liftU = clamp01((t - 3.72) / 1.72);
      const liftEase = easeInQuad(liftU) * 0.62 + easeInExpo(liftU) * 0.38;

      // Разворот из горизонтального (-2°) в строго вертикальный (-90°, носом вверх!)
      angleDeg = lerp(-2.5, -90, easeInOutCubic(turnU));
      rx = lerp(w * 0.52, w * 0.5, easeInOutCubic(turnU));
      // Небольшой присед перед стартом, затем мощный рывок вертикально вверх
      const crouch = Math.sin(turnU * Math.PI) * 20;
      ry = lerp(h * 0.53, -h * 0.46, liftEase) + crouch * (1 - liftU);
      scale = lerp(1.02, 0.72, liftEase);
      flameIntensity = lerp(0.6, 1.45, Math.min(1, turnU * 0.8 + liftU * 0.9));

      // Сразу за огнём из-под ракеты плавным градиентом тянется космос вверх!
      // Точка старта волны привязана к нижней части пламени ракеты
      const rocketHNow = baseRocketW * scale * rocketRatio;
      const flameTailY = ry + baseRocketW * scale * 0.56 + 68;
      const curtainU = clamp01((t - 3.75) / 1.55);
      const targetCurtainY = Math.min(h + 160, flameTailY);
      revealEdgeY = lerp(h + 150, -h * 0.28, easeInOutCubic(curtainU));
      // Синхронизируем с реальным хвостом огня, чтобы космос шёл СРАЗУ ЗА ОГНЁМ
      if (curtainU > 0.04 && curtainU < 0.88) {
        revealEdgeY = Math.max(revealEdgeY, targetCurtainY - 70);
      }
      if (curtainU >= 0.88) {
        const fin = clamp01((curtainU - 0.88) / 0.12);
        revealEdgeY = lerp(revealEdgeY, -h * 0.3, fin);
      }

      // Когда космос почти полностью заполнил экран — плавно проявляем сам интерфейс сайта!
      if (t >= 5.08) {
        siteShell.classList.add('is-visible');
      }
    }

    // 3. Рисуем космический слой, который тянется вверх прямо за огнём ракеты
    drawCosmicRevealCurtain(introCtx, w, h, t, revealEdgeY);

    // 4. Вычисляем точную позицию сопла ракеты (в локальных координатах сопло слева: x = -0.43 * rw, y = +0.16 * rh)
    const rw = baseRocketW * scale;
    const rh = rw * rocketRatio;
    const rad = (angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const localNozzleX = -rw * 0.41;
    const localNozzleY = rh * 0.16;
    const nozzleX = rx + localNozzleX * cos - localNozzleY * sin;
    const nozzleY = ry + localNozzleX * sin + localNozzleY * cos;
    // Направление выхлопа (противоположно носу ракеты)
    const exDirX = -cos;
    const exDirY = -sin;

    if (showRocket && flameIntensity > 0) {
      spawnExhaust(nozzleX, nozzleY, exDirX, exDirY, flameIntensity, dt);
    }
    if (isWavingPhase) {
      spawnWaveSparkles(rx, ry, rw, rh, dt);
    }

    // 5. Рисуем частицы огня/дыма/искр
    updateAndDrawParticles(introCtx, dt);

    // 6. Рисуем яркий конус реактивного пламени из сопла + саму ракету с 4 героями
    if (showRocket) {
      const flicker = 0.5 + 0.5 * Math.sin(t * 58);
      const flameLen = rw * (0.28 + flameIntensity * 0.46);
      const flameWid = rh * (0.26 + flameIntensity * 0.18);
      drawRocketFlameCone(introCtx, nozzleX, nozzleY, exDirX, exDirY, flameLen, flameWid, flicker);

      if (assets.rocket.complete && assets.rocket.naturalWidth) {
        introCtx.save();
        introCtx.translate(rx, ry);
        introCtx.rotate(rad);
        // Лёгкая живая вибрация на форсаже при взлёте
        if (flameIntensity > 0.75) {
          introCtx.translate((Math.random() - 0.5) * 3.2, (Math.random() - 0.5) * 3.2);
        }
        introCtx.shadowColor = flameIntensity > 0.7 ? 'rgba(255, 166, 38, 0.45)' : 'rgba(18, 42, 118, 0.32)';
        introCtx.shadowBlur = 24;
        introCtx.drawImage(assets.rocket, -rw * 0.5, -rh * 0.5, rw, rh);
        introCtx.restore();
      }
    }

    if (t >= TOTAL_DURATION && !isFrozenPreview) {
      finishIntro(false);
      return;
    }

    introRaf = requestAnimationFrame(renderIntroFrame);
  }

  function startIntro() {
    introCompleted = false;
    introActive = true;
    flameParticles = [];
    sparkleParticles = [];

    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.add('is-intro-playing');
    siteShell.classList.remove('is-visible');
    introOverlay.classList.remove('is-done', 'is-fading');

    resizeIntroCanvas();
    introStartTime = performance.now();
    lastFrameTime = introStartTime;
    if (introRaf) cancelAnimationFrame(introRaf);
    introRaf = requestAnimationFrame(renderIntroFrame);
  }

  skipBtn.addEventListener('click', () => finishIntro(true));
  replayBtn.addEventListener('click', () => startIntro());

  // Ждём быструю загрузку ключевых изображений (макс 1400мс для мобильной сети) и сразу запускаем заставку
  const activeSpaceAsset = window.innerWidth <= 680 ? assets.spaceMobile : assets.spaceDesktop;
  const preloadPromises = [assets.skyBg, activeSpaceAsset, assets.rocket].map(
    (img) =>
      new Promise((resolve) => {
        if (img.complete) return resolve();
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      })
  );

  Promise.race([
    Promise.all(preloadPromises),
    new Promise((r) => setTimeout(r, 1400)),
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
  let holderIdx = 1; // стартуем со Спарка, затем звёздочка перелетает
  let starLoopStarted = false;
  let starAutoTimer = null;
  let starAnimRaf = 0;

  // Создаём 6 искорок шлейфа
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

    const duration = 560;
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

      // Шлейф искорок позади звёздочки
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
    }, 2600);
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
