import { requiresSpecialExcise } from '../modules/ithalat-otv-kdv.js';
import { validDate } from '../hesaplama.js';
import { gtipTaxes,taxRateText } from '../modules/gtip-tax.js';
import { exciseAmounts,amountNotes } from '../modules/excise.js';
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
  const directValue=money(input.directValue,'Kıymet');
  if(directValue!==null&&(fob!==null||input.zeroCosts===true||[input.cif,input.freight,input.insurance].some(entered)))
    throw new Error('Kıymet alanını veya ayrıntılı kıymet alanlarını kullanın; ikisini birlikte doldurmayın.');
  let cif=null;
  if(direction==='İthalat'){
    cif=money(input.cif,'Doğrudan CIF');
    const freight=money(input.freight,'Toplam navlun'), insurance=money(input.insurance,'Toplam sigorta');
    if(input.zeroCosts===true){
      if(cif!==null||freight!==null||insurance!==null)throw new Error('CIF = FOB seçildiğinde CIF, navlun ve sigorta alanlarını boş bırakın.');
      if(fob===null)throw new Error('CIF = FOB seçildiğinde FOB kıymeti gerekir.');
      cif=fob;
    }
    if(cif!==null&&(freight!==null||insurance!==null))throw new Error('Ya doğrudan CIF girin ya da navlun ve sigortayı girin; ikisini birden kullanmayın.');
    if(cif===null&&(freight!==null||insurance!==null)){
      if(fob===null||freight===null||insurance===null)throw new Error('CIF hesabı için FOB, navlun ve sigorta gerekir. Yalnız uygulanmayan gider için 0 girin.');
      cif=fob+freight+insurance;
    }
    if(cif!==null&&fob!==null&&cif<fob)throw new Error('CIF tutarı bu hesapta FOB tutarından düşük olamaz.');
  }
  if(direction==='İhracat'&&fob===null) cif=money(input.cif,'Doğrudan CIF');
  const primaryBase=direction==='İthalat'?cif:fob;
  const otherBase=directValue??(direction==='İthalat'?fob:cif);
  const provisionalBasis=primaryBase===null&&otherBase!==null?(directValue!==null?'Kıymet':direction==='İthalat'?'FOB':'CIF'):'';
  const taxAmounts={};
  let rates=input.useTariff&&direction==='İthalat'?gtipTaxes(row.gtip,input.taxDate):[];
  // Menşe ülke seçildiyse GV, 3350 tablosundaki o ülkenin sütunundan gelir (aynı GTİP ve doğrulama penceresi içinde).
  const mense=input.gvMense, dig=v=>String(v??'').replace(/\D/g,'');
  if(input.useTariff&&direction==='İthalat'&&mense?.kind==='GV'&&dig(mense.gtip)===dig(row.gtip)&&validDate(input.taxDate)&&
    input.taxDate>=mense.start&&input.taxDate<=mense.checkedThrough&&/^\d+(?:\.\d+)?$/.test(String(mense.percent)))
    rates=[...rates.filter(r=>r.kind!=='GV'),mense];
  if(input.useTariff&&direction==='İthalat'&&!validDate(input.taxDate))throw new Error('Otomatik tarife için vergiye esas tarihi girin.');
  const taxInputs={...input.taxes};
  const automaticRates=new Map();
  for(const [key,kind] of [['gv','GV'],['igv','İGV'],['otvTotal','ÖTV'],['kdv','KDV']]){
    const rule=rates.find(r=>r.kind===kind);
    const manual=taxInputs[key];
    if(!rule||(key==='otvTotal'&&(input.pureSpecific||input.ozelOtv))||[manual?.rate,manual?.amount,manual?.base].some(entered))continue;
    if(['otvTotal','kdv'].includes(key)&&rule.method==='nispi'&&!input.standardImport)continue;
    automaticRates.set(key,rule);
    if(key!=='otvTotal'||rule.method==='nispi')taxInputs[key]={rate:rule.percent};
  }
  const special=automaticRates.get('otvTotal');
  const specialMode=special&&!['nispi'].includes(special.method);

  const audit=[];
  const standard=input.standardImport===true;
  if(standard&&direction!=='İthalat')throw new Error('Standart matrah zinciri yalnız ithalat için kullanılabilir.');
  const units=['gv','igv','tkf','emy','kkdf','tutunFon','otherTax'];
  const applicable=key=>entered(taxInputs[key]?.rate)&&!entered(taxInputs[key]?.base);
  if(standard&&applicable('otvTotal')&&requiresSpecialExcise(row.gtip))
    throw new Error('Alkol, tütün ve diğer özel ÖTV kapsamındaki bu GTİP için tek oranlı standart hesap kullanılmaz. Özel hesabı kullanın veya doğruladığınız tutarı girin.');
  const extra=standard?money(input.vatExtras,'Matraha eklenecek diğer gider ve ödemeler')??0n:0n;
  const chainOrder=[...units,'culture','trt','otvTotal','kdv'];
  const usingAuto=key=>standard&&['trt','otvTotal','kdv'].includes(key)&&applicable(key);
  const autoBasis=k=>usingAuto(k)||(['gv','igv','emy'].includes(k)&&applicable(k));
  let starting=null;
  for(const k of chainOrder){
    const [key,label,short]=taxColumns.find(entry=>entry[0]===k);
    if(key==='trt'&&(primaryBase??otherBase)!==null)
      starting=(primaryBase??otherBase)+extra+units.reduce((n,k)=>n+(taxAmounts[k]??0n),0n);
    const calc=taxInputs[key] ?? {};
    if(key==='otvTotal'&&input.pureSpecific){
      if(direction!=='İthalat')throw new Error('Bu ÖTV yardımcısı yalnız ithalat içindir.');
      if([calc.rate,calc.amount,calc.base].some(entered))throw new Error('Maktu ÖTV veya normal ÖTV girişi: yalnız bir yöntem seçin.');
      if(!validDate(input.taxDate)||!validDate(input.specificSince)||input.specificSince>input.taxDate||
         !entered(input.specificSource)||!entered(input.specificUnit))
        throw new Error('Maktu ÖTV için vergi tarihi, yürürlük tarihi, hesaplama birimi ve resmî kaynak gerekli.');
      const units=decimal(input.specificQuantity,'Maktu ÖTV toplam birim miktarı',{positive:true});
      const result=exciseAmounts({packages:units,specific:input.specificRate});
      const amount=money(fixed(result.total),'Maktu ÖTV tutarı');
      taxAmounts[key]=amount;
      audit.push({key,short,rate:input.specificRate+' TL/birim',basis:fixed(units,4)+' '+input.specificUnit,amount:plain(amount),
        notes:'Maktu ÖTV: '+plain(amount)+' TL · '+input.specificSource+' · yürürlük: '+input.specificSince});
      continue;
    }
    if(key==='otvTotal'&&input.ozelOtv){
      // III sayılı liste genel hesabı (4760 m.11–12): max(nispi, asgari maktu) + maktu. Oranlar resmî kaynaktan girilir.
      if(direction!=='İthalat')throw new Error('Özel ÖTV hesabı yalnız ithalat içindir.');
      if(input.pureSpecific||[calc.rate,calc.amount,calc.base].some(entered))throw new Error('Özel ÖTV hesabı açıkken ÖTV satırına ayrıca oran, matrah veya tutar girmeyin.');
      if(!validDate(input.taxDate)||!validDate(input.ozelYururluk)||input.ozelYururluk>input.taxDate||!entered(input.ozelKaynak))
        throw new Error('Özel ÖTV için resmî kaynak ve vergiye esas tarihten sonra olmayan yürürlük tarihi gerekli.');
      const tutun=/^24/.test(String(row.gtip??'').replace(/\D/g,''));
      const pct=decimal(entered(input.ozelOran)?input.ozelOran:'0','Özel ÖTV nispi oranı');
      const birim=input.ozelBirim;
      if(!['adet','gram','litre','saf-litre','litre-derece'].includes(birim))throw new Error('Özel ÖTV asgari maktu birimini seçin.');
      let olcu;
      if(birim==='adet'||birim==='gram')olcu=decimal(input.ozelMiktar,'Vergi birimi miktarı ('+birim+')',{positive:true});
      else {
        const litre=decimal(input.ozelLitre,'Toplam hacim (L)',{positive:true});
        if(birim==='litre')olcu=litre;
        else {
          const derece=decimal(input.ozelDerece,'Alkol derecesi',{positive:true});
          if(derece[0]>100n*derece[1])throw new Error('Alkol derecesi %100’ü aşamaz.');
          olcu=birim==='litre-derece'?mul(litre,derece):divideBy(mul(litre,derece),100);
        }
      }
      let base=decimal('0');
      if(pct[0]!==0n){
        if(tutun)base=decimal(input.ozelPsf,'Toplam perakende satış fiyatı (TL)',{positive:true});
        else {
          let m=input.ozelMatrah;
          if(!entered(m)&&standard){
            if(starting===null||['gv','igv','trt'].some(k=>taxAmounts[k]===null))
              throw new Error('Özel ÖTV’nin otomatik matrahı için kıymet, GV, İGV ve TRT bandrolünü belirleyin.');
            if((taxAmounts.culture??0n)>0n)throw new Error('Kültür kesintisi varsa özel ÖTV’nin doğrulanmış matrahını girin.');
            m=plain(starting+taxAmounts.trt);
          }
          base=decimal(m,'ÖTV hariç ithalat KDV matrahı',{positive:true});
        }
      }
      const maktuAdet=entered(input.ozelMaktu)&&decimal(input.ozelMaktu,'Maktu ÖTV')[0]!==0n?decimal(input.ozelMaktuAdet,'Maktu vergi birimi sayısı (ör. paket)',{positive:true}):decimal('0');
      const result=exciseAmounts({base,percent:entered(input.ozelOran)?input.ozelOran:'0',units:olcu,minimum:entered(input.ozelAsgari)?input.ozelAsgari:'0',
        packages:maktuAdet,specific:entered(input.ozelMaktu)?input.ozelMaktu:'0'});
      const amount=money(fixed(result.total),'ÖTV tutarı');
      taxAmounts[key]=amount;
      const birimAd={adet:'adet',gram:'gram',litre:'L','saf-litre':'L saf alkol','litre-derece':'L × derece'}[birim];
      audit.push({key,short,rate:'%'+(input.ozelOran||'0')+' · asgari '+(input.ozelAsgari||'0')+' TL/'+birimAd+(entered(input.ozelMaktu)?' · maktu '+input.ozelMaktu+' TL':''),
        basis:(pct[0]!==0n?fixed(base)+' TL '+(tutun?'toplam PSF':'ÖTV hariç KDV matrahı')+' · ':'')+fixed(olcu,4)+' '+birimAd,amount:plain(amount),
        notes:'Özel ÖTV (III sayılı liste): '+amountNotes(result)+' · kaynak: '+String(input.ozelKaynak).slice(0,170)+' · yürürlük: '+input.ozelYururluk});
      continue;
    }
    if(key==='otvTotal'&&specialMode){
      let result, basisLabel;
      if(special.method==='sigara'){
        const raw=input.exciseCount;
        const count=decimal(raw,'Toplam sigara adedi',{positive:true,integer:true});
        const retail=decimal(input.exciseRetail,'Toplam perakende satış fiyatı',{positive:true});
        result=exciseAmounts({base:retail,percent:special.percent,units:count,minimum:special.minimum,
          packages:divideBy(count,special.packageSize),specific:special.specific});
        basisLabel=fixed(retail)+' TL toplam PSF · '+fixed(count,0)+' adet';
      } else {
        let importBase=input.exciseImportBase;
        if(!entered(importBase)&&standard){
          if(starting===null||['gv','igv','trt'].some(k=>taxAmounts[k]===null))
            throw new Error('Bira ÖTV’sinin otomatik matrahı için kıymet, GV, İGV ve TRT bandrolünü belirleyin.');
          if((taxAmounts.culture??0n)>0n)throw new Error('Kültür kesintisi varsa bira ÖTV’sinin doğrulanmış matrahını girin.');
          importBase=plain(starting+taxAmounts.trt);
        }
        const base=decimal(importBase,'ÖTV hariç ithalat KDV matrahı',{positive:true});
        const litres=decimal(input.exciseLitres,'Toplam bira hacmi (L)',{positive:true});
        const abv=decimal(input.exciseAbv,'Alkol derecesi',{positive:true});
        if(abv[0]>100n*abv[1])throw new Error('Alkol derecesi %100’ü aşamaz.');
        result=exciseAmounts({base,percent:special.percent,units:mul(litres,abv),minimum:special.minimum});
        basisLabel=fixed(base)+' TL · '+fixed(litres,4)+' L × '+fixed(abv,4)+' derece';
      }
      const amount=money(fixed(result.total),'ÖTV tutarı');
      taxAmounts[key]=amount;
      audit.push({key,short,rate:taxRateText(special),basis:basisLabel,amount:plain(amount),rule:special,notes:amountNotes(result)});
      continue;
    }
    const direct=money(calc.amount,label+' tutarı');
    const hasRate=entered(calc.rate), hasBase=entered(calc.base), useValue=calc.useValue===true;
    if(direct!==null && (hasRate||hasBase||useValue))
      throw new Error(label+': Ya doğrudan TL tutarını girin ya da oran ve matrahı girin.');
    if(!hasRate&&(hasBase||useValue))throw new Error(label+': Oran girin.');
    if(hasRate&&useValue&&hasBase)throw new Error(label+': Bir matrah seçin; kıymet ve elle matrah birlikte kullanılamaz.');
    if(hasRate&&useValue&&!['gv','igv','emy'].includes(key))throw new Error(label+' için matrahı açıkça girin.');
    // EMY de GV gibi gümrük kıymeti üzerinden alınır (3350 sayılı Karar, IV sayılı liste).
    const defaultValue=hasRate&&!hasBase&&['gv','igv','emy'].includes(key);
    // %0 oran (ör. resmî listeye göre “ÖTV uygulanmaz”) matrahtan bağımsız olarak 0 TL'dir; matrah beklenmez.
    if(hasRate&&!hasBase&&!useValue&&parsePercent(calc.rate,label+' oranı')[0]===0n){
      taxAmounts[key]=0n;
      audit.push({key,short,manual:false,rate:String(calc.rate).trim(),basis:'',amount:plain(0n),automatic:false,rule:automaticRates.get(key)});
      continue;
    }
    const automatic=usingAuto(key);
    let basis;
    if(automatic){
      const waiting=[['gv','GV'],['igv','İGV'],...(key!=='trt'?[['trt','TRT bandrolü']]:[])]
        .filter(([k])=>taxAmounts[k]===null).map(([,name])=>name);
      if(input.useTariff&&waiting.length)
        throw new Error(label+': Otomatik matrah için eksik: '+waiting.join(', ')+'. Uygulanmayan vergi için 0 yazın.');
      if((taxAmounts.culture??0n)>0n) throw new Error(label+': Kültür kesintisi girildiğinde doğrulanmış matrahı veya tutarı elle girin.');
      basis=starting;
      if(basis!==null&&key!=='trt')basis+=taxAmounts.trt??0n;
      if(basis!==null&&key==='kdv'){
        if(input.useTariff&&taxAmounts.otvTotal===null)throw new Error('Otomatik KDV için önce uygulanacak ÖTV’yi belirleyin; uygulanmıyorsa ÖTV tutarına 0 yazın.');
        basis+=taxAmounts.otvTotal??0n;
      }
    } else basis=(useValue||defaultValue)?(primaryBase??otherBase):money(calc.base,label+' matrahı');
    if(hasRate&&basis===null)throw new Error(label+': Matrah eksik. Standart ithalat hesabını açın veya bu vergi için matrahı girin.');
    const amount=direct??(hasRate?roundedProduct(basis,divideBy(parsePercent(calc.rate,label+' oranı'),100)):null);
    if(amount!==null)audit.push({key,short,manual:direct!==null,rate:hasRate?String(calc.rate).trim():'',basis:plain(basis),amount:plain(amount),automatic:autoBasis(key),rule:automaticRates.get(key)});
    taxAmounts[key]=amount;
  }
  const known=Object.values(taxAmounts).filter(amount=>amount!==null);
  const sum=known.length ? known.reduce((a,b)=>a+b,0n) : null;
  const missingTariff=input.useTariff&&direction==='İthalat'?['gv','igv','otvTotal','kdv','trt','culture'].filter(k=>taxAmounts[k]===null):[];
  const complete=input.complete===true&&!provisionalBasis&&missingTariff.length===0;
  if(input.complete===true&&sum===null)throw new Error('Vergilerin tamamı girildiyse en az bir vergi tutarı belirtin. Vergi yoksa ilgili kaleme açıkça 0 yazın.');
  const value=complete&&primaryBase!==null ? primaryBase+sum : null;
  if(primaryBase===null && sum===null && otherBase===null) throw new Error('Kıymet veya vergi girdisi yok.');
  return {
    fields:{directValue:plain(directValue),fob:plain(fob),cif:plain(cif),tax:complete?plain(sum):'',value:plain(value),
      ...Object.fromEntries(Object.entries(taxAmounts).map(([key,amount])=>[key,plain(amount)]))},
    knownTax:plain(sum), directTotal:plain(directValue!==null&&sum!==null?directValue+sum:null), direction, complete, audit, provisionalBasis,missingTariff
  };
}
