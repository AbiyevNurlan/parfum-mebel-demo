// 360° otaq gəzintisi: Poly Haven CC0 panoramaları (tonemapped JPG)
import * as THREE from 'three';

// u,v: panoramada əşyanın yeri (0..1), şəkil üzərində ölçülüb
const ROOMS = {
  lythwood_lounge: { name: 'Qonaq zalı', map: [30, 26], start: .66,
    items: [[.783, .68, 'Qövs divan', '3 200 ₼', 'Açıq parça, yumru forma'], [.46, .564, 'Zolaqlı divan', '1 750 ₼', 'Yumşaq oturacaq, dekor yastıqlar'], [.785, .552, 'Çuqun soba', '980 ₼', 'Künc üçün isti nöqtə']],
    doors: [[.20, .66, 'anniversary_lounge'], [.397, .53, 'wooden_lounge']] },
  anniversary_lounge: { name: 'Salon', map: [88, 26], start: .72,
    items: [[.305, .715, 'Zümrüd kreslo', '890 ₼', 'Tünd yaşıl parça, dərin oturacaq'], [.792, .735, 'Şüşəli jurnal masası', '640 ₼', 'Açıq ağac, alt rəf'], [.845, .575, 'Künc divanı', '2 900 ₼', 'Yaşıl parça, uzun modul'], [.417, .59, 'Güllük komod', '720 ₼', 'Tünd ağac, qapaqlı']],
    doors: [[.035, .56, 'lythwood_lounge'], [.56, .76, 'hotel_room']] },
  wooden_lounge: { name: 'İstirahət', map: [30, 70], start: .47,
    items: [[.455, .622, 'Kaştan künc divanı', '3 450 ₼', 'Qəhvəyi parça, geniş modul'], [.87, .565, 'Bilyard masası', '2 100 ₼', 'Tünd korpus'], [.727, .503, 'Kətan torşer', '260 ₼', 'Ağ abajur, isti işıq']],
    doors: [[.885, .46, 'lythwood_lounge'], [.62, .68, 'hotel_room']] },
  hotel_room: { name: 'Yataq otağı', map: [88, 70], start: .47,
    items: [[.473, .69, 'Zeytun kreslo', '760 ₼', 'Yumşaq parça, alçaq oturacaq'], [.805, .675, 'Geniş çarpayı', '2 600 ₼', 'Yumşaq başlıq, 180×200'], [.305, .69, 'Yazı masası', '690 ₼', 'Tünd səth, künc forması']],
    doors: [[.135, .53, 'wooden_lounge'], [.05, .75, 'anniversary_lounge']] },
};

const $ = (s) => document.querySelector(s);
const canvas = $('#view'), status = $('#status'), card = $('#card');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(85, 1, .1, 100);
const max = renderer.capabilities.maxTextureSize;
const FULL = max >= 8192 && (navigator.deviceMemory || 8) >= 4 ? 8192 : 4096;

const geo = new THREE.SphereGeometry(10, 96, 64);
geo.scale(-1, 1, 1);
const sphere = () => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthTest: false }));
  scene.add(m); return m;
};
let front = sphere(), back = sphere();
back.visible = false;

function texture(bitmap) {
  const t = new THREE.Texture(bitmap);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.flipY = false;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.needsUpdate = true;
  return t;
}
const blobOf = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.blob(); };
// Sürətli önizləmə: kiçik şəklin yuxarı 2/3 hissəsi panoramanın özüdür
async function preview(id) {
  const b = await blobOf(`https://cdn.polyhaven.com/asset_img/thumbs/${id}.png?width=1024`);
  return texture(await createImageBitmap(b, 0, 0, 1024, 512, { imageOrientation: 'flipY' }));
}
async function full(id) {
  const b = await blobOf(`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${id}.jpg`);
  return texture(await createImageBitmap(b, { imageOrientation: 'flipY', resizeWidth: FULL, resizeHeight: FULL / 2, resizeQuality: 'high' }));
}
const drop = (t) => { if (t) { t.image.close?.(); t.dispose(); } };
const setMap = (mesh, t) => { drop(mesh.material.map); mesh.material.map = t; mesh.material.needsUpdate = true; };

let lon = 0, lat = 0, fov = 85, vel = 0, cur = null, busy = false, token = 0;
const tweens = [];
const tween = (ms, fn) => new Promise((done) => { tweens.push({ t0: performance.now(), ms: reduced ? 1 : ms, fn, done }); });
const ease = (x) => (x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const yawOf = (u) => u * 360;
const pitchOf = (v) => (.5 - v) * 180;
const dir = (u, v) => new THREE.Vector3(Math.cos(2 * Math.PI * u) * Math.sin(Math.PI * v), Math.cos(Math.PI * v), Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * v));
const near = (to, from) => from + ((((to - from) % 360) + 540) % 360 - 180);
function fly(u, v, f, ms = 800) {
  const a = lon, b = near(yawOf(u), lon), c = lat, d = pitchOf(v), e = fov;
  return tween(ms, (k) => { lon = a + (b - a) * k; lat = c + (d - c) * k; fov = e + (f - e) * k; });
}

let spots = [], selected = null;
const closeCard = () => { card.classList.remove('on'); selected = null; };
function makeSpots(room) {
  const box = $('#spots'); box.textContent = '';
  const add = (cls, u, v, label, click) => {
    const b = document.createElement('button');
    b.className = cls; b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = label;
    b.onclick = click; box.append(b);
    spots.push({ el: b, p: dir(u, v) });
  };
  spots = [];
  room.items.forEach((it) => add('item', it[0], it[1], it[2], () => {
    selected = it;
    card.querySelector('h2').textContent = it[2];
    card.querySelector('p').textContent = it[4] + ' · demo ad və qiymət';
    card.querySelector('strong').textContent = it[3];
    card.classList.add('on');
  }));
  room.doors.forEach(([u, v, to]) => add('door', u, v, ROOMS[to].name, () => go(to, u, v)));
}

function drawMap() {
  const rooms = Object.entries(ROOMS).map(([id, r]) => `<g data-id="${id}" class="${id === cur ? 'on' : ''}" role="button" tabindex="0" aria-label="${r.name}"><rect x="${r.map[0] - 28}" y="${r.map[1] - 21}" width="56" height="42" rx="6"/><text x="${r.map[0]}" y="${r.map[1] + 17}">${r.name}</text></g>`).join('');
  const [x, y] = ROOMS[cur].map;
  $('#map').innerHTML = `<svg viewBox="0 0 118 96">${rooms}<g transform="translate(${x} ${y - 4})" style="pointer-events:none"><path id="cone" d="M0 0L13 -8A15 15 0 0 1 13 8Z" fill="#fff" opacity=".8"/><circle r="3.5" fill="#fff"/></g></svg>`;
  document.querySelectorAll('#map [data-id]').forEach((g) => {
    g.onclick = () => go(g.dataset.id);
    g.onkeydown = (e) => e.key === 'Enter' && go(g.dataset.id);
  });
  document.querySelectorAll('#bar [data-id]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === cur));
}

async function go(id, u, v) {
  if (busy || id === cur) return;
  busy = true; const mine = ++token; closeCard();
  status.textContent = 'Yüklənir';
  const room = ROOMS[id];
  try {
    // qapıya tərəf uçuş; bu vaxt yeni otağın önizləməsi yüklənir
    const [tex] = await Promise.all([preview(id), u === undefined ? null : fly(u, v, 48, 900)]);
    $('#spots').textContent = ''; spots = [];
    [front, back] = [back, front];
    setMap(front, tex);
    front.visible = true; front.renderOrder = 0; back.renderOrder = 1; front.material.opacity = 1;
    const first = !cur;
    cur = id;
    const oldLon = lon, oldLat = lat;
    // köhnə kadr kameraya nisbətən yerində qalsın deyə fırlanma fərqi kompensasiya olunur
    const newLon = yawOf(room.start);
    back.rotation.y = 0; front.rotation.y = (newLon - oldLon) * Math.PI / 180;
    $('#room').textContent = room.name;
    drawMap();
    if (!first) await tween(800, (k) => { back.material.opacity = 1 - k; fov = 48 + (85 - 48) * k; lat = oldLat * (1 - k); });
    lon = newLon; front.rotation.y = 0; fov = 85;
    back.visible = false; setMap(back, null);
    makeSpots(room);
    busy = false;
    status.textContent = 'Yüksək keyfiyyət yüklənir';
    full(id).then((t) => {
      if (mine !== token) return drop(t);
      setMap(front, t);
      status.textContent = FULL === 8192 ? '8K görüntü' : '4K görüntü';
      setTimeout(() => { if (mine === token) status.textContent = ''; }, 2500);
    }).catch(() => { status.textContent = 'Yüksək keyfiyyət yüklənmədi'; });
  } catch (e) {
    console.error(e); busy = false; status.textContent = 'Otaq yüklənmədi, yenidən toxunun';
  }
}

for (const [id, r] of Object.entries(ROOMS)) {
  const b = document.createElement('button');
  b.className = 'glass'; b.dataset.id = id; b.textContent = r.name; b.onclick = () => go(id);
  $('#bar').append(b);
}
card.querySelector('.x').onclick = closeCard;
$('#near').onclick = () => { const it = selected; if (!it) return; closeCard(); fly(it[0], it[1], 38, 900); };

// barmaqla baxış və iki barmaqla yaxınlaşdırma
const pts = new Map();
let pinch = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); vel = 0; closeCard(); });
canvas.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p || busy) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1];
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) {
    const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) fov = Math.min(95, Math.max(35, fov * pinch / d));
    pinch = d; return;
  }
  const k = fov / innerHeight;
  vel = -dx * k; lon += vel; lat = Math.min(80, Math.max(-80, lat + dy * k));
});
const up = (e) => { pts.delete(e.pointerId); pinch = 0; };
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); fov = Math.min(95, Math.max(35, fov + e.deltaY * .04)); }, { passive: false });
addEventListener('keydown', (e) => {
  const k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key];
  if (k) { lon += k[0]; lat = Math.min(80, Math.max(-80, lat + k[1])); }
  if (e.key === 'Escape') closeCard();
});

// giroskop yalnız istəyə görə (brauzer HTTPS tələb edir)
let gyro = false, last = null;
const gb = $('#gyro');
if (window.DeviceOrientationEvent && isSecureContext && matchMedia('(pointer:coarse)').matches) gb.hidden = false;
gb.onclick = async () => {
  if (!gyro && DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return;
  gyro = !gyro; last = null; gb.setAttribute('aria-pressed', gyro);
};
addEventListener('deviceorientation', (e) => {
  if (!gyro || busy || e.alpha == null) return;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e.beta * Math.PI / 180, e.alpha * Math.PI / 180, -e.gamma * Math.PI / 180, 'YXZ'))
    .multiply(new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2));
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
  const now = [Math.atan2(f.x, -f.z) * 180 / Math.PI, Math.asin(f.y) * 180 / Math.PI];
  if (last) { lon += near(now[0], last[0]) - last[0]; lat = Math.min(80, Math.max(-80, lat + now[1] - last[1])); }
  last = now;
});

const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; };
addEventListener('resize', resize); resize();

const v = new THREE.Vector3(), look = new THREE.Vector3();
renderer.setAnimationLoop((now) => {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const t = tweens[i], k = Math.min(1, Math.max(0, (now - t.t0) / t.ms));
    t.fn(ease(k));
    if (k === 1) { tweens.splice(i, 1); t.done(); }
  }
  if (!pts.size && !busy && Math.abs(vel) > .02) { lon += vel; vel *= .92; }
  camera.fov = fov; camera.updateProjectionMatrix();
  const a = lon * Math.PI / 180, b = lat * Math.PI / 180;
  look.set(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
  camera.lookAt(look);
  renderer.render(scene, camera);
  for (const s of spots) {
    const facing = s.p.dot(look) > .3;
    v.copy(s.p).multiplyScalar(5).project(camera);
    s.el.style.visibility = facing && !busy ? 'visible' : 'hidden';
    s.el.style.transform = `translate3d(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px,0)`;
  }
  $('#cone')?.setAttribute('transform', `rotate(${lon})`);
});

// test və yoxlama üçün
window.tour = { go, look: (u, v2, f = 85) => { lon = yawOf(u); lat = pitchOf(v2); fov = f; vel = 0; }, state: () => ({ cur, busy, lon, lat, fov, status: status.textContent }) };

const start = ROOMS.lythwood_lounge.start;
lon = yawOf(start);
go('lythwood_lounge');
