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
    global.document={querySelectorAll:()=>items};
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

import {productMark} from './mark.js';
import {Box3,Texture,Vector3} from 'three';
test('3D product faces and rotating hub align with the original SVG links',async()=>{
    const file=readFileSync('dist/public/models/core.glb');
    const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
    const {group,animate}=productMark(scene,new Texture(),new Texture());
    const html=readFileSync('dist/public/index.html','utf8');
    const mark=html.slice(html.indexOf('<svg class="mark"'),html.indexOf('</svg>'));
    const links=[...mark.matchAll(/<a href="#([^"]+)"[^>]*>\s*<circle [^>]*cx="(\d+)" cy="(\d+)" r="(\d+)"/g)];
    assert.deepEqual(links.map(m=>m[1]),['daily-6','shlob','it']);
    const nodes=group.children.filter(o=>o.isGroup);
    for (let i=0;i<3;i++) {
        animate(1,.5,0,0,i);
        const [,,cx,cy,r]=links[i];
        const node=nodes.find(o=>o.position.x===cx-280 && o.position.y===360-cy);
        assert.ok(node.scale.x>1.03);
        const box=new Box3().setFromObject(node,true);
        const size=box.getSize(new Vector3());
        assert.ok(Math.abs(size.x-2*r)<20 && Math.abs(size.y-2*r)<20);
        assert.ok(box.min.x>=-280 && box.max.x<=280 && box.min.y>=-360 && box.max.y<=360);
    }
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
    assert.ok(readFileSync('dist/public/core.js', 'utf8').includes('/images/shlob-crest.png'));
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
