import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
const {outputFiles}=await build({entryPoints:['src/game.js'],bundle:true,loader:{'.gz':'base64','.mp3':'base64'},format:'iife',minify:true,write:false,legalComments:'inline',target:['es2020']});
const license=(await Promise.all(['THREE-LICENSE.txt','FFLATE-LICENSE.txt','MODEL-LICENSE.md','MODEL-DESCRIPTION-LICENSE.txt','MODEL-SOURCE.md','MUSIC-LICENSE.md'].map(f=>readFile(f,'utf8').then(t=>f+'\n'+t)))).join('\n\n');
const template=(await readFile('src/template.html','utf8')).replace('<head>','<head>\n<!-- Three.js license\n'+license+'\n-->');
const bundle=outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await writeFile('index.html',template.replace('__GAME_BUNDLE__',()=>bundle));
console.log('Creato index.html: Three.js e gioco incorporati, nessun server necessario.');
