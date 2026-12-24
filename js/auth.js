// Pakistan Rise - Auth & Session
const SESSION_KEY = 'pakistan_rise_session';

const Auth = {
  getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || !session.userId) return null;
      const user = DB.getById('users', session.userId);
      if (!user) { this.logout(false); return null; }
      return { userId: user.id, user };
    } catch (e) {
      return null;
    }
  },

  currentUser() {
    const s = this.getSession();
    return s ? s.user : null;
  },

  login(email, password) {
    const db = DB.get();
    const user = (db.users || []).find(u => u.email.toLowerCase() === String(email).toLowerCase().trim());
    if (!user || user.password !== password) {
      return { ok: false, error: 'Invalid email or password. Please try again.' };
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
    return { ok: true, user };
  },

  register(payload) {
    const db = DB.get();
    const email = String(payload.email || '').toLowerCase().trim();
    if (!payload.name || payload.name.trim().length < 2) return { ok: false, error: 'Please enter your full name.' };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
    if (!payload.password || payload.password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
    if (payload.password !== payload.confirmPassword) return { ok: false, error: 'Passwords do not match.' };
    if (!payload.roles || payload.roles.length === 0) return { ok: false, error: 'Please select at least one role.' };
    if (db.users.some(u => u.email.toLowerCase() === email)) return { ok: false, error: 'An account with this email already exists.' };

    const user = {
      id: uid('u'),
      name: payload.name.trim(),
      email,
      password: payload.password,
      roles: payload.roles,
      location: (payload.location || '').trim(),
      neighbourhood: (payload.neighbourhood || '').trim(),
      city: (payload.city || '').trim(),
      bio: (payload.bio || '').trim(),
      phone: (payload.phone || '').trim(),
      skills: [],
      createdAt: Date.now()
    };
    DB.insert('users', user);

    // Auto-create role-specific profiles
    if (user.roles.includes('cook')) {
      const existing = DB.collection('cooks').find(c => c.userId === user.id);
      if (!existing) {
        DB.insert('cooks', {
          id: uid('c'),
          userId: user.id,
          name: user.name,
          kitchenName: user.name + "'s Kitchen",
          neighbourhood: user.neighbourhood || user.location || 'Your Area',
          city: user.city || '',
          specialty: 'Home Cooking',
          bio: user.bio || 'Homemade food prepared with care.',
          image: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1200&q=80&auto=format&fit=crop',
          rating: 5.0,
          reviewsCount: 0,
          pickupAvailable: true,
          deliveryAvailable: false,
          deliveryNote: 'Pickup details shared after order confirmation.',
          createdAt: Date.now()
        });
      }
    }

    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
    return { ok: true, user };
  },

  logout(redirect = true) {
    localStorage.removeItem(SESSION_KEY);
    if (redirect) window.location.href = 'index.html';
  },

  updateProfile(userId, patch) {
    const safe = { ...patch };
    delete safe.id;
    delete safe.password;
    delete safe.email; // keep simple for demo
    const updated = DB.update('users', userId, safe);
    if (updated) {
      // sync cook profile name/location basics
      const db = DB.get();
      const cook = (db.cooks || []).find(c => c.userId === userId);
      if (cook) {
        DB.update('cooks', cook.id, {
          name: updated.name,
          neighbourhood: updated.neighbourhood || cook.neighbourhood,
          city: updated.city || cook.city,
          bio: updated.bio || cook.bio
        });
      }
    }
    return updated;
  },

  requireAuth(redirectTo) {
    const user = this.currentUser();
    if (!user) {
      const target = redirectTo || (window.location.pathname.split('/').pop() + window.location.search);
      window.location.href = 'login.html?redirect=' + encodeURIComponent(target);
      return null;
    }
    return user;
  }
};
