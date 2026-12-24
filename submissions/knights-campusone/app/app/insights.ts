export const localDay = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" }).format(
    new Date(),
  );
type Case = {
  kind: string;
  stage: number;
  created: number;
  reopens: number;
  verified: number;
  followers: number[];
  due?: number;
};
export function summarize(rows: Case[], now = Date.now()) {
  const closed = rows.filter((x) => x.stage === 4);
  const late = rows.filter(
    (x) => ![2, 4].includes(x.stage) && (x.due || x.created + 86400000) <= now,
  );
  return {
    open: rows.length - closed.length,
    closed: closed.length,
    overdue: late.length,
    awaiting: rows.filter((x) => x.stage === 2).length,
    reopens: rows.reduce((n, x) => n + x.reopens, 0),
    joins: rows.reduce((n, x) => n + Math.max(0, x.followers.length - 1), 0),
    rate: rows.length ? Math.round((100 * closed.length) / rows.length) : 0,
  };
}
export function csv(rows: (string | number)[][]) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          let s = String(cell);
          if (/^[\s]*[=+@\-]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
}
export function download(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
