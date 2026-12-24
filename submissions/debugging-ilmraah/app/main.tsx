import { courseColor } from "./palette";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
	AlertTriangle,
	ArrowRight,
	BookOpen,
	Bookmark,
	ChartColumn,
	Check,
	Clock,
	CloudDownload,
	GraduationCap,
	House,
	Library,
	Medal,
	RotateCcw,
	Settings,
	Shapes,
	ShieldCheck,
	Trash2,
	Wifi,
	WifiOff,
} from "lucide-react";
import {
	CourseView,
	LessonView,
	SubjectShelf,
	countSubjectDone,
} from "./Courses";
import { Motto, Storybook } from "./Motion";
import { QuestionCard, UnitQuizView } from "./Quiz";
import {
	check,
	cleanName,
	day,
	formatBytes,
	pick,
	readProfiles,
	stats,
	tr,
	writeProfiles,
	type MistakeItem,
	type PackManifest,
	type Profile,
	type Q,
	type Session,
	type SubjectPack,
} from "./engine";
import "./style.css";
import "./reading.css";

type LegacyPack = { version: number; lessons: string[][]; bank: Q[] };
const PACK_CACHE = "ilmraah-packs-v1";
const LEGACY_CACHE = "ilmraah-lessons";
const STORAGE_KEY = "ilmraah.v2";
const faces = ["🦊", "🐼", "🐯", "🐨", "🐣", "🐸"];
const mathTopics = [0, 1, 2, 3, 4, 5];

const navItems = [
	{ id: "0", label: "Home|گھر|گھر", Icon: House },
	{ id: "1", label: "Subjects|مضامین|مضمون", Icon: BookOpen },
	{ id: "2", label: "Learning|میری تعلیم|پڑھائی", Icon: Library },
	{ id: "3", label: "Practice|مشق|مشق", Icon: Shapes },
	{ id: "4", label: "Progress|پیش رفت|ترقی", Icon: ChartColumn },
	{ id: "8", label: "Settings|ترتیبات|سیٹنگاں", Icon: Settings },
];

const levels = [
	"Keep practising|مزید مشق|ہور مشق",
	"Review|دہرائیں|دہراؤ",
	"Developing|بہتری جاری|بہتری جاری",
	"Mastered|مہارت|مہارت",
];

const blankProfile = (name: string, face: number, lang: number): Profile => ({
	id: crypto.randomUUID(),
	name,
	face,
	lang,
	done: [],
	lesson: 0,
	h: [],
	results: [],
	steps: {},
	completedLessons: [],
	savedLessons: [],
	recentLessons: [],
	unitScores: {},
	lessonChecks: {},
	mistakes: [],
	packResults: [],
});

const base = new URL("./", location.href);
const manifestUrl = new URL("packs/index.json", base).href;
const legacyUrl = new URL("pack.json?v=2", base).href;
const packUrl = (slug: string) => new URL(`packs/${slug}.json`, base).href;

// Migrate v1 profiles safely once
try {
	if (localStorage.getItem(STORAGE_KEY) === null) {
		const oldRaw = localStorage.getItem("ilmraah.v1");
		if (oldRaw) {
			const old = JSON.parse(oldRaw);
			if (Array.isArray(old)) {
				writeProfiles(
					STORAGE_KEY,
					old.map((r) => ({
						...r,
						done: [],
						lesson: 0,
						h: [],
						results: [],
						steps: {},
						quiz: undefined,
					})),
				);
			}
		}
	}
} catch {
	// Ignore storage errors at startup; handled cleanly in UI.
}

function parseRoute(hash: string) {
	const raw = hash.replace(/^#/, "") || "0";
	if (raw.startsWith("subject/")) {
		return { view: "subject", slug: raw.slice(8), lessonId: "", unitId: "" };
	}
	if (raw.startsWith("lesson/")) {
		const [, slug, lessonId] = raw.split("/");
		return { view: "lesson", slug: slug || "", lessonId: lessonId || "", unitId: "" };
	}
	if (raw.startsWith("unit-quiz/")) {
		const [, slug, unitId] = raw.split("/");
		return { view: "unit-quiz", slug: slug || "", lessonId: "", unitId: unitId || "" };
	}
	return { view: raw, slug: "", lessonId: "", unitId: "" };
}

function App() {
	const initial = useMemo(() => readProfiles(STORAGE_KEY), []);
	const [list, setList] = useState<Profile[]>(initial.profiles);
	const [storageWarn, setStorageWarn] = useState<string>(
		initial.error === "corrupt"
			? "corrupt"
			: initial.error === "blocked"
				? "blocked"
				: "",
	);
	const [activeId, setActiveId] = useState(() => {
		try {
			return localStorage.getItem("active") || "";
		} catch {
			return "";
		}
	});
	const [lang, setLang] = useState(0);
	const [hash, setHash] = useState(location.hash.slice(1) || "0");
	const [online, setOnline] = useState(navigator.onLine);
	const [face, setFace] = useState(0);

	// Curriculum packs & offline cache state
	const [manifest, setManifest] = useState<PackManifest | null>(null);
	const [manifestError, setManifestError] = useState(false);
	const [loadedPacks, setLoadedPacks] = useState<Record<string, SubjectPack>>(
		{},
	);
	const [downloaded, setDownloaded] = useState<Record<string, number>>({});
	const [busySlug, setBusySlug] = useState<string>("");
	const [downloadNotice, setDownloadNotice] = useState<{
		kind: "success" | "error" | "info";
		text: string;
	} | null>(null);

	// Legacy adaptive Maths pack
	const [legacyPack, setLegacyPack] = useState<LegacyPack | null>(null);
	const [legacySaved, setLegacySaved] = useState(0);
	const [mistakeRetry, setMistakeRetry] = useState<MistakeItem | null>(null);

	const profile = list.find((r) => r.id === activeId);
	const lng = profile?.lang ?? lang;
	const l = useCallback(
		(s: string, ur?: string, pa?: string) => {
			if (ur !== undefined) {
				const arr = [s, ur, pa ?? ur];
				return arr[lng] || s;
			}
			return tr(s, lng);
		},
		[lng],
	);
	const route = parseRoute(hash);

	useEffect(() => {
		document.documentElement.dir = lng ? "rtl" : "ltr";
		document.documentElement.lang = ["en", "ur", "pa-Arab"][lng];
	}, [lng]);

	const navigate = useCallback((nextHash: string) => {
		location.hash = nextHash;
		setHash(nextHash);
		window.scrollTo(0, 0);
	}, []);

	const saveList = useCallback((rows: Profile[]) => {
		const res = writeProfiles(STORAGE_KEY, rows);
		if (!res.ok) {
			setStorageWarn(res.error || "quota");
		} else {
			setStorageWarn("");
		}
		setList(rows);
	}, []);

	const updateProfile = useCallback(
		(change: Partial<Profile>) => {
			setList((prev) => {
				const next = prev.map((r) =>
					r.id === activeId ? { ...r, ...change } : r,
				);
				const res = writeProfiles(STORAGE_KEY, next);
				if (!res.ok) setStorageWarn(res.error || "quota");
				return next;
			});
		},
		[activeId],
	);

	const selectProfile = useCallback(
		(r?: Profile) => {
			try {
				if (r) localStorage.setItem("active", r.id);
				else localStorage.removeItem("active");
			} catch {
				setStorageWarn("blocked");
			}
			setActiveId(r?.id || "");
			setLang(r ? r.lang : lng);
			setFace(r ? r.face : 0);
			setMistakeRetry(null);
			navigate("0");
		},
		[lng, navigate],
	);

	const refreshCacheStatus = useCallback(async (subjects: { slug: string }[]) => {
		if (!("caches" in window)) return;
		const sizes: Record<string, number> = {};
		try {
			const cache = await caches.open(PACK_CACHE);
			for (const sub of subjects) {
				const match = await cache.match(packUrl(sub.slug));
				if (match) {
					sizes[sub.slug] = (await match.clone().blob()).size;
				}
			}
			setDownloaded(sizes);
			const legacyCache = await caches.open(LEGACY_CACHE);
			const lMatch = await legacyCache.match(legacyUrl);
			setLegacySaved(lMatch ? (await lMatch.clone().blob()).size : 0);
		} catch {
			// Cache API unavailable or restricted
		}
	}, []);

	const loadManifest = useCallback(async () => {
		setManifestError(false);
		try {
			const cached = await window.caches?.match(manifestUrl);
			const res = cached || (await fetch(manifestUrl, { cache: "no-store" }));
			if (!res.ok) throw new Error("manifest");
			const data = (await res.clone().json()) as PackManifest;
			setManifest(data);
			await refreshCacheStatus(data.subjects);
		} catch {
			setManifestError(true);
		}
	}, [refreshCacheStatus]);

	const loadLegacy = useCallback(async (save = false) => {
		try {
			const cached = await window.caches?.match(legacyUrl);
			const res = cached || (await fetch(legacyUrl, { cache: "no-store" }));
			if (!res.ok) throw new Error("legacy");
			const data = (await res.clone().json()) as LegacyPack;
			if (data.version !== 2) return;
			setLegacyPack(data);
			if (save && "caches" in window) {
				const cache = await caches.open(LEGACY_CACHE);
				await cache.put(legacyUrl, res.clone());
				setLegacySaved((await res.clone().blob()).size);
			}
		} catch {
			// Adaptive bank optional offline until saved
		}
	}, []);

	const ensurePack = useCallback(
		async (slug: string, saveOffline = false): Promise<SubjectPack | null> => {
			if (!saveOffline && loadedPacks[slug]) return loadedPacks[slug];
			try {
				const url = packUrl(slug);
				const cached = await window.caches?.match(url);
				const res =
					!saveOffline && cached
						? cached
						: await fetch(url, { cache: "no-store" });
				if (!res.ok) throw new Error("fetch");
				const data = (await res.clone().json()) as SubjectPack;
				setLoadedPacks((prev) => ({ ...prev, [slug]: data }));
				if (saveOffline && "caches" in window) {
					const cache = await caches.open(PACK_CACHE);
					await cache.put(url, res.clone());
					const size = (await res.clone().blob()).size;
					setDownloaded((prev) => ({ ...prev, [slug]: size }));
				}
				return data;
			} catch {
				return null;
			}
		},
		[loadedPacks],
	);

	const downloadSubject = useCallback(
		async (slug: string) => {
			setBusySlug(slug);
			setDownloadNotice(null);
			const pack = await ensurePack(slug, true);
			setBusySlug("");
			if (pack) {
				if (slug === "maths") await loadLegacy(true);
				setDownloadNotice({
					kind: "success",
					text: l(
						"Saved for offline learning!|آف لائن پڑھائی کے لیے محفوظ ہو گیا!|آف لائن پڑھائی لئی محفوظ ہو گیا!",
					),
				});
			} else {
				setDownloadNotice({
					kind: "error",
					text: l(
						"Could not download. Check your internet connection or storage space.|ڈاؤن لوڈ نہیں ہو سکا۔ انٹرنیٹ یا اسٹوریج چیک کریں۔|ڈاؤن لوڈ نہیں ہویا۔ انٹرنیٹ یا سٹوریج ویکھو۔",
					),
				});
			}
		},
		[ensurePack, l, loadLegacy],
	);

	const downloadAll = useCallback(async () => {
		if (!manifest) return;
		setBusySlug("all");
		setDownloadNotice(null);
		let okCount = 0;
		for (const sub of manifest.subjects) {
			const res = await ensurePack(sub.slug, true);
			if (res) okCount++;
		}
		await loadLegacy(true);
		setBusySlug("");
		if (okCount === manifest.subjects.length) {
			setDownloadNotice({
				kind: "success",
				text: l(
					"All 6 subjects are ready offline!|تمام چھ مضامین آف لائن تیار ہیں!|سارے چھ مضمون آف لائن تیار نیں!",
				),
			});
		} else {
			setDownloadNotice({
				kind: "error",
				text: `${okCount}/${manifest.subjects.length} ${l("subjects saved. Connect and retry for the rest.|مضامین محفوظ ہوئے۔ باقی کے لیے انٹرنیٹ جوڑ کر دوبارہ کوشش کریں۔|مضمون محفوظ ہوئے۔ باقی لئی فیر کوشش کرو۔")}`,
			});
		}
	}, [ensurePack, l, loadLegacy, manifest]);

	const removeSubject = useCallback(
		async (slug: string) => {
			if (!("caches" in window)) return;
			try {
				const cache = await caches.open(PACK_CACHE);
				await cache.delete(packUrl(slug));
				setDownloaded((prev) => {
					const next = { ...prev };
					delete next[slug];
					return next;
				});
				if (slug === "maths") {
					const lc = await caches.open(LEGACY_CACHE);
					await lc.delete(legacyUrl);
					setLegacySaved(0);
				}
				setDownloadNotice({
					kind: "info",
					text: l(
						"Removed offline pack. Your progress is still safely saved.|آف لائن پیک ہٹا دیا گیا۔ آپ کی پیش رفت محفوظ ہے۔|آف لائن پیک ہٹا دتا گیا۔ ترقی محفوظ اے۔",
					),
				});
			} catch {
				setDownloadNotice({
					kind: "error",
					text: l(
						"Could not remove the download from browser storage.|ڈاؤن لوڈ نہیں ہٹایا جا سکا۔|ڈاؤن لوڈ نہیں ہٹ سکیا۔",
					),
				});
			}
		},
		[l],
	);

	useEffect(() => {
		const onHash = () => setHash(location.hash.slice(1) || "0");
		const onNet = () => setOnline(navigator.onLine);
		window.addEventListener("hashchange", onHash);
		window.addEventListener("online", onNet);
		window.addEventListener("offline", onNet);
		if ("serviceWorker" in navigator && import.meta.env.PROD) {
			navigator.serviceWorker
				.register(new URL("sw.js", base))
				.catch(() => {});
		}
		loadManifest();
		loadLegacy();
		return () => {
			window.removeEventListener("hashchange", onHash);
			window.removeEventListener("online", onNet);
			window.removeEventListener("offline", onNet);
		};
	}, [loadLegacy, loadManifest]);

	// Automatically load subject pack when visiting a lesson or unit quiz
	useEffect(() => {
		if ((route.view === "lesson" || route.view === "unit-quiz") && route.slug) {
			if (!loadedPacks[route.slug]) {
				ensurePack(route.slug, false);
			}
		}
	}, [ensurePack, loadedPacks, route.slug, route.view]);

	// Track recently opened lessons cleanly
	const openLesson = useCallback(
		(slug: string, lessonId: string) => {
			const sub = manifest?.subjects.find((s) => s.slug === slug);
			const lesTitle =
				sub?.units
					.flatMap((u) => u.lessons)
					.find((x) => x.id === lessonId)?.title || lessonId;
			if (profile) {
				const prev = (profile.recentLessons || []).filter(
					(x) => x.lessonId !== lessonId,
				);
				updateProfile({
					recentLessons: [
						{ slug, lessonId, title: lesTitle, date: day() },
						...prev,
					].slice(0, 8),
				});
			}
			navigate(`lesson/${slug}/${lessonId}`);
		},
		[manifest, navigate, profile, updateProfile],
	);

	const languageSelect = (
		<select
			className="lang-select"
			aria-label="Language / زبان"
			value={lng}
			onChange={(e) => {
				const next = Number(e.target.value);
				if (profile) updateProfile({ lang: next });
				else setLang(next);
			}}
		>
			<option value={0}>English</option>
			<option value={1}>اردو</option>
			<option value={2}>پنجابی</option>
		</select>
	);

	const brand = (
		<span className="brand">
			<img src="./book.svg" alt="" />
			IlmRaah
		</span>
	);

	const netBadge = (
		<span
			className={`net-pill ${online ? "is-online" : "is-offline"}`}
			role="status"
			aria-live="polite"
		>
			{online ? <Wifi /> : <WifiOff />}
			<span>
				{online
					? l("Online|آن لائن|آن لائن")
					: l("Offline|آف لائن|آف لائن")}
			</span>
		</span>
	);

	const offlineBanner = !online && (
		<div className="banner offline" role="status">
			<WifiOff />
			<div>
				<strong>
					{l(
						"You are offline|آپ آف لائن ہیں|تسیں آف لائن او",
					)}
				</strong>
				<p>
					{l(
						"Downloaded lessons and all your progress stay safe on this device.|ڈاؤن لوڈ کیے گئے اسباق اور پیش رفت اس ڈیوائس پر محفوظ ہیں۔|ڈاؤن لوڈ کیتے سبق تے ترقی محفوظ اے۔",
					)}
				</p>
			</div>
		</div>
	);

	const storageBanner = storageWarn && (
		<div className="banner error" role="alert">
			<AlertTriangle />
			<div>
				<strong>
					{l("Storage notice|اسٹوریج کی اطلاع|سٹوریج دی اطلاع")}
				</strong>
				<p>
					{storageWarn === "quota"
						? l(
								"Device storage is almost full. Remove unused downloads in My Learning.|اسٹوریج بھرنے کے قریب ہے۔ غیر ضروری ڈاؤن لوڈ ہٹائیں۔|سٹوریج بھرن والا اے۔",
							)
						: l(
								"Browser storage could not be read cleanly. Your session is safe.|براؤزر اسٹوریج پڑھنے میں مسئلہ آیا۔|سٹوریج پڑھن وچ مسئلہ آیا۔",
							)}
				</p>
			</div>
		</div>
	);

	const privacyShort = l(
		"No email, phone number, or home address is ever asked. All learner profiles and progress stay privately on this device only.|کوئی ای میل، فون نمبر یا پتہ نہیں مانگا جاتا۔ تمام پروفائل اور پیش رفت صرف اس ڈیوائس پر محفوظ رہتی ہے۔|کوئی ای میل یا فون نہیں منگیا جاندا۔ سارا ڈیٹا صرف ایس فون تے محفوظ رہندا اے۔",
	);

	const profileForm = (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				const raw = String(new FormData(e.currentTarget).get("name") || "");
				const name = cleanName(raw);
				if (!name) return;
				if (profile) {
					updateProfile({ name, face });
					navigate("0");
				} else {
					const fresh = blankProfile(name, face, lng);
					saveList([...list, fresh]);
					selectProfile(fresh);
				}
			}}
		>
			<label style={{ display: "block", fontWeight: 700, fontSize: 14 }}>
				{l("Choose a nickname (no full name needed)|کوئی پیارا نام لکھیں|کوئی نکّا ناں لکھو")}
				<input
					name="name"
					required
					maxLength={24}
					pattern=".*\S.*"
					autoComplete="off"
					placeholder={l("e.g. Ayesha or Ali|مثلاً عائشہ یا علی|مثلاً عائشہ یا علی")}
					defaultValue={profile?.name || ""}
					style={{ marginTop: 6 }}
				/>
			</label>
			<div
				className="avatar-grid"
				role="group"
				aria-label={l("Choose an avatar|تصویر چنیں|تصویر چنو")}
			>
				{faces.map((f, i) => (
					<button
						key={f}
						type="button"
						aria-label={`Avatar ${i + 1}`}
						aria-pressed={face === i}
						onClick={() => setFace(i)}
					>
						{f}
					</button>
				))}
			</div>
			<button className="primary" type="submit" style={{ width: "100%" }}>
				{profile
					? l("Save Changes|تبدیلیاں محفوظ کریں|محفوظ کرو")
					: l("Start Learning|سیکھنا شروع کریں|سکھنا شروع کرو")}
				<ArrowRight />
			</button>
		</form>
	);

	// Welcome / Profile Selection Screen
	if (!profile) {
		return (
			<main>
				<header className="arrival">
					{brand}
					<Motto l={l} />
					<div className="row" style={{ justifyContent: "flex-end" }}>
						{netBadge}
						{languageSelect}
					</div>
				</header>
				{offlineBanner}
				{storageBanner}
				<div className="welcome view-enter">
					<div className="welcome-art">
						<small>
							<GraduationCap size={16} />{" "}
							{l(
								"GRADE 5 · SIX SUBJECTS · PAKISTAN|جماعت پنجم · چھ مضامین · پاکستان|پنجویں جماعت · چھ مضمون",
							)}
						</small>
						<h1>
							{l(
								"Education Beyond Connectivity|انٹرنیٹ کے بغیر بھی تعلیم|انٹرنیٹ توں بناں وی تعلیم",
							)}
						</h1>
						<p>
							{l(
								"Simple, colourful Grade 5 lessons in Maths, English, Urdu, Science, Social Studies and Islamiat. Works smoothly on low-data connections and offline.",
								"ریاضی، انگریزی، اردو، سائنس، معاشرتی علوم اور اسلامیات کے آسان اسباق۔ کم انٹرنیٹ اور آف لائن دونوں میں چلتا ہے۔",
								"حساب، انگریزی، اردو، سائنس، معاشرتی علوم تے اسلامیات دے سوکھے سبق۔ آف لائن وی چلدا اے۔",
							)}
						</p>
						<div className="welcome-features">
							<span>72 {l("Lessons|اسباق|سبق")}</span>
							<span>6 {l("Subjects|مضامین|مضمون")}</span>
							<span>3 {l("Languages|زبانیں|بولیاں")}</span>
							<span>{l("Offline Ready|آف لائن تیار|آف لائن تیار")}</span>
						</div>
						<Storybook />
					</div>
					<section className="welcome-form">
						<h2>
							{l("Start Learning|سیکھنا شروع کریں|سکھنا شروع کرو")}
						</h2>
						<p style={{ marginTop: 0 }}>
							{l(
								"Pick your profile or create a new nickname below.|اپنا پروفائل چنیں یا نیا نام بنائیں۔|اپنا پروفائل چنو یا نواں ناں بناؤ۔",
							)}
						</p>
						{list.length > 0 && (
							<div className="stack" style={{ marginBottom: 14 }}>
								{list.map((r) => (
									<button
										key={r.id}
										type="button"
										className="profile-pick"
										onClick={() => selectProfile(r)}
									>
										<span style={{ fontSize: 22 }}>{faces[r.face] || "🦊"}</span>
										<strong>{r.name}</strong>
										{r.id === "demo" && (
											<span className="tag purple">
												{l("Demo|نمونہ|نمونہ")}
											</span>
										)}
										<ArrowRight style={{ marginInlineStart: "auto" }} />
									</button>
								))}
							</div>
						)}
						{profileForm}
						{!list.some((r) => r.id === "demo") && (
							<button
								type="button"
								style={{ width: "100%", marginTop: 8 }}
								onClick={() => {
									const demo = blankProfile("Ayesha", 1, lng);
									demo.id = "demo";
									demo.done = [0, 1];
									demo.lesson = 2;
									demo.completedLessons = ["maths-u1-l1", "english-u1-l1"];
									demo.recentLessons = [
										{
											slug: "science",
											lessonId: "science-u4-l1",
											title: "The Water Cycle|پانی کا چکر|پانی دا چکر",
											date: day(),
										},
									];
									demo.h = [0, 1, 2, 3, 4, 5].map((i) => ({
										t: i % 2,
										id: i,
										ok: i !== 3,
										date: day(1),
									}));
									demo.results = [
										{ uid: "demo-1", date: day(1), score: 5, size: 6 },
									];
									saveList([...list, demo]);
									selectProfile(demo);
								}}
							>
								{l("Try Demo Learner|نمونہ طالب علم آزمائیں|نمونہ شاگرد ویکھو")}
							</button>
						)}
						<div className="privacy-note">
							<ShieldCheck
								size={16}
								style={{ verticalAlign: "middle", marginInlineEnd: 6, color: "#0C8A5B" }}
							/>
							{privacyShort}
						</div>
					</section>
				</div>
			</main>
		);
	}

	// Metrics for active learner
	const totalLessons = manifest
		? manifest.subjects.reduce((sum, s) => sum + s.lessonCount, 0)
		: 72;
	const completedCount = (profile.completedLessons || []).length;
	const savedCount = (profile.savedLessons || []).length;
	const mistakesList = profile.mistakes || [];
	const recentList = profile.recentLessons || [];
	const mathStats = stats(profile.h);
	const mathTopicStats = mathTopics.map((t) => stats(profile.h, t));
	const weakTopics = mathTopics.filter((t) => mathTopicStats[t].weak);
	const totalDownloadedBytes = Object.values(downloaded).reduce(
		(a, b) => a + b,
		0,
	);
	const totalPackBytes = manifest
		? manifest.subjects.reduce((a, s) => a + s.bytes, 0)
		: 0;
	const activeSession = profile.quiz;

	const startAdaptiveQuiz = (topic = -1) => {
		if (!legacyPack) {
			navigate("2");
			return;
		}
		if (
			activeSession &&
			!confirm(l("Replace unfinished quiz?|جاری مشق بدلیں؟|چلدی مشق بدلو؟"))
		) {
			return;
		}
		const fresh: Session = {
			topic,
			ids: [],
			answers: [],
			draft: "",
			size: topic < 0 ? 10 : 3,
		};
		fresh.ids.push(pick(legacyPack.bank, fresh, profile.h));
		updateProfile({ quiz: fresh });
		navigate("math-quiz");
	};

	const renderDownloadManager = () => (
		<section id="offline-packs">
			<div className="between">
				<div>
					<h2 style={{ margin: 0 }}>
						{l("Offline Downloads|آف لائن ڈاؤن لوڈ|آف لائن ڈاؤن لوڈ")}
					</h2>
					<p style={{ margin: "4px 0 0", fontSize: 14 }}>
						{l(
							"Save small subject packs once to study anytime without internet.",
							"انٹرنیٹ کے بغیر پڑھنے کے لیے چھوٹے مضمون پیک ایک بار محفوظ کریں۔",
							"انٹرنیٹ توں بناں پڑھن لئی چھوٹے پیک اک واری سانبھ لو۔",
						)}
					</p>
				</div>
				<button
					type="button"
					className="primary"
					disabled={busySlug === "all" || !online}
					onClick={downloadAll}
				>
					<CloudDownload />
					{busySlug === "all"
						? l("Downloading…|محفوظ ہو رہا ہے…|محفوظ ہو ریا اے…")
						: `${l("Download All|سب ڈاؤن لوڈ کریں|سارے ڈاؤن لوڈ کرو")} (${formatBytes(totalPackBytes)})`}
				</button>
			</div>

			{downloadNotice && (
				<div className={`banner ${downloadNotice.kind}`} role="status">
					<Check />
					<span>{downloadNotice.text}</span>
				</div>
			)}

			{!manifest ? (
				<div className="empty-state">
					<p>
						{manifestError
							? l(
									"Could not load subject list right now.|مضامین کی فہرست نہیں کھل سکی۔|مضموناں دی لسٹ نہیں کھلی۔",
								)
							: l("Loading subjects…|مضامین لوڈ ہو رہے ہیں…|لوڈ ہو ریا اے…")}
					</p>
					{manifestError && (
						<button type="button" onClick={loadManifest}>
							<RotateCcw />
							{l("Retry|دوبارہ کوشش کریں|فیر کوشش کرو")}
						</button>
					)}
				</div>
			) : (
				<div style={{ marginTop: 12 }}>
					<div className="subject-meta">
						<span>
							{Object.keys(downloaded).length}/{manifest.subjects.length}{" "}
							{l("packs saved offline|پیک آف لائن محفوظ|پیک آف لائن محفوظ")}
						</span>
						<span>{formatBytes(totalDownloadedBytes)}</span>
					</div>
					<progress
						max={manifest.subjects.length}
						value={Object.keys(downloaded).length}
						style={{ marginBottom: 14 }}
					/>

					{manifest.subjects.map((sub) => {
						const bytes = downloaded[sub.slug] || 0;
						const isBusy = busySlug === sub.slug || busySlug === "all";
						return (
							<div className="dl-row" key={sub.slug}>
								<div>
									<strong dir="auto">{l(sub.title)}</strong>
									<div style={{ fontSize: 13, color: "var(--muted)" }}>
										{sub.lessonCount} {l("lessons|اسباق|سبق")} ·{" "}
										{sub.questionCount} {l("questions|سوالات|سوال")} ·{" "}
										{formatBytes(bytes || sub.bytes)}
									</div>
								</div>
								<div className="row">
									{bytes > 0 ? (
										<>
											<span className="tag done">
												<Check size={13} />
												{l("Saved|محفوظ|محفوظ")}
											</span>
											<button
												type="button"
												onClick={() => removeSubject(sub.slug)}
											>
												<Trash2 />
												{l("Remove|ہٹائیں|ہٹاؤ")}
											</button>
										</>
									) : (
										<button
											type="button"
											disabled={isBusy || !online}
											onClick={() => downloadSubject(sub.slug)}
										>
											<CloudDownload />
											{isBusy
												? l("Saving…|محفوظ ہو رہا ہے…|محفوظ ہو ریا اے…")
												: l("Download|ڈاؤن لوڈ|ڈاؤن لوڈ")}
										</button>
									)}
								</div>
							</div>
						);
					})}

					{legacySaved > 0 && (
						<div className="dl-row">
							<div>
								<strong>
									{l(
										"Adaptive Maths Bank (72 extra questions)|اضافی ریاضی سوال بینک (72 سوالات)|وادھو حساب سوال بینک",
									)}
								</strong>
								<div style={{ fontSize: 13, color: "var(--muted)" }}>
									{formatBytes(legacySaved)}
								</div>
							</div>
							<span className="tag done">
								<Check size={13} />
								{l("Saved|محفوظ|محفوظ")}
							</span>
						</div>
					)}
				</div>
			)}

			<div className="banner info" style={{ marginTop: 14 }}>
				<Wifi />
				<div>
					<strong>
						{l(
							"What needs internet?|کس چیز کے لیے انٹرنیٹ چاہیے؟|کیہدے لئی انٹرنیٹ چاہیدا اے؟",
						)}
					</strong>
					<p>
						{l(
							"Downloading new packs needs internet once. After saving, all lessons, diagrams and quizzes work offline. Any future AI tutor feature will always require an internet connection and a secure server.",
							"نئے پیک ڈاؤن لوڈ کرنے کے لیے ایک بار انٹرنیٹ چاہیے۔ محفوظ ہونے کے بعد اسباق اور مشقیں آف لائن چلتی ہیں۔ کسی بھی آن لائن AI مدد کے لیے انٹرنیٹ ضروری ہوگا۔",
							"پیک اک وار ڈاؤن لوڈ کرن لئی انٹرنیٹ چاہیدا اے۔ فیر سب کجھ آف لائن چلدا اے۔ آن لائن AI لئی انٹرنیٹ لوڑی دا ہووے گا۔",
						)}
					</p>
				</div>
			</div>
		</section>
	);

	const renderMistakes = () => (
		<section id="mistakes">
			<div className="between">
				<div>
					<h2 style={{ margin: 0 }}>
						{l("My Mistakes|میری غلطیاں|میریاں غلطیاں")}
					</h2>
					<p style={{ margin: "4px 0 0", fontSize: 14 }}>
						{l(
							"Review questions you missed and try them again to master them!",
							"جن سوالوں کے جواب غلط ہوئے انہیں دوبارہ حل کر کے پکا کریں۔",
							"غلط سوال فیر حل کر کے پکے کرو۔",
						)}
					</p>
				</div>
				<span className={`tag ${mistakesList.length ? "danger" : "done"}`}>
					{mistakesList.length} {l("to review|باقی|باقی")}
				</span>
			</div>

			{mistakeRetry && (
				<div
					style={{
						marginTop: 14,
						padding: 16,
						borderRadius: 16,
						background: "var(--surface-alt)",
						border: "1.5px solid var(--primary)",
					}}
				>
					<div className="between">
						<small>{l("Retry Question|سوال دوبارہ حل کریں|فیر حل کرو")}</small>
						<button
							type="button"
							className="ghost-btn"
							onClick={() => setMistakeRetry(null)}
						>
							{l("Close|بند کریں|بند کرو")}
						</button>
					</div>
					<QuestionCard
						key={mistakeRetry.id}
						q={{
							id: mistakeRetry.id,
							type: mistakeRetry.type,
							prompt: mistakeRetry.prompt,
							options: mistakeRetry.options,
							answer: mistakeRetry.answer,
							explain: mistakeRetry.explain,
						}}
						l={l}
						onAnswered={(ok) => {
							if (ok) {
								updateProfile({
									mistakes: (profile.mistakes || []).filter(
										(m) => m.id !== mistakeRetry.id,
									),
								});
							}
						}}
						onNext={() => setMistakeRetry(null)}
						nextLabel={l("Done|مکمل|مکمل")}
					/>
				</div>
			)}

			{mistakesList.length === 0 ? (
				<div className="empty-state">
					<Check color="#0C8A5B" />
					<p>
						{l(
							"No mistakes waiting right now! Keep practising.",
							"ابھی کوئی غلط سوال باقی نہیں۔ شاباش، سیکھتے رہیں!",
							"ہن کوئی غلط سوال باقی نہیں۔ شاباش!",
						)}
					</p>
				</div>
			) : (
				mistakesList.slice(0, 12).map((m) => (
					<div className="mistake-card" key={m.id}>
						<div className="between">
							<div style={{ flex: 1 }}>
								<div style={{ fontWeight: 700 }} dir="auto">
									{l(m.prompt)}
								</div>
								<small>{m.date}</small>
							</div>
							<div className="row">
								<button
									type="button"
									className="primary"
									onClick={() => setMistakeRetry(m)}
								>
									<RotateCcw />
									{l("Try Again|دوبارہ کوشش|فیر کوشش")}
								</button>
								<button
									type="button"
									onClick={() => openLesson(m.slug, m.lessonId)}
								>
									{l("Lesson|سبق|سبق")}
								</button>
							</div>
						</div>
					</div>
				))
			)}
		</section>
	);

	function renderContent() {
		if (!profile) return null;

		// Subject Overview Page
		if (route.view === "subject") {
			const sub = manifest?.subjects.find((s) => s.slug === route.slug);
			if (!sub) {
				return (
					<section className="empty-state">
						<p>{l("Subject not found.|مضمون نہیں ملا۔|مضمون نہیں لبھیا۔")}</p>
						<button type="button" onClick={() => navigate("1")}>
							{l("Back to Subjects|مضامین پر واپس|مضموناں تے واپس")}
						</button>
					</section>
				);
			}
			return (
				<CourseView
					sub={sub}
					downloadedBytes={downloaded[sub.slug] || 0}
					downloading={busySlug === sub.slug}
					p={profile}
					l={l}
					onBack={() => navigate("1")}
					onOpenLesson={(lessonId) => openLesson(sub.slug, lessonId)}
					onOpenUnitQuiz={(unitId) =>
						navigate(`unit-quiz/${sub.slug}/${unitId}`)
					}
					onDownload={() => downloadSubject(sub.slug)}
					onRemove={() => removeSubject(sub.slug)}
				/>
			);
		}

		// Full Lesson Reader
		if (route.view === "lesson") {
			const pack = loadedPacks[route.slug];
			if (!pack) {
				return (
					<section className="empty-state">
						<CloudDownload />
						<p>
							{online
								? l("Loading lesson…|سبق لوڈ ہو رہا ہے…|سبق لوڈ ہو ریا اے…")
								: l(
										"This subject has not been downloaded for offline use yet.",
										"یہ مضمون ابھی آف لائن کے لیے محفوظ نہیں ہوا۔",
										"ایہ مضمون ہلے آف لائن محفوظ نہیں ہویا۔",
									)}
						</p>
						<button type="button" onClick={() => navigate("2")}>
							{l("Go to Downloads|ڈاؤن لوڈ پر جائیں|ڈاؤن لوڈ تے جاؤ")}
						</button>
					</section>
				);
			}
			return (
				<LessonView
					pack={pack}
					lessonId={route.lessonId}
					p={profile}
					l={l}
					update={updateProfile}
					onBack={() => navigate(`subject/${pack.slug}`)}
					onOpenLesson={(id) => openLesson(pack.slug, id)}
					onOpenUnitQuiz={(unitId) =>
						navigate(`unit-quiz/${pack.slug}/${unitId}`)
					}
				/>
			);
		}

		// Unit Quiz View
		if (route.view === "unit-quiz") {
			const pack = loadedPacks[route.slug];
			const unit = pack?.units.find((u) => u.id === route.unitId);
			if (!pack || !unit) {
				return (
					<section className="empty-state">
						<p>
							{online
								? l("Loading quiz…|مشق لوڈ ہو رہی ہے…|مشق لوڈ ہو رہی اے…")
								: l(
										"Download this subject first to open quizzes offline.",
										"آف لائن مشق کے لیے پہلے یہ مضمون ڈاؤن لوڈ کریں۔",
										"پہلاں ایہ مضمون ڈاؤن لوڈ کرو۔",
									)}
						</p>
						<button type="button" onClick={() => navigate("2")}>
							{l("Downloads|ڈاؤن لوڈ|ڈاؤن لوڈ")}
						</button>
					</section>
				);
			}
			return (
				<UnitQuizView
					pack={pack}
					unit={unit}
					p={profile}
					l={l}
					update={updateProfile}
					onBack={() => navigate(`subject/${pack.slug}`)}
					onOpenLesson={(lessonId) => openLesson(pack.slug, lessonId)}
				/>
			);
		}

		// Adaptive Maths Quiz (preserved from original app!)
		if (route.view === "math-quiz" && legacyPack && activeSession) {
			const j = activeSession.ids.length - 1;
			const q = legacyPack.bank[activeSession.ids[j]];
			return (
				<div className="reader view-enter">
					<section key={j}>
						<small>
							{l(legacyPack.lessons[q.t][0])} ·{" "}
							{l(
								[
									"Easy|آسان|سوکھا",
									"Medium|درمیانہ|درمیانہ",
									"Challenge|مشکل|اوکھا",
								][q.d],
							)}{" "}
							· {j + 1}/{activeSession.size}
						</small>
						<progress
							value={j + 1}
							max={activeSession.size}
							style={{ margin: "10px 0 16px" }}
						/>
						<AdaptiveAnswer
							q={q}
							l={l}
							session={activeSession}
							save={(quiz) => updateProfile({ quiz })}
							next={(ok) => {
								const h = [
									...profile.h,
									{ id: q.id, t: q.t, ok, date: day() },
								];
								if (activeSession.ids.length === activeSession.size) {
									const score = activeSession.ids.filter((qid, i) =>
										check(legacyPack.bank[qid], activeSession.answers[i]),
									).length;
									updateProfile({
										h,
										quiz: undefined,
										results: [
											{
												uid: crypto.randomUUID(),
												score,
												date: day(),
												size: activeSession.size,
											},
											...profile.results,
										],
									});
									navigate("math-result");
								} else {
									updateProfile({
										h,
										quiz: {
											...activeSession,
											ids: [
												...activeSession.ids,
												pick(legacyPack.bank, activeSession, h),
											],
											draft: "",
										},
									});
								}
							}}
						/>
					</section>
				</div>
			);
		}

		if (route.view === "math-result" && profile.results.length) {
			return (
				<div className="reader view-enter">
					<section className="center">
						<Medal size={54} color="#d9a866" />
						<h1>
							{profile.results[0].score} / {profile.results[0].size}
						</h1>
						<p>{l("Keep exploring!|سیکھتے رہیں!|سکھدے رہو!")}</p>
						<div className="row" style={{ justifyContent: "center" }}>
							<button
								type="button"
								className="primary"
								onClick={() => startAdaptiveQuiz()}
							>
								<RotateCcw />
								{l("Try Again|دوبارہ کوشش|فیر کوشش")}
							</button>
							<button type="button" onClick={() => navigate("3")}>
								{l("Back to Practice|مشق پر واپس|مشق تے واپس")}
							</button>
						</div>
					</section>
				</div>
			);
		}

		// Subjects Page
		if (route.view === "1") {
			return (
				<div className="view-enter">
					<SubjectShelf
						manifest={manifest}
						downloaded={downloaded}
						p={profile}
						l={l}
						search
						onOpenSubject={(slug) => navigate(`subject/${slug}`)}
						onOpenLesson={openLesson}
					/>
				</div>
			);
		}

		// My Learning Page (Bookmarks, Recent & Offline Downloads)
		if (route.view === "2") {
			const bookmarks = (profile.savedLessons || [])
				.map((id) => {
					for (const sub of manifest?.subjects || []) {
						const les = sub.units
							.flatMap((u) => u.lessons)
							.find((x) => x.id === id);
						if (les) return { slug: sub.slug, subject: sub.title, les };
					}
					return null;
				})
				.filter((x): x is NonNullable<typeof x> => !!x);

			return (
				<div className="view-enter">
					<h1>{l("My Learning|میری تعلیم|میری پڑھائی")}</h1>
					<p>
						{l(
							"Pick up where you left off, open saved bookmarks, or manage offline packs.",
							"جہاں سے چھوڑا تھا وہاں سے شروع کریں، محفوظ اسباق کھولیں یا آف لائن پیک سنبھالیں۔",
							"جتھے چھڈیا سی اوتھوں شروع کرو، نشانی والے سبق کھولو یا آف لائن پیک سانبھو۔",
						)}
					</p>

					<div className="two-col">
						<section>
							<div className="between">
								<h2 style={{ margin: 0 }}>
									<Bookmark size={20} />{" "}
									{l("Bookmarked Lessons|محفوظ اسباق|نشانی والے سبق")}
								</h2>
								<span className="tag warn">{bookmarks.length}</span>
							</div>
							{bookmarks.length === 0 ? (
								<div className="empty-state">
									<Bookmark />
									<p>
										{l(
											"Tap Bookmark inside any lesson to save it here.",
											"کسی بھی سبق کو یہاں محفوظ کرنے کے لیے نشانی لگائیں۔",
											"کسے وی سبق نوں نشانی لا کے ایتھے رکھو۔",
										)}
									</p>
								</div>
							) : (
								bookmarks.map(({ slug, subject, les }) => (
									<div className="lesson-row" key={les.id}>
										<button
											type="button"
											className="lesson-link"
											onClick={() => openLesson(slug, les.id)}
										>
											<span className="lesson-title-wrap">
												<strong dir="auto">{l(les.title)}</strong>
												<small>{l(subject)}</small>
											</span>
											<ArrowRight />
										</button>
									</div>
								))
							)}
						</section>

						<section>
							<div className="between">
								<h2 style={{ margin: 0 }}>
									<Clock size={20} />{" "}
									{l("Recently Opened|حال ہی میں کھولے گئے|حال وچ کھلے")}
								</h2>
							</div>
							{recentList.length === 0 ? (
								<div className="empty-state">
									<Clock />
									<p>
										{l(
											"Lessons you open will appear here for quick access.",
											"جو اسباق آپ کھولیں گے وہ یہاں نظر آئیں گے۔",
											"کھلے سبق ایتھے دسن گے۔",
										)}
									</p>
								</div>
							) : (
								recentList.slice(0, 5).map((item) => (
									<div className="lesson-row" key={item.lessonId}>
										<button
											type="button"
											className="lesson-link"
											onClick={() => openLesson(item.slug, item.lessonId)}
										>
											<span className="lesson-title-wrap">
												<strong dir="auto">{l(item.title)}</strong>
												<small>{item.date}</small>
											</span>
											<ArrowRight />
										</button>
									</div>
								))
							)}
						</section>
					</div>

					{renderDownloadManager()}
				</div>
			);
		}

		// Practice Page (Unit Quizzes, My Mistakes & Adaptive Maths)
		if (route.view === "3") {
			return (
				<div className="view-enter">
					<h1>{l("Practice & Quizzes|مشق اور امتحانات|مشق تے ٹیسٹ")}</h1>
					<p>
						{l(
							"Test yourself with multiple-choice, true/false, fill-in-the-blank and matching quizzes.",
							"کثیر الانتخابی، درست/غلط، خالی جگہ اور جوڑے ملانے کی مشق کریں۔",
							"MCQ، ٹھیک/غلط، خالی تھاں تے جوڑے ملاؤن دی مشق کرو۔",
						)}
					</p>

					{renderMistakes()}

					<section>
						<div className="between">
							<div>
								<h2 style={{ margin: 0 }}>
									{l(
										"Quick Adaptive Maths Quiz|ریاضی کی تیز مشق|حساب دی تیز مشق",
									)}
								</h2>
								<p style={{ margin: "4px 0 0", fontSize: 14 }}>
									{l(
										"Difficulty automatically adjusts as you answer!",
										"آپ کے جوابات کے مطابق مشکل کی سطح خود بدلتی ہے۔",
										"تہاڈے جواباں نال لیول خود بدلدا اے۔",
									)}
								</p>
							</div>
							<button
								type="button"
								className="primary"
								onClick={() =>
									activeSession
										? navigate("math-quiz")
										: startAdaptiveQuiz()
								}
							>
								{activeSession
									? l("Resume Quiz|مشق جاری رکھیں|مشق جاری رکھو")
									: l("Start 10-Question Quiz|10 سوالات شروع کریں|10 سوال شروع کرو")}
							</button>
						</div>
						{!legacyPack && (
							<p className="privacy-note">
								{l(
									"Connect once or download Maths in My Learning to enable the extra 72-question adaptive quiz.",
									"اضافی 72 سوالات کے لیے ایک بار انٹرنیٹ جوڑ کر ریاضی محفوظ کریں۔",
									"وادھو 72 سوالاں لئی حساب ڈاؤن لوڈ کرو۔",
								)}
							</p>
						)}
					</section>

					{manifest && (
						<section>
							<h2>
								{l("Chapter Quizzes|ابواب کی مشقیں|باباں دیاں مشقاں")}
							</h2>
							<div className="courses">
								{manifest.subjects.map((sub) => (
									<div
										key={sub.slug}
										className="unit-card"
										style={{ margin: 0, borderTop: `4px solid ${courseColor(sub.slug)}` }}
									>
										<h3 style={{ marginTop: 0 }} dir="auto">
											{l(sub.title)}
										</h3>
										<div className="stack">
											{sub.units.map((u, idx) => {
												const sc = profile.unitScores?.[u.id];
												return (
													<button
														key={u.id}
														type="button"
														style={{
															justifyContent: "space-between",
															textAlign: "start",
															fontSize: 13.5,
														}}
														onClick={() =>
															navigate(`unit-quiz/${sub.slug}/${u.id}`)
														}
													>
														<span>
															{idx + 1}. {l(u.title)}
														</span>
														{sc && (
															<span className="tag done">
																{sc.score}/{sc.total}
															</span>
														)}
													</button>
												);
											})}
										</div>
									</div>
								))}
							</div>
						</section>
					)}
				</div>
			);
		}

		// Progress Page
		if (route.view === "4") {
			const dates = [...new Set(profile.h.map((r) => r.date))]
				.sort()
				.reverse();
			let streak = 0;
			const offset = dates.includes(day()) ? 0 : 1;
			while (dates.includes(day(streak + offset))) streak++;
			const quizHistory = [
				...(profile.packResults || []),
				...profile.results.map((r) => ({
					uid: r.uid,
					slug: "maths",
					title: l("Adaptive Maths Quiz|ریاضی مشق|حساب مشق"),
					score: r.score,
					total: r.size,
					date: r.date,
				})),
			].slice(0, 10);

			return (
				<div className="view-enter">
					<h1>{l("Your Progress|آپ کی پیش رفت|تہاڈی ترقی")}</h1>

					<div className="stats-grid">
						<div className="stat-card">
							<small>{l("Lessons Complete|مکمل اسباق|مکمل سبق")}</small>
							<h2>
								{completedCount}/{totalLessons}
							</h2>
							<progress max={totalLessons} value={completedCount} />
						</div>
						<div className="stat-card">
							<small>{l("Quizzes Taken|کل امتحانات|کل ٹیسٹ")}</small>
							<h2>{quizHistory.length}</h2>
							<progress
								max={10}
								value={Math.min(10, quizHistory.length)}
								style={{ ["--bar-color" as string]: "#95532f" }}
							/>
						</div>
						<div className="stat-card">
							<small>{l("Maths Accuracy|ریاضی درستگی|حساب درستگی")}</small>
							<h2>{mathStats.n ? `${mathStats.rate}%` : "—"}</h2>
							<progress
								max={100}
								value={mathStats.rate}
								style={{ ["--bar-color" as string]: "#0C8A5B" }}
							/>
						</div>
						<div className="stat-card">
							<small>{l("Learning Streak|مسلسل دن|لگاتار دن")}</small>
							<h2>{streak}</h2>
							<progress
								max={7}
								value={Math.min(7, streak)}
								style={{ ["--bar-color" as string]: "#d9a866" }}
							/>
						</div>
					</div>

					<section>
						<h2>{l("Subject-wise Progress|مضمون کے لحاظ سے پیش رفت|مضمون دی ترقی")}</h2>
						{manifest?.subjects.map((sub) => {
							const done = countSubjectDone(profile, sub);
							const pct = Math.round((done / sub.lessonCount) * 100);
							return (
								<div key={sub.slug} style={{ margin: "14px 0" }}>
									<div className="subject-meta">
										<strong style={{ color: "var(--ink)", fontSize: 15 }}>
											{l(sub.title)}
										</strong>
										<span>
											{done}/{sub.lessonCount} ({pct}%)
										</span>
									</div>
									<progress
										max={sub.lessonCount}
										value={done}
										style={{ ["--bar-color" as string]: courseColor(sub.slug) }}
									/>
								</div>
							);
						})}
					</section>

					{renderMistakes()}

					<div className="two-col">
						<section>
							<h2>
								{l(
									"Recently Completed Lessons|حال ہی میں مکمل اسباق|حال وچ مکمل سبق",
								)}
							</h2>
							{(profile.completedLessons || []).length === 0 ? (
								<p>
									{l(
										"Complete a lesson to see it listed here.",
										"مکمل ہونے والے اسباق یہاں نظر آئیں گے۔",
										"مکمل سبق ایتھے دسن گے۔",
									)}
								</p>
							) : (
								[...(profile.completedLessons || [])]
									.reverse()
									.slice(0, 6)
									.map((lessonId) => {
										let found: {
											slug: string;
											title: string;
											subject: string;
										} | null = null;
										for (const sub of manifest?.subjects || []) {
											const les = sub.units
												.flatMap((u) => u.lessons)
												.find((x) => x.id === lessonId);
											if (les) {
												found = {
													slug: sub.slug,
													title: les.title,
													subject: sub.title,
												};
												break;
											}
										}
										if (!found) return null;
										return (
											<div className="lesson-row" key={lessonId}>
												<button
													type="button"
													className="lesson-link"
													onClick={() => openLesson(found.slug, lessonId)}
												>
													<span className="lesson-num done">
														<Check size={15} />
													</span>
													<span className="lesson-title-wrap">
														<strong dir="auto">{l(found.title)}</strong>
														<small>{l(found.subject)}</small>
													</span>
													<ArrowRight />
												</button>
											</div>
										);
									})
							)}
						</section>

						<section>
							<h2>{l("Recent Quiz Scores|حالیہ نتائج|حالیہ نمبر")}</h2>
							{quizHistory.length === 0 ? (
								<p>
									{l(
										"Take a quiz in Practice to see your scores here.",
										"اپنے نتائج دیکھنے کے لیے مشق صفحے پر امتحان دیں۔",
										"نمبر ویکھن لئی ٹیسٹ دیو۔",
									)}
								</p>
							) : (
								quizHistory.map((r) => (
									<div className="dl-row" key={r.uid}>
										<div>
											<strong>{r.title}</strong>
											<div style={{ fontSize: 12.5, color: "var(--muted)" }}>
												{r.date}
											</div>
										</div>
										<span className="tag done">
											{r.score}/{r.total}
										</span>
									</div>
								))
							)}
						</section>
					</div>

					<section>
						<h2>{l("Achievements|کامیابیاں|کامیابیاں")}</h2>
							<div className="badge-grid">
								{[
									{
										name: "First Lesson|پہلا سبق|پہلا سبق",
										earned: completedCount >= 1,
									},
									{
										name: "5 Lessons|5 اسباق|5 سبق",
										earned: completedCount >= 5,
									},
									{
										name: "Quiz Starter|پہلی مشق|پہلی مشق",
										earned: quizHistory.length >= 1,
									},
									{
										name: "Saved Bookmark|نشانی لگائی|نشانی لائی",
										earned: savedCount >= 1,
									},
									{
										name: "Offline Ready|آف لائن تیار|آف لائن تیار",
										earned: Object.keys(downloaded).length >= 1,
									},
									{
										name: "Explorer|ماہر طالب علم|ماہر شاگرد",
										earned: completedCount >= 12,
									},
								].map((b) => (
									<span
										key={b.name}
										className={`badge-pill ${b.earned ? "earned" : ""}`}
									>
										<Medal
											size={16}
											color={b.earned ? "#D97706" : "#9CA3AF"}
										/>
										{l(b.name)}
									</span>
								))}
							</div>
							{weakTopics.length > 0 && (
								<div style={{ marginTop: 16 }}>
									<h3>{l("Maths Topics to Revise|ریاضی میں دہرائی|حساب دہرائی")}</h3>
									{weakTopics.map((t) => (
										<div key={t} className="row">
											<span>
												{legacyPack
													? l(legacyPack.lessons[t][0])
													: mathTopics[t]}{" "}
												({l(levels[mathTopicStats[t].rank])})
											</span>
											<button
												type="button"
												onClick={() => startAdaptiveQuiz(t)}
											>
												{l("Practise|مشق|مشق")}
											</button>
										</div>
									))}
							</div>
						)}
					</section>
				</div>
			);
		}

		// Settings & Privacy Page
		if (route.view === "8") {
			return (
				<div className="reader view-enter">
					<h1>{l("Settings & Privacy|ترتیبات اور رازداری|سیٹنگاں تے رازداری")}</h1>

					<section>
						<h2>{l("Language|زبان|بولی")}</h2>
						<p>
							{l(
								"Changing language never erases your saved lessons or progress.",
								"زبان بدلنے سے آپ کی پیش رفت یا محفوظ اسباق نہیں مٹتے۔",
								"بولی بدلن نال تہاڈی ترقی نہیں مٹدی۔",
							)}
						</p>
						{languageSelect}
					</section>

					<section>
						<h2>{l("Learner Profile|طالب علم کا پروفائل|شاگرد دا پروفائل")}</h2>
						{profileForm}
						<div className="row" style={{ marginTop: 14 }}>
							<button type="button" onClick={() => selectProfile()}>
								{l("Switch Learner|طالب علم بدلیں|شاگرد بدلو")}
							</button>
							<button
								type="button"
								className="danger-btn"
								onClick={() => {
									if (
										confirm(
											l(
												"Delete this profile and all its saved progress?",
												"یہ پروفائل اور اس کی تمام پیش رفت مٹا دیں؟",
												"ایہ پروفائل تے ساری ترقی مٹا دیئے؟",
											),
										)
									) {
										saveList(list.filter((r) => r.id !== activeId));
										selectProfile();
									}
								}}
							>
								<Trash2 />
								{l("Delete This Profile|یہ پروفائل مٹائیں|ایہ پروفائل مٹاؤ")}
							</button>
						</div>
					</section>

					<section>
						<h2>
							<ShieldCheck
								size={22}
								color="#0C8A5B"
								style={{ verticalAlign: "middle", marginInlineEnd: 8 }}
							/>
							{l("Privacy & Child Safety|رازداری اور بچوں کا تحفظ|رازداری تے حفاظت")}
						</h2>
						<ul style={{ color: "var(--muted)", lineHeight: 1.9, paddingInlineStart: 20 }}>
							<li>
								{l(
									"We only save a nickname, avatar, language choice, completed lessons, bookmarks, and quiz progress on this device.",
									"اس ڈیوائس پر صرف آپ کا نک نیم، تصویر، زبان، مکمل اسباق، نشانیاں اور مشق کا نتیجہ محفوظ ہوتا ہے۔",
									"صرف ناں، تصویر، بولی، مکمل سبق تے مشقاں محفوظ ہوندیاں نیں۔",
								)}
							</li>
							<li>
								{l(
									"We do NOT ask for full names, emails, phone numbers, home addresses, or locations.",
									"ہم پورا نام، ای میل، فون نمبر، گھر کا پتہ یا لوکیشن نہیں مانگتے۔",
									"اسی پورا ناں، ای میل یا فون نہیں منگدے۔",
								)}
							</li>
							<li>
								{l(
									"Each learner profile stays private and separate from other profiles on the same device.",
									"ہر طالب علم کا پروفائل الگ اور نجی رہتا ہے۔",
									"ہر شاگرد دا ڈیٹا وکھرا رہندا اے۔",
								)}
							</li>
							<li>
								{l(
									"There are no ads, no public chat, no stranger messaging, and no public leaderboards.",
									"اس میں کوئی اشتہار، پبلک چیٹ یا اجنبیوں کے پیغامات نہیں ہیں۔",
									"ایتھے کوئی اشتہار یا چیٹ نہیں اے۔",
								)}
							</li>
							<li>
								{l(
									"If an online AI helper is ever added later, its API key will stay securely on a server and it will clearly show that internet is required.",
									"اگر مستقبل میں AI مدد شامل کی جائے تو اس کی چابی محفوظ سرور پر رہے گی اور واضح بتایا جائے گا کہ انٹرنیٹ درکار ہے۔",
									"آؤن والے ویلے وچ AI لئی انٹرنیٹ دی لوڑ ہووے گی۔",
								)}
							</li>
						</ul>
						<button
							type="button"
							className="danger-btn"
							onClick={async () => {
								if (
									confirm(
										l(
											"Clear ALL profiles, progress, and downloaded offline packs on this device?",
											"کیا اس ڈیوائس سے تمام پروفائلز، پیش رفت اور ڈاؤن لوڈ پیک مٹا دیں؟",
											"کی سارے پروفائل تے ڈاؤن لوڈ پیک مٹا دیئے؟",
										),
									)
								) {
									try {
										localStorage.removeItem(STORAGE_KEY);
										localStorage.removeItem("active");
										if ("caches" in window) {
											await caches.delete(PACK_CACHE);
											await caches.delete(LEGACY_CACHE);
										}
									} catch {
										// Ignore storage errors
									}
									setDownloaded({});
									setLegacySaved(0);
									setList([]);
									setActiveId("");
									navigate("0");
								}
							}}
						>
							<Trash2 />
							{l(
								"Clear All Device Data|تمام ڈیٹا صاف کریں|سارا ڈیٹا صاف کرو",
							)}
						</button>
					</section>
				</div>
			);
		}

		// Default: Home Dashboard ("0")
		const latest = recentList[0];
		return (
			<div className="view-enter">
				<div className="hero">
					<div>
						<small>
							<GraduationCap size={16} />{" "}
							{l("GRADE 5 · STUDENT DASHBOARD|جماعت پنجم · ڈیش بورڈ|پنجویں جماعت · ڈیش بورڈ")}
						</small>
						<h1>
							{l("Salaam|سلام|سلام")}, {profile.name}!
						</h1>
						<p>
							{latest
								? `${l("Continue:|جاری رکھیں:|جاری رکھو:")} ${l(latest.title)}`
								: l(
										"Pick a subject below to begin your Grade 5 learning journey.",
										"اپنا تعلیمی سفر شروع کرنے کے لیے نیچے سے مضمون چنیں۔",
										"سکھنا شروع کرن لئی تھلوں مضمون چنو۔",
									)}
						</p>
						<div className="row">
							<button
								type="button"
								className="accent-btn"
								onClick={() =>
									latest
										? openLesson(latest.slug, latest.lessonId)
										: navigate("subject/maths")
								}
							>
								{latest
									? l("Continue Learning|سیکھنا جاری رکھیں|سکھنا جاری رکھو")
									: l("Start Learning|سیکھنا شروع کریں|سکھنا شروع کرو")}
								<ArrowRight />
							</button>
							<button
								type="button"
								style={{
									background: "rgba(255,255,255,0.16)",
									borderColor: "rgba(255,255,255,0.35)",
									color: "#fffcf6",
								}}
								onClick={() => navigate("2")}
							>
								<CloudDownload />
								{l("Offline Packs|آف لائن پیک|آف لائن پیک")}
							</button>
						</div>
					</div>
					<img src="./hills.svg" alt={l("Open book beneath mountains and sun|کھلی کتاب اور پہاڑوں کی تصویر|کھلی کتاب دی تصویر")} />
				</div>

				<div className="stats-grid">
					<div className="stat-card">
						<small>{l("Lessons Complete|مکمل اسباق|مکمل سبق")}</small>
						<h2>
							{completedCount}/{totalLessons}
						</h2>
						<progress max={totalLessons} value={completedCount} />
					</div>
					<div className="stat-card">
						<small>{l("Offline Packs|آف لائن پیک|آف لائن پیک")}</small>
						<h2>{Object.keys(downloaded).length}/6</h2>
						<progress
							max={6}
							value={Object.keys(downloaded).length}
							style={{ ["--bar-color" as string]: "#0C8A5B" }}
						/>
					</div>
					<div className="stat-card">
						<small>{l("Bookmarks|نشانیاں|نشانیاں")}</small>
						<h2>{savedCount}</h2>
						<progress
							max={6}
							value={Math.min(6, savedCount)}
							style={{ ["--bar-color" as string]: "#d9a866" }}
						/>
					</div>
					<div className="stat-card">
						<small>{l("To Review|دہرائی|دہرائی")}</small>
						<h2>{mistakesList.length}</h2>
						<progress
							max={5}
							value={Math.min(5, mistakesList.length)}
							style={{ ["--bar-color" as string]: "#95532f" }}
						/>
					</div>
				</div>

				<SubjectShelf
					manifest={manifest}
					downloaded={downloaded}
					p={profile}
					l={l}
					showViewAll
					onViewAll={() => navigate("1")}
					onOpenSubject={(slug) => navigate(`subject/${slug}`)}
				/>

				<div className="two-col" style={{ marginTop: 18 }}>
					<section>
						<div className="between">
							<h2 style={{ margin: 0 }}>
								{l("Recently Opened Lessons|حال ہی میں کھولے گئے اسباق|حال وچ کھلے سبق")}
							</h2>
							<button
								type="button"
								className="ghost-btn"
								onClick={() => navigate("2")}
							>
								{l("My Learning|میری تعلیم|میری پڑھائی")}
							</button>
						</div>
						{recentList.length === 0 ? (
							<p style={{ marginTop: 10 }}>
								{l(
									"Open any lesson above and it will appear here so you can jump back in easily!",
									"کوئی بھی سبق کھولیں تاکہ آپ آسانی سے واپس آ سکیں۔",
									"کوئی سبق کھولو تے اوہ ایتھے دسے گا۔",
								)}
							</p>
						) : (
							recentList.slice(0, 4).map((item) => (
								<div className="lesson-row" key={item.lessonId}>
									<button
										type="button"
										className="lesson-link"
										onClick={() => openLesson(item.slug, item.lessonId)}
									>
										<span className="lesson-title-wrap">
											<strong dir="auto">{l(item.title)}</strong>
											<small>{item.date}</small>
										</span>
										<ArrowRight />
									</button>
								</div>
							))
						)}
					</section>

					<section>
						<h2 style={{ marginTop: 0 }}>
							{l("Quick Practice|فوری مشق|تیز مشق")}
						</h2>
						<p>
							{mistakesList.length > 0
								? `${mistakesList.length} ${l("missed questions waiting for a retry.|غلط سوالات دوبارہ کوشش کے منتظر ہیں۔|غلط سوال فیر حل کرن لئی نیں۔")}`
								: l(
										"Take a short quiz or save subjects offline for uninterrupted study.",
										"مختصر امتحان دیں یا انٹرنیٹ کے بغیر پڑھنے کے لیے مضامین محفوظ کریں۔",
										"چھوٹی مشق کرو یا مضمون آف لائن محفوظ کرو۔",
									)}
						</p>
						<div className="stack">
							<button
								type="button"
								className="primary"
								onClick={() => navigate("3")}
							>
								<Shapes />
								{mistakesList.length > 0
									? l("Review My Mistakes|غلطیاں دہرائیں|غلطیاں دہراؤ")
									: l("Open Practice Quizzes|مشقیں کھولیں|مشقاں کھولو")}
							</button>
							<button type="button" onClick={() => navigate("4")}>
								<ChartColumn />
								{l("View Progress Report|پیش رفت رپورٹ|ترقی رپورٹ")}
							</button>
						</div>
					</section>
				</div>
			</div>
		);
	}

	return (
		<main>
			<header className="topbar">
				<button
					type="button"
					className="brand-btn"
					onClick={() => navigate("0")}
					aria-label="IlmRaah Home"
				>
					{brand}
				</button>
				<nav className="main-nav" aria-label="Main navigation">
					{navItems.map(({ id, label, Icon }) => {
						const active =
							route.view === id ||
							(id === "1" &&
								(route.view === "subject" || route.view === "lesson")) ||
							(id === "3" &&
								(route.view === "unit-quiz" ||
									route.view === "math-quiz" ||
									route.view === "math-result"));
						return (
							<button
								key={id}
								type="button"
								aria-current={active ? "page" : undefined}
								onClick={() => navigate(id)}
							>
								<Icon />
								<span>{l(label)}</span>
							</button>
						);
					})}
				</nav>
				<div className="header-controls">
					{netBadge}
					{languageSelect}
				</div>
			</header>
			{offlineBanner}
			{storageBanner}
			{renderContent()}
		</main>
	);
}

function AdaptiveAnswer({
	q,
	l,
	session,
	save,
	next,
}: {
	q: Q;
	l: (s: string) => string;
	session: Session;
	save: (s: Session) => void;
	next: (ok: boolean) => void;
}) {
	const [invalid, setInvalid] = useState(false);
	const value = session.draft;
	const answered = session.answers.length === session.ids.length;
	const ok = check(q, value);
	const [prompt, eq] = q.p.split("\n");

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				if (answered) next(!!ok);
				else if (ok === null) setInvalid(true);
				else save({ ...session, answers: [...session.answers, value] });
			}}
		>
			<h2>{l(prompt)}</h2>
			{eq && <h2 dir="ltr">{eq}</h2>}
			<input
				dir="ltr"
				disabled={answered}
				aria-label={l("Answer|جواب|جواب")}
				inputMode="numeric"
				placeholder="?"
				value={value}
				onChange={(e) => {
					setInvalid(false);
					save({ ...session, draft: e.target.value });
				}}
			/>
			{invalid && (
				<p style={{ color: "var(--danger)" }}>
					{l("Enter a whole number.|پورا عدد لکھیں۔|پورا عدد لکھو۔")}
				</p>
			)}
			{answered && (
				<aside role="status" className={`feedback ${ok ? "ok" : "bad"}`}>
					<strong>
						{ok
							? l("✓ Correct!|✓ درست!|✓ صحیح!")
							: l("✗ Try this way|✗ یوں سمجھیں|✗ اینج سمجھو")}{" "}
						· <bdi>{q.a}</bdi>
					</strong>
					<p dir="ltr">{q.e}</p>
				</aside>
			)}
			<div style={{ marginTop: 12 }}>
				<button className="primary" type="submit" disabled={!value}>
					{l(
						answered ? "Next|اگلا|اگلا" : "Check answer|جواب جانچیں|جواب ویکھو",
					)}
				</button>
			</div>
		</form>
	);
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
