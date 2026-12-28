# elifçe. — elifgevrekci.com

Kamusal site sürümü. Özel Yayın Masası (CMS), kullanıcı veritabanı, taslaklar, oturum bilgileri ve Vercel kimlik bilgileri bu depoya eklenmez.

## Yayın
CMS'den hazırlanan statik kamusal paket, doğrulanmış dosyaları içeren release-manifest.json ile birlikte depoda eşitlenebilir. Vercel build-public.mjs ile yalnızca manifestteki dosyaları SHA-256 ve boyut doğrulamasından sonra dist klasörüne üretir. Ocak 2027 sayısının iki kamusal adresi aynı PDF'yi sunar.

`node build-public.mjs` — doğrulama ve statik çıktı.

Önceki yönteme ait build.mjs, package.json ve yayinlar gibi dosyalar geçmiş uyumluluğu için korunur, yeni kamusal build çıktısına alınmaz. Bir sonraki yayın öncesinde yeni manifestle birlikte güncelleme gerekir.
