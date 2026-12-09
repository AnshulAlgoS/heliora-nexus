import {mkdirSync,cpSync,copyFileSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
mkdirSync('dist',{recursive:true});rmSync('dist/extension',{recursive:true,force:true});
cpSync('extension','dist/extension',{recursive:true});copyFileSync('shared/engine.js','dist/extension/engine.js');
execFileSync('/usr/bin/zip',['-qr','../heliora-nexus-extension.zip','.'],{cwd:'dist/extension'});
console.log('Extension built: dist/extension and dist/heliora-nexus-extension.zip');
