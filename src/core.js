import {productMark,hockeyTexture} from './mark.js';
import {network} from './network.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Retain the linked SVG until the first complete 3D frame.
export async function mount(stage, reduced) {
    const host = stage.querySelector('#scene');
    const controls = document.querySelector('#controls');
    const links = [...stage.querySelectorAll('.mark a')];
    const pause = document.querySelector('#pause');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', {alpha:true, antialias:true});
    if (!context) return;
    const [{scene:model},golf,crest] = await Promise.all([
        new GLTFLoader().loadAsync('/models/core.glb'),
        new T.TextureLoader().loadAsync('/images/node-daily6.webp'),
        new T.TextureLoader().loadAsync('/images/shlob-crest.png'),
        document.fonts.ready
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
    const camera = new T.OrthographicCamera(-280,280,360,-360,1,2000);
    camera.position.z=800;
    const mark = productMark(model,golf,hockeyTexture(crest.image));
    crest.dispose();
    scene.add(mark.group, new T.HemisphereLight(0xe4f8ff,0x4f79cc,2.4));
    function light(color, strength, x, y, z) {
        const lamp = new T.DirectionalLight(color,strength);
        lamp.position.set(x,y,z);
        scene.add(lamp);
        return lamp;
    }
    light(0xd5eeff,4,-4,5,6);
    light(0x886aff,3,5,-1,2);
    const rim = light(0x00cbff,3,-3,-4,1);
    let quality = Math.min(devicePixelRatio, innerWidth < 800 ? 1.2 : 1.6);
    let active = false, paused = false, disposed = false;
    let x=0, y=0, elapsed=0, last=0, frame=0, slow=0;
    function resize() {
        renderer.setPixelRatio(quality);
        const width = (inMap ? topology : stage).clientWidth;
        if(!width) return;
        renderer.setSize(width,inMap ? width : stage.clientHeight,false);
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
        const selected=links.findIndex(link=>link.matches(':hover,:focus-visible'));
        mark.animate(elapsed,dt,x,y,selected);
        rim.position.x=-3+2*x+Math.sin(elapsed);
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
        pause.onclick=null;
        scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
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

// Render only on interaction. The Blender poster remains until a frame is ready.
export async function inspectStack(host, reduced, onLoss) {
    const {scene:model}=await new GLTFLoader().loadAsync('/models/stack.glb');
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const canvas=renderer.domElement;
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label','Synetica 3D model. Drag or use the arrow keys to rotate. Home resets the view.');
    const scene=new T.Scene();
    scene.add(model,new T.HemisphereLight(0xdefeff,0x465dbc,1.6));
    const room=new RoomEnvironment();
    const generator=new T.PMREMGenerator(renderer);
    const reflection=generator.fromScene(room,.035);
    scene.environment=reflection.texture;
    scene.environmentIntensity=.58;
    generator.dispose();
    room.dispose();
    for(const [color,power,x,y,z] of [[0xbcffff,3,-4,7,4],[0x398bff,4,4,5,-3],[0x15ffde,3,-4,2,-4]]) {
        const lamp=new T.DirectionalLight(color,power);
        lamp.position.set(x,y,z);
        scene.add(lamp);
    }
    const camera=new T.OrthographicCamera(-3.15,3.15,3.15,-3.15,.1,50);
    const layers=model.children.map(o=>({o,y:o.position.y,direction:o.name.startsWith('Crown')?1:o.name.startsWith('Base')?-1:0}));
    let yaw=.61,pitch=.615,gap=0,frame,pointer;
    function render() {
        const r=12*Math.cos(pitch);
        camera.position.set(r*Math.sin(yaw),12*Math.sin(pitch),r*Math.cos(yaw));
        camera.lookAt(0,0,0);
        for(const {o,y,direction} of layers) o.position.y=y+direction*gap;
        camera.zoom=1/(1+gap*.31);
        camera.updateProjectionMatrix();
        renderer.render(scene,camera);
    }
    function resize() {
        if(!host.clientWidth) return;
        renderer.setSize(host.clientWidth,host.clientWidth,false);
        render();
    }
    const observer=new ResizeObserver(resize);
    observer.observe(host);
    function turn(dx,dy) {
        yaw+=dx;
        pitch=T.MathUtils.clamp(pitch+dy,.12,1.47);
        render();
    }
    canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId);
        pointer=e;
    };
    canvas.onpointermove=e=>{
        if(pointer?.pointerId!==e.pointerId) return;
        turn((pointer.clientX-e.clientX)*.012,(e.clientY-pointer.clientY)*.009);
        pointer=e;
    };
    canvas.onlostpointercapture=()=>{pointer=null};
    canvas.onkeydown=e=>{
        const moves={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.12],ArrowDown:[0,-.12],Home:[.61-yaw,.615-pitch]};
        if(!Object.hasOwn(moves,e.key)) return;
        e.preventDefault();
        turn(...moves[e.key]);
    };
    canvas.addEventListener('webglcontextlost',()=>{
        cancelAnimationFrame(frame);
        observer.disconnect();
        reflection.dispose();
        model.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
        renderer.dispose();
        canvas.remove();
        onLoss();
    },{once:true});
    resize();
    host.append(canvas);
    return {canvas,split(open){
        cancelAnimationFrame(frame);
        const start=performance.now(),from=gap,to=open ? .86 : 0;
        function step(now){
            const t=reduced.matches?1:Math.min(1,(now-start)/480);
            gap=from+(to-from)*t*t*(3-2*t);
            render();
            if(t<1) frame=requestAnimationFrame(step);
        }
        step(start);
    }};
}
