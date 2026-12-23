// Rebuild only this generated directory. Never serve the repository root.
import {cpSync, mkdirSync, rmSync, readFileSync, writeFileSync} from 'node:fs';
const out = 'dist/public';
rmSync(out, {force:true, recursive:true});
mkdirSync(out, {recursive:true});
for (const file of [
    '404.html', 'index.html', 'terms.html', 'privacy.html', '_headers', '_redirects', 'favicon.ico',
    'styles.css', 'script.js', 'core.js', 'three-license.txt', 'models/core.glb', 'models/stack.glb',
    'fonts', 'images'
]) cpSync(file, out+'/'+file, {recursive:true});

// Keep navigation, contact links and legal notices consistent across product pages.
const home=readFileSync('index.html','utf8');
const header=home.slice(0,home.indexOf('<main id="main">'));
const footer=home.slice(home.indexOf('<footer'));
for (const [slug,title,description,topic] of [
    ['daily-6','Daily 6 golf','Play six holes in your browser, improve your best score and race friends.','Daily 6'],
    ['shlob','SHLOB Fantasy Sports','Start an NHL playoff pool, draft a regular-season team or try Best Puck.','SHLOB'],
    ['it-services','IT services in Buffalo, NY','Managed IT, cybersecurity, cloud migration and network services for Western New York businesses.','Managed IT']
]) {
    const content=readFileSync('pages/'+slug+'.html','utf8');
    const contact='/?topic='+encodeURIComponent(topic)+'#contact';
    const url='https://synetica.us/'+slug;
    const head=header.replace(/<title>.*?<\/title>/,'<title>'+title+' | Synetica</title>')
        .replace(/(name="description"|property="og:description") content="[^"]+"/g,'$1 content="'+description+'"')
        .replace(/property="og:title" content="[^"]+"/,'property="og:title" content="'+title+' | Synetica"')
        .replace('rel="canonical" href="https://synetica.us/"','rel="canonical" href="'+url+'"')
        .replace('property="og:url" content="https://synetica.us/"','property="og:url" content="'+url+'"')
        .replace('href="/'+slug+'"','href="/'+slug+'" aria-current="page"');
    const cta=slug==='it-services'?'Tell us about your project':'Get help with '+topic;
    const main='<main id="main" class="detail">'+content+
        '<div class="wrap next"><a href="/">← All products and services</a><a href="'+contact+'">'+cta+' →</a></div></main>';
    writeFileSync(out+'/'+slug+'.html',(head+main+footer).replaceAll('/#contact',contact));
}
