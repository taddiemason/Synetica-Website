import {network} from './network.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Keep the Cycles poster visible until both layers are ready.
export async function mount(stage, reduced) {
    const host = stage.querySelector('#scene');
    const controls = document.querySelector('#controls');
    const split = document.querySelector('#split');
    const pause = document.querySelector('#pause');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', {alpha:true, antialias:true});
    if (!context) return;
    const back = new Image();
    back.src = '/images/chamber.webp';
    const [{scene:model}] = await Promise.all([
        new GLTFLoader().loadAsync('/models/core.glb'), back.decode()
    ]);
    if (reduced.matches) return;
    const renderer = new T.WebGLRenderer({canvas, context, alpha:true, antialias:true});
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const scene = new T.Scene();
    const map = document.querySelector('#map');
    const topology = document.querySelector('#topology');
    const mapPause = document.querySelector('#map-pause');
    const graph = network();
    const room = new RoomEnvironment();
    const generator = new T.PMREMGenerator(renderer);
    const reflections = generator.fromScene(room,.04);
    scene.environment=reflections.texture;
    scene.environmentIntensity=.65;
    generator.dispose();
    room.dispose();
    let inMap=false;
    const camera = new T.PerspectiveCamera(40, 1, .1, 50);
    const pivot = new T.Group();
    model.rotation.x = Math.PI / 2;
    pivot.add(model);
    scene.add(pivot, new T.HemisphereLight(0xe4f8ff,0x4f79cc,2.4));
    const rings = [[],[],[]];
    const glow = new Set();
    model.traverse(mesh => {
        if (!mesh.isMesh) return;
        const rotor = /^Rotor(\d)/.exec(mesh.name);
        if (rotor) rings[+rotor[1]].push(mesh);
        if (mesh.material.emissiveIntensity > 0 && mesh.material.emissive.getHex()) glow.add(mesh.material);
    });
    function light(color, strength, x, y, z) {
        const lamp = new T.DirectionalLight(color,strength);
        lamp.position.set(x,y,z);
        scene.add(lamp);
        return lamp;
    }
    light(0xd5eeff,4,-4,5,6);
    light(0x886aff,3,5,-1,2);
    const rim = light(0x00cbff,3,-3,-4,1);
    const particles = new T.BufferGeometry();
    const count = innerWidth < 800 ? 80 : 240;
    const coords = Float32Array.from({length:count*3},()=>Math.random()*10-5);
    particles.setAttribute('position',new T.BufferAttribute(coords,3));
    const dust = new T.Points(particles,new T.PointsMaterial({
        color:0x94faff,transparent:true,opacity:.57,size:.018,depthWrite:false
    }));
    scene.add(dust);
    let quality = Math.min(devicePixelRatio, innerWidth < 800 ? 1.2 : 1.6);
    let active = false, paused = false, exploded = false, disposed = false;
    let x=0, y=0, elapsed=0, spread=0, last=0, frame=0, slow=0;
    function resize() {
        renderer.setPixelRatio(quality);
        const width = (inMap ? topology : stage).clientWidth;
        renderer.setSize(width,width,false);
    }
    function point(event) {
        x=event.clientX/innerWidth-.5;
        y=event.clientY/innerHeight-.5;
    }
    function draw(now) {
        const ms = last ? now-last : 0;
        last=now;
        if (ms>38) slow++;
        else slow=Math.max(0,slow-1);
        if (slow>20 && quality>.7) {
            quality=Math.max(.7,quality*.78);
            slow=0;
            resize();
        }
        const dt=Math.min(ms/1000,.05);
        elapsed+=dt;
        if (inMap) {
            graph.draw(renderer,elapsed,x,y);
            return;
        }
        const progress=T.MathUtils.clamp(-stage.getBoundingClientRect().top/stage.clientHeight,0,1);
        spread=T.MathUtils.damp(spread,exploded ? 1 : 0,4,dt);
        const pulse=Math.sin(elapsed*1.7);
        glow.forEach(material=>material.emissiveIntensity=2.3+pulse*.46);
        rings.forEach((parts,i)=>parts.forEach(part=>{
            part.rotation.y=elapsed*[.12,-.075,.04][i];
            part.position.y=spread*(.4-i*.78);
        }));
        // Match the roll of the master camera and turn the assembly edge-on for inspection.
        camera.position.set(3.8+spread*5,2.1,12+progress*4-spread*2);
        camera.lookAt(0,0,0);
        camera.rotateZ(3.06314);
        pivot.rotation.y=T.MathUtils.damp(pivot.rotation.y,x*.32+progress*.45,4,dt);
        pivot.rotation.x=T.MathUtils.damp(pivot.rotation.x,y*.25,4,dt);
        dust.rotation.z=elapsed*.025;
        rim.position.x=-3+2*x+pulse;
        renderer.render(scene,camera);
    }
    function tick(now) {
        draw(now);
        frame=requestAnimationFrame(tick);
    }
    function sync() {
        cancelAnimationFrame(frame);
        last=0;
        if (active && !paused && !document.hidden && !disposed) frame=requestAnimationFrame(tick);
    }
    const visible = new Set();
    const observer=new IntersectionObserver(entries=>{
        for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target);
            else visible.delete(entry.target);
        }
        active=visible.size>0;
        if (active && inMap!==visible.has(topology)) {
            inMap=visible.has(topology);
            (inMap?topology:host).append(canvas);
            resize();
            draw(last);
        }
        sync();
    });
    const size=new ResizeObserver(()=>{
        resize();
        if (paused) draw(last);
    });
    function dispose() {
        disposed=true;
        sync();
        controls.hidden=map.hidden=true;
        mapPause.onclick=topology.onclick=null;
        reflections.dispose();
        graph.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
        stage.classList.remove('ready');
        observer.disconnect();
        size.disconnect();
        document.removeEventListener('visibilitychange',sync);
        window.removeEventListener('pointermove',point);
        window.removeEventListener('pagehide',leave);
        reduced.removeEventListener('change',dispose);
        split.onclick=pause.onclick=null;
        scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
        renderer.dispose();
        canvas.remove();
    }
    function leave(event) { if (!event.persisted) dispose(); }
    canvas.addEventListener('webglcontextlost',dispose,{once:true});
    reduced.addEventListener('change',dispose);
    window.addEventListener('pagehide',leave);
    window.addEventListener('pointermove',point,{passive:true});
    document.addEventListener('visibilitychange',sync);
    topology.onclick=event=>{
        graph.select(event);
        if (paused) draw(last);
    };
    mapPause.onclick=pause.onclick=()=>{
        paused=!paused;
        mapPause.textContent=pause.textContent=paused?'Resume motion':'Pause motion';
        pause.classList.toggle('paused',paused);
        document.body.classList.toggle('paused',paused);
        sync();
    };
    split.onclick=()=>{
        exploded=!exploded;
        split.textContent=exploded?'Reassemble':'Explode core';
        split.setAttribute('aria-pressed',String(exploded));
        if (paused) {
            spread=Number(exploded);
            draw(last);
        }
    };
    resize();
    draw(performance.now());
    host.append(canvas);
    stage.classList.add('ready');
    controls.hidden=false;
    map.hidden=false;
    observer.observe(topology);
    size.observe(topology);
    observer.observe(stage);
    size.observe(stage);
}
