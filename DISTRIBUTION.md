# Devamsız — Ücretsiz (`$0`) Dağıtım Rehberi (Android APK & iOS)

Bu rehber, **hiçbir ücret ödemeden** (`$0`) **Devamsız** uygulamasını hem **Android** hem de **iPhone (iOS)** cihazlarda nasıl kullanıp paylaşabileceğini anlatır.

> **Önemli (KVKK):** Herkese açık paylaşmadan önce [KVKK_UYUM.md](./KVKK_UYUM.md) dosyasını oku. `$0` kişisel paylaşımda en güvenli ayar **`EXPO_PUBLIC_CLOUD_SYNC_ENABLED=false`** (tamamen yerel mod + `.json` yedek indir/geri yükle) şeklindedir.

---

## 1. Android APK (`$0` — Mağaza ve Ücret Yok)

### Yöntem A: GitHub Actions (Önerilen — Kota Yok, Bilgisayar Yormaz)
Projede [.github/workflows/android-apk.yml](./.github/workflows/android-apk.yml) dosyası hazırdır.

1. Projeyi GitHub'a (`vholkys/devamsiz`) yükle.
2. **Release APK (herkes için indirme linki):**
   ```powershell
   git tag v1.0.0
   git push origin v1.0.0
   ```
   GitHub Actions otomatik olarak `Devamsiz.apk` üretir ve **Releases → v1.0.0** altına ekler.
   *(Manuel denemek için GitHub → **Actions → Build Android APK (Free) → Run workflow**.)*
3. **Kalıcı imza anahtarı (güncellemelerin üstüne kurulabilmesi için önerilir):**
   GitHub Secrets içine `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` eklenirse tüm sürümler aynı anahtarla imzalanır. Eklenmezse test amaçlı otomatik imza kullanılır.
4. APK yayına alındıktan sonra Vercel ortam değişkenine `EXPO_PUBLIC_ANDROID_APK_URL=https://github.com/vholkys/devamsiz/releases/latest/download/Devamsiz.apk` eklersen Ayarlar'da **Android APK İndir (GitHub)** butonu görünür.

### Yöntem B: EAS Build Ücretsiz Plan
```powershell
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest build -p android --profile preview
```
> Ücretsiz planda aylık derleme kotası bulunur.

**Kullanıcı kurulum notu:** İndirilen `.apk` dosyasına dokun; *"Bilinmeyen kaynaklardan uygulama yüklemeye izin ver"* uyarısında izin verip **Yükle** de.

---

## 2. iPhone / iOS (`$0` — Mac ve `$99` Apple Hesabı Yok)

Apple, ücretli `$99/yıl` geliştirici hesabı olmadan kalıcı `.ipa` dosyası dağıtımına izin vermez. Ücretsiz **3 seçenek** vardır:

| Yöntem | Maliyet | Avantaj | Sınırlama |
| :--- | :--- | :--- | :--- |
| **1. Vercel PWA (Önerilen)** | **$0** | Sınırsız kullanıcı, kurulum kolay, bilgisayarsız çalışır | Safari 7 gün açılmayan web uygulamasının önbelleğini temizleyebilir → **Ayarlar → Yedek İndir (.json)** ile korunur |
| **2. Expo Go** | **$0** | Kişisel anlık deneme | Her seferinde geliştirme sunucusu gerekir |
| **3. AltStore / SideStore** | **$0** | Gerçek native `.ipa` deneyimi | Ücretsiz Apple ID ile **7 günde bir yenileme**, en fazla **3 uygulama** sınırı ve ilk kurulumda PC gerekir |

### Vercel Hobby ile Canlı PWA Yayını
1. `vercel.json` projede hazırdır (`npx expo export --platform web`, çıktı: `dist`).
2. Vercel panelinde `vholkys/devamsiz` reposunu bağla ve ortam değişkeni olarak **`EXPO_PUBLIC_CLOUD_SYNC_ENABLED=false`** (KVKK güvenli yerel mod) ekle.
3. **iPhone kullanıcı kurulumu:** Safari → Vercel linkini aç → **Paylaş → Ana Ekrana Ekle**. Tam ekran ve çevrimdışı çalışır.

---

## 3. İsteğe Bağlı Bulut Eşitleme (Supabase & Google OAuth)

> Bulut modunu genel kullanıma açacaksan önce [KVKK_UYUM.md](./KVKK_UYUM.md) içindeki **KVKK m. 9 Standart Sözleşme + 5 iş günü bildirim** bölümünü oku.

- Canlı Supabase projesi: `devamsiz` (`eu-central-1`, ref: `zladnztitsbqynkejyam`)
- Tablolar: `public.semesters`, `public.courses`, `public.absence_logs` (RLS aktif, `absence_logs` salt eklemeli).
- Hesap silme: `delete-account` Edge Function (`supabase/functions/delete-account/index.ts`).
- `EXPO_PUBLIC_CLOUD_SYNC_ENABLED=true` ve `EXPO_PUBLIC_GOOGLE_ENABLED=true` ayarlarını yalnızca Supabase Dashboard'da **Google OAuth** ve **Redirect URL'leri** (`devamsiz://auth-callback` ve canlı Vercel URL'i) yapılandırdıktan sonra aç.
- **E-posta limiti:** Ücretsiz Supabase yerleşik e-posta sunucusunda saatlik gönderim limiti vardır; küçük gruplar için e-posta doğrulama zorunluluğu Supabase panelinden kapatılabilir.

---

## 4. İleride Mağazaya Çıkmak İstersen

- **Google Play Store:** Bir kerelik **$25**, yeni kişisel hesaplarda **12 testçi / 14 gün kapalı test** zorunlu.
- **Apple App Store:** Yıllık **$99**, Google girişi açıksa **Apple ile Giriş** (`expo-apple-authentication`) zorunlu.
