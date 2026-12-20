import { levels, kinds, tree, make, uid, now, today } from "./model.js";
import * as db from "./db.js";
import { archive, restore, download, validate } from "./backup.js";
import { editor } from "./editor.js";
import { view, shell } from "./views.js";
import { btn, e, render, date } from "./ui.js";
const $ = (s) => document.querySelector(s),
  modal = $("dialog");
let rows = [],
  page = "Home",
  node,
  ws,
  query = "",
  filters = {},
  draft,
  dirty = false,
  timer,
  busy = false,
  notice,
  searchTimer;
const ctx = () => ({ rows, page, node, ws, query, filters, ...tree(rows) });
const get = (id) => rows.find((r) => r.id === id);
function toast(t) {
  clearTimeout(notice);
  $("#toast").textContent = t;
  $("#toast").hidden = false;
  notice = setTimeout(() => ($("#toast").hidden = true), 6000);
}
function draw(full = true) {
  const c = ctx();
  if (full) {
    shell(c);
    $("#search").value = query;
  }
  $("main").innerHTML = view(c);
  render();
  if ($("#usage"))
    navigator.storage?.estimate().then(({ usage, quota }) => {
      if ($("#usage"))
        $("#usage").textContent =
          (usage / 1048576).toFixed(2) +
          " MB used of " +
          Math.round(quota / 1048576) +
          " MB";
    });
}
function show(html) {
  modal.innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  render();
}
function close() {
  clearTimeout(timer);
  draft = null;
  dirty = false;
  modal.close();
  modal.innerHTML = "";
}
function home() {
  ws =
    tree(rows).live.find(
      (r) => r.kind === "Workspace" && r.id === localStorage.getItem("ws"),
    ) || tree(rows).live.find((r) => r.kind === "Workspace");
  node = null;
  page = "Home";
  filters = {};
  query = "";
  draw();
}
function go(id) {
  const r = get(id),
    c = ctx();
  if (r) {
    if (!c.live.includes(r))
      throw Error("Restore this record from trash first.");
    ws = c.path(r)[0];
    localStorage.setItem("ws", ws.id);
    if (kinds.includes(r.kind)) {
      if (!c.under(r, c.ws.id)) home();
      return read(r);
    }
    if (r.kind === "Workspace") return home();
    const chapter = c.path(r).find((p) => p.kind === "Chapter");
    if (chapter) localStorage.setItem(ws.id, chapter.id);
  }
  node = r;
  page = r ? "Learn" : id;
  filters = {};
  query = "";
  draw();
  scrollTo(0, 0);
}
async function save(next, files = [], removed = [], replace = false) {
  validate(next);
  await db.commit(next, files, removed, replace);
  rows = next;
  ws = get(ws.id);
  node = get(node?.id);
}
async function update(r, files = [], removed = []) {
  const record = { ...r, updated: now() };
  await save(
    get(r.id)
      ? rows.map((x) => (x.id === r.id ? record : x))
      : [...rows, record],
    files,
    removed,
  );
}
function sections() {
  const kind = $("[name=kind]")?.value;
  modal.querySelectorAll("[data-for]").forEach((s) => {
    s.hidden = s.dataset.for !== kind;
    s.querySelectorAll("input,select,textarea").forEach(
      (f) => (f.disabled = s.hidden),
    );
  });
}
function files() {
  if ($("#files"))
    $("#files").innerHTML = draft.row.files
      .map((f) => btn("remove:" + f.id, f.name, "trash-2"))
      .join("");
}
function edit(r, fresh = false) {
  draft = { row: structuredClone(r), added: [], removed: [] };
  show(editor(r, ctx(), fresh));
  sections();
  files();
  modal.querySelectorAll("input[type=number]").forEach((f) => (f.step = "any"));
}
function add(kind, parent) {
  if (kinds.includes(kind)) {
    const c = ctx();
    parent =
      parent ||
      (["Chapter", "Topic"].includes(node?.kind) ? node.id : null) ||
      c.live.find(
        (r) =>
          r.kind === "Chapter" &&
          c.under(r, ws.id) &&
          r.id === localStorage.getItem(ws.id),
      )?.id ||
      c.live.find((r) => r.kind === "Chapter" && c.under(r, ws.id))?.id;
    if (!parent) {
      close();
      go("Learn");
      throw Error("In Learn, create a subject and chapter first.");
    }
  }
  edit(make(kind, "", parent), true);
}
function changed() {
  dirty = true;
  sections();
  $("#saveState").textContent = "Unsaved";
  clearTimeout(timer);
  timer = setTimeout(() => run(() => flush(false)), 650);
}
async function flush(done) {
  clearTimeout(timer);
  const form = $("form");
  if (!form) return;
  if (!form.elements.namedItem("title").value.trim() || !form.checkValidity()) {
    $("#saveState").textContent = "Not saved • check title and fields";
    if (done) form.reportValidity();
    return;
  }
  const d = draft,
    data = new FormData(form);
  const r = {
    ...d.row,
    ...Object.fromEntries(data),
    links: data.getAll("links"),
  };
  if (dirty || !get(r.id)) {
    $("#saveState").textContent = "Saving…";
    dirty = false;
    try {
      await update(r, d.added, d.removed);
    } catch (err) {
      dirty = true;
      $("#saveState").textContent = "Save failed • " + err.message;
      throw err;
    }
    if (!dirty) {
      d.added = [];
      d.removed = [];
      d.row = get(r.id);
    } else {
      d.added = d.added.filter(([id]) => !r.files.some((f) => f.id === id));
    }
    $("#saveState").textContent = dirty ? "Unsaved" : "Saved locally";
    draw();
  }
  if (done && !dirty) {
    close();
    if (r.kind === "Workspace") go(r.id);
    else if (kinds.includes(r.kind)) read(get(r.id));
  }
}
const md = (t) => `<article data-md="${e(t)}"></article>`;
function read(r, reveal = false) {
  const question = r.kind === "Question";
  const recent = JSON.parse(localStorage.getItem("recent") || "[]");
  localStorage.setItem(
    "recent",
    JSON.stringify([r.id, ...recent.filter((id) => id !== r.id)].slice(0, 15)),
  );
  const info = [
    "summary",
    "formula",
    "explanation",
    "example",
    "conditions",
    "exceptions",
    "traps",
    "correction",
    "cause",
    "lesson",
    "prevention",
    "personal",
    "rules",
  ]
    .filter((k) => r[k])
    .map((k) => "<h3>" + e(k) + "</h3>" + md(r[k]))
    .join("");
  show(`<div class="line"><small>${e(r.kind)}</small><div class="actions">${btn("star:" + r.id, "", "bookmark", r.star ? "active" : "") + btn("edit:" + r.id, "", "pencil") + btn("trash:" + r.id, "", "trash-2") + btn("close", "", "x")}</div></div>
 <h2>${e(r.title)}</h2>${md(r.body)}
 ${r.files.map((f) => btn("file:" + f.id, f.name, "paperclip") + btn("download:" + f.id, "", "download")).join("")}
 <div id="media"></div>
 ${question ? md(r.choices) + (!reveal ? `<label>Your answer<textarea id="response"></textarea></label>${btn("reveal:" + r.id, "Check my answer", "", "primary")}` : '<h3>Compare your answer</h3><p id="mine"></p>' + md([r.answer, r.solution, r.approach].join("\n\n")) + btn("grade:" + r.id + ":yes", "Correct", "check", "primary") + btn("grade:" + r.id + ":no", "Incorrect", "x", "outline")) : ""}
 ${!question || reveal ? info : ""}
 <p>${e([r.tags, r.priority, r.mastery, r.category, r.resolution, r.due, r.next].filter(Boolean).join(" · "))}</p>
 ${/^https?:\/\//i.test(r.source) ? `<a href="${e(r.source)}" target="_blank" rel="noopener noreferrer">${e(r.source)}</a>` : e(r.source)}
 <div class="actions">${r.links.map((id) => btn("go:" + id, get(id).title, "link")).join("")}</div>
 ${question ? `<details><summary>Attempt history (${r.attempts.length})</summary>${r.attempts.map((a) => "<p>" + date(a.date) + " · " + (a.correct ? "Correct" : "Incorrect") + " · " + e(a.answer) + "</p>").join("")}</details>` : btn("review:" + r.id, "Mark reviewed", "check", "outline")}
 <small>Updated ${date(r.updated)}</small>`);
}
async function action([cmd, id, arg]) {
  const r = get(id),
    c = ctx();
  document.body.classList.remove("drawer");
  switch (cmd) {
    case "chapterSet":
      go(id);
      filters = { kind: arg };
      draw(false);
      break;
    case "menu":
      document.body.classList.toggle(
        matchMedia("(max-width:800px)").matches ? "drawer" : "collapsed",
      );
      break;
    case "theme":
      localStorage.setItem("dark", document.body.classList.toggle("dark"));
      break;
    case "go":
      close();
      go(id);
      break;
    case "quick":
      show(
        '<div class="line"><h2>Quick add</h2>' +
          btn("close", "", "x") +
          '</div><div class="grid">' +
          kinds.map((k) => btn("add:" + k, k, "plus", "outline")).join("") +
          "</div>",
      );
      break;
    case "add":
      add(id, arg);
      break;
    case "edit":
      edit(r);
      break;
    case "preview":
      $("#preview").innerHTML = md($("[name=body]").value);
      render();
      break;
    case "done":
      await flush(true);
      break;
    case "close":
      if (
        !dirty ||
        confirm(
          "Discard unsaved edits? Previously autosaved changes will remain.",
        )
      )
        close();
      break;
    case "remove":
      if (confirm("Remove this attachment?")) {
        draft.row = structuredClone(draft.row);
        draft.row.files = draft.row.files.filter((f) => f.id !== id);
        draft.added = draft.added.filter(([k]) => k !== id);
        draft.removed.push(id);
        files();
        changed();
      }
      break;
    case "star":
      await update({ ...r, star: !r.star });
      draw();
      read(get(id));
      break;
    case "toggle":
      await update({ ...r, status: r.status === "Done" ? "Open" : "Done" });
      draw();
      break;
    case "review":
      await update({ ...r, reviewed: today(), next: "" });
      close();
      draw();
      toast("Reviewed. Set another review date in Study details.");
      break;
    case "reveal": {
      const val = $("#response").value.trim();
      if (!val) throw Error("Enter an answer first.");
      read(r, true);
      $("#mine").textContent = val;
      break;
    }
    case "grade": {
      const a = {
        date: now(),
        answer: $("#mine").textContent,
        correct: arg === "yes",
      };
      const next = rows.map((x) =>
        x === r ? { ...r, attempts: [...r.attempts, a], updated: now() } : x,
      );
      if (!a.correct)
        next.push({
          ...make("Mistake", r.title, r.parent),
          body: a.answer,
          correction: r.answer || "",
          links: [id],
          resolution: "Open",
          occurred: today(),
        });
      await save(next);
      close();
      draw();
      toast(
        a.correct ? "Attempt saved" : "Attempt saved and added to Mistakes",
      );
      break;
    }
    case "up":
    case "down": {
      const siblings = c.children(r.parent).filter((x) => x.kind === r.kind);
      const other = siblings[siblings.indexOf(r) + (cmd === "up" ? -1 : 1)];
      if (!other) return toast("Already at the edge of this list.");
      await save(rows.map((x) => (x === r ? other : x === other ? r : x)));
      draw();
      break;
    }
    case "trash":
    case "undo":
      if (cmd === "trash") {
        if (
          r.kind === "Workspace" &&
          c.live.filter((x) => x.kind === "Workspace").length === 1
        )
          throw Error("Keep at least one active workspace.");
        if (
          !confirm(
            "Move this record and its contents to trash? Restore from Settings.",
          )
        )
          return;
      }
      await update({ ...r, trash: cmd === "trash" });
      close();
      if (node?.id === id || ws.id === id) home();
      else draw();
      break;
    case "copy": {
      const group = c.live.filter(
        (x) => c.under(x, id) && levels.includes(x.kind),
      );
      const map = new Map(group.map((x) => [x.id, uid()]));
      if (
        !confirm(
          "Duplicate the syllabus structure only, without study records?",
        )
      )
        return;
      await save([
        ...rows,
        ...group.map((x) => ({
          ...make(
            x.kind,
            x === r ? x.title + " copy" : x.title,
            map.get(x.parent),
          ),
          id: map.get(x.id),
          target: x.target || "",
        })),
      ]);
      draw();
      break;
    }
    case "export":
      await archive(rows, r);
      if (!r) localStorage.setItem("backup", now());
      draw();
      toast("ZIP generated. Verify your download.");
      break;
    case "persist":
      toast(
        (await navigator.storage?.persist?.())
          ? "Storage persistence granted"
          : "Persistence unavailable or declined",
      );
      break;
    case "file":
    case "download": {
      const meta = rows.flatMap((x) => x.files).find((f) => f.id === id),
        blob = await db.file(id);
      if (
        cmd === "download" ||
        !/^image\/(png|jpeg|webp|gif)$|^application\/pdf$/.test(meta.type)
      )
        return download(blob, meta.name);
      const media = document.createElement(
        meta.type === "application/pdf" ? "iframe" : "img",
      );
      media.src = URL.createObjectURL(blob);
      $("#media").replaceChildren(media);
      modal.addEventListener("close", () => URL.revokeObjectURL(media.src), {
        once: true,
      });
      break;
    }
    case "update":
      if (!dirty)
        (await navigator.serviceWorker.getRegistration()).waiting?.postMessage(
          "activate",
        );
      break;
  }
}
async function run(fn) {
  if (busy) {
    if (dirty) timer = setTimeout(() => run(() => flush(false)), 500);
    return;
  }
  busy = true;
  try {
    await fn();
  } catch (err) {
    toast(err.message);
    if (modal.open) {
      let error = $("#error") || document.createElement("p");
      error.id = "error";
      error.textContent = err.message;
      modal.prepend(error);
      modal.scrollTop = 0;
    }
  } finally {
    busy = false;
  }
}
document.onclick = (ev) => {
  const a = ev.target.closest("[data-action]");
  if (a) run(() => action(a.dataset.action.split(":")));
  else if (!ev.target.closest("aside"))
    document.body.classList.remove("drawer");
};
modal.oncancel = (ev) => {
  ev.preventDefault();
  run(() => action(["close"]));
};
modal.onsubmit = (ev) => {
  ev.preventDefault();
  run(() => flush(true));
};
document.oninput = (ev) => {
  const t = ev.target;
  if (t.id === "search") {
    clearTimeout(searchTimer);
    query = t.value;
    filters = {};
    page = query ? "Search" : "Home";
    node = null;
    searchTimer = setTimeout(() => draw(false), 170);
  } else if (draft && t.id !== "upload") changed();
};
document.onchange = (ev) => {
  const t = ev.target;
  if (t.id === "upload") {
    draft.row = structuredClone(draft.row);
    for (const f of t.files) {
      if (!f.size) {
        $("#saveState").textContent = "Empty file skipped";
        continue;
      }
      const id = uid();
      draft.row.files.push({
        id,
        name: f.name,
        size: f.size,
        type: f.type,
        date: now(),
      });
      draft.added.push([id, f]);
      changed();
    }
    t.value = "";
    files();
  }
  if (t.id === "workspace") {
    if (t.value === "new") {
      t.value = ws.id;
      add("Workspace");
    } else go(t.value);
  }
  if (t.dataset.filter) {
    filters[t.dataset.filter] = t.value;
    draw(false);
  }
  if (t.id === "restore" && t.files.length)
    run(async () => {
      const replace = $("#mode").value === "Replace",
        blob = t.files[0];
      t.value = "";
      const { merged, added } = await restore(blob, rows, replace);
      if (
        confirm(
          replace
            ? "Replace ALL local data with this backup?"
            : "Merge new records? Existing IDs will be skipped.",
        )
      ) {
        await save(merged, added, [], replace);
        if (replace) localStorage.removeItem("backup");
        home();
        toast("Restore complete");
      }
    });
};
document.onkeydown = (ev) => {
  if (
    modal.open ||
    ev.ctrlKey ||
    ev.metaKey ||
    ev.altKey ||
    ev.target.matches("input,textarea,select")
  )
    return;
  if (ev.key === "/") {
    ev.preventDefault();
    $("#search").focus();
  }
  if (ev.key === "n") {
    ev.preventDefault();
    run(() => action(["quick"]));
  }
};
window.onbeforeunload = (ev) => {
  if (dirty || busy) {
    ev.preventDefault();
    ev.returnValue = true;
  }
};
try {
  document.body.classList.toggle(
    "dark",
    localStorage.getItem("dark") === "true",
  );
  rows = await db.open();
  validate(rows);
  home();
  if ("serviceWorker" in navigator) {
    const reg = await navigator.serviceWorker.register("./sw.js");
    const offer = () => {
      if (reg.waiting && navigator.serviceWorker.controller && !$("#upgrade"))
        document.body.insertAdjacentHTML(
          "beforeend",
          '<div id="upgrade">' +
            btn("update", "Reload update", "", "primary") +
            "</div>",
        );
    };
    offer();
    reg.onupdatefound = () => (reg.installing.onstatechange = offer);
    navigator.serviceWorker.oncontrollerchange = () => {
      if (!dirty && !busy) location.reload();
      else toast("Update available. Save and reload.");
    };
  }
} catch (err) {
  $("main").textContent = "Could not initialize RecallOS: " + err.message;
}
