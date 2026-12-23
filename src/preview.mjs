// Create a file:// preview with local navigation, embedded models and no email delivery.
import {build} from 'esbuild';
import {cpSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
const root='dist/public/';
const out='dist/preview/';
mkdirSync(out,{recursive:true});
cpSync(root+'images/angles',out+'angles',{recursive:true});
const read=name=>readFileSync(root+name,'utf8');
const write=(name,text)=>writeFileSync(out+name,text);
function inline(path) {
    const mime={woff2:'font/woff2',webp:'image/webp',png:'image/png',ico:'image/x-icon',glb:'model/gltf-binary'};
    return 'data:'+mime[path.split('.').at(-1)]+';base64,'+readFileSync(root+path.slice(1)).toString('base64');
}
const css=read('styles.css').replace(/\/(fonts|images)\/[\w.-]+/g,inline);
const core=await build({entryPoints:['src/core.js'],bundle:true,format:'iife',globalName:'Synetica',minify:true,write:false});
write('viewer.js',core.outputFiles[0].text.replace(/\/(models|images)\/[\w.-]+\.(?:webp|png|glb)/g,inline));
const script=read('script.js').replace('/images/angles/','angles/').replace("import('./core.js?v=atlas1')",'Promise.resolve(Synetica)')
    .replace('event.preventDefault();',"event.preventDefault();\n    setStatus('Preview only. No message sent.'); return;");
for(const name of ['index','daily-6','shlob','it-services','terms','privacy','404']){
    const html=read(name+'.html')
        .replace(/<link rel="preload".*?>/g,'')
        .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
        .replace(/(href|src)="(\/(?:favicon.ico|images\/[\w.-]+))"/g,(_,att,path)=>att+'="'+inline(path)+'"')
        .replace(/href="\/(daily-6|shlob|it-services|terms|privacy)?(?=[?#"])/g,(_,page)=>'href="'+(page||'index')+'.html')
        .replace(/<script src="\/script.js[^>]*><\/script>/,()=> (name==='index'?'<script src="viewer.js"></script>':'')+'<script>'+script+'</script>')
        .replace('type="submit">Send message','type="submit" disabled>Preview only · Sending disabled');
    write(name+'.html',html);
}
for(const name of ['three-license.txt','fonts/LICENSE.txt'])write(name.split('/').pop(),read(name));
