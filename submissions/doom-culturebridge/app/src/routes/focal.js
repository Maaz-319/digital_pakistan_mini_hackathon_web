const express = require('express');
const { ACTIVITY_CATEGORIES } = require('../config');
const { getDb } = require('../db/connection');
const { requireApiRole } = require('../auth/middleware');
const { evaluateCourses } = require('../services/matching');

const router = express.Router();

router.use(requireApiRole('focal'));

function validateCourseIds(rawCourseIds, db) {
  if (!Array.isArray(rawCourseIds) || rawCourseIds.length === 0) {
    return { error: 'Please select at least one course.' };
  }

  const parsed = [];
  const seen = new Set();
  for (const item of rawCourseIds) {
    const id = Number(item);
    if (!Number.isInteger(id) || id <= 0) {
      return { error: 'Invalid course selection.' };
    }
    if (!seen.has(id)) {
      seen.add(id);
      parsed.push(id);
    }
  }

  const placeholders = parsed.map(() => '?').join(', ');
  const existing = db
    .prepare(`SELECT id FROM courses WHERE id IN (${placeholders})`)
    .all(...parsed);

  if (existing.length !== parsed.length) {
    return { error: 'One or more selected courses do not exist.' };
  }

  return { courseIds: parsed };
}

function validateProgramPayload(body, db) {
  const titleEn = typeof body?.titleEn === 'string' ? body.titleEn.trim() : '';
  const titleUrRaw = typeof body?.titleUr === 'string' ? body.titleUr.trim() : '';
  const department = typeof body?.department === 'string' ? body.department.trim() : '';
  const descriptionEn = typeof body?.descriptionEn === 'string' ? body.descriptionEn.trim() : '';
  const descriptionUrRaw = typeof body?.descriptionUr === 'string' ? body.descriptionUr.trim() : '';
  const semester = Number(body?.semester);
  const isActive = body?.isActive === undefined ? 1 : body.isActive ? 1 : 0;

  let minCgpa = null;
  if (body?.minCgpa !== undefined && body?.minCgpa !== null && String(body.minCgpa).trim() !== '') {
    const cgpaStr = String(body.minCgpa).trim();
    if (!/^\d(?:\.\d{1,2})?$/.test(cgpaStr)) {
      return { error: 'Minimum CGPA must be a number from 0.00 to 4.00.' };
    }
    const parsed = Number(cgpaStr);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 4) {
      return { error: 'Minimum CGPA must be between 0.00 and 4.00.' };
    }
    minCgpa = Math.round(parsed * 100) / 100;
  }

  if (titleEn.length < 3 || titleEn.length > 120) {
    return { error: 'Program title must be between 3 and 120 characters.' };
  }
  if (titleUrRaw.length > 120) {
    return { error: 'Urdu program title must be 120 characters or fewer.' };
  }
  if (department.length < 2 || department.length > 80) {
    return { error: 'Department must be between 2 and 80 characters.' };
  }
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    return { error: 'Semester must be a whole number from 1 to 8.' };
  }
  if (descriptionEn.length > 500 || descriptionUrRaw.length > 500) {
    return { error: 'Description must be 500 characters or fewer.' };
  }

  const courseCheck = validateCourseIds(body?.courseIds, db);
  if (courseCheck.error) {
    return { error: courseCheck.error };
  }

  return {
    data: {
      titleEn,
      titleUr: titleUrRaw || titleEn,
      department,
      semester,
      minCgpa,
      isActive,
      descriptionEn,
      descriptionUr: descriptionUrRaw || descriptionEn,
      courseIds: courseCheck.courseIds,
    },
  };
}

function validateNote(rawNote) {
  if (rawNote === undefined || rawNote === null) return { note: null };
  if (typeof rawNote !== 'string') return { error: 'Note must be text.' };
  const trimmed = rawNote.trim();
  if (trimmed.length > 300) return { error: 'Note must be 300 characters or fewer.' };
  return { note: trimmed || null };
}

function getProgramWithCourses(programId, db) {
  const p = db
    .prepare(
      `SELECT
        p.id,
        p.host_university_id,
        p.title_en,
        p.title_ur,
        p.department,
        p.semester,
        p.min_cgpa,
        p.is_active,
        p.description_en,
        p.description_ur,
        p.created_at,
        p.updated_at,
        (SELECT COUNT(*) FROM applications a WHERE a.program_id = p.id) AS application_count
      FROM programs p
      WHERE p.id = ?`
    )
    .get(programId);

  if (!p) return null;

  const courses = db
    .prepare(
      `SELECT c.id, c.course_code, c.title_en, c.title_ur, c.credits, c.equivalent_group
       FROM program_courses pc
       JOIN courses c ON c.id = pc.course_id
       WHERE pc.program_id = ?
       ORDER BY c.course_code ASC`
    )
    .all(p.id);

  return {
    id: p.id,
    hostUniversityId: p.host_university_id,
    titleEn: p.title_en,
    titleUr: p.title_ur,
    department: p.department,
    semester: p.semester,
    minCgpa: p.min_cgpa === null || p.min_cgpa === undefined ? null : Number(p.min_cgpa),
    isActive: p.is_active === 1,
    descriptionEn: p.description_en,
    descriptionUr: p.description_ur,
    applicationCount: p.application_count,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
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

function mapApplicationRow(r) {
  return {
    id: r.id,
    programId: r.program_id,
    programTitleEn: r.program_title_en,
    programTitleUr: r.program_title_ur,
    department: r.department,
    semester: r.student_semester,
    matchedCount: r.matched_count,
    totalStudentCourses: r.total_student_courses,
    matchPercent: r.match_percent,
    status: r.status,
    hostNote: r.host_note || '',
    hostDecidedAt: r.host_decided_at || null,
    homeNote: r.home_note || '',
    homeDecidedAt: r.home_decided_at || null,
    noc: r.noc_status ? {
      status: r.noc_status,
      note: r.noc_focal_note || '',
      submittedAt: r.noc_submitted_at || null,
      reviewedAt: r.noc_reviewed_at || null,
      fileUrl: r.noc_file_name ? `/api/application-profiles/applications/${r.id}/noc` : null,
    } : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    student: {
      id: r.student_id,
      fullName: r.student_name,
      email: r.student_email,
      university: {
        id: r.home_university_id,
        shortCode: r.home_uni_short_code,
        name: r.home_uni_name,
        nameUr: r.home_uni_name_ur,
        province: r.home_uni_province,
        city: r.home_uni_city,
        cityUr: r.home_uni_city_ur,
      },
    },
    applicationProfile: r.ap_submitted_at
      ? {
          fullName: r.ap_full_name,
          cgpa: r.ap_cgpa === null || r.ap_cgpa === undefined ? null : Number(r.ap_cgpa),
          studentRollNumber: r.ap_student_roll_number || '',
          matricMarks: r.ap_matric_marks,
          matricRoll: r.ap_matric_roll,
          interMarks: r.ap_inter_marks,
          interRoll: r.ap_inter_roll,
          domicileProvince: r.ap_domicile_province,
          cultureShare: r.ap_culture_share || '',
          cocurricularSubmitted: Boolean(r.ap_cocurricular_submitted_at),
          activities: [],
          activityCount: Number(r.ap_activity_count || 0),
          submittedAt: r.ap_submitted_at,
          files: {
            photoUrl: `/api/application-profiles/${r.student_id}/files/photo`,
            cnicUrl: `/api/application-profiles/${r.student_id}/files/cnic`,
            domicileUrl: `/api/application-profiles/${r.student_id}/files/domicile`,
          },
        }
      : null,
    hostUniversity: {
      id: r.host_university_id,
      shortCode: r.host_uni_short_code,
      name: r.host_uni_name,
      nameUr: r.host_uni_name_ur,
      province: r.host_uni_province,
      city: r.host_uni_city,
      cityUr: r.host_uni_city_ur,
    },
  };
}

const APPLICATION_SELECT = `
  SELECT
    a.id,
    a.program_id,
    a.student_id,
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
    p.title_en AS program_title_en,
    p.title_ur AS program_title_ur,
    p.department,
    p.host_university_id,
    hu.short_code AS host_uni_short_code,
    hu.name AS host_uni_name,
    hu.name_ur AS host_uni_name_ur,
    hu.province AS host_uni_province,
    hu.city AS host_uni_city,
    hu.city_ur AS host_uni_city_ur,
    su.full_name AS student_name,
    su.email AS student_email,
    su.university_id AS home_university_id,
    homeu.short_code AS home_uni_short_code,
    homeu.name AS home_uni_name,
    homeu.name_ur AS home_uni_name_ur,
    homeu.province AS home_uni_province,
    homeu.city AS home_uni_city,
    homeu.city_ur AS home_uni_city_ur,
    ap.full_name AS ap_full_name,
    ap.cgpa AS ap_cgpa,
    ap.student_roll_number AS ap_student_roll_number,
    ap.matric_marks AS ap_matric_marks,
    ap.matric_roll AS ap_matric_roll,
    ap.inter_marks AS ap_inter_marks,
    ap.inter_roll AS ap_inter_roll,
    ap.domicile_province AS ap_domicile_province,
    ap.culture_share AS ap_culture_share,
    ap.cocurricular_submitted_at AS ap_cocurricular_submitted_at,
    ap.submitted_at AS ap_submitted_at,
    (SELECT COUNT(*) FROM student_activities sa WHERE sa.student_id = a.student_id) AS ap_activity_count,
    p.min_cgpa AS program_min_cgpa,
    n.status AS noc_status,
    n.file_name AS noc_file_name,
    n.focal_note AS noc_focal_note,
    n.submitted_at AS noc_submitted_at,
    n.reviewed_at AS noc_reviewed_at
  FROM applications a
  JOIN programs p ON p.id = a.program_id
  JOIN universities hu ON hu.id = p.host_university_id
  JOIN users su ON su.id = a.student_id
  JOIN universities homeu ON homeu.id = su.university_id
  LEFT JOIN application_profiles ap ON ap.user_id = su.id
  LEFT JOIN application_nocs n ON n.application_id = a.id
`;

// Feature 3: Manage own university exchange programs
router.get('/programs', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id FROM programs
       WHERE host_university_id = ?
       ORDER BY is_active DESC, semester ASC, title_en ASC`
    )
    .all(req.user.university.id);

  res.json({
    programs: rows.map((r) => getProgramWithCourses(r.id, db)),
  });
});

router.post('/programs', (req, res) => {
  const db = getDb();
  const validated = validateProgramPayload(req.body, db);
  if (validated.error) {
    return res.status(400).json({ error: validated.error });
  }

  const d = validated.data;
  db.exec('BEGIN');
  let programId;
  try {
    const result = db
      .prepare(
        `INSERT INTO programs (
          host_university_id, title_en, title_ur, department, semester, min_cgpa,
          is_active, description_en, description_ur, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.user.university.id,
        d.titleEn,
        d.titleUr,
        d.department,
        d.semester,
        d.minCgpa,
        d.isActive,
        d.descriptionEn,
        d.descriptionUr,
        req.user.id
      );

    programId = Number(result.lastInsertRowid);
    const insertCourse = db.prepare(
      'INSERT INTO program_courses (program_id, course_id) VALUES (?, ?)'
    );
    for (const courseId of d.courseIds) {
      insertCourse.run(programId, courseId);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.status(201).json({
    program: getProgramWithCourses(programId, db),
  });
});

router.put('/programs/:id', (req, res) => {
  const programId = Number(req.params.id);
  if (!Number.isInteger(programId) || programId <= 0) {
    return res.status(400).json({ error: 'Invalid program ID.' });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id, host_university_id FROM programs WHERE id = ?')
    .get(programId);

  if (!existing) {
    return res.status(404).json({ error: 'Program not found.' });
  }
  if (existing.host_university_id !== req.user.university.id) {
    return res.status(403).json({ error: 'You can only edit programs for your own university.' });
  }

  const validated = validateProgramPayload(req.body, db);
  if (validated.error) {
    return res.status(400).json({ error: validated.error });
  }

  const d = validated.data;
  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE programs
       SET title_en = ?, title_ur = ?, department = ?, semester = ?, min_cgpa = ?,
           is_active = ?, description_en = ?, description_ur = ?,
           updated_at = datetime('now')
       WHERE id = ? AND host_university_id = ?`
    ).run(
      d.titleEn,
      d.titleUr,
      d.department,
      d.semester,
      d.minCgpa,
      d.isActive,
      d.descriptionEn,
      d.descriptionUr,
      programId,
      req.user.university.id
    );

    db.prepare('DELETE FROM program_courses WHERE program_id = ?').run(programId);
    const insertCourse = db.prepare(
      'INSERT INTO program_courses (program_id, course_id) VALUES (?, ?)'
    );
    for (const courseId of d.courseIds) {
      insertCourse.run(programId, courseId);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({
    program: getProgramWithCourses(programId, db),
  });
});

function attachActivitiesToApps(apps, db) {
  if (!apps.length) return apps;
  const studentIds = [...new Set(apps.map((a) => a.student.id))];
  const placeholders = studentIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT student_id, category, description
       FROM student_activities
       WHERE student_id IN (${placeholders})
       ORDER BY id ASC`
    )
    .all(...studentIds);

  const byStudent = new Map();
  for (const r of rows) {
    if (!byStudent.has(r.student_id)) byStudent.set(r.student_id, []);
    byStudent.get(r.student_id).push({ category: r.category, description: r.description });
  }

  for (const app of apps) {
    if (app.applicationProfile) {
      const list = byStudent.get(app.student.id) || [];
      app.applicationProfile.activities = list;
      app.applicationProfile.activityCount = list.length;
    }
  }
  return apps;
}

// Full application detail page API (host OR home focal person of this application ONLY)
router.get('/applications/:id', (req, res) => {
  const appId = Number(req.params.id);
  if (!Number.isInteger(appId) || appId <= 0) {
    return res.status(400).json({ error: 'Invalid application ID.' });
  }

  const db = getDb();
  const row = db.prepare(`${APPLICATION_SELECT} WHERE a.id = ?`).get(appId);
  if (!row) {
    return res.status(404).json({ error: 'Application not found.' });
  }

  const isHost = row.host_university_id === req.user.university.id;
  const isHome = row.home_university_id === req.user.university.id;
  if (!isHost && !isHome) {
    return res.status(403).json({
      error: 'Forbidden: you can only view applications for your own university.',
    });
  }

  const mapped = mapApplicationRow(row);
  mapped.minCgpa =
    row.program_min_cgpa === null || row.program_min_cgpa === undefined
      ? null
      : Number(row.program_min_cgpa);
  attachActivitiesToApps([mapped], db);

  const studentCourses = db
    .prepare(
      `SELECT c.id, c.course_code, c.title_en, c.title_ur, c.credits, c.equivalent_group
       FROM student_courses sc
       JOIN courses c ON c.id = sc.course_id
       WHERE sc.student_id = ?
       ORDER BY c.course_code ASC`
    )
    .all(row.student_id);

  const programCourses = db
    .prepare(
      `SELECT c.id, c.course_code, c.title_en, c.title_ur, c.credits, c.equivalent_group
       FROM program_courses pc
       JOIN courses c ON c.id = pc.course_id
       WHERE pc.program_id = ?
       ORDER BY c.course_code ASC`
    )
    .all(row.program_id);

  const courseBreakdown = evaluateCourses(studentCourses, programCourses);

  res.json({
    application: mapped,
    roleContext: { isHost, isHome },
    courseBreakdown: {
      matchedCourses: courseBreakdown.matched,
      unmatchedCourses: courseBreakdown.unmatched,
    },
  });
});

router.post('/applications/:id/noc-review', (req, res) => {
  const appId = Number(req.params.id);
  const action = req.body?.action;
  if (!Number.isInteger(appId) || appId <= 0) {
    return res.status(400).json({ error: 'Invalid application ID.' });
  }
  if (action !== 'confirm' && action !== 'request_new') {
    return res.status(400).json({ error: 'Invalid NOC action.' });
  }

  const noteCheck = validateNote(req.body?.note);
  if (noteCheck.error) return res.status(400).json({ error: noteCheck.error });
  if (action === 'request_new' && !noteCheck.note) {
    return res.status(400).json({ error: 'A note is required when requesting a new NOC upload.' });
  }

  const db = getDb();
  const existing = db.prepare(
    `SELECT a.status, p.host_university_id, n.status AS noc_status
     FROM applications a
     JOIN programs p ON p.id = a.program_id
     LEFT JOIN application_nocs n ON n.application_id = a.id
     WHERE a.id = ?`
  ).get(appId);
  if (!existing) return res.status(404).json({ error: 'Application not found.' });
  if (existing.host_university_id !== req.user.university.id) {
    return res.status(403).json({ error: 'Only this application’s host focal person can review its NOC.' });
  }
  if (existing.status !== 'approved_by_home') {
    return res.status(409).json({ error: 'NOC review is available only after final home approval.' });
  }
  if (action === 'confirm' && existing.noc_status !== 'submitted') {
    return res.status(409).json({ error: 'Only a submitted NOC can be confirmed.' });
  }
  if (action === 'request_new' && existing.noc_status !== 'submitted') {
    return res.status(409).json({ error: 'A new upload can be requested only for a submitted NOC.' });
  }

  const nextStatus = action === 'confirm' ? 'confirmed' : 'changes_requested';
  const updated = db.prepare(
    `UPDATE application_nocs
     SET status = ?, focal_note = ?, reviewed_by = ?, reviewed_at = datetime('now'), updated_at = datetime('now')
     WHERE application_id = ? AND status = 'submitted'`
  ).run(nextStatus, noteCheck.note, req.user.id, appId);
  if (updated.changes !== 1) {
    return res.status(409).json({ error: 'The NOC has already been reviewed.' });
  }
  res.json({ status: nextStatus });
});

// Feature 7: Host focal person queue (incoming applications to own university)
router.get('/host-applications', (req, res) => {
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'default';
  const activity = typeof req.query.activity === 'string' ? req.query.activity.trim() : '';

  const ALLOWED_SORTS = {
    default: `
      CASE a.status
        WHEN 'applied' THEN 0
        WHEN 'accepted_by_host' THEN 1
        WHEN 'approved_by_home' THEN 2
        WHEN 'rejected_by_host' THEN 3
        WHEN 'rejected_by_home' THEN 4
        ELSE 5
      END,
      a.created_at DESC,
      a.id DESC`,
    cgpa_desc: `
      CASE WHEN ap.cgpa IS NULL THEN 1 ELSE 0 END ASC,
      ap.cgpa DESC,
      ap_activity_count DESC,
      a.id DESC`,
    activities_desc: `
      ap_activity_count DESC,
      CASE WHEN ap.cgpa IS NULL THEN 1 ELSE 0 END ASC,
      ap.cgpa DESC,
      a.id DESC`,
  };

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_SORTS, sort)) {
    return res.status(400).json({ error: 'Invalid sort option.' });
  }
  if (activity && !ACTIVITY_CATEGORIES.includes(activity)) {
    return res.status(400).json({ error: 'Invalid activity filter.' });
  }

  const db = getDb();
  const params = [req.user.university.id];
  let filterSql = '';
  if (activity) {
    filterSql = `AND EXISTS (
      SELECT 1 FROM student_activities saf
      WHERE saf.student_id = a.student_id AND saf.category = ?
    )`;
    params.push(activity);
  }

  const rows = db
    .prepare(
      `${APPLICATION_SELECT}
       WHERE p.host_university_id = ?
       ${filterSql}
       ORDER BY ${ALLOWED_SORTS[sort]}`
    )
    .all(...params);

  const applications = attachActivitiesToApps(rows.map(mapApplicationRow), db);
  res.json({
    applications,
    activityCategories: ACTIVITY_CATEGORIES,
  });
});

router.post('/host-applications/:id/decide', (req, res) => {
  const appId = Number(req.params.id);
  if (!Number.isInteger(appId) || appId <= 0) {
    return res.status(400).json({ error: 'Invalid application ID.' });
  }

  const decision = req.body?.decision;
  if (decision !== 'accept' && decision !== 'reject') {
    return res.status(400).json({ error: 'Decision must be "accept" or "reject".' });
  }

  const noteCheck = validateNote(req.body?.note);
  if (noteCheck.error) {
    return res.status(400).json({ error: noteCheck.error });
  }

  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db
      .prepare(
        `SELECT a.id, a.status, p.host_university_id
         FROM applications a
         JOIN programs p ON p.id = a.program_id
         WHERE a.id = ?`
      )
      .get(appId);

    if (!existing) {
      db.exec('ROLLBACK');
      return res.status(404).json({ error: 'Application not found.' });
    }
    if (existing.host_university_id !== req.user.university.id) {
      db.exec('ROLLBACK');
      return res.status(403).json({
        error: 'You can only review incoming applications for your own university.',
      });
    }
    if (existing.status !== 'applied') {
      db.exec('ROLLBACK');
      return res.status(409).json({
        error: 'Only applications with status "Applied" can be accepted or rejected by the host.',
      });
    }

    const nextStatus = decision === 'accept' ? 'accepted_by_host' : 'rejected_by_host';
    db.prepare(
      `UPDATE applications
       SET status = ?,
           host_decided_by = ?,
           host_note = ?,
           host_decided_at = datetime('now'),
           updated_at = datetime('now')
       WHERE id = ? AND status = 'applied'`
    ).run(nextStatus, req.user.id, noteCheck.note, appId);

    const updated = db.prepare(`${APPLICATION_SELECT} WHERE a.id = ?`).get(appId);
    db.exec('COMMIT');

    res.json({ application: mapApplicationRow(updated) });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore if already rolled back
    }
    throw err;
  }
});

// Feature 8: Home focal person queue (host-accepted outgoing applications from own students)
router.get('/home-applications', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `${APPLICATION_SELECT}
       WHERE su.university_id = ?
         AND a.status IN ('accepted_by_host', 'approved_by_home', 'rejected_by_home', 'closed')
       ORDER BY
         CASE a.status
           WHEN 'accepted_by_host' THEN 0
           WHEN 'approved_by_home' THEN 1
           WHEN 'rejected_by_home' THEN 2
           ELSE 3
         END,
         a.updated_at DESC,
         a.id DESC`
    )
    .all(req.user.university.id);

  res.json({ applications: attachActivitiesToApps(rows.map(mapApplicationRow), db) });
});

router.post('/home-applications/:id/decide', (req, res) => {
  const appId = Number(req.params.id);
  if (!Number.isInteger(appId) || appId <= 0) {
    return res.status(400).json({ error: 'Invalid application ID.' });
  }

  const decision = req.body?.decision;
  if (decision !== 'approve' && decision !== 'reject') {
    return res.status(400).json({ error: 'Decision must be "approve" or "reject".' });
  }

  const noteCheck = validateNote(req.body?.note);
  if (noteCheck.error) {
    return res.status(400).json({ error: noteCheck.error });
  }

  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db
      .prepare(
        `SELECT a.id, a.student_id, a.status, su.university_id AS student_university_id
         FROM applications a
         JOIN users su ON su.id = a.student_id
         WHERE a.id = ?`
      )
      .get(appId);

    if (!existing) {
      db.exec('ROLLBACK');
      return res.status(404).json({ error: 'Application not found.' });
    }
    if (existing.student_university_id !== req.user.university.id) {
      db.exec('ROLLBACK');
      return res.status(403).json({
        error: 'You can only give final approval or rejection for students from your own university.',
      });
    }
    if (existing.status !== 'accepted_by_host') {
      db.exec('ROLLBACK');
      return res.status(409).json({
        error: 'Only host-accepted applications can receive a home university decision.',
      });
    }

    let closedCount = 0;

    if (decision === 'approve') {
      const alreadyApproved = db
        .prepare(
          `SELECT id FROM applications
           WHERE student_id = ? AND status = 'approved_by_home'
           LIMIT 1`
        )
        .get(existing.student_id);

      if (alreadyApproved) {
        db.exec('ROLLBACK');
        return res.status(409).json({
          error: 'This student already has a final approved application.',
        });
      }

      db.prepare(
        `UPDATE applications
         SET status = 'approved_by_home',
             home_decided_by = ?,
             home_note = ?,
             home_decided_at = datetime('now'),
             updated_at = datetime('now')
         WHERE id = ? AND status = 'accepted_by_host'`
      ).run(req.user.id, noteCheck.note, appId);

      db.prepare(
        "INSERT OR IGNORE INTO application_nocs (application_id, status) VALUES (?, 'pending')"
      ).run(appId);

      const closeResult = db
        .prepare(
          `UPDATE applications
           SET status = 'closed',
               updated_at = datetime('now')
           WHERE student_id = ?
             AND id != ?
             AND status IN ('applied', 'accepted_by_host')`
        )
        .run(existing.student_id, appId);

      closedCount = Number(closeResult.changes || 0);
    } else {
      db.prepare(
        `UPDATE applications
         SET status = 'rejected_by_home',
             home_decided_by = ?,
             home_note = ?,
             home_decided_at = datetime('now'),
             updated_at = datetime('now')
         WHERE id = ? AND status = 'accepted_by_host'`
      ).run(req.user.id, noteCheck.note, appId);
    }

    const updated = db.prepare(`${APPLICATION_SELECT} WHERE a.id = ?`).get(appId);
    db.exec('COMMIT');

    res.json({
      application: mapApplicationRow(updated),
      closedCount,
    });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore if already rolled back
    }
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({
        error: 'This student already has a final approved application.',
      });
    }
    throw err;
  }
});

module.exports = router;
