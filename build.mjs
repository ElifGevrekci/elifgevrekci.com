// elifçe. — yayın üreticisi
// yayinlar/*.md dosyalarını okur; dist/ klasörüne siteyi, yayın sayfalarını,
// arşivi, yayinlar.json, sitemap.xml, rss.xml ve robots.txt dosyalarını yazar.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { marked } from 'marked';

const ROOT = process.cwd();
const OUT = join(ROOT, 'dist');
const cfg = JSON.parse(readFileSync(join(ROOT, 'site.config.json'), 'utf8'));
const SITE = cfg.alanAdi.replace(/\/$/, '');

// Salonlar ve serileri (index.html ile aynı sırada)
export const SALONLAR = [
  { ad: 'Vita', alt: 'Yaşama sanatı', bg: '#65742C', fg: '#F2E8CB', vurgu: '#F4B943',
    seriler: ['Yaşama Övgü', 'Başka Bir Hayat', 'Duyuların Hafızası'] },
  { ad: 'Sophia', alt: 'Merakın anatomisi', bg: '#2048C4', fg: '#EDE5D4', vurgu: '#F4B943',
    seriler: ['Merakın Anatomisi', 'Birbirine Ait Olmayan Şeyler', 'Bilmediğimi Bile Bilmiyordum'] },
  { ad: 'Poiesis', alt: 'Yaratım atölyesi', bg: '#E34C89', fg: '#37281F', vurgu: '#F3C5D6',
    seriler: ['Acemilik Deneyleri', 'Mürekkep ve Hayal', 'Bitmemiş Eserler'] },
  { ad: 'Opus', alt: 'Aklın mimarisi', bg: '#175D59', fg: '#EDE5D4', vurgu: '#A8D6B5',
    seriler: ['Aklın Mimarisi', 'Makine ve Ruh', 'Proje Anatomileri'] },
  { ad: 'Bibliotheca', alt: 'Başkalarının dünyaları', bg: '#49252E', fg: '#E3D5BA', vurgu: '#E8BFA0',
    seriler: ['Satır Aralarında', 'Perdenin Ötesinde', 'Sahnenin Hafızası'] },
  { ad: 'Exploratio', alt: 'Dünyadan toplanan parçalar', bg: '#C18B32', fg: '#37281F', vurgu: '#B9D8E8',
    seriler: ['Dünyayı Yeniden Görmek', 'Başka Coğrafyalar', 'Sıradan Şeylerin Müzesi'] },
  { ad: 'Ego', alt: 'Bitmemiş otoportre', bg: '#BA302C', fg: '#EDE5D4', vurgu: '#F3C5D6',
    seriler: ['Bitmemiş Otoportre', 'Kendime Mektuplar', 'Yaşanmışlığın Kanıtları'] },
];
const ROMA = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

const tr = s => s.toLocaleLowerCase('tr-TR').trim();
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const slugify = s => tr(s).replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const tarihYaz = d => `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

// ---- Ön bilgi (front matter) okuyucu ----
function okuYayin(dosya) {
  const ham = readFileSync(dosya, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = ham.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${basename(dosya)}: Dosyanın başında --- ile başlayan bilgi bölümü yok.`);
  const meta = {};
  for (const satir of m[1].split('\n')) {
    const k = satir.match(/^\s*([A-Za-zçğıöşüÇĞİÖŞÜ_]+)\s*:\s*(.*)$/);
    if (!k) continue;
    let v = k[2].trim().replace(/^["'](.*)["']$/, '$1');
    meta[tr(k[1])] = v;
  }
  return { meta, govde: m[2] };
}

function yayinlariTopla() {
  const klasor = join(ROOT, 'yayinlar');
  if (!existsSync(klasor)) return [];
  const sonuc = [];
  const hatalar = [];
  for (const f of readdirSync(klasor).filter(f => f.endsWith('.md') && !f.startsWith('_')).sort()) {
    try {
      const { meta, govde } = okuYayin(join(klasor, f));
      if (['evet', 'true', 'yes'].includes(tr(meta.taslak || ''))) continue;
      const baslik = meta['başlık'] || meta.baslik;
      if (!baslik) throw new Error('"başlık" eksik.');
      const tarihHam = meta.tarih;
      if (!tarihHam || !/^\d{4}-\d{2}-\d{2}$/.test(tarihHam)) throw new Error('"tarih" YYYY-AA-GG biçiminde olmalı (ör. 2026-12-05).');
      const tarih = new Date(tarihHam + 'T00:00:00Z');
      const salon = SALONLAR.find(s => tr(s.ad) === tr(meta.salon || ''));
      if (!salon) throw new Error(`"salon" şunlardan biri olmalı: ${SALONLAR.map(s => s.ad).join(', ')}.`);
      const seriHam = meta.seri || '';
      const seri = seriHam ? salon.seriler.find(x => tr(x) === tr(seriHam)) : '';
      if (seriHam && !seri) throw new Error(`"seri", ${salon.ad} salonunda şunlardan biri olmalı: ${salon.seriler.join(', ')}.`);
      const slug = slugify(meta.adres || f.replace(/\.md$/, ''));
      const html = marked.parse(govde, { gfm: true, breaks: false });
      const metin = govde.replace(/[#>*_`\[\]\(\)!-]/g, ' ');
      const kelime = metin.split(/\s+/).filter(Boolean).length;
      const ozet = meta['özet'] || meta.ozet || metin.replace(/\s+/g, ' ').trim().slice(0, 160);
      let kapak = meta.kapak || '';
      if (kapak && !/^https?:\/\//.test(kapak) && !kapak.startsWith('/')) kapak = '/' + kapak;
      sonuc.push({ slug, baslik, tarih, tarihHam, salon, seri, ozet, kapak, html, sure: Math.max(1, Math.round(kelime / 200)), etiketler: (meta.etiketler || '').split(',').map(s => s.trim()).filter(Boolean) });
    } catch (e) { hatalar.push(`• ${f}: ${e.message}`); }
  }
  if (hatalar.length) { console.error('Yayın hatası:\n' + hatalar.join('\n')); process.exit(1); }
  const goruldu = new Set();
  for (const y of sonuc) { if (goruldu.has(y.slug)) { console.error(`Aynı adrese sahip iki yayın var: ${y.slug}`); process.exit(1); } goruldu.add(y.slug); }
  return sonuc.sort((a, b) => b.tarih - a.tarih || a.baslik.localeCompare(b.baslik, 'tr'));
}

// ---- Ortak parçalar ----
const SOSYAL_AD = { linkedin: 'LinkedIn', instagram: 'Instagram', github: 'GitHub', medium: 'Medium', x: 'X' };
export function footerHTML(yayinlar) {
  const sosyal = Object.entries(cfg.sosyal || {}).filter(([, v]) => v).map(([k, v]) => `<li><a href="${esc(v)}" rel="me noopener" target="_blank">${esc(SOSYAL_AD[k] || k)} ↗</a></li>`).join('');
  const eposta = cfg.eposta ? `<li><a href="mailto:${esc(cfg.eposta)}">${esc(cfg.eposta)}</a></li>` : '';
  const son = yayinlar.slice(0, 4).map(y => `<li><a href="/yayinlar/${y.slug}"><span style="--c:${y.salon.bg}"></span>${esc(y.baslik)}</a></li>`).join('')
    || '<li class="bos">İlk yayınlar yolda.</li>';
  return `<footer class="colophon" role="contentinfo">
<div class="colo-top">
 <div class="colo-brand"><a href="/" class="colo-mark">${esc(cfg.marka)}</a><p>${esc(cfg.slogan)}</p>${cfg.motto ? `<small>${esc(cfg.motto)}</small>` : ''}</div>
 <nav class="colo-col" aria-label="Site"><h4>Ziyaret</h4><ul><li><a href="/">Atrium</a></li><li><a href="/salonlar">Salonlar</a></li><li><a href="/yayinlar">Yayınlar</a></li><li><a href="/hakkimda">Hakkımda</a></li></ul></nav>
 <nav class="colo-col" aria-label="Salonlar"><h4>Kalıcı sergi</h4><ul class="colo-salons">${SALONLAR.map((s, i) => `<li><a href="/salonlar/${slugify(s.ad)}"><i>${ROMA[i]}</i>${esc(s.ad)}</a></li>`).join('')}</ul></nav>
 <div class="colo-col"><h4>Son yayınlar</h4><ul class="colo-recent">${son}</ul></div>
 ${(sosyal || eposta) ? `<div class="colo-col"><h4>İletişim</h4><ul>${eposta}${sosyal}</ul></div>` : ''}
</div>
<div class="colo-bottom"><span>© ${new Date().getFullYear()} ${esc(cfg.ad)} · ${esc(cfg.konum)}</span><span><a href="/rss.xml">RSS</a> · <a href="/yayinlar">Tüm yayınlar</a> · <a href="#top" onclick="window.scrollTo({top:0,behavior:'smooth'});return false">Başa dön ↑</a></span></div>
</footer>`;
}

const ICON = `data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Crect width=%22100%22 height=%22100%22 rx=%2220%22 fill=%22%2349252e%22/%3E%3Ctext x=%2250%22 y=%2270%22 font-size=%2260%22 text-anchor=%22middle%22 fill=%22%23f9dfd5%22 font-family=%22Georgia%22%3Ee.%3C/text%3E%3C/svg%3E`;

function sayfa({ baslik, aciklama, yol, gorsel, tur = 'website', ekHead = '', govde, tema = '#49252e' }) {
  const url = SITE + yol;
  return `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(baslik)}</title><meta name="description" content="${esc(aciklama)}"><meta name="author" content="${esc(cfg.ad)}">
<link rel="canonical" href="${url}"><meta name="theme-color" content="${tema}">
<meta property="og:site_name" content="${esc(cfg.marka)}"><meta property="og:title" content="${esc(baslik)}"><meta property="og:description" content="${esc(aciklama)}">
<meta property="og:url" content="${url}"><meta property="og:type" content="${tur}"><meta property="og:locale" content="tr_TR"><meta property="og:image" content="${esc(gorsel || SITE + '/img/cover.webp')}">
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="icon" href="/assets/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.marka)} yayınları" href="/rss.xml">
<link rel="stylesheet" href="/assets/site.css">${ekHead}</head>
<body class="yayin-sayfasi"><script>try{if(localStorage.getItem('elifce-tema')==='karanlik')document.body.classList.add('night')}catch(e){}function temaDegistir(){const n=document.body.classList.toggle('night');try{localStorage.setItem('elifce-tema',n?'karanlik':'aydinlik')}catch(e){}}</script><a id="top"></a>
<header class="ybar"><a href="/" class="ybrand">${esc(cfg.marka)}</a><nav><a href="/salonlar">Salonlar</a><a href="/yayinlar">Yayınlar</a><a href="/hakkimda">Hakkımda</a><button type="button" class="tema" onclick="temaDegistir()" aria-label="Aydınlık / karanlık tema">☾ / ☀</button></nav></header>
${govde}
</body></html>`;
}

function kart(y) {
  return `<a class="ykart" href="/yayinlar/${y.slug}" data-salon="${slugify(y.salon.ad)}" style="--c:${y.salon.bg};--f:${y.salon.fg};--v:${y.salon.vurgu}">
<span class="ykart-salon">${esc(y.salon.ad)}${y.seri ? ' · ' + esc(y.seri) : ''}</span>
<h3>${esc(y.baslik)}</h3><p>${esc(y.ozet)}</p>
<span class="ykart-alt"><time datetime="${y.tarihHam}">${tarihYaz(y.tarih)}</time> · ${y.sure} dk okuma</span></a>`;
}

function yayinSayfasi(y, i, tumu) {
  const onceki = tumu[i + 1], sonraki = tumu[i - 1];
  const ayniSalon = tumu.filter(x => x !== y && x.salon === y.salon).slice(0, 3);
  const si = SALONLAR.indexOf(y.salon);
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: y.baslik, description: y.ozet, datePublished: y.tarihHam,
    inLanguage: 'tr', mainEntityOfPage: `${SITE}/yayinlar/${y.slug}`, articleSection: y.salon.ad, keywords: y.etiketler.join(', ') || undefined,
    image: y.kapak ? (y.kapak.startsWith('http') ? y.kapak : SITE + y.kapak) : `${SITE}/img/cover.webp`,
    author: { '@type': 'Person', name: cfg.ad, url: SITE + '/' }, publisher: { '@type': 'Person', name: cfg.ad } };
  const govde = `<main class="yayin" style="--c:${y.salon.bg};--f:${y.salon.fg};--v:${y.salon.vurgu}">
<section class="ybaslik">
 <nav class="yiz" aria-label="Konum"><a href="/">Atrium</a> / <a href="/salonlar/${slugify(y.salon.ad)}">${ROMA[si]} · ${esc(y.salon.ad)}</a>${y.seri ? ` / <span>${esc(y.seri)}</span>` : ''}</nav>
 <h1>${esc(y.baslik)}</h1>
 <p class="yozet">${esc(y.ozet)}</p>
 <div class="ymeta"><time datetime="${y.tarihHam}">${tarihYaz(y.tarih)}</time><span>${y.sure} dk okuma</span><span>${esc(y.salon.alt)}</span></div>
 <div class="ymuhur" aria-hidden="true">MUSÉE<br>✳<br>${y.tarih.getUTCFullYear()}</div>
</section>
${y.kapak ? `<figure class="ykapak"><img src="${esc(y.kapak)}" alt="${esc(y.baslik)}"></figure>` : ''}
<article class="ymetin">${y.html}
${y.etiketler.length ? `<p class="yetiket">${y.etiketler.map(e => `<span>#${esc(e)}</span>`).join(' ')}</p>` : ''}
<p class="yimza">— ${esc(cfg.ad)}</p></article>
<nav class="ygez" aria-label="Diğer yayınlar">
 ${onceki ? `<a href="/yayinlar/${onceki.slug}"><small>← Önceki yayın</small><b>${esc(onceki.baslik)}</b></a>` : '<span></span>'}
 ${sonraki ? `<a class="sag" href="/yayinlar/${sonraki.slug}"><small>Sonraki yayın →</small><b>${esc(sonraki.baslik)}</b></a>` : '<span></span>'}
</nav>
${ayniSalon.length ? `<section class="yilgili"><h2>${esc(y.salon.ad)} salonundan</h2><div class="ygrid">${ayniSalon.map(kart).join('')}</div></section>` : ''}
</main>
${footerHTML(tumu)}`;
  return sayfa({ baslik: `${y.baslik} — ${cfg.ad}`, aciklama: y.ozet, yol: `/yayinlar/${y.slug}`, tur: 'article',
    gorsel: y.kapak ? (y.kapak.startsWith('http') ? y.kapak : SITE + y.kapak) : '', tema: y.salon.bg,
    ekHead: `<meta property="article:published_time" content="${y.tarihHam}"><meta property="article:section" content="${esc(y.salon.ad)}"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    govde });
}

function arsivSayfasi(tumu) {
  const sayilar = Object.fromEntries(SALONLAR.map(s => [s.ad, tumu.filter(y => y.salon === s).length]));
  const govde = `<main class="arsiv">
<section class="abaslik"><small>ELİFÇE / YAYINLAR</small><h1>Yayınlar</h1><p>Yedi salondan notlar, denemeler, okumalar ve projeler. En yenisi en üstte.</p></section>
<div class="afiltre" role="toolbar" aria-label="Salona göre süz">
 <button aria-pressed="true" data-f="">Tümü <i>${tumu.length}</i></button>
 ${SALONLAR.map(s => `<button aria-pressed="false" data-f="${slugify(s.ad)}" style="--c:${s.bg}">${esc(s.ad)} <i>${sayilar[s.ad]}</i></button>`).join('')}
</div>
<div class="ygrid" id="liste">${tumu.map(kart).join('')}</div>
<p class="abos" id="bos" ${tumu.length ? 'hidden' : ''}>${tumu.length ? 'Bu salonda henüz yayın yok. Yakında burada olacak.' : 'İlk yayınlar hazırlanıyor. Çok yakında burada.'}</p>
</main>
${footerHTML(tumu)}
<script>{const b=[...document.querySelectorAll('.afiltre button')],k=[...document.querySelectorAll('#liste .ykart')],bos=document.getElementById('bos');
function f(v){b.forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.f===v)));let n=0;k.forEach(x=>{const g=!v||x.dataset.salon===v;x.hidden=!g;if(g)n++});bos.hidden=n>0;history.replaceState(null,'',v?'#'+v:location.pathname)}
b.forEach(x=>x.addEventListener('click',()=>f(x.dataset.f)));if(location.hash)f(location.hash.slice(1));}</script>`;
  return sayfa({ baslik: `Yayınlar — ${cfg.ad} · ${cfg.marka}`, aciklama: `${cfg.ad}'nin yazıları: yaşam, merak, yaratım, iş analizi ve teknoloji, kitaplar, yolculuklar ve kişisel denemeler.`, yol: '/yayinlar', govde });
}


function hakkimdaSayfasi(tumu) {
  const ACIK = {
    Vita: 'Gündelik hayatın küçük mucizeleri, ritüeller ve duyular.', Sophia: 'Felsefe, bilim ve merakın sınırlarında sorular.',
    Poiesis: 'Yazılar, öyküler, eskizler ve yaratım süreçleri.', Opus: 'İş analizi, mühendislik, veri ve teknoloji.',
    Bibliotheca: 'Kitaplar, filmler ve tiyatro üzerine notlar.', Exploratio: 'Şehirler, yolculuklar ve keşifler.', Ego: 'Kimlik, dönüşüm ve kişisel denemeler.' };
  const govde = `<main class="hakkimda">
<section class="hbaslik"><small>ELİFÇE / HAKKIMDA</small><h1>${esc(cfg.ad)}</h1>
<p class="hgiris">İş analizi, teknoloji, edebiyat, sanat ve gündelik hayatın kesişiminde yaşayan bir meraklı. Elifçe, bu dünyaların bir araya geldiği kişisel müze.</p>
<p>Endüstri mühendisiyim; iş analisti olarak çalışıyorum ve ${esc(cfg.konum)}'da yaşıyorum. Burada bir hayatın tamamlanmış hâlini değil, oluş hâlini sergiliyorum.</p>
<nav class="hatla" aria-label="Bu sayfada"><a href="#salonlar">I · Salonlar</a><a href="#yayinlar">II · Yayınlar</a></nav></section>
<section class="hbolum" id="salonlar"><div class="hbolum-bas"><small>I</small><h2>Salonlar</h2><p>Kalıcı sergi: hayatımın yedi alanı, yedi ayrı oda.</p></div>
<div class="hsalonlar">${SALONLAR.map((s, i) => `<a class="hsalon" href="/salonlar/${slugify(s.ad)}" style="--c:${s.bg};--f:${s.fg}"><span>${ROMA[i]}</span><h3>${esc(s.ad)}</h3><em>${esc(s.alt)}</em><p>${esc(ACIK[s.ad])}</p><b>Salona gir →</b></a>`).join('')}</div></section>
<section class="hbolum" id="yayinlar"><div class="hbolum-bas"><small>II</small><h2>Yayınlar</h2><p>Salonlardan çıkan yazılar: notlar, denemeler, okumalar ve projeler.</p></div>
${tumu.length ? `<div class="ygrid">${tumu.slice(0, 6).map(kart).join('')}</div>` : '<p class="abos">İlk yayınlar hazırlanıyor. Çok yakında burada.</p>'}
<p class="htumu"><a href="/yayinlar">Tüm yayınlar →</a></p></section>
</main>
${footerHTML(tumu)}`;
  return sayfa({ baslik: `Hakkımda — ${cfg.ad} · ${cfg.marka}`, aciklama: `${cfg.ad} kimdir? Endüstri mühendisi ve iş analisti; elifçe. salonları ve yayınları.`, yol: '/hakkimda', govde });
}

function rss(tumu) {
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${x(cfg.marka)} — ${x(cfg.ad)}</title><link>${SITE}/</link><description>${x(cfg.slogan)}</description><language>tr</language>
<atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
${tumu.slice(0, 30).map(y => `<item><title>${x(y.baslik)}</title><link>${SITE}/yayinlar/${y.slug}</link><guid>${SITE}/yayinlar/${y.slug}</guid><pubDate>${y.tarih.toUTCString()}</pubDate><category>${x(y.salon.ad)}</category><description>${x(y.ozet)}</description></item>`).join('\n')}
</channel></rss>`;
}

function sitemap(tumu) {
  const bugun = new Date().toISOString().slice(0, 10);
  const u = (loc, mod) => `<url><loc>${SITE}${loc}</loc><lastmod>${mod}</lastmod></url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${u('/', bugun)}
${u('/yayinlar', tumu[0]?.tarihHam || bugun)}
${u('/hakkimda', bugun)}
${u('/salonlar', bugun)}
${SALONLAR.map(s => u('/salonlar/' + slugify(s.ad), bugun)).join('\n')}
${tumu.map(y => u('/yayinlar/' + y.slug, y.tarihHam)).join('\n')}
</urlset>`;
}

// ---- Derle ----
const tumu = yayinlariTopla();
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'yayinlar'), { recursive: true });
cpSync(join(ROOT, 'img'), join(OUT, 'img'), { recursive: true });
cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
cpSync(join(ROOT, 'assets', 'favicon.ico'), join(OUT, 'favicon.ico'));

// Ana sayfa: footer ve yayın listesini yerleştir
let ana = readFileSync(join(ROOT, 'index.html'), 'utf8');
if (!ana.includes('<!--FOOTER-->')) throw new Error('index.html içinde <!--FOOTER--> işareti bulunamadı.');
ana = ana.replace('<!--FOOTER-->', footerHTML(tumu));
writeFileSync(join(OUT, 'index.html'), ana);

// Salonlar ve her salon için ayrı sayfa (aynı uygulama, kendi başlığı ve açıklamasıyla)
const ROOM_TEXT = {
  Vita: 'Gündelik hayatın küçük mucizeleri, ritüeller ve duyular.', Sophia: 'Felsefe, bilim ve merakın sınırlarında sorular.',
  Poiesis: 'Yazılar, öyküler, eskizler ve yaratım süreçleri.', Opus: 'İş analizi, mühendislik, veri ve teknoloji.',
  Bibliotheca: 'Kitaplar, filmler ve tiyatro üzerine notlar.', Exploratio: 'Şehirler, yolculuklar ve keşifler.', Ego: 'Kimlik, dönüşüm ve kişisel denemeler.' };
function kopyala(yol, baslik, aciklama) {
  let s = ana.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(baslik)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\/>/, `<meta name="description" content="${esc(aciklama)}"/>`)
    .replace(/<link rel="canonical" href="[^"]*"\/>/, `<link rel="canonical" href="${SITE}${yol}"/>`)
    .replace(/<meta property="og:title" content="[^"]*"\/>/, `<meta property="og:title" content="${esc(baslik)}"/>`)
    .replace(/<meta property="og:description" content="[^"]*"\/>/, `<meta property="og:description" content="${esc(aciklama)}"/>`)
    .replace(/<meta property="og:url" content="[^"]*"\/>/, `<meta property="og:url" content="${SITE}${yol}"/>`);
  const dosya = join(OUT, yol.slice(1) + '.html');
  mkdirSync(join(dosya, '..'), { recursive: true });
  writeFileSync(dosya, s);
}
kopyala('/salonlar', `Salonlar — ${cfg.ad} · ${cfg.marka}`, 'Yedi salon, yedi dünya: Vita, Sophia, Poiesis, Opus, Bibliotheca, Exploratio ve Ego.');
for (const s of SALONLAR) kopyala('/salonlar/' + slugify(s.ad), `${s.ad} — ${s.alt} · ${cfg.ad}`, `${s.ad} salonu: ${ROOM_TEXT[s.ad]}`);

for (const [i, y] of tumu.entries()) writeFileSync(join(OUT, 'yayinlar', y.slug + '.html'), yayinSayfasi(y, i, tumu));
writeFileSync(join(OUT, 'yayinlar.html'), arsivSayfasi(tumu));
writeFileSync(join(OUT, 'hakkimda.html'), hakkimdaSayfasi(tumu));
writeFileSync(join(OUT, 'yayinlar.json'), JSON.stringify(tumu.map(y => ({ adres: '/yayinlar/' + y.slug, baslik: y.baslik, tarih: y.tarihHam, tarihYazi: tarihYaz(y.tarih), salon: y.salon.ad, seri: y.seri || '', ozet: y.ozet, sure: y.sure, kapak: y.kapak })), null, 1));
writeFileSync(join(OUT, 'rss.xml'), rss(tumu));
writeFileSync(join(OUT, 'sitemap.xml'), sitemap(tumu));
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`✓ ${tumu.length} yayın derlendi → dist/`);
