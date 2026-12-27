'use strict';

(function (root) {
  const LAW_META = {
    region: 'AT',
    taxYear: '2025-2026',
    effectiveFrom: '2025-05-01',
    reviewDue: '2027-01-01',
    authority: 'Österreichische Post AG',
    officialUrl: 'https://www.post.at/p/a/tarife-uebersicht'
  };

  // All dimensions in integer mm, weights in integer g, prices in integer EUR cents.
  const ADDONS = {
    premiumBriefCents: 90,          // +0,90 EUR (Brief/Päckchen Premium E+1)
    registeredSimpleCents: 250,     // +2,50 EUR (Einschreiben Einfach)
    registeredSignedCents: 350      // +3,50 EUR (Einschreiben mit Unterschrift)
  };

  const BRIEF_TIERS = [
    {
      id: 'brief_s',
      group: 'brief',
      maxDimsMm: [235, 162, 5],
      minDimsMm: [140, 90, 0],
      maxWeightG: 20,
      baseCents: 100,
      allowTube: false,
      supportsPremium: true,
      supportsRegistered: true
    },
    {
      id: 'brief_m',
      group: 'brief',
      maxDimsMm: [235, 162, 5],
      minDimsMm: [140, 90, 0],
      maxWeightG: 75,
      baseCents: 155,
      allowTube: false,
      supportsPremium: true,
      supportsRegistered: true
    },
    {
      id: 'paeckchen_s',
      group: 'paeckchen',
      maxDimsMm: [353, 250, 30],
      minDimsMm: [140, 90, 0],
      maxWeightG: 2000,
      baseCents: 310,
      allowTube: false,
      supportsPremium: true,
      supportsRegistered: true
    },
    {
      id: 'paeckchen_m',
      group: 'paeckchen',
      maxSumMm: 900,
      maxLongestMm: 500,
      minDimsMm: [140, 90, 0],
      maxWeightG: 2000,
      baseCents: 465,
      allowTube: true,
      supportsPremium: true,
      supportsRegistered: true
    }
  ];

  // Paketmarke Online (Inland AT): sum of longest + shortest side (dMax + dMin).
  const PAKET_ONLINE_TIERS = [
    {
      id: 'pm45',
      group: 'paket',
      maxLSumMm: 450,
      maxBoxMm: [1000, 600, 600],
      minDimsMm: [120, 100, 10],
      maxWeightG: 10000,
      baseCents: 521,
      expressCents: 1124,
      expressMaxWeightG: 31500
    },
    {
      id: 'pm70',
      group: 'paket',
      maxLSumMm: 700,
      maxBoxMm: [1000, 600, 600],
      minDimsMm: [120, 100, 10],
      maxWeightG: 10000,
      baseCents: 783,
      expressCents: 1374,
      expressMaxWeightG: 31500
    },
    {
      id: 'pm120',
      group: 'paket',
      maxLSumMm: 1200,
      maxBoxMm: [1000, 600, 600],
      minDimsMm: [120, 100, 10],
      maxWeightG: 10000,
      baseCents: 1047,
      expressCents: 1626,
      expressMaxWeightG: 31500
    }
  ];

  // Filiale (Counter weight-based AT domestic comparison, max 100x60x60 cm).
  const FILIALE_WEIGHT_TIERS = [
    { maxWeightG: 1000, baseCents: 661, labelKey: 'filiale1kg' },
    { maxWeightG: 2000, baseCents: 794, labelKey: 'filiale2kg' },
    { maxWeightG: 4000, baseCents: 925, labelKey: 'filiale4kg' },
    { maxWeightG: 10000, baseCents: 1321, labelKey: 'filiale10kg' },
    { maxWeightG: 31500, baseCents: 2113, labelKey: 'filiale31kg' }
  ];

  const PRESETS = [
    { id: 'letter', lengthMm: 220, widthMm: 110, heightMm: 3, weightG: 18, shape: 'box' },
    { id: 'book', lengthMm: 240, widthMm: 170, heightMm: 22, weightG: 420, shape: 'box' },
    { id: 'shoebox', lengthMm: 280, widthMm: 220, heightMm: 140, weightG: 2400, shape: 'box' },
    { id: 'medium', lengthMm: 450, widthMm: 350, heightMm: 200, weightG: 5400, shape: 'box' }
  ];

  function parseIsoDateUtc(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').trim());
    if (!m) return null;
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const day = Number(m[3]);
    const ts = Date.UTC(year, month, day);
    const check = new Date(ts);
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) {
      return null;
    }
    return ts;
  }

  function isTariffReviewDue(nowDate = new Date()) {
    const dueTs = parseIsoDateUtc(LAW_META.reviewDue);
    if (dueTs === null) return false;
    const d = nowDate instanceof Date ? nowDate : new Date(nowDate);
    if (Number.isNaN(d.getTime())) return false;
    const todayUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return todayUtc > dueTs;
  }

  function parseDimToMm(raw, unit) {
    const cleaned = String(raw ?? '').trim().replace(',', '.');
    if (!cleaned) return 0;
    const val = Number.parseFloat(cleaned);
    if (!Number.isFinite(val) || val < 0) return 0;
    const mm = unit === 'mm' ? Math.round(val) : Math.round(val * 10);
    return Math.min(3000, Math.max(0, mm));
  }

  function parseWeightToGrams(raw, weightUnit) {
    const cleaned = String(raw ?? '').trim().replace(',', '.');
    if (!cleaned) return 0;
    const val = Number.parseFloat(cleaned);
    if (!Number.isFinite(val) || val < 0) return 0;
    const grams = weightUnit === 'kg' ? Math.round(val * 1000) : Math.round(val);
    return Math.min(100000, Math.max(0, grams));
  }

  function formatEuroCents(cents, lang = 'de') {
    const val = Math.round(cents) / 100;
    try {
      return new Intl.NumberFormat(lang === 'de' ? 'de-AT' : 'en-IE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(val) + ' €';
    } catch {
      return val.toFixed(2).replace('.', ',') + ' €';
    }
  }

  function formatDimValue(mm, unit, lang = 'de') {
    const sep = lang === 'de' ? ',' : '.';
    if (unit === 'mm') return `${Math.round(mm)} mm`;
    const cm = Math.round(mm) / 10;
    const str = Number.isInteger(cm) ? String(cm) : cm.toFixed(1).replace('.', sep);
    return `${str} cm`;
  }

  function formatWeightValue(grams, lang = 'de') {
    const sep = lang === 'de' ? ',' : '.';
    const g = Math.round(grams);
    if (g >= 1000) {
      const kg = (g / 1000).toFixed(2).replace(/\.?0+$/, '').replace('.', sep);
      return `${kg} kg`;
    }
    return `${g} g`;
  }

  function checkMinDims(sortedDesc, minDimsMm) {
    return (
      sortedDesc[0] >= minDimsMm[0] &&
      sortedDesc[1] >= minDimsMm[1] &&
      sortedDesc[2] >= (minDimsMm[2] || 0)
    );
  }

  function computeAddonCents(tier, options) {
    let extra = 0;
    if (tier.supportsPremium && options.premium) {
      extra += ADDONS.premiumBriefCents;
    }
    if (tier.supportsRegistered) {
      if (options.registered === 'simple') extra += ADDONS.registeredSimpleCents;
      else if (options.registered === 'signed') extra += ADDONS.registeredSignedCents;
    }
    return extra;
  }

  function evaluateShipment(input) {
    const rawL = Math.max(0, Math.round(Number(input.lengthMm) || 0));
    const rawW = Math.max(0, Math.round(Number(input.widthMm) || 0));
    const rawH = Math.max(0, Math.round(Number(input.heightMm) || 0));
    const weightG = Math.max(0, Math.round(Number(input.weightG) || 0));
    const shape = input.shape === 'tube' ? 'tube' : 'box';
    const speed = input.speed === 'express' ? 'express' : 'standard';
    const premium = Boolean(input.premium);
    const registered = input.registered === 'simple' || input.registered === 'signed' ? input.registered : 'none';

    const sorted = [rawL, rawW, rawH].sort((a, b) => b - a);
    const [dMax, dMid, dMin] = sorted;
    const lsSumMm = dMax + dMin;
    const totalSumMm = dMax + dMid + dMin;
    const girthMm = dMax + 2 * dMid + 2 * dMin;
    const hasValidDims = dMax > 0 && dMid > 0 && dMin > 0 && weightG > 0;

    const tiers = [];

    // 1. Brief & Päckchen tiers (if speed !== 'express')
    for (const t of BRIEF_TIERS) {
      const reasons = [];
      if (!hasValidDims) {
        reasons.push('incomplete');
      } else {
        if (shape === 'tube' && !t.allowTube) reasons.push('noTube');
        if (!checkMinDims(sorted, t.minDimsMm)) reasons.push('tooSmall');
        if (t.maxDimsMm) {
          if (dMax > t.maxDimsMm[0] || dMid > t.maxDimsMm[1] || dMin > t.maxDimsMm[2]) {
            reasons.push('tooLarge');
          }
        } else if (t.maxSumMm) {
          if (totalSumMm > t.maxSumMm || dMax > t.maxLongestMm) {
            reasons.push('tooLarge');
          }
        }
        if (weightG > t.maxWeightG) reasons.push('tooHeavy');
      }
      const eligible = reasons.length === 0 && speed === 'standard';
      if (speed === 'express' && reasons.length === 0) reasons.push('standardOnly');
      const addonCents = computeAddonCents(t, { premium, registered });
      tiers.push({
        id: t.id,
        group: t.group,
        eligible,
        reasons,
        baseCents: t.baseCents,
        addonCents,
        totalCents: t.baseCents + addonCents,
        maxWeightG: t.maxWeightG,
        limitSummary: t.maxDimsMm
          ? `${t.maxDimsMm[0]}×${t.maxDimsMm[1]}×${t.maxDimsMm[2]} mm`
          : `L+B+H ≤ ${t.maxSumMm / 10} cm`
      });
    }

    // 2. Paketmarke Online (PM45, PM70, PM120)
    for (const t of PAKET_ONLINE_TIERS) {
      const reasons = [];
      const maxWeight = speed === 'express' ? t.expressMaxWeightG : t.maxWeightG;
      const baseCents = speed === 'express' ? t.expressCents : t.baseCents;
      if (!hasValidDims) {
        reasons.push('incomplete');
      } else {
        if (shape === 'tube') reasons.push('tubeSperrgut');
        if (!checkMinDims(sorted, t.minDimsMm)) reasons.push('tooSmall');
        if (dMax > t.maxBoxMm[0] || dMid > t.maxBoxMm[1] || dMin > t.maxBoxMm[2]) {
          reasons.push('exceedsBox');
        }
        if (lsSumMm > t.maxLSumMm) reasons.push('tooLarge');
        if (weightG > maxWeight) reasons.push('tooHeavy');
      }
      const eligible = reasons.length === 0;
      tiers.push({
        id: speed === 'express' ? `${t.id}_express` : t.id,
        baseId: t.id,
        group: 'paket',
        speed,
        eligible,
        reasons,
        baseCents,
        addonCents: 0,
        totalCents: baseCents,
        maxWeightG: maxWeight,
        maxLSumMm: t.maxLSumMm,
        limitSummary: `L+K ≤ ${t.maxLSumMm / 10} cm`
      });
    }

    // 3. Filiale counter price (weight-based comparison, standard box <= 100x60x60 cm, <= 31.5 kg)
    let filialeMatch = null;
    if (hasValidDims && shape === 'box' && dMax <= 1000 && dMid <= 600 && dMin <= 600 && checkMinDims(sorted, [120, 100, 10])) {
      filialeMatch = FILIALE_WEIGHT_TIERS.find(f => weightG <= f.maxWeightG) || null;
    }

    // Choose cheapest eligible tier
    const eligibleTiers = tiers.filter(t => t.eligible).sort((a, b) => a.totalCents - b.totalCents);
    const recommended = eligibleTiers[0] || null;

    // Active Paketmarke tier (even if a cheaper Brief/Päckchen applies, useful for comparison & meter)
    const paketEligible = tiers.filter(t => t.group === 'paket' && t.eligible);
    const bestPaket = paketEligible[0] || null;

    // Compute online savings vs Filiale when recommended is an online Paketmarke
    let filialeSavingsCents = 0;
    if (recommended && filialeMatch && recommended.totalCents < filialeMatch.baseCents) {
      filialeSavingsCents = filialeMatch.baseCents - recommended.totalCents;
    }

    // Over-size / Sperrgut check
    const isSperrgut = hasValidDims && (
      shape === 'tube' && !tiers.find(t => t.id === 'paeckchen_m')?.eligible ||
      dMax > 1000 || dMid > 600 || dMin > 600 ||
      lsSumMm > 1200 ||
      weightG > 31500
    );

    const withinGurtmass = hasValidDims && dMax <= 2000 && girthMm <= 3600 && weightG <= 31500;

    return {
      hasValidDims,
      dimsMm: { lengthMm: rawL, widthMm: rawW, heightMm: rawH },
      sortedMm: sorted,
      dMax,
      dMid,
      dMin,
      lsSumMm,
      totalSumMm,
      girthMm,
      weightG,
      shape,
      speed,
      premium,
      registered,
      tiers,
      recommended,
      bestPaket,
      filialeMatch,
      filialeSavingsCents,
      isSperrgut: Boolean(isSperrgut && !recommended),
      withinGurtmass
    };
  }

  const api = {
    LAW_META,
    ADDONS,
    BRIEF_TIERS,
    PAKET_ONLINE_TIERS,
    FILIALE_WEIGHT_TIERS,
    PRESETS,
    parseIsoDateUtc,
    isTariffReviewDue,
    parseDimToMm,
    parseWeightToGrams,
    formatEuroCents,
    formatDimValue,
    formatWeightValue,
    evaluateShipment
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.AtPostCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
