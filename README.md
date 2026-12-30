# İşçi Takip

Aker İnşaat, Akeroğlu İnşaat ve Akağaç İnşaat için işçi özlük ve işe giriş takip uygulaması. Tek bir HTML dosyası olarak çalışır. Ekip kullanımı için ofisteki bir bilgisayarda çalışan küçük bir sunucusu vardır (`sunucu/`).

## Ne yapar

- Açılışta kullanıcı adını seçer; görevine (özlük, muhasebe, şantiye şefi, İSG, müdür, avukat) düşen adımlar "İşlerim" listesine gelir. İşçi listesi, eksik evrak listesi, takvim, bekleyen işler ve işçinin işlem kaydı Excel (.xlsx) veya PDF olarak indirilebilir.
- Yeni işçi kaydında sözleşme türü (A1 / A2) cevaplara göre seçilir ve işçi belge setindeki adımlar sırayla kurulur. Proje sözleşmesinde (A2) iş kalemi ve öngörülen bitiş sorulur, şantiye bilgisindeki adres ve asıl işverenle birlikte sözleşmeye yazılır. Adımlar kilitlenmez; sırası gelmeyen adım işaretlenirse eksikler uyarı olarak kalır. Sahaya çıkış onayı (B1), önceki zorunlu adımlar açıksa ancak gerekçe yazılarak verilir.
- Aynı adım birden çok işçide bekliyorsa İşlerim ekranında süzülüp birlikte işaretlenebilir.
- Son günler resmî tatiller düşülerek hesaplanır (2028 sonuna kadar). Ayrılışta kıdem, ihbar ve yıllık izin için ön hesap gösterilir; kesin tutarı muhasebe çıkarır, avukat kontrol eder.
- Her işlem yapan kişinin adı, görevi, tarih ve saatiyle kaydedilir; işlemler sırayla geri alınabilir.
- Diğer süreçler: şantiye değişikliği, grup içi şirket değişikliği, yurt dışı görevlendirme, iş kazası, çalışmaktan kaçınma, disiplin, ayrılış.
- Ofis sunucusundan açıldığında kayıtlar sunucuda tutulur ve herkes kendi şifresiyle girer. Tek başına açıldığında kayıtlar tarayıcıda durur (deneme ve tek bilgisayar kullanımı için).

## Çalıştırma

`dist/İşçi Takip.html` dosyasını Chrome veya Edge ile açın. Denemek için açılış ekranındaki "Örnek verilerle dene" düğmesini kullanın; örnek kişiler ve numaralar uydurmadır.

Word belgelerinin açılması için HTML dosyası, "İşçi Belge Seti" klasörünün yanında durmalıdır. Belge seti bu depoda yoktur.

## Ofis sunucusu

`sunucu/` klasöründe yalnız Python 3 ile çalışan sunucu vardır: kişisel şifreyle giriş, sunucu tarafında yetki denetimi, ortak kayıtlar ve alan bazında birleştirme, günlük ve saatlik yedek, uygulama içinden geri yükleme, işlem günlüğü. Kurulum: `sunucu/Kurulum.md`. Sunucu uygulamayı `dist/İşçi Takip.html` dosyasından sunar.

## Geliştirme

İnternet sitesinde sözleşme metni bulunmaz. Kişi bilgisayarındaki `İşçi Belge Seti` klasörünü bir kez seçer; belgeler oradan açılır ve işçinin bilgileriyle tarayıcıda doldurulur (`src/klasor.js`). Dosyalar ağ üzerinden gönderilmez. Sınama: `node test/site-testi.js`.

Kaynak `src/` klasöründedir:

| Dosya | İçerik |
|---|---|
| `core.js` | Şirketler, belge listesi, roller, kullanıcı ve oturum, süreç şablonları, durum hesapları |
| `sync.js` | Sunucu ve ortak dosya eşitlemesi, birleştirme, bekleyen kayıtlar |
| `export.js` | Excel (.xlsx) ve PDF çıktıları |
| `belge.js`, `klasor.js` | İşçi arşivi, doldurulmuş belge, belgelerin bilgisayardaki klasörden açılması |
| `demo.js` | Örnek veriler |
| `views.js` | Ekranlar |
| `events.js` | Tıklama ve klavye olayları |
| `style.css` | Görünüm |
| `shell.html` | Sayfa iskeleti |
| `fonts/`, `logos/` | Gömülen yazı tipleri ve logolar |

Tek dosyayı üretmek için:

```
python3 src/build.py "dist/İşçi Takip.html"
```

Değişiklikten sonra testler: `node test/sunucu-testi.js` (Playwright gerekir). Sunucuyu geçici klasörde açar, üç kullanıcıyla devir, geri alma, eşitleme, yetki ve hesapları dener.

Yazı tipi (Libre Franklin) SIL Open Font License ile dağıtılır.
