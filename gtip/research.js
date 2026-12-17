import { transferCode } from '../modules/research-handoff.js';

const $=id=>document.getElementById(id);
const gtip=$('tariff-search'), date=$('tariff-date'), name=$('name-search'), transfer=$('tariff-transfer');
const copyGtip=$('btb-copy-gtip'), copyName=$('btb-copy-name'), status=$('btb-status');
function update(){
  const code=transferCode(gtip.value);
  if(code){
    const target=new URL('../vergi/',location.href);
    target.searchParams.set('gtip',code);
    if(date.value)target.searchParams.set('date',date.value);
    transfer.href=target.href;
  }else transfer.removeAttribute('href');
  transfer.hidden=!code;
  const card=$('tariff-card');
  if(card){card.hidden=!code; if(code)card.href='../kart/?gtip='+code+(date.value?'&tarih='+date.value:''); else card.removeAttribute('href');}
  copyGtip.hidden=!code;
  copyName.hidden=!name.value.trim();
}
async function copy(text,field){
  try{
    await navigator.clipboard.writeText(text);
    status.textContent='Kopyalandı. Bakanlık ekranındaki “'+field+'” alanına yapıştır.';
  }catch{
    status.textContent='Otomatik kopyalama kullanılamadı. Metni elle seçip Bakanlık ekranındaki “'+field+'” alanına yapıştır.';
  }
}
copyGtip.addEventListener('click',()=>copy(transferCode(gtip.value),'Gtip Numarası'));
copyName.addEventListener('click',()=>copy(name.value.trim(),'Eşyanın Tanımı'));
for(const field of [gtip,date,name])for(const event of ['input','change'])field.addEventListener(event,update);
update();
