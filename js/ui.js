import { marked } from "../vendor/marked.esm.js";
export const e = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
marked.use({
  renderer: {
    html(token) {
      return e(token.text);
    },
    image(token) {
      return e(token.text);
    },
  },
});
export const icon = (name) => `<i data-lucide="${name}"></i>`;
export const btn = (cmd, text, name = "", cls = "") =>
  `<button type="button" data-action="${e(cmd)}" class="${cls}" aria-label="${e(text || cmd.split(":")[0])}">${name ? icon(name) : ""}${e(text)}</button>`;
export const options = (list, value) =>
  list
    .map((opt) => {
      const [v, t] = Array.isArray(opt) ? opt : [opt, opt];
      return `<option value="${e(v)}" ${v === value ? "selected" : ""}>${e(t)}</option>`;
    })
    .join("");
export const date = (d) =>
  d
    ? new Date(d.length === 10 ? d + "T12:00" : d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Never";
export function render() {
  lucide.createIcons();
  document.querySelectorAll("[data-md]").forEach((el) => {
    const source = el.dataset.md;
    delete el.dataset.md;
    const math = [];
    const raw = marked.parse(
      source.replace(
        /\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g,
        (m) => "MATHPLACE" + (math.push(m) - 1) + "END",
      ),
    );
    el.innerHTML = DOMPurify.sanitize(
      raw.replace(/MATHPLACE(\d+)END/g, (_, n) => e(math[n])),
      {
        USE_PROFILES: { html: true },
        FORBID_TAGS: [
          "img",
          "style",
          "form",
          "input",
          "button",
          "audio",
          "video",
          "source",
          "iframe",
          "object",
          "svg",
          "textarea",
          "select",
          "link",
        ],
        ALLOW_DATA_ATTR: false,
        FORBID_ATTR: ["style", "class", "id", "name", "src", "srcset"],
      },
    );
    el.querySelectorAll("a").forEach((a) => {
      if (!/^https?:\/\//i.test(a.getAttribute("href")))
        a.removeAttribute("href");
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
    renderMathInElement(el, {
      throwOnError: false,
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
      ],
    });
  });
}
