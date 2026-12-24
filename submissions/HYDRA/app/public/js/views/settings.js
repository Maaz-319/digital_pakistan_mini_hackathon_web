'use strict';

import { api, errorMessage } from '../api.js';
import { store } from '../store.js';
import { alertBox, badge, formError, icon, toast, withBusyButton } from '../ui.js';
import { escapeHtml, formatDateTime, fromForm, initials, titleCase } from '../utils.js';

export async function render(root) {
  const [profile, meta] = await Promise.all([
    api.get('/api/settings/profile'),
    api.get('/api/meta'),
  ]);

  root.innerHTML = `<div class="page-head">
      <div>
        <div class="page-kicker">Account</div>
        <h1>Settings</h1>
        <p>Your profile, password, data export and session security.</p>
      </div>
    </div>
    <div class="grid-2" style="align-items:start">
      <div class="stack-4">
        <section class="card">
          <div class="card-head"><h2>Profile</h2></div>
          <form class="card-body stack-4" id="profile-form">
            <div class="field"><label for="profile-name">Display name</label><input class="input" id="profile-name" name="displayName" maxlength="80" value="${escapeHtml(profile.displayName)}" required /></div>
            <div class="field"><label for="profile-email">Email</label><input class="input" id="profile-email" value="${escapeHtml(profile.email)}" disabled /><span class="hint">Email changes are not available in this version.</span></div>
            <div class="row row-between">
              <span class="small muted">Role: ${badge(titleCase(profile.role), profile.role === 'admin' ? 'gold' : 'neutral')}</span>
              <button class="btn btn-sm" type="submit">Save profile</button>
            </div>
            <div data-form-error></div>
          </form>
        </section>

        <section class="card">
          <div class="card-head"><h2>Change password</h2></div>
          <form class="card-body stack-4" id="password-form">
            <div class="field"><label for="pw-current">Current password</label><input class="input" id="pw-current" name="currentPassword" type="password" autocomplete="current-password" required /></div>
            <div class="field"><label for="pw-new">New password</label><input class="input" id="pw-new" name="newPassword" type="password" autocomplete="new-password" required /><span class="hint">At least 10 characters, including a letter and a number.</span></div>
            <div class="field"><label for="pw-confirm">Confirm new password</label><input class="input" id="pw-confirm" name="confirmPassword" type="password" autocomplete="new-password" required /></div>
            <div class="row row-between">
              <span class="small muted">${icon('lock', 14)} Changing your password signs out other sessions.</span>
              <button class="btn btn-sm" type="submit">Update password</button>
            </div>
            <div data-form-error></div>
          </form>
        </section>
      </div>

      <div class="stack-4">
        <section class="card">
          <div class="card-head"><h2>Your data</h2></div>
          <div class="card-body stack-4">
            <p class="small muted">Download every record owned by your account: transactions, budgets, goals, farms, land, crops, expenses, sales and payments. The export never includes other users' data.</p>
            <button class="btn btn-secondary" type="button" id="export-data">${icon('download', 15)} Export my data (JSON)</button>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><h2>About &amp; access</h2></div>
          <div class="card-body">
            <dl class="definition-list">
              <dt>Application</dt><dd>${escapeHtml(meta.name)} ${escapeHtml(meta.version)}</dd>
              <dt>Timezone</dt><dd>${escapeHtml(meta.timezone)}</dd>
              <dt>Account created</dt><dd>${escapeHtml(formatDateTime(profile.createdAt))}</dd>
              <dt>Last sign-in</dt><dd>${profile.lastLoginAt ? escapeHtml(formatDateTime(profile.lastLoginAt)) : 'This is your first session'}</dd>
              <dt>Session</dt><dd>HttpOnly cookie · CSRF-protected requests</dd>
            </dl>
            ${profile.role === 'admin'
              ? `<a class="btn btn-secondary btn-sm" style="margin-top:16px" href="#/system">${icon('activity', 14)} Open System Status</a>`
              : ''}
          </div>
        </section>

        <section class="card card-tint">
          <div class="card-body stack-2">
            <h3 class="small">Privacy</h3>
            <p class="tiny muted">Financial and farm records are scoped to your user account by the API and database relationships. API keys live only in the server environment, never in the browser.</p>
          </div>
        </section>
      </div>
    </div>`;

  const profileForm = root.querySelector('#profile-form');
  profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError(profileForm, '');
    const button = profileForm.querySelector('button[type="submit"]');
    try {
      await withBusyButton(button, async () => {
        const data = fromForm(profileForm);
        const updated = await api.patch('/api/settings/profile', { displayName: data.displayName });
        store.user.displayName = updated.displayName;
        toast('Profile saved.', 'success');
        const nameEl = document.querySelector('.user-menu-name');
        if (nameEl) nameEl.textContent = updated.displayName;
        const avatarEl = document.querySelector('.user-menu-button .avatar');
        if (avatarEl) avatarEl.textContent = initials(updated.displayName);
        const menuNameEl = document.querySelector('.user-dropdown-head .name');
        if (menuNameEl) menuNameEl.textContent = updated.displayName;
      });
    } catch (error) {
      formError(profileForm, errorMessage(error));
    }
  });

  const passwordForm = root.querySelector('#password-form');
  passwordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError(passwordForm, '');
    const data = fromForm(passwordForm);
    if (data.newPassword !== data.confirmPassword) {
      formError(passwordForm, 'The new passwords do not match.');
      return;
    }
    const button = passwordForm.querySelector('button[type="submit"]');
    try {
      await withBusyButton(button, async () => {
        await api.post('/api/auth/change-password', {
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        });
        passwordForm.reset();
        toast('Password updated. Other sessions were signed out.', 'success');
      });
    } catch (error) {
      formError(passwordForm, errorMessage(error));
    }
  });

  root.querySelector('#export-data').addEventListener('click', async () => {
    try {
      const data = await api.get('/api/settings/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `hisaabhub-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast('Export downloaded.', 'success');
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  });
}
