(function () {
  const {
    apiFetch,
    wireLangToggle,
    wireLogout,
    initStaticText,
    renderCoursePicker,
    getSelectedCourseIds,
    createStatusBadge,
    createCityGuideElement,
    createApplicantProfileDetails,
    t,
    getLang,
    setLang,
    localized,
    formatProvince,
    formatActivity,
  } = window.CB;

  const welcomeHeading = document.getElementById('welcomeHeading');
  const profileBadges = document.getElementById('profileBadges');
  const hostSortSelect = document.getElementById('hostSortSelect');
  const hostActivityFilter = document.getElementById('hostActivityFilter');
  const hostActivityChips = document.getElementById('hostActivityChips');
  const hostQueueMessage = document.getElementById('hostQueueMessage');
  const hostQueueList = document.getElementById('hostQueueList');
  const homeQueueMessage = document.getElementById('homeQueueMessage');
  const homeQueueList = document.getElementById('homeQueueList');
  const nocConfirmationList = document.getElementById('nocConfirmationList');
  const nocConfirmMessage = document.getElementById('nocConfirmMessage');
  const focalDossierNav = document.getElementById('focalDossierNav');
  const ownCityGuide = document.getElementById('ownCityGuide');
  const programForm = document.getElementById('programForm');
  const programFormTitle = document.getElementById('programFormTitle');
  const programMessage = document.getElementById('programMessage');
  const titleEnInput = document.getElementById('titleEn');
  const titleUrInput = document.getElementById('titleUr');
  const departmentInput = document.getElementById('department');
  const programSemesterSelect = document.getElementById('programSemester');
  const programMinCgpaInput = document.getElementById('programMinCgpa');
  const descriptionEnInput = document.getElementById('descriptionEn');
  const descriptionUrInput = document.getElementById('descriptionUr');
  const programActiveInput = document.getElementById('programActive');
  const coursePicker = document.getElementById('coursePicker');
  const courseCountBadge = document.getElementById('courseCountBadge');
  const saveProgramBtn = document.getElementById('saveProgramBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const programsList = document.getElementById('programsList');

  let currentUser = null;
  let allCourses = [];
  let myPrograms = [];
  let hostApplications = [];
  let homeApplications = [];
  let activityCategories = [];
  let editingProgramId = null;
  let selectedCourseIds = [];
  let selectedSemester = 4;

  function showBanner(el, text, isSuccess = false) {
    el.textContent = text;
    el.classList.toggle('success', isSuccess);
    el.hidden = !text;
  }

  function updateCountBadge() {
    courseCountBadge.textContent = t('selectedCount', { count: selectedCourseIds.length });
  }

  function renderSemesterOptions() {
    const val = String(selectedSemester || 4);
    programSemesterSelect.innerHTML = '';
    for (let s = 1; s <= 8; s++) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = t('semesterLabel', { num: s });
      if (String(s) === val) opt.selected = true;
      programSemesterSelect.appendChild(opt);
    }
  }

  function renderCourses() {
    renderCoursePicker(coursePicker, allCourses, selectedCourseIds, () => {
      selectedCourseIds = getSelectedCourseIds(coursePicker);
      updateCountBadge();
    });
    updateCountBadge();
  }

  function updateFormModeUI() {
    const editing = editingProgramId !== null;
    programFormTitle.textContent = editing ? t('programFormEditTitle') : t('programFormNewTitle');
    saveProgramBtn.textContent = editing ? t('updateProgramBtn') : t('createProgramBtn');
    cancelEditBtn.hidden = !editing;
  }

  function resetForm() {
    editingProgramId = null;
    selectedCourseIds = [];
    selectedSemester = 4;
    programForm.reset();
    programActiveInput.checked = true;
    renderSemesterOptions();
    renderCourses();
    updateFormModeUI();
  }

  function startEdit(program) {
    editingProgramId = program.id;
    titleEnInput.value = program.titleEn;
    titleUrInput.value = program.titleUr === program.titleEn ? '' : program.titleUr;
    departmentInput.value = program.department;
    selectedSemester = program.semester;
    programMinCgpaInput.value =
      program.minCgpa === null || program.minCgpa === undefined ? '' : Number(program.minCgpa).toFixed(2);
    descriptionEnInput.value = program.descriptionEn || '';
    descriptionUrInput.value = program.descriptionUr === program.descriptionEn ? '' : program.descriptionUr || '';
    programActiveInput.checked = program.isActive;
    selectedCourseIds = [...program.courseIds];

    renderSemesterOptions();
    renderCourses();
    updateFormModeUI();
    showBanner(programMessage, '');
    programForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderUser() {
    if (!currentUser) return;
    welcomeHeading.textContent = t('welcomeBack', { name: currentUser.fullName });

    profileBadges.innerHTML = '';
    const uniText = localized(currentUser.university.name, currentUser.university.nameUr);
    const cityText = localized(currentUser.university.city, currentUser.university.cityUr);

    const items = [
      t('roleFocal'),
      t('dutiesBoth'),
      uniText,
      `${cityText}, ${formatProvince(currentUser.university.province)}`,
    ];

    for (const label of items) {
      const span = document.createElement('span');
      span.className = 'badge';
      span.textContent = label;
      profileBadges.appendChild(span);
    }

    ownCityGuide.innerHTML = '';
    if (currentUser.university.cityGuide) {
      ownCityGuide.appendChild(createCityGuideElement(currentUser.university));
    }
  }

  function buildHostQueryUrl() {
    const params = new URLSearchParams();
    if (hostSortSelect.value && hostSortSelect.value !== 'default') {
      params.set('sort', hostSortSelect.value);
    }
    if (hostActivityFilter.value) {
      params.set('activity', hostActivityFilter.value);
    }
    const qs = params.toString();
    return '/api/focal/host-applications' + (qs ? `?${qs}` : '');
  }

  function renderActivityFilterOptions() {
    const current = hostActivityFilter.value;
    hostActivityFilter.innerHTML = '';
    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = t('allActivitiesOption');
    hostActivityFilter.appendChild(allOpt);
    for (const cat of activityCategories) {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = formatActivity(cat);
      if (cat === current) opt.selected = true;
      hostActivityFilter.appendChild(opt);
    }
    hostActivityChips.innerHTML = '';
    const filters = [{ value: '', label: t('allActivitiesOption') }, ...activityCategories.map((value) => ({
      value,
      label: formatActivity(value),
    }))];
    for (const filter of filters) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'filter-chip';
      chip.textContent = filter.label;
      chip.setAttribute('aria-pressed', String(filter.value === hostActivityFilter.value));
      chip.addEventListener('click', () => {
        hostActivityFilter.value = filter.value;
        renderActivityFilterOptions();
        refreshHostQueueOnly().catch((err) => showBanner(hostQueueMessage, err.message || t('saveErrorGeneric'), false));
      });
      hostActivityChips.appendChild(chip);
    }
  }

  async function refreshHostQueueOnly() {
    const hostRes = await apiFetch(buildHostQueryUrl());
    hostApplications = hostRes.applications || [];
    if (Array.isArray(hostRes.activityCategories) && hostRes.activityCategories.length) {
      activityCategories = hostRes.activityCategories;
    }
    renderHostQueue();
  }

  async function refreshQueuesAndPrograms() {
    const [hostRes, homeRes, progRes] = await Promise.all([
      apiFetch(buildHostQueryUrl()),
      apiFetch('/api/focal/home-applications'),
      apiFetch('/api/focal/programs'),
    ]);
    hostApplications = hostRes.applications || [];
    homeApplications = homeRes.applications || [];
    myPrograms = progRes.programs || [];
    renderHostQueue();
    renderHomeQueue();
    renderNocConfirmations();
    renderPrograms();
  }

  function buildQueueCard(app, mode) {
    const card = document.createElement('article');
    card.className = mode === 'host' ? 'program-item tactical-row' : 'program-item';

    const head = document.createElement('div');
    head.className = 'program-item-head';

    const info = document.createElement('div');
    const h3 = document.createElement('h3');
    h3.textContent = `${app.student.fullName} — ${localized(app.programTitleEn, app.programTitleUr)}`;

    const line2 = document.createElement('p');
    line2.className = 'muted small';
    if (mode === 'host') {
      const homeUni = localized(app.student.university.name, app.student.university.nameUr);
      line2.textContent = `${t('fromLabel')}: ${homeUni}, ${formatProvince(app.student.university.province)}`;
    } else {
      const hostUni = localized(app.hostUniversity.name, app.hostUniversity.nameUr);
      line2.textContent = `${t('toLabel')}: ${hostUni}, ${formatProvince(app.hostUniversity.province)}`;
    }

    const line3 = document.createElement('p');
    line3.className = 'muted small';
    const cgpaSuffix =
      app.applicationProfile && app.applicationProfile.cgpa !== null && app.applicationProfile.cgpa !== undefined
        ? ` • ${t('cgpaBadge', { value: Number(app.applicationProfile.cgpa).toFixed(2) })}`
        : '';
    const actCountSuffix =
      app.applicationProfile
        ? ` • ${t('activitiesCountBadge', { count: app.applicationProfile.activityCount || 0 })}`
        : '';
    line3.textContent = `${app.department} • ${t('semesterLabel', { num: app.semester })} • ${t('matchBadge', {
      percent: app.matchPercent,
      matched: app.matchedCount,
      total: app.totalStudentCourses,
    })}${cgpaSuffix}${actCountSuffix}`;

    info.appendChild(h3);
    info.appendChild(line2);
    info.appendChild(line3);

    head.appendChild(info);
    const statusBadge = createStatusBadge(app.status);
    if (mode === 'host') {
      statusBadge.classList.add('queue-status');
      info.appendChild(statusBadge);
    } else {
      head.appendChild(statusBadge);
    }
    card.appendChild(head);

    if (mode === 'host') {
      const cgpaCell = document.createElement('div');
      cgpaCell.className = 'queue-metric queue-cgpa';
      cgpaCell.textContent = app.applicationProfile?.cgpa === null || app.applicationProfile?.cgpa === undefined
        ? '—'
        : Number(app.applicationProfile.cgpa).toFixed(2);
      const activityCell = document.createElement('div');
      activityCell.className = 'queue-metric queue-activity-count';
      activityCell.textContent = String(app.applicationProfile?.activityCount || 0);
      const matchCell = document.createElement('div');
      matchCell.className = 'queue-metric queue-match';
      matchCell.textContent = `${Number(app.matchPercent).toFixed(0)}%`;
      const reviewCell = document.createElement('div');
      reviewCell.className = 'queue-review-cell';
      const reviewLink = document.createElement('a');
      reviewLink.className = 'btn btn-outline btn-sm';
      reviewLink.href = `/focal/application/${app.id}`;
      reviewLink.textContent = t('viewFullAppBtn');
      reviewCell.appendChild(reviewLink);
      card.appendChild(cgpaCell);
      card.appendChild(activityCell);
      card.appendChild(matchCell);
      card.appendChild(reviewCell);
    }

    if (app.applicationProfile && app.applicationProfile.activities && app.applicationProfile.activities.length) {
      const chips = document.createElement('div');
      chips.className = 'badge-row';
      for (const act of app.applicationProfile.activities) {
        const chip = document.createElement('span');
        chip.className = 'badge accent';
        chip.textContent = formatActivity(act.category);
        chips.appendChild(chip);
      }
      card.appendChild(chips);
    }

    if (app.hostNote) {
      const note = document.createElement('p');
      note.className = 'note-box';
      note.textContent = `${t('hostNoteLabel')}: ${app.hostNote}`;
      card.appendChild(note);
    }
    if (app.homeNote) {
      const note = document.createElement('p');
      note.className = 'note-box';
      note.textContent = `${t('homeNoteLabel')}: ${app.homeNote}`;
      card.appendChild(note);
    }

    const detailRow = document.createElement('div');
    detailRow.className = 'form-actions';
    const fullLink = document.createElement('a');
    fullLink.className = 'btn btn-outline btn-sm';
    fullLink.href = `/focal/application/${app.id}`;
    fullLink.textContent = t('viewFullAppBtn');
    detailRow.appendChild(fullLink);
    if (mode !== 'host') card.appendChild(detailRow);

    if (app.applicationProfile) {
      card.appendChild(createApplicantProfileDetails(app.applicationProfile));
    }

    const canAct =
      (mode === 'host' && app.status === 'applied') ||
      (mode === 'home' && app.status === 'accepted_by_host');

    if (canAct) {
      const noteField = document.createElement('div');
      noteField.className = 'field';
      const label = document.createElement('label');
      const noteId = `${mode}-note-${app.id}`;
      label.setAttribute('for', noteId);
      label.textContent = t('optionalNoteLabel');
      const input = document.createElement('input');
      input.type = 'text';
      input.id = noteId;
      input.maxLength = 300;
      input.placeholder = t('optionalNotePlaceholder');
      noteField.appendChild(label);
      noteField.appendChild(input);
      card.appendChild(noteField);

      const actions = document.createElement('div');
      actions.className = 'form-actions';

      const positiveBtn = document.createElement('button');
      positiveBtn.type = 'button';
      positiveBtn.className = 'btn btn-primary btn-sm';
      positiveBtn.textContent = mode === 'host' ? t('acceptBtn') : t('approveFinalBtn');

      const rejectBtn = document.createElement('button');
      rejectBtn.type = 'button';
      rejectBtn.className = 'btn btn-danger btn-sm';
      rejectBtn.textContent = t('rejectBtn');

      async function sendDecision(decision) {
        const msgBox = mode === 'host' ? hostQueueMessage : homeQueueMessage;
        showBanner(msgBox, '');
        positiveBtn.disabled = true;
        rejectBtn.disabled = true;
        const activeBtn = decision === 'reject' ? rejectBtn : positiveBtn;
        activeBtn.textContent = t('workingBtn');

        try {
          const url =
            mode === 'host'
              ? `/api/focal/host-applications/${app.id}/decide`
              : `/api/focal/home-applications/${app.id}/decide`;
          const res = await apiFetch(url, {
            method: 'POST',
            body: JSON.stringify({ decision, note: input.value.trim() }),
          });
          await refreshQueuesAndPrograms();
          if (mode === 'host') {
            showBanner(msgBox, decision === 'accept' ? t('hostAcceptedMsg') : t('hostRejectedMsg'), true);
          } else if (decision === 'approve') {
            showBanner(msgBox, t('homeApprovedMsg', { count: res.closedCount ?? 0 }), true);
          } else {
            showBanner(msgBox, t('homeRejectedMsg'), true);
          }
        } catch (err) {
          showBanner(msgBox, err.message || t('saveErrorGeneric'), false);
          positiveBtn.disabled = false;
          rejectBtn.disabled = false;
          positiveBtn.textContent = mode === 'host' ? t('acceptBtn') : t('approveFinalBtn');
          rejectBtn.textContent = t('rejectBtn');
        }
      }

      positiveBtn.addEventListener('click', () => sendDecision(mode === 'host' ? 'accept' : 'approve'));
      rejectBtn.addEventListener('click', () => sendDecision('reject'));

      actions.appendChild(positiveBtn);
      actions.appendChild(rejectBtn);
      card.appendChild(actions);
    }

    return card;
  }

  function renderHostQueue() {
    hostQueueList.innerHTML = '';
    hostQueueList.classList.add('tactical-table');
    if (focalDossierNav && hostApplications.length) {
      focalDossierNav.href = `/focal/application/${hostApplications[0].id}`;
    }
    const header = document.createElement('div');
    header.className = 'tactical-head';
    header.setAttribute('role', 'row');
    for (const [key, cls] of [
      ['queueApplicantHeading', 'queue-head-applicant'],
      ['queueCgpaHeading', 'queue-head-cgpa'],
      ['queueActivitiesHeading', 'queue-head-activities'],
      ['queueMatchHeading', 'queue-head-match'],
      ['queueActionHeading', 'queue-head-action'],
    ]) {
      const cell = document.createElement('span');
      cell.className = cls;
      cell.setAttribute('role', 'columnheader');
      cell.textContent = t(key);
      header.appendChild(cell);
    }
    hostQueueList.appendChild(header);
    if (!hostApplications.length) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = hostActivityFilter.value ? t('noFilterMatches') : t('noHostApps');
      hostQueueList.appendChild(p);
      return;
    }
    for (const app of hostApplications) {
      hostQueueList.appendChild(buildQueueCard(app, 'host'));
    }
  }

  function renderHomeQueue() {
    homeQueueList.innerHTML = '';
    if (!homeApplications.length) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = t('noHomeApps');
      homeQueueList.appendChild(p);
      return;
    }
    for (const app of homeApplications) {
      homeQueueList.appendChild(buildQueueCard(app, 'home'));
    }
  }

  function renderNocConfirmations() {
    if (!nocConfirmationList) return;
    nocConfirmationList.innerHTML = '';
    const applications = hostApplications.filter((app) => app.status === 'approved_by_home' && app.noc);
    if (!applications.length) {
      const empty = document.createElement('p');
      empty.className = 'muted small';
      empty.textContent = t('noNocConfirmations');
      nocConfirmationList.appendChild(empty);
      return;
    }

    for (const app of applications) {
      const item = document.createElement('article');
      item.className = 'program-item';
      const heading = document.createElement('h3');
      heading.textContent = `${app.student.fullName} — ${localized(app.programTitleEn, app.programTitleUr)}`;
      item.appendChild(heading);
      const status = document.createElement('span');
      status.className = `badge status-${app.noc.status}`;
      status.textContent = t(`nocStatus_${app.noc.status}`);
      item.appendChild(status);
      if (app.noc.fileUrl) {
        const file = document.createElement('a');
        file.className = 'doc-card';
        file.href = app.noc.fileUrl;
        file.target = '_blank';
        file.rel = 'noopener';
        file.textContent = t('viewNocBtn');
        item.appendChild(file);
      }
      const detail = document.createElement('a');
      detail.className = 'btn btn-outline btn-sm';
      detail.href = `/focal/application/${app.id}`;
      detail.textContent = t('viewFullAppBtn');
      item.appendChild(detail);

      if (app.noc.status === 'submitted') {
        const note = document.createElement('textarea');
        note.maxLength = 300;
        note.setAttribute('aria-label', t('nocRequestNoteLabel'));
        note.placeholder = t('nocRequestNotePlaceholder');
        const actions = document.createElement('div');
        actions.className = 'form-actions';
        const confirm = document.createElement('button');
        confirm.type = 'button';
        confirm.className = 'btn btn-primary';
        confirm.textContent = t('confirmNocBtn');
        const requestNew = document.createElement('button');
        requestNew.type = 'button';
        requestNew.className = 'btn btn-outline';
        requestNew.textContent = t('requestNewNocBtn');
        const review = async (action) => {
          confirm.disabled = true;
          requestNew.disabled = true;
          try {
            await apiFetch(`/api/focal/applications/${app.id}/noc-review`, {
              method: 'POST',
              body: JSON.stringify({ action, note: note.value.trim() }),
            });
            await refreshQueuesAndPrograms();
            showBanner(nocConfirmMessage, action === 'confirm' ? t('nocConfirmedMsg') : t('nocRequestSentMsg'), true);
          } catch (err) {
            showBanner(nocConfirmMessage, err.message || t('saveErrorGeneric'), false);
            confirm.disabled = false;
            requestNew.disabled = false;
          }
        };
        confirm.addEventListener('click', () => review('confirm'));
        requestNew.addEventListener('click', () => review('request_new'));
        actions.appendChild(confirm);
        actions.appendChild(requestNew);
        item.appendChild(note);
        item.appendChild(actions);
      }
      nocConfirmationList.appendChild(item);
    }
  }

  function renderPrograms() {
    programsList.innerHTML = '';
    if (!myPrograms.length) {
      const empty = document.createElement('p');
      empty.className = 'muted small';
      empty.textContent = t('noProgramsYet');
      programsList.appendChild(empty);
      return;
    }

    for (const p of myPrograms) {
      const item = document.createElement('article');
      item.className = 'program-item';

      const head = document.createElement('div');
      head.className = 'program-item-head';

      const info = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.textContent = localized(p.titleEn, p.titleUr);
      const sub = document.createElement('p');
      sub.className = 'muted small';
      const minCgpaLabel =
        p.minCgpa === null || p.minCgpa === undefined
          ? t('noMinCgpaBadge')
          : t('minCgpaBadge', { value: Number(p.minCgpa).toFixed(2) });
      sub.textContent = `${p.department} • ${t('semesterLabel', { num: p.semester })} • ${minCgpaLabel} • ${t('appsCountLabel', { count: p.applicationCount })}`;
      info.appendChild(h3);
      info.appendChild(sub);

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-outline btn-sm';
      editBtn.textContent = t('editBtn');
      editBtn.addEventListener('click', () => startEdit(p));

      head.appendChild(info);
      head.appendChild(editBtn);
      item.appendChild(head);

      const descText = localized(p.descriptionEn, p.descriptionUr);
      if (descText) {
        const desc = document.createElement('p');
        desc.className = 'small';
        desc.textContent = descText;
        item.appendChild(desc);
      }

      const badges = document.createElement('div');
      badges.className = 'badge-row';

      const statusBadge = document.createElement('span');
      statusBadge.className = 'badge' + (p.isActive ? '' : ' inactive');
      statusBadge.textContent = p.isActive ? t('statusActive') : t('statusInactive');
      badges.appendChild(statusBadge);

      for (const c of p.courses) {
        const chip = document.createElement('span');
        chip.className = 'badge accent';
        chip.textContent = c.courseCode;
        badges.appendChild(chip);
      }

      item.appendChild(badges);
      programsList.appendChild(item);
    }
  }

  function renderAll() {
    renderUser();
    renderActivityFilterOptions();
    renderHostQueue();
    renderHomeQueue();
    renderNocConfirmations();
    renderSemesterOptions();
    renderCourses();
    updateFormModeUI();
    renderPrograms();
  }

  programForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showBanner(programMessage, '');

    const courseIds = getSelectedCourseIds(coursePicker);
    selectedCourseIds = courseIds;
    selectedSemester = Number(programSemesterSelect.value);

    if (courseIds.length === 0) {
      showBanner(programMessage, t('courseRequiredError'), false);
      return;
    }

    const payload = {
      titleEn: titleEnInput.value.trim(),
      titleUr: titleUrInput.value.trim(),
      department: departmentInput.value.trim(),
      semester: selectedSemester,
      minCgpa: programMinCgpaInput.value.trim(),
      descriptionEn: descriptionEnInput.value.trim(),
      descriptionUr: descriptionUrInput.value.trim(),
      isActive: programActiveInput.checked,
      courseIds,
    };

    saveProgramBtn.disabled = true;
    saveProgramBtn.textContent = t('saving');

    try {
      const wasEditing = editingProgramId !== null;
      if (wasEditing) {
        const data = await apiFetch(`/api/focal/programs/${editingProgramId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        myPrograms = myPrograms.map((p) => (p.id === data.program.id ? data.program : p));
        resetForm();
        showBanner(programMessage, t('programUpdated'), true);
      } else {
        const data = await apiFetch('/api/focal/programs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        myPrograms = [data.program, ...myPrograms];
        resetForm();
        showBanner(programMessage, t('programCreated'), true);
      }
      renderPrograms();
    } catch (err) {
      showBanner(programMessage, err.message || t('saveErrorGeneric'), false);
    } finally {
      saveProgramBtn.disabled = false;
      updateFormModeUI();
    }
  });

  hostSortSelect.addEventListener('change', () => {
    refreshHostQueueOnly().catch((err) => showBanner(hostQueueMessage, err.message || t('saveErrorGeneric'), false));
  });

  hostActivityFilter.addEventListener('change', () => {
    refreshHostQueueOnly().catch((err) => showBanner(hostQueueMessage, err.message || t('saveErrorGeneric'), false));
  });

  cancelEditBtn.addEventListener('click', () => {
    resetForm();
    showBanner(programMessage, '');
  });

  window.addEventListener('cb:langchange', () => {
    if (currentUser) renderAll();
  });

  async function init() {
    try {
      const [dash, catalog, progRes, hostRes, homeRes] = await Promise.all([
        apiFetch('/api/focal/dashboard'),
        apiFetch('/api/courses'),
        apiFetch('/api/focal/programs'),
        apiFetch('/api/focal/host-applications'),
        apiFetch('/api/focal/home-applications'),
      ]);

      currentUser = dash.user;
      allCourses = catalog.courses || [];
      myPrograms = progRes.programs || [];
      hostApplications = hostRes.applications || [];
      activityCategories = hostRes.activityCategories || [];
      homeApplications = homeRes.applications || [];

      if (currentUser.preferredLang && currentUser.preferredLang !== getLang()) {
        await setLang(currentUser.preferredLang, { syncServer: false });
      }
      renderAll();
    } catch (err) {
      if (err.status === 401) {
        window.location.href = '/login';
      } else {
        showBanner(hostQueueMessage, err.message || t('saveErrorGeneric'), false);
      }
    }
  }

  initStaticText();
  wireLangToggle('langToggle', { syncServer: true });
  wireLogout('logoutBtn');
  init();
})();
