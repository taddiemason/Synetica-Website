// The contact form. Without JavaScript the browser posts it to the same route.
const form = document.getElementById('contactForm');
const statusLine = document.getElementById('formStatus');

function setStatus(message, isError = false) {
    statusLine.textContent = message;
    statusLine.classList.toggle('error', isError);
}

form.addEventListener('submit', async (event) => {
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
        if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    }
}
addEventListener('scroll', highlight, { passive: true });
highlight();

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.querySelector('.stage');
if (!reduced.matches && !navigator.connection?.saveData) {
    const start = () => import('./core.js?v=playoffs1').then(module => module.mount(stage, reduced))
        .catch(error => console.warn('Using the static product mark.', error));
    if (document.readyState === 'complete') start();
    else addEventListener('load', start, {once:true});
}
