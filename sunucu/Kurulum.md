# İşçi Takip — ofis sunucusu kurulumu

Uygulama ofisteki bir bilgisayarda çalışır. Aynı ağdaki herkes (özlük, muhasebe, şantiye şefi, avukat) tarayıcıdan bu bilgisayarın adresini açar ve aynı kayıtları görür. Örneğin özlük bir adımı işaretlediğinde avukat bunu 10 saniye içinde görür.

## Gerekenler

- Ofiste sürekli açık duran bir bilgisayar. Windows ya da Mac olabilir.
- Python 3 (ücretsiz). Windows'ta python.org/downloads adresinden kurulur. Kurulumda "Add python.exe to PATH" kutusunu işaretleyin.

## Kurulum

1. Bu klasörü sunucu bilgisayarına kopyalayın. Klasörde şunlar bulunmalı: `sunucu.py`, `Sunucuyu Başlat.bat`, `İşçi Takip.html` ve isteğe bağlı olarak `İşçi Belge Seti` klasörü. Word belgelerinin uygulamadan açılması için belge setinin bu klasörde durması gerekir.
2. `Sunucuyu Başlat.bat` dosyasına çift tıklayın. Mac'te `Sunucuyu Başlat.command` dosyasını kullanın.
3. İlk açılışta bir **ofis şifresi** sorulur. Bu şifreyi uygulamayı kullanacak kişilere verin.
4. Pencerede iki adres yazar. "Ofisteki diğerleri" satırındaki adresi (ör. `http://192.168.1.20:8080`) çalışanların tarayıcısına yer imi olarak ekleyin.
5. Windows güvenlik duvarı izin isterse "Özel ağlar" için izin verin.

Pencere açık kaldığı sürece uygulama çalışır. Bilgisayar yeniden başlarsa dosyaya yeniden çift tıklamak yeterlidir. Otomatik başlaması için kısayolunu Windows'un Başlangıç klasörüne koyun.

## Kayıtlar ve yedek

- Bütün kayıtlar bu klasördeki `veri/kayitlar.json` dosyasındadır.
- Sunucu her gün ilk değişiklikten önce `veri/yedek/` klasörüne bir yedek alır ve son 90 günü saklar.
- `veri` klasörünü haftada bir harici bir diske ya da şirketin yedek alanına kopyalayın.
- Hiçbir veri bu bilgisayarın dışına gönderilmez.

## Şifre

- Şifreyi değiştirmek için komut satırında `python sunucu.py --sifre` çalıştırın.
- Giriş 12 saat geçerlidir. Art arda 5 hatalı denemeden sonra o bilgisayardan giriş 5 dakika kapanır.

## Güvenlik

- Sunucu yalnızca ofis ağında kullanılmalıdır. Modem üzerinden internete açmayın (port yönlendirme yapmayın).
- Ofis dışından erişim gerekirse ya da kiralık sunucuya geçilirse, HTTPS ve kişiye özel şifre eklenerek ayrıca kurulmalıdır.
