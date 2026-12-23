const { MATCH_THRESHOLD_PERCENT } = require('../config');

function normalizeCode(code) {
  return String(code || '')
    .toUpperCase()
    .replace(/[\s-]+/g, '');
}

function getStudentAcademicState(studentId, db) {
  const student = db
    .prepare(
      `SELECT u.id, u.university_id, un.province, sp.current_semester, ap.cgpa,
              CASE WHEN ap.user_id IS NOT NULL THEN 1 ELSE 0 END AS has_application_profile
       FROM users u
       JOIN universities un ON un.id = u.university_id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN application_profiles ap ON ap.user_id = u.id
       WHERE u.id = ? AND u.role = 'student'`
    )
    .get(studentId);

  if (!student) return null;

  const courses = db
    .prepare(
      `SELECT c.id, c.course_code, c.title_en, c.title_ur, c.credits, c.equivalent_group
       FROM student_courses sc
       JOIN courses c ON c.id = sc.course_id
       WHERE sc.student_id = ?
       ORDER BY c.course_code ASC`
    )
    .all(studentId);

  const hasFinalApproval = Boolean(
    db
      .prepare(
        `SELECT 1 FROM applications
         WHERE student_id = ? AND status = 'approved_by_home'
         LIMIT 1`
      )
      .get(studentId)
  );

  return {
    id: student.id,
    universityId: student.university_id,
    province: student.province,
    semester: student.current_semester ?? null,
    hasApplicationProfile: student.has_application_profile === 1,
    cgpa: student.cgpa === null || student.cgpa === undefined ? null : Number(student.cgpa),
    courses,
    hasFinalApproval,
  };
}

function fetchProgramBundle(programId, db) {
  const program = db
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
        cg.famous_food_spots_ur
      FROM programs p
      JOIN universities un ON un.id = p.host_university_id
      LEFT JOIN city_guides cg ON cg.university_id = un.id
      WHERE p.id = ?`
    )
    .get(programId);

  if (!program) return null;

  const courses = db
    .prepare(
      `SELECT c.id, c.course_code, c.title_en, c.title_ur, c.credits, c.equivalent_group
       FROM program_courses pc
       JOIN courses c ON c.id = pc.course_id
       WHERE pc.program_id = ?
       ORDER BY c.course_code ASC`
    )
    .all(programId);

  return { program, courses };
}

function evaluateCourses(studentCourses, programCourses) {
  const byId = new Map();
  const byCode = new Map();
  const byGroup = new Map();

  for (const pc of programCourses) {
    byId.set(pc.id, pc);
    byCode.set(normalizeCode(pc.course_code), pc);
    if (pc.equivalent_group) {
      if (!byGroup.has(pc.equivalent_group)) {
        byGroup.set(pc.equivalent_group, pc);
      }
    }
  }

  const matched = [];
  const unmatched = [];

  for (const sc of studentCourses) {
    let hit = byId.get(sc.id) || byCode.get(normalizeCode(sc.course_code)) || null;
    let matchType = hit ? 'exact' : null;

    if (!hit && sc.equivalent_group && byGroup.has(sc.equivalent_group)) {
      hit = byGroup.get(sc.equivalent_group);
      matchType = 'equivalent';
    }

    if (hit) {
      matched.push({
        id: sc.id,
        courseCode: sc.course_code,
        titleEn: sc.title_en,
        titleUr: sc.title_ur,
        matchedWithCode: hit.course_code,
        matchedWithTitleEn: hit.title_en,
        matchedWithTitleUr: hit.title_ur,
        matchType,
      });
    } else {
      unmatched.push({
        id: sc.id,
        courseCode: sc.course_code,
        titleEn: sc.title_en,
        titleUr: sc.title_ur,
      });
    }
  }

  const total = studentCourses.length;
  const rawPercent = total > 0 ? (matched.length / total) * 100 : 0;
  const matchPercent = Math.round(rawPercent * 10) / 10;

  return {
    matched,
    unmatched,
    matchedCount: matched.length,
    totalStudentCourses: total,
    rawPercent,
    matchPercent,
  };
}

function formatUniversityAndGuide(row) {
  const readList = (value) => {
    try { return JSON.parse(value || '[]'); } catch { return []; }
  };
  return {
    id: row.host_university_id,
    shortCode: row.university_short_code,
    name: row.university_name,
    nameUr: row.university_name_ur,
    province: row.university_province,
    city: row.university_city,
    cityUr: row.university_city_ur,
    overviewEn: row.university_overview_en,
    overviewUr: row.university_overview_ur,
    cityGuide: {
      hostelsEn: row.hostels_en || '',
      hostelsUr: row.hostels_ur || '',
      cultureEn: row.culture_en || '',
      cultureUr: row.culture_ur || '',
      foodEn: row.food_en || '',
      foodUr: row.food_ur || '',
      festivalsEn: row.festivals_en || '',
      festivalsUr: row.festivals_ur || '',
      historicalPlacesEn: readList(row.historical_places_en),
      historicalPlacesUr: readList(row.historical_places_ur),
      famousFoodSpotsEn: readList(row.famous_food_spots_en),
      famousFoodSpotsUr: readList(row.famous_food_spots_ur),
    },
  };
}

function isDifferentProvince(provinceA, provinceB) {
  return String(provinceA || '').trim().toLowerCase() !== String(provinceB || '').trim().toLowerCase();
}

function evaluateEligibility(studentState, program, programCourses) {
  if (!studentState || !studentState.semester || studentState.courses.length === 0) {
    return { eligible: false, code: 'PROFILE_INCOMPLETE', error: 'Submit your semester and at least one current course first.' };
  }
  if (!program) {
    return { eligible: false, code: 'NOT_FOUND', error: 'Program not found.' };
  }
  if (program.is_active !== 1) {
    return { eligible: false, code: 'INACTIVE_PROGRAM', error: 'This program is no longer active.' };
  }
  if (!isDifferentProvince(studentState.province, program.university_province)) {
    return { eligible: false, code: 'SAME_PROVINCE', error: 'Applications are only allowed for programs in other provinces.' };
  }
  if (program.semester !== studentState.semester) {
    return { eligible: false, code: 'SEMESTER_MISMATCH', error: 'This program does not match your current semester.' };
  }

  const courseEval = evaluateCourses(studentState.courses, programCourses);
  if (courseEval.rawPercent < MATCH_THRESHOLD_PERCENT) {
    return {
      eligible: false,
      code: 'BELOW_THRESHOLD',
      error: `At least ${MATCH_THRESHOLD_PERCENT}% course match is required to apply.`,
      courseEval,
    };
  }

  return { eligible: true, courseEval };
}

function getMatchingProgramsForStudent(studentId, db) {
  const studentState = getStudentAcademicState(studentId, db);
  if (!studentState) return null;

  if (!studentState.semester || studentState.courses.length === 0) {
    return {
      thresholdPercent: MATCH_THRESHOLD_PERCENT,
      profileReady: false,
      hasFinalApproval: studentState.hasFinalApproval,
      matches: [],
    };
  }

  const existingApps = db
    .prepare('SELECT id, program_id, status FROM applications WHERE student_id = ?')
    .all(studentId);
  const appByProgramId = new Map(existingApps.map((a) => [a.program_id, a]));

  const candidateIds = db
    .prepare(
      `SELECT p.id
       FROM programs p
       JOIN universities un ON un.id = p.host_university_id
       WHERE p.is_active = 1
         AND p.semester = ?
         AND lower(trim(un.province)) != lower(trim(?))`
    )
    .all(studentState.semester, studentState.province);

  const matches = [];
  for (const row of candidateIds) {
    const bundle = fetchProgramBundle(row.id, db);
    if (!bundle) continue;

    const evalResult = evaluateEligibility(studentState, bundle.program, bundle.courses);
    if (!evalResult.eligible) continue;

    const existingApp = appByProgramId.get(bundle.program.id) || null;
    const minCgpa =
      bundle.program.min_cgpa === null || bundle.program.min_cgpa === undefined
        ? null
        : Number(bundle.program.min_cgpa);
    const cgpaEligible =
      minCgpa === null || (studentState.cgpa !== null && studentState.cgpa >= minCgpa);

    matches.push({
      id: bundle.program.id,
      titleEn: bundle.program.title_en,
      titleUr: bundle.program.title_ur,
      department: bundle.program.department,
      semester: bundle.program.semester,
      minCgpa,
      cgpaEligible,
      descriptionEn: bundle.program.description_en,
      descriptionUr: bundle.program.description_ur,
      university: formatUniversityAndGuide(bundle.program),
      matchedCount: evalResult.courseEval.matchedCount,
      totalStudentCourses: evalResult.courseEval.totalStudentCourses,
      matchPercent: evalResult.courseEval.matchPercent,
      matchedCourses: evalResult.courseEval.matched,
      unmatchedCourses: evalResult.courseEval.unmatched,
      application: existingApp
        ? { id: existingApp.id, status: existingApp.status }
        : null,
    });
  }

  matches.sort((a, b) => {
    if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
    if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
    return a.titleEn.localeCompare(b.titleEn);
  });

  return {
    thresholdPercent: MATCH_THRESHOLD_PERCENT,
    profileReady: true,
    hasFinalApproval: studentState.hasFinalApproval,
    hasApplicationProfile: studentState.hasApplicationProfile,
    studentCgpa: studentState.cgpa,
    matches,
  };
}

module.exports = {
  normalizeCode,
  getStudentAcademicState,
  fetchProgramBundle,
  evaluateCourses,
  evaluateEligibility,
  formatUniversityAndGuide,
  getMatchingProgramsForStudent,
};
