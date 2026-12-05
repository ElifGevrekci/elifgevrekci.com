# elifçe. — elifgevrekci.com

Elif Gevrekçi'nin kişisel sitesi. GitHub'a yapılan her değişiklik Vercel'de 1–2 dakika içinde otomatik yayına çıkar.

## Yeni yayın eklemek (GitHub sitesinden)

1. `yayinlar` klasörüne gir → **Add file → Create new file**.
2. Dosya adı: `yayinin-adi.md` (küçük harf, Türkçe karakter ve boşluk yok, kelimeler arasında `-`). Bu ad yayının adresi olur: `elifgevrekci.com/yayinlar/yayinin-adi`.
3. En üste şu bilgi bölümünü yaz, altına yazını ekle:

```
---
başlık: Yayının başlığı
tarih: 2026-12-05
salon: Opus
seri: Aklın Mimarisi
özet: Kartlarda ve Google'da görünen bir iki cümle.
---

Yazının kendisi buradan başlar.
```

4. **Commit changes** → birkaç dakika içinde yayında.

Hazır şablon ve biçimlendirme örnekleri: `yayinlar/_ornek.md`.

### Bilgi alanları

| Alan | Zorunlu | Açıklama |
|---|---|---|
| `başlık` | evet | Yayının başlığı |
| `tarih` | evet | `YYYY-AA-GG` (ör. `2026-12-05`) |
| `salon` | evet | Vita, Sophia, Poiesis, Opus, Bibliotheca, Exploratio, Ego |
| `seri` | hayır | Salonun 3 serisinden biri (aşağıda) |
| `özet` | hayır | Yoksa yazının başından otomatik alınır |
| `kapak` | hayır | Ör. `img/yayinlar/gorsel.jpg` |
| `etiketler` | hayır | Virgülle ayrılmış |
| `taslak` | hayır | `evet` yazarsan yayın sitede görünmez |

### Salonlar ve serileri

- **Vita** — Yaşama Övgü · Başka Bir Hayat · Duyuların Hafızası
- **Sophia** — Merakın Anatomisi · Birbirine Ait Olmayan Şeyler · Bilmediğimi Bile Bilmiyordum
- **Poiesis** — Acemilik Deneyleri · Mürekkep ve Hayal · Bitmemiş Eserler
- **Opus** — Aklın Mimarisi · Makine ve Ruh · Proje Anatomileri
- **Bibliotheca** — Satır Aralarında · Perdenin Ötesinde · Sahnenin Hafızası
- **Exploratio** — Dünyayı Yeniden Görmek · Başka Coğrafyalar · Sıradan Şeylerin Müzesi
- **Ego** — Bitmemiş Otoportre · Kendime Mektuplar · Yaşanmışlığın Kanıtları

### Görsel eklemek

`img/yayinlar` klasörüne **Add file → Upload files** ile yükle. Yazıda: `![açıklama](/img/yayinlar/dosya.jpg)`

### Bir hata yaparsam?

Bilgi bölümünde bir yanlışlık olursa (ör. salon adı yanlış yazılmışsa) Vercel yeni sürümü yayına almaz; site eski hâliyle açık kalır. Vercel'deki hata mesajı hangi dosyada ne yanlış olduğunu Türkçe söyler.

## Footer ve iletişim bilgileri

`site.config.json` dosyasındaki `eposta` ve `sosyal` alanlarını doldur; boş olanlar footer'da görünmez.

## Yapı

- `index.html` — Atrium ve salonlar (müze)
- `yayinlar/*.md` — yayınlar
- `build.mjs` — yayın sayfalarını, arşivi, RSS ve site haritasını üretir (`npm run build` → `dist/`)
- `assets/site.css` — yayın sayfaları ve footer tasarımı
