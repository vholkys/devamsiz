# Devamsız

Üniversite öğrencileri için sade, reklamsız ve ücretsiz devamsızlık takip uygulaması.
Minimal, free, and ad-free university attendance tracker.

- **Aç → dokun → kapat:** Sadece ders adı, toplam hak ve isteğe bağlı blok ders adımı (`+1`, `+2`, `+3`).
- **Yerel-öncelikli (Offline-first):** Giriş zorunluluğu yok; veriler cihazda saklanır, çevrimdışı çalışır.
- **İsteğe bağlı bulut eşitleme:** Ayarlar üzerinden e-postayla giriş yapılır. Google, yapılandırıldığında görünür. Misafir derslerinin aktarımı onay gerektirir.
- **Dönem arşivi:** "Yeni Dönem Başlat" ile eski dersler salt okunur arşive taşınır.
- **Türkçe & İngilizce:** Telefon/tarayıcı diline göre otomatik.
- **Açık / Koyu tema** + dinamik risk renkleri (Yeşil → Sarı → Kırmızı).

## Kurulum ve Geliştirme (Windows PowerShell)

> PowerShell betik kısıtlaması nedeniyle `npm.cmd` / `npx.cmd` kullanın.

```powershell
npx.cmd @expo/agent-cli install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# .env içine Supabase URL ve publishable key girin
npx.cmd @expo/agent-cli dev --web
```

## Test ve Doğrulama

```powershell
npx.cmd @expo/agent-cli typecheck
npx.cmd @expo/agent-cli lint
npm.cmd test -- --runInBand
npm.cmd run export:web
npm.cmd run test:web
npx.cmd @expo/agent-cli smoke --android
```

Web testi yerel Chrome ve geçici bir profille çalışır. Hesap senaryolarında Supabase yanıtlarını taklit eder. Gerçek hesap oluşturmaz veya silmez. Çevrimdışı kullanım için `npm.cmd run export:web` komutunu kullanın. Bu komut Expo çıktısından sürüme özel önbellek listesini de üretir.

## Dağıtım

Ücretsiz Android APK (GitHub Releases) ve iPhone/Web PWA dağıtım adımları için [DISTRIBUTION.md](./DISTRIBUTION.md) dosyasına bakın.

Mimari ve ürün kararları için [PROJECT_DECISIONS.md](./PROJECT_DECISIONS.md) dosyasına bakın.
