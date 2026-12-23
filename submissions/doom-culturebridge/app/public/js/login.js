(function () {
  const { apiFetch, wireLangToggle, initStaticText, t, localized, formatProvince } = window.CB;

  const tabSignIn = document.getElementById('tabSignIn');
  const tabSignUp = document.getElementById('tabSignUp');
  const authHeading = document.getElementById('authHeading');
  const authSubtitle = document.getElementById('authSubtitle');
  const form = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const submitBtn = document.getElementById('submitBtn');
  const signupName = document.getElementById('signupName');
  const signupUniversity = document.getElementById('signupUniversity');
  const signupEmail = document.getElementById('signupEmail');
  const signupPassword = document.getElementById('signupPassword');
  const signupSubmitBtn = document.getElementById('signupSubmitBtn');
  const domainHint = document.getElementById('domainHint');
  const errorBox = document.getElementById('loginError');
  const demoContainer = document.getElementById('demoAccounts');

  let mode = 'signin';
  let cachedAccounts = [];
  let cachedUniversities = [];

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = !message;
  }

  function setMode(nextMode) {
    mode = nextMode;
    const isSignUp = mode === 'signup';
    tabSignIn.classList.toggle('active', !isSignUp);
    tabSignIn.setAttribute('aria-selected', String(!isSignUp));
    tabSignUp.classList.toggle('active', isSignUp);
    tabSignUp.setAttribute('aria-selected', String(isSignUp));
    form.hidden = isSignUp;
    signupForm.hidden = !isSignUp;
    authHeading.textContent = isSignUp ? t('signupTitle') : t('loginTitle');
    authSubtitle.textContent = isSignUp ? t('signupSubtitle') : t('loginSubtitle');
    showError('');
  }

  function updateDomainHint() {
    const selectedId = Number(signupUniversity.value);
    const uni = cachedUniversities.find((u) => u.id === selectedId);
    if (!uni || !uni.emailDomain) {
      domainHint.textContent = '';
      return;
    }
    domainHint.textContent = t('domainHint', { domain: uni.emailDomain });
    signupEmail.placeholder = `student@${uni.emailDomain}`;
  }

  function renderUniversities() {
    const prevValue = signupUniversity.value;
    signupUniversity.innerHTML = '';
    for (const u of cachedUniversities) {
      const opt = document.createElement('option');
      opt.value = String(u.id);
      opt.textContent = `${localized(u.name, u.nameUr)} (${formatProvince(u.province)})`;
      if (prevValue && String(u.id) === prevValue) opt.selected = true;
      signupUniversity.appendChild(opt);
    }
    updateDomainHint();
  }

  async function performLogin(email, password) {
    showError('');
    submitBtn.disabled = true;
    submitBtn.textContent = t('signingIn');

    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      window.location.href = data.redirectTo || '/';
    } catch (err) {
      if (err.status === 401 || err.status === 400) {
        showError(t('loginErrorInvalid'));
      } else {
        showError(t('loginErrorNetwork'));
      }
      submitBtn.disabled = false;
      submitBtn.textContent = t('signInBtn');
    }
  }

  function buildDemoButton(account) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'demo-btn';

    const main = document.createElement('span');
    main.className = 'demo-btn-main';

    const nameEl = document.createElement('span');
    nameEl.className = 'demo-btn-name';
    nameEl.textContent = account.fullName;

    const subEl = document.createElement('span');
    subEl.className = 'demo-btn-sub';
    const uniName = localized(account.university.shortCode, account.university.nameUr);
    subEl.textContent = `${uniName} • ${formatProvince(account.university.province)}`;

    main.appendChild(nameEl);
    main.appendChild(subEl);

    const badge = document.createElement('span');
    badge.className = 'badge' + (account.role === 'focal' ? ' accent' : '');
    badge.textContent = account.role === 'focal' ? t('roleFocal') : t('roleStudent');

    btn.appendChild(main);
    btn.appendChild(badge);

    btn.addEventListener('click', () => {
      emailInput.value = account.email;
      passwordInput.value = 'password123';
      performLogin(account.email, 'password123');
    });

    return btn;
  }

  function renderDemoAccounts() {
    demoContainer.innerHTML = '';
    if (!cachedAccounts.length) return;

    const students = cachedAccounts.filter((a) => a.role === 'student');
    const focals = cachedAccounts.filter((a) => a.role === 'focal');

    const groups = [
      { labelKey: 'demoStudents', items: students },
      { labelKey: 'demoFocalPersons', items: focals },
    ];

    for (const group of groups) {
      if (!group.items.length) continue;
      const heading = document.createElement('p');
      heading.className = 'demo-group-label';
      heading.textContent = t(group.labelKey);
      demoContainer.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = 'demo-grid';
      for (const acc of group.items) {
        grid.appendChild(buildDemoButton(acc));
      }
      demoContainer.appendChild(grid);
    }
  }

  async function loadInitialData() {
    try {
      const [demoRes, uniRes] = await Promise.all([
        apiFetch('/api/auth/demo-accounts'),
        apiFetch('/api/auth/universities'),
      ]);
      cachedAccounts = demoRes.accounts || [];
      cachedUniversities = uniRes.universities || [];
      renderDemoAccounts();
      renderUniversities();
    } catch {
      demoContainer.innerHTML = '';
    }
  }

  tabSignIn.addEventListener('click', () => setMode('signin'));
  tabSignUp.addEventListener('click', () => setMode('signup'));
  signupUniversity.addEventListener('change', updateDomainHint);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    performLogin(emailInput.value.trim(), passwordInput.value);
  });

  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError('');
    signupSubmitBtn.disabled = true;
    signupSubmitBtn.textContent = t('creatingAccount');

    try {
      const data = await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          fullName: signupName.value.trim(),
          universityId: Number(signupUniversity.value),
          email: signupEmail.value.trim(),
          password: signupPassword.value,
        }),
      });
      window.location.href = data.redirectTo || '/student';
    } catch (err) {
      showError(err.message || t('signupErrorGeneric'));
      signupSubmitBtn.disabled = false;
      signupSubmitBtn.textContent = t('createAccountBtn');
    }
  });

  window.addEventListener('cb:langchange', () => {
    setMode(mode);
    renderUniversities();
    renderDemoAccounts();
  });

  initStaticText();
  wireLangToggle('langToggle', { syncServer: false });
  loadInitialData();
})();
