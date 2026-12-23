// The contact form. Without JavaScript the browser posts it to the same route.
const form = document.getElementById('contactForm');
const statusLine = document.getElementById('formStatus');

function setStatus(message, isError = false) {
    statusLine.textContent = message;
    statusLine.classList.toggle('error', isError);
}

form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    setStatus('Sending…');

    try {
        const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        const result = await response.json();
        if (!response.ok || result.success !== true) throw new Error(result.message);
        form.reset();
        setStatus('Message sent. Thank you.');
    } catch {
        setStatus('That didn’t send. Please email info@synetica.us or call (716) 259-2627.', true);
    } finally {
        button.disabled = false;
    }
});

const menu = document.querySelector('.menu');
const links = document.querySelector('nav');
function expand(open) {
    menu.setAttribute('aria-expanded', String(open));
    links.classList.toggle('open', open);
}
menu.hidden = false;
menu.onclick = () => expand(!links.classList.contains('open'));
links.onclick = () => expand(false);
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && links.classList.contains('open')) {
        expand(false);
        menu.focus();
    }
});
document.addEventListener('focusin', event => {
    if (!event.target.closest('header')) expand(false);
});
const sections = [...document.querySelectorAll('main section')];
function highlight() {
    document.querySelector('header').classList.toggle('compact', scrollY > 48);
    const active = sections.filter(section => section.getBoundingClientRect().top < innerHeight * .45).pop();
    for (const link of links.children) {
        if (link.getAttribute("aria-current")==="page") continue;
        if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    }
}
addEventListener('scroll', highlight, { passive: true });
highlight();

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stack = document.querySelector('#stack');
if (form) {
    const topic = new URLSearchParams(location.search).get('topic');
    const field = form.elements.topic;
    if ([...field.options].some(o=>o.value===topic)) field.value=topic;
}
if(stack) {
    const poster=stack.querySelector('img');
    const separate=document.querySelector('#separate');
    const directory=document.querySelector('#directory');
    const map=document.querySelector('#product-map');
    const status=document.querySelector('#viewer-status');
    const load=()=>import('./core.js?v=atlas1');
    let viewer, pointer, yaw=.61, pitch=.615;
    const step=Math.PI/12;
    const angles=new Map();

    function draw() {
        if(viewer) return viewer.orient(yaw,pitch);
        // Lightweight turntable while loading or when WebGL is unavailable.
        const index=((Math.round((yaw-.61)/step)%24)+24)%24;
        if(!angles.has(index)) {
            const frame=new Image();
            frame.src='/images/angles/'+index+'.webp';
            angles.set(index,frame);
        }
        poster.src=angles.get(index).src;
    }
    function turn(dx,dy){
        yaw+=dx;
        pitch=Math.max(.12,Math.min(1.47,pitch+dy));
        draw();
    }
    function reset(){
        yaw=.61;
        pitch=.615;
        draw();
    }
    stack.onpointerdown=e=>{
        if(!e.isPrimary || e.button!==0) return;
        stack.setPointerCapture(e.pointerId);
        pointer=e;
    };
    stack.onpointermove=e=>{
        if(pointer?.pointerId!==e.pointerId) return;
        turn((pointer.clientX-e.clientX)*.012,(e.clientY-pointer.clientY)*.009);
        pointer=e;
    };
    stack.onlostpointercapture=()=>{pointer=null};
    stack.onkeydown=e=>{
        const moves={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,.12],ArrowDown:[0,-.12],Home:[.61-yaw,.615-pitch]};
        if(!Object.hasOwn(moves,e.key)) return;
        e.preventDefault();
        turn(...moves[e.key]);
    };
    document.querySelector('.viewer-actions').hidden=false;
    status.textContent='Drag sideways or use ← → to rotate.';
    document.querySelector('#reset-view').onclick=reset;
    directory.onclick=()=>{
        map.hidden=!map.hidden;
        directory.setAttribute('aria-expanded',!map.hidden);
        directory.textContent=map.hidden?'Product map':'Close map';
        if(!map.hidden) map.querySelector('a').focus({preventScroll:true});
    };
    map.onkeydown=e=>{
        if(e.key==='Escape') { directory.click(); directory.focus({preventScroll:true}); }
    };
    separate.onclick=()=>{
        const open=separate.getAttribute('aria-pressed')!=='true';
        separate.setAttribute('aria-pressed',open);
        separate.textContent=open?'Bring together':'Separate layers';
        viewer.split(open);
    };
    function fallback(){
        viewer=null;
        poster.hidden=false;
        separate.hidden=true;
        status.textContent='Drag sideways or use ← → to rotate.';
        draw();
    }
    if(!navigator.connection?.saveData) {
        load().then(module=>module.inspectStack(stack,reduced,fallback)).then(model=>{
            viewer=model;
            draw();
            poster.hidden=true;
            separate.hidden=false;
            status.textContent='Drag or use arrow keys to rotate.';
        }).catch(fallback);
        const nearServices=new IntersectionObserver(entries=>{
            if(!entries.some(e=>e.isIntersecting)) return;
            nearServices.disconnect();
            load().then(module=>module.mount(reduced)).catch(()=>{ /* retain poster */ });
        },{rootMargin:'250px'});
        nearServices.observe(document.querySelector('#it'));
    }
}
