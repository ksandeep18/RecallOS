import { zipSync, unzipSync, strToU8, strFromU8 } from "../vendor/browser.js";
import { file } from "./db.js";
import { tree, levels, kinds, now } from "./model.js";
export function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const hash = async (b) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b))).join(
    "-",
  );
export async function archive(all, scope) {
  const { under } = tree(all);
  const rows = scope
    ? all.filter((r) => under(r, scope.id) || under(scope, r.id))
    : all;
  const ids = new Set(rows.map((r) => r.id));
  const manifest = [],
    entries = {};
  for (const f of rows.flatMap((r) => r.files)) {
    const bytes = new Uint8Array(await (await file(f.id)).arrayBuffer());
    entries["files/" + f.id] = bytes;
    manifest.push({ ...f, hash: await hash(bytes) });
  }
  const data = {
    app: "RecallOS",
    version: "1.0",
    schema: 1,
    created: now(),
    scope: scope?.id || "",
    rows: rows.map((r) => ({
      ...r,
      links: r.links.filter((id) => ids.has(id)),
    })),
    manifest,
  };
  entries["data.json"] = strToU8(JSON.stringify(data));
  if (
    entries["data.json"].length +
      manifest.reduce((sum, f) => sum + f.size, 0) >=
    512 * 1024 * 1024
  )
    throw Error(
      "Backup exceeds the 512 MiB restore limit. Export smaller scopes.",
    );
  download(
    new Blob([zipSync(entries, { level: 0 })], { type: "application/zip" }),
    "RecallOS-" + data.created.replaceAll(":", "-") + ".zip",
  );
}
const check = (b) => {
  if (!b) throw Error("Invalid or incompatible backup");
};
const valid = (id) =>
  typeof id === "string" &&
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);
export function validate(rows) {
  check(
    Array.isArray(rows) && rows.some((r) => r.kind === "Workspace" && !r.trash),
  );
  const ids = new Set(),
    map = new Map(rows.map((r) => [r.id, r]));
  for (const r of rows) {
    check(
      valid(r.id) &&
        !ids.has(r.id) &&
        [...levels, ...kinds].includes(r.kind) &&
        typeof r.title === "string" &&
        r.title.trim() &&
        Date.parse(r.created) &&
        Date.parse(r.updated),
    );
    ids.add(r.id);
    for (const [key, v] of Object.entries(r))
      if (!["links", "files", "attempts"].includes(key))
        check(
          /^[a-zA-Z]+$/.test(key) &&
            !["constructor", "prototype", "toString"].includes(key) &&
            (typeof v === "string" ||
              (["star", "trash"].includes(key) && typeof v === "boolean")),
        );
    const i = levels.indexOf(r.kind);
    check(
      i === 0
        ? r.parent === ""
        : (i > 0 ? [levels[i - 1]] : ["Chapter", "Topic"]).includes(
            map.get(r.parent)?.kind,
          ),
    );
    check(
      Array.isArray(r.links) &&
        r.links.every((id) => map.has(id)) &&
        Array.isArray(r.files) &&
        Array.isArray(r.attempts),
    );
    for (const a of r.attempts)
      check(
        typeof a.answer === "string" &&
          typeof a.correct === "boolean" &&
          Date.parse(a.date),
      );
    for (const f of r.files) {
      check(
        valid(f.id) &&
          !ids.has(f.id) &&
          typeof f.name === "string" &&
          typeof f.type === "string" &&
          Number.isSafeInteger(f.size) &&
          f.size > 0 &&
          Date.parse(f.date),
      );
      ids.add(f.id);
    }
  }
}
export async function restore(blob, current, replace) {
  let size = 0;
  const entries = unzipSync(new Uint8Array(await blob.arrayBuffer()), {
    filter: (f) => {
      size += f.originalSize;
      check(size < 512 * 1024 * 1024);
      return true;
    },
  });
  const data = JSON.parse(strFromU8(entries["data.json"]));
  check(
    typeof data.created === "string" &&
      Date.parse(data.created) &&
      typeof data.scope === "string" &&
      typeof data.version === "string",
  );
  check(
    data.app === "RecallOS" &&
      data.schema === 1 &&
      Array.isArray(data.manifest) &&
      (!replace || !data.scope),
  );
  validate(data.rows);
  check(!data.scope || data.rows.some((r) => r.id === data.scope));
  const keep = replace ? [] : current;
  const merged = [...keep],
    added = [];
  const existing = tree(keep);
  let count = 0;
  for (const r of data.rows) {
    const old = existing.get(r.id);
    check(!old || (old.kind === r.kind && old.parent === r.parent));
    for (const f of r.files) {
      const b = entries["files/" + f.id];
      check(
        b?.length === f.size &&
          data.manifest.find((m) => m.id === f.id)?.hash === (await hash(b)),
      );
      count++;
      if (!old) added.push([f.id, new Blob([b], { type: f.type })]);
    }
    if (!old) merged.push(r);
  }
  check(data.manifest.length === count);
  validate(merged);
  return { merged, added };
}
