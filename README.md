# İşçi Takip

Aker İnşaat, Akeroğlu İnşaat ve Akağaç İnşaat için işçi özlük ve işe giriş takip uygulaması. Tek bir HTML dosyası olarak çalışır. Ekip kullanımı için ofisteki bir bilgisayarda çalışan küçük bir sunucusu vardır (`sunucu/`).

## Ne yapar

- Açılışta kullanıcı adını seçer; görevine (özlük, muhasebe, şantiye şefi, İSG, müdür, avukat) düşen adımlar "İşlerim" listesine gelir. İşçi listesi, eksik evrak listesi, takvim, bekleyen işler ve işçinin işlem kaydı Excel (.xlsx) veya PDF olarak indirilebilir.
- Yeni işçi kaydında sözleşme türü (A1 / A2) cevaplara göre seçilir ve işçi belge setindeki adımlar sırayla kurulur. Sahaya çıkış onayı (B1), önceki adımlar bitmeden açılmaz.
- Her işlem yapan kişinin adı, görevi, tarih ve saatiyle kaydedilir; son işlem geri alınabilir.
- Diğer süreçler: şantiye değişikliği, grup içi şirket değişikliği, yurt dışı görevlendirme, iş kazası, çalışmaktan kaçınma, disiplin, ayrılış.
- Kayıtlar tarayıcıda tutulur. İsteğe bağlı olarak ortak klasördeki tek bir JSON dosyasında tutulabilir (Chrome ve Edge).

## Çalıştırma

`dist/İşçi Takip.html` dosyasını Chrome veya Edge ile açın. Denemek için açılış ekranındaki "Örnek verilerle dene" düğmesini kullanın; örnek kişiler ve numaralar uydurmadır.

Word belgelerinin açılması için HTML dosyası, "İşçi Belge Seti" klasörünün yanında durmalıdır. Belge seti bu depoda yoktur.

## Ofis sunucusu

`sunucu/` klasöründe yalnız Python 3 ile çalışan sunucu vardır: şifreli giriş, ortak kayıtlar, kayıt bazında birleştirme ve günlük yedek. Kurulum: `sunucu/Kurulum.md`. Sunucu uygulamayı `dist/İşçi Takip.html` dosyasından sunar.

## Geliştirme

Kaynak `src/` klasöründedir:

| Dosya | İçerik |
|---|---|
| `core.js` | Şirketler, belge listesi, roller, kullanıcı ve oturum, süreç şablonları, durum hesapları |
| `sync.js` | Ortak kayıt dosyası ve birleştirme |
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

Yazı tipleri (Inter, Barlow Condensed, IBM Plex Mono) SIL Open Font License ile dağıtılır.
