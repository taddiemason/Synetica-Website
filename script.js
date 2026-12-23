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
const stage = document.querySelector('.stage');
if (form) {
    const topic = new URLSearchParams(location.search).get('topic');
    const field = form.elements.topic;
    if ([...field.options].some(o=>o.value===topic)) field.value=topic;
}
if(stage) {
    const stack=document.querySelector('#stack');
    const inspect=document.querySelector('#inspect');
    const separate=document.querySelector('#separate');
    const directory=document.querySelector('#directory');
    const status=document.querySelector('#viewer-status');
    const load=()=>import('./core.js?v=studio2');
    let viewer, mapStarted=false;
    function startMap() {
        if(mapStarted || reduced.matches || navigator.connection?.saveData) return;
        mapStarted=true;
        load().then(module=>module.mount(stage,reduced)).catch(()=>{mapStarted=false});
    }
    const nearServices=new IntersectionObserver(entries=>{
        if(entries.some(e=>e.isIntersecting)) startMap();
    },{rootMargin:'250px'});
    nearServices.observe(document.querySelector('#it'));
    document.querySelector('.viewer-actions').hidden=false;
    function show(mode) {
        stage.hidden=mode!=='map';
        stack.hidden=!stage.hidden;
        inspect.setAttribute('aria-pressed',mode==='model');
        directory.setAttribute('aria-pressed',mode==='map');
        separate.hidden=mode!=='model';
        if(viewer) viewer.canvas.hidden=mode!=='model';
        stack.querySelector('img').hidden=mode==='model';
        status.textContent=mode==='model'?'Drag or use arrow keys to rotate.':mode==='map'?'Choose a product to explore.':'';
    }
    directory.onclick=()=>{
        show(stage.hidden?'map':'poster');
        if(!stage.hidden) startMap();
    };
    function fallback(){
        viewer=null;
        show('poster');
        status.textContent='3D unavailable. Try the product map.';
    }
    inspect.onclick=async()=>{
        if(!separate.hidden) return show('poster');
        show('poster');
        inspect.disabled=directory.disabled=true;
        status.textContent='Loading 3D…';
        try {
            viewer ??= await (await load()).inspectStack(stack,reduced,fallback);
            show('model');
            viewer.canvas.focus({preventScroll:true});
        } catch { fallback() }
        finally { inspect.disabled=directory.disabled=false }
    };
    separate.onclick=()=>{
        const open=separate.getAttribute('aria-pressed')!=='true';
        separate.setAttribute('aria-pressed',open);
        separate.textContent=open?'Bring together':'Separate layers';
        viewer.split(open);
    };
}
