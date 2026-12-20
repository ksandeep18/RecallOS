export const levels = ["Workspace", "Subject", "Chapter", "Topic"];
export const kinds = [
  "Note",
  "Question",
  "Mistake",
  "Resource",
  "Task",
  "Formula",
  "Definition",
  "Example",
  "Trap",
  "Doubt",
  "Summary",
  "Theorem",
  "Property",
  "Insight",
];
export const mastery = [
  "Not started",
  "Learning",
  "Understood",
  "Weak",
  "Mastered",
];
export const now = () => new Date().toISOString();
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export const uid = () => crypto.randomUUID();
export const make = (kind, title, parent = "") => ({
  id: uid(),
  kind,
  title,
  parent,
  created: now(),
  updated: now(),
  files: [],
  attempts: [],
  links: [],
});
export function seed() {
  const root = make("Workspace", "GATE DA");
  root.target = "2027-02-14";
  const rows = [root];
  for (const [subject, ...chapters] of [
    [
      "Probability and Statistics",
      "Probability basics",
      "Random variables",
      "Distributions",
      "Descriptive statistics",
      "Hypothesis testing",
    ],
    [
      "Linear Algebra",
      "Vectors and spaces",
      "Matrices",
      "Eigenvalues and eigenvectors",
      "Matrix decomposition",
    ],
    [
      "Calculus and Optimization",
      "Limits and continuity",
      "Differentiation",
      "Optimization",
    ],
    [
      "Programming, Data Structures and Algorithms",
      "Python",
      "Data structures",
      "Algorithms",
    ],
    [
      "Database Management and Data Warehousing",
      "Relational databases",
      "SQL",
      "Data warehousing",
    ],
    ["Machine Learning", "Supervised learning", "Unsupervised learning"],
    ["Artificial Intelligence", "Search", "Logic", "Reasoning"],
    ["General Aptitude", "Verbal aptitude", "Quantitative aptitude"],
  ]) {
    const s = make("Subject", subject, root.id);
    rows.push(s, ...chapters.map((c) => make("Chapter", c, s.id)));
  }
  return rows;
}
export function tree(rows) {
  const map = new Map(rows.map((r) => [r.id, r]));
  const get = (id) => map.get(id);
  const path = (r) => {
    let a = [];
    while (r) {
      a.unshift(r);
      r = get(r.parent);
    }
    return a;
  };
  const under = (r, id) => path(r).some((p) => p.id === id);
  const live = rows.filter((r) => !path(r).some((p) => p.trash));
  const children = (id) => live.filter((r) => r.parent === id);
  const search = (q) =>
    live.filter((r) =>
      [
        ...Object.values(r).filter((v) => typeof v === "string"),
        ...r.files.map((f) => f.name),
        ...r.attempts.map((a) => a.answer),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    );
  return { get, path, under, live, children, search };
}
