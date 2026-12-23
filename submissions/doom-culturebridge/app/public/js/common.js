(function () {
  const { t, getLang, setLang, applyTranslations, localized, formatProvince } = window.CB_I18N;

  async function apiFetch(url, options = {}) {
    const config = {
      credentials: 'same-origin',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
      ...options,
    };

    const res = await fetch(url, config);
    let data = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    }

    if (!res.ok) {
      const err = new Error(data?.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    return data;
  }

  function wireLangToggle(buttonId, { syncServer = false } = {}) {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const next = getLang() === 'en' ? 'ur' : 'en';
      setLang(next, { syncServer });
    });
  }

  function wireLogout(buttonId) {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await apiFetch('/api/auth/logout', { method: 'POST' });
      } catch {
        // still return to login
      }
      window.location.href = '/login';
    });
  }

  function initStaticText() {
    applyTranslations();
  }

  function renderCoursePicker(container, courses, selectedIds, onChange) {
    const selectedSet = new Set(selectedIds || []);
    container.innerHTML = '';

    for (const course of courses) {
      const label = document.createElement('label');
      label.className = 'course-option';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = String(course.id);
      checkbox.checked = selectedSet.has(course.id);
      if (onChange) checkbox.addEventListener('change', onChange);

      const textWrap = document.createElement('span');
      textWrap.className = 'course-option-text';

      const codeEl = document.createElement('span');
      codeEl.className = 'course-code';
      codeEl.textContent = course.courseCode;

      const titleEl = document.createElement('span');
      titleEl.className = 'course-title';
      titleEl.textContent = localized(course.titleEn, course.titleUr);

      const metaEl = document.createElement('span');
      metaEl.className = 'course-meta';
      const parts = [t('creditsShort', { num: course.credits })];
      if (course.equivalentGroup) {
        parts.push(t('equivTag', { group: course.equivalentGroup }));
      }
      metaEl.textContent = parts.join(' • ');

      textWrap.appendChild(codeEl);
      textWrap.appendChild(titleEl);
      textWrap.appendChild(metaEl);

      label.appendChild(checkbox);
      label.appendChild(textWrap);
      container.appendChild(label);
    }
  }

  function getSelectedCourseIds(container) {
    return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map((el) =>
      Number(el.value)
    );
  }

  function createStatusBadge(status) {
    const span = document.createElement('span');
    span.className = `badge status-${status}`;
    span.textContent = t(`status_${status}`);
    return span;
  }

  function createCityGuideElement(university) {
    const details = document.createElement('details');
    details.className = 'city-guide-details';

    const summary = document.createElement('summary');
    const cityName = localized(university.city, university.cityUr);
    summary.textContent = t('cityGuideToggle', { city: cityName });
    details.appendChild(summary);

    const body = document.createElement('div');
    body.className = 'city-guide-body';

    const g = university.cityGuide || {};
    const tabs = [];
    const overview = localized(university.overviewEn, university.overviewUr);
    if (overview) tabs.push({ key: 'guideOverviewLabel', text: overview });
    for (const section of [
      { key: 'guideHostelsLabel', en: g.hostelsEn, ur: g.hostelsUr },
      { key: 'guideCultureLabel', en: g.cultureEn, ur: g.cultureUr },
      { key: 'guideFoodLabel', en: g.foodEn, ur: g.foodUr },
      { key: 'guideFestivalsLabel', en: g.festivalsEn, ur: g.festivalsUr },
      { key: 'guideHistoricalPlacesLabel', en: g.historicalPlacesEn, ur: g.historicalPlacesUr, list: true },
      { key: 'guideFamousFoodSpotsLabel', en: g.famousFoodSpotsEn, ur: g.famousFoodSpotsUr, list: true },
    ]) {
      const value = localized(section.en, section.ur);
      if (section.list ? Array.isArray(value) && value.length : value) {
        tabs.push({ key: section.key, value, list: Boolean(section.list) });
      }
    }

    const tabList = document.createElement('div');
    tabList.className = 'guide-tab-list';
    tabList.setAttribute('role', 'tablist');
    tabList.setAttribute('aria-label', t('cityGuideTabsLabel'));
    const panel = document.createElement('div');
    panel.className = 'guide-tab-panel';
    panel.setAttribute('role', 'tabpanel');
    function showTab(index) {
      const tab = tabs[index];
      for (const [i, button] of [...tabList.children].entries()) {
        const active = i === index;
        button.classList.toggle('active', active);
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
      }
      panel.innerHTML = '';
      if (!tab) return;
      if (tab.list) {
        const list = document.createElement('ul');
        list.className = 'guide-link-list';
        for (const name of tab.value) {
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.textContent = name;
          link.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${cityName}`)}`;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          item.appendChild(link);
          list.appendChild(item);
        }
        panel.appendChild(list);
        const note = document.createElement('p');
        note.className = 'muted small';
        note.textContent = t('mapsNeedInternetNote');
        panel.appendChild(note);
      } else {
        const text = document.createElement('p');
        text.textContent = tab.text || tab.value;
        panel.appendChild(text);
      }
    }
    for (const [index, tab] of tabs.entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'guide-tab';
      button.setAttribute('role', 'tab');
      button.textContent = t(tab.key);
      button.addEventListener('click', () => showTab(index));
      tabList.appendChild(button);
    }
    body.appendChild(tabList);
    body.appendChild(panel);
    showTab(0);

    details.appendChild(body);
    return details;
  }

  function formatActivity(category) {
    const key = 'act_' + String(category || '').replace(/\s+/g, '_');
    return t(key);
  }

  function renderActivityPicker(container, categories, draftMap) {
    container.innerHTML = '';
    for (const category of categories || []) {
      const row = document.createElement('div');
      row.className = 'activity-row';

      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.category = category;
      const existingText = draftMap && Object.prototype.hasOwnProperty.call(draftMap, category)
        ? draftMap[category]
        : null;
      checkbox.checked = existingText !== null;

      const text = document.createElement('span');
      text.textContent = formatActivity(category);
      label.appendChild(checkbox);
      label.appendChild(text);

      const desc = document.createElement('textarea');
      desc.maxLength = 200;
      desc.placeholder = t('activityDescPlaceholder');
      desc.hidden = !checkbox.checked;
      desc.value = existingText || '';
      desc.dataset.category = category;

      checkbox.addEventListener('change', () => {
        desc.hidden = !checkbox.checked;
        if (checkbox.checked) desc.focus();
      });

      row.appendChild(label);
      row.appendChild(desc);
      container.appendChild(row);
    }
  }

  function readActivityPicker(container) {
    const activities = [];
    const draftMap = {};
    const rows = container.querySelectorAll('.activity-row');
    for (const row of rows) {
      const cb = row.querySelector('input[type="checkbox"]');
      const ta = row.querySelector('textarea');
      if (!cb || !cb.checked) continue;
      const category = cb.dataset.category;
      const description = (ta?.value || '').trim();
      draftMap[category] = ta?.value || '';
      activities.push({ category, description });
    }
    return { activities, draftMap };
  }

  function createActivitiesBlock(profile) {
    const wrap = document.createElement('div');
    const acts = profile.activities || [];

    const title = document.createElement('h4');
    title.style.margin = '12px 0 4px';
    title.style.fontSize = '0.9rem';
    title.textContent = `${t('cocurricularTitle')} (${acts.length})`;
    wrap.appendChild(title);

    if (!acts.length) {
      const empty = document.createElement('p');
      empty.className = 'muted small';
      empty.textContent = t('noActivitiesListed');
      wrap.appendChild(empty);
    } else {
      const list = document.createElement('div');
      list.className = 'activity-list';
      for (const act of acts) {
        const item = document.createElement('div');
        item.className = 'activity-item';
        const badge = document.createElement('span');
        badge.className = 'badge accent';
        badge.textContent = formatActivity(act.category);
        const p = document.createElement('p');
        p.textContent = act.description;
        item.appendChild(badge);
        item.appendChild(p);
        list.appendChild(item);
      }
      wrap.appendChild(list);
    }

    const culture = document.createElement('div');
    culture.className = 'culture-quote';
    const ch4 = document.createElement('h4');
    ch4.textContent = t('cultureShareLabel');
    const cp = document.createElement('p');
    cp.textContent = profile.cultureShare || t('noCultureAnswer');
    culture.appendChild(ch4);
    culture.appendChild(cp);
    wrap.appendChild(culture);

    return wrap;
  }

  function createProfileSummaryContent(profile, { includeCocurricular = true } = {}) {
    const wrap = document.createElement('div');

    const cgpaText =
      profile.cgpa === null || profile.cgpa === undefined
        ? t('cgpaMissingLabel')
        : Number(profile.cgpa).toFixed(2);
    const items = [
      { label: t('fullNameLabel'), value: profile.fullName },
      { label: t('cgpaLabel'), value: cgpaText },
      ...(profile.studentRollNumber ? [{ label: t('studentRollLabel'), value: profile.studentRollNumber }] : []),
      { label: t('domicileProvinceLabel'), value: formatProvince(profile.domicileProvince) },
      { label: t('matricMarksLabel'), value: `${profile.matricMarks} (${profile.matricRoll})` },
      { label: t('interMarksLabel'), value: `${profile.interMarks} (${profile.interRoll})` },
    ];
    const facts = document.createElement('div');
    facts.className = 'profile-facts';
    for (const item of items) {
      const box = document.createElement('div');
      box.className = 'fact-box';
      const lbl = document.createElement('span');
      lbl.className = 'fact-label';
      lbl.textContent = item.label;
      const val = document.createElement('span');
      val.className = 'fact-value';
      val.textContent = item.value;
      box.appendChild(lbl);
      box.appendChild(val);
      facts.appendChild(box);
    }
    wrap.appendChild(facts);

    const docs = document.createElement('div');
    docs.className = 'doc-grid';
    const files = profile.files || {};
    const docItems = [
      { label: t('viewPhoto'), url: files.photoUrl },
      { label: t('viewCnic'), url: files.cnicUrl },
      { label: t('viewDomicile'), url: files.domicileUrl },
    ];
    for (const d of docItems) {
      if (!d.url) continue;
      const link = document.createElement('a');
      link.className = 'doc-card';
      link.href = d.url;
      link.target = '_blank';
      link.rel = 'noopener';
      const img = document.createElement('img');
      img.src = d.url;
      img.alt = d.label;
      img.loading = 'lazy';
      const caption = document.createElement('span');
      caption.textContent = d.label;
      link.appendChild(img);
      link.appendChild(caption);
      docs.appendChild(link);
    }
    wrap.appendChild(docs);

    if (includeCocurricular && profile.cocurricularSubmitted) {
      wrap.appendChild(createActivitiesBlock(profile));
    }

    return wrap;
  }

  function createApplicantProfileDetails(profile) {
    const details = document.createElement('details');
    details.className = 'city-guide-details';
    const summary = document.createElement('summary');
    summary.textContent = t('applicantProfileToggle');
    details.appendChild(summary);
    const body = document.createElement('div');
    body.className = 'city-guide-body';
    const inner = document.createElement('div');
    inner.className = 'guide-section full';
    inner.appendChild(createProfileSummaryContent(profile));
    body.appendChild(inner);
    details.appendChild(body);
    return details;
  }

  window.CB = {
    apiFetch,
    wireLangToggle,
    wireLogout,
    initStaticText,
    renderCoursePicker,
    getSelectedCourseIds,
    renderActivityPicker,
    readActivityPicker,
    createActivitiesBlock,
    createStatusBadge,
    createCityGuideElement,
    createProfileSummaryContent,
    createApplicantProfileDetails,
    t,
    getLang,
    setLang,
    localized,
    formatProvince,
    formatActivity,
  };
})();
