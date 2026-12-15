export const DRAFT_KEY='saw-gumruk-kemt-tab-draft-v1';
const SIZE=3_000_000;
export function saveDraft(data,storage=sessionStorage){
  const raw=JSON.stringify({version:1,...data},(_key,value)=> value instanceof Set?[...value]:value);
  if(raw.length>SIZE)throw new Error('Taslak tarayıcı için fazla büyük. Yenilemeden önce Excel girişini tabloya aktar veya mevcut belgeyi yazdır.');
  storage.setItem(DRAFT_KEY,raw);
}
export function readDraft(storage=sessionStorage){
  const raw=storage.getItem(DRAFT_KEY);
  if(!raw)return null;
  const draft=JSON.parse(raw);
  if(draft?.version!==1||!draft.fields||!Array.isArray(draft.rows)||draft.rows.length>1000)
    throw new Error('Bu sekmedeki taslak okunamadı.');
  draft.rows=draft.rows.map(row=>{
    if(!row||typeof row!=='object'||Array.isArray(row))throw new Error('Taslak satırları okunamadı.');
    return {...row,_editedKeys:Array.isArray(row._editedKeys)?new Set(row._editedKeys):null};
  });
  return draft;
}
export const clearDraft=(storage=sessionStorage)=>storage.removeItem(DRAFT_KEY);
