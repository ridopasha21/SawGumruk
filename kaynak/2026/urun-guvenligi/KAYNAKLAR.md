# 2026 · Ürün Güvenliği ve Denetimi kaynak paketi

**Kontrol:** 19 Aralık 2026. **Durum:** kaynak arşivi eksik; bu PR tarife eşleştirmesi veya yayın değildir.

[Resmî Gazete fihristi](https://www.resmigazete.gov.tr/eskiler/2025/12/20251231M4.htm) ana paketteki **26** belgeyi doğruluyor. [Üçüncü mükerrer](https://www.resmigazete.gov.tr/eskiler/2025/12/20251231M3.htm) üzerinden 2026/33'ün dayanak değişikliği ve yıl içinde 2026/34–42 kaynaklarıyla birlikte **36 kayıt** [kaynak dizinine](tebligler.json) işlendi. Dizinde olmayan sayı veya GTİP, işlemin denetime tabi olmadığı anlamına gelmez. Bu, tespit edilen kaynakların dökümüdür; 19 Aralık sonrasını veya erişilemeyen yayınları kapsadığını iddia etmez.

## Depoya alınan asıl belge

| Belge | İndirme kaynağı | İndirme | SHA-256 | Okuma durumu |
|---|---|---|---|---|
| [2026/19 — tütün, alkol ve alkollü içkiler](2026-19.pdf) | [Tarım ve Orman Bakanlığı](https://www.tarimorman.gov.tr/TADAB/Belgeler/Tebli%C4%9Fler/2926_19_UGD_Teblig.pdf) | 19.12.2026 | `89b771f6bfa14ba205a0e2b71a6aeaa1e2b2737a7acd4e4dc434a1e5f2358689` | 7 sayfa. İlk sayfa RG başlığı görsel olarak kontrol edildi; metin katmanının karakter eşlemesi bozuk. Ekleri görselden doğrulayın. |

Kalan Resmî Gazete / Mevzuat dosyaları için doğrudan indirme 503 veya zaman aşımıyla sonuçlandı. Tarım (2026/5) ve metal hurda (2026/23) için bulunan diğer resmî indirme adresleri dizinde işaretli; yerel dosya veya doğrulanmış hash yok. Boş `archive` alanı «ek alınmadı» demektir. 14 [Bakanlık denetim rehberi](https://www.ticaret.gov.tr/duyurular/ithalat-denetimleri-rehber-dokumanlari) indirilebilir ve JSON'da adresli; ek tabloların tamamını içermedikleri için belge arşivi veya GTİP kaynağı sayılmadı. 2026/16 rehberinin dosya adı taslak ibaresi taşıyor.

## Claude’a devir

1. Önce resmî ana tebliğin **kapsam maddesini ve tüm eklerini**, sonra dizindeki değişikliklerini tarih sırasıyla dosyalayın. Ana ek + değişiklik ile güncel konsolide ek karıştırılmamalı; tarihli hesapta önceki sürüm korunmalı.
2. Oyuncaklarda [2026/38](https://www.resmigazete.gov.tr/eskiler/2026/07/20260711-55.htm), 11 Temmuz’da **Ek-1’in tamamını** değiştirdi. [Ek görselini](https://www.resmigazete.gov.tr/eskiler/2026/07/20260711-55_dosyalar/image006.jpg) okuyup satırları ikinci kez doğrulamadan eski eki güncel diye kullanmayın. [2026/34](https://www.resmigazete.gov.tr/eskiler/2026/04/20260403-11.htm) maddeleri iki farklı tarihte yürürlüğe giriyor; [2026/41](https://www.resmigazete.gov.tr/eskiler/2026/07/20260711-58.htm) yayım tarihinden ayrı olarak 1 Ocak’tan geçerli. [2026/35](https://www.resmigazete.gov.tr/eskiler/2026/06/20260625-6.htm) için ayrı PDF ek ve ürünün helal ibaresi koşulu var.
3. Her satırda tebliğ/ek, satır veya sayfa, RG, hukuki geçerlilik aralığı, kaynak ve doğrulama günü ayrı alan olsun. Tarife ön eki, tam GTİP, ürün tanımı, hariç tutulan ürün, rejim ve muafiyet koşulları ayrı ele alınmalı. Rehber, türetilmiş veya OCR sonucu tek başına bağlayıcı satır sayılmamalı.
4. Kapsamı doğrulanmayan GTİP için **«Doğrulanmadı»**, koşullu eşleşme için **«Ürün/rejim şartı kontrol edilmeli»** gösterin. GTİP eşleşti diye fiilî denetimin kesin olduğunu yazmayın; KEMT vergi sütunlarına dokunmayın. 2026/13 idari para cezaları, 2026/30 gözetim kuruluşu statüsü: tek başına tarife satırı değildir. TAREKS usulü için [Ticaret Bakanlığı TAREKS sayfasına](https://ticaret.gov.tr/urun-guvenligi/tareks) bakın.
