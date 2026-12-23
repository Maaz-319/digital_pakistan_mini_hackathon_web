const express = require('express');
const { PROVINCES, ACTIVITY_CATEGORIES } = require('../config');
const { getDb } = require('../db/connection');
const { requireApiRole } = require('../auth/middleware');
const {
  getStudentAcademicState,
  fetchProgramBundle,
  evaluateEligibility,
  formatUniversityAndGuide,
  getMatchingProgramsForStudent,
} = require('../services/matching');
const {
  parseImageUpload,
  saveUploadBuffer,
  deleteUploadQuietly,
} = require('../services/uploads');

const router = express.Router();

router.use(requireApiRole('student'));

router.get('/city-guides', (req, res) => {
  const db = getDb();
  const rows = db.prepare(
    `SELECT un.id AS host_university_id,
            un.short_code AS university_short_code, un.name AS university_name,
            un.name_ur AS university_name_ur, un.province AS university_province,
            un.city AS university_city, un.city_ur AS university_city_ur,
            un.overview_en AS university_overview_en, un.overview_ur AS university_overview_ur,
            cg.hostels_en, cg.hostels_ur, cg.culture_en, cg.culture_ur,
            cg.food_en, cg.food_ur, cg.festivals_en, cg.festivals_ur,
            cg.historical_places_en, cg.historical_places_ur,
            cg.famous_food_spots_en, cg.famous_food_spots_ur
     FROM universities un
     LEFT JOIN city_guides cg ON cg.university_id = un.id
     WHERE lower(trim(un.province)) != lower(trim(?))
     ORDER BY un.city, un.name`
  ).all(req.user.university.province);
  res.json({ universities: rows.map(formatUniversityAndGuide) });
});

function readStudentProfile(studentId, db) {
  const profile = db
    .prepare('SELECT current_semester, updated_at FROM student_profiles WHERE user_id = ?')
    .get(studentId);

  const courses = db
    .prepare(
      `SELECT c.id, c.course_code, c.title_en, c.title_ur, c.credits, c.equivalent_group
       FROM student_courses sc
       JOIN courses c ON c.id = sc.course_id
       WHERE sc.student_id = ?
       ORDER BY c.course_code ASC`
    )
    .all(studentId);

  return {
    semester: profile ? profile.current_semester : null,
    updatedAt: profile ? profile.updated_at : null,
    courses: courses.map((c) => ({
      id: c.id,
      courseCode: c.course_code,
      titleEn: c.title_en,
      titleUr: c.title_ur,
      credits: c.credits,
      equivalentGroup: c.equivalent_group,
    })),
    courseIds: courses.map((c) => c.id),
  };
}

function listStudentApplications(studentId, db) {
  const rows = db
    .prepare(
      `SELECT
        a.id,
        a.program_id,
        a.student_semester,
        a.matched_count,
        a.total_student_courses,
        a.match_percent,
        a.status,
        a.host_note,
        a.host_decided_at,
        a.home_note,
        a.home_decided_at,
        a.created_at,
        a.updated_at,
        p.title_en,
        p.title_ur,
        p.department,
        p.semester AS program_semester,
        p.host_university_id,
        un.name AS university_name,
        un.name_ur AS university_name_ur,
        un.short_code AS university_short_code,
        un.province AS university_province,
        un.city AS university_city,
        un.city_ur AS university_city_ur,
        un.overview_en AS university_overview_en,
        un.overview_ur AS university_overview_ur,
        cg.hostels_en,
        cg.hostels_ur,
        cg.culture_en,
        cg.culture_ur,
        cg.food_en,
        cg.food_ur,
        cg.festivals_en,
        cg.festivals_ur,
        cg.historical_places_en,
        cg.historical_places_ur,
        cg.famous_food_spots_en,
        cg.famous_food_spots_ur,
        n.status AS noc_status,
        n.focal_note AS noc_note,
        n.file_name AS noc_file_name
      FROM applications a
      JOIN programs p ON p.id = a.program_id
      JOIN universities un ON un.id = p.host_university_id
      LEFT JOIN city_guides cg ON cg.university_id = un.id
      LEFT JOIN application_nocs n ON n.application_id = a.id
      WHERE a.student_id = ?
      ORDER BY
        CASE a.status
          WHEN 'approved_by_home' THEN 0
          WHEN 'accepted_by_host' THEN 1
          WHEN 'applied' THEN 2
          WHEN 'rejected_by_home' THEN 3
          WHEN 'rejected_by_host' THEN 4
          ELSE 5
        END,
        a.created_at DESC,
        a.id DESC`
    )
    .all(studentId);

  return rows.map((r) => ({
    id: r.id,
    programId: r.program_id,
    programTitleEn: r.title_en,
    programTitleUr: r.title_ur,
    department: r.department,
    semester: r.program_semester,
    studentSemester: r.student_semester,
    matchedCount: r.matched_count,
    totalStudentCourses: r.total_student_courses,
    matchPercent: r.match_percent,
    status: r.status,
    hostNote: r.host_note || '',
    hostDecidedAt: r.host_decided_at || null,
    homeNote: r.home_note || '',
    homeDecidedAt: r.home_decided_at || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    noc: r.noc_status ? {
      status: r.noc_status,
      note: r.noc_note || '',
      fileUrl: r.noc_file_name ? `/api/application-profiles/applications/${r.id}/noc` : null,
    } : null,
    university: formatUniversityAndGuide(r),
  }));
}

router.get('/profile', (req, res) => {
  const db = getDb();
  res.json(readStudentProfile(req.user.id, db));
});

router.put('/profile', (req, res) => {
  const db = getDb();
  const semester = Number(req.body?.semester);
  const rawCourseIds = req.body?.courseIds;

  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    return res.status(400).json({ error: 'Semester must be a whole number from 1 to 8.' });
  }

  if (!Array.isArray(rawCourseIds) || rawCourseIds.length === 0) {
    return res.status(400).json({ error: 'Please select at least one current course.' });
  }

  const courseIds = [];
  const seen = new Set();
  for (const item of rawCourseIds) {
    const id = Number(item);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid course selection.' });
    }
    if (!seen.has(id)) {
      seen.add(id);
      courseIds.push(id);
    }
  }

  const placeholders = courseIds.map(() => '?').join(', ');
  const existing = db
    .prepare(`SELECT id FROM courses WHERE id IN (${placeholders})`)
    .all(...courseIds);

  if (existing.length !== courseIds.length) {
    return res.status(400).json({ error: 'One or more selected courses do not exist.' });
  }

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO student_profiles (user_id, current_semester, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET
         current_semester = excluded.current_semester,
         updated_at = datetime('now')`
    ).run(req.user.id, semester);

    db.prepare('DELETE FROM student_courses WHERE student_id = ?').run(req.user.id);
    const insertCourse = db.prepare(
      'INSERT INTO student_courses (student_id, course_id, semester) VALUES (?, ?, ?)'
    );
    for (const courseId of courseIds) {
      insertCourse.run(req.user.id, courseId, semester);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json(readStudentProfile(req.user.id, db));
});

const MARKS_PATTERN = /^\d{1,5}(?:\s*\/\s*\d{1,5})?$/;

function parseCgpaValue(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { error: 'CGPA is required (0.00 to 4.00).' };
  }
  const str = String(raw).trim();
  if (!/^\d(?:\.\d{1,2})?$/.test(str)) {
    return { error: 'CGPA must be a number from 0.00 to 4.00 (up to 2 decimal places).' };
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0 || num > 4) {
    return { error: 'CGPA must be between 0.00 and 4.00.' };
  }
  return { value: Math.round(num * 100) / 100 };
}

function validateCocurricular(body) {
  const rawActivities = body?.activities === undefined ? [] : body.activities;
  if (!Array.isArray(rawActivities)) {
    return { error: 'Activities must be a list.' };
  }

  const activities = [];
  const seen = new Set();
  for (const item of rawActivities) {
    if (!item || typeof item !== 'object') {
      return { error: 'Invalid activity entry.' };
    }
    const category = typeof item.category === 'string' ? item.category.trim() : '';
    const description = typeof item.description === 'string' ? item.description.trim() : '';

    if (!ACTIVITY_CATEGORIES.includes(category)) {
      return { error: `Invalid activity category: ${category || '(empty)'}.` };
    }
    if (seen.has(category)) {
      return { error: `Duplicate activity category: ${category}.` };
    }
    if (description.length === 0 || description.length > 200) {
      return { error: `Description for "${category}" must be between 1 and 200 characters.` };
    }
    seen.add(category);
    activities.push({ category, description });
  }

  const cultureShare =
    typeof body?.cultureShare === 'string' ? body.cultureShare.trim() : '';
  if (cultureShare.length > 300) {
    return { error: 'Culture sharing answer must be 300 characters or fewer.' };
  }

  return { activities, cultureShare };
}

function readApplicationProfile(studentId, db) {
  const row = db
    .prepare(
      `SELECT user_id, full_name, cgpa, student_roll_number, matric_marks, matric_roll, inter_marks, inter_roll,
              domicile_province, culture_share, cocurricular_submitted_at, submitted_at
       FROM application_profiles
       WHERE user_id = ?`
    )
    .get(studentId);

  if (!row) return null;

  const activities = db
    .prepare(
      `SELECT category, description
       FROM student_activities
       WHERE student_id = ?
       ORDER BY id ASC`
    )
    .all(studentId);

  return {
    studentId: row.user_id,
    fullName: row.full_name,
    cgpa: row.cgpa === null || row.cgpa === undefined ? null : Number(row.cgpa),
    studentRollNumber: row.student_roll_number || '',
    matricMarks: row.matric_marks,
    matricRoll: row.matric_roll,
    interMarks: row.inter_marks,
    interRoll: row.inter_roll,
    domicileProvince: row.domicile_province,
    cultureShare: row.culture_share || '',
    cocurricularSubmitted: Boolean(row.cocurricular_submitted_at),
    activities,
    activityCount: activities.length,
    submittedAt: row.submitted_at,
    files: {
      photoUrl: `/api/application-profiles/${row.user_id}/files/photo`,
      cnicUrl: `/api/application-profiles/${row.user_id}/files/cnic`,
      domicileUrl: `/api/application-profiles/${row.user_id}/files/domicile`,
    },
  };
}

router.get('/application-profile', (req, res) => {
  const db = getDb();
  const profile = readApplicationProfile(req.user.id, db);
  res.json({
    submitted: Boolean(profile),
    provinces: PROVINCES,
    activityCategories: ACTIVITY_CATEGORIES,
    profile,
  });
});

router.post('/application-profile', express.json({ limit: '3mb' }), (req, res) => {
  const db = getDb();
  const already = db
    .prepare('SELECT user_id FROM application_profiles WHERE user_id = ?')
    .get(req.user.id);

  if (already) {
    return res.status(409).json({
      error: 'Your one-time application profile has already been submitted and cannot be modified.',
      code: 'PROFILE_ALREADY_SUBMITTED',
    });
  }

  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const studentRollNumber = typeof req.body?.studentRollNumber === 'string' ? req.body.studentRollNumber.trim() : '';
  const matricMarks = typeof req.body?.matricMarks === 'string' ? req.body.matricMarks.trim() : '';
  const matricRoll = typeof req.body?.matricRoll === 'string' ? req.body.matricRoll.trim() : '';
  const interMarks = typeof req.body?.interMarks === 'string' ? req.body.interMarks.trim() : '';
  const interRoll = typeof req.body?.interRoll === 'string' ? req.body.interRoll.trim() : '';
  const domicileProvince =
    typeof req.body?.domicileProvince === 'string' ? req.body.domicileProvince.trim() : '';

  if (fullName.length < 2 || fullName.length > 100) {
    return res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
  }
  const cgpaCheck = parseCgpaValue(req.body?.cgpa);
  if (cgpaCheck.error) {
    return res.status(400).json({ error: cgpaCheck.error });
  }
  if (studentRollNumber.length < 2 || studentRollNumber.length > 30) {
    return res.status(400).json({ error: 'University roll number must be 2 to 30 characters.' });
  }
  if (!MARKS_PATTERN.test(matricMarks)) {
    return res.status(400).json({ error: 'Matric marks must look like 980 or 980/1100.' });
  }
  if (matricRoll.length < 2 || matricRoll.length > 30) {
    return res.status(400).json({ error: 'Matric roll number must be 2 to 30 characters.' });
  }
  if (!MARKS_PATTERN.test(interMarks)) {
    return res.status(400).json({ error: 'Inter marks must look like 950 or 950/1100.' });
  }
  if (interRoll.length < 2 || interRoll.length > 30) {
    return res.status(400).json({ error: 'Inter roll number must be 2 to 30 characters.' });
  }
  if (!PROVINCES.includes(domicileProvince)) {
    return res.status(400).json({ error: 'Please select a valid domicile province.' });
  }

  const cocurricularCheck = validateCocurricular(req.body);
  if (cocurricularCheck.error) {
    return res.status(400).json({ error: cocurricularCheck.error });
  }

  const photo = parseImageUpload(req.body?.photo, 'Photo');
  if (photo.error) return res.status(400).json({ error: photo.error });

  const cnic = parseImageUpload(req.body?.cnic, 'B-form / CNIC');
  if (cnic.error) return res.status(400).json({ error: cnic.error });

  const domicile = parseImageUpload(req.body?.domicile, 'Domicile certificate');
  if (domicile.error) return res.status(400).json({ error: domicile.error });

  const savedFiles = [];
  try {
    const photoFile = saveUploadBuffer(photo.buffer, photo.ext);
    savedFiles.push(photoFile);
    const cnicFile = saveUploadBuffer(cnic.buffer, cnic.ext);
    savedFiles.push(cnicFile);
    const domicileFile = saveUploadBuffer(domicile.buffer, domicile.ext);
    savedFiles.push(domicileFile);

    db.exec('BEGIN IMMEDIATE');
    db.prepare(
      `INSERT INTO application_profiles (
        user_id, full_name, cgpa, student_roll_number, matric_marks, matric_roll, inter_marks, inter_roll,
        domicile_province, photo_file, photo_mime, cnic_file, cnic_mime, domicile_file, domicile_mime,
        culture_share, cocurricular_submitted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    ).run(
      req.user.id,
      fullName,
      cgpaCheck.value,
      studentRollNumber,
      matricMarks,
      matricRoll,
      interMarks,
      interRoll,
      domicileProvince,
      photoFile,
      photo.mime,
      cnicFile,
      cnic.mime,
      domicileFile,
      domicile.mime,
      cocurricularCheck.cultureShare
    );
    db.prepare('DELETE FROM student_activities WHERE student_id = ?').run(req.user.id);
    const insertActivity = db.prepare(
      'INSERT INTO student_activities (student_id, category, description) VALUES (?, ?, ?)'
    );
    for (const act of cocurricularCheck.activities) {
      insertActivity.run(req.user.id, act.category, act.description);
    }
    db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(fullName, req.user.id);
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore if already rolled back
    }
    for (const f of savedFiles) deleteUploadQuietly(f);
    if (String(err.message).includes('UNIQUE') || String(err.message).includes('PRIMARY')) {
      return res.status(409).json({
        error: 'Your one-time application profile has already been submitted and cannot be modified.',
      });
    }
    throw err;
  }

  res.status(201).json({
    submitted: true,
    profile: readApplicationProfile(req.user.id, db),
  });
});

router.put('/application-profile/student-roll-number', (req, res) => {
  const studentRollNumber = typeof req.body?.studentRollNumber === 'string'
    ? req.body.studentRollNumber.trim()
    : '';
  if (studentRollNumber.length < 2 || studentRollNumber.length > 30) {
    return res.status(400).json({ error: 'University roll number must be 2 to 30 characters.' });
  }

  const db = getDb();
  const existing = db.prepare(
    'SELECT student_roll_number FROM application_profiles WHERE user_id = ?'
  ).get(req.user.id);
  if (!existing) return res.status(404).json({ error: 'Submit your application profile first.' });
  if (String(existing.student_roll_number || '').trim()) {
    return res.status(409).json({ error: 'Your university roll number has already been recorded and cannot be modified.' });
  }

  db.prepare(
    "UPDATE application_profiles SET student_roll_number = ? WHERE user_id = ? AND (student_roll_number IS NULL OR trim(student_roll_number) = '')"
  ).run(studentRollNumber, req.user.id);
  res.json({ submitted: true, profile: readApplicationProfile(req.user.id, db) });
});

// One-time CGPA entry strictly for existing locked profiles that were created before CGPA was added
router.put('/application-profile/cgpa', (req, res) => {
  const cgpaCheck = parseCgpaValue(req.body?.cgpa);
  if (cgpaCheck.error) {
    return res.status(400).json({ error: cgpaCheck.error });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT user_id, cgpa FROM application_profiles WHERE user_id = ?')
    .get(req.user.id);

  if (!existing) {
    return res.status(404).json({ error: 'Submit your application profile first.' });
  }
  if (existing.cgpa !== null && existing.cgpa !== undefined) {
    return res.status(409).json({
      error: 'Your CGPA has already been recorded and cannot be modified.',
      code: 'CGPA_ALREADY_SET',
    });
  }

  db.prepare('UPDATE application_profiles SET cgpa = ? WHERE user_id = ? AND cgpa IS NULL').run(
    cgpaCheck.value,
    req.user.id
  );

  res.json({
    submitted: true,
    profile: readApplicationProfile(req.user.id, db),
  });
});

// One-time co-curricular & culture share entry for existing locked profiles
router.put('/application-profile/cocurricular', (req, res) => {
  const cocurricularCheck = validateCocurricular(req.body);
  if (cocurricularCheck.error) {
    return res.status(400).json({ error: cocurricularCheck.error });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT user_id, cocurricular_submitted_at FROM application_profiles WHERE user_id = ?')
    .get(req.user.id);

  if (!existing) {
    return res.status(404).json({ error: 'Submit your application profile first.' });
  }
  if (existing.cocurricular_submitted_at) {
    return res.status(409).json({
      error: 'Your co-curricular activities have already been submitted and cannot be modified.',
      code: 'COCURRICULAR_ALREADY_SUBMITTED',
    });
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM student_activities WHERE student_id = ?').run(req.user.id);
    const insertActivity = db.prepare(
      'INSERT INTO student_activities (student_id, category, description) VALUES (?, ?, ?)'
    );
    for (const act of cocurricularCheck.activities) {
      insertActivity.run(req.user.id, act.category, act.description);
    }
    db.prepare(
      "UPDATE application_profiles SET culture_share = ?, cocurricular_submitted_at = datetime('now') WHERE user_id = ?"
    ).run(cocurricularCheck.cultureShare, req.user.id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({
    submitted: true,
    profile: readApplicationProfile(req.user.id, db),
  });
});

router.get('/matches', (req, res) => {
  const db = getDb();
  const result = getMatchingProgramsForStudent(req.user.id, db);
  res.json(result);
});

router.get('/applications', (req, res) => {
  const db = getDb();
  const studentState = getStudentAcademicState(req.user.id, db);
  res.json({
    hasFinalApproval: Boolean(studentState?.hasFinalApproval),
    applications: listStudentApplications(req.user.id, db),
  });
});

router.post('/applications', (req, res) => {
  const programId = Number(req.body?.programId);
  if (!Number.isInteger(programId) || programId <= 0) {
    return res.status(400).json({ error: 'Invalid program ID.' });
  }

  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const studentState = getStudentAcademicState(req.user.id, db);
    if (!studentState.hasApplicationProfile) {
      db.exec('ROLLBACK');
      return res.status(400).json({
        error: 'Complete your one-time application profile and document uploads before applying.',
        code: 'APPLICATION_PROFILE_REQUIRED',
      });
    }
    if (studentState.cgpa === null) {
      db.exec('ROLLBACK');
      return res.status(400).json({
        error: 'Enter your CGPA in your application profile before applying.',
        code: 'CGPA_REQUIRED',
      });
    }
    if (studentState.hasFinalApproval) {
      db.exec('ROLLBACK');
      return res.status(409).json({
        error: 'You already have a final approved exchange program and cannot apply again.',
      });
    }

    const bundle = fetchProgramBundle(programId, db);
    if (!bundle) {
      db.exec('ROLLBACK');
      return res.status(404).json({ error: 'Program not found.' });
    }

    const evalResult = evaluateEligibility(studentState, bundle.program, bundle.courses);
    if (!evalResult.eligible) {
      db.exec('ROLLBACK');
      return res.status(400).json({ error: evalResult.error, code: evalResult.code });
    }

    const minCgpa =
      bundle.program.min_cgpa === null || bundle.program.min_cgpa === undefined
        ? null
        : Number(bundle.program.min_cgpa);
    if (minCgpa !== null && studentState.cgpa < minCgpa) {
      db.exec('ROLLBACK');
      return res.status(400).json({
        error: `Not eligible: minimum CGPA ${minCgpa.toFixed(2)}.`,
        code: 'BELOW_MIN_CGPA',
        minCgpa,
      });
    }

    const duplicate = db
      .prepare('SELECT id, status FROM applications WHERE student_id = ? AND program_id = ?')
      .get(req.user.id, programId);

    if (duplicate) {
      db.exec('ROLLBACK');
      return res.status(409).json({
        error: 'You have already applied to this program.',
        code: 'DUPLICATE_APPLICATION',
      });
    }

    const insertRes = db
      .prepare(
        `INSERT INTO applications (
          student_id, program_id, student_semester,
          matched_count, total_student_courses, match_percent, status
        ) VALUES (?, ?, ?, ?, ?, ?, 'applied')`
      )
      .run(
        req.user.id,
        programId,
        studentState.semester,
        evalResult.courseEval.matchedCount,
        evalResult.courseEval.totalStudentCourses,
        evalResult.courseEval.matchPercent
      );

    db.exec('COMMIT');

    res.status(201).json({
      application: {
        id: Number(insertRes.lastInsertRowid),
        programId,
        status: 'applied',
        matchedCount: evalResult.courseEval.matchedCount,
        totalStudentCourses: evalResult.courseEval.totalStudentCourses,
        matchPercent: evalResult.courseEval.matchPercent,
      },
    });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore if already rolled back
    }
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'You have already applied to this program.' });
    }
    throw err;
  }
});

router.post('/applications/:id/noc', (req, res) => {
  const appId = Number(req.params.id);
  if (!Number.isInteger(appId) || appId <= 0) {
    return res.status(400).json({ error: 'Invalid application ID.' });
  }

  const db = getDb();
  const existing = db.prepare(
    `SELECT a.status, n.status AS noc_status, n.file_name
     FROM applications a
     LEFT JOIN application_nocs n ON n.application_id = a.id
     WHERE a.id = ? AND a.student_id = ?`
  ).get(appId, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Application not found.' });
  if (existing.status !== 'approved_by_home') {
    return res.status(409).json({ error: 'A NOC can be uploaded only after final home approval.' });
  }
  if (!existing.noc_status || !['pending', 'changes_requested'].includes(existing.noc_status)) {
    return res.status(409).json({ error: 'A new NOC upload is not available in the current NOC state.' });
  }

  const upload = parseImageUpload(req.body?.noc, 'NOC');
  if (upload.error) return res.status(400).json({ error: upload.error });
  const fileName = saveUploadBuffer(upload.buffer, upload.ext);
  try {
    db.exec('BEGIN IMMEDIATE');
    const current = db.prepare(
      `SELECT n.status, n.file_name FROM applications a
       JOIN application_nocs n ON n.application_id = a.id
       WHERE a.id = ? AND a.student_id = ? AND a.status = 'approved_by_home'`
    ).get(appId, req.user.id);
    if (!current || !['pending', 'changes_requested'].includes(current.status)) {
      db.exec('ROLLBACK');
      deleteUploadQuietly(fileName);
      return res.status(409).json({ error: 'A new NOC upload is not available in the current NOC state.' });
    }
    db.prepare(
      `UPDATE application_nocs
       SET status = 'submitted', file_name = ?, file_mime = ?, focal_note = NULL,
           submitted_at = datetime('now'), reviewed_by = NULL, reviewed_at = NULL,
           updated_at = datetime('now')
       WHERE application_id = ?`
    ).run(fileName, upload.mime, appId);
    db.exec('COMMIT');
    if (current.file_name) deleteUploadQuietly(current.file_name);
    res.json({ status: 'submitted' });
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore if transaction already ended */ }
    deleteUploadQuietly(fileName);
    throw err;
  }
});

module.exports = router;
