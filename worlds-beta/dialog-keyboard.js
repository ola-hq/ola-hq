/* Keep keyboard navigation inside visible modal dialogs. */
(() => {
  'use strict';
  document.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const dialogs = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')]
      .filter(dialog => dialog.getClientRects().length);
    const dialog = dialogs.at(-1);
    if (!dialog) return;
    const controls = [...dialog.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex]')]
      .filter(control => !control.disabled && (control.tabIndex >= 0 || control.tagName === 'SUMMARY') && control.getClientRects().length);
    if (!controls.length) return;
    const first = controls[0], last = controls.at(-1), active = document.activeElement;
    if (!dialog.contains(active) || (event.shiftKey ? active === first : active === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }, true);
})();
