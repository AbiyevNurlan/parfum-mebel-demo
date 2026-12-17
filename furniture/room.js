// Otağında gör: (a) AR (b) öz otağının şəkli üzərində. Şəkil brauzerdən çıxmır.
(() => {
  const S = window.SHOP, $ = (s) => document.querySelector(s);
  const which = $('#which'), board = $('#board'), photo = $('#photo'), piece = $('#piece');
  const asked = new URLSearchParams(location.search).get('id');
  which.innerHTML = S.products.map((p) => `<option value="${p.id}">${p.name} · ${p.cat}</option>`).join('');
  which.value = S.products.some((p) => p.id === asked) ? asked : S.products[0].id;

  let arViewer, flat, ticket = 0;
  const pos = { x: 0.5, y: 0.68 };

  async function load() {
    const n = ++ticket;
    const p = S.products.find((x) => x.id === which.value);
    history.replaceState(null, '', `?id=${p.id}`);
    $('#size').textContent = `Eni ${p.dim[0]} sm · dərinliyi ${p.dim[1]} sm · hündürlüyü ${p.dim[2]} sm`;
    try {
      const url = await window.modelURL(p);
      if (n !== ticket) return;
      if (!arViewer) {
        arViewer = window.viewerFor(p, url);
        arViewer.addEventListener('load', arState);
        arViewer.addEventListener('ar-status', (e) => { if (e.detail.status === 'failed') $('#ar-note').textContent = 'AR bu cihazda başlamadı. Aşağıdakı şəkil rejimindən istifadə et.'; });
        arViewer.addEventListener('error', () => { $('#ar-note').textContent = '3D model yüklənmədi.'; });
        $('#ar').replaceChildren(arViewer);
        flat = document.createElement('model-viewer');
        Object.entries({ 'environment-image': 'neutral', 'shadow-intensity': '1.2', 'shadow-softness': '0.8', 'interaction-prompt': 'none', 'interpolation-decay': '1', loading: 'eager', reveal: 'auto', alt: '' }).forEach(([a, v]) => flat.setAttribute(a, v));
        flat.addEventListener('load', turn);
        piece.replaceChildren(flat);
      }
      arViewer.alt = `${p.name} 3D`;
      arViewer.src = url; flat.src = url;
    } catch (e) {
      console.error(e);
      $('#ar').innerHTML = '<p class="demo-note">3D model yüklənmədi. İnternet bağlantısını yoxla.</p>';
    }
  }

  function arState() {
    // canActivateAR cihaz yoxlaması bitəndən sonra düzgün olur
    setTimeout(() => {
      $('#ar-note').textContent = arViewer.canActivateAR
        ? 'Düymə ilə kameranı aç. Ölçü sabitdir: mebel real böyüklüyündə görünür.'
        : 'Bu cihaz və ya brauzer AR dəstəkləmir. AR üçün saytı ARCore dəstəkli Android telefonda Chrome ilə, yaxud iPhone/iPad-də Safari ilə HTTPS ünvanından aç. İndi aşağıdakı şəkil rejimindən istifadə edə bilərsən.';
    }, 600);
  }

  function place() {
    const w = board.clientWidth * $('#scale').value / 100;
    piece.style.width = `${w}px`;
    piece.style.left = `${pos.x * board.clientWidth - w / 2}px`;
    piece.style.top = `${pos.y * board.clientHeight - w / 2}px`;
  }
  function turn() {
    if (!flat) return;
    flat.cameraOrbit = `${-$('#turn').value}deg ${$('#tilt').value}deg 105%`;
    flat.jumpCameraToGoal?.();
  }
  const move = (x, y) => { pos.x = Math.min(1, Math.max(0, x)); pos.y = Math.min(1, Math.max(0, y)); place(); };

  let drag;
  piece.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }; try { piece.setPointerCapture(e.pointerId); } catch { /* sintetik hadisə */ } });
  piece.addEventListener('pointermove', (e) => { if (drag) move(drag.px + (e.clientX - drag.x) / board.clientWidth, drag.py + (e.clientY - drag.y) / board.clientHeight); });
  piece.addEventListener('pointerup', () => { drag = null; });
  piece.addEventListener('pointercancel', () => { drag = null; });
  piece.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
    if (d) { e.preventDefault(); move(pos.x + d[0], pos.y + d[1]); }
  });
  $('#scale').oninput = place;
  $('#turn').oninput = turn;
  $('#tilt').oninput = turn;
  addEventListener('resize', place);

  document.querySelectorAll('.file input').forEach((input) => input.addEventListener('change', () => {
    const f = input.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f); // yalnız yaddaşda, yükləmə yoxdur
    photo.onload = () => { $('#compose').hidden = false; place(); turn(); URL.revokeObjectURL(url); board.scrollIntoView({ block: 'nearest' }); };
    photo.onerror = () => { URL.revokeObjectURL(url); alert('Bu şəkil açılmadı. Başqa şəkil seç.'); };
    photo.src = url;
    input.value = '';
  }));

  async function compose() {
    const k = Math.min(1, 2400 / Math.max(photo.naturalWidth, photo.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(photo.naturalWidth * k); c.height = Math.round(photo.naturalHeight * k);
    const g = c.getContext('2d');
    g.drawImage(photo, 0, 0, c.width, c.height);
    const shot = await createImageBitmap(await flat.toBlob({ idealAspect: false }));
    const r = c.width / board.clientWidth;
    g.drawImage(shot, piece.offsetLeft * r, piece.offsetTop * r, piece.offsetWidth * r, piece.offsetHeight * r);
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
  }
  window.composeRoom = compose;
  $('#keep').onclick = async () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await compose());
    a.download = `otagim-${which.value}.jpg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  which.onchange = load;
  load();
})();
