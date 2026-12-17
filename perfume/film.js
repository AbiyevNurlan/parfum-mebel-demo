// Scroll ilə idarə olunan maye təhrifli foto keçidi (kiçik WebGL şeyderi, kitabxanasız)
(() => {
  const film = document.querySelector('.film'), stage = film.querySelector('.stage');
  const slides = [...film.querySelectorAll('.slide')], caps = [...film.querySelectorAll('.cap')];
  const bar = film.querySelector('.progress b'), canvas = film.querySelector('canvas');
  const N = slides.length;
  const dpr = Math.min(devicePixelRatio, 2);
  const W = Math.min(innerWidth < 700 ? 900 : 2200, Math.round(innerWidth * dpr));
  const H = Math.round((W * stage.clientHeight) / stage.clientWidth);
  const src = slides.map((s) => `https://images.unsplash.com/${s.dataset.id}?auto=format&fit=crop&crop=${s.dataset.crop}&q=65&w=${W}&h=${H}`);

  const gl = window.site.reduced ? null : canvas.getContext('webgl', { antialias: false, alpha: false });
  const tex = [];
  let prog = null;
  if (gl) {
    const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 v;uniform sampler2D A,B;uniform float p,t,ra,rb,r;
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      vec2 cover(vec2 u,float img){vec2 s=r>img?vec2(1.,img/r):vec2(r/img,1.);return (u-.5)*s+.5;}
      void main(){
        vec2 q=vec2(v.x*r,v.y)*2.6;
        float m=n(q+t*.12)*.65+n(q*2.3-t*.18)*.35;
        float k=p*1.6-.3;
        float mask=smoothstep(m-.09,m+.09,k);
        vec2 d=vec2(n(q+4.2)-.5,n(q+9.1)-.5);
        float wave=sin(p*3.14159);
        vec2 ua=(v-.5)/(1.+p*.3+.02+.02*sin(t*.3))+.5+d*wave*.28*p;
        vec2 ub=(v-.5)/(1.+(1.-p)*.3+.02+.02*sin(t*.3))+.5-d*wave*.28*(1.-p);
        vec3 a=texture2D(A,cover(ua,ra)).rgb,b=texture2D(B,cover(ub,rb)).rgb;
        vec3 c=mix(a,b,mask);
        c+=(a+b)*.5*wave*smoothstep(.5,0.,abs(mask-.5))*.55;
        gl_FragColor=vec4(c,1.);
      }`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); prog = null; }
  }
  const U = {};
  if (prog) {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['A', 'B', 'p', 't', 'ra', 'rb', 'r']) U[k] = gl.getUniformLocation(prog, k);
    gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }
  // Növbəti kadrlar əvvəlcədən yüklənir; tekstura yalnız hazır şəkildən yaradılır
  const need = (i) => {
    for (let j = Math.max(0, i - 1); j <= Math.min(N - 1, i + 3); j++) {
      if (!slides[j].getAttribute('src')) { slides[j].crossOrigin = 'anonymous'; slides[j].src = src[j]; }
    }
  };
  const ready = (i) => slides[i].complete && slides[i].naturalWidth > 0;
  function upload(i) {
    if (tex[i] || !prog || !ready(i)) return;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, slides[i]);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    tex[i] = { t, r: slides[i].naturalWidth / slides[i].naturalHeight };
  }
  const resize = () => {
    const k = Math.min(devicePixelRatio, 1.5);
    canvas.width = stage.clientWidth * k; canvas.height = stage.clientHeight * k;
  };
  addEventListener('resize', resize); resize();

  // Qalan kadrlar ilk ekran açıldıqdan sonra arxa fonda yüklənir
  need(0);
  addEventListener('load', () => slides.forEach((s, j) => setTimeout(() => need(j), j * 150)));

  const state = { s: 0 };
  if (window.site.gs && !window.site.reduced) {
    gsap.to(state, { s: N - 1, ease: 'none', scrollTrigger: { trigger: film, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
  } else {
    const onScroll = () => { state.s = Math.min(1, Math.max(0, -film.getBoundingClientRect().top / (film.offsetHeight - innerHeight))) * (N - 1); };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  let visible = true, active = 0;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(film);
  const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const i = Math.min(N - 2, Math.floor(state.s));
    need(i); upload(i); upload(i + 1);
    if (prog && !tex[i]) return; // şəkil gələnə qədər əvvəlki kadr və yazı qalır
    // yeni kadr hazır deyilsə köhnəsi qalır: qara kadr olmur
    const p = ready(i + 1) ? smooth((state.s - i - 0.12) / 0.76) : 0;
    const cur = p > 0.5 ? i + 1 : i;
    if (cur !== active) {
      active = cur;
      caps.forEach((c, j) => c.classList.toggle('on', j === cur));
      document.documentElement.style.setProperty('--accent', slides[cur].dataset.color);
      document.querySelector('meta[name=theme-color]').content = slides[cur].dataset.color;
    }
    bar.style.transform = `scaleX(${state.s / (N - 1)})`;
    if (prog && tex[i]) {
      const b = tex[i + 1] || tex[i];
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[i].t);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.t);
      gl.uniform1f(U.p, tex[i + 1] ? p : 0); gl.uniform1f(U.t, now / 1000);
      gl.uniform1f(U.ra, tex[i].r); gl.uniform1f(U.rb, b.r); gl.uniform1f(U.r, canvas.width / canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = 1;
    } else if (!prog) {
      // WebGL yoxdursa sadə çarpaz keçid
      slides.forEach((s, j) => { s.style.opacity = j === i ? 1 : j === i + 1 ? p : 0; });
    }
  }
  requestAnimationFrame(frame);
})();
