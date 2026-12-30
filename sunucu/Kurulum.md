# İşçi Takip — ofis sunucusu kurulumu

Uygulama ofisteki bir bilgisayarda çalışır. Aynı ağdaki herkes (özlük, muhasebe, şantiye şefi, avukat) tarayıcıdan bu bilgisayarın adresini açar ve aynı kayıtları görür. Örneğin özlük bir adımı işaretlediğinde avukat bunu 10 saniye içinde görür.

## Gerekenler

- Ofiste sürekli açık duran bir bilgisayar. Windows ya da Mac olabilir.
- Python 3 (ücretsiz). Windows'ta python.org/downloads adresinden kurulur. Kurulumda "Add python.exe to PATH" kutusunu işaretleyin.

## Kurulum

1. Bu klasörü sunucu bilgisayarına kopyalayın. Klasörde şunlar bulunmalı: `sunucu.py`, `Sunucuyu Başlat.bat`, `İşçi Takip.html` ve isteğe bağlı olarak `İşçi Belge Seti` klasörü. Word belgelerinin uygulamadan açılması için belge setinin bu klasörde durması gerekir.
2. `Sunucuyu Başlat.bat` dosyasına çift tıklayın. Mac'te `Sunucuyu Başlat.command` dosyasını kullanın.
3. İlk açılışta bir **ofis şifresi** sorulur. Bu şifre yalnız kurulum ve her kişinin ilk girişi içindir.
4. Pencerede iki adres yazar. "Ofisteki diğerleri" satırındaki adresi (ör. `http://192.168.1.20:8080`) çalışanların tarayıcısına yer imi olarak ekleyin.
5. Windows güvenlik duvarı izin isterse "Özel ağlar" için izin verin.
6. Adresi ilk kez açan yönetici ofis şifresiyle girer, kullanıcıları (ad, görev, şirketler) tanımlar ve kendi kişisel şifresini belirler.

Pencere açık kaldığı sürece uygulama çalışır. Bilgisayar yeniden başlarsa dosyaya yeniden çift tıklamak yeterlidir. Sunucu zaten açıkken ikinci kez başlatılırsa ikinci pencere uyarı verip kapanır. Otomatik başlaması için kısayolunu Windows'un Başlangıç klasörüne koyun.

## Giriş ve kişisel şifreler

- Herkes kendi adını seçip **kendi şifresiyle** girer. İşlemler bu kişinin adıyla damgalanır; başkasının adına işaret konamaz.
- Bir kişi ilk kez girerken ofis şifresini yazar ve kendisine en az 8 karakterli bir şifre belirler.
- Şifresini unutan kişi için yönetici, Kullanıcılar ekranındaki "Şifreyi sıfırla" düğmesini kullanır. Kişi bir sonraki girişte yine ofis şifresiyle girip yeni şifresini belirler.
- Herkes Ayarlar > Hesabım bölümünden kendi şifresini değiştirebilir ve çıkış yapabilir.
- Giriş 12 saat geçerlidir; sunucu yeniden başlasa da açık oturumlar korunur. Aynı bilgisayardan 5 dakikada 5, aynı kişi için 15 dakikada 10 hatalı denemeden sonra giriş geçici olarak kapanır.
- Ofis şifresini değiştirmek için komut satırında `python sunucu.py --sifre` çalıştırın.

## Yetki

- Kullanıcı ve ayar değişikliği, işçi kaydı silme, yedekten geri yükleme ve bütün kayıtları silme yalnız **yönetici** kullanıcılar içindir. Bu kurallar sunucuda da denetlenir; yetkisiz değişiklik geri çevrilir ve işlem günlüğüne yazılır.
- Herkes yalnız kendisine tanımlı şirketlerin işçilerini görür.
- Tek seferde en çok 5 işçi kaydı silinebilir.

## Kayıtlar ve yedek

- Bütün kayıtlar bu klasördeki `veri/kayitlar.json` dosyasındadır.
- Sunucu her değişiklikten önce yedek alır: günde bir yedek `veri/yedek/` klasöründe 90 gün, saatlik yedek `veri/yedek/saatlik/` klasöründe 7 gün saklanır. Yedekten geri dönmeden ve bütün kayıtları silmeden hemen önceki hâl de saatlik klasöre ayrıca yazılır.
- Kimin ne zaman girdiği, hangi işçide neyi değiştirdiği ve geri çevrilen değişiklikler `veri/islem-gunlugu.txt` dosyasına yazılır.
- `veri` klasörünü haftada bir harici bir diske ya da şirketin yedek alanına kopyalayın.
- Hiçbir veri bu bilgisayarın dışına gönderilmez.

## Doldurulmuş belge

`İşçi Belge Seti` klasöründeki `Şablonlar` alt klasörü, işçiye ait boşlukları işaretlenmiş belge şablonlarını içerir. Uygulamada bir adımın penceresindeki **Doldurulmuş indir** düğmesi, o adımın belgesini işçinin kayıtlı bilgileriyle (ad soyad, T.C. kimlik no, doğum yeri ve tarihi, adres, telefon, görev, şantiye ve SGK sicil no, işe başlama tarihi, ücret ve yazıyla tutarı, IBAN; proje sözleşmesinde ayrıca şantiyenin adresi, asıl işveren, üstlenilen iş, iş kalemi ve öngörülen bitiş) doldurur ve Word dosyası olarak indirir. Bilgisi girilmemiş alanlar basılı setteki gibi boş satır olarak kalır; belge yine yazdırılıp elle tamamlanır ve imzalatılır. Şablonu olmayan belgede (asıl işveren belgeleri, A9, A10) düğme görünmez veya uyarı verilir. Doldurma tamamen sunucu bilgisayarında yapılır; işlem kaydına "doldurulmuş belge" olarak yazılır.

## Taranmış belgeler ve işçi arşivi

- Her adımın ve her işe başlama evrakının kartında "Taranmış belge veya fotoğraf ekle" düğmesi vardır. PDF, fotoğraf (JPG, PNG, HEIC), Word, Excel ve metin dosyası yüklenebilir; tek dosya en çok 25 MB.
- Dosyalar `veri/belgeler/` klasöründe işçi başına ayrı klasörde durur. Kayıttan "kaldır" denen belge diskten silinmez.
- İşçi dosyasındaki İndir menüsünden **Bütün dosya (klasörlü arşiv)** seçilince zip iner. İçinde numaralı klasörler (01 İşe başlama evrakları, 02 İşe giriş, sonra diğer süreçler) ve yazdırılabilir `00 Dizin.html` vardır. Fiziki dosya bu dizindeki numaralarla sıralanır.
- `veri` klasörü yedeklenirken `belgeler` de kopyalanmalıdır; uygulamanın kendi yedekleri yalnız kayıtları kapsar.

## Yedekten geri dönme

En kolay yol uygulamanın içinden: yönetici Ayarlar > Yedek bölümünde **Sunucudaki yedekler** düğmesine basar, tarihi seçer ve onaylar. Bütün kullanıcılarda kayıtlar seçilen yedeğe döner; geri dönmeden önceki durum da ayrıca yedeklenir.

Uygulama açılmıyorsa elle:

1. Sunucu penceresini kapatın.
2. `veri/kayitlar.json` dosyasını başka bir yere taşıyın (silmeyin).
3. `veri/yedek/` ya da `veri/yedek/saatlik/` içinden istediğiniz dosyayı `veri` klasörüne kopyalayın ve adını `kayitlar.json` yapın.
4. Sunucuyu yeniden başlatın. Sunucu dosyanın dışarıdan değiştiğini görür ve bütün kullanıcıların ekranındaki kayıtları bu dosyayla değiştirir.

`kayitlar.json` bozulmuş ya da boşsa sunucu açılmaz ve pencerede ne yapılacağını yazar; bu durumda yukarıdaki adımlarla son sağlam yedeğe dönün.

## Disk dolarsa

Diskte yer kalmazsa sunucu kaydı reddeder ve uygulamanın alt köşesinde kırmızı "Kaydedilmedi" yazar. Değişiklikler o tarayıcıda bekler; yer açılınca kendiliğinden gönderilir. O sırada tarayıcı sekmesini kapatmayın.

## Güvenlik

- Sunucu yalnızca ofis ağında kullanılmalıdır. Modem üzerinden internete açmayın (port yönlendirme yapmayın).
- Bağlantı şifrelenmemiştir (HTTP). Ofis ağı dışından erişim gerekirse ya da kiralık sunucuya geçilirse HTTPS eklenerek ayrıca kurulmalıdır.
