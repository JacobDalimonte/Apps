// Copies the web app into www/ for the iPhone and iPad build. Run: npm run sync
import {cpSync,rmSync,mkdirSync} from 'node:fs';
const SRC=process.argv[2], SKIP=new Set(['store','.git','.github','README.md','codemagic.yaml','node_modules','sw.js']);
rmSync('www',{recursive:true,force:true});mkdirSync('www');
cpSync(SRC,'www',{recursive:true,filter:s=>{const n=s.replace(/\\/g,'/').split('/').pop();return !SKIP.has(n)}});
console.log('Copied',SRC,'to www');
