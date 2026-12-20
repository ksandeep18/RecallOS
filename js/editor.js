import { e, btn, options } from "./ui.js";
import { levels, kinds, mastery, today } from "./model.js";
export const formats = [
  "MCQ",
  "MSQ",
  "Numerical",
  "True/False",
  "Descriptive",
  "Coding",
  "Scenario",
];
export const priority = ["Normal", "High", "Low"];
export const difficulty = ["Medium", "Easy", "Hard"];
export function editor(r, ctx, fresh) {
  const { live, path, under, ws } = ctx;
  const content = kinds.includes(r.kind);
  const field = (key, label, type = "text", def = "") => {
    const v = r[key] ?? def;
    return `<label>${label}${Array.isArray(type) ? `<select name="${key}">${options(type, v)}</select>` : type === "area" ? `<textarea name="${key}" spellcheck="false" rows="${key === "body" ? 7 : 3}" placeholder="${key === "body" ? "Write Markdown here. Use $…$ for math." : ""}">${e(v)}</textarea>` : `<input name="${key}" type="${type}" value="${e(v)}" ${key === "title" ? "required autofocus" : ""}>`}</label>`;
  };
  const grid = (...args) => '<div class="grid">' + args.join("") + "</div>";
  const choices = live
    .filter((x) => under(x, ws.id) && ["Topic", "Chapter"].includes(x.kind))
    .map((x) => [
      x.id,
      path(x)
        .slice(1)
        .map((p) => p.title)
        .join(" / "),
    ]);
  return `<form><div class="line"><h2>${fresh ? "New" : "Edit"} ${e(r.kind.toLowerCase())}</h2>${btn("close", "", "x")}</div>
 ${field("title", "Title")}
 ${r.kind === "Workspace" ? field("target", "Target date", "date") : ""}
 ${r.kind === "Chapter" ? grid(field("priority", "Priority", priority), field("minutes", "Estimated minutes", "number")) : ""}
 ${r.kind === "Topic" ? field("mastery", "Status", mastery) : ""}
 ${content ? grid(field("kind", "Type", kinds), field("parent", "Chapter or topic", choices)) + field("body", r.kind === "Question" ? "Question text" : r.kind === "Mistake" ? "Incorrect reasoning" : "Content", "area") + btn("preview", "Preview", "eye", "link") + '<article id="preview"></article>' : ""}
 <section data-for="Question">${grid(field("format", "Question type", formats), field("year", "Exam year", "number"))}
 ${field("choices", "Options (one per line)", "area") + field("answer", "Correct answer") + field("solution", "Detailed solution", "area") + field("approach", "Exam approach") + grid(field("tolerance", "Tolerance", "number"), field("marks", "Marks", "number")) + field("rules", "Marking rules") + field("personal", "Personal notes")}</section>
 <section data-for="Mistake">${field("category", "Cause", ["Conceptual error", "Formula error", "Calculation error", "Interpretation error", "Ignored condition", "Time management", "Careless error", "Guessing"]) + field("correction", "Correct reasoning", "area") + field("cause", "Root cause") + field("lesson", "Key lesson") + field("prevention", "Prevention") + grid(field("occurred", "Occurred", "date", today()), field("count", "Occurrences", "number", "1")) + field("resolution", "Status", ["Open", "Resolved"])}</section>
 <section data-for="Task">${grid(field("due", "Due", "date", today()), field("status", "Status", ["Open", "Done"]))}</section>
 ${field("tags", "Tags (comma separated)")}
 ${
   content
     ? `<details><summary>Study details & links</summary>${grid(field("priority", "Priority", priority), field("difficulty", "Difficulty", difficulty), field("mastery", "Mastery", mastery), field("minutes", "Estimated minutes", "number"), field("reviewed", "Last reviewed", "date"), field("next", "Next review", "date")) + field("source", "Source or URL")}
 <label>Related concepts or questions (Ctrl / ⌘ to select multiple)<select name="links" multiple>${live
   .filter(
     (x) =>
       x.id !== r.id &&
       under(x, ws.id) &&
       !["Workspace", "Subject"].includes(x.kind),
   )
   .map(
     (x) =>
       `<option value="${x.id}" ${r.links.includes(x.id) ? "selected" : ""}>${e(x.kind + " · " + x.title)}</option>`,
   )
   .join("")}</select></label></details>
 <details><summary>Revision & explanation</summary>${["Explanation", "Summary", "Formula", "Example", "Conditions", "Exceptions", "Traps"].map((k) => field(k.toLowerCase(), k, "area")).join("")}</details>
 <label>Attachments<input type="file" multiple id="upload"></label><div id="files"></div>`
     : ""
 }
 <footer><small id="saveState" role="status"></small>${btn("done", "Done", "check", "primary")}</footer></form>`;
}
