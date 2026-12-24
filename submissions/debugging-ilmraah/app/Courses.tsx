import { courseColor } from "./palette";
import { useState } from "react";
import {
	ArrowLeft,
	ArrowRight,
	Bookmark,
	Calculator,
	Check,
	CheckCircle2,
	CloudDownload,
	Globe2,
	Languages,
	Lightbulb,
	Microscope,
	MoonStar,
	PenLine,
	Search,
	Trash2,
} from "lucide-react";
import { Diagram } from "./Diagrams";
import { QuestionCard } from "./Quiz";
import {
	day,
	formatBytes,
	type LessonQuestion,
	type MistakeItem,
	type PackManifest,
	type Profile,
	type SubjectPack,
	type SubjectSummary,
} from "./engine";

export const subjectIcons = [
	Calculator,
	Languages,
	PenLine,
	Microscope,
	Globe2,
	MoonStar,
];

export const countSubjectDone = (p: Profile, sub: SubjectSummary) => {
	const doneSet = new Set(p.completedLessons || []);
	let count = 0;
	for (const u of sub.units) {
		for (const les of u.lessons) {
			if (doneSet.has(les.id)) count++;
		}
	}
	return count;
};

export function SubjectShelf({
	manifest,
	downloaded,
	p,
	l,
	onOpenSubject,
	onOpenLesson,
	search = false,
	showViewAll = false,
	onViewAll,
}: {
	manifest: PackManifest | null;
	downloaded: Record<string, number>;
	p: Profile;
	l: (s: string) => string;
	onOpenSubject: (slug: string) => void;
	onOpenLesson?: (slug: string, lessonId: string) => void;
	search?: boolean;
	showViewAll?: boolean;
	onViewAll?: () => void;
}) {
	const [query, setQuery] = useState("");
	const q = query.trim().toLowerCase();

	if (!manifest) return null;

	const matchedSubjects = manifest.subjects.filter((sub) => {
		if (!q) return true;
		const blob = [
			sub.title,
			sub.description,
			...sub.units.flatMap((u) => [
				u.title,
				u.summary,
				...u.lessons.map((x) => `${x.title} ${x.summary}`),
			]),
		]
			.join(" ")
			.toLowerCase();
		return blob.includes(q);
	});

	const matchingLessons =
		search && q && onOpenLesson
			? manifest.subjects.flatMap((sub) =>
					sub.units.flatMap((u) =>
						u.lessons
							.filter((les) =>
								`${les.title} ${les.summary} ${u.title}`
									.toLowerCase()
									.includes(q),
							)
							.map((les) => ({ sub, unit: u, les })),
					),
				)
			: [];

	return (
		<div className="view-enter">
			<div className="between">
				<h2 style={{ margin: 0 }}>
					{l("All Six Subjects|تمام چھ مضامین|سارے چھ مضمون")}
				</h2>
				{search ? (
					<label className="search">
						<Search aria-hidden="true" />
						<input
							type="search"
							aria-label={l(
								"Search subjects or lessons|مضمون یا سبق تلاش کریں|مضمون یا سبق لبھو",
							)}
							placeholder={l(
								"Search subjects or topics…|مضمون یا موضوع تلاش کریں…|مضمون یا موضوع لبھو…",
							)}
							value={query}
							onChange={(e) => setQuery(e.target.value)}
						/>
					</label>
				) : showViewAll && onViewAll ? (
					<button type="button" className="ghost-btn" onClick={onViewAll}>
						{l("View all|سب دیکھیں|سارے ویکھو")}
						<ArrowRight />
					</button>
				) : null}
			</div>

			{matchedSubjects.length > 0 ? (
				<div className="courses">
					{matchedSubjects.map((sub) => {
						const Icon = subjectIcons[sub.index] || Calculator;
						const done = countSubjectDone(p, sub);
						const pct = sub.lessonCount
							? Math.round((done / sub.lessonCount) * 100)
							: 0;
						const isSaved = !!downloaded[sub.slug];
						return (
							<button
								key={sub.slug}
								type="button"
								className="subject-card"
								style={{ ["--subj-color" as string]: courseColor(sub.slug) }}
								onClick={() => onOpenSubject(sub.slug)}
							>
								<div className="subject-top">
									<span className="cover">
										<Icon strokeWidth={1.9} />
									</span>
									{isSaved ? (
										<span className="tag done">
											<Check size={13} />
											{l("Offline|آف لائن|آف لائن")}
										</span>
									) : (
										<span className="tag">
											{sub.unitCount} {l("units|ابواب|باب")}
										</span>
									)}
								</div>
								<div>
									<strong dir="auto">{l(sub.title)}</strong>
									<p className="subject-desc" dir="auto">
										{l(sub.description)}
									</p>
								</div>
								<div style={{ width: "100%" }}>
									<div className="subject-meta">
										<span>
											{done}/{sub.lessonCount} {l("lessons|اسباق|سبق")}
										</span>
										<span>{pct}%</span>
									</div>
									<progress
										max={sub.lessonCount}
										value={done}
										style={{ ["--bar-color" as string]: courseColor(sub.slug), height: 8 }}
									/>
								</div>
							</button>
						);
					})}
				</div>
			) : (
				<section className="empty-state">
					<Search />
					<p>
						{l(
							"No subjects or lessons matched your search.|آپ کی تلاش کے مطابق کوئی مضمون نہیں ملا۔|تہاڈی کھوج نال کوئی مضمون نہیں لبھیا۔",
						)}
					</p>
					<button type="button" onClick={() => setQuery("")}>
						{l("Clear search|تلاش صاف کریں|کھوج صاف کرو")}
					</button>
				</section>
			)}

			{matchingLessons.length > 0 && (
				<section>
					<h3>
						{l("Matching lessons|متعلقہ اسباق|رلدے سبق")} (
						{matchingLessons.length})
					</h3>
					{matchingLessons.slice(0, 8).map(({ sub, unit, les }) => (
						<div className="lesson-row" key={les.id}>
							<button
								type="button"
								className="lesson-link"
								onClick={() => onOpenLesson?.(sub.slug, les.id)}
							>
								<span className="lesson-title-wrap">
									<strong dir="auto">{l(les.title)}</strong>
									<small>
										{l(sub.title)} · {l(unit.title)}
									</small>
								</span>
								<ArrowRight />
							</button>
						</div>
					))}
				</section>
			)}
		</div>
	);
}

export function CourseView({
	sub,
	downloadedBytes,
	downloading,
	p,
	l,
	onBack,
	onOpenLesson,
	onOpenUnitQuiz,
	onDownload,
	onRemove,
}: {
	sub: SubjectSummary;
	downloadedBytes: number;
	downloading: boolean;
	p: Profile;
	l: (s: string) => string;
	onBack: () => void;
	onOpenLesson: (lessonId: string) => void;
	onOpenUnitQuiz: (unitId: string) => void;
	onDownload: () => void;
	onRemove: () => void;
}) {
	const Icon = subjectIcons[sub.index] || Calculator;
	const doneSet = new Set(p.completedLessons || []);
	const savedSet = new Set(p.savedLessons || []);
	const done = countSubjectDone(p, sub);
	const remaining = sub.lessonCount - done;
	const isUrduSubject = sub.slug === "urdu";

	return (
		<div className="view-enter">
			<button type="button" className="ghost-btn" onClick={onBack}>
				<ArrowLeft />
				{l("All Subjects|تمام مضامین|سارے مضمون")}
			</button>

			<section
				style={{ borderTop: `5px solid ${courseColor(sub.slug)}` }}
			>
				<div className="between">
					<div className="row" style={{ gap: 14 }}>
						<span
							className="cover"
							style={{ background: courseColor(sub.slug), width: 58, height: 58 }}
						>
							<Icon />
						</span>
						<div>
							<h1 style={{ margin: 0, fontSize: "clamp(24px, 3vw, 34px)" }} dir={isUrduSubject ? "rtl" : "auto"}>
								{l(sub.title)}
							</h1>
							<p style={{ margin: "4px 0 0" }} dir={isUrduSubject ? "rtl" : "auto"}>
								{l(sub.description)}
							</p>
						</div>
					</div>
					<div className="row">
						{downloadedBytes > 0 ? (
							<>
								<span className="tag done">
									<Check size={14} />
									{l("Offline ready|آف لائن تیار|آف لائن تیار")} ·{" "}
									{formatBytes(downloadedBytes)}
								</span>
								<button
									type="button"
									className="ghost-btn"
									aria-label={l("Remove download|ڈاؤن لوڈ ہٹائیں|ڈاؤن لوڈ ہٹاؤ")}
									onClick={onRemove}
								>
									<Trash2 />
								</button>
							</>
						) : (
							<button
								type="button"
								disabled={downloading}
								onClick={onDownload}
							>
								<CloudDownload />
								{downloading
									? l("Saving…|محفوظ ہو رہا ہے…|محفوظ ہو ریا اے…")
									: `${l("Save offline|آف لائن محفوظ|آف لائن سانبھو")} (${formatBytes(sub.bytes)})`}
							</button>
						)}
					</div>
				</div>

				<div style={{ marginTop: 16 }}>
					<div className="subject-meta">
						<span>
							{done} {l("completed|مکمل|مکمل")} · {remaining}{" "}
							{l("remaining|باقی|باقی")}
						</span>
						<span>{Math.round((done / sub.lessonCount) * 100)}%</span>
					</div>
					<progress
						max={sub.lessonCount}
						value={done}
						style={{ ["--bar-color" as string]: courseColor(sub.slug) }}
					/>
				</div>
			</section>

			{sub.units.map((unit, uIdx) => {
				const unitDone = unit.lessons.filter((x) => doneSet.has(x.id)).length;
				const qScore = p.unitScores?.[unit.id];
				return (
					<div className="unit-card" key={unit.id}>
						<div className="between">
							<div>
								<small>
									{l("Unit|باب|باب")} {uIdx + 1} · {unitDone}/
									{unit.lessons.length} {l("done|مکمل|مکمل")}
								</small>
								<h2 style={{ margin: "4px 0" }} dir={isUrduSubject ? "rtl" : "auto"}>
									{l(unit.title)}
								</h2>
								<p style={{ margin: 0, fontSize: 14 }} dir={isUrduSubject ? "rtl" : "auto"}>
									{l(unit.summary)}
								</p>
							</div>
							<button
								type="button"
								className="primary"
								onClick={() => onOpenUnitQuiz(unit.id)}
							>
								{qScore
									? `${l("Unit Quiz|باب کی مشق|باب دی مشق")} · ${qScore.score}/${qScore.total}`
									: l("Take Unit Quiz|باب کی مشق کریں|باب دی مشق کرو")}
							</button>
						</div>

						<div style={{ marginTop: 12 }}>
							{unit.lessons.map((les, lIdx) => {
								const isDone = doneSet.has(les.id);
								const isSaved = savedSet.has(les.id);
								return (
									<div className="lesson-row" key={les.id}>
										<button
											type="button"
											className="lesson-link"
											onClick={() => onOpenLesson(les.id)}
										>
											<span className={`lesson-num ${isDone ? "done" : ""}`}>
												{isDone ? <Check size={16} /> : `${uIdx + 1}.${lIdx + 1}`}
											</span>
											<span className="lesson-title-wrap">
												<strong dir={isUrduSubject ? "rtl" : "auto"}>
													{l(les.title)}
												</strong>
												<small dir={isUrduSubject ? "rtl" : "auto"}>
													{l(les.summary)}
												</small>
											</span>
											{isSaved && (
												<Bookmark
													size={18}
													fill="currentColor"
													color="#d9a866"
												/>
											)}
											<ArrowRight />
										</button>
									</div>
								);
							})}
						</div>
					</div>
				);
			})}
		</div>
	);
}

export function LessonView({
	pack,
	lessonId,
	p,
	l,
	update,
	onBack,
	onOpenLesson,
	onOpenUnitQuiz,
}: {
	pack: SubjectPack;
	lessonId: string;
	p: Profile;
	l: (s: string) => string;
	update: (x: Partial<Profile>) => void;
	onBack: () => void;
	onOpenLesson: (id: string) => void;
	onOpenUnitQuiz: (unitId: string) => void;
}) {
	const flat = pack.units.flatMap((unit, uIdx) =>
		unit.lessons.map((lesson, lIdx) => ({ unit, uIdx, lesson, lIdx })),
	);
	const currentIndex = Math.max(
		0,
		flat.findIndex((x) => x.lesson.id === lessonId),
	);
	const { unit, uIdx, lesson, lIdx } = flat[currentIndex];
	const prev = currentIndex > 0 ? flat[currentIndex - 1] : null;
	const next = currentIndex < flat.length - 1 ? flat[currentIndex + 1] : null;

	const isDone = (p.completedLessons || []).includes(lesson.id);
	const isSaved = (p.savedLessons || []).includes(lesson.id);
	const isUrduSubject = pack.slug === "urdu";

	function toggleComplete() {
		const list = p.completedLessons || [];
		const updated = isDone
			? list.filter((x) => x !== lesson.id)
			: [...new Set([...list, lesson.id])];
		update({ completedLessons: updated });
	}

	function toggleBookmark() {
		const list = p.savedLessons || [];
		const updated = isSaved
			? list.filter((x) => x !== lesson.id)
			: [...new Set([...list, lesson.id])];
		update({ savedLessons: updated });
	}

	function recordCheck(q: LessonQuestion, ok: boolean) {
		const checks = { ...p.lessonChecks, [q.id]: ok };
		const existing = [...(p.mistakes || [])];
		const idx = existing.findIndex((m) => m.id === q.id);
		if (!ok) {
			const item: MistakeItem = {
				id: q.id,
				slug: pack.slug,
				unitId: unit.id,
				lessonId: lesson.id,
				prompt: q.prompt,
				type: q.type,
				options: q.options,
				answer: q.answer,
				explain: q.explain,
				date: day(),
			};
			if (idx >= 0) existing[idx] = item;
			else existing.unshift(item);
		} else if (idx >= 0) {
			existing.splice(idx, 1);
		}
		update({ lessonChecks: checks, mistakes: existing.slice(0, 60) });
	}

	return (
		<div className="reader view-enter">
			<div className="between">
				<button type="button" className="ghost-btn" onClick={onBack}>
					<ArrowLeft />
					{l(pack.title)}
				</button>
				<div className="row">
					<button
						type="button"
						aria-pressed={isSaved}
						aria-label={l("Bookmark lesson|سبق محفوظ کریں|سبق نشانی لاؤ")}
						onClick={toggleBookmark}
					>
						<Bookmark fill={isSaved ? "currentColor" : "none"} />
						{isSaved
							? l("Saved|محفوظ|محفوظ")
							: l("Bookmark|نشانی|نشانی")}
					</button>
					<button
						type="button"
						className={isDone ? "accent-btn" : "primary"}
						onClick={toggleComplete}
					>
						<CheckCircle2 />
						{isDone
							? l("Completed|مکمل شدہ|مکمل")
							: l("Mark Complete|مکمل کریں|مکمل کرو")}
					</button>
				</div>
			</div>

			<section style={{ borderTop: `5px solid ${courseColor(pack.slug)}` }}>
				<div className="between">
					<small>
						{l(pack.title)} · {l("Unit|باب|باب")} {uIdx + 1} ·{" "}
						{l("Lesson|سبق|سبق")} {lIdx + 1}/{unit.lessons.length}
					</small>
					<span className={`tag ${isDone ? "done" : ""}`}>
						{isDone
							? l("Completed|مکمل|مکمل")
							: l("In progress|جاری|جاری")}
					</span>
				</div>
				<h1 dir={isUrduSubject ? "rtl" : "auto"}>{l(lesson.title)}</h1>
				<p
					className="lesson-body"
					dir={isUrduSubject ? "rtl" : "auto"}
				>
					{l(lesson.body)}
				</p>

				{lesson.diagram && <Diagram kind={lesson.diagram} l={l} />}

				<div className="example-box" dir={isUrduSubject ? "rtl" : "auto"}>
					<strong>{l("Example|مثال|مثال")}</strong>
					<div>{l(lesson.example)}</div>
				</div>

				<div className="tip-box" dir={isUrduSubject ? "rtl" : "auto"}>
					<div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
						<Lightbulb size={18} />
						<span>{l(lesson.tip)}</span>
					</div>
				</div>
			</section>

			<section>
				<h2>{l("Quick Practice|مختصر مشق|چھوٹی مشق")}</h2>
				<p>
					{l(
						"Try these questions to check what you just learned.|اپنی سمجھ جانچنے کے لیے یہ سوالات حل کریں۔|اپنی سمجھ پرکھن لئی ایہ سوال حل کرو۔",
					)}
				</p>
				{lesson.questions.map((q) => (
					<div
						key={q.id}
						style={{
							borderTop: "1px solid var(--border)",
							paddingTop: 14,
							marginTop: 14,
						}}
					>
						<QuestionCard q={q} l={l} onAnswered={(ok) => recordCheck(q, ok)} />
					</div>
				))}
			</section>

			<div className="between" style={{ marginTop: 18 }}>
				{prev ? (
					<button type="button" onClick={() => onOpenLesson(prev.lesson.id)}>
						<ArrowLeft />
						{l("Previous lesson|پچھلا سبق|پچھلا سبق")}
					</button>
				) : (
					<span />
				)}
				<div className="row">
					<button
						type="button"
						className="accent-btn"
						onClick={() => onOpenUnitQuiz(unit.id)}
					>
						{l("Unit Quiz|باب کی مشق|باب دی مشق")}
					</button>
					{next && (
						<button
							type="button"
							className="primary"
							onClick={() => {
								if (!isDone) {
									update({
										completedLessons: [
											...new Set([
												...(p.completedLessons || []),
												lesson.id,
											]),
										],
									});
								}
								onOpenLesson(next.lesson.id);
							}}
						>
							{l("Next lesson|اگلا سبق|اگلا سبق")}
							<ArrowRight />
						</button>
					)}
				</div>
			</div>
		</div>
	);
}
