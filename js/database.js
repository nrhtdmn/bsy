const DB = (() => {
  const STORES = [
    "personnel",
    "leave",
    "attendance",
    "tasks",
    "awards",
    "discipline",
    "meetings",
    "duty",
    "items",
    "assign",
    "vehicles",
    "maint",
    "faults",
    "requests",
    "inspections",
    "findings",
    "docs",
    "templates",
    "training",
    "firing",
    "ammo",
    "barrel",
    "announcements",
    "assets",
    "consum",
    "dates",
    "log",
  ];
  let db;
  const open = () =>
    new Promise((res, rej) => {
      const r = indexedDB.open("bys", 2);
      r.onupgradeneeded = () =>
        STORES.forEach((s) => {
          if (!r.result.objectStoreNames.contains(s))
            r.result.createObjectStore(s, {
              keyPath: "id",
              autoIncrement: true,
            });
        });
      r.onsuccess = () => {
        db = r.result;
        res();
      };
      r.onerror = () => rej(r.error);
    });
  const tx = (s, m, f) =>
    new Promise((res, rej) => {
      const t = db.transaction(s, m),
        q = f(t.objectStore(s));
      t.oncomplete = () => res(q.result);
      t.onerror = () => rej(t.error);
    });
  const all = (s) => tx(s, "readonly", (o) => o.getAll());
  const load = async () => {
    const o = {};
    await Promise.all(STORES.map(async (s) => (o[s] = await all(s))));
    return o;
  };
  const log = (s, a, v, x) =>
    tx("log", "readwrite", (o) =>
      o.add({
        t: new Date().toISOString(),
        s,
        a,
        n: v.name || v.title || v.no || v.code || v.id,
        x: x || "",
      }),
    );
  const put = async (s, v, x, q) => {
    const a = x ? "Düzeltme" : v.id ? "Düzenlendi" : "Eklendi",
      id = await tx(s, "readwrite", (o) => o.put(v));
    if (!q) await log(s, a, { ...v, id: v.id || id }, x);
    return id;
  };
  const del = async (s, id) => {
    const v = (await all(s)).find((x) => x.id === id) || { id };
    await tx(s, "readwrite", (o) => o.delete(id));
    await log(s, "Silindi", v);
  };
  const clear = (s) => tx(s, "readwrite", (o) => o.clear());
  const raw = (s, v) => tx(s, "readwrite", (o) => o.put(v));
  return { open, all, load, put, del, clear, raw, log, STORES };
})();
