(() => {
  const root = document.documentElement;
  document.querySelectorAll('[data-m]').forEach((a) => { a.href = 'mailto:' + atob(a.dataset.m); a.removeAttribute('target'); });
  const clock = document.getElementById('clock');
  const tell = () => {
    const time = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka' }).format(new Date());
    clock.textContent = `It's ${time} here in Dhaka.`;
  };
  tell(); setInterval(tell, 20000);
  window.by = () => atob('RGVzaWduZWQgYW5kIGJ1aWx0IGJ5IE1kIFNpZmF0IE11c2ZpcSBTdXNoYW4=');

  const glow = document.querySelectorAll('#glow stop'), links = [...document.querySelectorAll('nav a')];
  const where = links.map((l) => document.querySelector(l.getAttribute('href')));
  const read = () => {
    const far = root.scrollHeight - innerHeight, end = far - scrollY < 4;
    glow.forEach((g) => g.setAttribute('offset', Math.round(1 + 34 * Math.min(1, scrollY / far)) / 35));
    let now = -1; where.forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight * 0.45) now = i; });
    if (end) now = links.length - 1;
    links.forEach((l, i) => i === now ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
  };
  read(); addEventListener('scroll', read, { passive: true }); addEventListener('resize', read);

  const plain = () => root.classList.remove('wait');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return plain();
  const canvas = document.getElementById('dots');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 2) return plain();

  const vert = `
    attribute vec2 a_at; attribute vec3 a_seed;
    uniform sampler2D u_ta, u_tb;
    uniform vec4 u_a, u_b;
    uniform vec2 u_size, u_grid, u_mouse, u_dot;
    uniform float u_t, u_time, u_dpr, u_push;
    varying vec4 v_color; varying float v_square;
    float ease(float x) { return x * x * (3.0 - 2.0 * x); }
    void main() {
      vec4 ca = texture2D(u_ta, a_at), cb = texture2D(u_tb, a_at);
      float t = ease(clamp((u_t - a_seed.x * 0.42) / 0.58, 0.0, 1.0));
      float air = sin(3.14159 * t);
      vec2 pa = u_a.xy + a_at * u_a.zw, pb = u_b.xy + a_at * u_b.zw;
      vec2 qa = u_a.zw / u_grid, qb = u_b.zw / u_grid;
      float da = max(qa.x, qa.y), db = max(qb.x, qb.y);
      vec2 p = mix(pa, pb, t);
      float turn = a_seed.y * 6.2832 + u_time * 0.25 + t * 3.0;
      float wide = min(u_size.x, u_size.y);
      p += vec2(cos(turn), sin(turn) * 0.75) * air * wide * (0.12 + 0.42 * a_seed.z);
      float isDot = mix(u_dot.x, u_dot.y, t);
      float lum = dot(mix(ca.rgb, cb.rgb, t), vec3(0.3, 0.6, 0.1));
      float lift = (1.0 - air) * isDot;
      vec2 mid = mix(u_a.xy + u_a.zw * 0.5, u_b.xy + u_b.zw * 0.5, t);
      vec2 look = (u_mouse - mid) / wide;
      p += look * (lum - 0.35) * 12.0 * lift;
      p += vec2(sin(u_time * 0.9 + a_at.y * 9.0), cos(u_time * 0.8 + a_at.x * 9.0)) * 1.1 * lift;
      vec2 away = p - u_mouse; float far = length(away), reach = wide * 0.13;
      p += away / max(far, 1.0) * pow(max(0.0, 1.0 - far / reach), 2.0) * reach * (0.04 + 0.34 * a_seed.z * a_seed.z) * u_push * max(isDot, air);
      float depth = 1.0 + air * (a_seed.z - 0.35) * 1.1;
      float rest = mix(da, db, t);
      float s = mix(rest * 1.08, rest * (0.62 + 0.34 * lum), isDot);
      s = mix(s, max(1.5, rest * 0.6) * depth, min(1.0, air * 1.5));
      gl_Position = vec4(p.x / u_size.x * 2.0 - 1.0, 1.0 - p.y / u_size.y * 2.0, 0.0, 1.0);
      vec4 c = mix(ca, cb, t);
      c.rgb = mix(c.rgb, c.rgb * 1.15 + 0.10, air);
      c.rgb += vec3(0.20, 0.36, 0.38) * pow(1.0 - lum, 3.0) * isDot;
      c.rgb *= 1.0 + 0.16 * isDot;
      gl_PointSize = c.a < 0.03 ? 0.0 : max(1.0, s * u_dpr);
      v_color = c; v_square = (1.0 - isDot) * (1.0 - min(1.0, air * 4.0));
    }`;
  const frag = `
    precision mediump float;
    varying vec4 v_color; varying float v_square; uniform float u_fade;
    void main() {
      float r = length(gl_PointCoord - 0.5);
      float a = max(v_square, smoothstep(0.5, 0.38, r)) * v_color.a * u_fade;
      gl_FragColor = vec4(v_color.rgb * a, a);
    }`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, vert)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return plain();
  gl.useProgram(prog);
  const u = {}; ['ta', 'tb', 'a', 'b', 'size', 'grid', 'mouse', 'dot', 't', 'time', 'dpr', 'fade', 'push'].forEach((k) => { u[k] = gl.getUniformLocation(prog, 'u_' + k); });

  const small = innerWidth < 860, GX = small ? 200 : 316, GY = small ? 126 : 200, N = GX * GY;
  const data = new Float32Array(N * 5);
  for (let i = 0; i < N; i++) {
    const x = (i % GX + 0.5) / GX, y = (Math.floor(i / GX) + 0.5) / GY, r = Math.random();
    data.set([x, y, Math.min(1, 0.6 * r + 0.4 * y), Math.random(), Math.random()], i * 5);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [['a_at', 2, 0], ['a_seed', 3, 8]].forEach(([n, c, o]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 20, o); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  const paper = document.createElement('canvas'); paper.width = GX; paper.height = GY;
  const pen = paper.getContext('2d', { willReadFrequently: true });
  const upload = (s) => {
    s.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen.getImageData(0, 0, GX, GY));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const slots = [...document.querySelectorAll('.slot')].map((el) => ({ el, dot: el.classList.contains('dot') ? 1 : 0, tex: null }));
  const load = async (s) => {
    if (s.asked) return; s.asked = true;
    if (s.el.dataset.word) {
      await document.fonts.ready;
      const f = getComputedStyle(s.el), r = s.el.getBoundingClientRect();
      const big = document.createElement('canvas'); big.width = 1600; big.height = Math.round(1600 * r.height / r.width);
      const b = big.getContext('2d'); b.fillStyle = f.color; b.textBaseline = 'alphabetic';
      b.font = `800 200px Archivo`; if ('fontStretch' in b) b.fontStretch = 'ultra-expanded';
      const m = b.measureText(s.el.dataset.word), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      b.save(); b.scale(big.width / w, big.height / h); b.fillText(s.el.dataset.word, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); b.restore();
      pen.clearRect(0, 0, GX, GY); pen.drawImage(big, 0, 0, GX, GY);
    } else {
      const i = await picture(s.el.dataset.dots || s.el.src);
      pen.clearRect(0, 0, GX, GY); pen.imageSmoothingQuality = 'high'; const wide = s.el.dataset.dots ? GY : GX; pen.drawImage(i, (GX - wide) / 2, 0, wide, GY);
    }
    upload(s); ask();
  };

  let W = 0, H = 0, D = 1, running = false, mouse = [0, 0], aimed = null, push = 0, intro = performance.now();
  const size = () => {
    D = Math.min(devicePixelRatio || 1, 1.6); W = root.clientWidth; H = innerHeight;
    canvas.style.width = W + 'px'; canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const frame = (now) => {
    const box = slots.map((s) => s.el.getBoundingClientRect());
    const focus = H * 0.52, mids = box.map((r) => r.top + r.height / 2);
    let i = 0; while (i < slots.length - 2 && mids[i + 1] < focus) i++;
    const gap = mids[i + 1] - mids[i], hold = Math.min(gap * 0.33, H * 0.36);
    const t = Math.max(0, Math.min(1, (focus - mids[i] - hold) / (gap - hold * 2)));
    const A = slots[i], B = slots[i + 1];
    load(A); load(B); if (slots[i + 2]) load(slots[i + 2]);
    slots.forEach((s, k) => {
      if (s.dot) return;
      let o = 0;
      if (k === i) o = 1 - t / 0.04; else if (k === i + 1) o = (t - 0.96) / 0.04;
      o = Math.max(0, Math.min(1, o)); if (s.o !== o) { s.o = o; s.el.style.setProperty('--o', o); }
    });
    gl.clear(gl.COLOR_BUFFER_BIT);
    const still = (t === 0 && !A.dot) || (t === 1 && !B.dot);
    if (A.tex && B.tex && !still) {
      if (!A.since) A.since = now;
      const rest = [W * 0.5, H * 0.4];
      if (aimed && push < 0.01) mouse = aimed.slice();
      push += ((aimed ? 1 : 0) - push) * 0.1;
      const to = aimed || (push < 0.01 ? rest : mouse);
      mouse[0] += (to[0] - mouse[0]) * 0.12; mouse[1] += (to[1] - mouse[1]) * 0.12;
      const rect = (r, s) => { const w = s.el.dataset.dots ? r.height * GX / GY : r.width; return [r.left + (r.width - w) / 2, r.top, w, r.height]; };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.tex); gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.ta, 0); gl.uniform1i(u.tb, 1);
      gl.uniform4fv(u.a, rect(box[i], A)); gl.uniform4fv(u.b, rect(box[i + 1], B));
      gl.uniform2f(u.size, W, H); gl.uniform2f(u.grid, GX, GY); gl.uniform2f(u.mouse, ...mouse); gl.uniform2f(u.dot, A.dot, B.dot);
      let run = t;
      const born = Math.min(1, (now - intro) / 1500);
      if (i === 0 && t < 0.02 && born < 1) run = 0.55 * (1 - born) ** 2;
      if (B.el.dataset.word) run = Math.min(run, 0.86 + 0.1 * Math.sin(now / 1400));
      gl.uniform1f(u.t, run); gl.uniform1f(u.time, now / 1000); gl.uniform1f(u.dpr, D); gl.uniform1f(u.push, push); gl.uniform1f(u.fade, i === 0 ? Math.min(1, born * 2) : 1);
      gl.drawArrays(gl.POINTS, 0, N);
    }
    const seen = box[i].bottom > -H * 0.2 && box[i].top < H * 1.2 || box[i + 1].bottom > -H * 0.2 && box[i + 1].top < H * 1.2 || (t > 0 && t < 1);
    if (!still && seen && !document.hidden) requestAnimationFrame(frame); else running = false;
  };
  const ask = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  size();
  load(slots[0]).then(() => { intro = performance.now(); root.classList.add('gl'); plain(); ask(); }).catch(plain);
  load(slots[1]).catch(() => {});
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { size(); ask(); });
  document.addEventListener('visibilitychange', ask);
  addEventListener('pointermove', (e) => { aimed = [e.clientX, e.clientY]; }, { passive: true });
  const away = () => { aimed = null; };
  root.addEventListener('pointerleave', away); addEventListener('blur', away);
  ['pointerup', 'pointercancel'].forEach((k) => addEventListener(k, (e) => { if (e.pointerType !== 'mouse') away(); }));
  canvas.addEventListener('webglcontextlost', () => { root.classList.remove('gl'); plain(); });
})();
