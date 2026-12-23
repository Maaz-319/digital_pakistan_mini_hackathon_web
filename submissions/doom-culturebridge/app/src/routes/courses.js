const express = require('express');
const { getDb } = require('../db/connection');
const { requireApiAuth } = require('../auth/middleware');

const router = express.Router();

router.get('/', requireApiAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, course_code, title_en, title_ur, credits, equivalent_group
       FROM courses
       ORDER BY course_code ASC`
    )
    .all();

  res.json({
    courses: rows.map((c) => ({
      id: c.id,
      courseCode: c.course_code,
      titleEn: c.title_en,
      titleUr: c.title_ur,
      credits: c.credits,
      equivalentGroup: c.equivalent_group,
    })),
  });
});

module.exports = router;
