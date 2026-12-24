import { choiceText } from "./choices";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, Trophy, X } from "lucide-react";
import {
	checkLessonAnswer,
	day,
	type LessonQuestion,
	type MistakeItem,
	type Profile,
	type SubjectPack,
	type UnitData,
} from "./engine";

export function QuestionCard({
	q,
	l,
	onAnswered,
	onNext,
	nextLabel,
}: {
	q: LessonQuestion;
	l: (s: string) => string;
	onAnswered: (ok: boolean) => void;
	onNext?: () => void;
	nextLabel?: string;
}) {
	const [input, setInput] = useState("");
	const [submitted, setSubmitted] = useState(false);
	const [result, setResult] = useState<boolean | null>(null);

	function submit(val: string) {
		const res = checkLessonAnswer(q, val);
		if (res === null) return;
		setInput(val);
		setResult(res);
		setSubmitted(true);
		onAnswered(res);
	}

	const tfOptions = [
		{ v: "true", label: l("True|درست|ٹھیک") },
		{ v: "false", label: l("False|غلط|غلط") },
	];

	const correctLabel =
		q.type === "mcq" && q.options
			? choiceText(q.options[Number(q.answer)] ?? q.answer, l)
			: q.type === "tf"
				? q.answer === "true"
					? l("True|درست|ٹھیک")
					: l("False|غلط|غلط")
				: l(q.answer.split("|")[0]);

	return (
		<div className="stack">
			<h3 dir="auto">{l(q.prompt)}</h3>
			{q.type === "mcq" && q.options && (
				<div className="choice-list">
					{q.options.map((opt, idx) => {
						const isPicked = input === String(idx);
						const isCorrect = String(idx) === q.answer;
						const cls = submitted
							? isCorrect
								? "choice-btn is-correct"
								: isPicked
									? "choice-btn is-wrong"
									: "choice-btn"
							: "choice-btn";
						return (
							<button
								key={opt}
								type="button"
								className={cls}
								disabled={submitted}
								aria-pressed={isPicked}
								onClick={() => submit(String(idx))}
							>
								<bdi>{choiceText(opt, l)}</bdi>
								{submitted && isCorrect && <Check />}
								{submitted && isPicked && !isCorrect && <X />}
							</button>
						);
					})}
				</div>
			)}

			{q.type === "tf" && (
				<div className="row">
					{tfOptions.map((opt) => {
						const isPicked = input === opt.v;
						const isCorrect = opt.v === q.answer;
						const cls = submitted
							? isCorrect
								? "choice-btn is-correct"
								: isPicked
									? "choice-btn is-wrong"
									: "choice-btn"
							: "choice-btn";
						return (
							<button
								key={opt.v}
								type="button"
								className={cls}
								style={{ flex: 1, minWidth: 120 }}
								disabled={submitted}
								aria-pressed={isPicked}
								onClick={() => submit(opt.v)}
							>
								<span>{opt.label}</span>
								{submitted && isCorrect && <Check />}
								{submitted && isPicked && !isCorrect && <X />}
							</button>
						);
					})}
				</div>
			)}

			{q.type === "blank" && (
				<form
					className="row"
					onSubmit={(e) => {
						e.preventDefault();
						if (!submitted) submit(input);
						else onNext?.();
					}}
				>
					<input
						dir="auto"
						disabled={submitted}
						value={input}
						aria-label={l("Your answer|آپ کا جواب|تہاڈا جواب")}
						placeholder={l("Type your answer|جواب لکھیں|جواب لکھو")}
						onChange={(e) => setInput(e.target.value)}
						style={{ flex: 1, minWidth: 180 }}
					/>
					{!submitted && (
						<button className="primary" type="submit" disabled={!input.trim()}>
							{l("Check|جانچیں|ویکھو")}
						</button>
					)}
				</form>
			)}

			{submitted && (
				<aside
					role="status"
					className={`feedback ${result ? "ok" : "bad"}`}
				>
					<strong>
						{result
							? l("✓ Correct! Great job.|✓ درست! شاباش۔|✓ ٹھیک! شاباش۔")
							: l("✗ Not quite. Correct answer:|✗ دوبارہ دیکھیں۔ درست جواب:|✗ ٹھیک نہیں۔ ٹھیک جواب:")}{" "}
						{!result && <bdi>{correctLabel}</bdi>}
					</strong>
					<p dir="auto">{l(q.explain)}</p>
				</aside>
			)}

			{submitted && onNext && (
				<div>
					<button type="button" className="primary" onClick={onNext}>
						{nextLabel || l("Next|اگلا|اگلا")}
						<ArrowRight />
					</button>
				</div>
			)}
		</div>
	);
}

export function MatchingActivity({
	pairs,
	l,
	onComplete,
}: {
	pairs: [string, string][];
	l: (s: string) => string;
	onComplete: (mistakes: number) => void;
}) {
	const rightOrder = useMemo(
		() =>
			pairs
				.map((_, i) => i)
				.sort((a, b) => ((a * 3 + 1) % pairs.length) - ((b * 3 + 1) % pairs.length)),
		[pairs],
	);
	const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
	const [matched, setMatched] = useState<number[]>([]);
	const [wrongPair, setWrongPair] = useState<[number, number] | null>(null);
	const [mistakes, setMistakes] = useState(0);

	function pickRight(rightIdx: number) {
		if (selectedLeft === null || matched.includes(rightIdx)) return;
		if (selectedLeft === rightIdx) {
			const next = [...matched, rightIdx];
			setMatched(next);
			setSelectedLeft(null);
			setWrongPair(null);
			if (next.length === pairs.length) {
				onComplete(mistakes);
			}
		} else {
			setMistakes((m) => m + 1);
			setWrongPair([selectedLeft, rightIdx]);
			setTimeout(() => setWrongPair(null), 500);
		}
	}

	return (
		<div className="stack">
			<div className="between">
				<p style={{ margin: 0 }}>
					{l(
						"Tap an item on the left, then tap its matching partner on the right.|پہلے بائیں طرف ایک لفظ چنیں، پھر دائیں طرف اس کا جوڑا چنیں۔|پہلاں کھبے پاسے اک چنو، فیر سجے پاسے جوڑا ملاؤ۔",
					)}
				</p>
				<span className="tag done">
					{matched.length}/{pairs.length}
				</span>
			</div>
			<div className="match-grid">
				<div className="match-col">
					{pairs.map(([left], i) => {
						const isMatched = matched.includes(i);
						const isSelected = selectedLeft === i;
						const isWrong = wrongPair?.[0] === i;
						return (
							<button
								key={left}
								type="button"
								disabled={isMatched}
								className={`match-item ${isMatched ? "matched" : isWrong ? "wrong" : isSelected ? "selected" : ""}`}
								onClick={() => setSelectedLeft(i)}
							>
								<bdi>{l(left)}</bdi>
								{isMatched && <Check />}
							</button>
						);
					})}
				</div>
				<div className="match-col">
					{rightOrder.map((origIdx) => {
						const right = pairs[origIdx][1];
						const isMatched = matched.includes(origIdx);
						const isWrong = wrongPair?.[1] === origIdx;
						return (
							<button
								key={right}
								type="button"
								disabled={isMatched || selectedLeft === null}
								className={`match-item ${isMatched ? "matched" : isWrong ? "wrong" : ""}`}
								onClick={() => pickRight(origIdx)}
							>
								<bdi>{l(right)}</bdi>
								{isMatched && <Check />}
							</button>
						);
					})}
				</div>
			</div>
			{matched.length > 0 && matched.length < pairs.length && (
				<div>
					<button
						type="button"
						className="ghost-btn"
						onClick={() => {
							setMatched([]);
							setSelectedLeft(null);
							setMistakes(0);
						}}
					>
						<RotateCcw />
						{l("Reset matching|دوبارہ ملائیں|فیر ملاؤ")}
					</button>
				</div>
			)}
		</div>
	);
}

export function UnitQuizView({
	pack,
	unit,
	p,
	l,
	update,
	onBack,
	onOpenLesson,
}: {
	pack: SubjectPack;
	unit: UnitData;
	p: Profile;
	l: (s: string) => string;
	update: (x: Partial<Profile>) => void;
	onBack: () => void;
	onOpenLesson: (lessonId: string) => void;
}) {
	const items = useMemo(() => {
		const list: { lessonId: string; lessonTitle: string; q: LessonQuestion }[] =
			[];
		for (const lesson of unit.lessons) {
			for (const q of lesson.questions) {
				list.push({ lessonId: lesson.id, lessonTitle: lesson.title, q });
			}
		}
		return list;
	}, [unit]);

	const totalSteps = items.length + (unit.match ? 1 : 0);
	const [pos, setPos] = useState(0);
	const [results, setResults] = useState<boolean[]>([]);
	const [matchDone, setMatchDone] = useState(false);
	const [matchMistakes, setMatchMistakes] = useState(0);

	function finish(finalResults: boolean[], finalMatchMistakes: number) {
		const qScore = finalResults.filter(Boolean).length;
		const matchScore = unit.match ? (finalMatchMistakes === 0 ? 1 : 0) : 0;
		const totalScore = qScore + matchScore;
		const missedIds = items
			.filter((_, i) => !finalResults[i])
			.map((x) => x.lessonId);
		const uniqueMissed = [...new Set(missedIds)];

		const existingMistakes = [...(p.mistakes || [])];
		for (let i = 0; i < items.length; i++) {
			const { q, lessonId } = items[i];
			const ok = finalResults[i];
			const idx = existingMistakes.findIndex((m) => m.id === q.id);
			if (!ok) {
				const entry: MistakeItem = {
					id: q.id,
					slug: pack.slug,
					unitId: unit.id,
					lessonId,
					prompt: q.prompt,
					type: q.type,
					options: q.options,
					answer: q.answer,
					explain: q.explain,
					date: day(),
				};
				if (idx >= 0) existingMistakes[idx] = entry;
				else existingMistakes.unshift(entry);
			} else if (idx >= 0) {
				existingMistakes.splice(idx, 1);
			}
		}

		update({
			mistakes: existingMistakes.slice(0, 60),
			unitScores: {
				...p.unitScores,
				[unit.id]: {
					score: totalScore,
					total: totalSteps,
					date: day(),
					missed: uniqueMissed,
				},
			},
			packResults: [
				{
					uid: crypto.randomUUID(),
					slug: pack.slug,
					unitId: unit.id,
					title: `${l(pack.title)} · ${l(unit.title)}`,
					score: totalScore,
					total: totalSteps,
					date: day(),
				},
				...(p.packResults || []),
			].slice(0, 40),
		});
	}

	function retry() {
		setPos(0);
		setResults([]);
		setMatchDone(false);
		setMatchMistakes(0);
	}

	const isFinished = pos >= totalSteps;
	const onMatching = unit.match && pos === items.length;

	return (
		<div className="reader view-enter">
			<button type="button" className="ghost-btn" onClick={onBack}>
				<ArrowLeft />
				{l(pack.title)}
			</button>

			<section>
				<div className="between">
					<small>{l(unit.title)}</small>
					<span className="tag purple">
						{isFinished
							? l("Quiz Complete|مشق مکمل|مشق پوری")
							: `${pos + 1}/${totalSteps}`}
					</span>
				</div>
				<progress
					value={isFinished ? totalSteps : pos + 1}
					max={totalSteps}
					style={{ margin: "10px 0 18px" }}
				/>

				{isFinished ? (
					<div className="stack">
						<div className="center">
							<Trophy size={48} color="#d9a866" />
							<h1>
								{results.filter(Boolean).length +
									(unit.match ? (matchMistakes === 0 ? 1 : 0) : 0)}{" "}
								/ {totalSteps}
							</h1>
							<p>
								{results.filter(Boolean).length === items.length &&
								matchMistakes === 0
									? l(
											"Wonderful work! You mastered this chapter.|شاندار! آپ نے اس باب میں مہارت حاصل کر لی۔|شاباش! تسیں ایہ باب پکا کر لیا۔",
										)
									: l(
											"Good effort! Review the answers below and try again.|اچھی کوشش! نیچے جوابات دیکھیں اور دوبارہ مشق کریں۔|چنگی کوشش! تھلے جواب ویکھو تے فیر مشق کرو۔",
										)}
							</p>
						</div>

						<h3>{l("Answer Review|جوابات کا جائزہ|جواباں دا جائزہ")}</h3>
						{items.map(({ q, lessonId, lessonTitle }, i) => {
							const ok = results[i];
							const ansText =
								q.type === "mcq" && q.options
									? choiceText(q.options[Number(q.answer)] ?? q.answer, l)
									: q.type === "tf"
										? q.answer === "true"
											? l("True|درست|ٹھیک")
											: l("False|غلط|غلط")
										: l(q.answer.split("|")[0]);
							return (
								<div
									key={q.id}
									className={`banner ${ok ? "success" : "error"}`}
								>
									{ok ? <Check /> : <X />}
									<div style={{ flex: 1 }}>
										<div dir="auto">{l(q.prompt)}</div>
										<p>
											{l("Answer:|جواب:|جواب:")} <bdi>{ansText}</bdi>
										</p>
										{!ok && (
											<button
												type="button"
												className="ghost-btn"
												style={{ padding: "4px 0", minHeight: 32 }}
												onClick={() => onOpenLesson(lessonId)}
											>
												{l("Revise:|دہرائیں:|دہراؤ:")} {l(lessonTitle)}
											</button>
										)}
									</div>
								</div>
							);
						})}

						{unit.match && (
							<div
								className={`banner ${matchMistakes === 0 ? "success" : "info"}`}
							>
								<Check />
								<div>
									{l("Matching activity|جوڑے ملانے کی مشق|جوڑے ملاؤن دی مشق")} ·{" "}
									{matchMistakes === 0
										? l("Perfect match!|بالکل درست!|بالکل ٹھیک!")
										: `${matchMistakes} ${l("retries needed|غلط کوششیں|غلط کوششاں")}`}
								</div>
							</div>
						)}

						<div className="row" style={{ marginTop: 10 }}>
							<button type="button" className="primary" onClick={retry}>
								<RotateCcw />
								{l("Retry Quiz|دوبارہ مشق کریں|فیر کوشش کرو")}
							</button>
							<button type="button" onClick={onBack}>
								{l("Back to subject|مضمون پر واپس|مضمون تے واپس")}
							</button>
						</div>
					</div>
				) : onMatching && unit.match ? (
					<div className="stack">
						<h2>{l("Matching Activity|جوڑے ملائیں|جوڑے ملاؤ")}</h2>
						<MatchingActivity
							pairs={unit.match}
							l={l}
							onComplete={(m) => {
								setMatchMistakes(m);
								setMatchDone(true);
							}}
						/>
						{matchDone && (
							<div>
								<button
									type="button"
									className="primary"
									onClick={() => {
										finish(results, matchMistakes);
										setPos(totalSteps);
									}}
								>
									{l("See Quiz Results|نتیجہ دیکھیں|نتیجہ ویکھو")}
									<ArrowRight />
								</button>
							</div>
						)}
					</div>
				) : (
					<QuestionCard
						key={items[pos].q.id}
						q={items[pos].q}
						l={l}
						onAnswered={(ok) => {
							setResults((prev) => {
								const next = [...prev];
								next[pos] = ok;
								return next;
							});
						}}
						onNext={() => {
							const nextPos = pos + 1;
							if (nextPos >= totalSteps) {
								finish(results, matchMistakes);
							}
							setPos(nextPos);
						}}
						nextLabel={
							pos + 1 === totalSteps
								? l("See Quiz Results|نتیجہ دیکھیں|نتیجہ ویکھو")
								: l("Next|اگلا|اگلا")
						}
					/>
				)}
			</section>
		</div>
	);
}
