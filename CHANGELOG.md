# Değişiklik günlüğü

## 1.2.0-cockpit-alpha — Kokpit görsel önizleme
- Özgün fotogerçekçi alfa kokpit yüzeyi ve ayrı dönen DD direksiyon katmanı. Camlar ve aynadaki trafik canlı, göstergeler sürüş verisine bağlıdır.
- H-pattern vites hareketi, kaptan elleri, Dayı tesbihi, silecek, sinyaller, canlı güzergâh önizlemesi.
- Detaylı / Klasik kokpit, canlı aynalar ve kokpit navigasyonu seçenekleri; mevcut kayıt anahtarı korunur.
- Canlı ayna, gerçek oyun dünyasından düşük çözünürlüklü arka kamera görüntüsünü kaliteye göre günceller.
- UE5 için Blueprint bağlanabilir kokpit rig bileşeni eklendi; UE5 sahne/mesh/animasyon ve tam derleme henüz yapılmadı.
- Kullanıcının son kokpit isteğine odaklanmak için sırası gelmeden görsel önizleme hazırlanmıştır; sürüş Faz 2 ve radyo Faz 3 henüz tamamlanmadı.

## 1.1.0-alpha — Faz 1
- Yeni sürekli süpürmeli çarpışma çözümleyicisi: araç gövde boyutları, bağıl hareket ve temas zamanı.
- Durmakta olan oyuncuya temas, karşı yönden gelen araç, yanal temas ve konvoy çarpışmaları.
- Trafik araçları takip mesafesi ve öngörülü şerit kontrolü uygular; yeniden doğma noktalarının boşluğu kontrol edilir.
- Kaporta hasarı bağıl çarpışma hızına bağlıdır. Hafif temas tekrar tekrar hasar oluşturmaz.
- Önceki oyun döngüsü ve kayıtlar muhafaza edildi.
- UE5 C++ fizik çekirdeği, Blueprint arayüzü ve taşınabilir testler eklendi; tam UE5 derlemesi bekliyor.
- Android/Pages CI iş akışları tanımlandı. Depo erişimi düzeltildi; GitHub Actions JavaScript ve C++ testleri başarılı. Android SDK kurulum adımı güncellendi.

## 1.0.0-alpha
- Mevcut ilk oynanabilir web sürümü ve Android WebView sarmalayıcısı; özgün kaynaklar başlangıç commit'inde arşivlendi.

## 1.3.0
Dört açılı garaj, dış kamera, fren ve sinyal ışıkları, seçilebilir dokunmatik tuşlar ve çevrilebilir direksiyon. Devir saati ve tarayıcı kısayolları düzeltildi.

## 1.4.0
Dış sürüşte perspektif gövde, bağımsız tekerlekler, süspansiyon, takip kamerası ve dinamik çözünürlük.

## V1.5
Beş hatta sağ durak cepleri, yolcu kontrolü, sekiz yaya görünümü, semt yapıları, dizel motor ve havalı korna sesleri, tuşları topluca gizleme.
## 1.6.0 • Kaptan kariyeri

- Cepteki hatalı yavaşlama kaldırıldı. Freni bırakıp gaz verince kapı kapanır. Standart modda boş vitesten birinci vitese geçilir.
- J ile kaptan defteri, görevler, filo, tamir, evrak, yıkama ve kayıt. Kayıt bu cihazda tutulur. Yeni sürüşe başlamadan önce “Son kaydı yükle” seçeneğini kullan.
- İsteğe bağlı manuel debriyaj için sol Shift, marş için I, basılı el freni için boşluk, motorin için R. O dış kamerayı ortalar. Dış kamerada yatay sürükle. Tuşlar değiştirilebilir.
- Dinamik hava, saat döngüsü, sinyalizasyon, hız ve evrak denetimi, rakipler, yolcu replikleri, otomatik para üstü, aksesuarlar ve serbest sürüş.
- Sıkıştırılmış temsili yollarda eğim matematiksel olarak hesaplanır. İstasyonlar ve fiyatlar kurgusaldır. Türkçe ses cihaz desteğine bağlıdır. Serbest sürüş seçili yolun devamında çalışır.
