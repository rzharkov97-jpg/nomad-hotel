import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const base='http://127.0.0.1:8787';
const app='https://nomad-app-preview.r-zharkov.workers.dev/app/';
const browser=await chromium.launch({channel:'chrome',headless:true});
mkdirSync('screens',{recursive:true});
try {
  for(const width of [390,1440]){
    const p=await browser.newPage({viewport:{width,height:width===390?844:1000},locale:'ru-RU'});
    p.setDefaultTimeout(9000);
    const errors=[],bad=[],visits=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{window.events=[];window.addEventListener('nomad:preview',e=>window.events.push(e.detail.ev))});
    let available={STD:true,LUX:false};
    await p.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin===base) return route.continue();
      if(u.hostname==='script.google.com' && u.searchParams.get('action')==='avail'){
        visits.push([u.searchParams.get('in'),u.searchParams.get('out')]);
        return route.fulfill({json:{ok:true,free:available},headers:{'Access-Control-Allow-Origin':'*'}});
      }
      if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com')return route.continue();
      if(u.hostname==='maps.google.com')return route.fulfill({body:'',contentType:'text/html'});
      if(u.hostname===new URL(app).hostname) return route.fulfill({body:'Preview',contentType:'text/plain'});
      bad.push(u.hostname);
      return route.abort();
    });
    for(const [lang,label] of [['ru','Личный кабинет'],['kk','Жеке кабинет'],['en','My account'],['kz','Жеке кабинет']]){
      await p.goto(base+'/?lang='+lang,{waitUntil:'domcontentloaded'});
      await p.waitForSelector('.res[data-type="STD"][data-s="free"]');
      assert.equal(await p.locator('html').getAttribute('lang'),lang==='kz'?'kk':lang);
      assert.equal(await p.getByRole('link',{name:label,exact:true}).getAttribute('href'),'/app/');
      assert.equal(await p.locator('.res[data-type="LUX"]').getAttribute('data-s'),'busy');
      assert.match(await p.locator('#book').getAttribute('href'),/^https:\/\/wa\.me\//);
      assert.ok(await p.evaluate(()=>window.events.includes('view')&&window.events.includes('avail')));
      await p.evaluate(()=>document.fonts.ready);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.ok(await p.locator('.cabinet').evaluate(el=>{const r=el.getBoundingClientRect();return r.width>=44&&r.right<=innerWidth&&r.left>=el.previousElementSibling.previousElementSibling.getBoundingClientRect().right}));
      if(lang==='ru')await p.screenshot({path:'screens/'+width+'.png'});
    }
    await p.locator('[data-lang="en"]').click();
    assert.equal(await p.locator('.cabinet').getAttribute('aria-label'),'My account');
    available={STD:false,LUX:true};
    await p.locator('#out').fill(await p.locator('#out').evaluate(e=>new Date(e.valueAsNumber+86400000).toISOString().slice(0,10)));
    await p.waitForSelector('.res[data-type="LUX"][data-s="free"]');
    assert.equal(await p.locator('.res[data-type="STD"]').getAttribute('data-s'),'busy');
    assert.ok(visits.length>=5&&visits.every(([a,b])=>a&&b&&a<b));
    await p.locator('.cabinet').click();
    await p.waitForURL(app);
    assert.deepEqual(bad,[]);
    assert.deepEqual(errors,[]);
    console.log(width,'RU KZ EN / availability / WhatsApp link / cabinet passed');
    await p.close();
  }
} finally {await browser.close()}
