const fs = require('node:fs');
const express = require('express');
const { getDb } = require('../db/connection');
const { requireApiAuth } = require('../auth/middleware');
const { resolveUploadPath } = require('../services/uploads');

const router = express.Router();

const KIND_COLUMNS = {
  photo: { file: 'photo_file', mime: 'photo_mime' },
  cnic: { file: 'cnic_file', mime: 'cnic_mime' },
  domicile: { file: 'domicile_file', mime: 'domicile_mime' },
};

router.get('/applications/:applicationId/noc', requireApiAuth, (req, res) => {
  const applicationId = Number(req.params.applicationId);
  if (!Number.isInteger(applicationId) || applicationId <= 0) {
    return res.status(400).json({ error: 'Invalid NOC request.' });
  }
  const db = getDb();
  const row = db.prepare(
    `SELECT a.student_id, su.university_id AS home_university_id,
            p.host_university_id, n.file_name, n.file_mime
     FROM applications a
     JOIN users su ON su.id = a.student_id
     JOIN programs p ON p.id = a.program_id
     JOIN application_nocs n ON n.application_id = a.id
     WHERE a.id = ? AND a.status = 'approved_by_home'`
  ).get(applicationId);
  if (!row || !row.file_name) return res.status(404).json({ error: 'NOC file not found.' });

  const isStudent = req.user.role === 'student' && req.user.id === row.student_id;
  const isHomeFocal = req.user.role === 'focal' && req.user.university.id === row.home_university_id;
  const isHostFocal = req.user.role === 'focal' && req.user.university.id === row.host_university_id;
  if (!isStudent && !isHomeFocal && !isHostFocal) {
    return res.status(403).json({ error: 'Forbidden: you do not have access to this NOC.' });
  }

  const filePath = resolveUploadPath(row.file_name);
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'NOC file not found.' });
  }
  res.setHeader('Content-Type', row.file_mime === 'image/jpeg' ? 'image/jpeg' : 'image/png');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(filePath, { dotfiles: 'allow' });
});

// Strictly authorized document viewer:
// Allowed ONLY for:
//  1) The student themselves
//  2) The student's home focal person
//  3) A host focal person of a university the student has applied to
router.get('/:studentId/files/:kind', requireApiAuth, (req, res) => {
  const studentId = Number(req.params.studentId);
  const kind = req.params.kind;

  if (!Number.isInteger(studentId) || studentId <= 0 || !KIND_COLUMNS[kind]) {
    return res.status(400).json({ error: 'Invalid document request.' });
  }

  const db = getDb();
  const student = db
    .prepare(
      `SELECT u.id, u.university_id,
              ap.photo_file, ap.photo_mime,
              ap.cnic_file, ap.cnic_mime,
              ap.domicile_file, ap.domicile_mime
       FROM users u
       JOIN application_profiles ap ON ap.user_id = u.id
       WHERE u.id = ? AND u.role = 'student'`
    )
    .get(studentId);

  if (!student) {
    return res.status(404).json({ error: 'Document not found.' });
  }

  let allowed = false;
  if (req.user.role === 'student' && req.user.id === student.id) {
    allowed = true;
  } else if (req.user.role === 'focal') {
    if (req.user.university.id === student.university_id) {
      allowed = true;
    } else {
      const appliedToHost = db
        .prepare(
          `SELECT 1
           FROM applications a
           JOIN programs p ON p.id = a.program_id
           WHERE a.student_id = ? AND p.host_university_id = ?
           LIMIT 1`
        )
        .get(student.id, req.user.university.id);
      allowed = Boolean(appliedToHost);
    }
  }

  if (!allowed) {
    return res.status(403).json({ error: 'Forbidden: you do not have access to this document.' });
  }

  const cols = KIND_COLUMNS[kind];
  const filePath = resolveUploadPath(student[cols.file]);
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Document file not found.' });
  }

  const mime = student[cols.mime] === 'image/jpeg' ? 'image/jpeg' : 'image/png';
  res.setHeader('Content-Type', mime);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(filePath, { dotfiles: 'allow' });
});

module.exports = router;
