import { BACKUP_MAX_BYTES, exportBackup, importBackup, makeItem, readBank, removeRecipe, todayTR } from '../modules/tax-bank.js';
import { asTl, cents } from './model.js';

const keys=['gv','igv','otvTotal','kdv'];
const money=a=>asTl(a)+' TL';
const taxes=item=>keys.reduce((sum,key)=>sum+(cents(item[key])??0n),0n);
const $=id=>document.getElementById(id);
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const button=(text,action)=>{
  const el=node('button',text);el.type='button';el.onclick=action;return el;
};
const fold=text=>String(text).toLocaleLowerCase('tr-TR');
const quantity=v=>/^\d{1,8}$/.test(String(v))&&Number(v)>=1;

export function prepareCart(entries, cart, date) {
  if(!cart.size)throw new Error('Sepet boş.');
  const recipes=new Map(entries.map(r=>[r.id,r]));
  return [...cart].map(([id,n])=>makeItem(recipes.get(id),n,date));
}

export function mountCart(transfer) {
  let entries=[];
  const cart=new Map();
  const chosen=new Map();
  const date=$('bank-date'), search=$('bank-search');
  const status=message=>$('bank-status').textContent=message;
  date.value=todayTR();

  function field(value,title,onChange,onStep){
    const wrap=node('div');wrap.className='quantity-control';
    const input=node('input');input.type='number';input.min='1';input.max='99999999';input.step='1';input.inputMode='numeric';
    input.setAttribute('aria-label',title+' adedi');input.value=value;
    input.oninput=()=>onChange(input.value);
    function step(delta) {
      input.value=Math.max(1,Math.min(99_999_999,(quantity(input.value)?+input.value:1)+delta));
      onStep(input.value);
    }
    const less=button('−',()=>step(-1)), more=button('+',()=>step(1));
    less.setAttribute('aria-label',title+' adedini azalt');more.setAttribute('aria-label',title+' adedini artır');
    wrap.append(less,input,more);
    return {wrap,input};
  }

  function refresh(){
    try {entries=readBank();renderProducts();renderCart();}
    catch {entries=[];renderProducts();renderCart();status('Kayıtlı hesaplar okunamadı.');}
  }
  function renderProducts(){
    const host=$('bank-products');host.replaceChildren();
    const q=fold(search.value.trim());
    const list=entries.filter(r=>!q||fold(r.name).includes(q)||r.gtip.replaceAll('.','').includes(q.replaceAll('.','')));
    if(!entries.length){
      const link=node('a','Genel Vergi’den');link.href='../vergi/';
      const p=node('p','Henüz kayıtlı ürün yok. Bir kalemi hesapladıktan sonra “Ürün havuzuna kaydet” ile ya da ');
      p.append(link,' kaydedebilirsin.');host.append(p);return;
    }
    if(!list.length){host.append(node('p','Bu aramayla eşleşen kayıt yok.'));return;}
    list.sort((a,b)=>(b.date===date.value)-(a.date===date.value)||a.name.localeCompare(b.name,'tr'));
    for(const item of list){
      const card=node('article');card.className='catalog-product';
      const available=item.date===date.value;
      const controls=field(chosen.get(item.id)||'1',item.name,v=>chosen.set(item.id,v),v=>chosen.set(item.id,v));
      const add=button('Sepete ekle',()=>{
        try {
          const n=controls.input.value;
          if(!quantity(n))throw new Error('Adet pozitif tam sayı olmalı.');
          const prior=cart.get(item.id)??'0';
          const next=String(Number(prior)+Number(n));
          makeItem(item,next,date.value);
          cart.set(item.id,next);renderCart();status(item.name+' sepete eklendi.');
        } catch(e){status(e.message);}
      });
      add.className='primary';add.disabled=!available;add.setAttribute('aria-label',item.name+' sepete ekle');
      const remove=button('Kaydı sil',()=>{
        if(!window.confirm(item.name+' kaydı silinsin mi? Belgeye aktarılmış satırlar kalır.'))return;
        try {removeRecipe(item.id);cart.delete(item.id);refresh();status('Kayıt silindi.');}catch(e){status(e.message);}
      });
      remove.setAttribute('aria-label',item.name+' kaydını sil');
      card.append(node('h4',item.name),node('p','GTİP '+item.gtip+' · '+item.date),node('strong',item.unitValue+' TL / adet'));
      if(!available)card.append(node('small','Seçilen hesap tarihine ait değil.'));
      const actions=node('div');actions.className='catalog-actions';actions.append(controls.wrap,add,remove);card.append(actions);host.append(card);
    }
  }
  function renderTotals(){
    const out=$('bank-totals'), send=$('bank-transfer');
    $('bank-badge').textContent='Sepet: '+cart.size;
    if(!cart.size){send.disabled=true;out.textContent='';return;}
    try {
      const items=prepareCart(entries,cart,date.value);
      const count=items.reduce((n,r)=>n+Number(r.quantity),0);
      const value=items.reduce((n,item)=>n+(cents(item.directValue)??0n),0n);
      const tax=items.reduce((n,item)=>n+taxes(item),0n);
      out.textContent=count+' adet · Kıymet: '+money(value)+' · Vergi ön toplamı: '+money(tax);
      send.disabled=false;
    } catch(e){send.disabled=true;out.textContent=e.message;}
  }
  function renderCart(){
    const host=$('bank-cart');host.replaceChildren();
    if(!cart.size)host.append(node('p','Sepet boş.'));
    for(const [id,n] of cart){
      const product=entries.find(r=>r.id===id);
      const line=node('article');line.className='cart-line';
      const name=product?.name||'Bulunamayan kayıt';
      const total=node('small');
      const update=()=>{
        try {
          const item=makeItem(product,cart.get(id),date.value);
          total.textContent='Kıymet: '+money(cents(item.directValue))+' · Vergi: '+money(taxes(item));
        }
        catch(e){total.textContent=e.message;}
      };
      const change=v=>{cart.set(id,v);update();renderTotals();};
      const controls=field(n,'Sepetteki '+name,change,change);
      const drop=button('Çıkar',()=>{cart.delete(id);renderCart();status(name+' sepetten çıkarıldı.');});drop.setAttribute('aria-label',name+' sepetten çıkar');
      const actions=node('div');actions.className='catalog-actions';actions.append(controls.wrap,drop);
      line.append(node('strong',name),total,actions);host.append(line);update();
    }
    renderTotals();
  }

  const backupStatus=message=>$('bank-backup-status').textContent=message;
  $('bank-export').onclick=()=>{
    try {
      const url=URL.createObjectURL(new Blob([exportBackup()],{type:'application/json'}));
      const a=node('a');
      a.href=url;a.download='saw-gumruk-urun-arsivi-'+todayTR()+'.json';
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      backupStatus('Yedek indirmesi başlatıldı.');
    } catch(e){backupStatus(e.message);}
  };
  const fileInput=$('bank-file');
  $('bank-import').onclick=()=>fileInput.click();
  fileInput.onchange=async()=>{
    try{
      const file=fileInput.files?.[0];
      if(!file)return;
      if(file.size>BACKUP_MAX_BYTES)throw new Error('Yedek dosyası en fazla 512 KB olabilir.');
      const result=importBackup(await file.text());
      refresh();
      backupStatus(result.added+' yeni ürün eklendi. '+result.skipped+' mevcut veya tekrarlı kayıt atlandı. Mevcut kayıtlar değiştirilmedi.');
    } catch(e){backupStatus(e.message);}
    finally{fileInput.value='';}
  };

  search.addEventListener('input',renderProducts);
  date.addEventListener('input',()=>{renderProducts();renderCart();});
  $('tax-bank').addEventListener('toggle',()=>{if($('tax-bank').open)refresh();});
  window.addEventListener('storage',refresh);
  $('bank-transfer').onclick=()=>{
    try {
      const items=prepareCart(readBank(),cart,date.value);
      transfer(items);
      cart.clear();renderCart();status(items.length+' farklı ürün KEMT varakasına aktarıldı. Eşya tablosundan önizleyip yazdırabilirsin.');
    } catch(e){status(e.message);}
  };
  refresh();
  return {
    refresh,
    snapshot:()=>({entries:[...cart],date:date.value,search:search.value}),
    restore(data){
      cart.clear();
      date.value=typeof data?.date==='string'?data.date:todayTR();
      search.value=typeof data?.search==='string'?data.search:'';
      if(Array.isArray(data?.entries)){
        for(const pair of data.entries.slice(0,250)){
          if(Array.isArray(pair)&&typeof pair[0]==='string'&&typeof pair[1]==='string')cart.set(pair[0],pair[1]);
        }
      }
      refresh();
    }
  };
}
