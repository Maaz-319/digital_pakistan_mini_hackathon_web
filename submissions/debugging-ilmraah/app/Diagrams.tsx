import type React from "react";

type DiagramProps = { kind: string; l: (s: string) => string };

export function Diagram({ kind, l }: DiagramProps) {
	const items: Record<
		string,
		{ label: string; svg: React.ReactNode }
	> = {
		"place-value": {
			label: l("Place value chart showing 5,364|5,364 کا مقامی قیمت چارٹ|5,364 دی تھاں دا چارٹ"),
			svg: (
				<svg viewBox="0 0 440 120" role="img" aria-label={l("Place value chart for 5,364|5,364 کا مقامی قیمت چارٹ|5,364 دی تھاں دا چارٹ")}>
					{[
						{ x: 10, name: "Thousands", d: "5", v: "5,000", c: "#502d1f" },
						{ x: 118, name: "Hundreds", d: "3", v: "300", c: "#864828" },
						{ x: 226, name: "Tens", d: "6", v: "60", c: "#95532f" },
						{ x: 334, name: "Ones", d: "4", v: "4", c: "#d9a866" },
					].map((b) => (
						<g key={b.name}>
							<rect x={b.x} y="10" width="96" height="100" rx="14" fill="#fffcf6" stroke="#e3d5c2" strokeWidth="2" />
							<rect x={b.x} y="10" width="96" height="30" rx="12" fill={b.c} />
							<text x={b.x + 48} y="30" textAnchor="middle" fill="#fffcf6" fontSize="12" fontWeight="700">{b.name}</text>
							<text x={b.x + 48} y="74" textAnchor="middle" fill="#351f17" fontSize="30" fontWeight="800">{b.d}</text>
							<text x={b.x + 48} y="98" textAnchor="middle" fill="#735d50" fontSize="13" fontWeight="700">{b.v}</text>
						</g>
					))}
				</svg>
			),
		},
		"number-line": {
			label: l("Number line skipping forward by 6|6 کے وقفے سے عددی خط|6 دے فرق نال گنتی دی لیک"),
			svg: (
				<svg viewBox="0 0 460 110" role="img" aria-label={l("Number line from 12 to 36 adding 6|12 سے 36 تک 6 جمع کرتے ہوئے|12 توں 36 تک 6 جوڑدے ہوئے")}>
					<line x1="30" y1="68" x2="430" y2="68" stroke="#502d1f" strokeWidth="4" strokeLinecap="round" />
					{[12, 18, 24, 30, 36].map((n, i) => {
						const x = 50 + i * 90;
						return (
							<g key={n}>
								<circle cx={x} cy="68" r="7" fill={i === 4 ? "#d9a866" : "#502d1f"} />
								<text x={x} y="96" textAnchor="middle" fill="#351f17" fontSize="16" fontWeight="800">{n}</text>
								{i < 4 && (
									<>
										<path d={`M ${x + 6} 56 Q ${x + 45} 18 ${x + 84} 56`} fill="none" stroke="#95532f" strokeWidth="2.5" strokeDasharray="4 3" />
										<text x={x + 45} y="28" textAnchor="middle" fill="#95532f" fontSize="13" fontWeight="800">+6</text>
									</>
								)}
							</g>
						);
					})}
				</svg>
			),
		},
		"fraction-bars": {
			label: l("Fraction bars comparing 1/2, 2/4 and 3/4|کسر کی پٹیاں: 1/2، 2/4 اور 3/4|کسر دیاں پٹیاں"),
			svg: (
				<svg viewBox="0 0 440 135" role="img" aria-label={l("Fraction bars comparing halves and quarters|نصف اور چوتھائی کا موازنہ|ادھے تے چوتھے دا موازنہ")}>
					{[
						{ y: 12, label: "1/2", total: 2, fill: 1, c: "#502d1f", slots: ["a", "b"] },
						{ y: 54, label: "2/4", total: 4, fill: 2, c: "#95532f", slots: ["a", "b", "c", "d"] },
						{ y: 96, label: "3/4", total: 4, fill: 3, c: "#d9a866", slots: ["a", "b", "c", "d"] },
					].map((row) => (
						<g key={row.label}>
							<text x="20" y={row.y + 22} fill="#351f17" fontSize="15" fontWeight="800">{row.label}</text>
							{row.slots.map((slot, i) => {
								const w = 340 / row.total;
								return (
									<rect
										key={`${row.label}-${slot}`}
										x={72 + i * w}
										y={row.y}
										width={w - 4}
										height="30"
										rx="7"
										fill={i < row.fill ? row.c : "#eaddc9"}
									/>
								);
							})}
						</g>
					))}
				</svg>
			),
		},
		rectangle: {
			label: l("Rectangle area (8×5=40 m²) and perimeter (26 m)|مستطیل کا رقبہ اور محیط|مستطیل دا رقبہ تے گھیرا"),
			svg: (
				<svg viewBox="0 0 420 155" role="img" aria-label={l("Rectangle 8 m by 5 m showing area 40 and perimeter 26|8 × 5 میٹر مستطیل|8 × 5 میٹر مستطیل")}>
					<rect x="90" y="28" width="240" height="100" rx="8" fill="#efe0c9" stroke="#502d1f" strokeWidth="4" />
					<text x="210" y="18" textAnchor="middle" fill="#502d1f" fontSize="14" fontWeight="800">Length = 8 m</text>
					<text x="48" y="83" textAnchor="middle" fill="#95532f" fontSize="14" fontWeight="800">5 m</text>
					<text x="372" y="83" textAnchor="middle" fill="#95532f" fontSize="14" fontWeight="800">5 m</text>
					<text x="210" y="148" textAnchor="middle" fill="#502d1f" fontSize="14" fontWeight="800">Perimeter = 2 × (8 + 5) = 26 m</text>
					<text x="210" y="78" textAnchor="middle" fill="#351f17" fontSize="18" fontWeight="800">Area = 40 m²</text>
					<text x="210" y="100" textAnchor="middle" fill="#735d50" fontSize="12" fontWeight="700">(8 × 5)</text>
				</svg>
			),
		},
		"sentence-parts": {
			label: l("Subject + Verb + Object sentence order|فاعل + فعل + مفعول کی ترتیب|جملے دی ترتیب"),
			svg: (
				<svg viewBox="0 0 450 110" role="img" aria-label={l("Sentence structure: Ali reads books|Ali reads books کی ساخت|Ali reads books دی ترتیب")}>
					{[
						{ x: 14, label: "SUBJECT", word: "Ali", sub: "Who?", c: "#502d1f" },
						{ x: 162, label: "VERB", word: "reads", sub: "Action", c: "#95532f" },
						{ x: 310, label: "OBJECT", word: "books.", sub: "What?", c: "#d9a866" },
					].map((b, i) => (
						<g key={b.label}>
							<rect x={b.x} y="14" width="126" height="84" rx="14" fill="#fffcf6" stroke={b.c} strokeWidth="3" />
							<text x={b.x + 63} y="36" textAnchor="middle" fill={b.c} fontSize="11" fontWeight="800">{b.label}</text>
							<text x={b.x + 63} y="66" textAnchor="middle" fill="#351f17" fontSize="22" fontWeight="800">{b.word}</text>
							<text x={b.x + 63} y="87" textAnchor="middle" fill="#735d50" fontSize="12" fontWeight="700">{b.sub}</text>
							{i < 2 && <text x={b.x + 137} y="62" textAnchor="middle" fill="#735d50" fontSize="20" fontWeight="800">+</text>}
						</g>
					))}
				</svg>
			),
		},
		tenses: {
			label: l("Timeline showing Past, Present and Future tense|ماضی، حال اور مستقبل کا خط|لنگھے، ہن تے آؤن والے ویلے دی لیک"),
			svg: (
				<svg viewBox="0 0 460 115" role="img" aria-label={l("Past walked, Present walks, Future will walk|ماضی، حال اور مستقبل کی مثالیں|تن ویلیاں دیاں مثالاں")}>
					<line x1="30" y1="54" x2="430" y2="54" stroke="#cba989" strokeWidth="5" strokeLinecap="round" />
					{[
						{ x: 80, t: "PAST", w: "walked", s: "Yesterday", c: "#95532f" },
						{ x: 230, t: "PRESENT", w: "walks", s: "Every day", c: "#502d1f" },
						{ x: 380, t: "FUTURE", w: "will walk", s: "Tomorrow", c: "#d9a866" },
					].map((n) => (
						<g key={n.t}>
							<circle cx={n.x} cy="54" r="10" fill={n.c} />
							<text x={n.x} y="30" textAnchor="middle" fill={n.c} fontSize="12" fontWeight="800">{n.t}</text>
							<text x={n.x} y="82" textAnchor="middle" fill="#351f17" fontSize="16" fontWeight="800">{n.w}</text>
							<text x={n.x} y="102" textAnchor="middle" fill="#735d50" fontSize="12" fontWeight="700">{n.s}</text>
						</g>
					))}
				</svg>
			),
		},
		"story-steps": {
			label: l("Three parts of a good paragraph|پیراگراف کے تین حصے|پیراگراف دے تن حصے"),
			svg: (
				<svg viewBox="0 0 460 120" role="img" aria-label={l("Paragraph burger: Topic, Details, Closing|مرکزی جملہ، تفصیل، اختتام|وڈا جملہ، تفصیل تے آخری جملہ")}>
					{[
						{ y: 12, text: "1. Topic Sentence — Main idea", c: "#d9a866", fc: "#351f17" },
						{ y: 48, text: "2. Supporting Details — Examples & facts", c: "#efe0c9", fc: "#382017" },
						{ y: 84, text: "3. Closing Sentence — Wrap it up!", c: "#502d1f", fc: "#fffcf6" },
					].map((r) => (
						<g key={r.text}>
							<rect x="28" y={r.y} width="404" height="28" rx="14" fill={r.c} />
							<text x="230" y={r.y + 19} textAnchor="middle" fill={r.fc} fontSize="13.5" fontWeight="800">{r.text}</text>
						</g>
					))}
				</svg>
			),
		},
		"urdu-grammar": {
			label: l("اردو جملے کی مثال: احمد کتاب پڑھتا ہے"),
			svg: (
				<svg viewBox="0 0 450 110" role="img" aria-label="اردو جملے کی ساخت: احمد اسم، کتاب اسم، پڑھتا ہے فعل">
					{[
						{ x: 300, label: "اسم (نام)", word: "احمد", c: "#502d1f" },
						{ x: 162, label: "مفعول (چیز)", word: "کتاب", c: "#0D9488" },
						{ x: 18, label: "فعل (کام)", word: "پڑھتا ہے", c: "#d9a866" },
					].map((b) => (
						<g key={b.word}>
							<rect x={b.x} y="14" width="128" height="82" rx="14" fill="#fffcf6" stroke={b.c} strokeWidth="3" />
							<text x={b.x + 64} y="38" textAnchor="middle" fill={b.c} fontSize="12" fontWeight="800">{b.label}</text>
							<text x={b.x + 64} y="74" textAnchor="middle" fill="#351f17" fontSize="22" fontWeight="800">{b.word}</text>
						</g>
					))}
				</svg>
			),
		},
		"plant-parts": {
			label: l("Plant parts: leaves, stem and roots|پودے کے حصے: پتے، تنا اور جڑیں|بوٹے دے حصے"),
			svg: (
				<svg viewBox="0 0 420 170" role="img" aria-label={l("Plant showing roots absorbing water, stem, and leaves making food|پودے کے حصے اور کام|بوٹے دے حصے تے کم")}>
					<rect x="0" y="112" width="420" height="58" rx="10" fill="#E8D7C0" />
					<line x1="20" y1="112" x2="400" y2="112" stroke="#9A7248" strokeWidth="3" />
					<rect x="196" y="42" width="12" height="72" rx="6" fill="#0F9D68" />
					<ellipse cx="164" cy="68" rx="34" ry="14" transform="rotate(-22 164 68)" fill="#10B981" />
					<ellipse cx="240" cy="60" rx="34" ry="14" transform="rotate(20 240 60)" fill="#10B981" />
					<circle cx="202" cy="30" r="16" fill="#d9a866" />
					<circle cx="202" cy="30" r="7" fill="#78350F" />
					<path d="M202 114 Q180 135 162 152 M202 114 Q202 142 200 158 M202 114 Q226 135 244 150" fill="none" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
					<text x="68" y="58" fill="#065F46" fontSize="13" fontWeight="800">Leaves → Make food</text>
					<text x="275" y="96" fill="#065F46" fontSize="13" fontWeight="800">Stem → Support</text>
					<text x="268" y="146" fill="#78350F" fontSize="13" fontWeight="800">Roots → Absorb water</text>
				</svg>
			),
		},
		"food-chain": {
			label: l("Food chain: Sun → Grass → Rabbit → Fox|غذائی زنجیر: سورج ← گھاس ← خرگوش ← لومڑی|خوراک دی زنجیر"),
			svg: (
				<svg viewBox="0 0 460 110" role="img" aria-label={l("Food chain energy flow|غذائی زنجیر میں توانائی کا بہاؤ|خوراک دی زنجیر")}>
					{[
						{ x: 10, t: "Sun", s: "Energy", c: "#d9a866" },
						{ x: 125, t: "Grass", s: "Producer", c: "#0F9D68" },
						{ x: 240, t: "Rabbit", s: "Consumer 1", c: "#502d1f" },
						{ x: 355, t: "Fox", s: "Consumer 2", c: "#95532f" },
					].map((b, i) => (
						<g key={b.t}>
							<rect x={b.x} y="20" width="95" height="68" rx="14" fill="#fffcf6" stroke={b.c} strokeWidth="3" />
							<text x={b.x + 47} y="52" textAnchor="middle" fill="#351f17" fontSize="16" fontWeight="800">{b.t}</text>
							<text x={b.x + 47} y="73" textAnchor="middle" fill={b.c} fontSize="11.5" fontWeight="800">{b.s}</text>
							{i < 3 && <text x={b.x + 105} y="60" textAnchor="middle" fill="#735d50" fontSize="18" fontWeight="800">→</text>}
						</g>
					))}
				</svg>
			),
		},
		"human-body": {
			label: l("Key organs: Brain, Heart, Lungs and Kidneys|انسانی جسم کے اہم اعضا|انسانی جسم دے اہم حصے"),
			svg: (
				<svg viewBox="0 0 460 118" role="img" aria-label={l("Four key human body organs and jobs|دماغ، دل، پھیپھڑے اور گردے کے کام|چار حصیاں دے کم")}>
					{[
						{ x: 10, t: "Brain", s: "Thinking", c: "#95532f" },
						{ x: 123, t: "Heart", s: "Pumps blood", c: "#DC2626" },
						{ x: 236, t: "Lungs", s: "Breathing", c: "#0284C7" },
						{ x: 349, t: "Kidneys", s: "Filter blood", c: "#0F9D68" },
					].map((b) => (
						<g key={b.t}>
							<rect x={b.x} y="14" width="101" height="88" rx="16" fill="#fffcf6" stroke={b.c} strokeWidth="3" />
							<circle cx={b.x + 50} cy="40" r="14" fill={b.c} opacity="0.18" />
							<text x={b.x + 50} y="45" textAnchor="middle" fill={b.c} fontSize="14" fontWeight="800">{b.t[0]}</text>
							<text x={b.x + 50} y="72" textAnchor="middle" fill="#351f17" fontSize="15" fontWeight="800">{b.t}</text>
							<text x={b.x + 50} y="90" textAnchor="middle" fill="#735d50" fontSize="11.5" fontWeight="700">{b.s}</text>
						</g>
					))}
				</svg>
			),
		},
		"states-of-matter": {
			label: l("Solid, liquid and gas particle spacing|ٹھوس، مائع اور گیس کی حالتیں|ٹھوس، مائع تے گیس"),
			svg: (
				<svg viewBox="0 0 460 128" role="img" aria-label={l("Particle layout of solid, liquid and gas|مادے کی تین حالتیں|مادے دیاں تن حالتاں")}>
					{[
						{ x: 16, title: "SOLID (Ice)", pts: [[26,42],[48,42],[70,42],[26,64],[48,64],[70,64],[26,86],[48,86],[70,86]], c: "#502d1f" },
						{ x: 180, title: "LIQUID (Water)", pts: [[24,54],[48,62],[72,54],[22,82],[44,86],[68,80],[58,68],[34,72]], c: "#0284C7" },
						{ x: 344, title: "GAS (Vapour)", pts: [[22,38],[76,42],[46,62],[24,88],[72,82]], c: "#95532f" },
					].map((box, idx) => (
						<g key={box.title}>
							<rect x={box.x} y="24" width="98" height="82" rx="14" fill="#fffcf6" stroke={box.c} strokeWidth="3" />
							{box.pts.map(([dx, dy]) => (
								<circle key={`${dx}-${dy}`} cx={box.x + dx} cy={dy} r="7" fill={box.c} />
							))}
							<text x={box.x + 49} y="16" textAnchor="middle" fill="#351f17" fontSize="11.5" fontWeight="800">{box.title}</text>
							{idx < 2 && <text x={box.x + 131} y="70" textAnchor="middle" fill="#d9a866" fontSize="22" fontWeight="800">→</text>}
						</g>
					))}
				</svg>
			),
		},
		circuit: {
			label: l("Simple closed electric circuit|سادہ بند برقی سرکٹ|سوکھا بجلی سرکٹ"),
			svg: (
				<svg viewBox="0 0 420 140" role="img" aria-label={l("Electric circuit with cell, closed switch, wires and lit bulb|سیل، سوئچ، تار اور روشن بلب|بجلی دا سرکٹ")}>
					<rect x="65" y="30" width="290" height="82" rx="14" fill="none" stroke="#502d1f" strokeWidth="4" />
					<rect x="44" y="54" width="42" height="34" rx="6" fill="#351f17" />
					<text x="65" y="75" textAnchor="middle" fill="#f2d5a8" fontSize="11" fontWeight="800">CELL</text>
					<circle cx="355" cy="70" r="22" fill="#FEF3C7" stroke="#d9a866" strokeWidth="4" />
					<text x="355" y="75" textAnchor="middle" fill="#84441e" fontSize="11" fontWeight="800">BULB</text>
					<rect x="172" y="16" width="76" height="26" rx="8" fill="#0F9D68" />
					<text x="210" y="33" textAnchor="middle" fill="#fffcf6" fontSize="11" fontWeight="800">SWITCH ON</text>
					<text x="210" y="130" textAnchor="middle" fill="#735d50" fontSize="12.5" fontWeight="700">Copper wire completes the loop → Bulb lights up!</text>
				</svg>
			),
		},
		"water-cycle": {
			label: l("Water cycle: evaporation, condensation, rain|پانی کا چکر: تبخیر، تکثیف، بارش|پانی دا چکر"),
			svg: (
				<svg viewBox="0 0 440 165" role="img" aria-label={l("Water cycle showing sun heating water, clouds forming and rain falling|پانی کا چکر|پانی دا چکر")}>
					<circle cx="66" cy="40" r="24" fill="#d9a866" />
					<ellipse cx="265" cy="44" rx="52" ry="22" fill="#d8c4aa" />
					<ellipse cx="298" cy="46" rx="38" ry="18" fill="#eaddc9" />
					<rect x="18" y="122" width="160" height="28" rx="8" fill="#0284C7" />
					<text x="98" y="141" textAnchor="middle" fill="#fffcf6" fontSize="12" fontWeight="800">River / Sea</text>
					<path d="M120 112 Q125 78 202 52" fill="none" stroke="#95532f" strokeWidth="3.5" strokeDasharray="6 4" />
					<text x="155" y="74" textAnchor="middle" fill="#704127" fontSize="12" fontWeight="800">Evaporation ↑</text>
					<text x="280" y="20" textAnchor="middle" fill="#351f17" fontSize="12" fontWeight="800">Condensation (Clouds)</text>
					<path d="M268 72 L262 114 M288 72 L282 114 M308 72 L302 114" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
					<text x="358" y="98" textAnchor="middle" fill="#0284C7" fontSize="12" fontWeight="800">Rain ↓</text>
					<rect x="200" y="122" width="222" height="28" rx="8" fill="#10B981" />
					<text x="311" y="141" textAnchor="middle" fill="#fffcf6" fontSize="12" fontWeight="800">Land → flows back</text>
				</svg>
			),
		},
		"weather-tools": {
			label: l("Weather measuring tools|موسم ناپنے کے آلات|موسم دے اوزار"),
			svg: (
				<svg viewBox="0 0 450 110" role="img" aria-label={l("Thermometer, rain gauge and wind vane|تھرمامیٹر، بارش پیما اور باد نما|موسم ناپن دے تن اوزار")}>
					{[
						{ x: 14, t: "Thermometer", s: "Temperature", c: "#DC2626" },
						{ x: 162, t: "Rain Gauge", s: "Rainfall", c: "#0284C7" },
						{ x: 310, t: "Wind Vane", s: "Wind direction", c: "#95532f" },
					].map((b) => (
						<g key={b.t}>
							<rect x={b.x} y="16" width="126" height="78" rx="16" fill="#fffcf6" stroke={b.c} strokeWidth="3" />
							<text x={b.x + 63} y="49" textAnchor="middle" fill="#351f17" fontSize="15" fontWeight="800">{b.t}</text>
							<text x={b.x + 63} y="74" textAnchor="middle" fill={b.c} fontSize="12.5" fontWeight="800">{b.s}</text>
						</g>
					))}
				</svg>
			),
		},
		"pakistan-map": {
			label: l("Pakistan's key locations from North to Arabian Sea|پاکستان کے اہم مقامات|پاکستان دیاں وڈیاں تھاواں"),
			svg: (
				<svg viewBox="0 0 420 155" role="img" aria-label={l("Map overview showing Islamabad, Lahore, Quetta, Peshawar, Karachi and Arabian Sea|پاکستان کے شہروں کا جائزہ|پاکستان دے شہر")}>
					<rect x="20" y="12" width="380" height="130" rx="18" fill="#efe0c9" stroke="#d7b78d" strokeWidth="2" />
					<path d="M235 28 Q210 68 185 95 T140 120" fill="none" stroke="#0284C7" strokeWidth="5" strokeLinecap="round" />
					{[
						{ cx: 190, cy: 36, lbl: "Peshawar", c: "#95532f" },
						{ cx: 245, cy: 32, lbl: "Islamabad ★", c: "#502d1f" },
						{ cx: 280, cy: 64, lbl: "Lahore", c: "#0F9D68" },
						{ cx: 112, cy: 86, lbl: "Quetta", c: "#D97706" },
						{ cx: 138, cy: 118, lbl: "Karachi (Port)", c: "#0284C7" },
					].map((p) => (
						<g key={p.lbl}>
							<circle cx={p.cx} cy={p.cy} r="7" fill={p.c} />
							<text x={p.cx + 12} y={p.cy + 5} fill="#351f17" fontSize="12" fontWeight="800">{p.lbl}</text>
						</g>
					))}
					<text x="315" y="126" textAnchor="middle" fill="#0284C7" fontSize="12" fontWeight="800">Indus → Arabian Sea</text>
				</svg>
			),
		},
		flag: {
			label: l("Flag of Pakistan|پاکستان کا قومی پرچم|پاکستان دا قومی جھنڈا"),
			svg: (
				<svg viewBox="0 0 360 170" role="img" aria-label={l("National flag of Pakistan with white stripe, green field, crescent and star|پاکستانی پرچم|پاکستانی جھنڈا")}>
					<rect x="60" y="15" width="60" height="130" fill="#fffcf6" stroke="#cba989" strokeWidth="2" />
					<rect x="120" y="15" width="180" height="130" fill="#01411C" />
					<circle cx="212" cy="80" r="36" fill="#fffcf6" />
					<circle cx="224" cy="70" r="31" fill="#01411C" />
					<polygon points="236,52 240,63 252,63 242,70 246,81 236,74 226,81 230,70 220,63 232,63" fill="#fffcf6" />
					<text x="180" y="162" textAnchor="middle" fill="#735d50" fontSize="12" fontWeight="700">Green field · White stripe · Crescent & Star</text>
				</svg>
			),
		},
		compass: {
			label: l("Compass directions: North, East, South, West|سمتیں: شمال، مشرق، جنوب، مغرب|چار پاسے"),
			svg: (
				<svg viewBox="0 0 260 170" role="img" aria-label={l("Compass rose with North on top, East right, South bottom, West left|سمتوں کا خاکہ|چار سمتاں")}>
					<circle cx="130" cy="85" r="56" fill="#fffcf6" stroke="#502d1f" strokeWidth="3" />
					<polygon points="130,36 140,85 130,78 120,85" fill="#DC2626" />
					<polygon points="130,134 140,85 130,92 120,85" fill="#502d1f" />
					<polygon points="179,85 130,75 137,85 130,95" fill="#95532f" />
					<polygon points="81,85 130,75 123,85 130,95" fill="#95532f" />
					<text x="130" y="20" textAnchor="middle" fill="#DC2626" fontSize="14" fontWeight="800">N · North</text>
					<text x="130" y="162" textAnchor="middle" fill="#502d1f" fontSize="14" fontWeight="800">S · South</text>
					<text x="218" y="90" textAnchor="middle" fill="#95532f" fontSize="14" fontWeight="800">E · East</text>
					<text x="42" y="90" textAnchor="middle" fill="#95532f" fontSize="14" fontWeight="800">W · West</text>
				</svg>
			),
		},
		timeline: {
			label: l("Key historical years: 1876, 1877, 1938, 1947, 1948|اہم تاریخی سال|اہم تاریخاں"),
			svg: (
				<svg viewBox="0 0 460 118" role="img" aria-label={l("Pakistan history timeline 1876 to 1948|تاریخ کی ترتیب 1876 سے 1948|تاریخ دی لیک")}>
					<line x1="28" y1="54" x2="432" y2="54" stroke="#502d1f" strokeWidth="4" strokeLinecap="round" />
					{[
						{ x: 52, y: "1876", t: "Quaid born", c: "#502d1f" },
						{ x: 140, y: "1877", t: "Iqbal born", c: "#95532f" },
						{ x: 230, y: "1938", t: "Iqbal died", c: "#95532f" },
						{ x: 320, y: "1947", t: "Pakistan!", c: "#0F9D68" },
						{ x: 408, y: "1948", t: "Quaid died", c: "#502d1f" },
					].map((p) => (
						<g key={p.y}>
							<circle cx={p.x} cy="54" r="9" fill={p.c} />
							<text x={p.x} y="32" textAnchor="middle" fill="#351f17" fontSize="14" fontWeight="800">{p.y}</text>
							<text x={p.x} y="86" textAnchor="middle" fill="#735d50" fontSize="11.5" fontWeight="700">{p.t}</text>
						</g>
					))}
				</svg>
			),
		},
		pillars: {
			label: l("Five Pillars of Islam|اسلام کے پانچ ارکان|اسلام دے پنج رکن"),
			svg: (
				<svg viewBox="0 0 460 120" role="img" aria-label={l("Five pillars: Shahadah, Salah, Zakat, Sawm, Hajj|اسلام کے پانچ ارکان|پنج رکن")}>
					<rect x="14" y="10" width="432" height="22" rx="10" fill="#502d1f" />
					<text x="230" y="26" textAnchor="middle" fill="#fffcf6" fontSize="12.5" fontWeight="800">FIVE PILLARS OF ISLAM</text>
					{["Shahadah", "Salah", "Zakat", "Sawm", "Hajj"].map((name, i) => (
						<g key={name}>
							<rect x={20 + i * 86} y="38" width="76" height="62" rx="10" fill={i % 2 ? "#f2dfc4" : "#efe0c9"} stroke="#95532f" strokeWidth="2" />
							<text x={58 + i * 86} y="74" textAnchor="middle" fill="#351f17" fontSize="12" fontWeight="800">{name}</text>
						</g>
					))}
					<rect x="14" y="104" width="432" height="10" rx="5" fill="#d9a866" />
				</svg>
			),
		},
		wudu: {
			label: l("Four main acts of Wudu|وضو کے چار بنیادی اعمال|وضو دے چار کم"),
			svg: (
				<svg viewBox="0 0 460 105" role="img" aria-label={l("Wudu steps: face, arms to elbows, wipe head, feet to ankles|وضو کے مراحل|وضو دے قدم")}>
					{[
						{ x: 10, n: "1", t: "Wash face" },
						{ x: 123, n: "2", t: "Arms (elbows)" },
						{ x: 236, n: "3", t: "Wipe head" },
						{ x: 349, n: "4", t: "Feet (ankles)" },
					].map((b) => (
						<g key={b.n}>
							<rect x={b.x} y="14" width="101" height="76" rx="14" fill="#fffcf6" stroke="#0D9488" strokeWidth="3" />
							<circle cx={b.x + 50} cy="39" r="13" fill="#0D9488" />
							<text x={b.x + 50} y="44" textAnchor="middle" fill="#fffcf6" fontSize="13" fontWeight="800">{b.n}</text>
							<text x={b.x + 50} y="73" textAnchor="middle" fill="#351f17" fontSize="12" fontWeight="800">{b.t}</text>
						</g>
					))}
				</svg>
			),
		},
	};

	const entry = items[kind];
	if (!entry) return null;
	return (
		<figure className="diagram-card">
			{entry.svg}
			<figcaption>{entry.label}</figcaption>
		</figure>
	);
}
