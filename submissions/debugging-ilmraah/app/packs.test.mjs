import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkLessonAnswer, cleanName, tr } from "./engine.ts";

const manifest = JSON.parse(readFileSync("public/packs/index.json", "utf8"));
const diagramsSource = readFileSync("Diagrams.tsx", "utf8");

test("manifest has 6 subjects, 24 units, 72 complete lessons", () => {
	assert.equal(manifest.subjects.length, 6);
	let units = 0;
	let lessons = 0;
	for (const sub of manifest.subjects) {
		assert.equal(sub.unitCount, 4, sub.slug);
		assert.equal(sub.lessonCount, 12, sub.slug);
		assert.ok(sub.bytes < 50000, `${sub.slug} pack should stay compact`);
		units += sub.unitCount;
		lessons += sub.lessonCount;
	}
	assert.equal(units, 24);
	assert.equal(lessons, 72);
});

test("every lesson, question, matching activity and diagram key is valid", () => {
	const seenLessonIds = new Set();
	const seenQuestionIds = new Set();
	let totalQuestions = 0;
	let totalMatches = 0;

	for (const sub of manifest.subjects) {
		const pack = JSON.parse(readFileSync(`public/packs/${sub.slug}.json`, "utf8"));
		assert.equal(pack.slug, sub.slug);
		assert.equal(pack.units.length, 4);

		for (const unit of pack.units) {
			assert.ok(unit.title.length > 0);
			assert.equal(unit.lessons.length, 3);

			if (unit.match) {
				assert.ok(unit.match.length >= 3, unit.id);
				for (const [left, right] of unit.match) {
					assert.ok(left && right, `empty match pair in ${unit.id}`);
				}
				totalMatches++;
			}

			for (const lesson of unit.lessons) {
				assert.ok(!seenLessonIds.has(lesson.id), `duplicate lesson ${lesson.id}`);
				seenLessonIds.add(lesson.id);
				assert.ok(lesson.title && lesson.body && lesson.example && lesson.tip);

				if (lesson.diagram) {
					const keyPattern = new RegExp(`["']?${lesson.diagram}["']?\\s*:`);
					assert.ok(
						keyPattern.test(diagramsSource),
						`missing diagram "${lesson.diagram}" in Diagrams.tsx`,
					);
				}

				assert.ok(lesson.questions.length >= 2, lesson.id);
				for (const q of lesson.questions) {
					assert.ok(!seenQuestionIds.has(q.id), `duplicate question ${q.id}`);
					seenQuestionIds.add(q.id);
					assert.ok(q.prompt && q.explain, q.id);
					assert.ok(["mcq", "tf", "blank"].includes(q.type), q.id);

					if (q.type === "mcq") {
						assert.ok(Array.isArray(q.options) && q.options.length >= 3, q.id);
						const idx = Number(q.answer);
						assert.ok(
							Number.isInteger(idx) && idx >= 0 && idx < q.options.length,
							`bad mcq answer ${q.answer} in ${q.id}`,
						);
						assert.equal(checkLessonAnswer(q, q.answer), true, q.id);
						const wrongIdx = String((idx + 1) % q.options.length);
						assert.equal(checkLessonAnswer(q, wrongIdx), false, q.id);
					} else if (q.type === "tf") {
						assert.ok(q.answer === "true" || q.answer === "false", q.id);
						assert.equal(checkLessonAnswer(q, q.answer), true, q.id);
						assert.equal(
							checkLessonAnswer(q, q.answer === "true" ? "false" : "true"),
							false,
							q.id,
						);
					} else {
						assert.equal(checkLessonAnswer(q, q.answer), true, q.id);
						assert.equal(checkLessonAnswer(q, ""), null, q.id);
					}
					totalQuestions++;
				}
			}
		}
	}

	assert.equal(totalQuestions, 144);
	assert.equal(totalMatches, 24);
});

test("trilingual fallback and nickname sanitization work safely", () => {
	assert.equal(tr("English|اردو|پنجابی", 0), "English");
	assert.equal(tr("English|اردو|پنجابی", 1), "اردو");
	assert.equal(tr("English|اردو|پنجابی", 2), "پنجابی");
	assert.equal(tr("صرف اردو", 0), "صرف اردو");
	assert.equal(tr("صرف اردو", 2), "صرف اردو");
	assert.equal(cleanName("  <script>Ali   Khan  "), "scriptAli Khan");
	assert.equal(cleanName("A".repeat(40)).length, 24);
});

test("no unsafe HTML injection or hardcoded secrets in app source", () => {
	const files = ["main.tsx", "Courses.tsx", "Quiz.tsx", "Diagrams.tsx", "Motion.tsx", "engine.ts"];
	for (const f of files) {
		const src = readFileSync(f, "utf8");
		assert.ok(!/dangerouslySetInnerHTML|innerHTML|\beval\s*\(/.test(src), `unsafe DOM API in ${f}`);
		assert.ok(!/AIza[0-9A-Za-z_-]{10,}|sk-[0-9A-Za-z_-]{10,}/.test(src), `possible secret in ${f}`);
	}
});
import { choiceText } from "./choices.ts";

test("MCQ text is localized without changing answer indices", () => {
  for (const {slug} of manifest.subjects) {
    const pack = JSON.parse(readFileSync("public/packs/" + slug + ".json","utf8"));
    for (const unit of pack.units) for(const lesson of unit.lessons) for(const q of lesson.questions){
      if(q.type!=="mcq") continue;
      for (const lng of [0,1,2]){
        const labels=q.options.map(o=>choiceText(o,s=>tr(s,lng)));
        assert.equal(new Set(labels).size,labels.length,q.id);
        labels.forEach((label,index)=>{
          const src=q.options[index];
          if(/[a-z\u0621-\u06cc]/i.test(src)){
            assert.match(label,lng===0?/[a-z]/i:/[\u0621-\u06cc]/,q.id+" "+label);
          }else assert.equal(label,src);
          assert.equal(checkLessonAnswer(q,String(index)),String(index)===q.answer)
        })
      }
    }
  }
});
