# Devamsız — Gizlilik & Veri Sorumlusu Olmaktan Kaçınma Mimarisi

> **Kesin ürün kararı (28 Aralık 2026):** Geliştirici **Veri Sorumlusu olmak istemediği** için uygulamada **hesap, e-posta ve bulut senkronizasyonu varsayılan olarak tamamen KAPALIDIR** (`EXPO_PUBLIC_CLOUD_SYNC_ENABLED=false`, yalnızca açıkça `true` verilirse açılır).

---

## Bu Karar Ne Sağlıyor?

- **0 Kişisel Veri Toplama:** Ad, e-posta, şifre, konum, rehber, cihaz kimliği, reklam kimliği, analitik veya çerez **toplanmaz**.
- **0 Sunucu İsteği:** `src/lib/supabase.ts` içinde Supabase istemcisi hiç başlatılmaz (`supabase = null`).
- **0 Yurt Dışı Veri Aktarımı:** Türkiye dışındaki veya içindeki hiçbir sunucuya kullanıcı verisi gitmez; KVKK m. 9 **Standart Sözleşme / 5 iş günü Kurum bildirimi** ve **VERBİS** yükümlülüğü doğmaz.
- **Taşınabilirlik:** Cihaz değişimi veya iPhone Safari 7 gün ITP temizliğine karşı Ayarlar → **Yedek İndir (.json)** / **Yedekten Geri Yükle** kullanılır.
- **Sorumluluk Reddi:** Ayarlar'da ve `public/privacy.html` sayfasında uygulamanın resmi üniversite yoklama ve OBS kayıtlarının yerine geçmediği açıkça belirtilir.

## İleride E-posta / Bulut Eşitleme Açılmak İstenirse

> *Genel bilgilendirmedir; avukat görüşü yerine geçmez.*

1. Bireysel geliştiriciler de sunucuda e-posta tutmaya başladığında KVKK kapsamında **Veri Sorumlusu** olur.
2. Supabase AB (Frankfurt, `eu-central-1`) yurt dışı sunucu olduğu için 2024 KVKK m. 9 değişikliğine göre sürekli aktarımda **Standart Sözleşme + 5 iş günü içinde KVKK Kurumu'na bildirim** gerekir.
3. Yalnızca bu hukuki süreçler tamamlanırsa `.env` / hosting ortam değişkenlerinde `EXPO_PUBLIC_CLOUD_SYNC_ENABLED=true` verilebilir; mevcut kod ve testler buna hazırdır.
