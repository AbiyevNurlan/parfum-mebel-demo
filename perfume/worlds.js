// İnteraktiv dünyalar: toxunuşda maye dalğası, püskürtmə, notlar, mini test
(() => {
  const U = (id, w, h) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=75&w=${w}&h=${h}`;
  // nozzle: flakonun başlığı (şəkildə nisbi koordinat), ang: püskürtmə istiqaməti
  const W = [
    { name: 'Ambre', img: 'photo-1733660227168-444e3c751a1e', nozzle: [.24, .14], ang: -2.5, tint: '255,214,150',
      notes: [['photo-1686043626878-9e391a70632d', 'Ənbər', 'İsti, qatranlı əsas not.'], ['photo-1716295177956-420a647c83ac', 'Dəri', 'Yumşaq, quru, dəriyə yaxın iz.'], ['photo-1792266714045-0462e0a645b1', 'Qızıl maye', 'Qatı və şəffaf: ətrin ürəyi.']] },
    { name: 'Rouge', img: 'photo-1720423738890-37689a6f6b95', nozzle: [.45, .11], ang: -2.85, tint: '255,190,190',
      notes: [['photo-1542324216541-c84c8ba6db04', 'Qızılgül', 'Tünd ləçək, dolğun ürək notu.'], ['photo-1641661548431-87172338d58c', 'Qara istiot', 'İlk anda quru qığılcım.'], ['photo-1530889386533-2391a69b1ff9', 'Albalı', 'Şirin-turş, tünd meyvə.']] },
    { name: 'Vert', img: 'photo-1716857591457-7d7fa45199c6', nozzle: [.57, .37], ang: -2.85, tint: '225,245,220',
      notes: [['photo-1692148292961-210789f8d8c0', 'Vetiver', 'Torpaq qoxulu kök.'], ['photo-1519370855830-34c503c41d0f', 'Əncir yarpağı', 'Yaşıl, südlü, günəşli.'], ['photo-1621604634842-eb9c97e2be0e', 'Nanə', 'Sərin açılış.']] },
  ];
  const $ = (s) => document.querySelector(s);
  const play = $('.play'), img = $('#wimg'), rc = $('#ripple'), mc = $('#mist'), m = mc.getContext('2d');
  const reduced = window.site.reduced;
  let cur = 0, visible = false, raf = 0, drops = [], puffs = [], waves = [], lastWave = 0;

  // ---- maye dalğası (WebGL) ----
  const gl = reduced ? null : rc.getContext('webgl', { antialias: false, alpha: false });
  let uni, ready = false;
  if (gl) {
    const sh = (t, c) => { const s = gl.createShader(t); gl.shaderSource(s, c); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec3 w[12];
      void main(){
        vec2 off=vec2(0.);float light=0.;
        for(int i=0;i<12;i++){
          float age=w[i].z;
          if(age<0.)continue;
          vec2 d=v-w[i].xy;d.y*=1.25;
          float r=length(d),x=(r-age*.35)*34.;
          float a=sin(x)*exp(-x*x*.12)*max(0.,1.-age/1.6);
          off+=normalize(d+1e-4)*a*.022;light+=a*.07;
        }
        gl_FragColor=vec4(texture2D(s,v+off).rgb+light,1.);
      }`));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    uni = gl.getUniformLocation(p, 'w');
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  }
  img.addEventListener('load', () => {
    if (!gl) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    ready = true; rc.style.opacity = 1; kick();
  });

  function resize() {
    const k = Math.min(devicePixelRatio, 2);
    for (const c of [rc, mc]) { c.width = play.clientWidth * k; c.height = play.clientHeight * k; }
    kick();
  }

  // yumşaq duman teksturası
  const fog = document.createElement('canvas'); fog.width = fog.height = 128;
  function tintFog(rgb) {
    const g = fog.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `rgba(${rgb},.5)`); grad.addColorStop(.5, `rgba(${rgb},.16)`); grad.addColorStop(1, `rgba(${rgb},0)`);
    g.clearRect(0, 0, 128, 128); g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  }

  function spray() {
    const [nx, ny] = W[cur].nozzle, x = nx * mc.width, y = ny * mc.height, s = mc.width / 390;
    const rnd = () => Math.random() - .5;
    if (!reduced) {
      for (let i = 0; i < 700; i++) {
        const a = W[cur].ang + rnd() * .75 * Math.random(), v = (120 + Math.random() * 520) * s;
        drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: .5 + Math.random() * 1.1, r: (.35 + Math.random() ** 3 * 1.5) * s });
      }
    }
    for (let i = 0; i < 44; i++) {
      const a = W[cur].ang + rnd() * .5, v = (30 + Math.random() * 230) * s;
      puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: -i * .008, max: 1.4 + Math.random(), r: (12 + Math.random() * 22) * s });
    }
    if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(12);
    wave(nx, ny); kick();
  }
  function wave(x, y) { waves.push({ x, y: 1 - y, t: performance.now() }); if (waves.length > 12) waves.shift(); }

  let prev = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(.033, (now - (prev || now)) / 1000); prev = now;
    waves = waves.filter((w) => now - w.t < 1600);
    if (gl && ready) {
      const data = new Float32Array(36).fill(-1);
      waves.forEach((w, i) => data.set([w.x, w.y, Math.max(0, (now - w.t) / 1000)], i * 3));
      gl.viewport(0, 0, rc.width, rc.height); gl.uniform3fv(uni, data); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    m.clearRect(0, 0, mc.width, mc.height);
    const drag = Math.exp(-3.2 * dt);
    puffs = puffs.filter((p) => (p.life += dt) < p.max);
    for (const p of puffs) {
      if (p.life < 0) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= drag; p.vy = p.vy * drag + 14 * dt;
      const r = p.r * (1 + p.life * 4);
      m.globalAlpha = Math.min(1, p.life * 8) * (1 - p.life / p.max) * .55;
      m.drawImage(fog, p.x - r, p.y - r, r * 2, r * 2);
    }
    drops = drops.filter((d) => (d.life += dt) < d.max);
    m.fillStyle = `rgb(${W[cur].tint})`;
    for (const d of drops) {
      d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= drag; d.vy = d.vy * drag + 90 * dt;
      m.globalAlpha = (1 - d.life / d.max) * .85;
      m.fillRect(d.x, d.y, d.r, d.r);
    }
    m.globalAlpha = 1;
    if (visible && (waves.length || drops.length || puffs.length)) kick();
    else prev = 0;
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  const touch = (e) => {
    if (e.target.id === 'spray') return;
    const now = performance.now(); if (e.type === 'pointermove' && now - lastWave < 90) return;
    lastWave = now;
    const r = play.getBoundingClientRect();
    wave((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); kick();
  };
  play.addEventListener('pointerdown', touch);
  play.addEventListener('pointermove', touch);
  $('#spray').addEventListener('click', spray);

  const note = $('#note');
  let opener = null;
  const closeNote = () => { note.classList.remove('on'); opener?.focus({ preventScroll: true }); };
  note.querySelector('button').onclick = closeNote;
  addEventListener('keydown', (e) => e.key === 'Escape' && note.classList.contains('on') && closeNote());

  function set(i) {
    cur = i; const w = W[i];
    drops = []; puffs = []; waves = []; ready = false; rc.style.opacity = 0;
    img.alt = w.name + ' flakonu';
    img.src = U(w.img, 1080, 1350);
    tintFog(w.tint);
    document.querySelectorAll('[data-w]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.w === i));
    const box = $('#notes'); box.textContent = '';
    for (const [id, name, text] of w.notes) {
      const b = document.createElement('button');
      b.innerHTML = `<img src="${U(id, 360, 480)}" alt="" loading="lazy"><span></span>`;
      b.lastChild.textContent = name;
      b.onclick = () => {
        opener = b;
        const big = note.querySelector('img'); big.src = U(id, 360, 480); big.alt = name;
        const hi = new Image(); hi.onload = () => { if (big.alt === name) big.src = hi.src; }; hi.src = U(id, 1170, 2532);
        note.querySelector('h3').textContent = name; note.querySelector('p').textContent = text;
        note.classList.add('on'); note.querySelector('button').focus({ preventScroll: true });
      };
      box.append(b);
    }
  }
  document.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => set(+b.dataset.w)));

  // ---- mini test ----
  const Q = [
    ['Axşam harada olmaq istərdiniz?', ['Kamin qarşısında', 'Gecə şəhərində', 'Yağışdan sonra bağda']],
    ['Hansı toxuma sizə yaxındır?', ['İsti dəri', 'Qırmızı məxməl', 'Sərin kətan']],
    ['Bir dad seçin', ['Karamel', 'Albalı', 'Nanə']],
  ];
  let step = 0, score = [0, 0, 0];
  function ask() {
    const opts = $('#opts'); opts.textContent = '';
    const add = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; opts.append(b); };
    if (step < Q.length) {
      $('#q').textContent = `${step + 1}/3 · ${Q[step][0]}`;
      Q[step][1].forEach((a, i) => add(a, () => { score[i] += 1 + step * .01; step++; ask(); opts.firstChild?.focus({ preventScroll: true }); }));
    } else {
      const best = score.indexOf(Math.max(...score));
      $('#q').textContent = `Sizin dünyanız: ${W[best].name}`;
      add('Bu dünyanı aç →', () => { set(best); play.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      add('Testi yenidən keç', () => { step = 0; score = [0, 0, 0]; ask(); });
    }
  }

  let started = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { if (!started) { started = true; set(0); resize(); } kick(); }
  }, { rootMargin: '30% 0px' }).observe(play);
  addEventListener('resize', resize);
  ask();
})();
