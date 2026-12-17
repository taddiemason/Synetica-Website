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
        if (!result.success) throw new Error(result.message);
        form.reset();
        setStatus('Message sent. Thank you.');
    } catch {
        setStatus('That didn’t send. Please email info@synetica.us or call (716) 259-2627.', true);
    } finally {
        button.disabled = false;
    }
});
