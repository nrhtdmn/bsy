const BAN =
  /koordinat|ate[şs]\s*emri|balistik|sevk|menzil|mgrs|enlem|boylam|gerçek hedef|\d{1,3}[.,]\d{3,}\s*[;,]\s*\d{1,3}[.,]\d{3,}/i;
const nm = (D, id) => {
  const p = D.personnel.find((x) => x.id === id);
  return p ? (p.rank ? p.rank + " " : "") + p.name : "";
};
const fld = (M, k) => M.fields.find((f) => f.k === k);
const lbl = (M, c) => (typeof c === "object" ? c.l : fld(M, c)?.l || c);
const isOther = (x) => /^diğer/i.test(String(x || "").trim());
// Açılır liste seçenekleri: tanımlı + kullanıcının eklediği
const opts = (M, f) => {
  const b = typeof f.o === "function" ? f.o() : f.o || [],
    k = M.id + "." + f.k,
    h = Opt.hid(k);
  return [...new Set([...b.filter((x) => !h.includes(x)), ...Opt.get(k)])];
};
const val = (M, c, r, D) => {
  if (typeof c === "object") return String(c.fn(r, D) ?? "");
  const f = fld(M, c);
  if (!f) return String(r[c] ?? "");
  const x = r[c];
  if (x == null || x === "") return "";
  switch (f.t) {
    case "person":
      return nm(D, x);
    case "ref": {
      const o = D[f.s].find((y) => y.id === x);
      return o ? String(o[f.lab]) : "?";
    }
    case "pmulti":
      return (Array.isArray(x) ? x : []).map((i) => nm(D, i)).join(", ");
    case "file":
      return x.name;
    case "date":
    case "dt":
      return trD(x);
    case "sel":
      return isOther(x) && r[c + "_d"] ? `${x}: ${r[c + "_d"]}` : String(x);
  }
  return String(x);
};
const fh = (M, f, r, D) => {
  let x = r[f.k];
  if (x == null) x = typeof f.def === "function" ? f.def(D) : (f.def ?? "");
  const a = `name="${f.k}"`,
    q = f.req ? ' <i class="req">*</i>' : "",
    w = f.w ? ` data-w="${f.w[0]}" data-wv="${esc(f.w[1].join("|"))}"${f.w[2] ? ' data-wn="1"' : ""}` : "",
    wd = ["area", "pmulti"].includes(f.t) || f.wide ? " wide" : "",
    hint = f.hint ? `<small class="hint">${esc(f.hint)}</small>` : "";
  if (f.t === "pmulti")
    return `<div class="fl${wd}"${w}><span>${esc(f.l)}${q} <button type="button" class="ghost sm" data-pall="${f.k}">Tümünü seç</button> <button type="button" class="ghost sm" data-pall="${f.k}" data-none="1">Temizle</button></span><div class="chk">${D.personnel.filter((p) => !pOld(p) || (x || []).includes(p.id)).map((p) => `<label><input type="checkbox" name="${f.k}" value="${p.id}"${(x || []).includes(p.id) ? " checked" : ""}> ${esc(nm(D, p.id))}</label>`).join("") || '<small class="muted">Önce personel ekleyin.</small>'}</div>${hint}</div>`;
  let h;
  if (f.t === "area") h = `<textarea ${a} rows="3">${esc(x)}</textarea>`;
  else if (f.t === "sel") {
    const o = opts(M, f),
      L = x && !o.includes(x) ? [...o, x] : o;
    h = `<select ${a} data-opt="${M.id}.${f.k}">${f.blank || !L.length ? '<option value="">—</option>' : ""}${L.map((o) => `<option${o === x ? " selected" : ""}>${esc(o)}</option>`).join("")}<option value="__add">➕ Yeni seçenek ekle…</option></select><input name="${f.k}_d" class="odesc" maxlength="200" placeholder="Açıklama yazın" value="${esc(r[f.k + "_d"] || "")}"${isOther(x) ? "" : " hidden"}>`;
  } else if (f.t === "person" || f.t === "ref") {
    // Personel seçiminde eski (terhis / ayrılan) personel yalnızca kayıtta zaten seçiliyse görünür
    const A = f.t === "person" ? D.personnel.filter((p) => !pOld(p) || p.id === x) : D[f.s];
    h = `<select ${a}><option value="">—</option>${A.map((o) => `<option value="${o.id}"${o.id === x ? " selected" : ""}>${esc(f.t === "person" ? nm(D, o.id) + (pOld(o) ? " (eski personel)" : "") : o[f.lab])}</option>`).join("")}</select>`;
  } else if (f.t === "combo")
    h = `<input ${a} list="dl-${f.k}" value="${esc(x)}" autocomplete="off" placeholder="Seçin veya yazın"><datalist id="dl-${f.k}">${f
      .src(D)
      .map((o) => `<option value="${esc(o.v)}">${esc(o.l)}</option>`)
      .join("")}</datalist>`;
  else if (f.t === "file")
    h = `<input ${a} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt">${x && x.name ? `<small>Mevcut: ${esc(x.name)}</small>` : ""}`;
  else
    h = `<input ${a} type="${{ num: "number", date: "date", dt: "datetime-local", time: "time", tel: "tel", mail: "email" }[f.t] || "text"}" value="${esc(x)}"${f.t === "num" ? ' step="any"' : ""}${["text", "tel", "mail"].includes(f.t) ? ' maxlength="200"' : ""}>`;
  return `<label class="${wd.trim()}"${w}><span>${esc(f.l)}${q}</span>${h}${hint}</label>`;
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
    else if (f.t === "sel") {
      v[f.k] = s === "__add" ? "" : (s ?? "").toString();
      if (isOther(v[f.k])) v[f.k + "_d"] = (fd.get(f.k + "_d") || "").trim();
      else delete v[f.k + "_d"];
    } else v[f.k] = (s ?? "").toString().trim();
  }
  return v;
};
const recTitle = (M, r) =>
  r.name || r.title || r.subj || r.no || r.code || M.title;
const PCSS = `body{font:13px/1.45 "Segoe UI",system-ui,sans-serif;color:#1f2321;margin:24px}
header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #c9a227;padding-bottom:10px;margin-bottom:16px}
header .u{display:flex;gap:12px;align-items:center}header img{height:46px}header b{font-size:17px;display:block}header small,.pd{color:#666;font-size:11px}
h1{font-size:20px;margin:0 0 4px;color:#3d3f2b}h3{margin:18px 0 6px;color:#3d3f2b;border-left:4px solid #4b5d3a;padding-left:8px}h4{margin:12px 0 4px;color:#4b5d3a}
table{width:100%;border-collapse:collapse;margin:6px 0 12px;font-size:11.5px}th{background:#4b5d3a;color:#fff;text-align:left;padding:6px}td{padding:5px 6px;border-bottom:1px solid #ddd;vertical-align:top}tr:nth-child(even) td{background:#f4f5f0}
.sum{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.sum div{border:1px solid #d5d8cf;border-radius:8px;padding:8px 12px;min-width:110px}.sum b{display:block;font-size:20px;color:#3d3f2b}
.kv{display:grid;grid-template-columns:200px 1fr;gap:8px;padding:4px 0;border-bottom:1px dashed #ddd}.kv span{white-space:pre-wrap}
.sig{display:flex;justify-content:space-around;margin-top:50px;text-align:center}.sig div{width:220px;border-top:1px solid #333;padding-top:6px}
footer{margin-top:24px;border-top:1px solid #ccc;padding-top:6px;font-size:10px;color:#777}@media print{body{margin:10mm}}`;
const Eng = {
  M: {},
  nm,
  val,
  lbl,
  fld,
  opts,
  BAN,
  def(M) {
    M.form = M.fields;
    M.fields = M.fields.filter((f) => f.t !== "sec");
    this.M[M.id] = M;
    App.reg(M.id, M.title, M.icon, (el) => this.page(M, el), M.g);
  },
  o(id, k) {
    const M = this.M[id];
    return opts(M, fld(M, k));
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
  detail(M, r, D) {
    let h = "",
      sec = "";
    for (const f of M.form) {
      if (f.t === "sec") {
        sec = f.l;
        continue;
      }
      if (f.t === "file") continue;
      const x = val(M, f.k, r, D);
      if (!x) continue;
      if (sec) {
        h += `<h4>${esc(sec)}</h4>`;
        sec = "";
      }
      h += `<div class="kv"><b>${esc(f.l)}</b><span>${esc(x)}</span></div>`;
    }
    M.cols
      .filter((c) => typeof c === "object" && !c.nd)
      .forEach((c) => {
        const x = val(M, c, r, D);
        if (x) h += `<div class="kv"><b>${esc(c.l)}</b><span>${esc(x)}</span></div>`;
      });
    return `<div class="dl">${h || '<p class="muted">Bilgi girilmemiş.</p>'}</div>`;
  },
  tab(M, R, D, off = {}) {
    const ks = M.fields
        .filter((f) => f.t !== "file" && off[M.id + "." + f.k] !== false)
        .map((f) => f.k)
        .concat(
          M.cols.filter(
            (c) => typeof c === "object" && off[M.id + "." + c.l] !== false,
          ),
        ),
      cl = (s) => (M.ban && BAN.test(s) ? "[hariç tutuldu]" : s);
    return {
      t: M.title,
      id: M.id,
      h: ks.map((k) => lbl(M, k)),
      r: R.map((r) => ks.map((k) => cl(val(M, k, r, D)))),
    };
  },
  print(t, b, sub = "") {
    const w = open("", "_blank");
    if (!w) return alert("Açılır pencere engellendi.");
    const lg = localStorage.bysLogo;
    w.document.write(
      `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(t)}</title><style>${PCSS}</style></head><body><header><div class="u">${lg ? `<img src="${lg}">` : ""}<div><b>${esc(App.S.unit || "Batarya Yönetim Sistemi")}</b><small>${esc(sub)}</small></div></div><div class="pd">Oluşturma: ${new Date().toLocaleString("tr-TR")}</div></header><h1>${esc(t)}</h1>${b}<footer>${DISC}</footer></body></html>`,
    );
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
  },
  // PIN doğrulama penceresi
  pin(msg = "Bu işlem için PIN kodunu girin.") {
    const h = App.S.pin;
    if (!h) return Promise.resolve(true);
    return new Promise((res) => {
      let ok = false;
      const d = App.modal(
        `<form><h3>🔒 PIN gerekli</h3><p>${esc(msg)}</p><label><span>PIN</span><input name="p" type="password" inputmode="numeric" autocomplete="off" autofocus></label><div class="row"><button>Onayla</button><button type="button" class="ghost" data-x>İptal</button></div></form>`,
        async (v) => {
          if ((await sha(v.p || "")) !== h) return "PIN hatalı.";
          ok = true;
        },
      );
      d.addEventListener("closed", () => res(ok));
    });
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
  body(M, r, D) {
    const G = [{ l: "", f: [] }];
    for (const f of M.form) {
      if (f.t === "sec") G.push({ l: f.l, f: [] });
      else if (!f.ro) G[G.length - 1].f.push(f);
    }
    return G.filter((g) => g.f.length)
      .map((g, i) =>
        g.l
          ? `<details class="sec"${i === 0 ? " open" : ""}><summary>${esc(g.l)}</summary><div class="fg">${g.f.map((f) => fh(M, f, r, D)).join("")}</div></details>`
          : `<div class="fg">${g.f.map((f) => fh(M, f, r, D)).join("")}</div>`,
      )
      .join("");
  },
  // Form içi davranışlar: koşullu alanlar, "Diğer" açıklaması, yeni seçenek ekleme
  wire(root) {
    const upd = () => {
      $$("[data-w]", root).forEach((el) => {
        const c = $(`[name="${el.dataset.w}"]`, root);
        const hit = !!c && el.dataset.wv.split("|").includes(c.value);
        // data-wn: değer listede DEĞİLSE göster (ör. durum "Hazır" dışında)
        el.hidden = el.dataset.wn ? !c || hit : !hit;
      });
      $$("select[data-opt]", root).forEach((s) => {
        const o = s.parentElement.querySelector(`.odesc[name="${s.name}_d"]`);
        if (o) o.hidden = !isOther(s.value);
      });
    };
    root.addEventListener("change", (e) => {
      const s = e.target;
      if (s.matches("select[data-opt]")) {
        if (s.value === "__add") Eng.addOpt(s);
        else s.dataset.prev = s.value;
      }
      upd();
    });
    $$("select[data-opt]", root).forEach((s) => (s.dataset.prev = s.value));
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pall]");
      if (!b) return;
      e.preventDefault();
      $$(`input[type=checkbox][name="${b.dataset.pall}"]`, root).forEach((c) => (c.checked = !b.dataset.none));
    });
    upd();
  },
  addOpt(s) {
    s.value = s.dataset.prev || "";
    if (s.selectedIndex < 0 || s.value === "__add") s.selectedIndex = 0;
    const ex = s.parentElement.querySelector(".addrow");
    if (ex) return $("input", ex).focus();
    const row = document.createElement("span");
    row.className = "addrow";
    row.innerHTML =
      '<input placeholder="Yeni seçenek adı" maxlength="60"><button type="button" data-ok>Ekle</button><button type="button" class="ghost" data-no>✕</button>';
    s.after(row);
    const inp = $("input", row),
      ok = () => {
        const v = inp.value.trim();
        if (!v) return inp.focus();
        Opt.add(s.dataset.opt, v);
        if (![...s.options].some((o) => o.value === v))
          s.insertBefore(new Option(v, v), s.querySelector('option[value="__add"]'));
        // Aynı listeyi kullanan diğer seçimlere de ekle (ör. yoklama tablosu)
        $$(`select[data-opt="${s.dataset.opt}"]`).forEach((o) => {
          if (o !== s && ![...o.options].some((x) => x.value === v))
            o.insertBefore(new Option(v, v), o.querySelector('option[value="__add"]'));
        });
        s.value = v;
        row.remove();
        s.dispatchEvent(new Event("change", { bubbles: true }));
      };
    inp.focus();
    inp.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        ok();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        row.remove();
      }
    };
    $("[data-ok]", row).onclick = ok;
    $("[data-no]", row).onclick = () => row.remove();
  },
  async form(M, old, done = () => {}, pre = {}) {
    const D = await DB.load(),
      r = old || { ...pre };
    const d = App.modal(
      `<form class="ef"><h3>${old ? "✏️ Düzenle" : "➕ Yeni kayıt"} — ${esc(M.title)}</h3>${M.notice ? `<div class="warn">${M.notice}</div>` : ""}${this.body(M, r, D)}<div class="row sticky"><button>💾 Kaydet</button><button type="button" class="ghost" data-x>İptal</button></div></form>`,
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
        const id = await DB.put(M.store, v);
        if (M.after) await M.after({ ...v, id: v.id || id }, await DB.load());
        done();
        App.badge();
      },
      M.fields.length > 7 ? "wide" : "",
    );
    this.wire(d);
    return d;
  },
  async files(M, r) {
    const box = App.view('<h3>Dosyalar</h3><div id="fv"></div>', "", "wide"),
      h = $("#fv", box);
    for (const f of M.fields.filter((f) => f.t === "file" && r[f.k])) {
      const x = r[f.k],
        u = URL.createObjectURL(x.blob),
        e = (x.name.split(".").pop() || "").toLowerCase(),
        d = document.createElement("div");
      d.innerHTML = `<p><b>${esc(x.name)}</b> (${Math.ceil(x.size / 1024)} KB) <a download="${esc(x.name)}" href="${u}">İndir</a></p>`;
      h.append(d);
      if (/^(jpe?g|png)$/.test(e))
        d.insertAdjacentHTML("beforeend", `<img src="${u}" style="max-width:100%">`);
      else if (e === "txt")
        d.insertAdjacentHTML("beforeend", `<pre>${esc(await x.blob.text())}</pre>`);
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
  // Kayıt detay penceresi (tablo, takvim ve panodan açılır)
  async show(M, r, done = () => {}) {
    const D = await DB.load();
    r = D[M.store].find((x) => x.id === r.id) || r;
    const lk = M.lock && M.lock(r),
      hasF = M.fields.some((f) => f.t === "file" && r[f.k]),
      head = M.head ? M.head(r, D) : "",
      more = M.more ? M.more(r, D) : "",
      fg = M.flag && M.flag(r, D);
    const d = App.view(
      `${head || `<h3>${M.icon} ${esc(recTitle(M, r))} ${fg ? `<mark>${esc(fg)}</mark>` : ""}</h3><small class="muted">${esc(M.title)}</small>`}${this.detail(M, r, D)}${more}`,
      `${(M.acts || []).map((a, i) => `<button type="button" class="ghost" data-a="${i}">${a.l}</button>`).join("")}${hasF ? '<button type="button" class="ghost" data-f>Dosya</button>' : ""}<button type="button" class="ghost" data-p>🖨️ Yazdır</button>${lk ? "" : '<button type="button" data-e>✏️ Düzenle</button><button type="button" class="danger" data-d>Sil</button>'}`,
      "wide",
    );
    d.addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.a != null) {
        d.close();
        return M.acts[b.dataset.a].fn(r, D, done);
      }
      if (b.dataset.f != null) return Eng.files(M, r);
      if (b.dataset.p != null)
        return Eng.print(recTitle(M, r), (head || "") + this.detail(M, r, D) + more, M.title);
      if (b.dataset.e != null) {
        if (M.guard && !(await Eng.pin())) return;
        d.close();
        return Eng.form(M, r, done);
      }
      if (b.dataset.d != null) {
        if (M.guard && !(await Eng.pin())) return;
        if (!confirm("Bu kayıt silinsin mi?")) return;
        await DB.del(M.store, r.id);
        if (M.afterDel) await M.afterDel(r);
        d.close();
        done();
        App.badge();
      }
    });
    return d;
  },
  async page(M, el) {
    const q0 = App.q;
    App.q = "";
    const sc = M.cols.filter((c) => typeof c === "string"),
      rawT = (k) => ["date", "dt", "time", "num"].includes(fld(M, k)?.t),
      dateish = ["date", "dt"].includes(fld(M, M.sort)?.t);
    el.innerHTML = `<div class="ph"><h2>${M.icon} ${esc(M.title)}</h2><span id="cnt" class="pill"></span></div>${M.notice ? `<div class="warn">${M.notice}</div>` : ""}<div id="tp"></div>
 ${M.views ? `<div class="seg vw" id="vw">${M.views.map(([l], i) => `<label><input type="radio" name="vw" value="${i}"${i === (+sessionStorage["vw_" + M.id] || 0) ? " checked" : ""}><span>${l}</span></label>`).join("")}</div>` : ""}
 <div class="tools"><input id="q" type="search" placeholder="Ara…" value="${esc(q0)}"><select id="fl" hidden></select><select id="fp" hidden></select>
 <select id="so">${sc.map((c) => `<option value="${c}"${c === M.sort ? " selected" : ""}>Sırala: ${esc(lbl(M, c))}</option>`).join("")}</select><button id="add">+ Yeni</button><button id="ex" class="ghost">CSV</button></div>
 <table class="rt"><thead><tr>${M.cols.map((c) => `<th>${esc(lbl(M, c))}</th>`).join("")}<th></th></tr></thead><tbody id="tb"></tbody></table>`;
    let D, R;
    const draw = async () => {
      D = await DB.load();
      R = D[M.store].map((r) => (M.calc ? { ...r, ...M.calc(r, D) } : r));
      if (M.views) {
        const vi = +($("#vw input:checked", el)?.value || 0);
        sessionStorage["vw_" + M.id] = vi;
        $$("#vw label span", el).forEach((s, i) => (s.dataset.n = D[M.store].filter(M.views[i][1]).length));
        R = R.filter(M.views[vi][1]);
      }
      if (M.filter) {
        const f = fld(M, M.filter),
          cur = $("#fl").value,
          o = [
            ...new Set([
              ...(f && f.t === "sel" ? opts(M, f) : []),
              ...R.map((r) => r[M.filter]).filter(Boolean),
            ]),
          ];
        $("#fl").hidden = false;
        $("#fl").innerHTML =
          `<option value="">Tümü (${esc(lbl(M, M.filter))})</option>` +
          o
            .map(
              (x) =>
                `<option${x === cur ? " selected" : ""}>${esc(x)}</option>`,
            )
            .join("");
      }
      if (M.pk) {
        const cur = $("#fp").value;
        $("#fp").hidden = false;
        const po = (L) =>
          L.map((p) => `<option value="${p.id}"${String(p.id) === cur ? " selected" : ""}>${esc(nm(D, p.id))}</option>`).join("");
        const old = D.personnel.filter((p) => pOld(p));
        $("#fp").innerHTML =
          '<option value="">Tüm personel</option>' +
          po(D.personnel.filter((p) => !pOld(p))) +
          (old.length ? `<optgroup label="Eski personel (arşiv)">${po(old)}</optgroup>` : "");
      }
      const q = $("#q").value.toLowerCase(),
        f = $("#fl").value,
        p = $("#fp").value,
        s = $("#so").value,
        desc = dateish && s === M.sort;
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
              .toLocaleLowerCase("tr")
              .includes(q.toLocaleLowerCase("tr"))),
      ).sort((a, b) => {
        let c;
        if (rawT(s))
          c =
            fld(M, s).t === "num"
              ? (+a[s] || 0) - (+b[s] || 0)
              : String(a[s] ?? "").localeCompare(String(b[s] ?? ""));
        else
          c = val(M, s, a, D).localeCompare(val(M, s, b, D), "tr", {
            numeric: true,
          });
        return desc ? -c : c;
      });
      $("#cnt").textContent = R.length + " kayıt";
      $("#tb").innerHTML =
        R.map((r) => {
          const lk = M.lock && M.lock(r),
            fg = M.flag && M.flag(r, D);
          return `<tr data-row="${r.id}">${M.cols.map((c, i) => `<td data-l="${esc(lbl(M, c))}">${esc(val(M, c, r, D))}${i === 0 && fg ? ` <mark>${esc(fg)}</mark>` : ""}${i === 0 && lk ? " 🔒" : ""}${i === 0 && r.fix ? ` <mark>${r.fix.length} düzeltme</mark>` : ""}</td>`).join("")}<td class="act"><button class="ghost" data-a="v" data-id="${r.id}">Detay</button>${(M.acts || []).map((a, i) => ` <button class="ghost" data-a="${i}" data-id="${r.id}">${a.l}</button>`).join("")}${M.fields.some((x) => x.t === "file" && r[x.k]) ? ` <button class="ghost" data-a="f" data-id="${r.id}">Dosya</button>` : ""}
   ${lk ? `<button data-a="c" data-id="${r.id}">Düzeltme</button>` : `<button data-a="e" data-id="${r.id}">Düzenle</button> <button class="danger" data-a="d" data-id="${r.id}">Sil</button>`}</td></tr>`;
        }).join("") ||
        `<tr><td colspan="${M.cols.length + 1}">Kayıt bulunamadı.</td></tr>`;
      if (M.top) $("#tp").innerHTML = M.top(D);
      if (M.mount) M.mount(el, D, draw);
    };
    if (M.views) $("#vw", el).onchange = draw;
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
            "﻿" +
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
      const b = e.target.closest("button"),
        tr = e.target.closest("tr[data-row]");
      if (!b && !tr) return;
      const A = await DB.load(),
        id = b ? b.dataset.id : tr.dataset.row,
        r = A[M.store].find((x) => x.id == id),
        a = b ? b.dataset.a : "v";
      if (!r) return;
      if (a === "v") return Eng.show(M, r, draw);
      if (M.guard && "edc".includes(a) && !(await Eng.pin())) return;
      if (a === "e") return Eng.form(M, r, draw);
      if (a === "d") {
        if (confirm("Bu kayıt silinsin mi?")) {
          await DB.del(M.store, r.id);
          if (M.afterDel) await M.afterDel(r);
          draw();
          App.badge();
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
      q = App.q.toLocaleLowerCase("tr");
    el.innerHTML =
      `<h2>🔍 Arama: ${esc(App.q)}</h2>` +
      (Object.values(Eng.M)
        .map((M) => {
          const L = D[M.store].filter((r) =>
            M.fields.some(
              (f) =>
                f.t !== "file" &&
                val(M, f.k, r, D).toLocaleLowerCase("tr").includes(q),
            ),
          );
          return L.length
            ? `<div class="panel"><div class="ph"><h3>${M.icon} ${esc(M.title)} — ${L.length} kayıt</h3><a class="more" href="#${M.id}">Modüle git →</a></div><div class="list">${L.slice(0, 10)
                .map(
                  (r) =>
                    `<a class="li" href="javascript:void 0" data-m="${M.id}" data-i="${r.id}"><span>${esc(recTitle(M, r))}</span><small>${esc(M.cols.slice(1, 4).map((c) => val(M, c, r, D)).filter(Boolean).join(" · "))}</small></a>`,
                )
                .join("")}</div></div>`
            : "";
        })
        .join("") || "Sonuç bulunamadı.");
    el.onclick = async (e) => {
      const a = e.target.closest("[data-m]");
      if (!a) return;
      const M = Eng.M[a.dataset.m];
      const r = (await DB.all(M.store)).find((x) => x.id == a.dataset.i);
      if (r) Eng.show(M, r, () => App.route());
    };
  },
  "Genel",
  1,
);
