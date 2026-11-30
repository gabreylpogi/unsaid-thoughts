import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore, collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Keep in sync with the link check in firestore.rules.
const SPOTIFY = /^https:\/\/open\.spotify\.com\/(intl-[a-z-]+\/)?track\/([A-Za-z0-9]{10,30})(\?\S*)?$/;
console.assert(SPOTIFY.test('https://open.spotify.com/track/2LMkwUfqC6S6s6qDVlEuzV?si=x') && !SPOTIFY.test('javascript:alert(1)') && !SPOTIFY.test('https://evil.com/track/abc'), 'spotify link check');
const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 60% 55%)`; };
const ago = t => { const d = (Date.now() - t) / 864e5; return d < 1 ? 'today' : d < 2 ? 'yesterday' : d < 30 ? Math.floor(d) + ' days ago' : new Date(t).toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}); };

const db = getFirestore(initializeApp(firebaseConfig));
const notes = collection(db, 'messages');
let all = [];

const songHtml = m => `<div class="song"><span class="disc" style="--c:${hue(m.title + m.artist)}"></span><span style="min-width:0"><div class="st">${esc(m.title)}</div><div class="sa">${esc(m.artist)}</div></span></div>`;

function render() {
  const q = $('q').value.trim().toLowerCase();
  const list = q ? all.filter(m => String(m.toKey || '').includes(q)) : all;
  const st = $('status'), wall = $('wall');
  if (!list.length) {
    wall.hidden = true; st.hidden = false;
    st.innerHTML = q
      ? `<h2>No notes for “${esc(q)}” yet.</h2><p>Maybe they haven’t written it yet. Or you could write one to someone else.</p><button class="primary" type="button" data-write>Write a note</button>`
      : `<h2>The wall is still empty.</h2><p>Be the first to leave something unsaid.</p><button class="primary" type="button" data-write>Write the first note</button>`;
    return;
  }
  st.hidden = true; wall.hidden = false;
  wall.innerHTML = list.map(m => `<button class="card" type="button" data-id="${esc(m.id)}"><div class="to">To: <b>${esc(m.to)}</b></div><p class="msg">${esc(m.msg)}</p>${songHtml(m)}</button>`).join('');
}

function openNote(id) {
  const m = all.find(x => x.id === id);
  if (!m) return;
  const track = (m.link || '').match(SPOTIFY)?.[2];
  $('viewPanel').innerHTML = `<div class="to">To: <b>${esc(m.to)}</b></div><p class="msg">${esc(m.msg)}</p>`
    + (track ? `<iframe class="player" title="Spotify player" src="https://open.spotify.com/embed/track/${track}" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>` : songHtml(m))
    + `<div class="when">Left ${esc(ago(m.at))}</div><div class="row"><button type="button" data-close>Close</button></div>`;
  $('viewSheet').hidden = false;
}

function openWrite() {
  $('fErr').textContent = '';
  $('writeSheet').hidden = false;
  $('fTo').focus();
}
const closeAll = () => { $('writeSheet').hidden = true; $('viewSheet').hidden = true; $('viewPanel').innerHTML = ''; };

document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-write]')) return openWrite();
  if (t.closest('[data-close]') || t.classList.contains('sheet')) return closeAll();
  const c = t.closest('.card'); if (c) openNote(c.dataset.id);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
$('writeBtn').onclick = openWrite;
$('cancel').onclick = closeAll;
$('q').oninput = render;
$('fMsg').oninput = () => { $('cnt').textContent = $('fMsg').value.length + ' / 500'; };

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const to = $('fTo').value.trim().slice(0, 40), msg = $('fMsg').value.trim().slice(0, 500), title = $('fTitle').value.trim().slice(0, 100), artist = $('fArtist').value.trim().slice(0, 100), link = $('fLink').value.trim();
  if (!to || !msg || !title || !artist) return $('fErr').textContent = 'Please fill in who it’s for, your note, and the song.';
  if (link && !SPOTIFY.test(link)) return $('fErr').textContent = 'That doesn’t look like a Spotify track link (open.spotify.com/track/…).';
  const btn = $('send'); btn.disabled = true; btn.textContent = 'Leaving it…';
  try {
    await addDoc(notes, {to, toKey: to.toLowerCase(), msg, title, artist, link, at: serverTimestamp()});
    $('form').reset(); $('cnt').textContent = '0 / 500'; closeAll();
  } catch {
    $('fErr').textContent = 'That note didn’t send. Try again in a moment.';
  } finally { btn.disabled = false; btn.textContent = 'Leave this note'; }
});

const showStatus = (h, p) => { $('wall').hidden = true; const st = $('status'); st.hidden = false; st.innerHTML = `<h2>${esc(h)}</h2><p>${esc(p)}</p>`; };

const timer = setTimeout(() => showStatus('The notes are taking a while.', 'Check your connection. They’ll appear as soon as they arrive.'), 10000);
// shortcut: loads the newest 300 notes and searches them in the browser; switch to a where('toKey', ...) query if the wall gets much bigger
onSnapshot(query(notes, orderBy('at', 'desc'), limit(300)), snap => {
  clearTimeout(timer);
  all = snap.docs.map(d => { const v = d.data({serverTimestamps: 'estimate'}); return {id: d.id, ...v, at: v.at?.toMillis?.() ?? Date.now()}; });
  render();
}, () => { clearTimeout(timer); showStatus('Couldn’t load the notes.', 'Please reload the page in a moment.'); });
