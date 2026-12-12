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
patch('</head>', `<meta name="robots" content="noindex,nofollow">
<style>
.bar .cabinet{display:grid;place-items:center;width:44px;height:44px;flex:none;border-radius:50%;color:#0d0d0c;background:#a8834b}
.bar .cabinet:hover{background:#c7a45b}
.bar .cabinet:focus-visible{outline:2px solid #fff;outline-offset:4px}
</style></head>`);
patch('    </nav>\n  </div>\n  <div class="wrap crest">', `      <a class="cabinet" href="/app/" aria-label="Личный кабинет">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="7.5" r="3.75"/><path d="M4.5 20c.6-4 3.1-6 7.5-6s6.9 2 7.5 6"/>
        </svg>
      </a>
    </nav>
  </div>
  <div class="wrap crest">`);
patch('if (ql && T[ql]) lang = ql;', "if (ql === 'kz') lang = 'kk'; else if (['ru','kk','en'].includes(ql)) lang = ql;");
patch('document.documentElement.lang = lang;', `document.documentElement.lang = lang;
  const cabinet = document.querySelector('.cabinet');
  cabinet.title = ({ru:'Личный кабинет',kk:'Жеке кабинет',en:'My account'})[lang];
  cabinet.setAttribute('aria-label', cabinet.title);`);
// Keep analytics events local. Do not count preview visits as real customers.
patch("try { fetch(CONFIG.api + '?' + q, { mode:'no-cors', keepalive:true }); } catch(e){}",
      "window.dispatchEvent(new CustomEvent('nomad:preview', {detail: {ev, lang}}));");
patch('function update() {', 'function update() {\n  ++seq; // Ignore stale availability responses while dates change.');
mkdirSync('dist',{recursive:true});
writeFileSync('dist/worker.mjs','const html = '+JSON.stringify(page)+';\n'+readFileSync('handler.js','utf8'));
