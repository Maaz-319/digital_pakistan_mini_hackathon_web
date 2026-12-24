// Pakistan Rise - Shared App Utilities

const PR = {
  // ---------- Formatting ----------
  formatPKR(amount) {
    const n = Number(amount) || 0;
    return 'PKR ' + n.toLocaleString('en-PK');
  },
  formatDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  },
  escape(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },
  initials(name) {
    return String(name || 'U').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  },
  stars(rating) {
    const r = Math.round(Number(rating) || 0);
    return '★'.repeat(r) + '☆'.repeat(5 - r);
  },
  percent(raised, needed) {
    const n = Number(needed) || 0;
    if (!n) return 0;
    return Math.min(100, Math.round((Number(raised) || 0) / n * 100));
  },
  slug(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  },
  uid(prefix) { return uid(prefix); },

  // ---------- Toast ----------
  toast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const t = document.createElement('div');
    t.className = 'toast ' + (type === 'success' ? 'success' : type === 'error' ? 'error' : '');
    t.textContent = message;
    container.appendChild(t);
    setTimeout(() => t.remove(), 3800);
  },

  // ---------- Modal ----------
  openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  },
  closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove('open');
    if (!document.querySelector('.modal.open')) document.body.style.overflow = '';
  },
  closeAllModals() {
    document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
    document.body.style.overflow = '';
  },
  bindModals() {
    document.addEventListener('click', (e) => {
      const closer = e.target.closest('[data-close-modal]');
      if (closer) {
        PR.closeModal(closer.getAttribute('data-close-modal'));
        return;
      }
      if (e.target.classList && e.target.classList.contains('modal')) {
        e.target.classList.remove('open');
        if (!document.querySelector('.modal.open')) document.body.style.overflow = '';
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const open = Array.from(document.querySelectorAll('.modal.open'));
        const last = open[open.length - 1];
        if (last) { last.classList.remove('open'); if (!document.querySelector('.modal.open')) document.body.style.overflow = ''; }
      }
    });
  },

  // ---------- Query params ----------
  getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  },
  setParams(updates) {
    const url = new URL(window.location.href);
    Object.keys(updates).forEach(k => {
      const v = updates[k];
      if (v === null || v === undefined || v === '') url.searchParams.delete(k);
      else url.searchParams.set(k, v);
    });
    window.history.replaceState({}, '', url);
  },

  // ---------- Cart ----------
  getCart() {
    const db = DB.get();
    const user = Auth.currentUser();
    if (!user) {
      try { return JSON.parse(localStorage.getItem('pr_guest_cart') || '[]'); } catch { return []; }
    }
    return (db.cart || []).filter(c => c.userId === user.id);
  },
  _saveCartItems(items) {
    const user = Auth.currentUser();
    if (!user) {
      localStorage.setItem('pr_guest_cart', JSON.stringify(items));
      this.updateCartCount();
      return;
    }
    const db = DB.get();
    const others = (db.cart || []).filter(c => c.userId !== user.id);
    db.cart = others.concat(items.map(i => ({ ...i, userId: user.id })));
    DB.save(db);
    this.updateCartCount();
  },
  addToCart(productId, qty = 1) {
    const items = this.getCart();
    const existing = items.find(i => i.productId === productId);
    if (existing) existing.qty += qty;
    else items.push({ id: uid('cart'), productId, qty });
    this._saveCartItems(items);
    this.toast('Added to cart.', 'success');
  },
  updateCartQty(productId, qty) {
    let items = this.getCart();
    const item = items.find(i => i.productId === productId);
    if (!item) return;
    item.qty = qty;
    if (item.qty <= 0) items = items.filter(i => i.productId !== productId);
    this._saveCartItems(items);
  },
  removeFromCart(productId) {
    const items = this.getCart().filter(i => i.productId !== productId);
    this._saveCartItems(items);
  },
  clearCart() {
    this._saveCartItems([]);
  },
  cartCount() {
    return this.getCart().reduce((sum, i) => sum + (Number(i.qty) || 0), 0);
  },
  updateCartCount() {
    const count = this.cartCount();
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? '' : 'none';
    });
  },

  // ---------- Nav ----------
  initNav() {
    const toggle = document.getElementById('mobile-toggle');
    const menu = document.getElementById('mobile-menu');
    if (toggle && menu) {
      toggle.addEventListener('click', () => {
        menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', menu.classList.contains('open') ? 'true' : 'false');
      });
    }

    // active link
    const current = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('[data-nav]').forEach(a => {
      const href = (a.getAttribute('href') || '').toLowerCase();
      if (href === current) a.classList.add('active');
    });

    this.renderAuthNav();
    this.updateCartCount();
  },

  renderAuthNav() {
    const user = Auth.currentUser();
    const authArea = document.getElementById('nav-auth');
    const mobileAuth = document.getElementById('mobile-auth');
    const cartLink = `<a class="btn btn-outline btn-sm" href="cart.html" aria-label="Cart" style="position:relative;">Cart <span data-cart-count style="display:none;background:var(--green-800);color:#fff;border-radius:10px;padding:1px 7px;font-size:11px;margin-left:4px;">0</span></a>`;
    if (authArea) {
      if (user) {
        authArea.innerHTML = `
          ${cartLink}
          <a class="btn btn-outline btn-sm" href="dashboard.html">Dashboard</a>
          <a class="nav-avatar" href="dashboard.html" title="${PR.escape(user.name)}">${PR.escape(PR.initials(user.name))}</a>
          <button class="btn btn-outline btn-sm" id="logout-btn-nav" type="button">Log Out</button>
        `;
        const btn = document.getElementById('logout-btn-nav');
        if (btn) btn.addEventListener('click', () => { Auth.logout(true); });
      } else {
        authArea.innerHTML = `
          ${cartLink}
          <a class="btn btn-outline btn-sm" href="login.html">Log In</a>
          <a class="btn btn-primary btn-sm" href="signup.html">Sign Up</a>
        `;
      }
    }
    if (mobileAuth) {
      if (user) {
        mobileAuth.innerHTML = `
          <a class="btn btn-outline btn-sm" href="cart.html">Cart (<span data-cart-count>0</span>)</a>
          <a class="btn btn-outline btn-sm" href="dashboard.html">Dashboard</a>
          <button class="btn btn-primary btn-sm" id="logout-btn-mobile" type="button">Log Out</button>
        `;
        const btn = document.getElementById('logout-btn-mobile');
        if (btn) btn.addEventListener('click', () => { Auth.logout(true); });
      } else {
        mobileAuth.innerHTML = `
          <a class="btn btn-outline btn-sm" href="cart.html">Cart (<span data-cart-count>0</span>)</a>
          <a class="btn btn-outline btn-sm" href="login.html">Log In</a>
          <a class="btn btn-primary btn-sm" href="signup.html">Sign Up</a>
        `;
      }
    }
    this.updateCartCount();
  },

  // ---------- Common render helpers ----------
  categoryOptions(items, key) {
    const vals = Array.from(new Set(items.map(i => i[key]).filter(Boolean))).sort();
    return vals.map(v => `<option value="${PR.escape(v)}">${PR.escape(v)}</option>`).join('');
  },

  showEmpty(container, icon, title, text, actionHtml = '') {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-icon">${icon}</div>
        <h3>${PR.escape(title)}</h3>
        <p>${PR.escape(text)}</p>
        ${actionHtml}
      </div>`;
  },

  // ---------- Image fallback ----------
  bindImageFallbacks(root = document) {
    root.querySelectorAll('img[data-fallback]').forEach(img => {
      img.addEventListener('error', function handler() {
        img.removeEventListener('error', handler);
        img.src = img.getAttribute('data-fallback');
      });
    });
  },

  // ---------- Generic form helper ----------
  getFormData(form) {
    const fd = new FormData(form);
    const data = {};
    for (const [key, value] of fd.entries()) {
      if (data[key] !== undefined) {
        if (Array.isArray(data[key])) data[key].push(value);
        else data[key] = [data[key], value];
      } else {
        data[key] = value;
      }
    }
    // handle multi checkboxes not present in entries when none checked? we'll read manually when needed
    return data;
  },

  // ---------- Require role helper ----------
  hasRole(user, role) {
    return !!(user && Array.isArray(user.roles) && user.roles.includes(role));
  }
};

// Global escape for inline handlers in attributes (we avoid inline handlers mostly)
window.PR = PR;

