import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { makeServer } from '../src/server.mjs';
import { services } from '../src/content.mjs';

test('the homepage renders a link for every service in each language',async () => {
  for (const [i,locale] of ['pt','en'].entries()) {
    const html = await readFile('dist/'+locale+'/index.html','utf8');
    const catalogue = html.match(/<ul class="catalogue">([\s\S]*?)<\/ul>/)?.[1];
    assert.ok(catalogue);
    for (const pair of services) {
      assert.ok(catalogue.includes('/'+(i?'services':'servicos')+'/'+pair[i][0]+'/'));
    }
    assert.doesNotMatch(html, /expanded = false|services\.map\(/);
  }
});

test('all generated pages resolve local links and supply language alternates',async () => {
  const files = await readdir('dist',{recursive:true});
  const pages = files.filter(path => /^[pe][tn][\\/].*index\.html$/.test(path));
  assert.equal(pages.length,42);
  for (const page of pages) {
    const html = await readFile('dist/'+page,'utf8');
    assert.match(html, /hreflang="pt-PT"/);
    assert.match(html, /hreflang="en"/);
    assert.match(html, /rel="canonical"/);
    assert.doesNotMatch(html, /gmail\.com/);
    for (const [,path] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      await access('dist'+path+(path.endsWith('/')?'index.html':''));
    }
  }
});

test('localized 404, legacy redirect and contact rejection states',async () => {
  const server = makeServer();
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:'+server.address().port;
  const send = (values,origin='http://localhost:4173') => fetch(base+'/api/contact',{
    method:'POST',headers:{Origin:origin},body:new URLSearchParams(values)
  });
  try {
    const missing = await fetch(base+'/en/missing/');
    assert.equal(missing.status,404);
    assert.match(await missing.text(),/<html lang="en">/);
    assert.equal((await fetch(base+'/rll-solutions-portfolio/',{redirect:'manual'})).headers.get('location'),'/pt/projetos/');
    assert.equal((await send({},'https://example.com')).status,403);
    assert.equal((await send({})).status,400);
    if (!process.env.RESEND_API_KEY || !process.env.CONTACT_FROM) {
      const response = await send({name:'Test',email:'test@example.com',message:'Test only - no external delivery',service:'0',privacy:'yes',locale:'en'});
      assert.equal(response.status,503);
      assert.deepEqual(await response.json(),{ok:false});
    }
    let response;
    for (let i=0;i<6;i++) response=await send({});
    assert.equal(response.status,429);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
