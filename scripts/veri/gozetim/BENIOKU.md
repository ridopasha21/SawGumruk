# Gözetim kaynak anlık görüntüsü (17.12.2026)

Kaynak: Cumhurbaşkanlığı Mevzuat Bilgi Sistemi'ndeki konsolide “İthalatta Gözetim Uygulanmasına İlişkin Tebliğ” metinleri (resmî metin, FSEK m.31).

- `tablolar.txt`: `scripts/gozetim-tarayici.js` çıktısı. Her tebliğin tablo satırları (biçim betiğin başında).
- `muafiyet.txt`: tebliğ no | CIF ise “CIF” | miktar muafiyeti cümlesi | menşeye bağlı not.
- `kayit-2020-9.txt`, `kayit-2022-1.txt`: kayda alma tebliğlerinin EK 1 listeleri (Mevzuat Bilgi Sistemi'ndeki ek .docx dosyalarından). 2022/1 satır sonundaki harf kayıt merkezidir (A Akdeniz, E Ege, O Orta Anadolu, I yalnız İTKİB); harfsiz satır bir öncekinin merkezini alır.

Yeniden üretmek için: `python3 scripts/import-gozetim.py --kontrol YYYY-AA-GG`
