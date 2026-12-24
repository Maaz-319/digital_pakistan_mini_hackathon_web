'use strict';

import { api } from './api.js';
import { store } from './store.js';
import { escapeHtml } from './utils.js';

export async function provinces() {
  if (!store.geography.provinces) {
    store.geography.provinces = (await api.get('/api/geography/provinces')).items;
  }
  return store.geography.provinces;
}

export async function districts(provinceId) {
  if (!provinceId) return [];
  const key = String(provinceId);
  if (!store.geography.districts.has(key)) {
    store.geography.districts.set(key, (await api.get(`/api/geography/districts?provinceId=${key}`)).items);
  }
  return store.geography.districts.get(key);
}

export async function tehsils(districtId) {
  if (!districtId) return [];
  const key = String(districtId);
  if (!store.geography.tehsils.has(key)) {
    store.geography.tehsils.set(key, (await api.get(`/api/geography/tehsils?districtId=${key}`)).items);
  }
  return store.geography.tehsils.get(key);
}

const optionsHtml = (items, selected, placeholder) =>
  `<option value="">${escapeHtml(placeholder)}</option>` +
  items
    .map(
      (item) =>
        `<option value="${item.id}" ${String(selected) === String(item.id) ? 'selected' : ''}>${escapeHtml(item.name)}</option>`
    )
    .join('');

/** Markup for a province → district → tehsil selector group. */
export function locationFieldsHtml({
  prefix = 'loc',
  includeTehsil = true,
  provinceLabel = 'Province',
  districtLabel = 'District',
  tehsilLabel = 'Tehsil',
  initial = {},
} = {}) {
  return `<div class="form-grid" data-location-group data-prefix="${prefix}">
    <div class="field">
      <label for="${prefix}-province">${escapeHtml(provinceLabel)}</label>
      <select class="select" id="${prefix}-province" name="provinceId" data-role="province">
        <option value="">Loading provinces…</option>
      </select>
    </div>
    <div class="field">
      <label for="${prefix}-district">${escapeHtml(districtLabel)}</label>
      <select class="select" id="${prefix}-district" name="districtId" data-role="district" ${initial.provinceId ? '' : 'disabled'}>
        <option value="">Select a province first</option>
      </select>
    </div>
    ${includeTehsil
      ? `<div class="field">
          <label for="${prefix}-tehsil">${escapeHtml(tehsilLabel)}</label>
          <select class="select" id="${prefix}-tehsil" name="tehsilId" data-role="tehsil" ${initial.districtId ? '' : 'disabled'}>
            <option value="">Select a district first</option>
          </select>
        </div>`
      : ''}
  </div>`;
}

/**
 * Populates and wires a location group. Returns a getter for current ids.
 * onChange fires after any level changes.
 */
export async function wireLocationFields(root, { prefix = 'loc', initial = {}, includeTehsil = true, onChange } = {}) {
  const group = root.querySelector(`[data-location-group][data-prefix="${prefix}"]`);
  if (!group) return { getValue: () => ({}) };
  const provinceSelect = group.querySelector('[data-role="province"]');
  const districtSelect = group.querySelector('[data-role="district"]');
  const tehsilSelect = includeTehsil ? group.querySelector('[data-role="tehsil"]') : null;

  const provinceList = await provinces();
  provinceSelect.innerHTML = optionsHtml(provinceList, initial.provinceId, 'Select province');

  async function fillDistricts(selected) {
    const provinceId = provinceSelect.value;
    districtSelect.innerHTML = '<option value="">Loading…</option>';
    districtSelect.disabled = !provinceId;
    const list = await districts(provinceId);
    districtSelect.innerHTML = optionsHtml(list, selected, provinceId ? 'Select district' : 'Select a province first');
    if (tehsilSelect) {
      tehsilSelect.innerHTML = '<option value="">Select a district first</option>';
      tehsilSelect.disabled = true;
    }
  }

  async function fillTehsils(selected) {
    if (!tehsilSelect) return;
    const districtId = districtSelect.value;
    tehsilSelect.innerHTML = '<option value="">Loading…</option>';
    tehsilSelect.disabled = !districtId;
    const list = await tehsils(districtId);
    tehsilSelect.innerHTML = optionsHtml(list, selected, districtId ? 'Select tehsil' : 'Select a district first');
  }

  provinceSelect.addEventListener('change', async () => {
    await fillDistricts();
    if (onChange) onChange();
  });
  districtSelect.addEventListener('change', async () => {
    await fillTehsils();
    if (onChange) onChange();
  });
  if (tehsilSelect) {
    tehsilSelect.addEventListener('change', () => {
      if (onChange) onChange();
    });
  }

  if (initial.provinceId) {
    await fillDistricts(initial.districtId);
    if (initial.districtId && tehsilSelect) await fillTehsils(initial.tehsilId);
  }

  return {
    getValue: () => ({
      provinceId: provinceSelect.value || undefined,
      districtId: districtSelect.value || undefined,
      tehsilId: tehsilSelect ? tehsilSelect.value || undefined : undefined,
    }),
  };
}
