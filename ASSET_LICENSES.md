# Varlık ve lisans envanteri

| Varlık | Kaynak | Kullanım |
|---|---|---|
| Web araç, kokpit, bina, yol ve ağaç geometrisi | Dolmuş Driver özgün JavaScript/Canvas çizimleri | Proje içi özgün içerik; üçüncü taraf modeli yok |
| Android uygulama ikonu | Dolmuş Driver için özgün oluşturulmuş ikon | Proje içi kullanım |
| Türkçe referans görselleri | Kullanıcının paylaştığı tasarım referansları | Yalnızca görsel hedef; dağıtım paketine dahil değil |
| UE5 motoru | Epic Games | Unreal Engine lisans koşulları uygulanır; motor ikili dosyaları bu depoda bulunmaz |
| Android SDK/Gradle araçları | Google, Gradle ve ilgili sağlayıcılar | Derleme bağımlılıkları; kaynak ağacına dahil değil |
| Oyun sesleri | Mevcut prosedürel motor ve korna sesleri, cihazın Türkçe konuşma motoru | Harici müzik veya kayıt yok |

ETS2, gerçek araç markası logoları, korumalı müzik ve dışarıdan indirilen model/texture paketi bu fazda kullanılmadı. İleriki görsel fazlarda her model/doku için özgün kaynak URL'si, lisans türü, atıf ve dağıtım izni kayda eklenecek.

## V1.2 kokpit önizlemesi
- `dist/assets/cockpit-dd.webp`: kullanıcı referansı yalnızca görsel esin olarak kullanılarak bu proje için özel üretilen logosuz kokpit katmanı (yapay zekâ üretimi, özgün proje varlığı). Camlar alfa geçirgendir; dış çevre görüntüsü içermez.
- `dist/assets/steering-dd.webp`: proje için özel üretilen bağımsız, şeffaf açıklıklı DD amblemli direksiyon katmanı (yapay zekâ üretimi, özgün proje varlığı).
- Üretilen görseller WebP’ye sıkıştırıldı; üçüncü taraf marka logoları, ETS2 varlıkları, ücretli model paketi veya radyo kaydı eklenmedi. Referans görsellerinin kendisi dağıtılmamaktadır.

- dist/assets/van13.webp — Kullanıcının sağladığı araç görselinden ImageGen ile bu proje için üretilen markasız dört görünüm. Harici araç modeli kullanılmadı.

- V1.5: assets/people.webp ve assets/places.webp ImageGen ile oluşturulan temsili yaya ve yapı görselleridir. samples.js, Sound ile bu oyun için üretilen dizel ve havalı korna efektlerini içerir. Gerçek araç kaydı veya müzik içermez.
