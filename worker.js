import { contactEmail, sendFormEmail } from './lib/email.js';

// Static files are served by the assets binding before this runs (see
// wrangler.toml), with headers from _headers and old URLs from _redirects.
// The Worker handles the contact form and hands anything else back to assets.
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/contact') {
      if (request.method !== 'POST') {
        return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      }
      return handleContactForm(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};

async function handleContactForm(request, env) {
  try {
    const formData = await request.formData();

    // Honeypot: bots fill the hidden "_hp" field. Silently accept and drop.
    if (formData.get('_hp')) return Response.json({ success: true });

    const name    = formData.get('name');
    const email   = formData.get('email');
    const phone   = formData.get('phone');
    const company = formData.get('company');
    const topic = String(formData.get('topic') || '').trim().slice(0,60);
    const message = formData.get('message');

    if (!name || !email || !message) {
      return Response.json(
        { success: false, message: 'Name, email, and message are required' },
        { status: 400 },
      );
    }

    await sendFormEmail(env, {
      to: env.CONTACT_TO,
      replyTo: email,
      ...contactEmail({ name, email, phone, company, message: topic ? topic + "\n\n" + message : message }),
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error('Contact form error:', error);
    return Response.json({ success: false, message: 'Failed to send message' }, { status: 500 });
  }
}
