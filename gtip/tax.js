import { gtipTaxes,taxGuidance,taxRateText,taxPeriodText } from '../modules/gtip-tax.js';
import { gozetimYukle } from '../modules/gozetim.js';
import { kapsamUyarisi } from '../modules/veri-kapsami.js';
import { gozetimSatirlari } from '../modules/gozetim-gorunum.js';
const gtip=document.getElementById('tariff-search'), date=document.getElementById('tariff-date');
// Vergiye esas tarih kendiliğinden bugün (İstanbul saatiyle); kullanıcı değiştirebilir.
if(!date.value)date.value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
const results=document.getElementById('tariff-tax-results'), gozetimKap=document.getElementById('tariff-gozetim');
let gozetimIstek=0;
// Gözetim satırları: kod 12 haneliyse resmî tebliğ verisinden (ilk ihtiyaçta yüklenir).
async function gozetim(){
  const no=++gozetimIstek, kod=gtip.value.replace(/\D/g,'');
  gozetimKap.replaceChildren();
  if(kod.length!==12)return;
  try{
    const veri=await gozetimYukle();
    if(no===gozetimIstek)gozetimKap.replaceChildren(...gozetimSatirlari(veri,kod,{tarih:date.value}));
  }catch{
    if(no===gozetimIstek)gozetimKap.replaceChildren(Object.assign(document.createElement('p'),{textContent:'Gözetim verisi yüklenemedi. Önlemleri TARA’dan kontrol et.'}));
  }
}
function render(){
  results.replaceChildren();
  gozetim();
  const data=gtipTaxes(gtip.value,date.value), uyari=kapsamUyarisi(date.value);
  if(uyari){const p=document.createElement('p');p.className='degisim kapsam-uyari';p.textContent=uyari;results.append(p);}
  if(!data.length){
    if(uyari)return;
    results.textContent='Doğrulanmış kayıt bulunamadı. 12 haneli GTİP ve vergiye esas tarihi kontrol et. Kayıt yoksa vergi sıfır sayılmaz; TARA’dan doğrula.';
    return;
  }
  for(const rule of data){
    const p=document.createElement('p');
    const a=document.createElement('a');a.href=rule.source;a.textContent=rule.authority;
    p.append(rule.kind+' · '+taxRateText(rule)+' · ',a,' · '+taxPeriodText(rule));
    for(const f of rule.footnotes??[]){const n=document.createElement('small');n.style.display='block';n.textContent='Dipnot ('+f.no+'): '+f.metin;p.append(n);}
    results.append(p);
  }
  for(const g of taxGuidance(gtip.value,date.value)){
    const p=document.createElement('p'), a=document.createElement('a');a.href=g.source;a.textContent=g.authority;
    p.append(g.kind+' · '+(g.choices?'seçim gerekir: '+g.choices.map(c=>c.label+' %'+c.percent.replace('.',',')).join(' / ')+'. ':'özel hesap: ')+g.message+' ',a);
    results.append(p);
  }
  const missing=['GV','İGV','ÖTV','KDV','TRT bandrolü','Kültür kesintisi'].filter(k=>!data.some(r=>r.kind===k));
  const p=document.createElement('p');p.textContent='Bu tarih için otomatik kayıt yok: '+missing.join(', ')+'. GV ve İGV: Diğer Ülkeler; muafiyet ve özel koşulları kontrol et.';
  results.append(p);
}
for(const field of [gtip,date])for(const event of ['input','change'])field.addEventListener(event,render);
render();
