import { decimal, divideBy, fixed, mul } from '../modules/decimal.js';
import { cents, taxColumns } from './model.js';

const entered = value => String(value ?? '').trim() !== '';
const money = (value,label) => {
  try { return cents(value); }
  catch { throw new Error(label + ' için geçerli TL tutarı girin.'); }
};
const plain = value => value===null ? '' : (value/100n).toString()+','+(value%100n).toString().padStart(2,'0');
const parsePercent = (value,label) => decimal(value,label);
// BigInt used for all cent values. Decimal rates use exact rational arithmetic.
const roundedProduct = (amount,multiplier) => {
  const [n,d] = mul([amount,100n],multiplier);
  const valueInLira = fixed([n,d]);
  return BigInt(valueInLira.replace('.',''));
};
export function calculateItem(row, input, direction) {
  if (!['İthalat','İhracat'].includes(direction)) throw new Error('İşlem yönünü seçin.');
  if (!row.description?.trim() || !row.unit?.trim()) throw new Error('Satırdaki eşya cinsi ve birim gerekli.');
  const qty=decimal(row.quantity,'Eşya miktarı',{positive:true});
  const unitFob=money(input.unitFob,'Birim FOB');
  const fob=unitFob===null ? money(row.fob,'Satır FOB') : roundedProduct(unitFob,qty);
  let cif=null;
  if(direction==='İthalat'){
    cif=money(input.cif,'Doğrudan CIF');
    const freight=money(input.freight,'Toplam navlun'), insurance=money(input.insurance,'Toplam sigorta');
    if(cif!==null&&(freight!==null||insurance!==null))throw new Error('Ya doğrudan CIF girin ya da navlun ve sigortayı girin; ikisini birden kullanmayın.');
    if(cif===null&&(freight!==null||insurance!==null)){
      if(fob===null||freight===null||insurance===null)throw new Error('CIF hesabı için FOB, navlun ve sigorta gerekir. Yalnız uygulanmayan gider için 0 girin.');
      cif=fob+freight+insurance;
    }
    if(cif!==null&&fob!==null&&cif<fob)throw new Error('CIF tutarı bu hesapta FOB tutarından düşük olamaz.');
  }
  const taxAmounts={};
  const audit=[];
  for(const [key,label,short] of taxColumns){
    const calc=input.taxes?.[key] ?? {};
    const direct=money(calc.amount,label+' tutarı');
    const hasRate=entered(calc.rate), hasBase=entered(calc.base), useValue=calc.useValue===true;
    if(direct!==null && (hasRate||hasBase||useValue))
      throw new Error(label+': Ya doğrudan TL tutarını girin ya da oran ve matrahı girin.');
    if(!hasRate&&(hasBase||useValue))throw new Error(label+': Oran girin.');
    if(hasRate&&useValue&&hasBase)throw new Error(label+': Bir matrah seçin; kıymet ve elle matrah birlikte kullanılamaz.');
    if(hasRate&&useValue&&!['gv','igv'].includes(key))throw new Error(label+' için matrahı açıkça girin.');
    const basis=useValue?(direction==='İthalat'?cif:fob):money(calc.base,label+' matrahı');
    if(hasRate&&basis===null)throw new Error(label+': Matrah eksik. Otomatik varsayılmadı.');
    const amount=direct??(hasRate?roundedProduct(basis,divideBy(parsePercent(calc.rate,label+' oranı'),100)):null);
    if(amount!==null)audit.push({key,short,manual:direct!==null,rate:hasRate?String(calc.rate).trim():'',basis:plain(basis),amount:plain(amount)});
    taxAmounts[key]=amount;
  }
  const known=Object.values(taxAmounts).filter(amount=>amount!==null);
  const sum=known.length ? known.reduce((a,b)=>a+b,0n) : null;
  const complete=input.complete===true;
  if(complete&&sum===null)throw new Error('Vergilerin tamamı girildiyse en az bir vergi tutarı belirtin. Vergi yoksa ilgili kaleme açıkça 0 yazın.');
  const base=direction==='İthalat'?cif:fob;
  const value=complete&&base!==null ? base+sum : null;
  if(base===null && sum===null && fob===null) throw new Error('Kıymet veya vergi girdisi yok.');
  return {
    fields:{fob:plain(fob),cif:plain(cif),tax:complete?plain(sum):'',value:plain(value),
      ...Object.fromEntries(Object.entries(taxAmounts).map(([key,amount])=>[key,plain(amount)]))},
    knownTax:plain(sum), direction, complete, audit
  };
}
