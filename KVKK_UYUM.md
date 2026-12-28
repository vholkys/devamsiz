# Devamsız — KVKK (6698 Sayılı Kanun) Uyum ve Risk Önleme Rehberi

> **Uyarı:** Bu belge genel teknik ve mevzuat bilgilendirmesidir; resmi hukuki danışmanlık (avukat görüşü) yerine geçmez. Ticari kullanıma veya geniş kitlelere bulut eşitlemeli yayına geçmeden önce bir KVKK uzmanından görüş almanız önerilir.

---

## 1. Bireysel Geliştirici Olmak Muafiyet Sağlar mı?

**Hayır.** 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında gerçek kişi/bağımsız geliştiriciler de kullanıcıların e-posta, ad veya kullanım verilerini sunucuda topladıkları anda **Veri Sorumlusu** sıfatı taşır. Şirket olmamak, Aydınlatma Yükümlülüğü veya veri güvenliği tedbirlerinden muafiyet sağlamaz.

---

## 2. En Kritik Risk: 2024 KVKK Madde 9 (Yurt Dışına Veri Aktarımı)

Temmuz 2024'te yürürlüğe giren değişiklikle birlikte **açık rıza tek başına sürekli yurt dışına veri aktarımı için yeterli olmaktan çıkmıştır.**

- Supabase sunucuları **Avrupa Birliği (Frankfurt, `eu-central-1`)** bölgesinde olsa bile Türkiye sınırları dışındadır.
- Eğer herkese açık bir sürümde kullanıcıların e-posta adreslerini ve ders kayıtlarını Supabase'de saklarsanız, bu **KVKK m. 9 kapsamında sürekli yurt dışına veri aktarımı** sayılır.
- Bu durumda veri sorumlusu ile veri işleyen (Supabase) arasında Kurul tarafından yayımlanan **Standart Sözleşme** imzalanması ve **imza tarihinden itibaren 5 iş günü içinde KVKK Kurumu'na bildirilmesi** gerekir.

---

## 3. En Güvenli ve `$0` Çözüm: Yerel Mod (Sıfır Aktarım)

Bu projeye eklenen **`EXPO_PUBLIC_CLOUD_SYNC_ENABLED`** anahtarı tam olarak bu riski sıfırlamak için tasarlanmıştır:

| Mod | Ortam Değişkeni | Veri Nerede? | KVKK m. 9 Riski |
| :--- | :--- | :--- | :--- |
| **Yerel Mod (Herkese Açık Paylaşım İçin Önerilen)** | `EXPO_PUBLIC_CLOUD_SYNC_ENABLED=false` | Yalnızca kullanıcının telefonunda + `.json` yedek dosyası | **Sıfır (0 veri işleme, 0 yurt dışı aktarım)** |
| **İsteğe Bağlı Bulut Modu** | `EXPO_PUBLIC_CLOUD_SYNC_ENABLED=true` | Cihaz + Supabase AB (`eu-central-1`) | Standart Sözleşme + 5 iş günü bildirim gerektirir |

**Pratik öneri:** Arkadaş çevreniz veya genel kullanıcılar için APK/PWA yayınlarken **`EXPO_PUBLIC_CLOUD_SYNC_ENABLED=false`** kullanın. Uygulama zaten giriş gerektirmeden, çevrimdışı ve `.json` yedek indir/geri yükle özelliğiyle eksiksiz çalışır. Geliştirici olarak elinizde kimsenin e-postası veya verisi bulunmaz; bu da KVKK şikâyet ve ceza riskini fiilen ortadan kaldırır.

---

## 4. Uygulamaya Eklenen Teknik ve Hukuki Önlemler

1. **Veri Minimizasyonu:** Konum, rehber, kamera, cihaz reklam kimliği, özel nitelikli veri (sağlık, biyometrik vb.), üçüncü taraf analitik SDK veya reklam ağı **yoktur**.
2. **Ayrı ve İşaretlenmemiş Açık Rıza (`app/auth.tsx`):** Bulut modu açıkken kayıt ekranında **Aydınlatma Metni** ile **Açık Rıza kutucuğu** birbirinden ayrılmıştır (KVKK Kurul ilke kararlarına uygun). Kutucuk varsayılan olarak boş gelir; kullanıcı işaretlemeden kayıt olamaz.
3. **Uygulama İçi KVKK Aydınlatma Metni (`src/components/KvkkModal.tsx` & `public/privacy.html`):** İnternet yokken bile Ayarlar'dan erişilebilen tam Türkçe/İngilizce aydınlatma metni (Veri sorumlusu, yerel çalışma, işlenen veriler, yurt dışı aktarım, KVKK m. 11 hakları, imha).
4. **Sorumluluk Reddi (Disclaimer):** Hem Ayarlar'ın altında hem aydınlatma metninde uygulamanın resmi üniversite yoklama/OBS kayıtlarının yerine geçmediği açıkça belirtilir.
5. **Teknik Güvenlik (KVKK m. 12):**
   - Tüm Supabase tablolarında Row Level Security (RLS) aktif (`0 güvenlik uyarısı`).
   - `service_role` anahtarı uygulamada hiç kullanılmaz; yalnızca güvenli Edge Function içindedir.
   - Ayarlar → **Hesabımı ve verilerimi sil** ile tüm bulut verileri kalıcı olarak silinebilir.
   - Çoklu hesap kullanan ortak cihazlarda hesap verileri birbirinden izole edilir (`src/sync/storage.ts`).
6. **VERBİS Durumu:** Yıllık çalışan sayısı 50'den az, mali bilanço toplamı 100 milyon TL'den az olan ve ana faaliyeti özel nitelikli kişisel veri işlemek olmayan veri sorumluları VERBİS kaydından muaftır. Devamsız özel nitelikli veri işlemez.
7. **Kişisel İletişim Adresi:** İsteğe bağlı olarak `.env` veya Vercel/GitHub Variables içine `EXPO_PUBLIC_CONTACT_EMAIL` ekleyerek aydınlatma metninde kendi iletişim e-postanızı gösterebilirsiniz (GitHub'a düz metin kişisel telefon/adres koymayın).
