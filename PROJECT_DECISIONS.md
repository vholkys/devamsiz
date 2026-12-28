# Devamsız — Proje Kararları ve Teknik Özet

> Bu dosya projenin **tek doğruluk kaynağıdır**. Bu projeye katılan her model/geliştirici kodlamaya başlamadan önce bu dosyayı okumalıdır.
> Kararlar iki planlama oturumunda alındı: (1) ilk tasarım ve teknoloji seçimi, (2) `/grill-me` sorgulama oturumu. **Çelişki olduğunda en son karar geçerlidir (3 > 2 > 1)** (aşağıda "Geçersiz kılınan kararlar" bölümüne bakın).
> Güncel uygulama ve doğrulama durumu [güncelleme.md](./güncelleme.md) içinde tutulur. Bu plandaki son dört karar önceki maddelere göre önceliklidir.
> - **Supabase projesi:** `devamsiz` (ref: `zladnztitsbqynkejyam`, bölge: `eu-central-1`, URL: `https://zladnztitsbqynkejyam.supabase.co`, maliyet: **$0** ücretsiz plan).
> - **Şema & güvenlik:** `supabase/migrations/001_init_devamsiz_schema.sql` uygulandı (`semesters`, `courses`, salt eklemeli `absence_logs`, tüm tablolarda RLS aktif, `public` şemada `SECURITY DEFINER` yok). `get_advisors` security lint = `0`.
> - **Hesap silme:** `delete-account` Edge Function (`supabase/functions/delete-account/index.ts`, `verify_jwt: true`) canlıya alındı.
> - **Yayın kararları (4. oturum `/grill-me`, 2026-12-28):**
>   - **Sıra:** Önce kullanıcının kendi cihaz/tarayıcısında canlı önizleme (`expo start`), ardından yayın.
>   - **GitHub:** **Public** depo (`vholkys/devamsiz`) — portföy + GitHub Releases üzerinden doğrudan Android APK indirme bağlantısı.
>   - **Web/PWA barındırma:** **Vercel Hobby** (`$0`, `vercel.json` hazır) — GitHub'a her güncellemede otomatik yayın.
>   - E-posta onayı canlı projede açık. Google sağlayıcısı açılıp doğrulandığında giriş düğmesi etkinleştirilir.
>   - **Kurulum yönlendirmesi:** Yalnızca tarayıcıdan girildiğinde görünen (kurulu uygulamada gizlenen) tek seferlik kapatılabilir `"Telefona Kur"` ipucu çubuğu (`InstallHintBar`) ve Ayarlar içi PWA / Android APK kartı eklendi.
> - **KVKK & Sıfır Kişisel Veri (5. & 6. oturum, 2026-12-28):**
>   - **Veri Sorumlusu olmama kararı (EN YÜKSEK ÖNCELİK):** E-posta/hesap ve bulut eşitleme varsayılan olarak **tamamen kapalıdır** (`EXPO_PUBLIC_CLOUD_SYNC_ENABLED=false`, yalnızca `=== 'true'` ile açılır). Uygulama 0 kişisel veri toplar, 0 sunucu isteği yapar; Ayarlar'da bulut giriş bölümü gizlidir, `/auth` sadece yerel mod bilgi ekranı gösterir.
>   - **Gizlilik metinleri & OBS sorumluluk reddi:** `public/privacy.html`, `KvkkModal` ve `SettingsModal` yalnızca yerel çalışmayı ve kişisel veri toplanmadığını beyan eder.
>   - **Yerel `.json` Yedekleme/Geri Yükleme:** `src/utils/backup.ts` + Ayarlar UI (web dosya indir/yükle, native Paylaş/Yapıştır) + iPhone Safari 7 gün ITP uyarısı.
>   - **Ücretsiz Android APK:** `.github/workflows/android-apk.yml` (`v*` etiketinde veya manuel `$0` APK derleme + GitHub Release). `LICENSE` geliştirici adına güncellendi.
> - **Canlı Yayın URL’leri (2026-12-28, maliyet: `$0`):**
>   - **GitHub Deposu (Public):** `https://github.com/vholkys/devamsiz`
>   - **Canlı PWA (iPhone & Web):** `https://devamsiz-gilt.vercel.app` (Vercel Hobby, `ssoProtection: false`, `EXPO_PUBLIC_CLOUD_SYNC_ENABLED=false`)
>   - **Android APK (`v1.0.2`):** `https://github.com/vholkys/devamsiz/releases/latest/download/Devamsiz.apk` (GitHub Actions ücretsiz Linux derlemesi)
> **Kesin kısıt (3. karar, en yüksek öncelik): Hiçbir ücret ödenmeyecek.** Apple App Store (yıllık $99) ve Google Play (bir kerelik $25) ücretli olduğu için şimdilik **hiçbir mağazaya çıkılmıyor**. Bu kısıtla çelişen her madde geçersizdir.

---

## 1. Ürün Özeti

- **Ad:** Devamsız (İngilizce mağaza adı: "Devamsız: Attendance Tracker")
- **Paket kimliği:** `com.volkan.devamsiz` (iOS `bundleIdentifier` ve Android `package`; mağazaya çıktıktan sonra değiştirilemez)
- **Amaç:** Üniversite öğrencisinin her ders için devamsızlık hakkını kafasında/notlarda tutmak yerine tek dokunuşla takip etmesi.
- **Felsefe:** Kullanışlı, göze hitap eden, **karmaşık olmayan**. "Aç → dokun → kapat." Her yeni özellik bu sadelik ilkesine göre değerlendirilir.
- **Dağıtım (ücretsiz):** (a) **Android:** EAS Build ücretsiz planıyla üretilen **APK**, GitHub Releases üzerinden indirme bağlantısıyla paylaşılır (kullanıcı "bilinmeyen kaynaklara izin ver" der). (b) **iPhone + herkes:** Aynı Expo kod tabanından `npm run export:web` ile üretilen **PWA** (ana ekrana eklenebilir web uygulaması), ücretsiz barındırma: GitHub Pages / Cloudflare Pages / Vercel Hobby. (c) Mağazalar (Google Play $25, App Store $99/yıl) ileride kullanıcı isterse eklenebilir; kod buna hazır tutulur (`app.json` paket kimlikleri korunur).
- **Gelir modeli:** Tamamen **ücretsiz ve reklamsız** (kişisel/portföy projesi). AdMob yok, ATT (App Tracking Transparency) izni yok, takip yok. Geliştirici de hiçbir ücret ödemez: tüm servisler ücretsiz planda.
- **Dil:** **Türkçe + İngilizce**, telefon diline göre otomatik (Türkçe dışındaki diller → İngilizce).

## 2. Kullanıcının Açıkça Reddettiği Özellikler (EKLEMEYİN)

- Yüzde / haftalık saat üzerinden hak hesaplama → yok. Kullanıcı sadece **toplam hak sayısını** girer.
- Ders programı (hangi gün hangi ders) → yok.
- Bildirimler / hatırlatıcılar → yok.
- Teorik/Uygulama ayrı hak takibi → yok.
- Alt sekme (tab bar) kalabalığı → yok; tek ana ekran.
- Zorunlu giriş ekranı → yok (bkz. Bölüm 4).

## 3. Teknoloji Yığını

| Katman | Seçim | Not |
|---|---|---|
| Mobil | **Expo (React Native) + TypeScript + Expo Router** | Geliştirici Windows kullanıyor; Mac yok |
| Derleme/Dağıtım | **EAS Build (ücretsiz plan, aylık kota)** → Android APK (`preview` profili, `buildType: apk`); **Expo Web export → PWA** | `eas submit` kullanılmaz (mağaza yok). iOS native derleme yok (ücretli Apple hesabı gerekir) |
| Yerel depolama | `@react-native-async-storage/async-storage` | Veri önce telefonda (web'de `localStorage` olarak çalışır) |
| Bulut | **Supabase ücretsiz plan**, bölge `eu-central-1` | Postgres + Auth + RLS |
| Kimlik doğrulama | Supabase Auth: E-posta/şifre + Google (OAuth, `expo-web-browser` + `expo-linking`; web'de yönlendirme akışı). **Apple ile Giriş YOK** (ücretli Apple hesabı gerektirir; App Store'da olmadığımız için zorunlu da değil) | Google OAuth istemcisi Google Cloud'da ücretsiz, faturalandırma açılmaz |
| PWA | `app.json` → `web.output: "single"` (veya `static`), manifest (ad, ikon, tema rengi), servis çalışanı ile çevrimdışı açılış | iPhone'da Safari → Paylaş → Ana Ekrana Ekle |
| Çoklu dil | `expo-localization` + `i18n-js`, metinler `src/i18n/tr.ts` ve `src/i18n/en.ts` | Kodun içine sabit metin yazılmaz |
| Dokunsal geri bildirim | `expo-haptics` | Web'de etkisiz (no-op); `Platform.OS` kontrolü ile korunur |
| Test | Jest (`ts-jest`) ve Chrome (`playwright-core`) | |

**Ortam notları (Windows):**
- PowerShell betik çalıştırma kapalı: `npm`/`npx` yerine **`npm.cmd` / `npx.cmd`** kullanın.
- Node `v26.15.1` kurulu; pnpm, bun, flutter yok. git var.
- Supabase istemcisinde **publishable/anon key** kullanılır; `service_role` anahtarı asla uygulamaya konmaz. Anahtarlar `.env` içinde `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (yoksa `..._ANON_KEY`) olarak tutulur; `.env.example` repoya eklenir, `.env` eklenmez.
- Paket sürümleri sabitlenir ve lockfile commit edilir.

## 4. Üyelik ve Senkronizasyon Modeli (yerel-öncelikli)

1. Uygulama **girişsiz açılır**; tüm veriler telefonda (AsyncStorage) tutulur ve tamamen çevrimdışı çalışır.
2. Ayarlar → "Yedekle / Cihazlar arası eşitle" ile **isteğe bağlı** giriş (E-posta, Google).
3. Boş cihazda hesap dönemi açılır. Misafir dersleri varsa kullanıcıya Ekle ve Ayrı tut seçenekleri sunulur. Çıkışta yalnızca misafir alanı görünür.
4. `+` / `-` dokunuşları **iyimser (optimistic)**: önce arayüz + yerel depolama anında güncellenir, sonra (girişliyse) arka planda Supabase'e yazılır. İnternet yoksa değişiklikler kuyrukta bekler, bağlantı gelince gönderilir.
5. **Supabase ücretsiz proje duraklatılırsa** (uzun süre kullanılmazsa) uygulama bozulmaz: sayaçlar çalışmaya devam eder, Ayarlar'da "Eşitleme şu an kullanılamıyor" gösterilir. Sahibi panelden projeyi tekrar açar.
6. **Çakışma çözümü:** Her hareket kimliğiyle bir kez işlenir. Hareketler tarih sırasıyla uygulanırken her adımda alt sınır sıfırdır. Ders adı/hak/birim gibi meta verilerde `updated_at` ile **son yazan kazanır**. Her kayıt istemcide üretilen UUID ile oluşturulur (çevrimdışı oluşturma için).
7. **Hesap silme** (mağaza zorunluluğu şimdilik yok ama iyi uygulama ve ileride mağazaya çıkış için korunur): Ayarlar → "Hesabımı ve verilerimi sil". Yetkili silme isteği başarılı olunca yerel kopya tercihi uygulanır ve oturum kapatılır. Silme sonrası yerel veriler isteğe göre telefonda kalabilir.

## 5. Veri Modeli

- **Ders alanları:** ad, **toplam hak** (sayı), **birim** (`saat` | `ders`), **bir derste kaç saat / adım** (`step`, varsayılan 1, en az 0,5, en fazla tek ondalık basamak), sıralama, dönem.
- **`+` butonu** `step` kadar ekler (ör. 3 saatlik derste tek dokunuş = +3). Her dokunuştan sonra kısa bir **"Geri al"** bildirimi (snackbar) çıkar. **`-`** son işlemi geri alır / `step` kadar düşer; 0'ın altına inmez.
- Kullanıcıdan **asla tarih istenmez**; her dokunuş otomatik zaman damgasıyla kaydedilir ve ders detayında geçmiş olarak gösterilir (ör. "28 Ara, 14:20 · +3 saat").
- **Dönemler:** Ayarlar'da "Yeni Dönem Başlat" → mevcut dersler **salt okunur arşive** taşınır, ana ekran boş başlar. Ana ekranda dönem seçici yoktur; arşiv Ayarlar'dan görüntülenir.

Önerilen tablolar (Supabase `public` şeması, hepsinde RLS açık):

```
semesters     (id uuid pk, user_id uuid fk auth.users, name text, is_active bool, created_at, updated_at, archived_at nullable)
courses       (id uuid pk, user_id uuid fk, semester_id uuid fk, name text, max_absences numeric, unit text check in ('saat','ders'), step numeric default 1, sort_order int, created_at, updated_at, deleted_at nullable)
absence_logs  (id uuid pk, user_id uuid fk, course_id uuid fk, delta numeric, created_at)
```

RLS kuralları (Supabase güvenlik kontrol listesine uygun):
- Her politika `TO authenticated` + `using ((select auth.uid()) = user_id)`.
- UPDATE politikalarında hem `USING` hem `WITH CHECK`.
- `anon`/`authenticated` rollerine gerekli `GRANT`'lar açıkça verilir (Data API ayarına bağlı).
- Hesap silme: güvenli bir yolla (tercihen bir Edge Function veya iç şemada `auth.uid()` kontrolü yapan fonksiyon). `public` şemada `SECURITY DEFINER` fonksiyon bırakmayın. Değişikliklerden sonra Supabase advisors çalıştırılır.
- `user_metadata` yetkilendirmede kullanılmaz.

## 6. Tasarım Dili

- **Modern minimal**, ferah kartlar, **Açık + Koyu tema** (varsayılan: sistem; Ayarlar'dan Sistem/Açık/Koyu).
- Sayılarda `tabular-nums`, dokunuşlarda hafif haptik geri bildirim.
- **Risk renkleri** (kullanılan / toplam hak oranına göre):

| Durum | Koşul | Renk | Rozet (TR / EN) |
|---|---|---|---|
| Güvende | oran < %55 | `#10B981` | Güvende / Safe |
| Dikkat | %55 ≤ oran < %80 | `#F59E0B` | Dikkat / Caution |
| Kritik | oran ≥ %80 veya kalan ≤ 1 adım | `#EF4444` | Kritik / Critical |
| Son sınırda | kullanılan == hak | `#DC2626` | Son sınırda / At limit (+ uyarı titreşimi) |
| Limit aşıldı | kullanılan > hak | `#991B1B` | Limit aşıldı / Over limit (kırmızı kenarlık) |

## 7. Ekranlar

1. **Ana ekran** (`app/index.tsx`): üstte "5 Ders · 1 Kritik" gibi özet + Ayarlar ikonu; ders kartları listesi; boş durum kartı; "+ Ders Ekle" butonu.
2. **Ders kartı**: ad, kalan hak rozeti, renkli ilerleme çubuğu, "4 / 12 saat", başparmağa uygun büyük `-` / `+`.
3. **Ders ekle/düzenle** (modal): Ad, Toplam hak (sayı + hazır çipler 4/6/8/12/14), Birim (Saat/Ders), Bir derste kaç saat (varsayılan 1). 3 saniyede tamamlanmalı.
4. **Ders detayı** (modal): otomatik tarihli geçmiş, düzenle, sayacı sıfırla, sil.
5. **Ayarlar**: tema, dil (otomatik), eşitleme/giriş durumu, Yeni Dönem Başlat, Arşiv, Çıkış, Hesabımı Sil, Gizlilik politikası bağlantısı.
6. **Giriş** (Ayarlar'dan açılır): E-posta, Google ile devam et.

Önerilen dosya yapısı: `app/_layout.tsx`, `app/index.tsx`, `app/auth.tsx`, `src/lib/supabase.ts`, `src/types/models.ts`, `src/theme/colors.ts`, `src/utils/risk.ts` (+ `__tests__/risk.test.ts`), `src/i18n/{index,tr,en}.ts`, `src/context/{ThemeContext,AuthContext,CoursesContext}.tsx`, `src/sync/` (kuyruk + eşitleme), `src/components/{SummaryHeader,CourseCard,CourseFormModal,CourseDetailModal,SettingsModal,UndoSnackbar}.tsx`, `supabase/migrations/…`, `app.json`, `eas.json`, `.env.example`, `DISTRIBUTION.md`.

## 8. Dağıtım (Ücretsiz) ve İleride Mağaza Seçeneği

- **Kısıt: sıfır maliyet.** Apple Developer ($99/yıl) ve Google Play Console ($25) **açılmayacak**.
- **Android dağıtımı:** `eas build -p android --profile preview` → APK → GitHub Releases (ücretsiz). README'de kurulum adımları (bilinmeyen kaynaklar izni) Türkçe/İngilizce anlatılır. Güncellemeler için yeni APK yayınlanır (ileride ücretsiz EAS Update değerlendirilebilir).
- **iPhone ve diğerleri:** PWA, ücretsiz statik barındırmada (GitHub Pages / Cloudflare Pages / Vercel Hobby). iPhone kullanıcıları Safari → Paylaş → "Ana Ekrana Ekle".
- **Ücretsiz servis sınırları:** Supabase ücretsiz plan (uzun süre kullanılmazsa duraklar → uygulama yerel-öncelikli olduğundan bozulmaz); EAS ücretsiz planda aylık derleme kotası var; Supabase yerleşik e-posta gönderiminde saatlik limit var (az kullanıcı için yeterli).
- Gizlilik politikası yine de hazırlanır (ücretsiz barındırılan basit bir sayfa); ileride mağazaya çıkılırsa hazır olur.
- `STORE_DEPLOYMENT.md` yerine **`DISTRIBUTION.md`**: APK üretme + GitHub Releases, PWA dışa aktarma + barındırma, Supabase/Google OAuth anahtarları; en sonda "İleride mağazaya çıkmak istersen" kısa bölümü (ücretler, Google'ın 12 testçi/14 gün kuralı, Apple ile Giriş zorunluluğu).
- Görüş: En büyük risk teknik değil, fark edilmek; mağaza olmadan yayılım okul/arkadaş grupları ve paylaşılabilir bağlantılarla olur.

## 9. Doğrulama

- `npx.cmd @expo/agent-cli typecheck` → 0 hata
- `npm.cmd test -- --watchAll=false` → risk eşikleri, step/geri al, 0 altına inmeme, eşitleme toplamı testleri geçer
- `npm.cmd run export:web` → derleme hatasız
- Manuel: `npx.cmd expo start` + telefonda Expo Go (ücretsiz) ve web önizleme; Google OAuth için web veya development build/APK ile test.
- PWA: dışa aktarılan web uygulaması tarayıcıda açılır, çevrimdışı yeniden açılabilir ve "Ana ekrana ekle" ile kurulabilir.

## 10. Geçersiz Kılınan Kararlar (1. oturum → 2./3. oturum)

| Önceki karar | Geçerli karar |
|---|---|
| Bulut senkronizasyonu üyelikli, giriş ekranı uygulamanın ilk ekranı | Girişsiz başlar; giriş isteğe bağlı ve Ayarlar'da |
| Ayarlar'da "Tüm sayaçları sıfırla" ile yeni dönem | "Yeni Dönem Başlat" → arşiv (salt okunur), `semesters` tablosu |
| `+` her zaman 1 ekler | `+` ders başına tanımlı `step` kadar ekler, "Geri al" bildirimi |
| Yalnızca Türkçe | Türkçe + İngilizce, otomatik |
| `delete_my_account()` RPC (public şemada) | Güvenli hesap silme (Edge Function veya iç şema + `auth.uid()` kontrolü), public'te SECURITY DEFINER yok |
| Uygulama adı belirsiz | **Devamsız**, `com.volkan.devamsiz` |
| Play Store + App Store'da yayın | **Hiçbir mağaza yok** (sıfır maliyet): Android APK (GitHub Releases) + PWA |
| Apple ile Giriş zorunlu | Apple ile Giriş yok; E-posta + Google |
| `eas submit`, `STORE_DEPLOYMENT.md` | `eas submit` yok; `DISTRIBUTION.md` |
