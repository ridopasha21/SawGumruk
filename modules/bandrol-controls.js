// Shared optional form controls; all business rules live in hesaplama.js.
export function syncBandrol(form) {
  const mode=form.elements.bandrolMode.value;
  const otv=form.querySelector('#finish-otv');
  const standardOtv=form.elements.standardOtv;
  const standardKdv=form.elements.standardKdv;
  const showBase=mode==='rated'||standardKdv.checked||(!otv.hidden&&standardOtv.checked);
  const base=form.querySelector('#bandrol-inputs'),rate=form.querySelector('#bandrol-rate-group');
  base.hidden=!showBase;
  form.elements.bandrolBase.disabled=!showBase;
  rate.hidden=mode!=='rated';
  form.elements.bandrolRate.disabled=mode!=='rated';
  for (const [key, check, show] of [['Otv',standardOtv,!otv.hidden],['Kdv',standardKdv,true]]) {
    form.elements['manual'+key+'Amount'].disabled=!show||check.checked;
    form.elements['manual'+key+'Base'].disabled=!show||check.checked;
  }
}
