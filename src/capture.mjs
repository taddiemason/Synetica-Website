// Optional QA dependency: npm install --no-save --package-lock=false playwright
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
const sizes=[[1920,1080],[2560,1440],[1440,900],[1366,768],[1024,768],
    [768,1024],[430,932],[390,844],[375,667]];
const mime={html:'text/html',js:'text/javascript',css:'text/css',glb:'model/gltf-binary',
    png:'image/png',webp:'image/webp',woff2:'font/woff2',ico:'image/x-icon'};
const csp=readFileSync('_headers','utf8').match(/Content-Security-Policy: (.*)/)[1];
const failures=[];
try {
    for (const version of ['before','after']) {
        const dir='docs/screens/'+version;
        mkdirSync(dir,{recursive:true});
        const page=await browser.newPage();
        page.on('pageerror',err=>failures.push(err.message));
        page.on('console',msg=>{if(msg.type()==='error') failures.push(msg.text())});
        await page.route('**/*',async route=>{
            const url=new URL(route.request().url());
            if(url.origin!=='https://preview.invalid'||route.request().method()!=='GET')return route.abort();
            const path=decodeURIComponent(url.pathname.slice(1))||'index.html';
            if(path.includes('..')) return route.abort();
            try {
                const body=version==='before'
                    ?execFileSync('git',['show','de2f3f4:'+path],{maxBuffer:10000000})
                    :readFileSync('dist/public/'+path);
                await route.fulfill({body,contentType:mime[path.split('.').pop()],
                    headers:{'content-security-policy':csp}});
            } catch {
                failures.push(path);
                await route.abort();
            }
        });
        for (const [width,height] of sizes) {
            await page.setViewportSize({width,height});
            for(const file of ['index','404']){
                await page.goto('https://preview.invalid/'+file+'.html',{waitUntil:'networkidle'});
                await page.evaluate(async()=>{
                    await document.fonts.ready;
                    await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}));
                });
                const base=dir+'/'+file+'-'+width+'x'+height;
                if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))failures.push(base+' overflow');
                await page.screenshot({path:base+'.png'});
                await page.screenshot({path:base+'-full.png',fullPage:true});
                if(version==='after' && file==='index'){
                    if(width<=900)await page.click('.menu');
                    await page.click('nav a[href="#it"]');
                    await page.locator('summary').first().click();
                    assert.ok(await page.locator('details').first().evaluate(el=>el.open));
                }
            }
        }
        await page.close();
    }
} finally {await browser.close()}
assert.deepEqual(failures,[]);
