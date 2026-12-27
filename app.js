'use strict';

(() => {
  const Calc = window.AtPostCalc;
  const el = id => document.getElementById(id);

  const LANG_KEY = 'at-post-paket.language';
  const STATE_KEY = 'at-post-paket.state.v1';

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  let toastTimer = 0;
  let undoCallback = null;
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try {
    choice ||= matchLanguage(localStorage.getItem(LANG_KEY));
  } catch {}

  function activeLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function showToast(message, options = {}) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    toastText.textContent = String(message ?? '');
    undoCallback = typeof options.onUndo === 'function' ? options.onUndo : null;
    if (toastUndo) toastUndo.hidden = !undoCallback;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, options.durationMs || (undoCallback ? 4200 : 1900));
  }

  function hideToast() {
    clearTimeout(toastTimer);
    undoCallback = null;
    if (toastUndo) toastUndo.hidden = true;
    if (!toast) return;
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  if (toastUndo) {
    toastUndo.onclick = () => {
      const fn = undoCallback;
      hideToast();
      if (fn) fn();
    };
  }

  function defaultState() {
    const p = Calc.PRESETS[2]; // shoebox: 28 x 22 x 14 cm, 1.8 kg
    return {
      dimUnit: 'cm',
      weightUnit: 'kg',
      lengthMm: p.lengthMm,
      widthMm: p.widthMm,
      heightMm: p.heightMm,
      weightG: p.weightG,
      speed: 'standard',
      shape: 'box',
      premium: false,
      registered: 'none',
      activePreset: p.id
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      return {
        dimUnit: parsed.dimUnit === 'mm' ? 'mm' : 'cm',
        weightUnit: parsed.weightUnit === 'g' ? 'g' : 'kg',
        lengthMm: Number.isFinite(parsed.lengthMm) ? Math.max(0, Math.min(3000, Math.round(parsed.lengthMm))) : base.lengthMm,
        widthMm: Number.isFinite(parsed.widthMm) ? Math.max(0, Math.min(3000, Math.round(parsed.widthMm))) : base.widthMm,
        heightMm: Number.isFinite(parsed.heightMm) ? Math.max(0, Math.min(3000, Math.round(parsed.heightMm))) : base.heightMm,
        weightG: Number.isFinite(parsed.weightG) ? Math.max(0, Math.min(100000, Math.round(parsed.weightG))) : base.weightG,
        speed: parsed.speed === 'express' ? 'express' : 'standard',
        shape: parsed.shape === 'tube' ? 'tube' : 'box',
        premium: Boolean(parsed.premium),
        registered: ['none', 'simple', 'signed'].includes(parsed.registered) ? parsed.registered : 'none',
        activePreset: typeof parsed.activePreset === 'string' ? parsed.activePreset : ''
      };
    } catch {
      return base;
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {}
  }

  function formatDimInput(mm, unit, lang) {
    if (!mm) return '';
    if (unit === 'mm') return String(Math.round(mm));
    const cm = Math.round(mm) / 10;
    const str = Number.isInteger(cm) ? String(cm) : cm.toFixed(1);
    return lang === 'de' ? str.replace('.', ',') : str;
  }

  function formatWeightInput(grams, unit, lang) {
    if (!grams) return '';
    if (unit === 'g') return String(Math.round(grams));
    const kg = Math.round(grams) / 1000;
    const str = Number.isInteger(kg) ? String(kg) : kg.toFixed(3).replace(/\.?0+$/, '');
    return lang === 'de' ? str.replace('.', ',') : str;
  }

  function syncInputsFromState() {
    const lang = activeLang();
    el('inputLength').value = formatDimInput(state.lengthMm, state.dimUnit, lang);
    el('inputWidth').value = formatDimInput(state.widthMm, state.dimUnit, lang);
    el('inputHeight').value = formatDimInput(state.heightMm, state.dimUnit, lang);
    el('inputWeight').value = formatWeightInput(state.weightG, state.weightUnit, lang);
    syncControls();
  }

  function syncControls() {
    el('unitCm').classList.toggle('is-selected', state.dimUnit === 'cm');
    el('unitMm').classList.toggle('is-selected', state.dimUnit === 'mm');
    el('unitKg').classList.toggle('is-selected', state.weightUnit === 'kg');
    el('unitG').classList.toggle('is-selected', state.weightUnit === 'g');
    for (const node of document.querySelectorAll('.dim-unit-tag')) {
      node.textContent = state.dimUnit;
    }
    el('weightUnitTag').textContent = state.weightUnit;
    el('speedStandard').classList.toggle('is-selected', state.speed === 'standard');
    el('speedExpress').classList.toggle('is-selected', state.speed === 'express');
    el('shapeBox').classList.toggle('is-selected', state.shape === 'box');
    el('shapeTube').classList.toggle('is-selected', state.shape === 'tube');
    el('optPremium').checked = state.premium;
    el('optRegistered').value = state.registered;
    for (const btn of document.querySelectorAll('[data-preset]')) {
      btn.classList.toggle('is-selected', btn.dataset.preset === state.activePreset);
    }
  }

  function renderDiagram(res, lang) {
    const wrap = el('parcelSvgWrap');
    if (!wrap) return;
    if (!res.hasValidDims) {
      wrap.innerHTML =
        '<svg viewBox="0 0 110 80" width="104" height="76">' +
        '<rect x="18" y="16" width="74" height="48" rx="6" fill="#fffef9" stroke="#dad7cc" stroke-width="2" stroke-dasharray="4 3"/>' +
        '<line x1="28" y1="54" x2="82" y2="26" stroke="#2e4f42" stroke-width="2" stroke-linecap="round"/>' +
        '</svg>';
      return;
    }
    if (res.shape === 'tube') {
      const lenStr = Calc.formatDimValue(res.dMax, 'cm', lang);
      wrap.innerHTML =
        '<svg viewBox="0 0 112 82" width="106" height="78">' +
        '<ellipse cx="26" cy="40" rx="10" ry="18" fill="#efede4" stroke="#232925" stroke-width="1.8"/>' +
        '<path d="M26 22 L84 22 A10 18 0 0 1 84 58 L26 58" fill="#fffef9" stroke="#232925" stroke-width="1.8"/>' +
        '<ellipse cx="84" cy="40" rx="10" ry="18" fill="#efede4" stroke="#232925" stroke-width="1.8"/>' +
        '<line x1="26" y1="68" x2="84" y2="68" stroke="#2e4f42" stroke-width="2.4" stroke-linecap="round"/>' +
        `<text x="55" y="79" text-anchor="middle" font-size="9" font-weight="700" fill="#2e4f42">${lenStr}</text>` +
        '</svg>';
      return;
    }
    // Proportional isometric box with highlighted longest (L) & shortest (K) sides
    const maxD = Math.max(res.dMax, 1);
    const wPx = Math.max(26, Math.min(50, Math.round((res.dMax / maxD) * 48)));
    const dPx = Math.max(10, Math.min(22, Math.round((res.dMid / maxD) * 24)));
    const hPx = Math.max(6, Math.min(30, Math.round((res.dMin / maxD) * 30)));
    const x0 = 36;
    const y0 = 42 - Math.round(hPx / 2);
    const dx = Math.round(dPx * 0.72);
    const dy = Math.round(dPx * 0.45);
    const longLabel = Calc.formatDimValue(res.dMax, 'cm', lang);
    const shortLabel = Calc.formatDimValue(res.dMin, 'cm', lang);

    wrap.innerHTML =
      '<svg viewBox="0 0 134 84" width="124" height="80">' +
      `<polygon points="${x0},${y0} ${x0 + dx},${y0 - dy} ${x0 + wPx + dx},${y0 - dy} ${x0 + wPx},${y0}" fill="#efede4" stroke="#232925" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<polygon points="${x0},${y0} ${x0 + wPx},${y0} ${x0 + wPx},${y0 + hPx} ${x0},${y0 + hPx}" fill="#fffef9" stroke="#232925" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<polygon points="${x0 + wPx},${y0} ${x0 + wPx + dx},${y0 - dy} ${x0 + wPx + dx},${y0 + hPx - dy} ${x0 + wPx},${y0 + hPx}" fill="#e6e3d8" stroke="#232925" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<line x1="${x0}" y1="${y0 + hPx + 5}" x2="${x0 + wPx}" y2="${y0 + hPx + 5}" stroke="#2e4f42" stroke-width="2.6" stroke-linecap="round"/>` +
      `<line x1="${x0 - 5}" y1="${y0}" x2="${x0 - 5}" y2="${y0 + hPx}" stroke="#8a5a10" stroke-width="2.6" stroke-linecap="round"/>` +
      `<text x="${x0 + wPx / 2}" y="${y0 + hPx + 16}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#2e4f42">${longLabel}</text>` +
      `<text x="${x0 - 8}" y="${Math.max(12, y0 + hPx / 2 + 3)}" text-anchor="end" font-size="8.5" font-weight="700" fill="#8a5a10">${shortLabel}</text>` +
      '</svg>';
  }

  function reasonLabel(reason, t) {
    const map = {
      tooLarge: t.statusTooLarge,
      tooSmall: t.statusTooSmall,
      tooHeavy: t.statusTooHeavy,
      noTube: t.statusNoTube,
      tubeSperrgut: t.statusTubeSperrgut,
      exceedsBox: t.statusExceedsBox,
      standardOnly: t.statusStandardOnly,
      incomplete: t.statusIncomplete
    };
    return map[reason] || t.statusTooLarge;
  }

  function shortBadgeForTier(id) {
    const map = {
      brief_s: 'Brief S',
      brief_m: 'Brief M',
      paeckchen_s: 'Päckchen S',
      paeckchen_m: 'Päckchen M',
      pm45: 'PM 45',
      pm70: 'PM 70',
      pm120: 'PM 120',
      pm45_express: 'Exp PM 45',
      pm70_express: 'Exp PM 70',
      pm120_express: 'Exp PM 120'
    };
    return map[id] || id;
  }

  function render() {
    const lang = activeLang();
    const t = messages[lang];
    const res = Calc.evaluateShipment(state);

    // Review-due banner (R130)
    const banner = el('reviewBanner');
    if (banner) banner.hidden = !Calc.isTariffReviewDue();

    const verdictCard = el('verdictCard');
    const verdictTitle = el('verdictTitle');
    const verdictBadge = el('verdictBadge');
    const verdictSub = el('verdictSub');
    const verdictPrice = el('verdictPrice');
    const verdictSavings = el('verdictSavings');
    const mvBadge = el('mvBadge');
    const mvFormula = el('mvFormula');
    const mvPrice = el('mvPrice');
    const lsReadout = el('lsSumReadout');
    const pmFill = el('pmFill');
    const headroomNote = el('headroomNote');
    const filialeNote = el('filialeNote');
    const briefLCallout = el('briefLCallout');

    const lsFormatted = Calc.formatDimValue(res.lsSumMm, 'cm', lang);
    lsReadout.textContent = res.hasValidDims ? lsFormatted : '—';

    const pct = res.hasValidDims ? Math.min(100, (res.lsSumMm / 1200) * 100) : 0;
    pmFill.style.width = `${pct.toFixed(1)}%`;
    pmFill.classList.toggle('is-over', res.hasValidDims && res.lsSumMm > 1200);
    pmFill.classList.toggle('is-warn', res.hasValidDims && res.lsSumMm > 700 && res.lsSumMm <= 1200);

    if (!res.hasValidDims) {
      verdictCard.classList.add('is-warn');
      verdictTitle.textContent = t.verdictEmptyTitle;
      verdictBadge.textContent = 'AT';
      verdictBadge.classList.add('is-warn');
      verdictSub.textContent = t.verdictEmptySub;
      verdictPrice.textContent = '—';
      verdictSavings.hidden = true;
      mvBadge.textContent = 'AT';
      mvBadge.classList.add('is-warn');
      mvFormula.textContent = 'L+K —';
      mvPrice.textContent = '—';
      headroomNote.textContent = '';
      filialeNote.textContent = '';
      briefLCallout.hidden = true;
    } else if (res.recommended) {
      const rec = res.recommended;
      verdictCard.classList.remove('is-warn');
      verdictBadge.classList.remove('is-warn');
      mvBadge.classList.remove('is-warn');

      const nameKey = 'tier_' + rec.id;
      const descKey = 'tierDesc_' + rec.id;
      verdictTitle.textContent = t[nameKey] || rec.id;
      verdictBadge.textContent = shortBadgeForTier(rec.id);
      verdictSub.textContent = t[descKey] || '';
      verdictPrice.textContent = Calc.formatEuroCents(rec.totalCents, lang);

      mvBadge.textContent = shortBadgeForTier(rec.id);
      mvFormula.textContent = `L+K ${lsFormatted} · ${Calc.formatWeightValue(res.weightG, lang)}`;
      mvPrice.textContent = Calc.formatEuroCents(rec.totalCents, lang);

      if (res.filialeSavingsCents > 0 && rec.group === 'paket') {
        verdictSavings.hidden = false;
        verdictSavings.textContent = t.filialeSavings.replace('{save}', Calc.formatEuroCents(res.filialeSavingsCents, lang));
      } else {
        verdictSavings.hidden = true;
      }

      // Headroom note for PM tiers
      const activePm = res.bestPaket;
      if (activePm) {
        const gapMm = activePm.maxLSumMm - res.lsSumMm;
        headroomNote.textContent = t.headroomText
          .replace('{gap}', Calc.formatDimValue(gapMm, 'cm', lang))
          .replace('{limit}', shortBadgeForTier(activePm.id));
      } else {
        const overMm = res.lsSumMm - 1200;
        headroomNote.textContent = overMm > 0
          ? t.overLimitText.replace('{over}', Calc.formatDimValue(overMm, 'cm', lang)).replace('{limit}', 'PM 120')
          : '';
      }

      filialeNote.textContent = res.filialeMatch
        ? t.filialeCompare.replace('{price}', Calc.formatEuroCents(res.filialeMatch.baseCents, lang))
        : '';

      briefLCallout.hidden = !['brief_s', 'brief_m', 'paeckchen_s', 'paeckchen_m'].includes(rec.id);
    } else {
      verdictCard.classList.add('is-warn');
      verdictBadge.classList.add('is-warn');
      mvBadge.classList.add('is-warn');
      verdictTitle.textContent = t.verdictSperrgutTitle;
      verdictBadge.textContent = 'Sperrgut';
      verdictSub.textContent = `${t.verdictSperrgutSub} ${res.withinGurtmass ? t.verdictGurtmassOk : t.verdictGurtmassOver}`;
      verdictPrice.textContent = '—';
      verdictSavings.hidden = true;
      mvBadge.textContent = 'Sperrgut';
      mvFormula.textContent = `L+K ${lsFormatted}`;
      mvPrice.textContent = '—';
      headroomNote.textContent = res.lsSumMm > 1200
        ? t.overLimitText.replace('{over}', Calc.formatDimValue(res.lsSumMm - 1200, 'cm', lang)).replace('{limit}', 'PM 120')
        : '';
      filialeNote.textContent = res.filialeMatch
        ? t.filialeCompare.replace('{price}', Calc.formatEuroCents(res.filialeMatch.baseCents, lang))
        : '';
      briefLCallout.hidden = true;
    }

    renderDiagram(res, lang);
    renderTable(res, t, lang);
  }

  function renderTable(res, t, lang) {
    const tbody = el('tariffBody');
    const sub = el('tableSub');
    if (sub) {
      sub.textContent = t.tableSub
        .replace('{year}', Calc.LAW_META.taxYear)
        .replace('{authority}', Calc.LAW_META.authority);
    }
    if (!tbody) return;
    tbody.innerHTML = '';

    const recId = res.recommended ? res.recommended.id : null;

    for (const tier of res.tiers) {
      const tr = document.createElement('tr');
      const isRec = tier.id === recId;
      if (isRec) tr.className = 'is-recommended';
      else if (!tier.eligible && res.hasValidDims) tr.className = 'is-muted';

      const tdName = document.createElement('td');
      const nameSpan = document.createElement('span');
      nameSpan.className = 'tier-name';
      nameSpan.textContent = t['tier_' + tier.id] || tier.id;
      const descSpan = document.createElement('span');
      descSpan.className = 'tier-desc';
      descSpan.textContent = t['tierDesc_' + tier.id] || '';
      tdName.append(nameSpan, descSpan);

      const tdLimits = document.createElement('td');
      tdLimits.className = 'tabular';
      tdLimits.textContent = `${tier.limitSummary} · ${Calc.formatWeightValue(tier.maxWeightG, lang)}`;

      const limMobile = document.createElement('span');
      limMobile.className = 'tier-lim-mobile tabular';
      limMobile.textContent = `${tier.limitSummary} · ${Calc.formatWeightValue(tier.maxWeightG, lang)}`;
      tdName.append(limMobile);

      const tdStatus = document.createElement('td');
      const pill = document.createElement('span');
      pill.className = 'status-pill';
      if (!res.hasValidDims) {
        pill.textContent = t.statusIncomplete;
      } else if (isRec) {
        pill.classList.add('is-best');
        pill.textContent = t.statusBest;
      } else if (tier.eligible) {
        pill.classList.add('is-fit');
        pill.textContent = t.statusFit;
      } else {
        pill.classList.add('is-fail');
        pill.textContent = reasonLabel(tier.reasons[0], t);
      }
      tdStatus.append(pill);

      const tdPrice = document.createElement('td');
      tdPrice.className = 'num';
      tdPrice.textContent = Calc.formatEuroCents(tier.totalCents, lang);

      tr.append(tdName, tdLimits, tdStatus, tdPrice);
      tbody.append(tr);
    }

    // Counter Filiale reference row
    const trFiliale = document.createElement('tr');
    if (!res.filialeMatch && res.hasValidDims) trFiliale.className = 'is-muted';
    const tdFName = document.createElement('td');
    const fTitle = document.createElement('span');
    fTitle.className = 'tier-name';
    fTitle.textContent = t.tier_filiale;
    const fDesc = document.createElement('span');
    fDesc.className = 'tier-desc';
    fDesc.textContent = t.tierDesc_filiale;
    tdFName.append(fTitle, fDesc);

    const tdFLim = document.createElement('td');
    tdFLim.className = 'tabular';
    const filialeLimitText = res.filialeMatch
      ? `≤ 100×60×60 cm · ≤ ${Calc.formatWeightValue(res.filialeMatch.maxWeightG, lang)}`
      : `≤ 100×60×60 cm · ≤ ${Calc.formatWeightValue(31500, lang)}`;
    tdFLim.textContent = filialeLimitText;
    const fLimMobile = document.createElement('span');
    fLimMobile.className = 'tier-lim-mobile tabular';
    fLimMobile.textContent = filialeLimitText;
    tdFName.append(fLimMobile);

    const tdFStat = document.createElement('td');
    const fPill = document.createElement('span');
    fPill.className = 'status-pill';
    if (!res.hasValidDims) {
      fPill.textContent = t.statusIncomplete;
    } else if (res.filialeMatch) {
      fPill.classList.add('is-fit');
      fPill.textContent = t.statusFit;
    } else {
      fPill.classList.add('is-fail');
      fPill.textContent = res.shape === 'tube' ? t.statusTubeSperrgut : t.statusExceedsBox;
    }
    tdFStat.append(fPill);

    const tdFPrice = document.createElement('td');
    tdFPrice.className = 'num';
    tdFPrice.textContent = res.filialeMatch
      ? Calc.formatEuroCents(res.filialeMatch.baseCents, lang)
      : `${Calc.formatEuroCents(661, lang).replace(' €', '')}–${Calc.formatEuroCents(2113, lang)}`;

    trFiliale.append(tdFName, tdFLim, tdFStat, tdFPrice);
    tbody.append(trFiliale);
  }

  function translate() {
    const code = activeLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    document.title = t.docTitle;
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    el('language').setAttribute('aria-label', t.language);
    el('help').setAttribute('aria-label', t.help);
    el('close').setAttribute('aria-label', t.close);
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key] !== undefined) node.textContent = t[key];
    }
    for (const node of document.querySelectorAll('[data-text-html]')) {
      const key = node.dataset.textHtml;
      if (t[key] !== undefined) node.innerHTML = t[key];
    }
    const moreApps = el('moreApps');
    if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'at-post-paket', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    syncInputsFromState();
    render();
  }

  function handleDimInput(fieldKey, inputEl) {
    state[fieldKey] = Calc.parseDimToMm(inputEl.value, state.dimUnit);
    state.activePreset = '';
    syncControls();
    saveState();
    render();
  }

  function handleWeightInput() {
    state.weightG = Calc.parseWeightToGrams(el('inputWeight').value, state.weightUnit);
    state.activePreset = '';
    syncControls();
    saveState();
    render();
  }

  // Wire header / dialog controls
  el('version').textContent = typeof RELEASE === 'string' ? RELEASE : 'v001';
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    language.add(new Option(text.name, code));
  }
  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });
  el('help').onclick = () => dialog.showModal();

  const shareBtn = el('share');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const t = messages[activeLang()];
      const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
      const title = document.title;
      const summary = url ? `${title} — ${url}` : title;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(url ? { title, text: title, url } : { title, text: title });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      await copyText(summary, t.shareCopied, t.shareFailed);
    };
  }

  async function copyText(text, okMsg, failMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(okMsg);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? okMsg : failMsg);
    } catch {
      showToast(failMsg);
    }
  }

  // Wire mobile tabs
  const tabCalc = el('tabCalc');
  const tabTable = el('tabTable');
  const panelCalc = el('panelCalc');
  const panelTable = el('panelTable');
  function switchTab(which) {
    const isCalc = which === 'calc';
    tabCalc.setAttribute('aria-selected', String(isCalc));
    tabTable.setAttribute('aria-selected', String(!isCalc));
    panelCalc.classList.toggle('is-active', isCalc);
    panelTable.classList.toggle('is-active', !isCalc);
  }
  tabCalc.onclick = () => switchTab('calc');
  tabTable.onclick = () => switchTab('table');

  // Wire inputs
  el('inputLength').oninput = () => handleDimInput('lengthMm', el('inputLength'));
  el('inputWidth').oninput = () => handleDimInput('widthMm', el('inputWidth'));
  el('inputHeight').oninput = () => handleDimInput('heightMm', el('inputHeight'));
  el('inputWeight').oninput = handleWeightInput;

  // Unit toggles
  el('unitCm').onclick = () => {
    if (state.dimUnit === 'cm') return;
    state.dimUnit = 'cm';
    saveState();
    syncInputsFromState();
  };
  el('unitMm').onclick = () => {
    if (state.dimUnit === 'mm') return;
    state.dimUnit = 'mm';
    saveState();
    syncInputsFromState();
  };
  el('unitKg').onclick = () => {
    if (state.weightUnit === 'kg') return;
    state.weightUnit = 'kg';
    saveState();
    syncInputsFromState();
  };
  el('unitG').onclick = () => {
    if (state.weightUnit === 'g') return;
    state.weightUnit = 'g';
    saveState();
    syncInputsFromState();
  };

  // Speed & shape switches
  el('speedStandard').onclick = () => {
    state.speed = 'standard';
    saveState();
    syncControls();
    render();
  };
  el('speedExpress').onclick = () => {
    state.speed = 'express';
    saveState();
    syncControls();
    render();
  };
  el('shapeBox').onclick = () => {
    state.shape = 'box';
    saveState();
    syncControls();
    render();
  };
  el('shapeTube').onclick = () => {
    state.shape = 'tube';
    saveState();
    syncControls();
    render();
  };
  el('optPremium').onchange = () => {
    state.premium = el('optPremium').checked;
    saveState();
    render();
  };
  el('optRegistered').onchange = () => {
    state.registered = el('optRegistered').value;
    saveState();
    render();
  };

  // Presets & Reset (with Toast Undo)
  const PRESET_IDS = {
    letter: 'presetLetter',
    book: 'presetBook',
    shoebox: 'presetShoebox',
    medium: 'presetMedium'
  };
  for (const preset of Calc.PRESETS) {
    const btn = el(PRESET_IDS[preset.id]);
    if (!btn) continue;
    btn.onclick = () => {
      state.lengthMm = preset.lengthMm;
      state.widthMm = preset.widthMm;
      state.heightMm = preset.heightMm;
      state.weightG = preset.weightG;
      state.shape = preset.shape;
      state.speed = 'standard';
      state.premium = false;
      state.registered = 'none';
      state.activePreset = preset.id;
      saveState();
      syncInputsFromState();
      render();
    };
  }

  el('resetBtn').onclick = () => {
    const prev = { ...state };
    const t = messages[activeLang()];
    state.lengthMm = 0;
    state.widthMm = 0;
    state.heightMm = 0;
    state.weightG = 0;
    state.premium = false;
    state.registered = 'none';
    state.activePreset = '';
    saveState();
    syncInputsFromState();
    render();
    showToast(t.resetToast, {
      onUndo: () => {
        state = prev;
        saveState();
        syncInputsFromState();
        render();
      }
    });
  };

  el('copySummaryBtn').onclick = async () => {
    const lang = activeLang();
    const t = messages[lang];
    const res = Calc.evaluateShipment(state);
    const dims = `${Calc.formatDimValue(res.dMax, 'cm', lang)} × ${Calc.formatDimValue(res.dMid, 'cm', lang)} × ${Calc.formatDimValue(res.dMin, 'cm', lang)}`;
    const weight = Calc.formatWeightValue(res.weightG, lang);
    const ls = Calc.formatDimValue(res.lsSumMm, 'cm', lang);
    const recName = res.recommended ? (t['tier_' + res.recommended.id] || res.recommended.id) : t.verdictSperrgutTitle;
    const price = res.recommended ? Calc.formatEuroCents(res.recommended.totalCents, lang) : '—';
    const text = `${t.appTitle} (${Calc.LAW_META.region}): ${recName} — ${price} | ${dims}, ${weight} (L+K: ${ls})`;
    await copyText(text, t.copiedSummary, t.copyFailed);
  };

  el('printBtn').onclick = () => window.print();

  window.isSafeToReload = () => !dialog?.open;

  translate();
})();
