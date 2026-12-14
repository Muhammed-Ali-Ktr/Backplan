# Backplan

Windows 10 ve 11 (x64) için çevrimdışı çalışan masaüstü duvar kâğıdı yöneticisi. ZİFT Studio adına Muhammet Ali Kıtır tarafından geliştirilmiştir. Herkese açık paket ilk açılışta beş örnek duvar kâğıdı ekler.

## Backplan v1.5.2 indir

| Windows x64 | İndirme |
| --- | --- |
| Kurulumlu sürüm | [Backplan-Setup.exe](https://github.com/Muhammed-Ali-Ktr/Backplan/releases/download/v1.5.2/Backplan-Setup.exe) |
| Taşınabilir sürüm | [Backplan.exe](https://github.com/Muhammed-Ali-Ktr/Backplan/releases/download/v1.5.2/Backplan.exe) |

[v1.5.2 sürüm notları](https://github.com/Muhammed-Ali-Ktr/Backplan/releases/tag/v1.5.2)

## Ek duvar kâğıtları

[53 duvar kâğıdını ZIP olarak indir](https://github.com/Muhammed-Ali-Ktr/Backplan-Wallpapers/releases/download/v1.0.0/Backplan-Wallpapers.zip) · [Koleksiyona göz at](https://github.com/Muhammed-Ali-Ktr/Backplan-Wallpapers)

Koleksiyonda 40 yatay, 10 dikey ve 3 kare görsel var. ZIP’i çıkardıktan sonra görselleri Backplan penceresine sürükleyebilir veya **Görsel yükle** düğmesiyle seçebilirsiniz.

## Ekran görüntüleri

### Ana Sayfa

![Backplan ana sayfası, arama, yön filtreleri ve örnek duvar kâğıdı kütüphanesi](docs/images/ana-sayfa.png)

### Canlı kırpma önizlemesi

Soldaki kırpma çerçevesini hareket ettirdikçe sağdaki önizleme, seçili monitörün en-boy oranında güncellenir.

![Kırpma çerçevesi görsel üzerinde hareket ettikçe dikey monitör önizlemesinin değiştiğini gösteren animasyon](docs/images/canli-kirpma.gif)

### Ayarlar ve geliştirici bilgisi

![Ayarlar ekranında Backplan sürümü, MIT lisans bilgisi ve ZİFT Studio geliştirici kimliği](docs/images/ayarlar.png)

## Kurulum (önerilen)

1. `dist/Backplan-Setup.exe` dosyasını çalıştırın.
2. Kurulum sihirbazında hedef klasörü seçin.
3. Masaüstü ve Başlat menüsü kısayolları oluşturulur.
4. Backplan’ı kısayoldan veya seçtiğiniz kurulum klasöründeki `Backplan.exe` ile açın.

Kurulum istemiyorsanız `dist/Backplan.exe` taşınabilir sürümünü doğrudan çalıştırabilirsiniz. Windows ile başlat ayarını taşınabilir sürümde kullanacaksanız EXE’yi sabit bir klasörde tutun. Dağıtım dosyaları kod imzası olmadan oluşturuldu.

## Kullanım

- **Görsel yükle** düğmesiyle dosya seçin veya görselleri pencereye bırakın. Bir klasörün tamamını **Ayarlar → Klasörden içe aktar** üzerinden ekleyebilirsiniz.
- Ana Sayfa ilk açılışta **Yatay** görselleri gösterir. **Dikey**, **Kare** ve **Tümü** seçenekleriyle diğer görselleri açabilirsiniz. **Kategori** menüsü seçtiğiniz yönü bir görsel temasıyla daraltır.
- Kartın resmine tıklayarak boyutu ve çözünürlüğü görebilirsiniz. **Uygula** ile hedef ekranı ve o ekrana ait yerleşimi seçin. Son kullanılan yerleşim her ekran için ayrı saklanır. **Geçmiş** sayfasından aynı görseli yeniden uygulayabilirsiniz.
- **Doldur** modunda çerçeveyi sürükleyerek ya da ok tuşlarıyla taşıyarak görünmesini istediğiniz bölgeyi seçin. **Yakınlaştır** çerçeveyi küçültür ve monitörün oranını korur. **Sığdır** görselin tamamını gösterir.
- **Monitördeki görünüm** panelinde sonucu uygulamadan önce izleyin. Kırpma, yakınlaştırma, yerleşim ve monitör seçimleri önizlemeyi anında günceller.
- Görsel hedef monitörün çözünürlüğünde hazırlanır. Windows’un genel yerleşimi korunur. Windows bir görseli tüm ekranlara **Yay** ayarıyla yayıyorsa ayrı ekranlara uygulamak için önce Windows ayarlarından başka bir yerleşim seçin.
- **Ayarlar** sayfasında temayı, yerleşimi, varsayılan içe aktarma klasörünü, Windows ile başlatmayı ve animasyonları değiştirebilirsiniz.

## Geliştirici olarak çalıştırma

```powershell
npm ci
npm start
```

Windows x64 üzerinde NSIS kurulum paketini ve taşınabilir EXE’yi yeniden üretmek için:

```powershell
npm run dist
```

Kişisel koleksiyon `assets/catalog/catalog.json` ile mevcutsa `npm run dist:local` komutu onu dahil eder ve dosyaları `dist/local/` altında oluşturur. Herkese açık derleme için `npm run dist` kullanın.

## GitHub yayını

1. Bir GitHub deposu oluşturun ve kaynak dosyaları, kökteki `LICENSE` ve `ASSET-NOTICES.md` ile birlikte ekleyin. `.gitignore` kişisel görselleri, bağımlılıkları ve derleme çıktılarını dışarıda bırakır.
2. Yeni sürümün etiketiyle bir GitHub Release oluşturun. `npm run dist` ile üretilen `dist/Backplan-Setup.exe` ve `dist/Backplan.exe` dosyalarını Release’e ekleyin.
3. Bir katkı önermek için bir Issue veya Pull Request açabilirsiniz.

## Lisans

Kaynak kodu ve proje belgeleri [MIT Lisansı](LICENSE) ile dağıtılır. ZİFT Studio geliştirici görsellerinin kullanım koşulları ve paket içeriği [görsel varlık bildirimlerinde](ASSET-NOTICES.md) açıklanır.

## Veriler

Görseller, favoriler, geçmiş ve ayarlar `%APPDATA%\Backplan` altında saklanır. Kurulumlu ve taşınabilir sürümler aynı kullanıcı kütüphanesini kullanır. Görseli kütüphaneden silmek, içe aktarmak için seçtiğiniz kaynak dosyayı etkilemez. Windows, uygulanan duvar kâğıdını Backplan kapalıyken de kullanır.
