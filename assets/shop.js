// Ortaq mağaza qatı: menyu, footer, seçilmişlər və səbət (yalnız localStorage, ödəniş yoxdur)
(() => {
  const S = window.SHOP;
  const $ = (s, r = document) => r.querySelector(s);
  const money = (n) => `${n.toLocaleString('ru-RU')} ₼`;
  const all = [...S.products, ...S.sets.map((s) => ({ ...s, img: S.products.find((p) => p.id === s.items[0]).img }))];
  const find = (id) => all.find((p) => p.id === id);
  const pic = (p, w, h) => (p.img.includes('unsplash') ? `${p.img}?auto=format&fit=crop&q=75&w=${w}&h=${h}` : p.img.replace(/height=\d+/, `height=${Math.min(h, 760)}`));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(`${S.key}-${k}`)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(`${S.key}-${k}`, JSON.stringify(v)); } catch { /* yaddaş bağlıdır */ } };
  let bag = load('bag', {}), fav = load('fav', []);
  const count = () => Object.entries(bag).reduce((n, [id, q]) => n + (find(id) ? q : 0), 0);

  // --- başlıq, menyu, footer ---
  let head = $('.top');
  if (!head) { head = document.createElement('header'); head.className = 'top solid'; document.body.prepend(head); }
  const inTour = document.body.dataset.page === 'tour';
  head.innerHTML = `<a href="index.html"><b>${inTour ? '← ' : ''}${S.brand}</b></a><div class="tools"><button data-open="fav" aria-label="Seçilmişlər">♡<i id="nfav"></i></button><button data-open="bag">Səbət<i id="nbag"></i></button><button data-open="menu" aria-haspopup="dialog">Menyu</button></div>`;

  const dlg = (id, label) => {
    const d = document.createElement('dialog');
    d.className = 'panel'; d.id = id; d.setAttribute('aria-label', label); d.setAttribute('data-lenis-prevent', '');
    d.innerHTML = '<button class="x" aria-label="Bağla">×</button><div></div>';
    $('.x', d).onclick = () => d.close();
    d.addEventListener('click', (e) => e.target === d && d.close());
    document.body.append(d); return d;
  };
  const menu = dlg('menu', 'Menyu'), panel = dlg('list', 'Siyahı');
  menu.lastChild.innerHTML = `<h2>${S.brand}</h2><nav class="menu-list">${S.nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}<a href="${S.other[0]}">${S.other[1]}</a><a href="../index.html">Başlanğıc</a></nav>`;
  menu.addEventListener('click', (e) => e.target.closest('a') && menu.close());

  let mode = 'bag';
  function renderPanel() {
    const rows = mode === 'bag' ? Object.entries(bag).filter(([id]) => find(id)) : fav.filter(find).map((id) => [id, 0]);
    const total = rows.reduce((n, [id, q]) => n + find(id).price * q, 0);
    panel.lastChild.innerHTML = `<h2>${mode === 'bag' ? 'Səbət' : 'Seçilmişlər'} · demo</h2>`
      + (rows.length ? rows.map(([id, q]) => {
        const p = find(id), href = S.products.includes(p) ? `product.html?id=${id}` : 'gifts.html';
        return `<div class="line"><a href="${href}"><img src="${pic(p, 160, 160)}" alt=""></a><div><a href="${href}">${p.name}</a><br>${money(p.price)}${mode === 'bag' ? `<br><button data-q="${id}" data-d="-1" aria-label="Azalt">−</button> ${q} <button data-q="${id}" data-d="1" aria-label="Artır">+</button>` : `<br><button data-add="${id}">Səbətə at</button>`}</div><button data-del="${id}" aria-label="${p.name} sil">×</button></div>`;
      }).join('') : '<p>Hələ boşdur.</p>')
      + (mode === 'bag' && rows.length ? `<p style="font:500 24px Unbounded;margin-top:18px">${money(total)}</p>` : '')
      + '<p class="demo-note">Demo: ödəniş, sifariş və şəxsi məlumat yoxdur. Siyahı yalnız bu brauzerdə saxlanır.</p>';
  }
  function refresh() {
    $('#nbag').textContent = count() || ''; $('#nfav').textContent = fav.filter(find).length || '';
    document.querySelectorAll('[data-fav]').forEach((b) => {
      const on = fav.includes(b.dataset.fav);
      b.setAttribute('aria-pressed', on); b.textContent = b.classList.contains('heart') ? (on ? '♥' : '♡') : (on ? '♥ Seçilmişdədir' : '♡ Seçilmişlərə');
    });
    if (panel.open) renderPanel();
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const { open, fav: f, add, q, d, del } = t.dataset;
    if (open === 'menu') return menu.showModal();
    if (open) { mode = open; renderPanel(); return panel.showModal(); }
    if (f) { fav = fav.includes(f) ? fav.filter((x) => x !== f) : [...fav, f]; save('fav', fav); }
    else if (add) { bag[add] = (bag[add] || 0) + 1; save('bag', bag); if (!panel.open) { t.textContent = 'Əlavə olundu ✓'; setTimeout(() => { t.textContent = 'Səbətə at'; }, 1400); } }
    else if (q) { bag[q] = (bag[q] || 0) + +d; if (bag[q] < 1) delete bag[q]; save('bag', bag); }
    else if (del) { if (mode === 'bag') { delete bag[del]; save('bag', bag); } else { fav = fav.filter((x) => x !== del); save('fav', fav); } }
    else return;
    refresh();
  });

  if (!inTour) {
    document.querySelectorAll('body>footer').forEach((f) => f.remove());
    const foot = document.createElement('footer'); foot.className = 'site-foot';
    foot.innerHTML = `<b>${S.brand}</b><nav>${S.nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}<a href="${S.other[0]}">${S.other[1]}</a></nav><p>Bu demo saytdır: brend, məhsul və qiymətlər uydurmadır, satış yoxdur. Foto və 3D mənbələri: <a href="../CREDITS.md">CREDITS.md</a>.</p>`;
    document.body.append(foot);
  }

  const card = (p) => `<article class="item${S.key === 'll' ? ' contain' : ''}"><a class="pic" href="product.html?id=${p.id}"><img src="${pic(p, 600, 750)}" alt="${p.name}" loading="lazy"></a><button class="heart" data-fav="${p.id}" aria-label="${p.name}: seçilmişlərə"></button><a href="product.html?id=${p.id}"><h3>${p.name}</h3></a><p>${p.cat} · ${money(p.price)}</p></article>`;

  // --- 3D model: Poly Haven tekstura və .bin fayllarının tam ünvanları ---
  window.modelURL = async (p) => {
    await import('https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js');
    const r = await fetch(p.gltf);
    if (!r.ok) throw new Error(`model ${r.status}`);
    const g = await r.json();
    const byName = Object.fromEntries(Object.entries(p.include).map(([n, u]) => [n.split('/').pop(), u]));
    [...g.buffers, ...(g.images || [])].forEach((x) => { x.uri = byName[x.uri.split('/').pop()] || new URL(x.uri, p.gltf).href; });
    return URL.createObjectURL(new Blob([JSON.stringify(g)], { type: 'model/gltf+json' }));
  };
  // scene-viewer yoxdur: o, açıq HTTPS model ünvanı tələb edir, buradakı model isə brauzerdə yığılır (blob:)
  window.viewerFor = (p, src) => {
    const v = document.createElement('model-viewer');
    Object.entries({ 'camera-controls': '', 'auto-rotate': '', 'touch-action': 'pan-y', 'shadow-intensity': '1', 'environment-image': 'neutral', ar: '', 'ar-modes': 'webxr quick-look', 'ar-scale': 'fixed', alt: `${p.name} 3D`, src }).forEach(([a, val]) => v.setAttribute(a, val));
    v.innerHTML = '<button slot="ar-button" class="ar-go">Otağında gör (AR)</button>';
    return v;
  };

  // --- kataloq ---
  const grid = $('#grid');
  if (grid) {
    const cats = ['Hamısı', ...new Set(S.products.map((p) => p.cat))];
    const asked = new URLSearchParams(location.search).get('cat');
    let cat = cats.includes(asked) ? asked : 'Hamısı';
    $('#chips').innerHTML = cats.map((c) => `<button data-cat="${c}">${c}</button>`).join('');
    const show = () => {
      const sort = $('#sort').value;
      const list = S.products.filter((p) => cat === 'Hamısı' || p.cat === cat);
      if (sort) list.sort((a, b) => (a.price - b.price) * +sort);
      grid.innerHTML = list.map(card).join('');
      $('#total').textContent = `${list.length} məhsul`;
      document.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === cat));
      refresh();
    };
    $('#chips').onclick = (e) => { if (e.target.dataset.cat) { cat = e.target.dataset.cat; show(); } };
    $('#sort').onchange = show; show();
  }
  document.querySelectorAll('[data-products]').forEach((el) => { el.innerHTML = el.dataset.products.split(',').map((id) => card(find(id))).join(''); });

  // --- hədiyyə dəstləri ---
  const gifts = $('#gifts');
  if (gifts) gifts.innerHTML = S.sets.map((s) => `<section style="margin:28px 0"><div style="display:grid;grid-template-columns:repeat(${s.items.length},1fr);gap:4px;padding:0 12px">${s.items.map((id) => { const p = find(id); return `<a href="product.html?id=${id}"><img style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:14px" src="${pic(p, 400, 533)}" alt="${p.name}" loading="lazy"></a>`; }).join('')}</div><div class="info"><h2 style="margin:14px 0 6px">${s.name}</h2><p>${s.text}</p><p class="price2">${money(s.price)}</p><div class="actions"><button class="main" data-add="${s.id}">Səbətə at</button><button data-fav="${s.id}"></button></div></div></section>`).join('');

  // --- məhsul səhifəsi ---
  const pdp = $('#pdp');
  if (pdp) {
    const p = S.products.find((x) => x.id === new URLSearchParams(location.search).get('id')) || S.products[0];
    const furniture = S.key === 'll';
    document.title = `${p.name} — ${S.brand} (demo)`;
    const notes = furniture ? [] : [['Üst not', p.top], ['Ürək not', p.heart], ['Əsas not', p.base]];
    const shots = furniture ? [p.img] : [p.img, ...p.more, ...notes.flatMap(([, l]) => l.map((n) => n[0]))].filter((v, i, a) => a.indexOf(v) === i);
    const url = (u, w, h) => pic({ img: u }, w, h);
    pdp.className = `pdp${furniture ? ' contain' : ''}`;
    pdp.innerHTML = `<div><div class="stage2" id="stage"></div><div class="thumbs">${shots.map((u, i) => `<button data-shot="${i}" aria-label="Şəkil ${i + 1}"><img src="${url(u, 160, 160)}" alt="" loading="lazy"></button>`).join('')}${furniture ? '<button data-shot="3d">3D</button>' : ''}</div></div>
    <div class="info"><p class="kicker" style="padding:0"><a href="catalog.html?cat=${encodeURIComponent(p.cat)}">${p.cat}</a></p><h1>${p.name}</h1><p>${p.text}</p><p class="price2">${money(p.price)}</p>
    <div class="actions"><button class="main" data-add="${p.id}">Səbətə at</button><button data-fav="${p.id}"></button>${furniture ? `<a href="room.html?id=${p.id}">Otağında gör</a>` : ''}</div>
    ${furniture ? `<dl><dt>Eni</dt><dd>${p.dim[0]} sm</dd><dt>Dərinliyi</dt><dd>${p.dim[1]} sm</dd><dt>Hündürlüyü</dt><dd>${p.dim[2]} sm</dd><dt>Material</dt><dd>${p.material}</dd></dl><p class="demo-note">Ölçülər 3D modelin ölçüləridir, material onun görünüşünə görə yazılıb.</p>`
    : `<div class="pyr">${notes.map(([t, l]) => l.map((n) => `<div><img src="${url(n[0], 160, 160)}" alt=""><span><b>${t}</b><br>${n[1]}</span></div>`).join('')).join('')}</div><dl><dt>Həcm</dt><dd>50 ml</dd><dt>Ailə</dt><dd>${p.cat}</dd></dl>`}</div>`;
    const stage = $('#stage');
    let viewer;
    async function show(k) {
      document.querySelectorAll('[data-shot]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.shot === String(k)));
      stage.dataset.k = k;
      if (k !== '3d') {
        const next = new Image();
        next.src = url(shots[k], 1100, 1375); next.alt = p.name;
        const old = stage.querySelector('img');
        if (!old) { stage.textContent = ''; stage.append(next); return; }
        try { await next.decode(); } catch { /* yenə də göstər */ }
        if (stage.dataset.k !== String(k)) return;
        stage.append(next);
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const frames = furniture
          ? [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }]
          : [{ opacity: 0, filter: 'brightness(1.8) blur(14px)' }, { opacity: 1, filter: 'brightness(1) blur(0px)' }];
        if (furniture) old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still ? 1 : 900, fill: 'forwards' });
        const done = () => { while (stage.firstChild && stage.firstChild !== next) stage.firstChild.remove(); };
        next.animate(frames, { duration: still ? 1 : 900, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.then(done, done);
        return;
      }
      stage.textContent = '3D yüklənir…'; stage.style.color = '#17110d';
      try {
        if (!viewer) viewer = window.viewerFor(p, await window.modelURL(p));
        if (stage.dataset.k === '3d') { stage.textContent = ''; stage.append(viewer); }
      } catch (e) { console.error(e); stage.textContent = '3D model yüklənmədi'; }
    }
    pdp.addEventListener('click', (e) => { const b = e.target.closest('[data-shot]'); if (b) show(b.dataset.shot === '3d' ? '3d' : +b.dataset.shot); });
    show(0);
    const rel = $('#related');
    rel.innerHTML = S.products.filter((x) => x.id !== p.id).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 4).map(card).join('');
  }
  refresh();
})();
