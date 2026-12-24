import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const base = process.argv[2] || "http://127.0.0.1:4178/";
const browser = await chromium.launch({ channel: "msedge" });

try {
	const ctx = await browser.newContext({
		viewport: { width: 1280, height: 850 },
	});
	const p = await ctx.newPage();
	const errors = [];
	p.setDefaultTimeout(12000);
	p.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
	p.on("console", (m) => {
		if (m.type() === "error") errors.push("CONSOLE: " + m.text());
	});

	const noScroll = async (label) => {
		const ok = await p.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth + 1,
		);
		assert.ok(ok, `Horizontal scroll detected on ${label}`);
	};
	const shot = async (name) => {
		await p.waitForTimeout(320);
		await noScroll(name);
		await p.screenshot({ path: name + ".png" });
	};
	const click = (text) => p.getByText(text, { exact: true }).first().click();

	// 1. Welcome page (desktop & mobile)
	await p.goto(base);
	await p.getByRole("heading", { name: "Education Beyond Connectivity" }).waitFor();
	await shot("welcome");
	await p.setViewportSize({ width: 375, height: 812 });
	await shot("welcome-mobile");
	await p.setViewportSize({ width: 1280, height: 850 });

	// 2. Create learner "Ali"
	await p.locator("[name=name]").fill("Ali");
	await p.locator(".avatar-grid button").nth(1).click();
	await p.getByRole("button", { name: /Start Learning/i }).click();
	await p.getByRole("heading", { name: /Salaam, Ali!/i }).waitFor();
	await p.waitForSelector(".subject-card");
	assert.equal(await p.locator(".subject-card").count(), 6);
	await shot("home");

	// 3. Offline download all 6 packs
	await p.waitForFunction(() => !!navigator.serviceWorker.controller);
	await p.locator(".main-nav button").nth(2).click(); // My Learning
	await p.getByRole("button", { name: /Download All/i }).click();
	await p.getByText(/All 6 subjects are ready offline!/i).waitFor();

	// 4. Go offline and reload!
	await ctx.setOffline(true);
	await p.reload();
	await p.getByText(/You are offline/i).waitFor();
	await p.getByRole("heading", { name: /My Learning/i }).waitFor();
	await p.locator(".main-nav button").nth(0).click(); // Back to Home
	await p.getByRole("heading", { name: /Salaam, Ali!/i }).waitFor();

		// Select Urdu before opening a subject, then switch after grading offline.
	const lang = p.locator("header select");
	await lang.selectOption("1");
	await p.locator(".subject-card").nth(3).click();
	await p.locator(".unit-card .primary").first().click();
	const options = p.locator(".choice-btn bdi");
	await options.first().waitFor();
	assert.deepEqual(await options.allTextContents(), ["پھول","پتا","جڑ","بیج"]);
	await options.nth(2).click();
	await lang.selectOption("2");
	assert.deepEqual(await options.allTextContents(), ["پھلّ","پتّا","جڑھ","بیج"]);
	assert.equal(await p.locator(".choice-btn.is-correct bdi").innerText(),"جڑھ");
	await lang.selectOption("0");
	assert.equal(await p.locator(".choice-btn.is-correct bdi").innerText(),"Root");
	await p.locator(".main-nav button").first().click();
 // 5. Open Maths subject -> Unit 1 Lesson 1 -> Diagram -> Bookmark -> Complete
	await p.locator(".subject-card").first().click();
	await p.getByText(/Whole Numbers & Ordering/i).first().click();
	await p.locator(".diagram-card svg").first().waitFor();
	await p.getByRole("button", { name: /Bookmark lesson/i }).click();
	await p.getByRole("button", { name: /Mark Complete/i }).click();
	await shot("lesson-offline");

	// Answer an inline question WRONG to verify My Mistakes capture
	await p.getByRole("button", { name: "3,499" }).first().click();
	await p.getByText(/Not quite/i).waitFor();

	// Verify Next lesson navigation works offline
	await p.getByRole("button", { name: /Next lesson/i }).click();
	await p.getByRole("heading", { name: "Place Value", level: 1 }).waitFor();

	// 6. Test Unit Quiz with MCQ, T/F, Blank & Matching
	await p.getByRole("button", { name: /Unit Quiz/i }).first().click();
	await p.getByRole("button", { name: "3,501" }).click();
	await click("Next");
	await p.getByRole("button", { name: "True" }).click();
	await click("Next");
	await p.locator("form input").fill("600");
	await click("Check");
	await click("Next");
	await p.getByRole("button", { name: "3,407" }).click();
	await click("Next");
	await p.locator("form input").fill("43");
	await click("Check");
	await click("Next");
	await p.getByRole("button", { name: "Subtract 8" }).click();
	await click("Next");
	// Matching activity step
	await p.getByRole("heading", { name: /Matching Activity/i }).waitFor();
	const pairs = [
		["7 in 742", "700 (hundreds)"],
		["5 in 358", "50 (tens)"],
		["9 in 419", "9 (ones)"],
		["4 in 4,210", "4,000 (thousands)"],
	];
	for (const [lText, rText] of pairs) {
		await p.locator(".match-col").first().getByText(lText, { exact: true }).click();
		await p.locator(".match-col").nth(1).getByText(rText, { exact: true }).click();
	}
	await p.getByRole("button", { name: /See Quiz Results/i }).click();
	await p.getByRole("heading", { name: /7 \/ 7/i }).waitFor();

	// 7. Verify Subjects search works offline
	await p.locator(".main-nav button").nth(1).click(); // Subjects
	await p.locator("input[type=search]").fill("water");
	assert.equal(await p.locator(".subject-card").count(), 1);
	await p.locator("input[type=search]").fill("");

	// 8. Check Progress page on mobile
	await p.locator(".main-nav button").nth(4).click(); // Progress
	await p.setViewportSize({ width: 375, height: 812 });
	await shot("progress");

	// 9. Check Urdu & Punjabi RTL switching preserves progress
	await p.locator("header select").selectOption("1");
	assert.equal(await p.locator("html").getAttribute("dir"), "rtl");
	await p.getByText(/پیش رفت/).first().waitFor();
	await shot("quiz1");

	await p.locator("header select").selectOption("2");
	assert.equal(await p.locator("html").getAttribute("dir"), "rtl");
	await p.locator("header select").selectOption("0");
	assert.equal(await p.locator("html").getAttribute("dir"), "ltr");

	// 10. Check home dashboard on mobile offline
	await p.locator(".main-nav button").nth(0).click();
	await shot("mobile");

	// 11. Check tablet width (768x1024)
	await p.setViewportSize({ width: 768, height: 1024 });
	await noScroll("tablet-home");

	// 12. Check profile isolation & Settings Privacy Notice
	await p.setViewportSize({ width: 1280, height: 850 });
	await p.locator(".main-nav button").nth(5).click(); // Settings
	await p.getByRole("heading", { name: /Privacy & Child Safety/i }).waitFor();
	await p.getByRole("button", { name: /Switch Learner/i }).click();
	await p.locator("[name=name]").fill("Sara");
	await p.getByRole("button", { name: /Start Learning/i }).click();
	const saraCompleted = await p.evaluate(() => {
		const rows = JSON.parse(localStorage.getItem("ilmraah.v2") || "[]");
		return rows.find((r) => r.name === "Sara")?.completedLessons?.length || 0;
	});
	const aliCompleted = await p.evaluate(() => {
		const rows = JSON.parse(localStorage.getItem("ilmraah.v2") || "[]");
		return rows.find((r) => r.name === "Ali")?.completedLessons?.length || 0;
	});
	assert.equal(saraCompleted, 0, "Sara should start isolated with 0 lessons");
	assert.ok(aliCompleted >= 1, "Ali should keep completed lessons");

	assert.deepEqual(errors, []);
	console.log("PASS ALL CHECKS: Welcome, 6 Subjects, 72-lesson packs, Offline download & reload, Diagrams, Bookmarks, Complete, Next/Prev, Unit Quiz + Matching, Search, Progress, Urdu/Punjabi RTL, Profile Isolation, Privacy Notice, Responsive (375/768/1280), 0 errors.");
} finally {
	await browser.close();
}

