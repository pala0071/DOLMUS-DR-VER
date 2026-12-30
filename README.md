# Dolmuş Driver – İstanbul

Mevcut V1.0 oyununun devamı. V1.0 web ve Android sarmalayıcı kaynakları GitHub'daki `2ad6dbb5d6aaea78f89a7aff68530b5f932fab50` başlangıç commit'inde (yerel arşivde `v1.0-alpha-baseline` etiketiyle) değiştirilmeden korunur. Faz 1 dalı: `phase/01-collision`.

## Web ve Android (mevcut çalışan oyun)
- `dist/` mevcut tarayıcı sürümü. Herhangi bir statik HTTPS barındırıcı ile çalışır.
- `android/` mevcut oyunu Android WebView içinde paketler.
- `node tests/collision.test.cjs` çarpışma/AI testleri.
- `node --check dist/game.js` JavaScript sözdizimini kontrol eder.
- Android: JDK 17, Gradle 8.9, Android SDK 35 ile `gradle -p android assembleDebug`.
- GitHub Actions, testleri çalıştırıp imzalı debug APK artefaktını üretmek üzere yapılandırıldı. Debug imza, mevcut release imzasıyla aynı değildir. Release anahtarı kaynak ağacına eklenmez.
- GitHub Pages: depo Settings → Pages → Source: GitHub Actions. Web yayını yalnızca kabul edilerek main'e birleştirilmiş sürümden yapılır.

## UE5 geçişi (Faz 1)
`unreal/DolmusDriver/DolmusDriver.uproject` Unreal Engine 5.5 proje iskeleti ve C++ fizik modülü. UE5'in Chaos bileşenleri için katı UBoxComponent, CCD yapılandırması ve swept actor hareketi sunar. Mevcut web oyunuyla aynı metre/saniye çarpışma algoritması, takip mesafesi, öngörülü şerit kontrolü ve hasar hesaplamasını içerir. Henüz tam native oyun, sahne, araç modellemesi veya Blueprint bağlantıları aktarılmamıştır; bu aşamada çalışan oyun web/APK'dır.

- UE5.5 kurulu bir bilgisayarda .uproject dosyasını aç, C++ modülünü derle.
- Blueprint tarafında `StepTraffic`, `CanChangeLane`, `CanSpawnVehicle`, `ConfigureVehicleCollider` ve `SweptMoveVehicle` fonksiyonlarını kullan. Route-space metre değerlerini Unreal'ın santimetre dünya konumuna dönüştür. Sweep hareketinde BoxComponent kök bileşen olmalıdır. `StepTraffic` içindeki ID -1 oyuncudur; tüm ID'ler benzersiz olmalıdır. `Speed` ve `Cruise` m/s cinsindendir.
- Unreal Automation Test: `Dolmus.Faz1.SurekliCarpisma`.
- UE5 kurulumu olmayan makinelerde taşınabilir çekirdeği doğrula:
  ```bash
  g++ -std=c++17 -Wall -Wextra -Wpedantic -Werror -O2 -I unreal/DolmusDriver/Source/DolmusDriver/Public tests/collision_core_test.cpp -o /tmp/dolmus-core
  /tmp/dolmus-core
  ```
- UE editörü/Android cihazı bu geliştirme ortamında kurulu olmadığı için UE modülünün tam UBT derlemesi ve fiziksel telefon testi yapılmamıştır.
- UE5'te doğrudan GitHub Pages'te çalışacak native build varsayılmaz. Tarayıcı sürümü korunur; ileride gerçek UE görüntüsü için GPU sunucusu ve Pixel Streaming altyapısı ayrı bir gereksinimdir.

## Kontroller ve kayıtlar
V1.0 kontrolleri, Türkçe metinler, beş güzergâh, yolcu ücretleri, araç renkleri, kaptan, kapı, korna, ayarlanabilir klavye ve taşınabilir mobil butonlar korunmuştur. LocalStorage anahtarı değişmedi. Faz 1 yeni hat veya grafik tasarımı eklemez.

## V1.2 kokpit önizleme
- Kokpit yüzeyi, gerçekçi özgün görsel ve hareketli direksiyon katmanından oluşur; gerçek zamanlı 3D yolun üstüne çizilir. Bu web/Android önizleme tam native UE5 kokpiti değildir.
- Grafik ayarlarından Detaylı / Klasik kokpit, canlı aynalar ve navigasyon seçilebilir. Canlı ayna son trafik durumunu arka kamera ile çizer; Düşük 5 Hz, Orta ~8 Hz, Yüksek 12.5 Hz, Ultra ~15 Hz.
- `node tests/cockpit.test.cjs` kokpit hareket bağlantılarını, ayna güncellemesini ve arka kamera trafik seçimini doğrular.
- UE5 `DolmusCockpitRig` bileşeni ve kurulum talimatı: `unreal/DolmusDriver/Docs/KOKPIT_KURULUMU.md`. Native render ve UBT doğrulaması bekliyor.

## V1.3 • Dış kamera ve dokunmatik
Menüde “Dış kamerayla başlat” veya sürüşte Kamera (varsayılan V). Garajda dört açı, sürüşte gerçek zamanlı yol üzerinde arkadan araç katmanı bulunur. Serbest dönülen bir 3B model değildir.
Ayarlar → Dokunmatik bölümünde ekran tuşlarını, boyutu ve yön kontrolünü seç. “Buton konumlarını düzenle” ile sürükleyip kaydet. Fareyle denemek için “Her zaman” seç. Direksiyonu çemberinden döndür, bırakınca merkezlenir.

## V1.4
Dış sürüş kamerası artık perspektif izdüşümlü araç geometrisi kullanır. Arka kapı dokusu ve garaj görselleri V1.3 kaynağından gelir. Çözünürlük yalnız dünya çiziminde otomatik ölçeklenir.

## V1.5 • Cep duraklar
Sarı cepte durup kapıyı açın (K). Ana şeritte yolcu işlemi yapılmaz. Ayarlar → Dokunmatik → Tümünü gizle ile ekran tuşları kapanır. Sağ üstteki saate dokunarak ayarları yeniden açabilirsiniz.
Sesler oyun paketinin içindedir. Motor devri hıza, gaz ve vitese bağlıdır. İnsanlar ve yapılar perspektif ölçekli iki boyutlu görsellerdir. Gerçek güzergâh ölçeği ve bina ölçüleri temsildir.
## 1.6.0 • Kaptan kariyeri

- Cepteki hatalı yavaşlama kaldırıldı. Freni bırakıp gaz verince kapı kapanır. Standart modda boş vitesten birinci vitese geçilir.
- J ile kaptan defteri, görevler, filo, tamir, evrak, yıkama ve kayıt. Kayıt bu cihazda tutulur. Yeni sürüşe başlamadan önce “Son kaydı yükle” seçeneğini kullan.
- İsteğe bağlı manuel debriyaj için sol Shift, marş için I, basılı el freni için boşluk, motorin için R. O dış kamerayı ortalar. Dış kamerada yatay sürükle. Tuşlar değiştirilebilir.
- Dinamik hava, saat döngüsü, sinyalizasyon, hız ve evrak denetimi, rakipler, yolcu replikleri, otomatik para üstü, aksesuarlar ve serbest sürüş.
- Sıkıştırılmış temsili yollarda eğim matematiksel olarak hesaplanır. İstasyonlar ve fiyatlar kurgusaldır. Türkçe ses cihaz desteğine bağlıdır. Serbest sürüş seçili yolun devamında çalışır.
