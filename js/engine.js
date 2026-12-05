const BAN =
  /koordinat|ate[şs]\s*emri|balistik|sevk|menzil|mgrs|enlem|boylam|gerçek hedef|\d{1,3}[.,]\d{3,}\s*[;,]\s*\d{1,3}[.,]\d{3,}/i;
const nm = (D, id) => {
  const p = D.personnel.find((x) => x.id === id);
  return p ? (p.rank ? p.rank + " " : "") + p.name : "";
};
const fld = (M, k) => M.fields.find((f) => f.k === k);
const lbl = (M, c) => (typeof c === "object" ? c.l : fld(M, c)?.l || c);
const val = (M, c, r, D) => {
  if (typeof c === "object") return String(c.fn(r, D) ?? "");
  const f = fld(M, c);
  if (!f) return String(r[c] ?? "");
  const x = r[c];
  if (x == null || x === "") return "";
  if (f.t === "person") return nm(D, x);
  if (f.t === "ref") {
    const o = D[f.s].find((y) => y.id === x);
    return o ? String(o[f.lab]) : "?";
  }
  if (f.t === "pmulti") return x.map((i) => nm(D, i)).join(", ");
  if (f.t === "file") return x.name;
  if (f.t === "dt") return x.replace("T", " ");
  return String(x);
};
const fh = (f, r, D) => {
  let x = r[f.k];
  if (x == null) x = typeof f.def === "function" ? f.def() : (f.def ?? "");
  const a = `name="${f.k}"`,
    q = f.req ? " *" : "";
  if (f.t === "pmulti")
    return `<div class="fl"><span>${esc(f.l)}${q}</span><div class="chk">${D.personnel.map((p) => `<label><input type="checkbox" name="${f.k}" value="${p.id}"${(x || []).includes(p.id) ? " checked" : ""}> ${esc(nm(D, p.id))}</label>`).join("")}</div></div>`;
  let h;
  if (f.t === "area") h = `<textarea ${a} rows="3">${esc(x)}</textarea>`;
  else if (f.t === "sel")
    h = `<select ${a}>${f.o.map((o) => `<option${o === x ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  else if (f.t === "person" || f.t === "ref") {
    const A = f.t === "person" ? D.personnel : D[f.s];
    h = `<select ${a}><option value="">—</option>${A.map((o) => `<option value="${o.id}"${o.id === x ? " selected" : ""}>${esc(f.t === "person" ? nm(D, o.id) : o[f.lab])}</option>`).join("")}</select>`;
  } else if (f.t === "file")
    h = `<input ${a} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt">${x && x.name ? `<small>Mevcut: ${esc(x.name)}</small>` : ""}`;
  else
    h = `<input ${a} type="${{ num: "number", date: "date", dt: "datetime-local" }[f.t] || "text"}" value="${esc(x)}"${f.t === "num" ? ' step="any"' : ""}${f.t === "text" ? ' maxlength="200"' : ""}>`;
  return `<label>${esc(f.l)}${q}${h}</label>`;
};
const parse = (M, fd, old) => {
  const v = { ...old };
  for (const f of M.fields) {
    if (f.ro) continue;
    const s = fd.get(f.k);
    if (f.t === "pmulti") v[f.k] = fd.getAll(f.k).map(Number);
    else if (f.t === "file") {
      if (s && s.size) {
        if (s.size > 5e6) throw "Dosya 5 MB sınırını aşıyor.";
        if (!/\.(pdf|docx?|xlsx?|jpe?g|png|txt)$/i.test(s.name))
          throw "Desteklenmeyen dosya türü (PDF, DOC, DOCX, XLS, XLSX, JPG, PNG, TXT).";
        v[f.k] = { name: s.name, type: s.type, size: s.size, blob: s };
      }
    } else if (f.t === "num") v[f.k] = s === "" || s == null ? "" : +s;
    else if (f.t === "person" || f.t === "ref") v[f.k] = s ? +s : "";
    else v[f.k] = (s ?? "").toString().trim();
  }
  return v;
};
const Eng = {
  M: {},
  nm,
  val,
  lbl,
  BAN,
  def(M) {
    this.M[M.id] = M;
    App.reg(M.id, M.title, M.icon, (el) => this.page(M, el), M.g);
  },
  stock(D) {
    const A = {};
    D.ammo
      .slice()
      .sort((a, b) => (a.cd || "").localeCompare(b.cd || "") || a.id - b.id)
      .forEach((r) => (A[r.code] = r));
    const T = {};
    Object.values(A).forEach(
      (r) => (T[r.type] = (T[r.type] || 0) + (+r.rem || 0)),
    );
    return Object.entries(T);
  },
  chart(id, cfg) {
    if (!window.Chart || !document.getElementById(id)) return;
    Chart.getChart(id)?.destroy();
    cfg.options = { responsive: true, ...(cfg.options || {}) };
    new Chart(document.getElementById(id), cfg);
  },
  detail: (M, r, D) =>
    M.fields
      .filter((f) => f.t !== "file")
      .map((f) => `<div><b>${esc(f.l)}:</b> ${esc(val(M, f.k, r, D))}</div>`)
      .join(""),
  tab(M, R, D, off = {}) {
    const ks = M.fields
        .filter((f) => f.t !== "file" && off[M.id + "." + f.k] !== false)
        .map((f) => f.k)
        .concat(M.cols.filter((c) => typeof c === "object")),
      cl = (s) => (M.ban && BAN.test(s) ? "[hariç tutuldu]" : s);
    return {
      t: M.title,
      h: ks.map((k) => lbl(M, k)),
      r: R.map((r) => ks.map((k) => cl(val(M, k, r, D)))),
    };
  },
  print(t, b) {
    const w = open("", "_blank");
    if (!w) return alert("Açılır pencere engellendi.");
    w.document.write(
      `<title>${esc(t)}</title><body style="font:14px sans-serif"><p style="border:1px solid #c9a227;padding:6px;font-size:12px">${DISC}</p><h2>${esc(t)}</h2>${b}</body>`,
    );
    w.document.close();
    w.print();
  },
  async pin() {
    const h = App.S.pin;
    if (!h) return true;
    const p = prompt("Düzenleme PIN kodu:");
    return p != null && (await sha(p)) === h;
  },
  async seed() {
    if ((await DB.all("templates")).length) return;
    for (const [n, h] of SEED)
      await DB.put(
        "templates",
        {
          name: n,
          body: h
            .split("|")
            .map((x) => x + ": ")
            .join("\n"),
        },
        0,
        1,
      );
  },
  async form(M, old, done) {
    const D = await DB.load(),
      r = old || {};
    App.modal(
      `<form><h3>${old ? "Düzenle" : "Yeni kayıt"} — ${esc(M.title)}</h3>${M.notice ? `<div class="warn">${M.notice}</div>` : ""}${M.fields
        .filter((f) => !f.ro)
        .map((f) => fh(f, r, D))
        .join(
          "",
        )}<div class="row"><button>Kaydet</button><button type="button" class="ghost" data-x>İptal</button></div></form>`,
      async (_, fd) => {
        const v = parse(M, fd, r);
        for (const f of M.fields)
          if (
            f.req &&
            (v[f.k] === "" ||
              v[f.k] == null ||
              (Array.isArray(v[f.k]) && !v[f.k].length))
          )
            return f.l + " zorunludur.";
        if (M.ban) {
          const b = JSON.stringify(
            Object.values(v).filter((x) => typeof x === "string"),
          ).match(BAN);
          if (b)
            return `"${b[0]}" ifadesi operasyonel/hassas bilgi içerebilir; bu modülde kaydedilemez.`;
        }
        const e = M.v && M.v(v, await DB.load(), r.id);
        if (e) return e;
        await DB.put(M.store, v);
        if (M.after) await M.after(v, await DB.load());
        done();
      },
    );
  },
  async files(M, r) {
    const box = App.view('<h3>Dosyalar</h3><div id="fv"></div>'),
      h = $("#fv", box);
    for (const f of M.fields.filter((f) => f.t === "file" && r[f.k])) {
      const x = r[f.k],
        u = URL.createObjectURL(x.blob),
        e = (x.name.split(".").pop() || "").toLowerCase(),
        d = document.createElement("div");
      d.innerHTML = `<p><b>${esc(x.name)}</b> (${Math.ceil(x.size / 1024)} KB) <a download="${esc(x.name)}" href="${u}">İndir</a></p>`;
      h.append(d);
      if (/^(jpe?g|png)$/.test(e))
        d.insertAdjacentHTML(
          "beforeend",
          `<img src="${u}" style="max-width:100%">`,
        );
      else if (e === "txt")
        d.insertAdjacentHTML(
          "beforeend",
          `<pre>${esc(await x.blob.text())}</pre>`,
        );
      else if (e === "pdf" && window.pdfjsLib) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = "libraries/pdf.worker.min.js";
        const p = await pdfjsLib.getDocument({
          data: await x.blob.arrayBuffer(),
        }).promise;
        for (let i = 1; i <= Math.min(p.numPages, 5); i++) {
          const g = await p.getPage(i),
            vp = g.getViewport({ scale: 1.2 }),
            c = document.createElement("canvas");
          c.width = vp.width;
          c.height = vp.height;
          c.style.maxWidth = "100%";
          d.append(c);
          await g.render({ canvasContext: c.getContext("2d"), viewport: vp })
            .promise;
        }
      } else
        d.insertAdjacentHTML(
          "beforeend",
          "<small>Bu dosya türü önizlenemez; indirebilirsiniz.</small>",
        );
    }
  },
  async page(M, el) {
    const q0 = App.q;
    App.q = "";
    const hasF = M.fields.some((f) => f.t === "file"),
      sc = M.cols.filter((c) => typeof c === "string"),
      dateish = ["date", "dt"].includes(fld(M, M.sort)?.t);
    let first = 1;
    el.innerHTML = `<h2>${M.icon} ${esc(M.title)}</h2>${M.notice ? `<div class="warn">${M.notice}</div>` : ""}<div id="tp"></div>
 <div class="tools"><input id="q" type="search" placeholder="Ara…" value="${esc(q0)}"><select id="fl" hidden></select><select id="fp" hidden></select>
 <select id="so">${sc.map((c) => `<option value="${c}"${c === M.sort ? " selected" : ""}>Sırala: ${esc(lbl(M, c))}</option>`).join("")}</select><button id="add">+ Yeni</button><button id="ex" class="ghost">CSV</button></div>
 <table><thead><tr>${M.cols.map((c) => `<th>${esc(lbl(M, c))}</th>`).join("")}<th></th></tr></thead><tbody id="tb"></tbody></table>`;
    let D, R;
    const draw = async () => {
      D = await DB.load();
      R = D[M.store].map((r) => (M.calc ? { ...r, ...M.calc(r, D) } : r));
      if (first) {
        first = 0;
        if (M.filter) {
          const f = fld(M, M.filter),
            o =
              f && f.o
                ? f.o
                : [...new Set(R.map((r) => r[M.filter]).filter(Boolean))];
          $("#fl").hidden = false;
          $("#fl").innerHTML =
            '<option value="">Tümü</option>' +
            o.map((x) => `<option>${esc(x)}</option>`).join("");
        }
        if (M.pk) {
          $("#fp").hidden = false;
          $("#fp").innerHTML =
            '<option value="">Tüm personel</option>' +
            D.personnel
              .map(
                (p) => `<option value="${p.id}">${esc(nm(D, p.id))}</option>`,
              )
              .join("");
        }
      }
      const q = $("#q").value.toLowerCase(),
        f = $("#fl").value,
        p = $("#fp").value,
        s = $("#so").value;
      R = R.filter(
        (r) =>
          (!f || String(r[M.filter]) === f) &&
          (!p || [].concat(r[M.pk]).includes(+p)) &&
          (!q ||
            M.fields
              .filter((x) => x.t !== "file")
              .map((x) => val(M, x.k, r, D))
              .concat(
                M.cols
                  .filter((c) => typeof c === "object")
                  .map((c) => val(M, c, r, D)),
              )
              .join(" ")
              .toLowerCase()
              .includes(q)),
      ).sort((a, b) => {
        const A = val(M, s, a, D),
          B = val(M, s, b, D);
        return dateish && s === M.sort
          ? B.localeCompare(A)
          : A.localeCompare(B, "tr", { numeric: true });
      });
      $("#tb").innerHTML =
        R.map((r) => {
          const lk = M.lock && M.lock(r),
            fg = M.flag && M.flag(r, D);
          return `<tr>${M.cols.map((c, i) => `<td data-l="${esc(lbl(M, c))}">${esc(val(M, c, r, D))}${i === 0 && fg ? ` <mark>${esc(fg)}</mark>` : ""}${i === 0 && lk ? " 🔒" : ""}${i === 0 && r.fix ? ` <mark>${r.fix.length} düzeltme</mark>` : ""}</td>`).join("")}<td>${(M.acts || []).map((a, i) => `<button class="ghost" data-a="${i}" data-id="${r.id}">${a.l}</button>`).join(" ")}${hasF && M.fields.some((x) => x.t === "file" && r[x.k]) ? ` <button class="ghost" data-a="f" data-id="${r.id}">Dosya</button>` : ""}
   ${lk ? `<button data-a="c" data-id="${r.id}">Düzeltme</button>` : `<button data-a="e" data-id="${r.id}">Düzenle</button> <button class="danger" data-a="d" data-id="${r.id}">Sil</button>`}</td></tr>`;
        }).join("") ||
        `<tr><td colspan="${M.cols.length + 1}">Kayıt bulunamadı.</td></tr>`;
      if (M.top) $("#tp").innerHTML = M.top(D);
      if (M.mount) M.mount(el, D);
    };
    $("#q").oninput =
      $("#fl").onchange =
      $("#fp").onchange =
      $("#so").onchange =
        draw;
    $("#add").onclick = async () => {
      if (M.guard && !(await Eng.pin())) return;
      Eng.form(M, null, draw);
    };
    $("#ex").onclick = () => {
      const t = Eng.tab(M, R, D);
      dl(
        `BYS_${M.id}.csv`,
        new Blob(
          [
            "\ufeff" +
              DISC +
              "\n" +
              [t.h, ...t.r]
                .map((r) =>
                  r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"),
                )
                .join("\n"),
          ],
          { type: "text/csv" },
        ),
      );
    };
    $("#tb").onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const A = await DB.load(),
        r = A[M.store].find((x) => x.id == b.dataset.id),
        a = b.dataset.a;
      if (!r) return;
      if (M.guard && "edc".includes(a) && !(await Eng.pin())) return;
      if (a === "e") return Eng.form(M, r, draw);
      if (a === "d") {
        if (confirm("Bu kayıt silinsin mi?")) {
          await DB.del(M.store, r.id);
          draw();
        }
        return;
      }
      if (a === "c") {
        const n = prompt(
          "Kayıt kilitli. Düzeltme açıklaması (ayrı işlem olarak kaydedilir):",
        );
        if (n) {
          await DB.put(
            M.store,
            {
              ...r,
              fix: [...(r.fix || []), { t: new Date().toISOString(), n }],
            },
            n,
          );
          draw();
        }
        return;
      }
      if (a === "f") return Eng.files(M, r);
      M.acts[a].fn(r, A, draw);
    };
    await draw();
  },
};

App.reg(
  "ara",
  "Arama Sonuçları",
  "🔍",
  async (el) => {
    const D = await DB.load(),
      q = App.q.toLowerCase();
    el.innerHTML =
      `<h2>🔍 Arama: ${esc(App.q)}</h2>` +
      (Object.values(Eng.M)
        .map((M) => {
          const n = D[M.store].filter((r) =>
            M.fields.some(
              (f) =>
                f.t !== "file" && val(M, f.k, r, D).toLowerCase().includes(q),
            ),
          ).length;
          return n
            ? `<div class="panel"><a href="#${M.id}">${M.icon} ${esc(M.title)}</a> — ${n} kayıt</div>`
            : "";
        })
        .join("") || "Sonuç bulunamadı.");
  },
  "Genel",
  1,
);
