import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker from './dist/worker.mjs';

const site='nomad-site-preview.r-zharkov.workers.dev';
const app='https://nomad-app-preview.r-zharkov.workers.dev';
const get=(path,method='GET',host=site)=>worker.fetch(new Request('https://'+host+path,{method}));
test('only the preview hostname and read methods',async()=>{
  assert.equal(get('/','GET','nomad-hotel.kz').status,403);
  for(const path of ['/','/app/','/api/health']) {
    for(const method of ['POST','PUT','DELETE','PATCH']) assert.equal(get(path,method).status,405);
    assert.equal(await get(path,'HEAD').text(),'');
  }
});
test('exact app and health redirects, no query transfer or fallback',()=>{
  for(const path of ['/app','/app/','/api/health']){
    const result=get(path+'?next=https://example.invalid/');
    assert.equal(result.status,302);
    assert.equal(result.headers.get('location'),app+(path==='/app'?'/app/':path));
  }
  for(const path of ['/apple','/app/other','/api','/api/health/','/api/bookings','/api/files','/app%2F','/.git/config','/CNAME','/_nomad/build.mjs'])
    assert.equal(get(path).status,404);
});
test('preserve photos, language, map, links and public availability only',async()=>{
  const response=get('/?lang=kk');
  assert.equal(response.status,200);
  assert.match(response.headers.get('x-robots-tag'),/noindex/);
  const html=await response.text();
  const src=readFileSync('../index.html','utf8');
  const images=s=>s.match(/data:image[^"' ]{256,}/g);
  assert.ok(images(src)?.length);
  assert.deepEqual(images(html),images(src));
  assert.equal(html.match(/class="cabinet"/g)?.length,1);
  assert.equal(html.match(/fetch\(CONFIG\.api/g)?.length,1);
  for(const text of ['?action=avail&in=','https://wa.me/','https://maps.google.com/',"get('lang')",'nomad:preview']) assert.ok(html.includes(text));
});
