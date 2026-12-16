// ── ScriptVersion: which Photoshop export script is current ──
// The script on the site (photoshop/export-options.psjs) is the one source of
// truth: its `const SCRIPT_VERSION = '1.0.0';` line is read here, so a new
// version only has to be bumped in that one file. Each .opt records the
// version that made it (opt-import.js → scriptVersion), and proof-page.js
// compares the two after loading an .opt. script-dialog.js shows the version
// next to the download button.
//
// If the script can't be fetched, latest() gives '' and nothing is flagged.
//
// In Angular: a small service (the version could come from the build instead).

(function () {
  'use strict';

  const URL = 'photoshop/export-options.psjs';
  const LINE = /const SCRIPT_VERSION = '([\d.]+)'/;

  let request = null;   // fetched once per page load

  function latest() {
    if (!request) {
      request = fetch(URL, { cache: 'no-cache' })
        .then(res => (res.ok ? res.text() : ''))
        .then(text => (LINE.exec(text) || [])[1] || '')
        .catch(() => '');
    }
    return request;
  }

  // '1.2.0' vs '1.10.0' → negative, 0 or positive
  function compare(a, b) {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff) return diff;
    }
    return 0;
  }

  // No version in the file = made before versions = outdated
  function isOutdated(version, current) {
    if (!current) return false;
    if (!version) return true;
    return compare(version, current) < 0;
  }

  window.ScriptVersion = { url: URL, latest, compare, isOutdated };
})();
