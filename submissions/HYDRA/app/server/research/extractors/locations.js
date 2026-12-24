'use strict';

/**
 * Deterministic location matching against the geography reference data.
 *
 * Limitations are deliberate: ambiguous tehsil names are only resolved when a
 * matching district is also named, otherwise the mention is skipped rather
 * than attributed to the wrong tehsil.
 */

function normalizeName(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function buildLocationIndex({ provinces = [], districts = [], tehsils = [] }) {
  const districtById = new Map(districts.map((d) => [Number(d.id), d]));
  const byName = new Map();
  const names = new Set();

  function add(entry) {
    if (!entry.normalized) return;
    const key = `${entry.level}:${entry.normalized}`;
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(entry);
    names.add(entry.normalized);
  }

  for (const province of provinces) {
    add({
      level: 'province',
      id: Number(province.id),
      name: province.name,
      normalized: normalizeName(province.name),
      provinceId: Number(province.id),
      districtId: null,
      tehsilId: null,
    });
  }

  for (const district of districts) {
    add({
      level: 'district',
      id: Number(district.id),
      name: district.name,
      normalized: normalizeName(district.name),
      provinceId: Number(district.province_id),
      districtId: Number(district.id),
      tehsilId: null,
    });
  }

  for (const tehsil of tehsils) {
    const district = districtById.get(Number(tehsil.district_id));
    if (!district) continue;
    add({
      level: 'tehsil',
      id: Number(tehsil.id),
      name: tehsil.name,
      normalized: normalizeName(tehsil.name),
      provinceId: Number(district.province_id),
      districtId: Number(district.id),
      tehsilId: Number(tehsil.id),
    });
  }

  const sortedNames = [...names]
    .filter((name) => name.length >= 4)
    .sort((a, b) => b.length - a.length);

  return { byName, names: sortedNames, districtById };
}

function containsPhrase(haystack, phrase) {
  return ` ${haystack} `.includes(` ${phrase} `);
}

function matchLocations(rawText, index) {
  const haystack = normalizeName(rawText);
  if (!haystack) return { matches: [], ambiguous: 0 };

  const matches = [];
  const seen = new Set();
  let ambiguous = 0;

  for (const name of index.names) {
    if (!containsPhrase(haystack, name)) continue;

    for (const level of ['tehsil', 'district', 'province']) {
      const candidates = index.byName.get(`${level}:${name}`);
      if (!candidates) continue;

      let candidate = null;

      // A tehsil that shares its district's name (e.g. Sheikhupura tehsil in
      // Sheikhupura district) is ambiguous. Prefer the broader district record
      // rather than claiming tehsil-level specificity.
      if (level === 'tehsil') {
        const eponymous = candidates.every(
          (item) => normalizeName(index.districtById.get(item.districtId)?.name) === name
        );
        if (eponymous) continue;
      }

      if (candidates.length === 1) {
        candidate = candidates[0];
      } else if (level === 'tehsil') {
        const disambiguated = candidates.filter((item) => {
          const district = index.districtById.get(item.districtId);
          return district && containsPhrase(haystack, normalizeName(district.name));
        });
        if (disambiguated.length === 1) candidate = disambiguated[0];
        else ambiguous += 1;
      } else {
        candidate = candidates[0];
      }

      if (!candidate) continue;
      const key = `${level}:${candidate.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push({
        level,
        provinceId: candidate.provinceId,
        districtId: candidate.districtId,
        tehsilId: candidate.tehsilId,
        matchedName: candidate.name,
      });
    }
  }

  // Keep only the deepest match per hierarchy branch. A tehsil mention implies
  // its district and province, so those coarser rows add no information.
  const deepest = matches.filter((match) => {
    if (match.level === 'tehsil') return true;
    if (match.level === 'district') {
      return !matches.some(
        (other) => other.level === 'tehsil' && other.districtId === match.districtId
      );
    }
    return !matches.some(
      (other) => other.level !== 'province' && other.provinceId === match.provinceId
    );
  });

  return { matches: deepest, ambiguous };
}

/** True when the text makes an explicit Pakistan-wide claim. */
function mentionsNational(text) {
  const normalized = normalizeName(text);
  return /(nationwide|nation wide|all provinces|across pakistan|pakistan wide|federal level)/.test(
    normalized
  );
}

module.exports = { buildLocationIndex, matchLocations, normalizeName, mentionsNational };
