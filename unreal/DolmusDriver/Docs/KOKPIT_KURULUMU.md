# UE5 kokpit bağlantı taslağı

Mevcut C++ projesine `DolmusCockpitRig` Actor Component eklendi. Native UE5 editöründe derlenmedi; mesh, map ve animasyon varlıkları henüz bağlanmadı. Bu modül tamamlanmış bir UE5 oyunu değildir.

1. Araç Blueprint'inde gerçek ölçülerde, özgün/logosuz ve kullanım lisansı doğrulanmış kokpit mesh'lerini ekle. PBR base color, normal, roughness, metalness ve AO materyalleri oluştur.
2. Sürücü kamera konumunu, ön panelin yaklaşık alt yarıda kalacağı şekilde ayarla. Direksiyon, vites, ibreler ve silecekleri ayrı mesh/pivot olarak kur. Varsayılan pivot dönüş eksenlerini mesh'e göre hizala (direksiyon/ibre roll, silecek yaw).
3. Blueprint'e `DolmusCockpitRig` bileşenini ekle; ayrı pivotları Inspector'da ata. `SetDrivingState` ile sürüş verisini (km/sa, dev/dk, vites, yön, silecek, kontak) ilet. `CacheRestPoses` ilk pozisyonları alır.
4. Aynalar için ayrı SceneCaptureComponent2D bileşenleri, render target'lar ve aynaya özgü UV materyalleri kur; aracın dış ve iç kamerasını hizala. `Mirrors` dizisine bileşenleri ata. Düşük 8, Orta 15, Yüksek 24 ve Ultra 30 Hz önerilen başlangıç değerleri; donanım ölçümüne göre ayarlanmalıdır.
5. UE5 sahne/mesh kurulduktan sonra fiziksel PC ve Android cihazlarında test et. Windows native, Android native ve web (mevcut HTML sürümü veya ayrı Pixel Streaming sunucusu) aynı paket değildir.
