// Synced lyrics: highlights the current line and keeps it in view.
//   <div class="ui-lyrics" id="lyrics"></div>
//   import {mountLyrics, parseLrc} from '/ui/js/lyrics.js';
//   const ly = mountLyrics(el, parseLrc(lrcText), {onSeek: t => { audio.currentTime = t; }});
//   audio.addEventListener('timeupdate', () => ly.update(audio.currentTime));
// Lines are buttons (click to seek). Text is set with textContent. Plain lyrics: mountLyrics(el, text).

/** Parses LRC ("[mm:ss.xx] words") into [{time, text}], sorted. Lines without a time are dropped. */
export function parseLrc(src) {
  const out = [];
  for (const line of String(src).split(/\r?\n/)) {
    const stamps = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    if (!stamps.length) continue;
    const text = line.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of stamps) out.push({time: Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0), text});
  }
  return out.sort((a, b) => a.time - b.time);
}

export function mountLyrics(el, lines, {onSeek} = {}) {
  const doc = el.ownerDocument;
  el.replaceChildren();
  if (typeof lines === 'string') {
    el.dataset.plain = '';
    const p = doc.createElement('p'); p.textContent = lines; el.append(p);
    return {update() {}, destroy() { el.replaceChildren(); }};
  }
  delete el.dataset.plain;
  const nodes = lines.map(l => {
    const b = doc.createElement('button');
    b.type = 'button'; b.textContent = l.text || '♪';
    b.addEventListener('click', () => onSeek?.(l.time));
    el.append(b); return b;
  });
  let current = -1;
  return {
    /** Highlights the line at time t (seconds). Pass force after the view was hidden, to scroll it again. */
    update(t, force = false) {
      let i = -1;
      for (let k = 0; k < lines.length && lines[k].time <= t + 0.05; k++) i = k;
      if (i === current && !force) return;
      current = i;
      nodes.forEach((n, k) => {
        if (k === i) n.setAttribute('aria-current', 'true'); else n.removeAttribute('aria-current');
        n.toggleAttribute('data-past', k < i);
      });
      const node = nodes[i];
      if (node) {
        const box = el.closest('.ui-player-panel, .ui-aside, [data-ui-lyrics-scroll]') || el.parentElement;
        const top = box.scrollTop + node.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight * 0.35;
        box.scrollTo({top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      }
    },
    destroy() { el.replaceChildren(); },
  };
}
