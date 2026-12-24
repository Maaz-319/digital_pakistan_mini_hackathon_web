import "./motion.css";

export function Motto({ l }: { l: (s: string) => string }) {
	return (
		<div className="motto">
			<div>
				<strong>{l("Faith|ایمان|ایمان")}</strong>
				<span aria-hidden="true">✦</span>
				<strong>{l("Unity|اتحاد|اتحاد")}</strong>
				<span aria-hidden="true">✦</span>
				<strong>{l("Discipline|نظم و ضبط|نظم و ضبط")}</strong>
			</div>
			<small>
				{l(
					"Quaid-e-Azam Muhammad Ali Jinnah|قائداعظم محمد علی جناح|قائداعظم محمد علی جناح",
				)}
			</small>
		</div>
	);
}

export function Storybook() {
	return (
		<div className="storybook" aria-hidden="true">
			<img src="./hills.svg" alt="" />
			<span>✦</span>
			<span>✧</span>
		</div>
	);
}
