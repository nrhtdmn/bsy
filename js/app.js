const $ = (s, r = document) => r.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const today = () => new Date().toISOString().slice(0, 10);
const addD = (d, n) =>
  new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const sha = async (s) =>
  [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
const dl = (n, b) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = n;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
};
const DISC =
  "BYS gerçek bir askerî bilgi sistemi değildir; kayıtlar yalnızca eğitim/idari amaçlıdır ve gerçek operasyonlarda kullanılamaz.";
const TS = ["Yeni", "Devam ediyor", "Beklemede", "Tamamlandı", "İptal edildi"];
const DEF = {
  unit: "",
  theme: "light",
  dense: "",
  annual: 30,
  excuse: 15,
  restH: 12,
  warnDays: 7,
  ammoDays: 30,
  barrelDays: 30,
  lo: "",
  hi: "",
  bu: "mm",
  pin: "",
  backupDays: 7,
};
const App = {
  S: { ...DEF, ...JSON.parse(localStorage.bys || "{}") },
  mods: [],
  q: "",
  GO: [
    "Genel",
    "Personel",
    "Görev & Nöbet",
    "Malzeme & Araç",
    "Denetleme & Belge",
    "Atış Eğitimi",
    "Yönetim",
  ],
  save() {
    localStorage.bys = JSON.stringify(this.S);
    this.skin();
  },
  skin() {
    document.body.classList.toggle("dark", this.S.theme === "dark");
    document.body.classList.toggle("dense", !!this.S.dense);
    $("#uname").textContent = this.S.unit || "Batarya Yönetim Sistemi";
    const l = localStorage.bysLogo;
    $("#logo").hidden = !l;
    if (l) $("#logo").src = l;
  },
  reg(id, title, icon, render, g, hide) {
    this.mods.push({ id, title, icon, render, g, hide });
  },
  modal(html, ok) {
    const d = document.createElement("dialog");
    d.innerHTML = html + '<p class="err"></p>';
    document.body.append(d);
    const f = $("form", d);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(f);
      let er;
      try {
        er = await ok(Object.fromEntries(fd), fd);
      } catch (x) {
        er = String(x.message || x);
      }
      if (er) $(".err", d).textContent = er;
      else d.close();
    };
    d.onclick = (e) => {
      if (e.target.dataset.x !== undefined) d.close();
    };
    d.onclose = () => d.remove();
    d.showModal();
    return d;
  },
  view(h) {
    return this.modal(
      `<form>${h}<div class="row"><button type="button" class="ghost" data-x>Kapat</button></div></form>`,
      () => {},
    );
  },
  route() {
    const id = location.hash.slice(1) || "pano",
      m = this.mods.find((x) => x.id === id) || this.mods[0];
    let g = "";
    $("#menu").innerHTML = this.mods
      .filter((x) => !x.hide)
      .sort((a, b) => this.GO.indexOf(a.g) - this.GO.indexOf(b.g))
      .map(
        (x) =>
          (x.g !== g ? `<small>${(g = x.g)}</small>` : "") +
          `<a href="#${x.id}"${x === m ? ' class="on"' : ""}>${x.icon} ${x.title}</a>`,
      )
      .join("");
    $("#menu").classList.remove("open");
    DB.load().then((D) => ($("#bc").textContent = this.rem(D).length || ""));
    Promise.resolve(m.render($("#app"))).catch((e) => {
      $("#app").innerHTML = `<div class="warn">Hata: ${esc(e.message)}</div>`;
      console.error(e);
    });
  },
  async start() {
    await DB.open();
    this.skin();
    await Eng.seed();
    $("#dt").textContent = new Date().toLocaleDateString("tr-TR", {
      dateStyle: "long",
    });
    $("#ham").onclick = () => $("#menu").classList.toggle("open");
    $("#gs").onchange = (e) => {
      this.q = e.target.value.trim();
      location.hash === "#ara" ? this.route() : (location.hash = "ara");
    };
    addEventListener("hashchange", () => this.route());
    this.route();
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("service-worker.js").catch(() => {});
  },
  rem(D) {
    const t = today(),
      w = addD(t, this.S.warnDays),
      R = [],
      a = (d, x, m) => R.push({ d: d || "", x, m });
    D.tasks
      .filter(
        (r) =>
          !["Tamamlandı", "İptal edildi"].includes(r.status) &&
          r.due &&
          r.due <= w,
      )
      .forEach((r) =>
        a(r.due, `Görev: ${r.title}${r.due < t ? " (gecikti)" : ""}`, "gorev"),
      );
    D.vehicles
      .filter((r) => r.nm && r.nm <= w)
      .forEach((r) => a(r.nm, `Bakım: ${r.name}`, "arac"));
    D.meetings
      .filter((r) => r.date >= t && r.date <= w)
      .forEach((r) => a(r.date, `Toplantı: ${r.name}`, "toplanti"));
    D.inspections
      .filter((r) => r.date >= t && r.date <= w)
      .forEach((r) => a(r.date, `Denetleme: ${r.name}`, "denetleme"));
    D.firing
      .filter((r) => r.status !== "Onaylandı")
      .forEach((r) => a(r.date, `Atış raporu onay bekliyor: ${r.no}`, "atis"));
    D.barrel
      .filter((r) => r.ver !== "Doğrulandı" || /UYARI/.test(r.res))
      .forEach((r) => a(r.date, `Namlu ölçüm kontrolü: ${r.code}`, "namlu"));
    const lb = D.barrel
      .map((r) => r.date)
      .sort()
      .pop();
    if (lb && addD(lb, this.S.barrelDays) <= t)
      a(
        addD(lb, this.S.barrelDays),
        "Namlu ölçüm kontrol periyodu doldu",
        "namlu",
      );
    const la = D.ammo
      .map((r) => r.cd)
      .sort()
      .pop();
    if (la && addD(la, this.S.ammoDays) <= t)
      a(addD(la, this.S.ammoDays), "Mühimmat sayım periyodu doldu", "muhimmat");
    D.leave
      .filter((r) => r.status === "Onaylandı" && r.start >= t && r.start <= w)
      .forEach((r) => a(r.start, `İzin başlıyor: ${Eng.nm(D, r.p)}`, "izin"));
    const bk = localStorage.bysBk;
    if (
      D.personnel.length &&
      (!bk || addD(bk.slice(0, 10), this.S.backupDays) <= t)
    )
      a(t, "Yedekleme zamanı geldi", "yedek");
    return R.sort((x, y) => x.d.localeCompare(y.d));
  },
};

const L = (t, a) =>
  `<div class="panel"><h3>${t}</h3>${a.length ? a.map((x) => `<div>${esc(x)}</div>`).join("") : "Kayıt yok."}</div>`;
App.reg(
  "pano",
  "Kontrol Paneli",
  "📊",
  async (el) => {
    const D = await DB.load(),
      t = today(),
      P = D.personnel,
      n = (...s) =>
        P.filter(
          (p) => s.includes(p.status) || (s.includes("Hazır") && p.status === "Görevde"),
        ).length,
      nm = (id) => Eng.nm(D, id),
      w = addD(t, 30);
    const at = D.attendance.find((r) => r.date === t),
      ac = {};
    at && Object.values(at.rows).forEach((x) => (ac[x.c] = (ac[x.c] || 0) + 1));
    const duty = D.duty.filter(
        (r) => r.s.slice(0, 10) <= t && r.e.slice(0, 10) >= t,
      ),
      open = D.tasks.filter(
        (r) => !["Tamamlandı", "İptal edildi"].includes(r.status),
      ),
      late = open.filter((r) => r.due && r.due < t);
    const up = (A, k) => A.filter((r) => r[k] >= t && r[k] <= w).length,
      stock = Eng.stock(D),
      by = (A, k) =>
        A.slice()
          .sort((a, b) => (b[k] || "").localeCompare(a[k] || ""))
          .slice(0, 5);
    const C = [
      ["Toplam personel", P.length],
      ["Hazır", n("Hazır")],
      ["İzinli", n("İzinli")],
      ["Raporlu", n("Raporlu")],
      ["Kursta", n("Kursta")],
      ["Görevlendirmede", n("Görevlendirmede")],
      ["Bugünkü nöbetçi", duty.length],
      ["Açık görev", open.length],
      ["Geciken iş", late.length],
      ["Yaklaşan izin (30g)", up(D.leave, "start")],
      ["Yaklaşan bakım (30g)", up(D.vehicles, "nm")],
      ["Yaklaşan denetleme", up(D.inspections, "date")],
      ["Yaklaşan toplantı", up(D.meetings, "date")],
      [
        "Bekleyen talep",
        D.requests.filter((r) => r.status !== "Tamamlandı").length,
      ],
      ["Eğitim kaydı", D.training.length],
      [
        "Onay bekleyen atış raporu",
        D.firing.filter((r) => r.status !== "Onaylandı").length,
      ],
      ["Mühimmat kalan (toplam)", stock.reduce((a, x) => a + x[1], 0)],
    ];
    el.innerHTML = `<h2>Kontrol Paneli</h2><div class="warn">⚠️ ${DISC} Gerçek kişisel, gizli veya hassas veri girmeyin. Veriler yalnızca bu tarayıcıda saklanır; tarayıcı verileri silinirse kaybolur — düzenli JSON yedeği alın.</div>
 <div class="cards">${C.map(([a, b]) => `<div class="card"><b>${b}</b>${a}</div>`).join("")}</div>
 <div class="g2"><div class="panel"><h3>Personel durumu</h3><canvas id="c1" height="150"></canvas></div><div class="panel"><h3>Görev durumları</h3><canvas id="c2" height="150"></canvas></div></div>
 <div class="g2">${L(
   "Günlük yoklama özeti (" + t + ")",
   Object.entries(ac).map(([k, v]) => k + ": " + v),
 )}${L(
   "Günlük nöbet bilgileri",
   duty.map(
     (r) => `${nm(r.p)} — ${r.type} (${r.s.slice(11)}–${r.e.slice(11)})`,
   ),
 )}
 ${L(
   "Yaklaşan etkinlikler / hatırlatmalar",
   App.rem(D)
     .slice(0, 8)
     .map((r) => `${r.d} ${r.x}`),
 )}${L(
   "Geciken işler",
   late.map((r) => `${r.title} (${r.due})`),
 )}
 ${L(
   "Son atış eğitimi kayıtları",
   by(D.firing, "date").map((r) => `${r.date} ${r.no} — ${r.status}`),
 )}${L(
   "Mühimmat stok özeti",
   stock.map(([k, v]) => `${k}: ${v}`),
 )}
 ${L(
   "Mühimmat hareketleri",
   by(D.ammo, "cd").map((r) => `${r.cd} ${r.code} — ${r.mv}, kalan ${r.rem}`),
 )}${L(
   "Namlu ölçüm kayıtları",
   by(D.barrel, "date").map(
     (r) => `${r.date} ${r.code}: ${r.val} ${r.unit} — ${r.res}`,
   ),
 )}
 ${L(
   "Eksik / doğrulama bekleyen atış raporları",
   D.firing
     .filter((r) => r.status !== "Onaylandı" || !r.file)
     .map((r) => `${r.no} — ${r.status}${r.file ? "" : " (belge eksik)"}`),
 )}
 ${L(
   "Son yapılan işlemler",
   D.log
     .slice(-8)
     .reverse()
     .map((l) => `${new Date(l.t).toLocaleString("tr-TR")} — ${l.a}: ${l.n}`),
 )}</div>`;
    Eng.chart("c1", {
      type: "doughnut",
      data: {
        labels: ["Hazır", "İzinli", "Raporlu", "Kursta", "Görevlendirmede"],
        datasets: [
          {
            data: ["Hazır", "İzinli", "Raporlu", "Kursta", "Görevlendirmede"].map((s) => n(s)),
            backgroundColor: ["#4b5d3a", "#c9a227", "#8a5a2f", "#56758a", "#777"],
          },
        ],
      },
    });
    Eng.chart("c2", {
      type: "bar",
      data: {
        labels: TS,
        datasets: [
          {
            label: "Görev",
            data: TS.map((s) => D.tasks.filter((r) => r.status === s).length),
            backgroundColor: "#4b5d3a",
          },
        ],
      },
    });
  },
  "Genel",
);

App.reg(
  "hatirlatma",
  "Hatırlatmalar",
  "🔔",
  async (el) => {
    const R = App.rem(await DB.load());
    el.innerHTML = `<h2>🔔 Hatırlatmalar</h2><div class="panel">${R.map((r) => `<div>${esc(r.d)} — <a href="#${r.m}">${esc(r.x)}</a></div>`).join("") || "Bekleyen hatırlatma yok."}</div>`;
  },
  "Genel",
);

App.reg(
  "gecmis",
  "İşlem Geçmişi",
  "🕘",
  async (el) => {
    const A = (await DB.all("log")).reverse();
    el.innerHTML = `<h2>🕘 İşlem Geçmişi</h2><div class="tools"><input id="lq" type="search" placeholder="Ara…"></div><table><thead><tr><th>Tarih</th><th>İşlem</th><th>Modül</th><th>Kayıt</th><th>Not</th></tr></thead><tbody id="lb"></tbody></table>`;
    const d = () => {
      const q = $("#lq").value.toLowerCase();
      $("#lb").innerHTML =
        A.filter((l) => !q || (l.a + l.s + l.n + l.x).toLowerCase().includes(q))
          .slice(0, 300)
          .map(
            (l) =>
              `<tr><td data-l="Tarih">${new Date(l.t).toLocaleString("tr-TR")}</td><td data-l="İşlem">${esc(l.a)}</td><td data-l="Modül">${esc(l.s)}</td><td data-l="Kayıt">${esc(l.n)}</td><td data-l="Not">${esc(l.x)}</td></tr>`,
          )
          .join("") || "<tr><td>Kayıt yok.</td></tr>";
    };
    $("#lq").oninput = d;
    d();
  },
  "Yönetim",
);
