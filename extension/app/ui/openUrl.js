'use strict';
/** Open a link in the person's own browser or email program. CEP's call takes http, https, file and mailto
 *  (lib/CSInterface.js, openURLInDefaultBrowser). False when it was refused; true never means that a page was read. */
module.exports = function openUrl(url) {
  try {
    const u = window.cep && window.cep.util;
    if (u && u.openURLInDefaultBrowser) { const r = u.openURLInDefaultBrowser(url); return !(r && r.err); }
    window.open(url, '_blank', 'noopener');
    return true;
  } catch (e) { return false; }
};
