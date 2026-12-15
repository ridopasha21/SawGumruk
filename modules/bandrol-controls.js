// Shared optional form controls; all business rules live in hesaplama.js.
export function syncBandrol(form) {
  const mode=form.elements.bandrolMode.value;
  const otv=form.querySelector('#finish-otv');
  const standardOtv=form.elements.standardOtv;
  const standardKdv=form.elements.standardKdv;
  const showBase=mode==='rated'||standardKdv.checked||(!otv.hidden&&standardOtv.checked);
  const base=form.querySelector('#bandrol-inputs'),rate=form.querySelector('#bandrol-rate-group');
  const auto=form.elements.autoTaxBase.checked;
  base.hidden=!(mode==='rated'||(showBase&&!auto));
  form.querySelector('#bandrol-base-group').hidden=!showBase||auto;
  form.elements.bandrolBase.disabled=!showBase||auto;
  form.querySelector('#tax-base-extras').hidden=!auto;
  form.elements.taxBaseExtras.disabled=!auto;
  rate.hidden=mode!=='rated';
  form.elements.bandrolRate.disabled=mode!=='rated';
  for (const [key, check, show] of [['Otv',standardOtv,!otv.hidden],['Kdv',standardKdv,true]]) {
    form.elements['manual'+key+'Amount'].disabled=!show||check.checked;
    form.elements['manual'+key+'Base'].disabled=!show||check.checked;
  }
}
