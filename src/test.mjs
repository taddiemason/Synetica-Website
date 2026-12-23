import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import worker from '../worker.js';
import {network} from "./network.js";

const post = fields => new Request('https://example.invalid/api/contact', {
    method:'POST',body:new URLSearchParams(fields)
});
const input = {name:'<Tester>',email:'qa@example.invalid',message:'Test only'};
test('contact validation, method restriction and honeypot',async()=>{
    const env={};
    assert.equal((await worker.fetch(new Request(post({}).url),env)).status,405);
    assert.equal((await worker.fetch(post({}),env)).status,400);
    assert.equal((await worker.fetch(post({_hp:'trap'}),env)).status,200);
});
test('contact awaits mock delivery and escapes markup',async()=>{
    const sent=[];
    const response=await worker.fetch(post(input),{
        EMAIL_FROM:'sender@example.invalid',CONTACT_TO:'target@example.invalid',
        EMAIL:{send:async m=>{sent.push(m)}}
    });
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{success:true});
    assert.equal(sent.length,1);
    assert.equal(sent[0].replyTo,input.email);
    assert.match(sent[0].html,/&lt;Tester&gt;/);
});
test('no success when delivery fails',async()=>{
    const response=await worker.fetch(post(input),{});
    assert.equal(response.status,500);
    assert.equal((await response.json()).success,false);
});
test('published pages, references, redirects, and source isolation',()=>{
    const root='dist/public';
    for(const page of ['/index.html','/404.html','/terms.html','/privacy.html','/daily-6.html','/shlob.html','/it-services.html']){
        const html=readFileSync(root+page,'utf8');
        for(const [,url] of html.matchAll(/(?:href|src|srcset)="([^"?]+)/g)){
            if(url.startsWith('/')) {
                const path=url.split('#')[0];
                assert.ok(existsSync(root+path) || existsSync(root+path+'.html'),url);
            }
            if(url.startsWith('#')) assert.ok(html.includes('id="'+url.slice(1)+'"'),url);
        }
    }
    const html=readFileSync(root+'/index.html','utf8');
    for (const [,id] of readFileSync(root+'/_redirects','utf8').matchAll(/\/#(\S+)/g))
        assert.ok(html.includes('id="'+id+'"'));
    for(const path of readdirSync(root,{recursive:true}))
        assert.doesNotMatch(path,/^(lib|src|blender|worker|node_modules|\.git)|\.(toml|py|blend|map)$/);
});
test('Three loads each independent rotor, processor and emissive material',async()=>{
    const file=readFileSync('dist/public/models/core.glb');
    const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
    for(const prefix of ['Processor','Rotor0','Rotor1','Rotor2']){
        assert.ok(scene.children.some(o=>o.name.startsWith(prefix)&&o.material.emissive.getHex()));
    }
});
test('service network exposes six projected targets and selects a service',()=>{
    const items=Array.from({length:6},()=>({open:false,querySelector:()=>({focus(){}}),scrollIntoView(){}}));
    global.document={querySelectorAll:selector=>{
        assert.equal(selector,'#it details[name=service]');
        return items;
    }};
    const graph=network();
    let target;
    graph.draw({render(scene,camera){
        camera.updateMatrixWorld();
        scene.updateMatrixWorld();
        const group=scene.children.find(o=>o.isGroup);
        assert.equal(group.children.length,18);
        const orb=group.children[0];
        target=orb.getWorldPosition(orb.position.clone()).project(camera);
    }},0,0,0);
    graph.select({clientX:target.x+1,clientY:1-target.y,currentTarget:{
        getBoundingClientRect:()=>({left:0,top:0,width:2,height:2})
    }});
    assert.equal(items[0].open,true);
    delete global.document;
});

import {Box3} from 'three';
import {runInNewContext} from 'node:vm';

test('map links to each dedicated page and keeps the chip outside its hidden region',()=>{
    const html=readFileSync('dist/public/index.html','utf8');
    const map=html.split('id="product-map"')[1].split('</div>')[0];
    assert.deepEqual([...map.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]),['/daily-6','/shlob','/it-services']);
    assert.ok(!map.includes('id="stack"'));
    assert.match(html,/id="stack" tabindex="0"/);
    assert.doesNotMatch(html,/View in 3D/);
});

test('rotation works immediately, across map toggles and with no WebGL',()=>{
    const script=readFileSync('dist/public/script.js','utf8');
    const poster={};
    const stack={querySelector:()=>poster,setPointerCapture(){}};
    const directory={setAttribute(){},focus(){},click(){this.onclick()}};
    const map={hidden:true,querySelector:()=>directory};
    const reset={};
    const elements={'#directory':directory,'#product-map':map,'#reset-view':reset};
    runInNewContext(script.slice(script.indexOf('if(stack)')),{
        stack,document:{querySelector:q=>elements[q] || {}},navigator:{connection:{saveData:true}},Image:class {}
    });
    const key=key=>stack.onkeydown({key,preventDefault(){}});
    key('ArrowLeft');
    assert.equal(poster.src,'/images/angles/23.webp');
    directory.click();
    assert.equal(map.hidden,false);
    stack.onpointerdown({pointerId:1,isPrimary:true,button:0,clientX:100,clientY:10});
    stack.onpointermove({pointerId:1,clientX:56,clientY:10});
    assert.equal(poster.src,'/images/angles/1.webp');
    map.onkeydown({key:'Escape'});
    assert.equal(map.hidden,true);
    assert.equal(poster.src,'/images/angles/1.webp');
    reset.onclick();
    assert.equal(poster.src,'/images/angles/0.webp');
    for(let i=0;i<24;i++) assert.ok(existsSync('dist/public/images/angles/'+i+'.webp'));
});

test('SHLOB leads with playoffs and ships the new artwork', () => {
    const html = readFileSync('dist/public/index.html', 'utf8');
    const section = html.split('id="shlob"')[1].split('</section>')[0];
    const links = [...section.matchAll(/href="https:\/\/shlobsports\.com(\/[^"]*)"/g)].map(match => match[1]);
    assert.deepEqual(links, ['/playoffs', '/', '/regular-season', '/best-puck']);
    for (const name of ['shlob-crest.png', 'shlob-playoffs.webp']) {
        assert.ok(html.includes('/images/' + name));
        assert.ok(existsSync('dist/public/images/' + name));
    }
    assert.ok(html.split('id="product-map"')[1].split('</div>')[0].includes('/images/shlob-crest.png'));
});

test('publisher notices, policies and contact disclosure ship together', () => {
    for (const file of ['index', '404', 'terms', 'privacy']) {
        const html=readFileSync('dist/public/'+file+'.html','utf8');
        assert.match(html,/© 2026 Synetica Ltd/);
        assert.match(html,/Daily 6™/);
        assert.match(html,/National Hockey League/);
        assert.match(html,/href="\/privacy"/);
        assert.match(html,/href="\/terms"/);
        assert.doesNotMatch(html,/®/);
    }
    assert.match(readFileSync('dist/public/index.html','utf8'),/<form[^>]*>[\s\S]*?form-privacy[\s\S]*?<\/form>/);
});

test('each detail page has a canonical route, one heading and valid contact topics',()=>{
    const home=readFileSync('dist/public/index.html','utf8');
    for(const slug of ['daily-6','shlob','it-services']){
        const page=readFileSync('dist/public/'+slug+'.html','utf8');
        assert.ok(home.includes('href="/'+slug+'"'));
        assert.ok(page.includes('rel="canonical" href="https://synetica.us/'+slug+'"'));
        assert.equal(page.match(/<h1>/g)?.length,1);
        assert.ok(page.includes('href="/'+slug+'" aria-current="page"'));
        const links=[...page.matchAll(/href="(\/\?topic=[^"]+#contact)"/g)];
        assert.ok(links.length>=3);
        for(const [,url] of links){
            const topic=new URL(url,'https://synetica.us').searchParams.get('topic');
            assert.ok(home.includes('<option>'+topic+'</option>'),topic);
        }
    }
});
test('contact topic reaches mock email with the original message',async()=>{
    const sent=[];
    const response=await worker.fetch(post({...input,topic:'Managed IT'}),{
        EMAIL_FROM:'sender@example.invalid',CONTACT_TO:'target@example.invalid',
        EMAIL:{send:async message=>sent.push(message)}
    });
    assert.equal(response.status,200);
    assert.match(sent[0].text,/Managed IT[\s\S]+Test only/);
});
test('interactive stack has three independently movable layers and a poster',async()=>{
    const file=readFileSync('dist/public/models/stack.glb');
    const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(file).buffer,'');
    const parts=['Base','Board','Crown'].map(name=>scene.children.filter(o=>o.name.startsWith(name)));
    assert.ok(parts.every(layer=>layer.length));
    const boxes=parts.map(layer=>layer.reduce((box,o)=>box.expandByObject(o),new Box3()));
    assert.ok(boxes[0].max.y<boxes[1].min.y && boxes[1].max.y<boxes[2].min.y);
    assert.ok(existsSync('dist/public/images/stack.webp'));
});
