'use strict';

export const store = {
  user: null,
  csrfToken: null,
  meta: null,
  geography: {
    provinces: null,
    districts: new Map(),
    tehsils: new Map(),
  },
};

export function setSession(user, csrfToken) {
  store.user = user;
  store.csrfToken = csrfToken;
}

export function clearSession() {
  store.user = null;
  store.csrfToken = null;
  store.geography.provinces = null;
  store.geography.districts.clear();
  store.geography.tehsils.clear();
}

export function isAdmin() {
  return store.user?.role === 'admin';
}
