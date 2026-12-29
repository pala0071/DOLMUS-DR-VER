# Faz 1 test raporu

## Başarılı doğrulamalar
- JavaScript sözdizimi: motor, oyun ve yeni çarpışma modülü.
- 14 çarpışma/trafik testi: arkadan, yanal, karşı yönden, duran araç, zincirleme temas, başlangıçta örtüşme, şerit güvenliği, takip mesafesi ve yeniden doğma, 1.000 rastgele süpürme, 32 araç ile 1.800 adımlık simülasyon.
- 6 oyun regresyon testi: kaydedilmiş ayarlar/bakiye, gerçek oyun update fonksiyonunda çarpışma+Kaporta, yolcu ve 46/52 TL ücret hesabı, kapıyı kapatma, vites/harita/dörtlü/kontak, klavye ataması ve dokunmatik konumun kaydı.
- Taşınabilir C++ çekirdeği g++ C++17, -Wall -Wextra -Wpedantic -Werror ile derlendi; 1.000 ek rastgele senaryo dahil çarpışma testleri geçti.
- Android APK: DEX derleme, manifest, V2/V3 APK imza doğrulaması, V1.0 ile aynı imzalayan sertifika ve APK içerisindeki 5 web dosyasının kaynaklarla birebir byte eşleşmesi.
- Eski web kaynaklarının ilk commit'te birebir aynı olduğu SHA256 ve diff ile doğrulandı.

## Doğrulanamayanlar / kapsam
- Gerçek tarayıcı GPU/arayüz testi, yeni ekran görüntüsü: bu turda canlı browser kontrolü erişilebilir değildi. Oyun regresyonu DOM/renderer test double ile yapıldı.
- Fiziksel Android cihaz/emülatör açılış testi: cihaz/emülatör yok.
- Unreal Engine 5.5 UBT/UHT proje derlemesi ve native sahne testi: UE5 editörü/SDK kurulu değil; yalnız bağımsız C++ çekirdeği derlendi.
- GitHub: ilk yazma denemesinde HTTP 403 alındı; kullanıcının depo erişimi onayıyla çözüldü. Mevcut V1.0 kaynak ağacı ve Faz 1 kaynak ağacı GitHub’da birebir SHA eşleşmesiyle yayımlandı. GitHub Actions #1 JavaScript ve bağımsız C++ testleri geçti. Android işi eski `sdkmanager tools` paketinin kaldırılması nedeniyle SDK kurulumunda durdu; Runner PATH üzerinde `sdkmanager` de bulunmadığı için setup-android aksiyonunun belgelenmiş `packages` girdisiyle eski `tools` paketi açıkça dışarıda bırakıldı. GitHub Pages kaynağı GitHub Actions olarak etkinleştirildi; ilk dağıtım sonucu ayrıca doğrulanacak.
- Kokpit ve çevre görünümü bu fazda bilerek değiştirilmedi; REF-1/2 ve ETS2 görsel kalite karşılaştırması görsel fazlarda yapılacak.
- Çarpışma doğrulaması tanımlı konservatif güzergâh uzayı kutuları ve test edilen senaryolar içindir; tüm donanım ve edge-case'lerde mutlak hatasızlık iddiası değildir.

## V1.2 kokpit önizleme doğrulaması
- 14 çarpışma, 6 mevcut oyun regresyon ve 6 kokpit/ayna kontrolü yerel olarak geçti. Taşınabilir C++ çarpışma çekirdeği yeniden geçti.
- Alfa WebP varlıkları: kokpit 1672×941; direksiyon 768×768; toplam yaklaşık 363 KB. Oyun dış çevresi mevcut canlı motor tarafından çizilir.
- Native UE5 editörü ve fiziksel Android cihazı yok; yeni rig yalnız kaynak seviyesinde hazırlandı. Referansın dış ortamı, PBR şehir modeli, gerçek radyo ve tam UE5 native oyun bu önizleme kapsamında değil.
