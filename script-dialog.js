// ── ScriptDialog: download + instructions for the Photoshop export script ──
// The content is static markup in index.html (#script-dialog). This opens and
// closes it, and fills in the script's current version (script-version.js).
// window.ScriptDialog.open() is also used by the "Get the new script" notice.
// In Angular: a dialog component opened from the JobBar.

(function () {
  'use strict';

  const dialog = document.getElementById('script-dialog');
  const versionText = dialog.querySelector('[data-script-version]');

  function open() {
    window.ScriptVersion.latest().then(version => {
      versionText.textContent = version ? 'Version ' + version + '. ' : '';
    });
    dialog.showModal();
  }

  document.getElementById('script-open').addEventListener('click', open);

  dialog.addEventListener('click', e => {
    // Click on the backdrop. The dialog's own padding is also e.target === dialog,
    // so check that the click is outside its box.
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (outside) dialog.close();
      return;
    }
    if (e.target.closest('[data-action="close-script"]')) dialog.close();
  });

  window.ScriptDialog = { open };
})();
