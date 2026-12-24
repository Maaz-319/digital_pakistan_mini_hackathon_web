(function () {
  const MAX_UPLOAD_BYTES = 500 * 1024;
  const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png']);

  const {
    apiFetch,
    wireLangToggle,
    wireLogout,
    initStaticText,
    renderCoursePicker,
    getSelectedCourseIds,
    renderActivityPicker,
    readActivityPicker,
    createStatusBadge,
    createCityGuideElement,
    createProfileSummaryContent,
    t,
    getLang,
    setLang,
    localized,
    formatProvince,
    formatActivity,
  } = window.CB;

  const welcomeHeading = document.getElementById('welcomeHeading');
  const profileBadges = document.getElementById('profileBadges');

  const appProfileStatusBadge = document.getElementById('appProfileStatusBadge');
  const appProfileMessage = document.getElementById('appProfileMessage');
  const appProfileForm = document.getElementById('appProfileForm');
  const apFullName = document.getElementById('apFullName');
  const apCgpa = document.getElementById('apCgpa');
  const apStudentRollNumber = document.getElementById('apStudentRollNumber');
  const apDomicileProvince = document.getElementById('apDomicileProvince');
  const apMatricMarks = document.getElementById('apMatricMarks');
  const apMatricRoll = document.getElementById('apMatricRoll');
  const apInterMarks = document.getElementById('apInterMarks');
  const apInterRoll = document.getElementById('apInterRoll');
  const apPhotoFile = document.getElementById('apPhotoFile');
  const apCnicFile = document.getElementById('apCnicFile');
  const apDomicileFile = document.getElementById('apDomicileFile');
  const apActivityPicker = document.getElementById('apActivityPicker');
  const apCultureShare = document.getElementById('apCultureShare');
  const submitAppProfileBtn = document.getElementById('submitAppProfileBtn');
  const appProfileReadonly = document.getElementById('appProfileReadonly');
  const missingStudentRollForm = document.getElementById('missingStudentRollForm');
  const missingStudentRollInput = document.getElementById('missingStudentRollInput');
  const saveStudentRollBtn = document.getElementById('saveStudentRollBtn');
  const missingCgpaForm = document.getElementById('missingCgpaForm');
  const missingCgpaInput = document.getElementById('missingCgpaInput');
  const saveMissingCgpaBtn = document.getElementById('saveMissingCgpaBtn');
  const missingCocurricularForm = document.getElementById('missingCocurricularForm');
  const missingActivityPicker = document.getElementById('missingActivityPicker');
  const missingCultureShare = document.getElementById('missingCultureShare');
  const saveMissingCocurricularBtn = document.getElementById('saveMissingCocurricularBtn');
  const appProfileSummary = document.getElementById('appProfileSummary');

  const profileForm = document.getElementById('profileForm');
  const semesterSelect = document.getElementById('semesterSelect');
  const coursePicker = document.getElementById('coursePicker');
  const courseCountBadge = document.getElementById('courseCountBadge');
  const saveProfileBtn = document.getElementById('saveProfileBtn');
  const profileMessage = document.getElementById('profileMessage');
  const matchesDesc = document.getElementById('matchesDesc');
  const matchingHeading = document.getElementById('matchingHeading');
  const appProfileRequiredBanner = document.getElementById('appProfileRequiredBanner');
  const cgpaRequiredBanner = document.getElementById('cgpaRequiredBanner');
  const finalApprovalBanner = document.getElementById('finalApprovalBanner');
  const matchMessage = document.getElementById('matchMessage');
  const matchesList = document.getElementById('matchesList');
  const applicationsList = document.getElementById('applicationsList');

  let currentUser = null;
  let allCourses = [];
  let selectedCourseIds = [];
  let currentSemester = 4;
  let appProfileState = { submitted: false, provinces: [], activityCategories: [], profile: null };
  let apDraftActivities = {};
  let missingDraftActivities = {};
  let matchesState = {
    thresholdPercent: 50,
    profileReady: false,
    hasFinalApproval: false,
    hasApplicationProfile: false,
    matches: [],
  };
  let myApplications = [];

  function showBanner(el, text, isSuccess = false) {
    el.textContent = text;
    el.classList.toggle('success', isSuccess);
    el.hidden = !text;
  }

  function readFileAsUploadPayload(inputEl, labelKey) {
    return new Promise((resolve, reject) => {
      const file = inputEl.files && inputEl.files[0];
      if (!file) {
        return reject(new Error(t('fileRequiredError')));
      }
      if (!ALLOWED_MIMES.has(file.type)) {
        return reject(new Error(t('fileTypeError', { label: t(labelKey) })));
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return reject(new Error(t('fileTooLargeError', { label: t(labelKey) })));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(t('saveErrorGeneric')));
      reader.onload = () => {
        resolve({
          mimeType: file.type,
          dataBase64: String(reader.result || ''),
        });
      };
      reader.readAsDataURL(file);
    });
  }

  function renderDomicileOptions() {
    const prev = apDomicileProvince.value || currentUser?.university?.province || 'Punjab';
    apDomicileProvince.innerHTML = '';
    for (const prov of appProfileState.provinces || []) {
      const opt = document.createElement('option');
      opt.value = prov;
      opt.textContent = formatProvince(prov);
      if (prov === prev) opt.selected = true;
      apDomicileProvince.appendChild(opt);
    }
  }

  function renderApplicationProfile() {
    const isSubmitted = Boolean(appProfileState.submitted && appProfileState.profile);
    appProfileStatusBadge.hidden = !isSubmitted;
    appProfileForm.hidden = isSubmitted;
    appProfileReadonly.hidden = !isSubmitted;

    if (isSubmitted) {
      const needsCgpa =
        appProfileState.profile.cgpa === null || appProfileState.profile.cgpa === undefined;
      const needsStudentRoll = !appProfileState.profile.studentRollNumber;
      const needsCocurricular = !appProfileState.profile.cocurricularSubmitted;
      missingStudentRollForm.hidden = !needsStudentRoll;
      missingCgpaForm.hidden = !needsCgpa;
      missingCocurricularForm.hidden = !needsCocurricular;
      if (needsCocurricular) {
        if (missingActivityPicker.children.length > 0) {
          missingDraftActivities = readActivityPicker(missingActivityPicker).draftMap;
        }
        renderActivityPicker(
          missingActivityPicker,
          appProfileState.activityCategories,
          missingDraftActivities
        );
      }
      appProfileSummary.innerHTML = '';
      appProfileSummary.appendChild(createProfileSummaryContent(appProfileState.profile));
    } else {
      missingCgpaForm.hidden = true;
      missingCocurricularForm.hidden = true;
      if (!apFullName.value && currentUser?.fullName) {
        apFullName.value = currentUser.fullName;
      }
      renderDomicileOptions();
      if (apActivityPicker.children.length > 0) {
        apDraftActivities = readActivityPicker(apActivityPicker).draftMap;
      }
      renderActivityPicker(apActivityPicker, appProfileState.activityCategories, apDraftActivities);
    }
  }

  function updateCountBadge() {
    courseCountBadge.textContent = t('selectedCount', { count: selectedCourseIds.length });
  }

  function renderSemesterOptions() {
    const val = String(currentSemester || 4);
    semesterSelect.innerHTML = '';
    for (let s = 1; s <= 8; s++) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = t('semesterLabel', { num: s });
      if (String(s) === val) opt.selected = true;
      semesterSelect.appendChild(opt);
    }
  }

  function renderCourses() {
    renderCoursePicker(coursePicker, allCourses, selectedCourseIds, () => {
      selectedCourseIds = getSelectedCourseIds(coursePicker);
      updateCountBadge();
    });
    updateCountBadge();
  }

  function renderUser() {
    if (!currentUser) return;
    welcomeHeading.textContent = t('welcomeBack', { name: currentUser.fullName });

    profileBadges.innerHTML = '';
    const uniText = localized(currentUser.university.name, currentUser.university.nameUr);
    const cityText = localized(currentUser.university.city, currentUser.university.cityUr);
    const semText = currentUser.currentSemester
      ? t('semesterLabel', { num: currentUser.currentSemester })
      : t('semesterNotSet');

    const items = [
      t('roleStudent'),
      uniText,
      `${cityText}, ${formatProvince(currentUser.university.province)}`,
      semText,
    ];
    if (appProfileState.profile && appProfileState.profile.cgpa !== null && appProfileState.profile.cgpa !== undefined) {
      items.push(t('cgpaBadge', { value: Number(appProfileState.profile.cgpa).toFixed(2) }));
    }
    if (appProfileState.profile?.cocurricularSubmitted) {
      items.push(t('activitiesBadge', { count: (appProfileState.profile.activities || []).length }));
    }

    for (const label of items) {
      const span = document.createElement('span');
      span.className = 'badge';
      span.textContent = label;
      profileBadges.appendChild(span);
    }
  }

  function renderCourseChips(items, isMatched) {
    const box = document.createElement('div');
    box.className = 'match-box';

    const title = document.createElement('p');
    title.className = 'match-box-title';
    title.textContent = isMatched ? t('matchedCoursesLabel') : t('unmatchedCoursesLabel');
    box.appendChild(title);

    const list = document.createElement('div');
    list.className = 'chip-list';

    if (!items.length) {
      const none = document.createElement('span');
      none.className = 'muted small';
      none.textContent = t('noneLabel');
      list.appendChild(none);
    } else {
      for (const c of items) {
        const chip = document.createElement('span');
        chip.className = `chip ${isMatched ? 'matched' : 'unmatched'}`;
        if (isMatched && c.matchType === 'equivalent') {
          chip.textContent = `${c.courseCode} → ${c.matchedWithCode}`;
        } else {
          chip.textContent = `${c.courseCode} • ${localized(c.titleEn, c.titleUr)}`;
        }
        list.appendChild(chip);
      }
    }

    box.appendChild(list);
    return box;
  }

  async function applyToProgram(programId, button) {
    showBanner(matchMessage, '');
    button.disabled = true;
    button.textContent = t('applyingBtn');

    try {
      await apiFetch('/api/student/applications', {
        method: 'POST',
        body: JSON.stringify({ programId }),
      });
      await refreshMatchesAndApplications();
      showBanner(matchMessage, t('applicationSubmitted'), true);
    } catch (err) {
      showBanner(matchMessage, err.message || t('saveErrorGeneric'), false);
      button.disabled = false;
      button.textContent = t('applyBtn');
    }
  }

  function renderMatches() {
    const cityGuideRoute = document.documentElement.dataset.route === 'student-city-guide';
    if (cityGuideRoute) {
      matchingHeading.textContent = t('navIntel');
      matchesDesc.hidden = true;
      appProfileRequiredBanner.hidden = true;
      cgpaRequiredBanner.hidden = true;
      finalApprovalBanner.hidden = true;
      matchMessage.hidden = true;
      matchesList.innerHTML = '';
      const guides = matchesState.cityGuides || [];
      if (!guides.length) {
        const empty = document.createElement('p');
        empty.className = 'muted small';
        empty.textContent = t('noMatchesFound');
        matchesList.appendChild(empty);
        return;
      }
      for (const university of guides) {
        const guide = createCityGuideElement(university);
        guide.open = true;
        matchesList.appendChild(guide);
      }
      return;
    }
    matchingHeading.textContent = t('studentMatchesTitle');
    matchesDesc.hidden = false;
    matchesDesc.textContent = t('studentMatchesDesc', { threshold: matchesState.thresholdPercent });
    const studentCgpa =
      appProfileState.profile && appProfileState.profile.cgpa !== null && appProfileState.profile.cgpa !== undefined
        ? Number(appProfileState.profile.cgpa)
        : matchesState.studentCgpa !== null && matchesState.studentCgpa !== undefined
          ? Number(matchesState.studentCgpa)
          : null;
    const hasProfile = Boolean(matchesState.hasApplicationProfile || appProfileState.submitted);
    appProfileRequiredBanner.hidden = hasProfile;
    cgpaRequiredBanner.hidden = !(hasProfile && studentCgpa === null);
    finalApprovalBanner.hidden = !matchesState.hasFinalApproval;
    matchesList.innerHTML = '';

    if (!matchesState.profileReady) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = t('matchesNeedProfile');
      matchesList.appendChild(p);
      return;
    }

    if (!matchesState.matches.length) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = t('noMatchesFound');
      matchesList.appendChild(p);
      return;
    }

    const canApplyGlobal = Boolean(!matchesState.hasFinalApproval && hasProfile && studentCgpa !== null);

    for (const m of matchesState.matches) {
      const card = document.createElement('article');
      card.className = 'program-item';

      const head = document.createElement('div');
      head.className = 'program-item-head';

      const info = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.textContent = localized(m.titleEn, m.titleUr);

      const uni = document.createElement('p');
      uni.className = 'muted small';
      const uniName = localized(m.university.name, m.university.nameUr);
      const cityName = localized(m.university.city, m.university.cityUr);
      uni.textContent = `${uniName} • ${cityName}, ${formatProvince(m.university.province)}`;

      const meta = document.createElement('p');
      meta.className = 'muted small';
      const minCgpaText =
        m.minCgpa === null || m.minCgpa === undefined
          ? t('noMinCgpaBadge')
          : t('minCgpaBadge', { value: Number(m.minCgpa).toFixed(2) });
      meta.textContent = `${m.department} • ${t('semesterLabel', { num: m.semester })} • ${minCgpaText}`;

      info.appendChild(h3);
      info.appendChild(uni);
      info.appendChild(meta);

      const matchBadge = document.createElement('span');
      matchBadge.className = 'badge';
      matchBadge.textContent = t('matchBadge', {
        percent: m.matchPercent,
        matched: m.matchedCount,
        total: m.totalStudentCourses,
      });

      head.appendChild(info);
      head.appendChild(matchBadge);
      card.appendChild(head);

      const meterStack = document.createElement('div');
      meterStack.className = 'meter-stack';
      const matchMeter = document.createElement('div');
      matchMeter.className = 'meter-line';
      const matchLabel = document.createElement('span');
      matchLabel.textContent = t('matchMeterLabel', { percent: Number(m.matchPercent).toFixed(0) });
      const matchBar = document.createElement('progress');
      matchBar.max = 100;
      matchBar.value = Math.max(0, Math.min(100, Number(m.matchPercent) || 0));
      matchBar.setAttribute('aria-label', matchLabel.textContent);
      const threshold = document.createElement('span');
      threshold.className = 'meter-threshold';
      threshold.textContent = t('matchThresholdMeter');
      matchMeter.appendChild(matchLabel);
      matchMeter.appendChild(matchBar);
      matchMeter.appendChild(threshold);
      meterStack.appendChild(matchMeter);

      if (m.minCgpa !== null && m.minCgpa !== undefined) {
        const cgpaMeter = document.createElement('div');
        cgpaMeter.className = 'meter-line';
        const cgpaLabel = document.createElement('span');
        const currentCgpa = studentCgpa === null ? 0 : Number(studentCgpa);
        cgpaLabel.textContent = t('cgpaMeterLabel', {
          current: currentCgpa.toFixed(2),
          minimum: Number(m.minCgpa).toFixed(2),
        });
        const cgpaBar = document.createElement('progress');
        cgpaBar.max = 4;
        cgpaBar.value = Math.max(0, Math.min(4, currentCgpa));
        cgpaBar.setAttribute('aria-label', cgpaLabel.textContent);
        cgpaMeter.appendChild(cgpaLabel);
        cgpaMeter.appendChild(cgpaBar);
        meterStack.appendChild(cgpaMeter);
      }
      card.appendChild(meterStack);

      const belowMinCgpa =
        m.minCgpa !== null && m.minCgpa !== undefined && studentCgpa !== null && studentCgpa < Number(m.minCgpa);
      if (belowMinCgpa) {
        const warn = document.createElement('div');
        warn.className = 'alert';
        warn.textContent = t('notEligibleMinCgpa', { value: Number(m.minCgpa).toFixed(2) });
        card.appendChild(warn);
      }

      const desc = localized(m.descriptionEn, m.descriptionUr);
      if (desc) {
        const descEl = document.createElement('p');
        descEl.className = 'small';
        descEl.textContent = desc;
        card.appendChild(descEl);
      }

      const breakdown = document.createElement('div');
      breakdown.className = 'match-meta-grid';
      breakdown.appendChild(renderCourseChips(m.matchedCourses, true));
      breakdown.appendChild(renderCourseChips(m.unmatchedCourses, false));
      card.appendChild(breakdown);

      card.appendChild(createCityGuideElement(m.university));

      const actions = document.createElement('div');
      actions.className = 'form-actions';

      if (m.application) {
        actions.appendChild(createStatusBadge(m.application.status));
      } else {
        const applyBtn = document.createElement('button');
        applyBtn.type = 'button';
        applyBtn.className = 'btn btn-primary btn-sm';
        applyBtn.textContent = t('applyBtn');
        applyBtn.disabled = !canApplyGlobal || belowMinCgpa;
        applyBtn.addEventListener('click', () => applyToProgram(m.id, applyBtn));
        actions.appendChild(applyBtn);
      }

      card.appendChild(actions);
      matchesList.appendChild(card);
    }
  }

  function renderApplications() {
    const lifecycleStages = [...document.querySelectorAll('.lifecycle-stepper li')];
    const currentApplication = myApplications.find((item) => item.status === 'approved_by_home') ||
      myApplications.find((item) => item.status === 'accepted_by_host') || myApplications[0];
    const activeStage = !currentApplication ? 0 : currentApplication.status === 'approved_by_home' ? 2 :
      currentApplication.status === 'applied' ? 1 : 1;
    lifecycleStages.forEach((step, index) => {
      step.classList.toggle('is-current', index === activeStage);
      step.classList.toggle('is-complete', index < activeStage);
      if (index === activeStage) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    applicationsList.innerHTML = '';
    if (!myApplications.length) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = t('noAppsYet');
      applicationsList.appendChild(p);
      return;
    }

    for (const app of myApplications) {
      const card = document.createElement('article');
      card.className = 'program-item';
      card.dataset.routeDirty = 'true';

      const head = document.createElement('div');
      head.className = 'program-item-head';

      const info = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.textContent = localized(app.programTitleEn, app.programTitleUr);

      const uni = document.createElement('p');
      uni.className = 'muted small';
      const uniName = localized(app.university.name, app.university.nameUr);
      const cityName = localized(app.university.city, app.university.cityUr);
      uni.textContent = `${uniName} • ${cityName}, ${formatProvince(app.university.province)}`;

      const meta = document.createElement('p');
      meta.className = 'muted small';
      meta.textContent = `${app.department} • ${t('semesterLabel', { num: app.semester })} • ${t('matchBadge', {
        percent: app.matchPercent,
        matched: app.matchedCount,
        total: app.totalStudentCourses,
      })}`;

      info.appendChild(h3);
      info.appendChild(uni);
      info.appendChild(meta);

      head.appendChild(info);
      head.appendChild(createStatusBadge(app.status));
      card.appendChild(head);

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

      if (app.status === 'approved_by_home') {
        const nocBox = document.createElement('section');
        nocBox.className = 'noc-panel';
        const nocStatus = app.noc?.status || 'pending';
        const state = document.createElement('p');
        state.className = 'badge';
        state.textContent = t(`nocStatus_${nocStatus}`);
        nocBox.appendChild(state);
        if (app.noc?.fileUrl) {
          const file = document.createElement('a');
          file.href = app.noc.fileUrl;
          file.target = '_blank';
          file.rel = 'noopener';
          file.textContent = t('viewNocBtn');
          nocBox.appendChild(file);
        }
        if (nocStatus === 'pending' || nocStatus === 'changes_requested') {
          const instruction = document.createElement('p');
          instruction.textContent = t('nocCollectInstructions');
          nocBox.appendChild(instruction);
          if (app.noc?.note) {
            const note = document.createElement('p');
            note.className = 'note-box';
            note.textContent = `${t('nocFocalNoteLabel')}: ${app.noc.note}`;
            nocBox.appendChild(note);
          }
          const warning = document.createElement('p');
          warning.className = 'alert warning';
          warning.textContent = t('demoDocsWarning');
          nocBox.appendChild(warning);
          const sample = document.createElement('a');
          sample.href = '/demo-sample-noc.png';
          sample.download = 'demo-sample-noc.png';
          sample.textContent = t('downloadDemoNocBtn');
          nocBox.appendChild(sample);

          const form = document.createElement('form');
          form.className = 'form-stack';
          const label = document.createElement('label');
          label.textContent = t('nocUploadLabel');
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.jpg,.jpeg,.png,image/jpeg,image/png';
          input.required = true;
          label.appendChild(input);
          const submit = document.createElement('button');
          submit.type = 'submit';
          submit.className = 'btn btn-primary btn-sm';
          submit.textContent = t('uploadNocBtn');
          const message = document.createElement('div');
          message.className = 'alert';
          message.hidden = true;
          form.appendChild(label);
          form.appendChild(submit);
          form.appendChild(message);
          form.addEventListener('submit', async (event) => {
            event.preventDefault();
            submit.disabled = true;
            try {
              const noc = await readFileAsUploadPayload(input, 'nocUploadLabel');
              await apiFetch(`/api/student/applications/${app.id}/noc`, {
                method: 'POST',
                body: JSON.stringify({ noc }),
              });
              await refreshMatchesAndApplications();
            } catch (err) {
              message.textContent = err.message || t('saveErrorGeneric');
              message.hidden = false;
              submit.disabled = false;
            }
          });
          nocBox.appendChild(form);
        } else if (app.noc?.note) {
          const note = document.createElement('p');
          note.className = 'note-box';
          note.textContent = `${t('nocFocalNoteLabel')}: ${app.noc.note}`;
          nocBox.appendChild(note);
        }
        card.appendChild(nocBox);
      }

      card.appendChild(createCityGuideElement(app.university));
      applicationsList.appendChild(card);
    }
  }

  function renderAll() {
    renderUser();
    renderApplicationProfile();
    renderSemesterOptions();
    renderCourses();
    renderMatches();
    renderApplications();
  }

  async function refreshMatchesAndApplications() {
    const [matchRes, appRes] = await Promise.all([
      apiFetch('/api/student/matches'),
      apiFetch('/api/student/applications'),
    ]);
    matchesState = matchRes;
    myApplications = appRes.applications || [];
    renderMatches();
    renderApplications();
  }

  appProfileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showBanner(appProfileMessage, '');
    submitAppProfileBtn.disabled = true;
    submitAppProfileBtn.textContent = t('saving');

    try {
      const { activities, draftMap } = readActivityPicker(apActivityPicker);
      apDraftActivities = draftMap;
      for (const act of activities) {
        if (!act.description || act.description.length > 200) {
          throw new Error(t('activityDescRequired', { activity: formatActivity(act.category) }));
        }
      }

      const [photo, cnic, domicile] = await Promise.all([
        readFileAsUploadPayload(apPhotoFile, 'photoUploadLabel'),
        readFileAsUploadPayload(apCnicFile, 'cnicUploadLabel'),
        readFileAsUploadPayload(apDomicileFile, 'domicileUploadLabel'),
      ]);

      const result = await apiFetch('/api/student/application-profile', {
        method: 'POST',
        body: JSON.stringify({
          fullName: apFullName.value.trim(),
          cgpa: apCgpa.value.trim(),
          studentRollNumber: apStudentRollNumber.value.trim(),
          matricMarks: apMatricMarks.value.trim(),
          matricRoll: apMatricRoll.value.trim(),
          interMarks: apInterMarks.value.trim(),
          interRoll: apInterRoll.value.trim(),
          domicileProvince: apDomicileProvince.value,
          cultureShare: apCultureShare.value.trim(),
          activities,
          photo,
          cnic,
          domicile,
        }),
      });

      appProfileState.submitted = true;
      appProfileState.profile = result.profile;
      currentUser.fullName = result.profile.fullName;
      matchesState.hasApplicationProfile = true;
      matchesState.studentCgpa = result.profile.cgpa;

      renderUser();
      renderApplicationProfile();
      renderMatches();
      showBanner(appProfileMessage, t('appProfileSaved'), true);
    } catch (err) {
      showBanner(appProfileMessage, err.message || t('saveErrorGeneric'), false);
    } finally {
      submitAppProfileBtn.disabled = false;
      submitAppProfileBtn.textContent = t('submitAppProfileBtn');
    }
  });

  missingStudentRollForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showBanner(appProfileMessage, '');
    saveStudentRollBtn.disabled = true;
    saveStudentRollBtn.textContent = t('saving');
    try {
      const result = await apiFetch('/api/student/application-profile/student-roll-number', {
        method: 'PUT',
        body: JSON.stringify({ studentRollNumber: missingStudentRollInput.value.trim() }),
      });
      appProfileState.profile = result.profile;
      renderUser();
      renderApplicationProfile();
      showBanner(appProfileMessage, t('studentRollSavedMsg'), true);
    } catch (err) {
      showBanner(appProfileMessage, err.message || t('saveErrorGeneric'), false);
    } finally {
      saveStudentRollBtn.disabled = false;
      saveStudentRollBtn.textContent = t('saveStudentRollBtn');
    }
  });

  missingCgpaForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showBanner(appProfileMessage, '');
    saveMissingCgpaBtn.disabled = true;
    saveMissingCgpaBtn.textContent = t('saving');

    try {
      const result = await apiFetch('/api/student/application-profile/cgpa', {
        method: 'PUT',
        body: JSON.stringify({ cgpa: missingCgpaInput.value.trim() }),
      });
      appProfileState.profile = result.profile;
      matchesState.studentCgpa = result.profile.cgpa;
      renderUser();
      renderApplicationProfile();
      renderMatches();
      showBanner(appProfileMessage, t('cgpaSavedMsg'), true);
    } catch (err) {
      showBanner(appProfileMessage, err.message || t('saveErrorGeneric'), false);
    } finally {
      saveMissingCgpaBtn.disabled = false;
      saveMissingCgpaBtn.textContent = t('saveCgpaBtn');
    }
  });

  missingCocurricularForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showBanner(appProfileMessage, '');
    const { activities, draftMap } = readActivityPicker(missingActivityPicker);
    missingDraftActivities = draftMap;
    for (const act of activities) {
      if (!act.description || act.description.length > 200) {
        showBanner(
          appProfileMessage,
          t('activityDescRequired', { activity: formatActivity(act.category) }),
          false
        );
        return;
      }
    }

    saveMissingCocurricularBtn.disabled = true;
    saveMissingCocurricularBtn.textContent = t('saving');

    try {
      const result = await apiFetch('/api/student/application-profile/cocurricular', {
        method: 'PUT',
        body: JSON.stringify({
          activities,
          cultureShare: missingCultureShare.value.trim(),
        }),
      });
      appProfileState.profile = result.profile;
      renderApplicationProfile();
      showBanner(appProfileMessage, t('cocurricularSavedMsg'), true);
    } catch (err) {
      showBanner(appProfileMessage, err.message || t('saveErrorGeneric'), false);
    } finally {
      saveMissingCocurricularBtn.disabled = false;
      saveMissingCocurricularBtn.textContent = t('saveCocurricularBtn');
    }
  });

  profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showBanner(profileMessage, '');

    const semester = Number(semesterSelect.value);
    const courseIds = getSelectedCourseIds(coursePicker);
    selectedCourseIds = courseIds;
    currentSemester = semester;

    if (courseIds.length === 0) {
      showBanner(profileMessage, t('courseRequiredError'), false);
      return;
    }

    saveProfileBtn.disabled = true;
    saveProfileBtn.textContent = t('saving');

    try {
      const updated = await apiFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({ semester, courseIds }),
      });
      currentSemester = updated.semester;
      selectedCourseIds = updated.courseIds;
      currentUser.currentSemester = updated.semester;
      renderUser();
      updateCountBadge();
      await refreshMatchesAndApplications();
      showBanner(profileMessage, t('profileSaved'), true);
    } catch (err) {
      showBanner(profileMessage, err.message || t('saveErrorGeneric'), false);
    } finally {
      saveProfileBtn.disabled = false;
      saveProfileBtn.textContent = t('saveProfileBtn');
    }
  });

  async function init() {
    try {
      const [dash, catalog, profile, appProfileRes, matchRes, appRes, cityGuideRes] = await Promise.all([
        apiFetch('/api/student/dashboard'),
        apiFetch('/api/courses'),
        apiFetch('/api/student/profile'),
        apiFetch('/api/student/application-profile'),
        apiFetch('/api/student/matches'),
        apiFetch('/api/student/applications'),
        apiFetch('/api/student/city-guides'),
      ]);

      currentUser = dash.user;
      allCourses = catalog.courses || [];
      currentSemester = profile.semester || currentUser.currentSemester || 4;
      selectedCourseIds = profile.courseIds || [];
      currentUser.currentSemester = profile.semester;
      appProfileState = appProfileRes;
      matchesState = matchRes;
      matchesState.cityGuides = cityGuideRes.universities || [];
      myApplications = appRes.applications || [];

      if (currentUser.preferredLang && currentUser.preferredLang !== getLang()) {
        await setLang(currentUser.preferredLang, { syncServer: false });
      }
      renderAll();
    } catch (err) {
      if (err.status === 401) {
        window.location.href = '/login';
      } else {
        showBanner(profileMessage, err.message || t('saveErrorGeneric'), false);
      }
    }
  }

  window.addEventListener('cb:langchange', () => {
    if (currentUser) renderAll();
  });

  initStaticText();
  wireLangToggle('langToggle', { syncServer: true });
  wireLogout('logoutBtn');
  init();
})();
