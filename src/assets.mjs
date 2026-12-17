// Rebuild only this generated directory. Never serve the repository root.
import {cpSync, mkdirSync, rmSync} from 'node:fs';
const out = 'dist/public';
rmSync(out, {force:true, recursive:true});
mkdirSync(out, {recursive:true});
for (const file of [
    '404.html', 'index.html', 'terms.html', 'privacy.html', '_headers', '_redirects', 'favicon.ico',
    'styles.css', 'script.js', 'core.js', 'three-license.txt', 'models/core.glb',
    'fonts', 'images'
]) cpSync(file, out+'/'+file, {recursive:true});
