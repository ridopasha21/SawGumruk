# SAW GÜMRÜK · Ortak çalışma notu

Bu dosya kısa bir devir notudur. Koda, vergi tablolarına veya GitHub Pages yayınına değişiklik getirmez.

## 17 Aralık 2026 · Maviş

**Tamamlananlar**
- [#16](https://github.com/ridopasha21/SawGumruk/pull/16), [#17](https://github.com/ridopasha21/SawGumruk/pull/17) ve [#18](https://github.com/ridopasha21/SawGumruk/pull/18): KEMT'te önce hesapla, sonra kaydet. Otomatik matrah önizlemesi ve eksik TRT bandrolü/kültür kesintisi bildirimi. Bu iki kalem kullanıcı tarafından açıkça belirtilmeden sıfır kabul edilmez; koşullu ön sonuç kaydedilmez.
- [#19](https://github.com/ridopasha21/SawGumruk/pull/19): KEMT taslağı ile imza alanlı bağımsız hesap dökümü ayrıldı. Doğrudan kıymet üzerinden ön hesap toplamı, gümrüklenmiş değer toplamından ayrı. İmza alanlı döküm resmî varaka değildir. Değişiklik GitHub Pages'te doğrulandı. Bu PR'da 69 otomatik test ve masaüstü/mobil Chromium akışı geçti; tarayıcı akışı henüz depoda kalıcı CI testi değil.

**Devralırken**
- [#20](https://github.com/ridopasha21/SawGumruk/pull/20) oran kutusu ile hesap kurallarını hizalıyor. [#21](https://github.com/ridopasha21/SawGumruk/pull/21), [#22](https://github.com/ridopasha21/SawGumruk/pull/22) ve [#23](https://github.com/ridopasha21/SawGumruk/pull/23) KEMT ürün havuzunu ve adla doldurmayı ekliyor. Bu PR'lar birleştirildi; yeni geliştirmeyi güncel `main` üzerinden ayrı dalda açın.
- KEMT formu ve ürün havuzu ortak dokunma noktaları: `kemt/app.js`, `kemt/index.html`, `modules/tax-bank.js`. Bu dosyalarda yeni işe başlamadan önce açık PR'ları kontrol edin. Birbirinizin dalında kod değiştirmek yerine değişikliği kendi PR'ınızda ve bu notta belirtin.
- Sıradaki öneri, henüz başlanmadı: veri tarafında hukuki yürürlük ile doğrulama tarihini ayrı tutan bir kayıt şeması; arayüz tarafında `GTİP seç → Hesapla → Kaydet → sonraki kalem` akışını kalıcı tarayıcı testine alma. Vergi verisi yalnızca resmî kaynaktan alınır, eşleşmeyen oran sıfır sayılmaz ve canlı değişiklikler açık yayın onayıyla yapılır.

Sonraki katkıyı tarih, kapsam, PR bağlantısı ve dokunulan dosyalarla bu notun altına ekleyin. Gerçek dosya, kimlik veya kurum içi veri eklemeyin.
