/* JARVIS — Mind: notes, links and studio briefs folded into the one page. */
'use strict';
(() => {
  if (window.__jarvisMind) return;
  window.__jarvisMind = true;

  const KEY_NOTES = 'jarvis.notes.v1';
  const KEY_LINKS = 'jarvis.links.v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const load = () => { try { return JSON.parse(localStorage.getItem('jarvis.v1')) || {}; } catch { return {}; } };
  const settings = () => load().settings || {};
  const save = () => { try { window.dispatchEvent(new CustomEvent('jarvis-saved')); } catch {} };

  const css = `
  .mind-wrap{position:fixed;inset:0;z-index:26;display:none}
  .mind-wrap.open{display:block}
  .mind-back{position:absolute;inset:0;background:#020812cc;backdrop-filter:blur(4px)}
  .mind{position:absolute;inset:0;display:flex;flex-direction:column;background:linear-gradient(180deg,#041322f2,#020812fa);border:0;color:var(--white);padding:max(14px,env(safe-area-inset-top)) 18px max(14px,env(safe-area-inset-bottom));overflow:hidden}
  .mind-head{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding-bottom:10px}
  .mind-head h2{margin:0;font-weight:300;font-size:26px;letter-spacing:.22em;color:var(--white)}
  .mind-body{flex:1;overflow-y:auto;display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));padding:14px 2px 4px;align-content:start}
  .mind-card{border:1px solid var(--line);border-radius:3px;background:#06182acc;padding:14px;display:flex;flex-direction:column;gap:10px;min-width:0}
  .mind-card h3{margin:0;font-size:14px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:var(--ice);border-bottom:1px solid var(--line);padding-bottom:6px}
  .mind-card form{display:flex;gap:6px;flex-wrap:wrap}
  .mind-card input[type=text],.mind-card input[type=url],.mind-card input[type=search],.mind-card textarea{flex:1;min-width:0;background:#020812;border:1px solid var(--line);color:var(--white);padding:9px 10px;font:inherit;border-radius:2px}
  .mind-card textarea{resize:vertical;min-height:150px;font-size:14px;line-height:1.5}
  .mind-card button{font-size:13px;padding:5px 12px}
  .mind-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:34vh;overflow-y:auto}
  .mind-list li{display:flex;align-items:flex-start;gap:8px;border:1px solid var(--line);border-radius:2px;padding:7px 9px;background:#7fe9ff05;font-size:14px;line-height:1.4;word-break:break-word}
  .mind-list li .grow{flex:1;min-width:0}
  .mind-list a{color:var(--white);text-decoration:none;border-bottom:1px solid #7fe9ff33}
  .mind-list a:hover{color:var(--ice)}
  .mind-list .x{border:0;background:none;color:var(--soft);font-size:16px;padding:0 2px;cursor:pointer}
  .mind-list .x:hover{color:var(--alert)}
  .mind-empty{color:var(--soft);font-size:14px}
  .mind-drop{display:flex;align-items:center;justify-content:center;height:86px;border:1px dashed #7fe9ff44;border-radius:3px;color:var(--soft);font-size:13px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;overflow:hidden}
  .mind-drop input{display:none}
  .mind-drop img{width:100%;height:100%;object-fit:cover}
  .mind-hint{color:var(--soft);font-size:12px;min-height:1em}
  @media (max-width:760px){.mind-body{grid-template-columns:1fr}.mind-card{max-height:none}}
  `;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'mind-wrap';
  wrap.innerHTML = `
  <div class="mind-back" aria-hidden="true"></div>
  <div class="mind" role="dialog" aria-modal="true" aria-label="Mind">
    <div class="mind-head">
      <h2>MIND</h2>
      <button type="button" class="mind-close">Close</button>
    </div>
    <div class="mind-body">
      <section class="mind-card">
        <h3>Recall</h3>
        <form class="note-form">
          <input type="text" class="note-input" placeholder="One thing worth keeping" maxlength="500" required>
          <button type="submit">Keep</button>
        </form>
        <input type="search" class="note-filter" placeholder="Search notes">
        <ul class="mind-list note-list"></ul>
        <p class="mind-empty note-empty" hidden>Nothing kept yet.</p>
      </section>
      <section class="mind-card">
        <h3>Links</h3>
        <form class="link-form">
          <input type="text" class="link-label" placeholder="Label" maxlength="80" required>
          <input type="url" class="link-url" placeholder="https://…" required>
          <button type="submit">Add</button>
        </form>
        <ul class="mind-list link-list"></ul>
        <p class="mind-empty link-empty" hidden>No links yet.</p>
      </section>
      <section class="mind-card">
        <h3>Create</h3>
        <label class="mind-drop">
          <input type="file" class="brief-photo" accept="image/*">
          <span class="drop-hint">Product photo in, brief out</span>
          <img class="brief-preview" alt="" hidden>
        </label>
        <textarea class="brief-text" placeholder="Brief appears here"></textarea>
        <div class="mind-hint">
          <button type="button" class="brief-copy">Copy</button>
          <span class="copy-hint"></span>
        </div>
      </section>
    </div>
  </div>`;
  document.body.appendChild(wrap);

  const $ = s => wrap.querySelector(s);
  const open = () => { wrap.classList.add('open'); $('.note-input').focus(); };
  const close = () => wrap.classList.remove('open');
  wrap.querySelector('.mind-close').addEventListener('click', close);
  wrap.querySelector('.mind-back').addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && wrap.classList.contains('open')) close(); });

  const menu = document.getElementById('menu');
  if (menu) {
    const row = document.createElement('button');
    row.type = 'button';
    row.id = 'btnMind';
    row.className = 'mrow';
    row.textContent = 'Mind';
    const before = document.getElementById('btnSettings');
    if (before) menu.insertBefore(row, before); else menu.appendChild(row);
    row.addEventListener('click', () => {
      if (typeof closeSheets === 'function') closeSheets();
      open();
    });
  }

  const notes = () => read(KEY_NOTES);
  const links = () => read(KEY_LINKS);

  let noteFilter = '';
  const renderNotes = () => {
    const q = noteFilter.toLowerCase();
    const list = notes().filter(n => String(n.text || n).toLowerCase().includes(q));
    const ul = $('.note-list');
    ul.innerHTML = list.map(n => `<li><span class="grow">${esc(n.text || n)}</span><button type="button" class="x" data-note="${esc(n.id || '')}" aria-label="Forget note">×</button></li>`).join('');
    $('.note-empty').hidden = list.length > 0;
  };
  $('.note-form').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('.note-input');
    const text = input.value.trim();
    if (!text) return;
    const list = notes();
    list.unshift({ id: Date.now() + '-' + Math.random().toString(36).slice(2), text, at: Date.now() });
    write(KEY_NOTES, list);
    input.value = '';
    renderNotes();
  });
  $('.note-filter').addEventListener('input', e => { noteFilter = e.target.value; renderNotes(); });
  $('.note-list').addEventListener('click', e => {
    const b = e.target.closest('[data-note]');
    if (!b) return;
    write(KEY_NOTES, notes().filter(n => String(n.id) !== b.dataset.note));
    renderNotes();
  });

  const renderLinks = () => {
    const list = links();
    $('.link-list').innerHTML = list.map(l => `<li><span class="grow"><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label || l.url)}</a></span><button type="button" class="x" data-link="${esc(l.url)}" aria-label="Remove link">×</button></li>`).join('');
    $('.link-empty').hidden = list.length > 0;
  };
  $('.link-form').addEventListener('submit', e => {
    e.preventDefault();
    const label = $('.link-label');
    const url = $('.link-url');
    let u = url.value.trim();
    if (!u) return;
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    const list = links();
    list.unshift({ label: label.value.trim() || u, url: u, at: Date.now() });
    write(KEY_LINKS, list);
    label.value = ''; url.value = '';
    renderLinks();
  });
  $('.link-list').addEventListener('click', e => {
    const b = e.target.closest('[data-link]');
    if (!b) return;
    write(KEY_LINKS, links().filter(l => l.url !== b.dataset.link));
    renderLinks();
  });

  const makeBrief = name => `JARVIS — studio brief
Product: ${name || 'new product'}
Format: 9:16 vertical · 8 seconds · handheld POV
Hook (0–2s): first-person unbox, hands enter frame, natural window light
(2–5s): product reveal, slow tilt, one concrete benefit shown, not claimed
(5–8s): close-up detail + price/offer card
Tone: calm, premium, no hard-sell
Sound: soft room tone, one tactile hit on reveal
Captions: English, 2 lines max`;
  $('.brief-photo').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const img = $('.brief-preview');
    img.src = URL.createObjectURL(f);
    img.hidden = false;
    $('.drop-hint').hidden = true;
    $('.brief-text').value = makeBrief(f.name);
    $('.copy-hint').textContent = 'brief drafted';
    setTimeout(() => { $('.copy-hint').textContent = ''; }, 2000);
  });
  $('.brief-copy').addEventListener('click', async () => {
    const t = $('.brief-text');
    try { await navigator.clipboard.writeText(t.value); $('.copy-hint').textContent = 'copied'; }
    catch { t.select(); $('.copy-hint').textContent = 'select and copy'; }
    setTimeout(() => { $('.copy-hint').textContent = ''; }, 2200);
  });

  renderNotes();
  renderLinks();

  window.jarvisMind = { open, close, settings, save, load };
})();
