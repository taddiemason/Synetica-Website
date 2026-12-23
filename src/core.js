import {network} from './network.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The services network only animates while visible.
export function mount(reduced) {
    if(reduced.matches) return;
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!context) return;
    const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    const map=document.querySelector('#map');
    const topology=document.querySelector('#topology');
    const mapPause=document.querySelector('#map-pause');
    const graph=network();
    let quality = Math.min(devicePixelRatio, innerWidth < 800 ? 1.2 : 1.6);
    let active = false, paused = false, disposed = false;
    let x=0, y=0, elapsed=0, last=0, frame=0, slow=0;
    function resize() {
        renderer.setPixelRatio(quality);
        const width = topology.clientWidth;
        if(!width) return;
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
        graph.draw(renderer,elapsed,x,y);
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
    const observer=new IntersectionObserver(([entry])=>{
        active=entry.isIntersecting;
        sync();
    });
    const size=new ResizeObserver(()=>{
        resize();
        if (paused) draw(last);
    });
    function dispose() {
        disposed=true;
        sync();
        map.hidden=true;
        mapPause.onclick=topology.onclick=null;
        graph.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
        observer.disconnect();
        size.disconnect();
        document.removeEventListener('visibilitychange',sync);
        window.removeEventListener('pointermove',point);
        window.removeEventListener('pagehide',leave);
        reduced.removeEventListener('change',dispose);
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
    mapPause.onclick=()=>{
        paused=!paused;
        mapPause.textContent=paused?'Resume motion':'Pause motion';
        document.body.classList.toggle('paused',paused);
        sync();
    };
    resize();
    draw(performance.now());
    topology.append(canvas);
    map.hidden=false;
    observer.observe(topology);
    size.observe(topology);
}

// Render only on interaction. The Blender poster remains until a frame is ready.
export async function inspectStack(host, reduced, onLoss) {
    const {scene:model}=await new GLTFLoader().loadAsync('/models/stack.glb');
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const canvas=renderer.domElement;
    canvas.setAttribute('aria-hidden','true');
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
    let yaw=.61,pitch=.615,gap=0,frame;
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
    function orient(horizontal,vertical) {
        yaw=horizontal;
        pitch=vertical;
        render();
    }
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
    return {orient,split(open){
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
