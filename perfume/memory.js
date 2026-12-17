// Xatirənin ətri: an seçimi → tam ekran səhnə, notlar, uyğun ətir
(() => {
  const M = [
    { k: 'yagis', t: 'Yağışdan sonra Bakı', p: 'vert', img: 'photo-1762100714817-4647101ea066', pos: '60% 40%', s: 'İçərişəhərin daşları hələ yaşdır, Alov Qüllələri dumanda itir. Hava sərin və yuyulmuşdur.',
      why: ['İlk nəfəsdəki sərinlik', 'Yaş yarpağın yaşıl acılığı', 'Islaq daş və torpaq hissi'] },
    { k: 'bag', t: 'Nənənin bağı', p: 'soie', img: 'photo-1740409283994-4bcd7a5c8775', pos: '50% 50%', s: 'Cığır boyu çiçəklər, istixananın köhnə şüşəsi və heç yerə tələsməyən bir gün.',
      why: ['Barmaqda əzilən yarpaq', 'Cığırın kənarındakı kol', 'Köhnə bağ skamyasının və əlcəklərin istiliyi'] },
    { k: 'gorus', t: 'İlk görüş', p: 'rouge', img: 'photo-1627941433145-3ca08bb930f5', pos: '30% 50%', s: 'Gün batır, stəkanlar masada unudulub. Söz tapmaq çətindir, getmək də istəmirsən.',
      why: ['Ürək döyüntüsünün iti anı', 'Deyilməyən, amma hiss olunan', 'Dodaqda qalan şirin iz'] },
    { k: 'deniz', t: 'Dəniz kənarında gecə', p: 'ambre', img: 'photo-1589675192397-1550ff0f7c12', pos: '50% 50%', s: 'Ay suyun üstündə yol çəkir. Külək sərindir, dəri isə hələ günün istisini saxlayır.',
      why: ['Suda parlayan ay işığı kimi', 'Çiyinə atılmış gödəkçə', 'Qumdan qalan quru istilik'] },
    { k: 'qis', t: 'Qış axşamı', p: 'flamme', img: 'photo-1606942472980-a70a972e5150', pos: '50% 60%', s: 'Çöldə şaxta, içəridə odun çırtıltısı. Saat neçədir, heç kimə maraqlı deyil.',
      why: ['Qığılcım kimi yandırıcı', 'Çaynikin yanındakı mürəbbə', 'Yanan odunun quru, dərin iyi'] },
    { k: 'yay', t: 'Yay səhəri', p: 'miel', img: 'photo-1593264787646-f07221d3b7de', pos: '50% 50%', s: 'Pəncərə açıqdır, işıq pərdəsiz içəri dolur. Ev hələ yatır.',
      why: ['Səhər yeməyində meyvə', 'Şüşədən süzülən bal rəngli işıq', 'Günəşdə qızan taxta çərçivə'] },
  ];
  const S = window.SHOP, $ = (s) => document.querySelector(s);
  const scenes = $('.scenes'), story = $('.story'), nav = $('.moments');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const src = (id, w, h) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=75&w=${w}&h=${h}`;
  const full = (m) => src(m.img, Math.min(1600, Math.round(innerWidth * Math.min(devicePixelRatio, 2))), Math.min(2400, Math.round(innerHeight * Math.min(devicePixelRatio, 2))));
  nav.innerHTML = M.map((m) => `<button data-m="${m.k}" aria-pressed="false">${m.t}</button>`).join('');

  let ticket = 0;
  async function scene(m) {
    const n = ++ticket;
    // tam şəkil gələnə qədər kiçik, bulanıq önizləmə (qara ekran olmasın)
    if (!scenes.firstChild) scenes.style.background = `url("${src(m.img, 40, 86)}") ${m.pos} / cover`;
    const img = new Image();
    img.alt = ''; img.style.objectPosition = m.pos; img.src = full(m);
    try { await img.decode(); } catch { /* yenə də göstər */ }
    if (n !== ticket) return;
    img.className = 'on'; scenes.append(img);
    const done = () => { while (scenes.firstChild && scenes.firstChild !== img) scenes.firstChild.remove(); };
    img.animate([{ opacity: 0, filter: 'brightness(1.9) blur(16px)' }, { opacity: 1, filter: 'brightness(1) blur(0px)' }],
      { duration: still ? 1 : 1100, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.then(done, done);
  }

  function pick(key, push) {
    const m = M.find((x) => x.k === key);
    if (!m) return;
    const p = S.products.find((x) => x.id === m.p);
    document.querySelectorAll('[data-m]').forEach((b) => {
      const on = b.dataset.m === key;
      b.setAttribute('aria-pressed', on);
      if (on) nav.scrollTo({ left: b.offsetLeft - 18, behavior: still ? 'auto' : 'smooth' });
    });
    const notes = [['Üst not', p.top[0]], ['Ürək not', p.heart[0]], ['Əsas not', p.base[0]]];
    story.innerHTML = `<div class="rise"><p class="kicker">Xatirənin ətri</p><h1>${m.t}</h1><p>${m.s}</p>
      <ul>${notes.map(([t, [u, name]], i) => `<li><img src="${src(u.split('/').pop(), 100, 100)}" alt=""><span><b>${name}</b> · ${t.toLowerCase()}<br>${m.why[i]}</span></li>`).join('')}</ul>
      <p><a href="product.html?id=${p.id}">${p.name}</a> · 50 ml · ${p.price} ₼ <small>(demo)</small></p>
      <div class="actions"><button class="main" data-add="${p.id}">Səbətə at</button><button id="share">Anı paylaş</button></div><p id="shared" role="status"></p></div>`;
    $('#share').onclick = () => share(m, p);
    if (push) history.replaceState(null, '', `?m=${key}`);
    document.title = `${m.t} — ${S.brand} (demo)`;
    scene(m);
  }

  async function share(m, p) {
    const url = `${location.origin}${location.pathname}?m=${m.k}`;
    const out = $('#shared');
    try {
      if (navigator.share) { await navigator.share({ title: `${m.t} — ${p.name}`, text: `Mənim anım: ${m.t}`, url }); return; }
      await navigator.clipboard.writeText(url);
      out.textContent = 'Link kopyalandı.';
    } catch (e) {
      if (e.name !== 'AbortError') out.textContent = url;
    }
  }

  nav.onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) pick(b.dataset.m, true); };
  const first = new URLSearchParams(location.search).get('m');
  if (M.some((m) => m.k === first)) pick(first, false);
  else scene(M[0]);
})();
