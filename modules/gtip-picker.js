export const TGTC_SOURCE = 'https://www.ticaret.gov.tr/gumruk-islemleri/mevzuat/cumhurbaskanligi-karari-bkk';
export const TARA = 'https://uygulama.gtb.gov.tr/Tara/TarifeBasitArama';
const BTB = 'https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama';
const SELECTOR = 'input[data-gtip-picker]';
const LIMIT = 8;
const datasets = new Map();

export function gtipPrefix(value) {
  const s = value.trim().replace(/[.\s]/g, '');
  return /^\d{1,12}$/.test(s) ? s : '';
}
export function gtipDisplay(code) {
  return code.slice(0, 4) + '.' + code.slice(4).match(/../g).join('.');
}
export function suggestions(rows, prefix, filter = () => true) {
  return rows.filter(row => row[0].startsWith(prefix) && filter(row[0]));
}
async function loadRows(digit) {
  if (!datasets.has(digit)) {
    datasets.set(digit, fetch(new URL('../data/tgtc/' + digit + '.json', import.meta.url))
      .then(response => {
        if (!response.ok) throw new Error('Tarife cetveli yüklenemedi');
        return response.json();
      }).catch(err => { datasets.delete(digit); throw err; }));
  }
  return datasets.get(digit);
}
function node(tag, value = '') {
  return Object.assign(document.createElement(tag), {textContent:value});
}
function link(label, href) {
  return Object.assign(node('a',label), {href, target:'_blank', rel:'noopener noreferrer'});
}

if (typeof document !== 'undefined') mountPicker();

function mountPicker() {
  let input = null, token = 0, active = -1, options = [];
  const popup = node('div'), list = node('div'), summary = node('p');
  popup.hidden = true; popup.className = 'gtip-popup';
  list.id = 'gtip-options'; list.setAttribute('role','listbox'); list.setAttribute('aria-label','GTİP önerileri');
  summary.setAttribute('role','status');
  const footer = node('div'); footer.className='gtip-footer';
  footer.append(summary, link('10781 sayılı cetvel', TGTC_SOURCE), link('Güncel TARA', TARA), link('BTB', BTB));
  popup.append(list, footer);
  for (const a of footer.querySelectorAll('a')) a.tabIndex=-1;

  function prepare(field) {
    field.autocomplete='off';
    field.inputMode='decimal';
    field.setAttribute('role','combobox');
    field.setAttribute('aria-autocomplete','list');
    field.setAttribute('aria-controls',list.id);
    field.setAttribute('aria-expanded','false');
  }
  function close() {
    token++;
    if (input) {
      input.setAttribute('aria-expanded','false');
      input.removeAttribute('aria-activedescendant');
    }
    popup.hidden=true; options=[]; active=-1; input=null;
  }
  function position() {
    if (!input?.isConnected || !input.getClientRects().length) return close();
    const rect=input.getBoundingClientRect(), w=document.documentElement.clientWidth;
    if (rect.bottom<0 || rect.top>innerHeight) return close();
    popup.style.width = Math.min(510,w-16) + 'px';
    popup.style.left = Math.max(8, Math.min(rect.left,w-popup.offsetWidth-8)) + 'px';
    const availableBelow = innerHeight-rect.bottom-8, availableAbove = rect.top-8;
    const above = availableBelow < 225 && availableAbove > availableBelow;
    const height = Math.max(48,Math.min(325,above?availableAbove:availableBelow));
    popup.style.maxHeight=height+'px';
    popup.style.top = (above ? Math.max(8,rect.top-popup.offsetHeight-3) : rect.bottom+3) + 'px';
  }
  function select(row) {
    const field=input;
    if (!field) return;
    close();
    if (document.activeElement !== field) field.focus();
    close();
    field.value=gtipDisplay(row[0]);
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.dispatchEvent(new Event('change',{bubbles:true}));
    close();
  }
  function render(rows, message) {
    active=-1;options=rows;
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren(...rows.map((row,i)=>{
      const item=node('div');item.className='gtip-option';
      item.id='gtip-option-'+i;item.setAttribute('role','option');item.setAttribute('aria-selected','false');
      item.append(node('strong',gtipDisplay(row[0])),node('span',row[1]));
      if(row[2]) item.append(node('small',row[2]));
      item.addEventListener('pointerdown', e=>e.preventDefault());
      item.addEventListener('click',()=>select(row));
      return item;
    }));
    summary.textContent=message;
    position();
  }
  async function show(field) {
    const prefix=gtipPrefix(field.value);
    if (!prefix) return close();
    if (input && input !== field) close();
    input=field;
    const request=++token;
    const host=field.closest('dialog[open]') || document.body;
    if(popup.parentNode!==host) host.append(popup);
    popup.hidden=false;field.setAttribute('aria-expanded','true');
    render([], 'Tarife cetveli yükleniyor…');
    try {
      const rows=await loadRows(prefix[0]);
      if(token!==request || input!==field) return;
      const scope=field.dataset.gtipPicker;
      const found=suggestions(rows,prefix,code=>!scope || code.startsWith(scope));
      render(found.slice(0,LIMIT), (found.length>LIMIT ? found.length+' eşleşme. Daraltmak için rakam ekle. ' : found.length ? '' : 'Bu yayımda eşleşme yok. ') +
        '2026 ilk yayımı. Güncel kodu TARA’dan teyit et.');
    } catch {
      if(token===request && input===field) render([], 'Yerel cetvel yüklenemedi. TARA’dan kontrol edebilirsin.');
    }
  }
  document.addEventListener('focusin',e=>{
    if(e.target.matches?.(SELECTOR)) {prepare(e.target);void show(e.target);}
    else if(!popup.contains(e.target)) close();
  });
  document.addEventListener('input',e=>{
    if(e.target.matches?.(SELECTOR) && e.isTrusted) void show(e.target);
  });
  document.addEventListener('pointerdown',e=>{
    if(!popup.contains(e.target) && e.target!==input) close();
  });
  document.addEventListener('keydown',e=>{
    if(!e.target.matches?.(SELECTOR)) return;
    if (e.key==='Escape' && input) {
      e.preventDefault();e.stopPropagation();close();return;
    }
    if(e.key==='Tab') { close(); return; }
    if (e.key==='Enter' && input && active>=0) {
      e.preventDefault();select(options[active]);return;
    }
    if (!['ArrowDown','ArrowUp'].includes(e.key) || !gtipPrefix(e.target.value)) return;
    e.preventDefault();
    if(!input) {void show(e.target);return;}
    if(!options.length) return;
    const prev=list.children[active];prev?.setAttribute('aria-selected','false');
    active=active<0 ? (e.key==='ArrowDown'?0:options.length-1) :
       (active+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
    const next=list.children[active];next.setAttribute('aria-selected','true');
    input.setAttribute('aria-activedescendant',next.id);
    next.scrollIntoView({block:'nearest'});
  },true);
  window.addEventListener('resize',()=>{if(input)position();});
  window.visualViewport?.addEventListener('resize',()=>{if(input)position();});
  document.addEventListener('scroll',e=>{if(input && !popup.contains(e.target))position();},true);
  document.addEventListener('close',e=>{if(e.target.contains(input))close();},true);
}
