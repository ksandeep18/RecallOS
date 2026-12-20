import { seed } from "./model.js";
let db, revision;
function result(req) {
  return new Promise((ok, fail) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
}
export async function open() {
  const req = indexedDB.open("RecallOS", 1);
  req.onupgradeneeded = (e) => {
    if (e.oldVersion === 0) {
      req.result.createObjectStore("files");
      req.result
        .createObjectStore("state")
        .put({ rows: seed(), revision: 0 }, "main");
    }
  };
  db = await result(req);
  db.onversionchange = () => {
    db.close();
    alert("Database updated. Reload to continue.");
  };
  const state = await result(
    db.transaction("state").objectStore("state").get("main"),
  );
  revision = state.revision;
  return state.rows;
}
export const file = (id) =>
  result(db.transaction("files").objectStore("files").get(id));
export function commit(rows, added = [], removed = [], replace = false) {
  const tx = db.transaction(["state", "files"], "readwrite");
  const state = tx.objectStore("state"),
    files = tx.objectStore("files");
  return new Promise((ok, fail) => {
    tx.oncomplete = () => {
      revision++;
      ok();
    };
    tx.onabort = () =>
      fail(
        tx.error ||
          new Error("Data changed in another tab. Copy your edits and reload."),
      );
    const read = state.get("main");
    read.onsuccess = () => {
      if (read.result.revision !== revision) return tx.abort();
      if (replace) files.clear();
      removed.forEach((id) => files.delete(id));
      added.forEach(([id, blob]) => files.add(blob, id));
      state.put({ revision: revision + 1, rows }, "main");
    };
  });
}
