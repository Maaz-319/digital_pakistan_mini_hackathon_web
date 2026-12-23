(function () {
  const {
    apiFetch,
    wireLangToggle,
    wireLogout,
    initStaticText,
    createActivitiesBlock,
    createStatusBadge,
    t,
    getLang,
    setLang,
    localized,
    formatProvince,
  } = window.CB;

  const pageMessage = document.getElementById('pageMessage');
  const appContent = document.getElementById('appContent');
  const applicantPhoto = document.getElementById('applicantPhoto');
  const applicantName = document.getElementById('applicantName');
  const applicantMeta = document.getElementById('applicantMeta');
  const applicantBadges = document.getElementById('applicantBadges');
  const academicFacts = document.getElementById('academicFacts');
  const activitiesSection = document.getElementById('activitiesSection');
  const docsSection = document.getElementById('docsSection');
  const nocReviewCard = document.getElementById('nocReviewCard');
  const nocReviewSection = document.getElementById('nocReviewSection');
  const coursesSection = document.getElementById('coursesSection');
  const notesSection = document.getElementById('notesSection');
  const decisionMessage = document.getElementById('decisionMessage');
  const decisionArea = document.getElementById('decisionArea');

  const pathMatch = window.location.pathname.match(/\/focal\/application\/(\d+)$/);
  const appId = pathMatch ? Number(pathMatch[1]) : null;

  let currentUser = null;
  let state = null;

  function showBanner(el, text, isSuccess = false) {
    el.textContent = text;
    el.classList.toggle('success', isSuccess);
    el.hidden = !text;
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
        chip.textContent =
          isMatched && c.matchType === 'equivalent'
            ? `${c.courseCode} → ${c.matchedWithCode}`
            : `${c.courseCode} • ${localized(c.titleEn, c.titleUr)}`;
        list.appendChild(chip);
      }
    }
    box.appendChild(list);
    return box;
  }

  function render() {
    if (!state) return;
    const { application: app, roleContext, courseBreakdown } = state;
    const profile = app.applicationProfile;

    appContent.hidden = false;
    applicantName.textContent = profile?.fullName || app.student.fullName;

    const homeUni = localized(app.student.university.name, app.student.university.nameUr);
    const hostUni = localized(app.hostUniversity.name, app.hostUniversity.nameUr);
    const progTitle = localized(app.programTitleEn, app.programTitleUr);
    applicantMeta.textContent = `${homeUni}, ${formatProvince(app.student.university.province)} → ${hostUni} • ${progTitle}`;

    if (profile?.files?.photoUrl) {
      applicantPhoto.src = profile.files.photoUrl;
      applicantPhoto.hidden = false;
    } else {
      applicantPhoto.hidden = true;
    }

    applicantBadges.innerHTML = '';
    applicantBadges.appendChild(createStatusBadge(app.status));
    const matchBadge = document.createElement('span');
    matchBadge.className = 'badge';
    matchBadge.textContent = t('matchBadge', {
      percent: app.matchPercent,
      matched: app.matchedCount,
      total: app.totalStudentCourses,
    });
    applicantBadges.appendChild(matchBadge);

    if (profile?.cgpa !== null && profile?.cgpa !== undefined) {
      const cgpaB = document.createElement('span');
      cgpaB.className = 'badge';
      cgpaB.textContent = t('cgpaBadge', { value: Number(profile.cgpa).toFixed(2) });
      applicantBadges.appendChild(cgpaB);
    }

    // Academic & identity facts
    academicFacts.innerHTML = '';
    const facts = [
      { label: t('emailLabel'), value: app.student.email },
      { label: t('programSemesterLabel'), value: t('semesterLabel', { num: app.semester }) },
      {
        label: t('cgpaLabel'),
        value:
          profile?.cgpa !== null && profile?.cgpa !== undefined
            ? Number(profile.cgpa).toFixed(2)
            : t('cgpaMissingLabel'),
      },
      { label: t('studentRollLabel'), value: profile?.studentRollNumber || t('studentRollMissing') },
      {
        label: t('minCgpaLabel'),
        value:
          app.minCgpa !== null && app.minCgpa !== undefined
            ? Number(app.minCgpa).toFixed(2)
            : t('noMinCgpaBadge'),
      },
      { label: t('domicileProvinceLabel'), value: profile ? formatProvince(profile.domicileProvince) : '—' },
      { label: t('matricMarksLabel'), value: profile ? `${profile.matricMarks} (${profile.matricRoll})` : '—' },
      { label: t('interMarksLabel'), value: profile ? `${profile.interMarks} (${profile.interRoll})` : '—' },
    ];
    for (const f of facts) {
      const box = document.createElement('div');
      box.className = 'fact-box';
      const lbl = document.createElement('span');
      lbl.className = 'fact-label';
      lbl.textContent = f.label;
      const val = document.createElement('span');
      val.className = 'fact-value';
      val.textContent = f.value;
      box.appendChild(lbl);
      box.appendChild(val);
      academicFacts.appendChild(box);
    }

    // Co-curricular & culture answer
    activitiesSection.innerHTML = '';
    if (profile) {
      activitiesSection.appendChild(createActivitiesBlock(profile));
    }

    // Documents
    docsSection.innerHTML = '';
    if (profile?.files) {
      for (const d of [
        { label: t('viewPhoto'), url: profile.files.photoUrl },
        { label: t('viewCnic'), url: profile.files.cnicUrl },
        { label: t('viewDomicile'), url: profile.files.domicileUrl },
      ]) {
        const link = document.createElement('a');
        link.className = 'doc-card';
        link.href = d.url;
        link.target = '_blank';
        link.rel = 'noopener';
        const img = document.createElement('img');
        img.src = d.url;
        img.alt = d.label;
        const caption = document.createElement('span');
        caption.textContent = d.label;
        link.appendChild(img);
        link.appendChild(caption);
        docsSection.appendChild(link);
      }
    }

    nocReviewCard.hidden = !(roleContext.isHost && app.status === 'approved_by_home' && app.noc);
    nocReviewSection.innerHTML = '';
    if (!nocReviewCard.hidden) {
      const status = document.createElement('p');
      status.className = 'badge';
      status.textContent = t(`nocStatus_${app.noc.status}`);
      nocReviewSection.appendChild(status);
      if (app.noc.fileUrl) {
        const file = document.createElement('a');
        file.href = app.noc.fileUrl;
        file.target = '_blank';
        file.rel = 'noopener';
        file.textContent = t('viewNocBtn');
        nocReviewSection.appendChild(file);
      }
      if (app.noc.note) {
        const note = document.createElement('p');
        note.className = 'note-box';
        note.textContent = `${t('nocFocalNoteLabel')}: ${app.noc.note}`;
        nocReviewSection.appendChild(note);
      }
      if (app.noc.status === 'submitted') {
        const noteField = document.createElement('div');
        noteField.className = 'field';
        const label = document.createElement('label');
        label.textContent = t('nocRequestNoteLabel');
        const input = document.createElement('textarea');
        input.maxLength = 300;
        input.placeholder = t('nocRequestNotePlaceholder');
        noteField.appendChild(label);
        noteField.appendChild(input);
        nocReviewSection.appendChild(noteField);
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
        async function review(action) {
          confirm.disabled = true;
          requestNew.disabled = true;
          try {
            await apiFetch(`/api/focal/applications/${app.id}/noc-review`, {
              method: 'POST',
              body: JSON.stringify({ action, note: input.value.trim() }),
            });
            await loadApplication();
          } catch (err) {
            showBanner(decisionMessage, err.message || t('saveErrorGeneric'), false);
            confirm.disabled = false;
            requestNew.disabled = false;
          }
        }
        confirm.addEventListener('click', () => review('confirm'));
        requestNew.addEventListener('click', () => review('request_new'));
        actions.appendChild(confirm);
        actions.appendChild(requestNew);
        nocReviewSection.appendChild(actions);
      }
    }

    // Course breakdown
    coursesSection.innerHTML = '';
    coursesSection.appendChild(renderCourseChips(courseBreakdown.matchedCourses || [], true));
    coursesSection.appendChild(renderCourseChips(courseBreakdown.unmatchedCourses || [], false));

    // Notes
    notesSection.innerHTML = '';
    if (app.hostNote) {
      const n = document.createElement('p');
      n.className = 'note-box';
      n.textContent = `${t('hostNoteLabel')}: ${app.hostNote}`;
      notesSection.appendChild(n);
    }
    if (app.homeNote) {
      const n = document.createElement('p');
      n.className = 'note-box';
      n.textContent = `${t('homeNoteLabel')}: ${app.homeNote}`;
      notesSection.appendChild(n);
    }

    // Decision controls
    decisionArea.innerHTML = '';
    const canHostAct = roleContext.isHost && app.status === 'applied';
    const canHomeAct = roleContext.isHome && app.status === 'accepted_by_host';

    if (!canHostAct && !canHomeAct) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = t('fullAppReadonlyNote');
      decisionArea.appendChild(p);
      return;
    }

    const mode = canHostAct ? 'host' : 'home';
    const field = document.createElement('div');
    field.className = 'field';
    const label = document.createElement('label');
    label.setAttribute('for', 'fullNoteInput');
    label.textContent = t('optionalNoteLabel');
    const input = document.createElement('input');
    input.id = 'fullNoteInput';
    input.type = 'text';
    input.maxLength = 300;
    input.placeholder = t('optionalNotePlaceholder');
    field.appendChild(label);
    field.appendChild(input);
    decisionArea.appendChild(field);

    const actions = document.createElement('div');
    actions.className = 'form-actions';

    const positiveBtn = document.createElement('button');
    positiveBtn.type = 'button';
    positiveBtn.className = 'btn btn-primary';
    positiveBtn.textContent = mode === 'host' ? t('acceptBtn') : t('approveFinalBtn');

    const rejectBtn = document.createElement('button');
    rejectBtn.type = 'button';
    rejectBtn.className = 'btn btn-danger';
    rejectBtn.textContent = t('rejectBtn');

    async function sendDecision(decision) {
      showBanner(decisionMessage, '');
      positiveBtn.disabled = true;
      rejectBtn.disabled = true;
      (decision === 'reject' ? rejectBtn : positiveBtn).textContent = t('workingBtn');

      try {
        const url =
          mode === 'host'
            ? `/api/focal/host-applications/${app.id}/decide`
            : `/api/focal/home-applications/${app.id}/decide`;
        const res = await apiFetch(url, {
          method: 'POST',
          body: JSON.stringify({ decision, note: input.value.trim() }),
        });
        await loadApplication();
        if (mode === 'host') {
          showBanner(decisionMessage, decision === 'accept' ? t('hostAcceptedMsg') : t('hostRejectedMsg'), true);
        } else if (decision === 'approve') {
          showBanner(decisionMessage, t('homeApprovedMsg', { count: res.closedCount ?? 0 }), true);
        } else {
          showBanner(decisionMessage, t('homeRejectedMsg'), true);
        }
      } catch (err) {
        showBanner(decisionMessage, err.message || t('saveErrorGeneric'), false);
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
    decisionArea.appendChild(actions);
  }

  async function loadApplication() {
    const data = await apiFetch(`/api/focal/applications/${appId}`);
    state = data;
    render();
  }

  async function init() {
    if (!appId) {
      showBanner(pageMessage, t('fullAppNotFound'), false);
      return;
    }
    try {
      const [dash, detail] = await Promise.all([
        apiFetch('/api/focal/dashboard'),
        apiFetch(`/api/focal/applications/${appId}`),
      ]);
      currentUser = dash.user;
      state = detail;
      if (currentUser.preferredLang && currentUser.preferredLang !== getLang()) {
        await setLang(currentUser.preferredLang, { syncServer: false });
      }
      render();
    } catch (err) {
      if (err.status === 401) {
        window.location.href = '/login';
      } else {
        showBanner(pageMessage, err.message || t('fullAppNotFound'), false);
      }
    }
  }

  window.addEventListener('cb:langchange', () => {
    if (state) render();
  });

  initStaticText();
  wireLangToggle('langToggle', { syncServer: true });
  wireLogout('logoutBtn');
  init();
})();
