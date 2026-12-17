/* Progressive enhancement: original artwork links remain usable without JS. */
(() => {
  document.querySelectorAll('[data-gdb-issue]').forEach(issue => {
    const pages = [...issue.querySelectorAll('[data-issue-page]')];
    if (!pages.length || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'gdb-reader';
    dialog.setAttribute('aria-label', 'GDB Monthly · November 2026 · Three-page bulletin');
    dialog.innerHTML = '<div class="gdb-reader-top"><strong>GDB MONTHLY · NOVEMBER 2026</strong><button type="button" data-close>Close</button></div><div class="gdb-reader-track" tabindex="0" role="region" aria-label="Bulletin pages. Swipe, scroll sideways, or use the page buttons."></div><div class="gdb-reader-bottom"><p class="gdb-reader-title"></p><div class="gdb-reader-pagination"><button type="button" data-prev aria-label="Previous bulletin page">Previous</button><span class="gdb-reader-status" role="status" aria-live="polite"></span><button type="button" data-next aria-label="Next bulletin page">Next</button></div><a class="gdb-reader-original" target="_blank" rel="noopener">Full-size artwork</a></div>';
    const track = dialog.querySelector('.gdb-reader-track');
    pages.forEach((page, i) => {
      const sheet = document.createElement('figure'); sheet.className = 'gdb-reader-sheet';
      sheet.setAttribute('aria-label', `Page ${i + 1}: ${page.dataset.title}`);
      const img = page.querySelector('img').cloneNode(); img.loading = 'lazy'; sheet.append(img); track.append(sheet);
    });
    document.body.append(dialog);
    const prev = dialog.querySelector('[data-prev]'), next = dialog.querySelector('[data-next]');
    let current = 0, opener, lastTracked = -1;
    const update = i => {
      current = Math.max(0, Math.min(pages.length - 1, i));
      dialog.querySelector('.gdb-reader-status').textContent = `${current + 1} / ${pages.length}`;
      dialog.querySelector('.gdb-reader-title').textContent = pages[current].dataset.title;
      dialog.querySelector('.gdb-reader-original').href = pages[current].href;
      prev.disabled = current === 0; next.disabled = current === pages.length - 1;
      if (dialog.open && lastTracked !== current) {
        lastTracked = current;
        window.dispatchEvent(new CustomEvent('ola:gdb', { detail: { action: 'section_view', id: `bulletin-nov-2026-page-${current + 1}` } }));
      }
    };
    const go = (i, instant = false) => {
      update(i);
      track.scrollTo({left: track.clientWidth * current, behavior: instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    };
    pages.forEach((page, i) => page.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); opener = page; lastTracked = -1; dialog.showModal(); go(i, true);
    }));
    prev.addEventListener('click', () => go(current - 1)); next.addEventListener('click', () => go(current + 1));
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => opener?.focus());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {e.preventDefault(); go(current + (e.key === 'ArrowRight' ? 1 : -1));}
    });
    let frame;
    track.addEventListener('scroll', () => {cancelAnimationFrame(frame); frame = requestAnimationFrame(() => {if (track.clientWidth) update(Math.round(track.scrollLeft / track.clientWidth));});}, {passive:true});
    new ResizeObserver(() => {if (dialog.open) go(current, true);}).observe(track);
    update(0);
  });
})();
