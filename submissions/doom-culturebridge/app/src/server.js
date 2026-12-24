const path = require('node:path');
const express = require('express');
const { PORT, MATCH_THRESHOLD_PERCENT } = require('./config');
const { seedDatabase, getCounts } = require('./db/seed');
const { attachUser, requireApiRole, requirePageRole } = require('./auth/middleware');
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const focalRoutes = require('./routes/focal');
const studentRoutes = require('./routes/student');
const fileRoutes = require('./routes/files');
const { generatePlaceholderBuffers } = require('./db/placeholder-images');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp() {
  seedDatabase();

  const app = express();
  app.disable('x-powered-by');
  // Allow larger JSON body strictly for the one-time document upload endpoint
  app.use('/api/student/application-profile', express.json({ limit: '3mb' }));
  app.use('/api/student/applications/:id/noc', express.json({ limit: '3mb' }));
  app.use(express.json({ limit: '256kb' }));
  app.use(attachUser);

  // Serve only static assets publicly; HTML pages go through role guards below
  app.use('/css', express.static(path.join(PUBLIC_DIR, 'css'), { dotfiles: 'allow' }));
  app.use('/js', express.static(path.join(PUBLIC_DIR, 'js'), { dotfiles: 'allow' }));

  // Public API routes
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      app: 'CultureBridge',
      matchThresholdPercent: MATCH_THRESHOLD_PERCENT,
      counts: getCounts(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/courses', courseRoutes);
  app.use('/api/focal', focalRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/application-profiles', fileRoutes);
  app.get('/demo-sample-noc.png', (req, res) => {
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'attachment; filename="demo-sample-noc.png"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(generatePlaceholderBuffers().noc);
  });
  app.get('/api/me', (req, res) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    res.json({ user: req.user });
  });

  // Role-guarded API summary endpoints (expanded in Features 3-9)
  app.get('/api/student/dashboard', requireApiRole('student'), (req, res) => {
    res.json({
      user: req.user,
      matchThresholdPercent: MATCH_THRESHOLD_PERCENT,
    });
  });

  app.get('/api/focal/dashboard', requireApiRole('focal'), (req, res) => {
    const db = require('./db/connection').getDb();
    const row = db
      .prepare(
        `SELECT un.overview_en, un.overview_ur,
                cg.hostels_en, cg.hostels_ur, cg.culture_en, cg.culture_ur,
                cg.food_en, cg.food_ur, cg.festivals_en, cg.festivals_ur,
                cg.historical_places_en, cg.historical_places_ur,
                cg.famous_food_spots_en, cg.famous_food_spots_ur
         FROM universities un
         LEFT JOIN city_guides cg ON cg.university_id = un.id
         WHERE un.id = ?`
      )
      .get(req.user.university.id);

    res.json({
      user: {
        ...req.user,
        university: {
          ...req.user.university,
          overviewEn: row?.overview_en || '',
          overviewUr: row?.overview_ur || '',
          cityGuide: {
            hostelsEn: row?.hostels_en || '',
            hostelsUr: row?.hostels_ur || '',
            cultureEn: row?.culture_en || '',
            cultureUr: row?.culture_ur || '',
            foodEn: row?.food_en || '',
            foodUr: row?.food_ur || '',
            festivalsEn: row?.festivals_en || '',
            festivalsUr: row?.festivals_ur || '',
            historicalPlacesEn: JSON.parse(row?.historical_places_en || '[]'),
            historicalPlacesUr: JSON.parse(row?.historical_places_ur || '[]'),
            famousFoodSpotsEn: JSON.parse(row?.famous_food_spots_en || '[]'),
            famousFoodSpotsUr: JSON.parse(row?.famous_food_spots_ur || '[]'),
          },
        },
      },
      duties: ['host', 'home'],
    });
  });

  // HTML page routes with server-side role guards
  app.get('/', (req, res) => {
    res.sendFile('index.html', { root: PUBLIC_DIR, dotfiles: 'allow' });
  });

  app.get('/login', (req, res) => {
    if (req.user) {
      return res.redirect(req.user.role === 'focal' ? '/focal/queue' : '/student/overview');
    }
    res.sendFile('login.html', { root: PUBLIC_DIR, dotfiles: 'allow' });
  });

  app.get('/student', requirePageRole('student'), (req, res) => res.redirect('/student/overview'));
  app.get([
    '/student/overview', '/student/application-profile', '/student/courses',
    '/student/matches', '/student/applications', '/student/city-guide',
  ], requirePageRole('student'), (req, res) => {
    res.sendFile('student.html', { root: PUBLIC_DIR, dotfiles: 'allow' });
  });

  app.get('/focal', requirePageRole('focal'), (req, res) => res.redirect('/focal/queue'));
  app.get([
    '/focal/queue', '/focal/home-approvals', '/focal/noc-confirmations',
    '/focal/programs', '/focal/university-overview',
  ], requirePageRole('focal'), (req, res) => {
    res.sendFile('focal.html', { root: PUBLIC_DIR, dotfiles: 'allow' });
  });

  app.get('/focal/application/:id', requirePageRole('focal'), (req, res) => {
    res.sendFile('focal-application.html', { root: PUBLIC_DIR, dotfiles: 'allow' });
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`CultureBridge running offline at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
