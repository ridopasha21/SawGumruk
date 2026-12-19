// GTİP Saptırması Avcısı: yapay zekâ katmanı.
// Bu katman KAPALIDIR. Analiz tamamen tarayıcıda, sitedeki resmî kaynaklı verilerle yapılır;
// girilen beyan bilgisi hiçbir sunucuya veya harici yapay zekâ servisine gönderilmez.
// İleride açılırsa: kullanıcı her gönderimden önce neyin, nereye gönderileceğini ekranda görüp onaylamalı;
// kişi bilgisi, firma adı ve beyanname numarası hiçbir durumda gönderilmez; çıktı yalnız öneri olarak gösterilir.
export const YZ_DURUM = Object.freeze({
  acik: false,
  metin: 'Yapay zekâ katmanı kapalı. Analiz yalnız bu cihazda, sitedeki resmî verilerle yapılır; girdiğin bilgiler hiçbir yere gönderilmez.',
});

export async function yzYorum() {
  throw new Error('Yapay zekâ katmanı kapalı.');
}
