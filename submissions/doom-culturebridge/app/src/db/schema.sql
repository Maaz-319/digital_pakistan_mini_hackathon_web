CREATE TABLE IF NOT EXISTS universities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_ur TEXT NOT NULL,
  short_code TEXT NOT NULL UNIQUE,
  email_domain TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL,
  city TEXT NOT NULL,
  city_ur TEXT NOT NULL,
  overview_en TEXT NOT NULL,
  overview_ur TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS city_guides (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  university_id INTEGER NOT NULL UNIQUE REFERENCES universities(id) ON DELETE CASCADE,
  hostels_en TEXT NOT NULL,
  hostels_ur TEXT NOT NULL,
  culture_en TEXT NOT NULL,
  culture_ur TEXT NOT NULL,
  food_en TEXT NOT NULL,
  food_ur TEXT NOT NULL,
  festivals_en TEXT NOT NULL,
  festivals_ur TEXT NOT NULL,
  historical_places_en TEXT NOT NULL DEFAULT '[]',
  historical_places_ur TEXT NOT NULL DEFAULT '[]',
  famous_food_spots_en TEXT NOT NULL DEFAULT '[]',
  famous_food_spots_ur TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'focal')),
  university_id INTEGER NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
  preferred_lang TEXT NOT NULL DEFAULT 'en' CHECK (preferred_lang IN ('en', 'ur')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  current_semester INTEGER NOT NULL CHECK (current_semester BETWEEN 1 AND 8),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS application_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  cgpa REAL CHECK (cgpa IS NULL OR (cgpa >= 0 AND cgpa <= 4)),
  student_roll_number TEXT,
  matric_marks TEXT NOT NULL,
  matric_roll TEXT NOT NULL,
  inter_marks TEXT NOT NULL,
  inter_roll TEXT NOT NULL,
  domicile_province TEXT NOT NULL,
  photo_file TEXT NOT NULL,
  photo_mime TEXT NOT NULL CHECK (photo_mime IN ('image/jpeg', 'image/png')),
  cnic_file TEXT NOT NULL,
  cnic_mime TEXT NOT NULL CHECK (cnic_mime IN ('image/jpeg', 'image/png')),
  domicile_file TEXT NOT NULL,
  domicile_mime TEXT NOT NULL CHECK (domicile_mime IN ('image/jpeg', 'image/png')),
  culture_share TEXT,
  cocurricular_submitted_at TEXT,
  submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS student_activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN (
    'Sports',
    'Debating',
    'Arts and Crafts',
    'Music',
    'Drama',
    'Literature',
    'Volunteering',
    'Tech Societies',
    'Other'
  )),
  description TEXT NOT NULL,
  UNIQUE (student_id, category)
);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_code TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_ur TEXT NOT NULL,
  credits INTEGER NOT NULL CHECK (credits BETWEEN 1 AND 6),
  equivalent_group TEXT
);

CREATE TABLE IF NOT EXISTS student_courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  UNIQUE (student_id, course_id)
);

CREATE TABLE IF NOT EXISTS programs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  host_university_id INTEGER NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
  title_en TEXT NOT NULL,
  title_ur TEXT NOT NULL,
  department TEXT NOT NULL,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  min_cgpa REAL CHECK (min_cgpa IS NULL OR (min_cgpa >= 0 AND min_cgpa <= 4)),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  description_en TEXT NOT NULL,
  description_ur TEXT NOT NULL,
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS program_courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  UNIQUE (program_id, course_id)
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  student_semester INTEGER NOT NULL CHECK (student_semester BETWEEN 1 AND 8),
  matched_count INTEGER NOT NULL CHECK (matched_count >= 0),
  total_student_courses INTEGER NOT NULL CHECK (total_student_courses > 0),
  match_percent REAL NOT NULL CHECK (match_percent >= 0 AND match_percent <= 100),
  status TEXT NOT NULL DEFAULT 'applied' CHECK (
    status IN (
      'applied',
      'accepted_by_host',
      'approved_by_home',
      'rejected_by_host',
      'rejected_by_home',
      'closed'
    )
  ),
  host_decided_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  host_note TEXT,
  host_decided_at TEXT,
  home_decided_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  home_note TEXT,
  home_decided_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (student_id, program_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_approved_per_student
  ON applications(student_id)
  WHERE status = 'approved_by_home';

CREATE TABLE IF NOT EXISTS application_nocs (
  application_id INTEGER PRIMARY KEY REFERENCES applications(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'submitted', 'changes_requested', 'confirmed')
  ),
  file_name TEXT,
  file_mime TEXT CHECK (file_mime IS NULL OR file_mime IN ('image/jpeg', 'image/png')),
  focal_note TEXT,
  submitted_at TEXT,
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_universities_province
  ON universities(province);

CREATE INDEX IF NOT EXISTS idx_sessions_user
  ON sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_student_courses_student
  ON student_courses(student_id);

CREATE INDEX IF NOT EXISTS idx_programs_lookup
  ON programs(host_university_id, semester, is_active);

CREATE INDEX IF NOT EXISTS idx_program_courses_program
  ON program_courses(program_id);

CREATE INDEX IF NOT EXISTS idx_applications_student_status
  ON applications(student_id, status);

CREATE INDEX IF NOT EXISTS idx_applications_program_status
  ON applications(program_id, status);

CREATE INDEX IF NOT EXISTS idx_student_activities_student
  ON student_activities(student_id);

CREATE INDEX IF NOT EXISTS idx_student_activities_category
  ON student_activities(category);
