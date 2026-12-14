// Showroom entry: boots the shared viewer with a room module and wires the product UI.
import * as THREE from 'three';
import { Viewer, detectQuality } from './viewer/Viewer.js';
import { rooms, defaultRoom } from './rooms/index.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

async function boot() {
  if (params.get('ui') === '0') document.body.classList.add('no-ui');
  if (!webglAvailable()) { document.body.classList.add('no-webgl'); return; }
  const roomId = params.get('room') && rooms[params.get('room')] ? params.get('room') : defaultRoom;
  const roomModule = rooms[roomId];
  const bar = $('#load-bar');
  const viewer = new Viewer($('#stage'), {
    quality: detectQuality(),
    onProgress: (p) => { bar.style.transform = 'scaleX(' + Math.max(0.04, p).toFixed(3) + ')'; },
  });
  window.__showroom = viewer; // used by automated screenshot tests

  const catalog = await (await fetch('assets/art/catalog.json')).json();
  const products = catalog.products;
  const byId = Object.fromEntries(products.map((p) => [p.id, p]));

  // art textures load on demand; the five shown first are part of the loading screen
  const artLoader = new THREE.TextureLoader();
  const loadingLoader = new THREE.TextureLoader(viewer.manager);
  const artCache = new Map();
  const maxAniso = viewer.renderer.capabilities.getMaxAnisotropy();
  const artTexture = (p, version, loader = artLoader) => {
    const key = p.id + ':' + version;
    if (!artCache.has(key)) {
      artCache.set(key, new Promise((resolve) => {
        loader.load(p.images[version], (t) => {
          t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
          resolve(t);
        }, undefined, () => resolve(null));
      }));
    }
    return artCache.get(key);
  };

  const room = await viewer.loadRoom(roomModule.createRoom);
  const state = {
    version: 'text',
    selected: 'mantel',
    assign: { ...room.defaults },
  };
  const deep = params.get('product');
  if (deep && byId[deep]) state.assign.mantel = deep;

  async function applyArt(slotId, loader) {
    const p = byId[state.assign[slotId]];
    const tex = await artTexture(p, state.version, loader);
    if (tex) { viewer.frames.get(slotId).setArt(tex, p.aspect); viewer.refreshShadows(); }
  }
  await Promise.all(room.slots.map((s) => applyArt(s.id, loadingLoader)));

  // ---------------------------------------------------------------- UI
  const slotSel = $('#slot');
  slotSel.innerHTML = room.slots.map((s) => '<option value="' + s.id + '">' + s.label + '</option>').join('');
  $('#views').innerHTML = Object.entries(room.views).map(([k, v]) => '<button type="button" data-view="' + k + '">' + v.label + '</button>').join('');
  const groups = [...new Set(products.map((p) => p.group))];
  $('#picker').innerHTML = groups.map((g) => '<h3>' + g + '</h3><div class="thumbs">' + products.filter((p) => p.group === g).map((p) =>
    '<button type="button" class="thumb" data-id="' + p.id + '" title="' + p.title + '"><img src="' + p.thumb + '" alt="' + p.title + '" loading="lazy" width="96" height="120"><span>' + p.title + '</span></button>').join('') + '</div>').join('');

  function render() {
    const p = byId[state.assign[state.selected]];
    slotSel.value = state.selected;
    $('#p-title').textContent = p.title;
    $('#p-sub').textContent = p.subtitle;
    $('#p-price').textContent = '$' + p.price;
    const buy = $('#buy');
    buy.href = p.url;
    buy.setAttribute('data-goatcounter-click', 'showroom-buy-' + p.slug);
    document.querySelectorAll('.thumb').forEach((b) => b.classList.toggle('active', b.dataset.id === p.id));
    document.querySelectorAll('[data-version]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.version === state.version)));
    const f = viewer.frames.get(state.selected);
    document.querySelectorAll('[data-finish]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.finish === f.finish)));
    $('#mat').checked = f.withMat;
    viewer.frames.forEach((fr, id) => fr.setSelected(id === state.selected));
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === viewer.currentView));
  }

  function selectSlot(id, fly = true) {
    state.selected = id;
    if (fly) viewer.setView(id);
    render();
  }

  slotSel.addEventListener('change', () => selectSlot(slotSel.value));
  viewer.on('frameclick', (id) => selectSlot(id));
  $('#views').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]'); if (!b) return;
    viewer.setView(b.dataset.view); render();
  });
  $('#picker').addEventListener('click', async (e) => {
    const b = e.target.closest('.thumb'); if (!b) return;
    state.assign[state.selected] = b.dataset.id;
    render();
    if (viewer.currentView !== state.selected) viewer.setView(state.selected);
    await applyArt(state.selected);
    if (matchMedia('(max-width: 760px)').matches) document.body.classList.remove('sheet-open');
  });
  document.querySelectorAll('[data-version]').forEach((b) => b.addEventListener('click', async () => {
    state.version = b.dataset.version; render();
    await Promise.all(room.slots.map((s) => applyArt(s.id)));
  }));
  document.querySelectorAll('[data-finish]').forEach((b) => b.addEventListener('click', () => {
    viewer.frames.get(state.selected).setFinish(b.dataset.finish); viewer.refreshShadows(); render();
  }));
  $('#mat').addEventListener('change', (e) => { viewer.frames.get(state.selected).setMat(e.target.checked); viewer.refreshShadows(); });
  $('#sheet-toggle').addEventListener('click', () => document.body.classList.toggle('sheet-open'));
  // first-person navigation UI: hint, joystick, and the view buttons un-highlight once the visitor walks away
  const coarse = matchMedia('(pointer: coarse)').matches;
  const hint = $('#hint');
  $('#hint-text').textContent = coarse
    ? 'Joystick to walk \u00b7 drag to look \u00b7 tap the floor to move \u00b7 tap a frame to pick it'
    : 'WASD to walk \u00b7 drag to look \u00b7 click the floor to move \u00b7 scroll to step \u00b7 click a frame to pick it';
  try { if (sessionStorage.getItem('showroom-hint') === 'x') hint.classList.add('dismissed'); } catch (err) { /* private mode */ }
  $('#hint-x').addEventListener('click', () => { hint.classList.add('dismissed'); try { sessionStorage.setItem('showroom-hint', 'x'); } catch (err) { /* ignore */ } });
  viewer.nav.bindJoystick($('#joystick'));
  slotSel.addEventListener('change', () => slotSel.blur());
  viewer.on('interact', () => {
    document.body.classList.add('interacted');
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active'));
  });

  const panel = document.querySelector('.panel');
  const updateInset = () => {
    const mobile = matchMedia('(max-width: 760px)').matches;
    if (document.body.classList.contains('no-ui') || (!mobile && document.body.classList.contains('panel-collapsed'))) viewer.setInset(0, 0);
    else if (mobile) {
      const rect = panel.getBoundingClientRect();
      viewer.setInset(0, Math.max(0, innerHeight - rect.top));
    } else {
      viewer.setInset(panel.offsetWidth + 16, 0);
    }
  };
  panel.addEventListener('transitionend', updateInset);
  const collapseBtn = $('#panel-collapse');
  collapseBtn.addEventListener('click', () => {
    const c = document.body.classList.toggle('panel-collapsed');
    collapseBtn.setAttribute('aria-expanded', String(!c));
    collapseBtn.querySelector('span').textContent = c ? 'Show prints' : 'Hide';
    updateInset();
  });
  if (params.get('panel') === 'closed' && !matchMedia('(max-width: 760px)').matches) collapseBtn.click();
  addEventListener('resize', updateInset);
  updateInset();
  render();
  viewer.start();
  requestAnimationFrame(() => {
    document.body.classList.add('ready');
    setTimeout(() => { const l = $('#loader'); if (l) l.remove(); }, 1200);
  });
}

boot().catch((err) => {
  console.error(err);
  document.body.classList.add('failed');
});
