import { e, icon, btn, options, date } from "./ui.js";
import { levels, kinds, mastery, today } from "./model.js";
import { formats, difficulty, priority } from "./editor.js";
import { landscape } from "./landscape.js";
const art = landscape();
const nav = {
  Home: "house",
  Learn: "book-open",
  Revise: "repeat-2",
  Practice: "circle-help",
  Mistakes: "notebook-pen",
  Resources: "folder-open",
  Progress: "chart-no-axes-column",
  Settings: "settings",
};
const icons = [
  "chart-no-axes-combined",
  "grid-2x2",
  "function-square",
  "code-xml",
  "database",
  "brain-circuit",
  "network",
  "lightbulb",
];
const go = (id, text, ic = "", cls = "") => btn("go:" + id, text, ic, cls);
const empty = (t) => `<p class="empty">${e(t)}</p>`;
const add = (kind, id = "") =>
  btn("add:" + kind + ":" + id, "Add " + kind.toLowerCase(), "plus", "outline");
const line = (a, b = "") => `<div class="line">${a}${b}</div>`;
const h = (t) => `<h2>${e(t)}</h2>`;
export function shell({ ws, live, page }) {
  document.querySelector("aside").innerHTML =
    `<div class="brand"><img width="34" src="icon.svg">RecallOS</div>
 <div class="switch">${icon("layers")}<select aria-label="Workspace" id="workspace">${options([...live.filter((x) => x.kind === "Workspace").map((x) => [x.id, x.title]), ["new", "+ New workspace"]], ws.id)}</select></div>
 <nav>${Object.entries(nav)
   .slice(0, -1)
   .map(([n, i]) => go(n, n, i, page === n ? "active" : ""))
   .join("")}</nav>
 <div class="bottom">${go("Settings", "Settings", "settings", page === "Settings" ? "active" : "")}<div class="local">${icon("hard-drive")} Stored locally</div></div>`;
  document.querySelector("header").innerHTML =
    btn("menu", "", "panel-left") +
    `<label class="search">${icon("search")}<input type="search" aria-label="Search" id="search" placeholder="Search anything…"><kbd>/</kbd></label>` +
    btn("theme", "", "moon") +
    btn("quick", "Quick add", "plus", "primary");
}
export function view(ctx) {
  const {
    ws,
    page,
    node,
    live,
    children,
    path,
    under,
    query,
    search,
    filters,
    get,
    rows,
  } = ctx;
  const local = live.filter((r) => under(r, ws.id)),
    subjects = children(ws.id),
    chapters = local.filter((r) => r.kind === "Chapter");
  const opened = JSON.parse(localStorage.getItem("recent") || "[]")
    .map(get)
    .filter((r) => local.includes(r));
  const due = local.filter((r) => r.next && r.next <= today());
  const wrong = (r) => r.attempts.at(-1)?.correct === false;
  const unfinished = (r) =>
    r.priority === "High" && r.mastery !== "Mastered" && r.status !== "Done";
  const list = (rs, msg = "Nothing here yet.") =>
    rs.length
      ? rs
          .map(
            (r) =>
              `<div class="row">${r.kind === "Task" ? btn("toggle:" + r.id, "", r.status === "Done" ? "square-check" : "square") : ""}<button class="item" data-action="go:${r.id}"><strong>${e(r.title)}</strong><small>${e(
                [
                  r.kind,
                  ...path(r)
                    .slice(page === "Search" ? 0 : 1, -1)
                    .map((p) => p.title),
                  r.mastery,
                  r.resolution,
                  r.next && "Due " + r.next,
                  r.kind === "Question" &&
                    (r.attempts.length
                      ? wrong(r)
                        ? "Incorrect"
                        : "Correct"
                      : "Unattempted"),
                ]
                  .filter(Boolean)
                  .join(" · "),
              )}</small></button>${r.star ? icon("star") : ""}${icon("chevron-right")}</div>`,
          )
          .join("")
      : empty(msg);
  const panel = (title, body, action = "") =>
    `<section class="panel">${line(h(title), action)}${body}</section>`;
  const controls = (r) =>
    `<div class="actions">${btn("edit:" + r.id, "", "pencil") + btn("up:" + r.id, "", "arrow-up") + btn("down:" + r.id, "", "arrow-down") + btn("trash:" + r.id, "", "trash-2")}</div>`;
  const syllabus =
    subjects
      .map(
        (s, i) =>
          `<div class="row"><span class="tile t${i % 6}">${icon(icons[i % 8])}</span><button class="item" data-action="go:${s.id}"><strong>${e(s.title)}</strong><small>${children(s.id).length} chapters</small></button>${page === "Learn" ? controls(s) : icon("chevron-right")}</div>`,
      )
      .join("") || empty("Add a subject to start your syllabus.");
  const heading = (title, act = "") => line("<h1>" + e(title) + "</h1>", act);
  const backup = localStorage.getItem("backup");
  if (page === "Home") {
    const last =
      chapters.find((r) => r.id === localStorage.getItem(ws.id)) || chapters[0];
    const tasks = local.filter(
      (r) =>
        r.kind === "Task" &&
        (!r.due || r.due <= today()) &&
        (r.status !== "Done" || r.updated.slice(0, 10) === today()),
    );
    const days = Math.round(
      (Date.parse(ws.target) - Date.parse(today())) / 86400000,
    );
    const recent = local
      .filter((r) => kinds.includes(r.kind))
      .sort((a, b) => b.updated.localeCompare(a.updated));
    return (
      heading(
        "Home",
        '<span class="date">' +
          icon("calendar-days") +
          new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          }) +
          "</span>",
      ) +
      `<section class="hero">${art}<div><small>${icon("graduation-cap")} ACTIVE WORKSPACE</small><h1>${e(ws.title)}</h1><p>${ws.target ? `<b>${Math.abs(days)} days ${days >= 0 ? "left" : "past target"}</b> &nbsp; · &nbsp; ${date(ws.target)}` : "No target date set"}</p>${go(last?.id || "Learn", localStorage.getItem(ws.id) && last ? "Continue learning" : "Start learning", "arrow-right", "primary reverse")}${btn("edit:" + ws.id, "", "pencil", "heroEdit")}</div></section>
 <div class="columns"><div>${panel("Subjects", syllabus, go("Learn", "View syllabus", "arrow-right", "link reverse"))}</div>
 <div>${panel("Today’s tasks", tasks.length ? list(tasks) : `<div class="blank">${icon("list-checks")}<strong>No tasks for today</strong><small>Add a task to plan your study.</small></div>`, btn("add:Task", "", "plus", "link"))}
 ${panel(
   "Study queue",
   [
     ["Revise", "Due for revision", due.length, "repeat-2"],
     [
       "Incorrect",
       "Incorrect questions",
       local.filter(wrong).length,
       "circle-x",
     ],
     ["Priority", "High priority", local.filter(unfinished).length, "flag"],
     ["Bookmarks", "Bookmarks", local.filter((r) => r.star).length, "bookmark"],
   ]
     .map(([id, t, n, i]) => line(go(id, t, i), "<b>" + n + "</b>"))
     .join(""),
 )}
 ${panel("Recent notes", list(recent.filter((r) => r.kind === "Note").slice(0, 4), "Your latest notes will appear here."), btn("add:Note", "", "plus", "link"))}
 ${opened.length ? panel("Recently opened", list(opened.slice(0, 3))) : ""}
 ${panel("Last backup", "<small>" + date(backup) + "</small>", go("Settings", "Manage", "", "link"))}</div></div>`
    );
  }
  if (page === "Settings")
    return (
      heading("Settings") +
      panel(
        "Workspaces",
        live
          .filter((r) => r.kind === "Workspace")
          .map((r) =>
            line(
              "<b>" + e(r.title) + "</b>",
              '<div class="actions">' +
                btn("edit:" + r.id, "", "pencil") +
                btn("copy:" + r.id, "", "copy") +
                btn("export:" + r.id, "", "download") +
                btn("trash:" + r.id, "", "archive") +
                "</div>",
            ),
          )
          .join(""),
        add("Workspace"),
      ) +
      panel(
        "Storage & backups",
        `<p>Data stays in this browser and does not sync. Clearing site data can erase it. Keep a private backup elsewhere.</p><p id="usage"></p>Last full ZIP generated: ${date(backup)}. Check your downloads.
 <div class="actions">${btn("export", "Full backup", "download", "primary") + btn("persist", "Request persistent storage", "", "outline")}</div>
 <h3>Restore trusted ZIP</h3><p>Merge keeps existing records with matching IDs. Replace removes all current records.</p><select id="mode"><option>Merge</option><option>Replace</option></select><input type="file" id="restore" accept=".zip">`,
      ) +
      panel(
        "Trash & archives",
        rows
          .filter((r) => r.trash)
          .map((r) =>
            line(e(r.title), btn("undo:" + r.id, "Restore", "", "link")),
          )
          .join("") || empty("Trash is empty."),
      )
    );
  if (page === "Learn" && !node)
    return (
      heading("Learn", add("Subject", ws.id)) +
      panel(
        "Syllabus",
        "<p>Editable starter structure. Check coverage against your official syllabus.</p>" +
          syllabus,
      )
    );
  const filter = (key, label, values) =>
    `<select aria-label="${label}" data-filter="${key}">${options([["", label], ...values], filters[key])}</select>`;
  let rs = local,
    title = page,
    action = "",
    before = "",
    extra = "";
  if (node) {
    before =
      '<div class="crumb">' +
      go("Learn", "Learn") +
      path(node)
        .slice(1, -1)
        .map((r) => " / " + go(r.id, r.title))
        .join("") +
      "</div>";
    title = node.title;
    action = controls(node);
    rs = local.filter(
      (r) =>
        r.id !== node.id && (under(r, node.id) || r.links.includes(node.id)),
    );
    if (node.kind === "Subject")
      return (
        before +
        heading(title, action) +
        panel("Chapters", list(children(node.id)), add("Chapter", node.id))
      );
    if (node.kind === "Chapter") {
      const topics = children(node.id).filter((x) => x.kind === "Topic");
      before +=
        heading(title, action) +
        panel(
          "Topics",
          list(topics, "Add topics or save notes directly to this chapter."),
          add("Topic", node.id),
        );
      title = "Knowledge";
      action = btn("export:" + node.id, "Export", "download", "outline");
    }
    extra =
      btn(
        "chapterSet:" + node.id + ":Question",
        "Questions",
        "circle-help",
        "outline",
      ) +
      add("Note", node.id) +
      add("Question", node.id) +
      add("Mistake", node.id);
    rs = rs.filter((r) => kinds.includes(r.kind));
  } else if (page === "Search") {
    rs = search(query);
    extra = filter(
      "workspace",
      "All workspaces",
      live.filter((r) => r.kind === "Workspace").map((r) => [r.id, r.title]),
    );
  } else if (page === "Progress") {
    const topics = local.filter((r) => r.kind === "Topic");
    return (
      heading(page) +
      panel(
        "Topic mastery",
        mastery
          .map((m) =>
            line(
              m,
              "<b>" +
                topics.filter((r) => (r.mastery || mastery[0]) === m).length +
                "</b>",
            ),
          )
          .join(""),
      ) +
      panel(
        "Topics",
        filter("mastery", "All statuses", mastery) +
          list(
            topics.filter(
              (r) =>
                !filters.mastery ||
                (r.mastery || mastery[0]) === filters.mastery,
            ),
          ),
      )
    );
  } else if (page === "Practice") {
    title = "Question bank";
    action = add("Question");
    rs = rs.filter((r) => r.kind === "Question");
    extra = ["format", "difficulty", "year", "source", "attempt", "parent"]
      .map((k, i) =>
        filter(
          k,
          [
            "Format",
            "Difficulty",
            "Year",
            "Source",
            "Attempt",
            "Topic or chapter",
          ][i],
          [
            formats,
            difficulty,
            ...["year", "source"].map((key) => [
              ...new Set(rs.map((r) => r[key]).filter(Boolean)),
            ]),
            ["Unattempted", "Correct", "Incorrect"],
            local
              .filter((r) => ["Chapter", "Topic"].includes(r.kind))
              .map((r) => [r.id, r.title]),
          ][i],
        ),
      )
      .join("");
  } else if (page === "Revise") {
    rs = due;
    before = "<p>Items with a next review date of today or earlier.</p>";
  } else if (page === "Resources") {
    action = add("Resource");
    rs = rs.filter((r) => r.files.length || r.kind === "Resource" || r.source);
  } else if (page === "Mistakes") {
    action = add("Mistake");
    rs = rs.filter((r) => r.kind === "Mistake");
  } else if (page === "Bookmarks") rs = rs.filter((r) => r.star);
  else if (page === "Incorrect") rs = rs.filter(wrong);
  else if (page === "Priority") rs = rs.filter(unfinished);
  rs = rs.filter((r) =>
    Object.entries(filters).every(
      ([k, v]) =>
        !v ||
        (k === "workspace"
          ? under(r, v)
          : k === "attempt"
            ? (r.attempts.length
                ? wrong(r)
                  ? "Incorrect"
                  : "Correct"
                : "Unattempted") === v
            : r[k] === v),
    ),
  );
  return (
    before +
    heading(title, action) +
    '<section class="panel"><div class="actions">' +
    extra +
    filter(
      "kind",
      "All types",
      page === "Search" ? [...levels, ...kinds] : kinds,
    ) +
    filter("priority", "Priority", priority) +
    filter("mastery", "Mastery", mastery) +
    "</div>" +
    list(rs, "No matching items. Use Quick add to capture something new.") +
    "</section>"
  );
}
