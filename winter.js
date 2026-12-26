// Seasonal enhancement only. No server state, external requests or changes to research data.
(() => {
  // Match EIE Members' one-time cutoff at midnight in India.
  const end = Date.parse('2027-01-08T00:00:00+05:30');
  if (!(Date.now() < end)) return;

  const header = document.querySelector('.masthead');
  const banner = document.querySelector('.home .hero');
  const layer = document.createElement('canvas');
  const background = layer.getContext('2d');
  const strand = document.createElement('canvas');
  const bulbs = strand.getContext('2d');
  if (!header || !background || !bulbs) return;

  const lifetime = new AbortController();
  const { signal } = lifetime;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const preference = 'eie-winter-paused';
  let paused = reduce.matches;
  try {
    paused ||= sessionStorage.getItem(preference) === 'true';
  } catch {
    /* Storage can be disabled. */
  }

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'winter-toggle';
  toggle.setAttribute('aria-label', 'Winter animations');
  toggle.innerHTML = `
    <svg viewBox="0 0 32 24" width="32" height="24" stroke="currentColor" stroke-linecap="round" fill="none" aria-hidden="true">
      <g stroke-width="1.45">
        <path id="winter-branch" d="M10 3v18M7 5l3 3 3-3m-6 14 3-3 3 3"/>
        <use href="#winter-branch" transform="rotate(60 10 12)"/><use href="#winter-branch" transform="rotate(-60 10 12)"/>
      </g>
      <path class="pause" d="M24 8v8m5-8v8" stroke-width="2.5"/><path class="play" d="M24 7l7 5-7 5Z" fill="currentColor"/>
    </svg>`;
  const nav = header.querySelector('.nav-bar');
  nav.lastElementChild.before(toggle);
  strand.className = 'winter-lights';
  strand.setAttribute('aria-hidden', 'true');
  header.append(strand);
  document.body.classList.add('winter');
  layer.className = 'winter-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.prepend(layer);

  let flurry = [];
  let elapsed = 0,
    last = 0,
    frame,
    timer;
  let pointer = null,
    bannerVisible = false;
  let width, height;
  const game = banner && createGame();
  const particles = Array.from({ length: 440 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.8 + Math.random() ** 2 * 2.2,
    phase: Math.random() * Math.PI * 2,
    vy: 18 + Math.random() * 36,
    star: i % 6 === 0,
    spin: (Math.random() - 0.5) * 1.3,
  }));
  const crystal = new Path2D();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      x = Math.cos(a),
      y = Math.sin(a);
    crystal.moveTo(0, 0);
    crystal.lineTo(x, y);
    for (const s of [-1, 1]) {
      crystal.moveTo(0.5 * x, 0.5 * y);
      crystal.lineTo(0.76 * x - s * 0.25 * y, 0.76 * y + s * 0.25 * x);
    }
  }

  function size(ctx) {
    const canvas = ctx.canvas;
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function circle(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function snow(ctx, w, h, cursor, landscape = false) {
    const count = Math.min(particles.length, Math.round((w * h) / 2900));
    for (let i = 0; i < count; i++) {
      const p = particles[i],
        t = elapsed;
      let y = ((p.y * (h + 24) + t * p.vy) % (h + 24)) - 12;
      let x =
        ((p.x * (w + 50) + t * 7 + Math.sin(t * 0.85 + p.phase) * 13 + Math.sin(t * 0.49) * 10 + 50) % (w + 50)) - 25;
      if (cursor && !paused) {
        const dx = x - cursor.x,
          dy = y - cursor.y,
          d = Math.hypot(dx, dy);
        if (d < 115) {
          const push = ((1 - d / 115) ** 2 * 59) / (d + 1);
          x += (dx - dy * 0.48) * push;
          y += (dy + dx * 0.48) * push;
        }
      }
      ctx.save();
      ctx.translate(x, y);
      // White flakes against the skyline, soft green outlines on the light page.
      const overArt = landscape && (w <= 760 ? y > h - w * 0.66 : x > w * 0.54);
      const dark = overArt && y > h - w * (w <= 760 ? 0.52 : 0.27);
      const nearText = landscape && !overArt && x > w * 0.05 && x < w * 0.95 && y > 64;
      ctx.globalAlpha = dark ? 0.85 : nearText ? 0.12 : 0.38;
      if (p.star) {
        ctx.rotate(p.phase + t * p.spin);
        const z = 3.1 + p.r * 1.8;
        ctx.scale(z, z);
        ctx.lineWidth = 1.14 / z;
        ctx.lineCap = 'round';
        ctx.strokeStyle = dark ? 'white' : '#589c91';
        ctx.stroke(crystal);
      } else {
        if (!dark) circle(ctx, 0.25, 0.65, p.r + 0.58, '#87b8b0');
        circle(ctx, 0, 0, p.r, '#fff');
      }
      ctx.restore();
    }
  }
  function lights(ctx) {
    const loops = Math.max(2, Math.round(width / 174)),
      size = width / loops;
    const top = 0;
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = '#356b55';
    for (let i = 0; i < loops; i++) {
      const left = i * size,
        depth = 8 + 2 * Math.sin(i * 3.5);
      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.quadraticCurveTo(left + size / 2, top + depth * 2, left + size, top);
      ctx.stroke();
      for (let j = 0; j < 6; j++) {
        const u = (j + 0.5) / 6,
          x = left + u * size,
          y = top + 4 * depth * u * (1 - u);
        const id = i * 6 + j;
        const bright = 0.5 + 0.5 * Math.sin(elapsed * 2.35 + id * 0.91 + Math.sin(id * 3.45));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.19 * Math.cos(id * 18) + 0.11 * Math.sin(elapsed * 1.6 + id * 0.5));
        ctx.fillStyle = '#2e614f';
        ctx.fillRect(-1.25, 0, 2.5, 3.4);
        const warm = id % 3 !== 1,
          col = warm ? '#f2ae3b' : '#6dbfa8';
        const halo = ctx.createRadialGradient(0, 6, 0, 0, 6, 11);
        halo.addColorStop(0, warm ? '#ffb034cc' : '#73dcb3c9');
        halo.addColorStop(1, warm ? '#ffd98600' : '#a1ffd000');
        ctx.globalAlpha = 0.12 + bright * 0.88;
        circle(ctx, 0, 6, 11, halo);
        ctx.globalAlpha = 1;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(0, 6, 2.55, 3.7, 0, 0, 6.29);
        ctx.fill();
        ctx.globalAlpha = 0.35 + 0.65 * bright;
        circle(ctx, 0, 5.9, 1.95, '#fffadd');
        ctx.restore();
      }
    }
  }
  function puff(ctx, x, y, count = 18, colored = false) {
    if (paused) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2,
        v = 38 + Math.random() * 98;
      flurry.push({
        ctx,
        x,
        y,
        dx: Math.cos(a) * v,
        dy: Math.sin(a) * v - 48,
        born: elapsed,
        age: 0.38 + Math.random() * 0.51,
        color: colored && i % 3 === 0 ? '#ffdc8a' : i % 4 === 0 ? '#a7ddcf' : 'white',
        r: 1.3 + Math.random() * 2.8,
      });
    }
    flurry = flurry.slice(-165);
  }

  function bursts(ctx) {
    ctx.save();
    for (const p of flurry) {
      if (ctx !== p.ctx) continue;
      const t = elapsed - p.born,
        k = 1 - t / p.age;
      ctx.globalAlpha = k;
      circle(ctx, p.x + p.dx * t, p.y + p.dy * t + 155 * t * t, p.r * (0.5 + 0.5 * k), p.color);
    }
    ctx.restore();
  }

  function createGame() {
    const scene = document.createElement('div');
    scene.className = 'winter-scene';
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = '<img src="images/winter.svg" width="550" height="170" alt=""><canvas></canvas>';
    const art = scene.querySelector('img');
    const ctx = scene.querySelector('canvas').getContext('2d');
    const controls = document.createElement('div');
    controls.className = 'winter-game';
    controls.innerHTML = `<button type="button" class="build">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 6h10M9 6V2h6v4M9 6a4 4 0 1 0 6 0M9 12a5.3 5.3 0 1 0 6 0M7 16l-5-4m15 4 5-4M8 12l8 1m-1 0 1 3M11 8h.1M13 8h.1M12 16h.1M12 19h.1"/>
            </svg>
            <span>Build a snowman</span>
          </button>
          <button type="button" class="again" aria-label="Start over" hidden>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7"/></svg>
          </button>
          <span role="status" class="visually-hidden"></span>`;
    banner.append(scene);
    banner.querySelector('.skyline').before(controls);
    const build = controls.querySelector('.build'),
      again = controls.querySelector('.again'),
      status = controls.querySelector('[role=status]');
    let stage = 0,
      stageStart = -10,
      shot = -10,
      aim = 0;
    let w, h, artWidth, snowmanX, snowmanY, scale;
    function setStage(n) {
      stage = n;
      stageStart = paused ? -10 : elapsed;
      shot = -10;
      build.querySelector('span').textContent = [
        'Build a snowman',
        'Stack another ball',
        'Add a face',
        'Add a hat & scarf',
        'Throw a snowball',
      ][n];
      status.textContent = [
        'Ready to build',
        'Base complete',
        'Two snowballs stacked',
        'A smiling snowman',
        'Snowman complete. Throw a snowball and he’ll throw one back!',
      ][n];
      again.hidden = n === 0;
      draw();
      puff(ctx, snowmanX, snowmanY - scale * [40, 20, 52, 86, 90][n], n === 4 ? 58 : 23, n === 4);
    }
    function play() {
      if (stage < 4) {
        setStage(stage + 1);
        return;
      }
      if (paused) {
        aim = 1 - aim;
        draw();
        status.textContent = 'Snowball caught!';
        return;
      }
      shot = elapsed;
      aim = 1 - aim;
      status.textContent = 'Snowball thrown';
      puff(ctx, snowmanX - 106 * scale, snowmanY - 24 * scale, 10);
    }
    build.onclick = play;
    again.onclick = () => {
      setStage(0);
      build.focus({ preventScroll: true });
    };

    // A tap on the landscape does the same thing as the keyboard-accessible button.
    banner.addEventListener(
      'click',
      (e) => {
        if (!e.target.matches('.hero, .hero > .wrap, .hero-copy, .actions')) return;
        const rect = scene.getBoundingClientRect();
        if (e.clientX > rect.right - artWidth * 0.72 && e.clientX < rect.right && rect.bottom - e.clientY < artWidth * 0.31) {
          play();
        } else {
          puff(ctx, e.clientX - rect.left, e.clientY - rect.top, 16);
        }
      },
      { signal },
    );
    function branch(points, col, width) {
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function sphere(x, y, r) {
      const color = ctx.createRadialGradient(x - r * 0.35, y - r * 0.5, 0.3, x, y, r);
      color.addColorStop(0, '#fff');
      color.addColorStop(0.55, '#f4fcff');
      color.addColorStop(1, '#b9dfe7');
      circle(ctx, x, y, r, color);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = '#83b4be';
      ctx.stroke();
      circle(ctx, x - r * 0.72, y + r * 0.23, r * 0.052, '#a8d5df');
      circle(ctx, x + r * 0.7, y + r * 0.12, r * 0.043, '#c3dce5');
    }
    let impact = 0;
    function character() {
      const t = elapsed - stageStart,
        age = elapsed - shot;
      ctx.save();
      ctx.translate(snowmanX, snowmanY);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.ellipse(3, 1, 30, 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2d787a4a';
      ctx.fill();
      if (stage === 0) {
        sphere(-9, -4, 8);
        sphere(6, -4, 7);
        sphere(0, -14, 7);
        ctx.restore();
        return;
      }
      const land = (idx) => {
        const f = stage === idx ? Math.min(1, t / 0.44) : 1;
        return f < 0.72 ? -52 * (1 - (f / 0.72) ** 2) : -5 * Math.sin((Math.PI * (f - 0.72)) / 0.28);
      };
      const dy = land(1);
      sphere(0, -21 + dy, 24);
      const coal = '#183836',
        wood = '#674431';
      if (stage >= 2) {
        const y = land(2);
        const wave = stage === 4 ? Math.sin(elapsed * 3.2) * 4 : 0;
        const swing = age > 0.4 && age < 1 ? Math.sin(((age - 0.4) * Math.PI) / 0.6) * 16 : 0;
        branch(
          [
            [-13, -47 + y],
            [-28, -54 + y],
            [-38, -66 + y + swing],
          ],
          wood,
          3.2,
        );
        branch(
          [
            [-33, -60 + y + swing * 0.55],
            [-41, -59 + y + swing * 0.65],
          ],
          wood,
          2.1,
        );
        branch(
          [
            [13, -47 + y],
            [27, -55 + y],
            [34, -69 + y + wave],
          ],
          wood,
          3,
        );
        branch(
          [
            [30, -61 + y + wave * 0.5],
            [40, -65 + y + wave],
          ],
          wood,
          2.2,
        );
        sphere(0, -51 + y, 20);
        for (const d of [0, 10]) circle(ctx, -2, -54 + y + d, 2.2, coal);
      }
      if (stage >= 3) {
        const y = land(3);
        ctx.save();
        ctx.translate(0, -80 + y);
        ctx.rotate(
          age >= 0.4 && age < 0.8 ? 0.18 * Math.sin(((age - 0.4) * Math.PI) / 0.4) : 0.035 * Math.sin(elapsed * 1.3),
        );
        sphere(0, 0, 17);
        const blink = !paused && elapsed % 3.9 < 0.13;
        for (const x of [-8, 4]) {
          if (blink)
            branch(
              [
                [x - 1.4, -3],
                [x + 1.4, -3],
              ],
              coal,
              1.3,
            );
          else {
            circle(ctx, x, -3, 2.05, coal);
            circle(ctx, x + 0.5, -3.6, 0.58, '#fff');
          }
          circle(ctx, x * 1.42, 3, 2.55, '#ffb9a7');
        }
        for (let i = -2; i < 3; i++) circle(ctx, -2 + i * 3.4, 9 - i * i * 0.83, 1.08, coal);
        branch(
          [
            [-3, 1],
            [-14, 3],
          ],
          '#e98620',
          2,
        );
        ctx.fillStyle = '#f6972e';
        ctx.beginPath();
        ctx.moveTo(-16, 3);
        ctx.lineTo(-1, -1);
        ctx.lineTo(-1, 4);
        ctx.fill();
        if (stage === 4) {
          ctx.save();
          ctx.translate(0, land(4));
          ctx.rotate(-0.14);
          ctx.beginPath();
          ctx.arc(0, -10, 15.4, Math.PI, Math.PI * 2);
          ctx.fillStyle = '#ae3428';
          ctx.fill();
          for (let j = -2; j <= 2; j++)
            branch(
              [
                [j * 5, -12],
                [j * 4, -21],
              ],
              '#d75a3b',
              1.5,
            );
          branch(
            [
              [-16, -10],
              [16, -10],
            ],
            '#f1b952',
            6,
          );
          sphere(-2, -28, 5);
          ctx.restore();
        }
        ctx.restore();
      }
      if (stage === 4) {
        const s = Math.sin(elapsed * 3) * 2;
        branch(
          [
            [11, -67],
            [17, -57],
            [26 + s, -51],
          ],
          '#ae3428',
          7,
        );
        branch(
          [
            [20 + s, -52],
            [23 + s, -56],
          ],
          '#ffdb7a',
          2.2,
        );
        branch(
          [
            [-13, -68],
            [-5, -66],
            [10, -66],
            [14, -68],
          ],
          '#ce422d',
          7.5,
        );
        if (age < 1.43) {
          const back = age > 0.42,
            f = back ? Math.max(0, (age - 0.76) / 0.67) : age / 0.42;
          const x = back ? -34 - f * 75 : -106 + 72 * f;
          const y = back ? -62 + 38 * f - 40 * 4 * f * (1 - f) : -24 - 38 * f - 30 * 4 * f * (1 - f);
          sphere(x, y, back ? 5 + f * f * 9 : 8 - 3 * f);
          if (!back) impact = 0;
          if (back && !impact) {
            impact = 1;
            puff(ctx, snowmanX - 34 * scale, snowmanY - 62 * scale, 18);
          }
        } else if (impact === 1) {
          impact = 2;
          puff(ctx, snowmanX - 109 * scale, snowmanY - 24 * scale, 32, true);
          status.textContent = 'He threw it back!';
        }
        if (paused && aim) sphere(-36, -66, 6);
      }
      ctx.restore();
    }

    function draw() {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      // Match the chimney and windows in the landscape's 550 × 170 viewBox.
      ctx.save();
      ctx.translate(w - artWidth, h - (artWidth * 170) / 550);
      ctx.scale(artWidth / 550, artWidth / 550);
      for (let i = 0; i < 4; i++) {
        const t = (elapsed / 4.8 + i / 4) % 1;
        ctx.globalAlpha = 0.64 * (1 - t);
        circle(ctx, 382 - 6 * t - 3 * Math.sin(7 * t), 90 - t * 28, 1.4 + t * 4, '#fff9e5');
      }
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(elapsed * 3);
      ctx.shadowColor = '#ffb847';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#ffeaac';
      ctx.fillRect(380, 120, 7, 7);
      ctx.fillRect(394, 120, 7, 7);
      ctx.restore();
      character();
      let cursor = null;
      if (pointer) {
        const bounds = scene.getBoundingClientRect();
        cursor = { x: pointer.x - bounds.left, y: pointer.y - bounds.top };
      }
      snow(ctx, w, h, cursor, true);
      bursts(ctx);
    }

    function resize() {
      size(ctx);
      w = scene.clientWidth;
      h = scene.clientHeight;
      artWidth = art.clientWidth;
      scale = Math.min(1.23, artWidth / 493);
      snowmanX = w - artWidth * 0.51;
      snowmanY = h - artWidth * 0.022;
      draw();
    }
    return {
      draw,
      resize,
      finish() {
        stageStart = shot = -10;
        impact = 0;
      },
      remove() {
        controls.remove();
        scene.remove();
      },
    };
  }

  function draw() {
    if (!width || !height) return;
    flurry = flurry.filter((p) => elapsed - p.born < p.age);
    background.clearRect(0, 0, width, height);
    snow(background, width, height, pointer);
    bulbs.clearRect(0, 0, width, strand.clientHeight);
    lights(bulbs);
    bursts(background);
    if (bannerVisible) game.draw();
  }

  // Limit frame rate on high-refresh displays. Hidden tabs have no active animation.
  function tick(now) {
    if (now - last >= 1000 / 30 - 1) {
      if (last) elapsed += Math.min(now - last, 80) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    last = 0;
    const remaining = end - Date.now();
    if (remaining <= 0) {
      lifetime.abort();
      resize.disconnect();
      visibility.disconnect();
      game?.remove();
      layer.remove();
      strand.remove();
      toggle.remove();
      document.body.classList.remove('winter');
      return;
    }
    // Recheck on restore from sleep or the back/forward cache, even when paused.
    timer = setTimeout(sync, Math.min(remaining, 86400000));
    toggle.setAttribute('aria-pressed', String(!paused));
    toggle.title = paused ? 'Play winter animations' : 'Pause winter animations';
    if (paused) {
      game?.finish();
      flurry = [];
    }
    draw();
    if (!paused && !document.hidden) frame = requestAnimationFrame(tick);
  }
  const resize = new ResizeObserver(() => {
    size(background);
    width = layer.clientWidth;
    height = layer.clientHeight;
    size(bulbs);
    game?.resize();
    draw();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    bannerVisible = entry.isIntersecting;
    if (bannerVisible) game.draw();
  });
  resize.observe(layer);
  resize.observe(strand);
  if (banner) {
    resize.observe(banner);
    visibility.observe(banner);
  }
  toggle.onclick = () => {
    paused = !paused;
    try {
      sessionStorage.setItem(preference, String(paused));
    } catch {
      /* Keep the in-page preference. */
    }
    sync();
  };
  reduce.addEventListener(
    'change',
    (e) => {
      paused = e.matches;
      sync();
    },
    { signal },
  );
  document.addEventListener('visibilitychange', sync, { signal });
  window.addEventListener('pageshow', sync, { signal });
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!paused) pointer = { x: e.clientX, y: e.clientY };
    },
    { signal },
  );
  document.addEventListener('pointerleave', () => (pointer = null), { signal });
  document.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'touch') pointer = null;
    },
    { signal },
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target.matches('body, main, .post-grid, .block-space, .plans, .wrap:not(.hero *)'))
        puff(background, e.clientX, e.clientY, 14);
    },
    { signal },
  );
  sync();
})();
