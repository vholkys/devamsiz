# Devamsız

Üniversite öğrencileri için sade, reklamsız, tamamen yerel ve `$0` maliyetli devamsızlık takip uygulaması.
Minimal, free, ad-free, 100% local-first university attendance tracker.

- **Aç → dokun → kapat:** Sadece ders adı, toplam hak ve isteğe bağlı blok ders adımı (`+1`, `+2`, `+3`).
- **Sıfır kişisel veri / hesap yok:** Kayıt, e-posta veya sunucu yok; tüm veriler yalnızca kendi cihazında saklanır.
- **Yerel yedekleme (`.json`):** Ayarlar'dan tek tıkla yedek indir ve başka cihaza geri yükle.
- **Dönem arşivi:** "Yeni Dönem Başlat" ile eski dersler salt okunur arşive taşınır.
- **Türkçe & İngilizce:** Telefon/tarayıcı diline göre otomatik.
- **Açık / Koyu tema** + dinamik risk renkleri (Yeşil → Sarı → Kırmızı).

## Kurulum ve Geliştirme (Windows PowerShell)

> PowerShell betik kısıtlaması nedeniyle `npm.cmd` / `npx.cmd` kullanın.

```powershell
npm.cmd install
npx.cmd expo start
```

## Test ve Doğrulama

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test -- --watchAll=false
npm.cmd run export:web
npm.cmd run test:web
```

## Dağıtım (`$0`)

Ücretsiz Android APK (GitHub Actions / Releases) ve iPhone/Web PWA (Vercel Hobby) adımları için [DISTRIBUTION.md](./DISTRIBUTION.md) dosyasına bakın.

Gizlilik ve Veri Sorumlusu olmama mimarisi için [KVKK_UYUM.md](./KVKK_UYUM.md) dosyasına bakın.
