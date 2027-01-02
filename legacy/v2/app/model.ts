export const courses = [
  "Machine Learning",
  "Computer Vision",
  "Deep Learning",
  "Natural Language Processing",
  "Cloud Computing",
  "Major Project",
];
export const faculty = [
  "S. Joshi",
  "R. Mehta",
  "K. Sharma",
  "P. Kapoor",
  "N. Verma",
  "A. Rao",
];
export const tasks = [
  "Classification report",
  "Image filtering lab",
  "Neural networks lab",
  "Text processing assignment",
  "Cloud deployment report",
  "Project documentation",
];
export const months = [
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const initial = {
  revision: 0,
  approved: false,
  forwarded: false,
  rows: courses.map((name, i) => ({
    name,
    status: [
      "Cleared",
      "Cleared",
      "Pending",
      "In review",
      "Cleared",
      "Cleared",
    ][i],
    note: "",
    key: "",
    file: "",
    attendance: [17, 18, 16, 17, [20, 15, 14, 13, 19, 18][i]].map((n) => [
      n,
      20,
    ]),
  })),
};
export type RecordData = typeof initial;
export function rate(rows: RecordData["rows"]) {
  const [n, t] = rows
    .flatMap((r) => r.attendance)
    .reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  return t ? Math.floor((10000 * n) / t) / 100 : 0;
}
export function ready(s: RecordData) {
  return rate(s.rows) >= 75 && s.rows.every((r) => r.status === "Cleared");
}
