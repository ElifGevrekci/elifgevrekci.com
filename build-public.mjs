import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const origin='https://www.elifgevrekci.com';
const sha=b=>createHash('sha256').update(b).digest('hex');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asJson=v=>JSON.stringify(v).replace(/</g,'\\u003c');
const safeSlug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const issueId=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
function textMarkup(v){let result='',last=0;for(const m of String(v??'').matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g)){result+=esc(v.slice(last,m.index));result+=m[1]?'<a href="'+esc(m[2])+'" rel="noopener noreferrer">'+esc(m[1])+'</a>':m[3]?'<strong>'+esc(m[3])+'</strong>':'<em>'+esc(m[4])+'</em>';last=m.index+m[0].length}return result+esc(String(v??'').slice(last))}
function safeImage(v){return v==='essay'?'/bir-hayata-sigmayan-hayatlar.webp':typeof v==='string'&&(/^data:image\/(png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/.test(v)||/^\/assets\/[a-f0-9]{64}\.(?:webp|png|jpg|gif|avif)$/.test(v))?v:'';}
function prose(a){return String(a.body??'').split(/\n{2,}/).filter(Boolean).map(b=>{const m=b.match(/^!\[([^\]]*)\]\(asset:([a-z0-9]+)\)$/i);if(m){const src=safeImage(a.assets?.[m[2]]);return src?'<figure><img loading="lazy" src="'+esc(src)+'" alt="'+esc(m[1])+'"><figcaption>'+esc(m[1])+'</figcaption></figure>':''}if(/^##? /.test(b))return '<h2>'+textMarkup(b.replace(/^##? /,''))+'</h2>';if(/^> /.test(b))return '<blockquote>'+textMarkup(b.replace(/^> /,''))+'</blockquote>';return '<p>'+textMarkup(b).replace(/\n/g,'<br>')+'</p>'}).join('')}
function articleSnapshot(a){const src=safeImage(a.cover);return '<section class="route-page"><a class="route-back" href="/">← Elifçe’ye dön</a><article class="v41-first-read cms-reading"><header><p>'+esc(a.room)+' · '+esc(a.genre)+'</p><h1 id="page-title">'+esc(a.title)+'</h1><p class="cms-dek">'+esc(a.dek)+'</p><p class="v41-byline">Elif Gevrekçi</p></header>'+(src?'<figure><img src="'+esc(src)+'" alt="'+esc(a.title)+' — kapak" width="1536" height="1024"></figure>':'')+'<div class="v41-prose">'+prose(a)+'</div></article></section>'}
function meta({title,description,url,image,type='website',schema}){return '<title>'+esc(title)+'</title>\n<meta name="description" content="'+esc(description)+'">\n<link rel="canonical" href="'+esc(url)+'">\n<meta property="og:site_name" content="Elifçe"><meta property="og:locale" content="tr_TR"><meta property="og:type" content="'+type+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:image" content="'+esc(image)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+esc(title)+'"><meta name="twitter:description" content="'+esc(description)+'"><meta name="twitter:image" content="'+esc(image)+'"><script type="application/ld+json">'+asJson(schema)+'</script>'}
const descHome='Elif Gevrekçi’nin kültür, sanat, edebiyat, düşünce ve hayat üzerine bağımsız dijital yayın alanı. Yedi salon, denemeler ve Hayret Mecmuası.';
export function enhancePublic(files,{optimizations=new Map(),heroVariants=[]}={}){
 const read=n=>{const b=files.get(n);if(!b)throw Error('Missing '+n);return b.toString('utf8')},put=(n,b)=>files.set(n,Buffer.isBuffer(b)?b:Buffer.from(b));
 let html=read('index.html'),js=read('cms-public.js');
 let articles=JSON.parse(read('content/articles.json')),issues=JSON.parse(read('content/issues.json'));
 if(articles.some(a=>!safeSlug(a.slug))||issues.some(a=>!issueId(a.id)))throw Error('Invalid public content route');
 // Replace compressed assets by new content-addressed names. Original publishing inputs stay intact.
 for(const [old,bytes] of optimizations){if(!files.has(old))continue;const name=old==='bir-hayata-sigmayan-hayatlar.webp'?old:'assets/'+sha(bytes)+'.webp';put(name,bytes);if(name!==old){html=html.replaceAll('/'+old,'/'+name);js=js.replaceAll('/'+old,'/'+name);files.delete(old)}}
 // Keep one canonical hero artwork, with a smaller responsive source for phones.
 const hero=html.match(/<div class="hero-art"><img src="([^"]+)"/)?.[1];if(!hero)throw Error('Hero image not found');
 const srcset=[];for(const [width,bytes] of heroVariants){const n='assets/'+sha(bytes)+'.webp';put(n,bytes);srcset.push('/'+n+' '+width+'w')}
 if(srcset.length)srcset.push(hero+' 1122w');
 html=html.replace('<div class="hero-art"><img src="'+hero+'"','<div class="hero-art"><img fetchpriority="high" decoding="async"'+(srcset.length?' srcset="'+srcset.join(', ')+'" sizes="(max-width: 680px) 92vw, 55vw"':'')+' src="'+hero+'"');
 html=html.replace(/<img id="(old-sprite-source|new-sprite-source|v39-home-cover)"/g,'<img loading="lazy" decoding="async" id="$1"');
 html=html.replaceAll('<img class="plural-cover-img"','<img loading="lazy" decoding="async" class="plural-cover-img"').replaceAll('<img class="\'+kind+\'-sprite"','<img loading="lazy" decoding="async" class="\'+kind+\'-sprite"');
 // Browser-cacheable fonts, stylesheet, and app script, retaining their order.
 let boundary=html.indexOf('</head>');let head=html.slice(0,boundary),tail=html.slice(boundary);
 head=head.replace(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)/g,(_,b64)=>{const b=Buffer.from(b64,'base64'),n='fonts/'+sha(b)+'.ttf';put(n,b);return '/'+n});
 let styleIndex=0;head=head.replace(/<style>([\s\S]*?)<\/style>/g,(_,css)=>{if(css.length<500)return '<style>'+css+'</style>';let name='site-style-'+(++styleIndex)+'.css';put(name,css);return '<link rel="stylesheet" href="/'+name+'">'});
 const routes={'#/':'/'};
 for(const a of articles)routes['#/yazi/'+a.slug]='/yazi/'+a.slug+'.html';
 for(const a of issues)routes['#/hayret/'+a.id]='/hayret/'+a.id+'.html';
 if(issues.length)routes['#/hayret']=routes['#/hayret/'+issues[0].id];
 const routeScript='const ELIF_ROUTES='+asJson(routes)+';\n';
 let routeSource=tail.match(/<script>(const rooms=[\s\S]*?)<\/script>/)?.[1];if(!routeSource)throw Error('App source missing');
 // V13: retire only the visitor collage maker; retain the creative salon and other exhibitions.
 const collageCard=`<a href="#/gecici-sergiler/kolaj">'+art(2,'v36-ex-art')+'<h3>Bir kolajın başına geç</h3><p>Kendi eserini oluştur, katmanları değiştir ve indir.</p><span>Atölyeyi aç ↗</span></a>`;
 const retiredRoute="else if(kind==='gecici-sergiler'&&part[1]==='kolaj'){view=routePage(atelierRoomHTML(),'#/gecici-sergiler','Geçici sergiler');title='Kolaj masası · Elifçe'}";
 if(routeSource.split(collageCard).length!==3||!routeSource.includes(retiredRoute))throw Error('Collage retirement: unexpected app source');
 routeSource=routeSource.replaceAll(collageCard,'')
  .replace(retiredRoute,"else if(kind==='gecici-sergiler'&&part[1]==='kolaj'){return go('#/gecici-sergiler')}")
  .replace("index===2?'#/gecici-sergiler/kolaj':index===4?", "index===4?")
  .replace("index===2?atelierRoomHTML()", "index===2?edRoomHTML(index)");
 const oldCurrent="function currentRoute(){let h=location.hash;if(!h||h==='#top'||h==='#main')return '#/';return h.startsWith('#/')?h:'#/'}";
 const oldGo="function go(hash){if(location.hash===hash)renderRoute();else location.hash=hash}";
 if(!routeSource.includes(oldCurrent)||!routeSource.includes(oldGo))throw Error('Router version mismatch');
 routeSource=routeSource.replace(oldCurrent,"function currentRoute(){let h=location.hash;return h.startsWith('#/')?h:(document.documentElement.dataset.route||'#/')}")
 .replace(oldGo,"function go(hash){const target=ELIF_ROUTES[hash];if(target){if(location.pathname===target&&!location.hash)renderRoute();else location.assign(target);return}if(location.pathname!=='/'){location.assign('/'+hash);return}if(location.hash===hash)renderRoute();else location.hash=hash}")
 .replaceAll("a.getAttribute('href')","(a.dataset.legacyHref||a.getAttribute('href'))");
 // Readable full issue transcript uses the text already embedded in the published issue.
 const magText=JSON.parse(routeSource.match(/const v39MagazineText=(\[[\s\S]*?\]);/)?.[1]||'[]');
 const magPages=JSON.parse(routeSource.match(/const v39MagazinePages=(\[[\s\S]*?\]);/)?.[1]||'[]');
 const hasJanuary=issues.some(a=>a.id==='2027-01'&&a.original)&&magText.length===17&&magPages.length===17;
 if(hasJanuary)routeSource=routeSource.replace('<details><summary>Sayfanın metnini oku</summary>','<p class="accessible-transcript"><a href="/hayret/2027-01-metin.html">Mecmuanın 17 sayfasını metin olarak oku ↗</a></p><details><summary>Bu sayfanın metnini oku</summary>');
 // Existing hash URLs remain valid. Only actual, generated pages are converted to crawlable links.
 routeSource=routeScript+routeSource+
`\nfunction elifLinks(){for(const a of document.querySelectorAll('a[href^="#/"]')){const h=a.getAttribute('href'),dest=ELIF_ROUTES[h]||(location.pathname!=='/'?'/'+h:null);if(dest){a.dataset.legacyHref=h;a.setAttribute('href',dest)}}}
 let elifPending=false;new MutationObserver(()=>{if(!elifPending){elifPending=true;queueMicrotask(()=>{elifPending=false;elifLinks()})}}).observe(document.body,{childList:true,subtree:true});elifLinks();
 window.addEventListener('hashchange',()=>{if(location.pathname!=='/'&&location.hash.startsWith('#/')){location.replace(ELIF_ROUTES[location.hash]||'/'+location.hash)}});
 `;
 // App and CMS script execute after the document is parsed, in their existing order.
 put('public-app.js',routeSource);
 tail=tail.replace(/<script>const rooms=[\s\S]*?<\/script>/,'<script defer src="/public-app.js"></script>').replace('<script src="/cms-public.js"></script>','<script defer src="/cms-public.js"></script>');
 const rewriteLinks=s=>s.replace(/href="(#\/[^"]*)"/g,(all,h)=>routes[h]?'href="'+routes[h]+'" data-legacy-href="'+h+'"':all);
 tail=rewriteLinks(tail);
 // Home script is already external; content pages retain static text even with JavaScript off.
 const homeMeta={title:'Elifçe · Merakın Koreografisi',description:descHome,url:origin+'/',image:origin+hero,schema:{'@context':'https://schema.org','@type':'WebSite',name:'Elifçe',url:origin+'/',inLanguage:'tr',description:descHome}};
 const seoHead=(m,route)=>head.replace(/<title>[\s\S]*?<\/title>/,()=>meta(m)).replace(/<html\b([^>]*)>/,(all,attrs)=>'<html'+attrs+(route?' data-route="'+esc(route)+'"':'')+'>');
 const commonCss='<style>.accessible-transcript a,.transcript a{color:inherit;text-decoration:underline;text-underline-offset:.2em}.transcript{max-width:850px;margin:2rem auto;padding:clamp(1rem,4vw,3rem);line-height:1.75;color:#2d2923;background:#f7f4ea}.transcript h1{font-size:clamp(2rem,5vw,4rem);line-height:1.15}.transcript h2{margin-top:2rem}.transcript pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}.transcript nav{display:flex;flex-wrap:wrap;gap:.65rem}.transcript a:focus-visible,.accessible-transcript a:focus-visible{outline:3px solid #2048c4;outline-offset:3px}</style>';
 const homeBody=tail;
 put('index.html',seoHead(homeMeta)+commonCss+homeBody);
 const sitemap=[origin+'/'];
 function writeRoute(path,route,m,body){
  const hid=homeBody.replace('<main id="main">','<main id="main" hidden>').replace('<main class="route-main" id="route-main" hidden></main>','<main class="route-main" id="route-main">'+body+'</main>');
  const cleanLinks=hid.replace(/href="(#\/[^"]*)"/g,(all,h)=>'href="/'+h+'"');
  put(path.slice(1),seoHead(m,route)+commonCss+cleanLinks);sitemap.push(origin+path);
 }
 for(const a of articles){const path=routes['#/yazi/'+a.slug],url=origin+path,cover=safeImage(a.cover),image=cover.startsWith('/')?origin+cover:origin+hero;const description=a.dek||String(a.body).replace(/\s+/g,' ').slice(0,155);writeRoute(path,'#/yazi/'+a.slug,{title:a.title+' · Elifçe',description,url,image,type:'article',schema:{'@context':'https://schema.org','@type':'Article',headline:a.title,description,author:{'@type':'Person',name:'Elif Gevrekçi'},datePublished:a.date||undefined,inLanguage:'tr',image,mainEntityOfPage:url}},articleSnapshot(a))}
 for(const a of issues){const path=routes['#/hayret/'+a.id],url=origin+path,description=a.intro||a.title,cover=a.original&&magPages[0]?magPages[0]:safeImage(a.cover),image=cover&&cover.startsWith('/')?origin+cover:origin+hero;const transcript=a.id==='2027-01'&&hasJanuary?'<p><a href="/hayret/2027-01-metin.html">17 sayfanın okunabilir metni</a></p>':'';writeRoute(path,'#/hayret/'+a.id,{title:a.title+' · Hayret Mecmuası · Elifçe',description,url,image,schema:{'@context':'https://schema.org','@type':'PublicationIssue',name:a.title,issueNumber:a.number,isPartOf:{'@type':'Periodical',name:'Hayret Mecmuası'},inLanguage:'tr',url}},'<article class="transcript"><a href="/">← Elifçe’ye dön</a><h1>'+esc(a.title)+'</h1><p>Hayret Mecmuası · '+esc(a.month)+'</p><p>'+esc(description)+'</p>'+transcript+(a.hasPdf?'<p><a href="/content/hayret/'+a.id+'/issue.pdf">PDF olarak oku</a></p>':'')+'</article>')}
 if(hasJanuary){
  const path='/hayret/2027-01-metin.html',url=origin+path,title='Güzelliğin Ahlakı — erişilebilir metin · Hayret Mecmuası',description='Hayret Mecmuası Ocak 2027 sayısının 17 sayfalık okunabilir metin sürümü.';
  const nav='<nav aria-label="Sayfalar">'+magText.map((_,i)=>'<a href="#sayfa-'+(i+1)+'">'+(i+1)+'</a>').join('')+'</nav>';
  const body='<body><main class="transcript" id="main"><p><a href="/hayret/2027-01.html">← Mecmuaya dön</a> · <a href="/">Elifçe</a></p><h1>Güzelliğin Ahlakı</h1><p>Hayret Mecmuası · Ocak 2027 · Metin sürümü</p>'+nav+magText.map((t,i)=>'<section id="sayfa-'+(i+1)+'" aria-labelledby="baslik-'+(i+1)+'"><h2 id="baslik-'+(i+1)+'">Sayfa '+(i+1)+'</h2><pre>'+esc(t.trim().replace(/[ \t]{3,}/g,' ').replace(/\n{3,}/g,'\n\n'))+'</pre></section>').join('')+'<p><a href="#main">Başa dön</a></p></main></body></html>';
  put(path.slice(1),seoHead({title,description,url,image:origin+magPages[0],schema:{'@context':'https://schema.org','@type':'WebPage',name:title,url,inLanguage:'tr'}})+commonCss+'</head>'+body);sitemap.push(url)
 }
 put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
 put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+sitemap.map(url=>'<url><loc>'+esc(url)+'</loc></url>').join('')+'</urlset>\n');
 let rss=read('rss.xml');for(const a of articles)rss=rss.replaceAll(origin+'/#/yazi/'+encodeURIComponent(a.slug),origin+routes['#/yazi/'+a.slug]);put('rss.xml',rss);
 put('cms-public.js',js);
 return files;
}

export async function optimizePublic(files){
 let sharp;try{sharp=require('sharp')}catch{const {execFileSync}=await import('node:child_process');const {resolve}=await import('node:path');const dir=resolve(process.cwd(),'.elif-build-deps');execFileSync('npm',['install','--prefix',dir,'--no-save','--no-package-lock','sharp@0.34.5'],{stdio:'inherit',timeout:180000});sharp=createRequire(resolve(dir,'package.json'))('sharp')}const optimizations=new Map(),heroVariants=[];
 const html=files.get('index.html').toString('utf8'),hero=html.match(/<div class="hero-art"><img src="\/([^"]+)"/)?.[1];
 for(const [name,b] of [...files]){
  if(!/^assets\/[a-f0-9]{64}\.(png|webp|jpg)$/.test(name)&&name!=='bir-hayata-sigmayan-hayatlar.webp')continue;
  if(b.length<370*1024&&name!==hero)continue;
  const m=await sharp(b).metadata();
  // Do not reduce magazine page text or source sprite dimensions.
  if(m.width===1023&&m.height===1406)continue;
  const out=await sharp(b).webp({quality:name===hero?82:85,effort:5}).toBuffer();
  if(out.length<b.length*0.94)optimizations.set(name,out);
 }
 if(hero&&files.has(hero))for(const width of [480,760])heroVariants.push([width,await sharp(files.get(hero)).resize({width,withoutEnlargement:true}).webp({quality:79,effort:5}).toBuffer()]);
 return {optimizations,heroVariants};
}

import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,dirname,sep} from 'node:path';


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
const files=new Map(paths.map(([dest,file])=>[dest.slice(out.length+1).split(sep).join('/'),file]));
if(!files.has('public-app.js')) {const opt=await optimizePublic(files);enhancePublic(files,opt);}
manifest.files=[...files].map(([name,b])=>({name,bytes:b.length,sha256:sha(b)}));
const finalManifest=Buffer.from(JSON.stringify(manifest,null,2));
rmSync(out,{force:true,recursive:true});mkdirSync(out,{recursive:true});
for(const [name,file] of files){const dest=resolve(out,name);if(!dest.startsWith(out+sep))throw Error('Escaping output');mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,file)}
writeFileSync(resolve(out,'release-manifest.json'),finalManifest);
console.log('Verified '+paths.length+' input files; produced '+files.size+' public SEO/performance files plus release manifest.');
