# Devamsız güncelleme planı

**28 Aralık 2026 · Uygulama `$0` maliyetle, sıfır kişisel veri toplayan tam yerel sürüm olarak CANLIYA ALINDI.**

## Canlı Bağlantılar

- **iPhone & Web (PWA):** https://devamsiz-gilt.vercel.app *(iPhone Safari → Paylaş → Ana Ekrana Ekle)*
- **Android APK (`v1.0.2`):** https://github.com/vholkys/devamsiz/releases/latest/download/Devamsiz.apk
- **GitHub Deposu (Public):** https://github.com/vholkys/devamsiz

## Son eklenenler (Sıfır Kişisel Veri & Ücretsiz Dağıtım)

- **Tam Yerel Mod (0 Kişisel Veri / 0 Veri Sorumlusu):** `src/lib/supabase.ts` içinde bulut eşitleme `=== 'true'` şartına bağlandı; Ayarlar'dan bulut giriş bölümü gizlendi, `/auth` yalnızca yerel mod bilgi ekranı gösterir, `.env` ve `dist/` içine hiçbir Supabase adresi gömülmez.
- **Gizlilik & Sorumluluk Reddi:** `public/privacy.html`, `KvkkModal` ve [KVKK_UYUM.md](./KVKK_UYUM.md) sıfır veri toplamaya göre güncellendi.
- **Yerel `.json` Yedekleme/Geri Yükleme:** `src/utils/backup.ts` + birim testleri + Ayarlar içi indir/yükle ve iPhone Safari 7 gün ITP uyarısı.
- **Ücretsiz Android APK Hattı:** `.github/workflows/android-apk.yml` (`$0` GitHub Actions derlemesi) ve güncellenmiş [DISTRIBUTION.md](./DISTRIBUTION.md).

## Son doğrulama

| Kontrol | Sonuç |
| --- | --- |
| Expo tip ve lint denetimleri | Geçti. Önceki 12 lint hatası giderildi. |
| Jest | 3 test paketi, 40 test geçti. |
| Web derlemesi | `npm.cmd run export:web` ile 33 dosyalık çevrimdışı önbellek üretildi. |
| Chrome | Türkçe ve İngilizce form doğrulaması, birim kilidi, risk eşikleri, geri alma ve ilk çevrimdışı yeniden açılış geçti. Bozuk sürüm kurulmadı ve sonraki güncelleme verileri korudu. |
| Test sunucusuyla hesap işlemleri | İki hesap, ilk giriş, iki ayrı aktarım tercihi, çıkış, silme ve parola yenileme geçti. |
| Canlı Supabase | Salt okunur ayar kontrolünde e-posta ve e-posta onayı açık, Google kapalı. Gerçek hesap ve e-posta teslimi sınanmadı. |
| Android | JavaScript paketi derlendi. `adb` bulunamadığı için cihaz açılışı, bağlantı dönüşleri ve PWA ile karşılıklı test bekliyor. APK üretilmedi. |
| Dağıtım | Yerel Git uzak adresi yok. Planlanan herkese açık depo sorgusu 404 döndürdü. Expo oturumu ve Vercel proje bağlantısı bulunamadı. Yayın yapılmadı. |

**Eski veriler** — Uygulama ilk açıldığında önceki yerel kayıtları ayırır. Farklı hesapları içeren veya hesabı belirlenemeyen eski eşitleme kayıtları `@devamsiz/unassigned_v1` alanında korunur. Bu kopya otomatik olarak gösterilmez veya buluta gönderilmez. Böyle bir kopya bulunursa sahipliği netleştirilmeden taşınmamalıdır.

## Amaç

İlk hedef, öğrencinin tek dokunuşla kaydettiği devamsızlığı uygulamayı yeniden açtığında ve başka bir cihazda doğru görmesi.

## Onaylanan kararlar

1. **Önce güvenilirlik.** Kayıt ve eşitleme sorunlarını gider. Önce web uygulamasını (PWA), ardından Android APK’yı doğrulayıp yayınla.
2. **Misafir dersleri için izin iste.** Boş cihazda hesabın aktif dönemini doğrudan aç. Misafir dersleri varsa aktarmadan önce sor.
3. **Hesapları ayrı tut.** Çıkışta hesap derslerini gizle ve misafir alanına dön. Bekleyen kayıtları yalnızca ait oldukları hesapta eşitle.
4. **Geçmişin anlamını koru.** İlk hareketten sonra dersin birimini kilitle. Tek dokunuşla limite ulaşacak veya limiti aşacak dersi, kullanım sıfırken de “Kritik” göster.

**Sadelik kuralı** — Ana ekran ve tek dokunuşlu sayaç korunacak. Giriş isteğe bağlı kalacak. Normal kullanımda ek onay, yeni sekme veya kurulum adımı olmayacak. Ders programı, bildirim, yüzde hesabı ve ücretli hizmetler kapsam dışında.

## 1. Kayıt ve eşitleme

- [x] **Hızlı dokunuşları koru.** Eski bir eşitleme yanıtı daha yeni yerel hareketlerin üzerine yazabiliyor. Bekleyen işlemleri cihazda sakla, yeni hareketleri koruyarak birleştir ve kuyruk boşalana kadar eşitle. Tüm kayıtlar gönderilmeden “Güncel” gösterme.
- [x] **Bağlantı döndüğünde otomatik dene.** Uygulama tekrar açıldığında da bekleyen işlemleri gönder. Aynı işlem ikinci kez sayılmasın. Cihaza yazma başarısız olursa kısa bir uyarı ve yeniden deneme seçeneği göster. Okuma hatasında mevcut verinin üzerine boş kayıt yazma.
- [x] **Çift eksiltmeyi düzelt.** İki cihaz aynı devamsızlığı düşürdüğünde fazla eksiltme sonraki artıştan düşülmesin. Yalnızca ekrandaki toplamı sıfıra yuvarlamak bu sorunu çözmüyor.

**Kabul testi** — Adım 1 iken yavaş bağlantıda `+1 → +1 → Geri al` sonucu her iki cihazda 1 olmalı. Çevrimdışı eklenen kayıt, uygulama kapatılıp açıldıktan sonra otomatik ve yalnızca bir kez eşitlenmeli. Sayaç 1 iken iki cihaz da çevrimdışı `−1` yaparsa birleşimden sonra 0, sonraki `+1` ile 1 görünmeli.

İlgili dosyalar · `src/context/CoursesContext.tsx`, `src/sync/profile.ts`, `src/sync/storage.ts`, `src/sync/engine.ts`, `src/sync/merge.ts`, `src/utils/risk.ts`

## 2. İlk giriş ve ortak cihaz

- [x] Yeni kurulumun boş dönemi, daha yeni tarih taşıdığı için hesabın dolu dönemini arşive göndermesin.
- [x] Yalnızca misafir dersleri varsa tek bir soru göster. Örneğin “Bu cihazdaki 3 dersi hesabına eklemek ister misin?” Seçenekler “Ekle” ve “Ayrı tut”. Aynı adlı derslerin sayaçlarını otomatik toplama. Aktarım yarıda kalırsa kayıtları koru ve tekrar denemede çoğaltma.
- [x] Misafir ve her hesap için ayrı yerel kayıt alanı kullan. Eski kayıtlardan sahibi belirsiz olanları otomatik yükleme. Çıkıştan sonra eski eşitleme yanıtlarını ve bekleyen “Geri al” işlemini yeni oturuma uygulama.
- [x] Hesap silinirken Android’deki yerel kopyayı saklama veya silme seçimini webde de sun. Bu işlemi normal çıkıştan ayrı tut.

**Kabul testi** — Yeni telefonda giriş eski dersleri ana ekranda açmalı. “Ayrı tut” seçilirse misafir dersleri çıkışta geri gelmeli. Aynı telefonda B hesabı, A’nın derslerini ve bekleyen hareketlerini görmemeli. A tekrar giriş yaptığında kendi bekleyen kayıtları eşitlenmeli.

İlgili dosyalar · `src/context/AuthContext.tsx`, `src/context/CoursesContext.tsx`, `src/components/SettingsModal.tsx`, `src/sync/merge.ts`

## 3. Ders formu ve risk göstergesi

- [x] Geçmiş varsa saat/ders seçimini kilitle. Ad, toplam hak ve adım düzenlenebilsin. Adım değişikliği yalnızca sonraki işlemleri etkilesin.
- [x] Toplam hak ve adım için en az 0,5 ve en fazla bir ondalık basamak kabul et. Virgül ve noktayı destekle. Geçersiz değeri sessizce değiştirmeden alanın altında kısa bir açıklama göster.
- [x] Kart, detay ve ana ekran özeti aynı risk kuralını kullansın. “Son sınırda” ve “Limit aşıldı” durumları önceliğini korusun. Sıfır kullanımda her zaman “Güvende” bekleyen testi güncelle.

**Kabul testi** — Geçmişteki 3 saat, sayaç sıfırlansa bile 3 saat kalmalı. `0,25` girildiğinde `0,5` kaydedilmemeli. Hak 2 ve adım 2 ise sırasıyla 0 kullanımda “Kritik”, 2’de “Son sınırda”, 4’te “Limit aşıldı” görünmeli.

İlgili dosyalar · `src/components/CourseFormModal.tsx`, `src/context/CoursesContext.tsx`, `src/utils/risk.ts`, `src/utils/__tests__/risk.test.ts`

## 4. Yayın kontrol listesi

### Önce PWA

- [x] İlk çevrimiçi açılışta gerekli uygulama dosyalarını önbelleğe al. Mevcut ana sayfanın kullandığı beş JavaScript dosyası ilk önbellek listesinde yok. Başarısız kurulumda çalışan önceki sürümü koru.
- [x] Temiz tarayıcıda bir kez aç, bir ders ekle, uygulamayı kapat ve uçak modunda yeniden aç. Ders, sayaç ve geri alma çalışmalı. Yeni sürüme geçişte dersler korunmalı.
- [x] Yerel test sunucusuyla hesap akışlarını ve Türkçe/İngilizce form metinlerini doğrula.
- [ ] Canlı bir test hesabıyla e-posta, parola yenileme, çıkış ve silmeyi doğrula. Google sağlayıcısı etkinleştirildiğinde Google girişini de sına.
- [x] Yukarıdaki kritik senaryoları testlere ekle. Lint yapılandırmasını kalıcı hâle getir ve 12 hatayı gider. Tür kontrolünü, testleri, lint’i ve web derlemesini tekrarla.
- [x] İlk Git kaydından önce kişisel bilgileri ve ortam dosyalarını kontrol et. APK hazır olana kadar indirme bağlantısını gizle.
- [ ] GitHub ve Vercel bağlantılarını kurup önizlemeyi doğrula. Canlı hesap testleri geçtikten sonra PWA’yı yayınla.

### Ardından Android APK

- [x] Android’de ilk açılıştaki ve uygulama açıkken gelen parola bağlantılarını işleyen kodu ekle.
- [ ] İki durumu Android cihazda test et ve yeni şifreyle girişi doğrula.
- [ ] Android cihazda açılışı, çevrimdışı sayaçları ve PWA ile karşılıklı eşitlemeyi doğrula. Test edilen APK’yı GitHub Releases üzerinden paylaş ve indirme bağlantısını kontrol et.

İlgili dosyalar · `scripts/precache.cjs`, `scripts/web-test.cjs`, `scripts/web-account-test.cjs`, `public/sw.js`, `app/+html.tsx`, `app/auth.tsx`, `src/context/AuthContext.tsx`, `src/hooks/useInstallPrompt.ts`, `DISTRIBUTION.md`

## Değişikliklerden önceki durum

TypeScript kontrolü, 13 Jest testi ve web derlemesi geçti. Expo lint 12 hata bildirdi. Android için JavaScript paketi derlendi ancak `adb` bulunamadığı için cihaz testi yapılamadı. Canlı hesap akışları ve çevrimdışı yeniden açılış bu incelemede doğrulanmadı. Yerel Git deposunda henüz commit veya uzak depo bağlantısı yoktu.
