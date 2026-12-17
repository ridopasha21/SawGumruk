import { gtipTaxes,taxGuidance,taxRateText,taxPeriodText } from '../modules/gtip-tax.js';
const gtip=document.getElementById('tariff-search'), date=document.getElementById('tariff-date');
const results=document.getElementById('tariff-tax-results');
function render(){
  results.replaceChildren();
  const data=gtipTaxes(gtip.value,date.value);
  if(!data.length){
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
