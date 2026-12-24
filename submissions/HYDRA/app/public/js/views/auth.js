'use strict';

import { api, errorMessage } from '../api.js';
import { icon, alertBox, formError, withBusyButton } from '../ui.js';
import { escapeHtml } from '../utils.js';

export function renderAuth(container, { onAuthenticated, notice = '', serverError = '' }) {
  let mode = 'login';

  container.innerHTML = `<div class="auth-layout">
    <aside class="auth-aside">
      <a class="auth-brand" href="#/">
        <img src="/assets/logo.svg" alt="" width="48" height="48" />
        <span>
          <span class="auth-brand-name">HisaabHub</span>
          <span class="auth-brand-sub">Pakistan Agricultural &amp; Financial Intelligence</span>
        </span>
      </a>
      <div class="auth-hero">
        <span class="hero-flag">
          <span class="pk-flag" aria-hidden="true">
            <svg viewBox="0 0 30 20" focusable="false"><rect width="30" height="20" fill="#01411c"/><rect width="7.5" height="20" fill="#ffffff"/><circle cx="17.5" cy="10" r="4.6" fill="#ffffff"/><circle cx="19" cy="9.3" r="4" fill="#01411c"/><path d="m21.8 7.6.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2Z" fill="#ffffff"/></svg>
          </span>
          <span>Digital Pakistan <span class="flag-divider">|</span> Quaid's Vision, Our Mission</span>
        </span>
        <h1>Financial clarity, from the household to the farm.</h1>
        <p class="auth-hero-sub">Pakistan Agricultural &amp; Financial Intelligence</p>
        <p>One workspace for income, expenses and budgets, and for farms, crops, mandi rates and researched Dehat investment opportunities.</p>
        <p class="urdu">حساب ہب — گھر سے کھیت تک</p>
        <div class="auth-points">
          <div class="auth-point">${icon('shield', 17)}<span>Your financial records are private to your account.</span></div>
          <div class="auth-point">${icon('wheat', 17)}<span>Farm, crop, expense, sale and payment records you control.</span></div>
          <div class="auth-point">${icon('compass', 17)}<span>Mandi prices and opportunities only from documented sources.</span></div>
        </div>
      </div>
      <svg class="auth-scene" viewBox="0 0 720 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <circle cx="590" cy="70" r="34" fill="#f4c430" opacity="0.9"/>
        <circle cx="590" cy="70" r="54" fill="#f4c430" opacity="0.14"/>
        <path d="M0 168c90-46 170-54 262-24 88 29 176 20 300-28 58-22 108-18 158-2v186H0Z" fill="#1c7a3a" opacity="0.55"/>
        <path d="M0 214c110-40 214-44 318-14 104 30 210 24 402-26v126H0Z" fill="#145a2e" opacity="0.9"/>
        <path d="M0 250c108-24 208-24 316-4 110 20 236 16 404-18v72H0Z" fill="#0a341d"/>
        <g stroke="#9bd8a6" stroke-width="2" fill="none" opacity="0.45" stroke-linecap="round">
          <path d="M36 300c12-34 40-56 82-62"/><path d="M92 300c14-30 40-50 78-56"/><path d="M154 300c10-22 32-38 62-42"/>
          <path d="M226 300c12-22 32-36 58-40"/><path d="M300 300c10-18 28-30 52-33"/>
          <path d="M520 300c14-26 38-42 70-46"/><path d="M600 300c10-20 30-32 56-35"/>
        </g>
        <g fill="#f7d45c">
          <path d="M494 238c0-36 4-64 12-92" fill="none" stroke="#f7d45c" stroke-width="3" stroke-linecap="round"/>
          <ellipse cx="494" cy="150" rx="7" ry="14" transform="rotate(-24 494 150)"/>
          <ellipse cx="518" cy="144" rx="7" ry="14" transform="rotate(22 518 144)"/>
          <ellipse cx="493" cy="172" rx="6.4" ry="12" transform="rotate(-24 493 172)"/>
          <ellipse cx="520" cy="168" rx="6.4" ry="12" transform="rotate(22 520 168)"/>
        </g>
      </svg>
      <p class="auth-footnote">Empowering Farmers. Building a Self-Reliant Pakistan. · Pakistan · PKR · Asia/Karachi</p>
    </aside>

    <main class="auth-main" id="main-content" tabindex="-1">
      <div class="auth-card">
        <div class="auth-card-head">
          <h2 id="auth-heading">Welcome back</h2>
          <p id="auth-sub">Sign in to manage your household and farm records.</p>
        </div>
        <div class="card card-pad">
          ${notice ? `<div style="margin-bottom:16px">${alertBox('info', notice)}</div>` : ''}
          ${serverError ? `<div style="margin-bottom:16px">${alertBox('warning', serverError, 'Server unreachable.')}</div>` : ''}
          <form id="auth-form" novalidate>
            <div class="stack-4">
              <div class="field" data-register-only hidden>
                <label for="auth-name">Full name</label>
                <input class="input" id="auth-name" name="displayName" autocomplete="name" placeholder="e.g. Ayesha Khan" maxlength="80" />
              </div>
              <div class="field">
                <label for="auth-email">Email address</label>
                <input class="input" id="auth-email" name="email" type="email" autocomplete="username" placeholder="you@example.com" required />
              </div>
              <div class="field">
                <label for="auth-password">Password</label>
                <input class="input" id="auth-password" name="password" type="password" autocomplete="current-password" placeholder="Your password" required />
                <span class="hint" data-register-only hidden>At least 10 characters, including a letter and a number.</span>
              </div>
              <div class="field" data-register-only hidden>
                <label for="auth-confirm">Confirm password</label>
                <input class="input" id="auth-confirm" name="confirmPassword" type="password" autocomplete="new-password" placeholder="Repeat your password" />
              </div>
              <div data-form-error></div>
              <button class="btn btn-lg btn-block" type="submit" id="auth-submit">Sign in</button>
            </div>
          </form>
          <div class="auth-switch" id="auth-switch">
            New to HisaabHub?
            <button type="button" data-mode-switch>Create an account</button>
          </div>
        </div>
        <p class="auth-legal">
          Your data is stored in HisaabHub's PostgreSQL database. Agricultural prices and
          opportunities are shown only when collected from configured sources.
        </p>
      </div>
    </main>
  </div>`;

  const form = container.querySelector('#auth-form');
  const heading = container.querySelector('#auth-heading');
  const sub = container.querySelector('#auth-sub');
  const submit = container.querySelector('#auth-submit');
  const modeSwitch = container.querySelector('[data-mode-switch]');
  const switchWrap = container.querySelector('#auth-switch');

  function applyMode() {
    const isRegister = mode === 'register';
    heading.textContent = isRegister ? 'Create your account' : 'Welcome back';
    sub.textContent = isRegister
      ? 'Start with your own records. Nothing is pre-filled.'
      : 'Sign in to manage your household and farm records.';
    submit.textContent = isRegister ? 'Create account' : 'Sign in';
    switchWrap.innerHTML = isRegister
      ? `Already have an account? <button type="button" data-mode-switch>Sign in</button>`
      : `New to HisaabHub? <button type="button" data-mode-switch>Create an account</button>`;
    switchWrap.querySelector('[data-mode-switch]').addEventListener('click', () => {
      mode = isRegister ? 'login' : 'register';
      applyMode();
    });
    container.querySelectorAll('[data-register-only]').forEach((node) => {
      node.hidden = !isRegister;
    });
    form.querySelector('#auth-password').setAttribute(
      'autocomplete',
      isRegister ? 'new-password' : 'current-password'
    );
    formError(form, '');
  }

  modeSwitch.addEventListener('click', () => {
    mode = 'register';
    applyMode();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError(form, '');
    const data = {
      email: form.email.value.trim(),
      password: form.password.value,
      displayName: form.displayName ? form.displayName.value.trim() : '',
    };

    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      formError(form, 'Enter a valid email address.');
      form.email.focus();
      return;
    }
    if (!data.password) {
      formError(form, 'Enter your password.');
      form.password.focus();
      return;
    }
    if (mode === 'register') {
      if (!data.displayName) {
        formError(form, 'Enter your name.');
        form.displayName.focus();
        return;
      }
      if (form.confirmPassword.value !== data.password) {
        formError(form, 'Passwords do not match.');
        form.confirmPassword.focus();
        return;
      }
    }

    try {
      await withBusyButton(submit, async () => {
        const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
        const payload = mode === 'register'
          ? data
          : { email: data.email, password: data.password };
        const result = await api.post(path, payload);
        onAuthenticated(result);
      });
    } catch (error) {
      formError(form, errorMessage(error));
    }
  });

  applyMode();
}
