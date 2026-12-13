import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {deepStrictEqual} from 'node:assert/strict';

deepStrictEqual(JSON.parse(readFileSync('wrangler.json','utf8')), {
  name:'nomad-site-preview', main:'dist/worker.mjs', compatibility_date:'2026-12-01',
  workers_dev:true, preview_urls:false, observability:{enabled:false}
});
let page = readFileSync('../index.html','utf8');
function patch(anchor, replacement) {
  if (page.split(anchor).length !== 2) throw Error('Review landing page change: '+anchor);
  page = page.replace(anchor, () => replacement);
}
patch('if (ql && T[ql]) lang = ql;', "if (ql === 'kz') lang = 'kk'; else if (['ru','kk','en'].includes(ql)) lang = ql;");
// Keep analytics events local. Do not count preview visits as real customers.
patch("try { fetch(CONFIG.api + '?' + q, { mode:'no-cors', keepalive:true }); } catch(e){}",
      "window.dispatchEvent(new CustomEvent('nomad:preview', {detail: {ev, lang}}));");
patch('function update() {', 'function update() {\n  ++seq; // Ignore stale availability responses while dates change.');
mkdirSync('dist',{recursive:true});
writeFileSync('dist/worker.mjs','const html = '+JSON.stringify(page)+';\n'+readFileSync('handler.js','utf8'));
