// Learn page: accordion, per-point progress ticks, camera fly-to on click.
import { initScene, setView } from './scene.js';

const canvas = document.getElementById('sim');
const cap = document.getElementById('sim-cap');
const pane = document.getElementById('pane');
const resetBtn = document.getElementById('learn-reset');
const STORE = 'aab-progress-v1';

let sceneReady = false;
try { initScene(canvas, cap); sceneReady = true; }
catch (e) { const card = canvas.closest('.sim-card'); if (card) card.style.display = 'none'; }

function loadProgress() {
  try { return new Set(JSON.parse(localStorage.getItem(STORE) || '[]')); } catch { return new Set(); }
}
function saveProgress(done) {
  try { localStorage.setItem(STORE, JSON.stringify([...done])); } catch {}
}
const done = loadProgress();

function pointKey(btn) {
  const sec = btn.closest('.pane-sec').dataset.sec;
  return sec + ':' + btn.dataset.view;
}
function refreshProg(secEl) {
  const pts = [...secEl.querySelectorAll('.pt')];
  const n = pts.filter(p => p.classList.contains('done')).length;
  secEl.querySelector('[data-prog]').textContent = n + '/' + pts.length;
}

// restore ticks
document.querySelectorAll('.pt').forEach(btn => {
  if (done.has(pointKey(btn))) btn.classList.add('done');
});
document.querySelectorAll('.pane-sec').forEach(refreshProg);

// section accordion
pane.addEventListener('click', ev => {
  const head = ev.target.closest('.sec-head');
  if (head) {
    const sec = head.closest('.pane-sec');
    const open = sec.classList.toggle('open');
    head.setAttribute('aria-expanded', String(open));
    return;
  }
  const btn = ev.target.closest('.pt');
  if (!btn) return;
  const ans = btn.nextElementSibling;
  const show = ans && ans.classList.contains('pt-a') ? ans.classList.toggle('show') : false;
  btn.classList.add('done');
  document.querySelectorAll('.pt.active').forEach(p => p.classList.remove('active'));
  if (show) btn.classList.add('active');
  done.add(pointKey(btn)); saveProgress(done);
  refreshProg(btn.closest('.pane-sec'));
  if (sceneReady) setView(btn.dataset.view, cap);
});

resetBtn.addEventListener('click', () => {
  done.clear(); saveProgress(done);
  document.querySelectorAll('.pt').forEach(p => p.classList.remove('done', 'active'));
  document.querySelectorAll('.pt-a.show').forEach(a => a.classList.remove('show'));
  document.querySelectorAll('.pane-sec').forEach(refreshProg);
  if (sceneReady) setView('site', cap);
});
