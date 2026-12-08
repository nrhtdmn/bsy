# BYS — Batarya Yönetim Sistemi

Bataryanın idari takibi için geliştirilmiş, sunucusuz, çevrimdışı çalışabilen web uygulaması (PWA). GitHub Pages'te yayınlanır; tüm veriler kullanıcının kendi tarayıcısında (IndexedDB) saklanır.

> **Önemli uyarı:** BYS gerçek bir askerî bilgi sistemi değildir ve gerçek operasyonlarda kullanılamaz. Kayıtlar yalnızca eğitim ve idari amaçlıdır. Gerçek kişisel, gizli veya hassas veri girmeyin. Atış, mühimmat ve namlu ekranlarında hedef, koordinat, ateş emri, balistik, sevk gibi operasyonel bilgiler tutulmaz.

## Özellikler

| Grup | Modüller |
|---|---|
| Genel | Kontrol paneli (kartlar tıklanınca detay), takvim, ajanda/notlar, hatırlatmalar, genel arama |
| Personel | Personel (iletişim, öğrenim, ehliyet, kurs, adres, aile vb.), izin, dilekçeler/talepler, günlük yoklama, takdir, disiplin kayıtları, eğitim ve performans |
| Sağlık ve RDM | Sağlık takibi (rapor, hastane kontrolü, görev kısıtı), RDM görüşmeleri (durum, sonraki görüşme) |
| Görev ve nöbet | Görevler, nöbet ve istirahat (nöbet yeri + istatistik), toplantılar, önemli tarihler (yıllık tekrar) |
| Malzeme ve araç | Malzeme, zimmet, dışarıya verilen malzemeler, araçlar, bakım geçmişi, arıza kayıtları, iş istekleri |
| Denetim ve belge | Denetlemeler, denetim eksiklikleri, belgeler, şablonlar, duyurular |
| Atış eğitimi | Atış eğitimi raporları, mühimmat özeti, namlu ölçüm kayıtları |
| Yönetim | Raporlar, yedekleme, ayarlar, işlem geçmişi |

### Başlıca davranışlar

- **İzin:** Varsayılan yıllık 30, mazeret 15 gün (Ayarlar'dan değişir); farklı hakkı olan personelin hakkı kendi kartındaki "İzin hakları" bölümünden girilir (`leaveLim`). Tarih çakışması ve hak aşımı engellenir; kalan bakiye ve izin yoğunluğu görünür. Günlük izinde başlangıç/bitiş saati seçilir, süre otomatik hesaplanır.
- **Yoklama:** Hazır, Görevlendirmede, Kursta, İzinli, Raporlu, İstirahatli (+ kullanıcı ekleyebilir). Onaylı izin → "İzinli", nöbet sonrası istirahat → "İstirahatli" otomatik gelir. Personel kartındaki görev durumu (yer, başlangıç/bitiş tarihi, belge no, neden) tarih aralığında yoklamaya durum + açıklama olarak gelir; bitiş tarihinden sonra "Hazır" olur. Günlük özet (mesaide / mevcut olmayan, yazdır, WhatsApp).
- **Nöbet:** Her nöbette "Yoklamaya etkisi" seçilir: kışla içi nöbet yoklamayı etkilemez ve yoklamada görünmez; kışla dışı nöbette personel nöbet süresince (mesai saatleriyle çakışan günlerde) "Nöbette" olur ve Hazır'dan düşer. Nöbet sonrası istirahat her iki durumda da "İstirahatli" olarak işlenir. Nöbet yeri, kim kaç nöbet tuttu istatistiği. İstirahat bitişi otomatik hesaplanır; çakışan nöbet/istirahat kaydı engellenir.
- **Zimmet / dışarıya teslim:** Stoktan fazla zimmet veya teslim verilemez; dışarıdaki miktar stoktan düşülür, iadesi geciken işaretlenir.
- **İş isteği ↔ arıza:** İş isteğine otomatik numara (İİ-YYYY-NNN) verilir; arıza kaydında numara seçilir/yazılır, durumlar birbirine göre güncellenir.
- **Açılır listeler:** Her açılır listeye formdan veya Ayarlar › Açılır listeler'den seçenek eklenir (LocalStorage `bysOpt`, JSON yedeğe dahil). "Diğer" seçilince açıklama alanı açılır.
- **Hatırlatmalar:** Okundu bilgisi LocalStorage `bysSeen`'de tutulur; zil sayacı yalnızca okunmamışları sayar.
- **Takvim:** Güne/saate tıklayarak ajanda notu eklenir; önemli tarihler her yıl tekrar eder.
- **Eski personel (arşiv):** Kadro durumu "Aktif" dışına alınan veya ayrılış/terhis tarihi gelen personel (`pOld`) Personel sayfasında "Eski personel" görünümüne taşınır; yoklamaya, panoya, hatırlatmalara ve yeni kayıtlardaki personel seçimlerine girmez. Eski kayıtlar ve raporlar korunur.
- **Emirler ve tebliğ:** Emri çıkaran makam, sayı, tarih, konu, tür, son tebliğ tarihi; tebliğ edilecek personel seçilir. "📝 Tebliğ işle" ile her kişi için tebliğ edildi + tarih/saat + tebliğ eden, edilemeyenler için neden (görevlendirme, kurs, izin…) ve açıklama girilir (`r.tb`). Bekleyenler hatırlatma ve panoya düşer; tebliğ listesi imza sütunuyla yazdırılır.
- **Danışmanlıklar:** Her personel için ayda bir "Aylık rutin" (aynı ay ikinci rutin engellenir; ertelenen/yapılamayan sayılmaz) ve sınırsız "İhtiyaca yönelik" görüşme. İhtiyaca yönelik görüşmeler rutin yerine sayılmaz. 6 aylık rutin çizelgesi, ay sonu yaklaşınca eksik rutin hatırlatması.
- **Doğum günleri:** Personel kartındaki doğum tarihi "Önemli Tarihler"e otomatik (`auto: "birth"`) doğum günü kaydı olarak eklenir/güncellenir/silinir (`syncBirths`).
- **Sağlık:** İstirahat / yatarak tedavi raporu olan personel yoklamada otomatik "Raporlu" gelir; hafif hizmet raporu açıklamaya yazılır. Kontrol tarihleri ve biten raporlar hatırlatmaya düşer.
- **RDM:** Planlı ve sonraki görüşmeler hatırlatmaya ve takvime düşer; "+ Sonraki görüşme" ile takip görüşmesi hazır doldurulur.
- **Görev ve bakım:** Geciken görevler ve yaklaşan bakımlar işaretlenir, hatırlatmalara düşer.
- **Atış raporları:** Atış / başarılı / başarısız / tekrar adetleri tutarlı olmalıdır. Yinelenen rapor numarası reddedilir. Onaylanan rapor kilitlenir; değişiklik yalnızca ayrı bir "düzeltme" kaydı olarak yapılır.
- **Mühimmat:** Kalan miktar otomatik hesaplanır; tutarsız giriş reddedilir; tür bazında stok özeti çıkar.
- **Namlu ölçümü:** Kabul aralığı dışındaki değer uyarı üretir; önceki ölçümle fark hesaplanır; ölçüm geçmişi grafikle izlenir.
- **Hassas ifade filtresi:** Atış, mühimmat ve namlu kayıtlarında operasyonel ifadeler (koordinat, ateş emri, balistik, sevk vb.) kaydedilemez; dışa aktarım ve yedekten de hariç tutulur.
- **Raporlama:** Hazır ve özel raporlar; tarih aralığı, personel ve alan seçimi; PDF (yazdır), Excel ve CSV çıktısı.
- **Dosyalar:** PDF, DOC/DOCX, XLS/XLSX, JPG/PNG, TXT eklenebilir (dosya başına en çok 5 MB). PDF, resim ve metin uygulama içinde önizlenir.

## Teknoloji

HTML5, CSS3 ve Vanilla JavaScript. Framework ve backend yoktur.

| Amaç | Teknoloji |
|---|---|
| Veri | IndexedDB (`bys` veritabanı) |
| Ayarlar | LocalStorage (yalnızca ayarlar ve logo) |
| Çevrimdışı çalışma | Service Worker + Web App Manifest |
| Grafikler | Chart.js |
| Takvim | FullCalendar |
| Excel / ZIP | SheetJS, JSZip |
| PDF önizleme | PDF.js |

Kütüphaneler `libraries/` klasöründe yerel kopya olarak bulunur; internet bağlantısı gerekmez.

## Klasör yapısı

```
BYS/
├── index.html
├── manifest.json
├── service-worker.js
├── css/style.css
├── assets/icons/icon.svg
├── libraries/              # Chart.js, FullCalendar, JSZip, SheetJS, PDF.js
└── js/
    ├── database.js         # IndexedDB katmanı, işlem geçmişi
    ├── app.js              # Yönlendirme, menü, hatırlatma motoru, kontrol paneli
    ├── engine.js           # Ortak CRUD motoru (form, tablo, arama, filtre, dosya)
    ├── modules.js          # Modül tanımları ve doğrulama kuralları
    ├── attendance.js       # Günlük yoklama
    ├── calendar.js         # Takvim
    ├── reports.js          # Raporlama
    └── backup.js           # Yedekleme ve ayarlar
```

## GitHub Pages'te yayınlama

1. Bu klasörün **içeriğini** (`index.html`, `js/`, `css/` vb.) bir GitHub deposunun köküne yükleyin.
2. Depoda **Settings → Pages** bölümünden kaynak olarak ana dalı ve `/ (root)` klasörünü seçin.
3. Birkaç dakika sonra `https://<kullanıcı>.github.io/<depo>/` adresinde açılır.
4. Telefonda tarayıcı menüsünden "Ana ekrana ekle / Uygulamayı yükle" ile kurabilirsiniz.

Yerelde denemek için klasörde basit bir sunucu başlatın (service worker `file://` ile çalışmaz):

```
python3 -m http.server 8000
```

Ardından `http://localhost:8000` adresini açın.

## Yeni sürüm yayınlarken

Kod veya kütüphane değiştirdiğinizde `service-worker.js` içindeki önbellek adını (şu an `bys-v11`) artırın; aksi halde cihazlar eski dosyaları önbellekten sunmaya devam eder. Yeni bir JS dosyası eklerseniz `index.html`'e ve service worker'ın dosya listesine de ekleyin.

## Veri ve yedekleme

- Veriler yalnızca **kullanıcının tarayıcısında** saklanır; sunucuya gönderilmez. Tarayıcı verisi silinirse kayıtlar kaybolur.
- **Yedekleme** sayfasından bütünlük özetli tam JSON yedek alın. Dosya eklerini de içerir.
- Geri yüklemede önce önizleme gösterilir; ardından "birleştir" (yalnızca yeni kayıtlar) veya "yerine koy" seçilir.
- Ayrıca tüm modüller CSV olarak ZIP'te dışa aktarılabilir ve veri bütünlüğü kontrolü yapılabilir.
- Ayarlar'daki hatırlatma süresine göre yedekleme zamanı geldiğinde uyarı çıkar.
- Cihaz değiştirirken veriler otomatik taşınmaz; yedeği yeni cihazda geri yükleyin.

## Ayarlar

Birim adı, tema (açık/koyu), tablo yoğunluğu, yıllık/mazeret izin hakkı, istirahat süresi, hatırlatma ve periyot günleri, varsayılan ölçüm birimi, namlu uyarı eşikleri, logo ve düzenleme PIN'i. "Uygulamayı yükle" sekmesi tarayıcının yükleme önerisini (`beforeinstallprompt`, `PWA` nesnesi app.js'te) tetikler; desteklenmiyorsa (ör. iOS Safari) adım adım elle yükleme talimatı gösterir ve güncelleme denetimi yapar.

Namlu uyarı eşikleri bu uygulamada yetkili kurumun genel bakım kriterlerine göre sizin tarafınızdan girilir; uygulama içinde varsayılan değer yoktur.

## Bilinen sınırlar

- **Tüm verileri sil** (Ayarlar › Veri yönetimi) için önce PIN belirlenmesi gerekir; PIN + "SİL" onayı istenir. İşlem geçmişi silme de PIN ister.
- **PIN gerçek bir güvenlik önlemi değildir.** Sunucusuz uygulamada yalnızca yanlışlıkla düzenlemeyi önler; tarayıcı geliştirici araçlarıyla aşılabilir.
- Çok kullanıcılı çalışma, kullanıcı rolleri ve cihazlar arası eşitleme yoktur.
- Manifest'te yalnızca SVG ikon vardır. Bazı cihazlarda yükleme önerisi için 192 ve 512 px PNG ikon eklemek gerekebilir.
- PDF çıktısı tarayıcının "Yazdır → PDF olarak kaydet" özelliğiyle üretilir.
- Uygulama otomatik testlerle değil, simüle edilmiş tarayıcıda doğrulanmıştır; gerçek cihazlarda takvim, PDF önizleme, yazdırma ve PWA kurulumu ayrıca denenmelidir.
