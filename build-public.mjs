import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,dirname,sep} from 'node:path';
import {createHash} from 'node:crypto';

const root=process.cwd(), out=resolve(root,'dist');
const manifestBytes=readFileSync(resolve(root,'release-manifest.json'));
const manifest=JSON.parse(manifestBytes);
if(manifest.format!==1 || !Array.isArray(manifest.files) || !manifest.files.length) throw Error('Invalid public manifest');
const seen=new Set(), paths=[];
for(const {name,bytes,sha256} of manifest.files){
  if(typeof name!=='string'||!name||name.includes('\\')||name.startsWith('/')||name.split('/').some(n=>!n||n==='.'||n==='..')||seen.has(name)) throw Error('Invalid path: '+name);
  seen.add(name);
  const dest=resolve(out,name);
  if(!dest.startsWith(out+sep)) throw Error('Escaping output: '+name);
  const file=name==='vercel.json'?Buffer.from('{"cleanUrls":false,"trailingSlash":false}'):
    name==='content/hayret/2027-01/issue.pdf'?readFileSync(resolve(root,'Hayret-Mecmuasi-Ocak-2027.pdf')):
    readFileSync(resolve(root,name));
  if(file.length!==bytes||createHash('sha256').update(file).digest('hex')!==sha256) throw Error('Release hash/size mismatch: '+name);
  paths.push([dest,file]);
}
rmSync(out,{force:true,recursive:true}); mkdirSync(out,{recursive:true});
for(const [dest,file] of paths){mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,file);}
writeFileSync(resolve(out,'release-manifest.json'),manifestBytes);
console.log('Verified and copied '+paths.length+' public files plus release-manifest.json.');
