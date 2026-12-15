# SAW GÜMRÜK · Gümrük Muayene Asistanı

Bağımsız, resmî olmayan hesaplama pilotu. Gerçek yolcu, beyanname veya kurum içi veri kullanmayın. Şimdilik yalnız doğrulanmış satırları gösterir, tahakkuk veya ithalat uygunluğu üretmez.

## Yerelde açma ve test
- Ön koşul: Python 3 ve Node.js 22+.
- `python3 -m http.server 8080 --bind 127.0.0.1` ile açıp tarayıcıdan `http://127.0.0.1:8080` adresine gidin. Modüller için doğrudan dosyaya çift tıklamak yerine yerel HTTP kullanın.
- `npm test`: ağ erişimi ve bağımlılık kurulumu gerektirmez.
- `hesaplama.js` tarayıcıdan bağımsız motor, `data/rates.js` tarihli kaynak kayıtları, `modules/decimal.js` kesin ondalık aritmetiktir.
- Kaynaklar, kapsam ve inceleme notları: [docs/pilot.md](docs/pilot.md).

Bu paket, site, DNS veya GitHub Pages ayarlarını değiştirmez.
