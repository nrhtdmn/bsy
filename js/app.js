const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const pad = (n) => String(n).padStart(2, "0");
// Yerel tarih (UTC değil) — Türkiye saatinde gece yarısından sonra doğru günü verir
const ymd = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const today = () => ymd(new Date());
const nowT = () => {
  const d = new Date();
  return ymd(d) + "T" + hm(d);
};
const addD = (d, n) =>
  new Date(Date.parse(d.slice(0, 10)) + n * 864e5).toISOString().slice(0, 10);
const addM = (d, n) => {
  const [y, m, g] = d.slice(0, 10).split("-").map(Number),
    t = new Date(Date.UTC(y, m - 1 + n, 1)),
    dim = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(Math.min(g, dim))}`;
};
const dayDiff = (a, b) =>
  Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 864e5);
const trD = (d) =>
  d
    ? d.slice(0, 10).split("-").reverse().join(".") +
      (d.length > 10 ? " " + d.slice(11, 16) : "")
    : "";
const mins = (t) => {
  const [h, m] = String(t || "0:0").split(":").map(Number);
  return h * 60 + (m || 0);
};
const fmtH = (h) => {
  if (h === "" || h == null || isNaN(h)) return "";
  const m = Math.round(h * 60),
    s = (m >= 60 ? Math.floor(m / 60) + " sa " : "") + (m % 60 ? (m % 60) + " dk" : "");
  return s.trim() || "0 dk";
};
// Tekrarlanan tarih üretimi: d0 başlangıç, [from, to) aralığında
const occ = (d0, rep, from, to, until) => {
  const out = [];
  if (!d0) return out;
  d0 = d0.slice(0, 10);
  const end = until && addD(until, 1) < to ? addD(until, 1) : to;
  if (!rep || rep === "Tekrar yok" || rep === "Tek seferlik") {
    if (d0 >= from && d0 < end) out.push(d0);
    return out;
  }
  if (rep === "Her gün" || rep === "Her hafta") {
    const st = rep === "Her gün" ? 1 : 7;
    let d = d0;
    if (d < from) d = addD(d0, Math.ceil(dayDiff(d0, from) / st) * st);
    for (; d < end && out.length < 500; d = addD(d, st)) out.push(d);
    return out;
  }
  const [, Mo, Dd] = d0.split("-").map(Number);
  if (rep === "Her ay") {
    let y = +from.slice(0, 4),
      m = +from.slice(5, 7);
    for (let i = 0; i < 60; i++) {
      const dim = new Date(y, m, 0).getDate(),
        ds = `${y}-${pad(m)}-${pad(Math.min(Dd, dim))}`;
      if (ds >= end) break;
      if (ds >= d0 && ds >= from) out.push(ds);
      if (++m > 12) {
        m = 1;
        y++;
      }
    }
    return out;
  }
  if (rep === "Her yıl") {
    for (let y = +from.slice(0, 4); y <= +end.slice(0, 4); y++) {
      const dim = new Date(y, Mo, 0).getDate(),
        ds = `${y}-${pad(Mo)}-${pad(Math.min(Dd, dim))}`;
      if (ds >= d0 && ds >= from && ds < end) out.push(ds);
    }
  }
  return out;
};
const nextOcc = (d0, rep, from, until) =>
  occ(d0, rep, from, addD(from, 400), until)[0] || "";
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
const jp = (s, d) => {
  try {
    return JSON.parse(s) ?? d;
  } catch {
    return d;
  }
};
// WhatsApp numarası: 0532..., 532..., +90 532... → 90532...
const waNum = (s) => {
  let n = String(s || "").replace(/\D/g, "");
  if (!n) return "";
  if (n.startsWith("00")) n = n.slice(2);
  if (n.startsWith("0")) n = "90" + n.slice(1);
  if (n.length === 10 && n.startsWith("5")) n = "90" + n;
  return n;
};
const waLink = (n, text) =>
  `https://wa.me/${waNum(n)}?text=${encodeURIComponent(text || "")}`;
const DISC =
  "BYS gerçek bir askerî bilgi sistemi değildir; kayıtlar yalnızca eğitim/idari amaçlıdır ve gerçek operasyonlarda kullanılamaz.";
const CREDIT =
  '<a href="https://instagram.com/nurhatduman" target="_blank" rel="noopener">Nurhat DUMAN</a> tarafından geliştirilmiştir.';
// Eski personel (terhis / ayrılış): ayrılış tarihinden itibaren arşivdedir
const KADRO_ACT = "Aktif";
const pOld = (p, d = today()) =>
  !!p && ((!!p.leaveD && p.leaveD <= d) || (!!p.kadro && p.kadro !== KADRO_ACT && !p.leaveD));
// Verilen gün birlikte olan personel (katılış tarihi gelmiş, ayrılmamış)
const pAct = (p, d = today()) => !pOld(p, d) && !(p.start && p.start > d);
const actP = (D, d = today()) => D.personnel.filter((p) => pAct(p, d));
// Personeli izin hakkı: kartta yazılıysa o, yoksa Ayarlar'daki varsayılan
const leaveLim = (p, type) => {
  const k = type === "Yıllık izin" ? "annual" : type === "Mazeret izni" ? "excuse" : "";
  if (!k) return 0;
  const own = p && p[k + "Days"];
  return own !== "" && own != null && !isNaN(+own) ? +own : +App.S[k] || 0;
};
// Personelin mesai dışı durum ayrıntısı (yer, tarih aralığı, neden)
const stInfo = (p) =>
  [p.sWhere, p.sFrom || p.sTo ? `${trD(p.sFrom) || "…"} – ${trD(p.sTo) || "…"}` : "", p.sDoc && "Belge: " + p.sDoc, p.sNote]
    .filter(Boolean)
    .join(" · ");
// Nöbetin yoklamaya etkisi: kışla içi etkilemez (yoklamada görünmez), kışla dışı "Nöbette" yapar
const DUTY_IN = "Yok (kışla içi)",
  DUTY_OUT = "Var (kışla dışı)";
const dutyOut = (r) => r.att === DUTY_OUT;
// Nöbet / istirahat o günün mesai saatleriyle (08:00–17:00) çakışıyor mu
const dayHit = (a, b, d) => !!(a && b && a < d + "T17:00" && b > d + "T08:00");
// PWA yükleme: tarayıcının yükleme önerisini sakla, Ayarlar'dan tetikle
const PWA = {
  ev: null,
  on: new Set(),
  standalone() {
    const s = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    if (s) localStorage.bysInst = 1;
    return s;
  },
  ios: () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
  ping() {
    this.on.forEach((f) => f());
  },
  async install() {
    if (!this.ev) return false;
    this.ev.prompt();
    const r = await this.ev.userChoice;
    this.ev = null;
    this.ping();
    return r.outcome === "accepted";
  },
};
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  PWA.ev = e;
  PWA.ping();
});
addEventListener("appinstalled", () => {
  PWA.ev = null;
  PWA.done = true;
  localStorage.bysInst = 1;
  PWA.ping();
});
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
// Açılır listelere kullanıcının eklediği seçenekler (LocalStorage)
const Opt = {
  A: jp(localStorage.bysOpt, {}),
  get(k) {
    return this.A[k] || [];
  },
  add(k, v) {
    v = String(v || "").trim();
    if (!v || v === "__add") return;
    if (this.hid(k).includes(v)) return this.hide(k, v, false);
    (this.A[k] ||= []);
    if (!this.A[k].includes(v)) this.A[k].push(v);
    this.save();
  },
  del(k, v) {
    this.A[k] = this.get(k).filter((x) => x !== v);
    if (!this.A[k].length) delete this.A[k];
    this.save();
  },
  // Eklenen seçeneği yerinde yeniden adlandır
  ren(k, o, n) {
    n = String(n || "").trim();
    const L = this.get(k);
    if (!n || !L.includes(o)) return;
    this.A[k] = [...new Set(L.map((x) => (x === o ? n : x)))];
    this.save();
  },
  // Sabit seçenekler silinmez, gizlenir ("!" önekli anahtar; yedekte birleşir)
  hid(k) {
    return this.A["!" + k] || [];
  },
  hide(k, v, on = true) {
    const H = new Set(this.hid(k));
    on ? H.add(v) : H.delete(v);
    H.size ? (this.A["!" + k] = [...H]) : delete this.A["!" + k];
    this.save();
  },
  save() {
    localStorage.bysOpt = JSON.stringify(this.A);
  },
};
// Okunmuş hatırlatmalar
const Seen = {
  S: jp(localStorage.bysSeen, {}),
  has(k) {
    return !!this.S[k];
  },
  set(k, on = true) {
    on ? (this.S[k] = 1) : delete this.S[k];
    this.save();
  },
  prune(keys) {
    const K = new Set(keys);
    Object.keys(this.S).forEach((k) => K.has(k) || delete this.S[k]);
    this.save();
  },
  save() {
    localStorage.bysSeen = JSON.stringify(this.S);
  },
};
const App = {
  S: { ...DEF, ...jp(localStorage.bys, {}) },
  mods: [],
  q: "",
  GO: [
    "Genel",
    "Personel",
    "Sağlık & RDM",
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
  modal(html, ok, cls = "") {
    const d = document.createElement("dialog");
    if (cls) d.className = cls;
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
      else if (e.target.closest('a[href^="#"]')) d.close();
    };
    // "close" olayı arka planda gecikebildiği için kapanışı kendimiz yönetiyoruz;
    // dinleyiciler "closed" olayını kullanır
    const fin = () => {
      if (d._fin) return;
      d._fin = 1;
      d.remove();
      d.dispatchEvent(new Event("closed"));
    };
    const nc = d.close.bind(d);
    d.close = (v) => {
      if (d.open) nc(v);
      fin();
    };
    d.addEventListener("close", fin);
    d.showModal();
    return d;
  },
  view(h, btns = "", cls = "") {
    return this.modal(
      `<form>${h}<div class="row">${btns}<button type="button" class="ghost" data-x>Kapat</button></div></form>`,
      () => {},
      cls,
    );
  },
  // Basit onay penceresi (Promise<boolean>)
  ask(title, html, okText = "Onayla", danger) {
    return new Promise((res) => {
      let ok = false;
      const d = this.modal(
        `<form><h3>${title}</h3>${html}<div class="row"><button class="${danger ? "danger" : ""}">${okText}</button><button type="button" class="ghost" data-x>Vazgeç</button></div></form>`,
        (v) => {
          if (d.check && !d.check(v)) return d.msg || "Onay bilgisi hatalı.";
          ok = v;
        },
      );
      d.addEventListener("closed", () => res(ok));
      return d;
    });
  },
  route() {
    const id = location.hash.slice(1) || "pano",
      m = this.mods.find((x) => x.id === id) || this.mods[0];
    let g = "";
    $("#menu").innerHTML =
      this.mods
        .filter((x) => !x.hide)
        .sort((a, b) => this.GO.indexOf(a.g) - this.GO.indexOf(b.g))
        .map(
          (x) =>
            (x.g !== g ? `<small>${(g = x.g)}</small>` : "") +
            `<a href="#${x.id}"${x === m ? ' class="on"' : ""}>${x.icon} ${x.title}</a>`,
        )
        .join("") + `<div class="credit">${CREDIT}</div>`;
    $("#menu").classList.remove("open");
    this.badge();
    Promise.resolve(m.render($("#app"))).catch((e) => {
      $("#app").innerHTML = `<div class="warn">Hata: ${esc(e.message)}</div>`;
      console.error(e);
    });
  },
  async badge(D) {
    D ||= await DB.load();
    const R = this.rem(D);
    Seen.prune(R.map((r) => r.k));
    $("#bc").textContent = R.filter((r) => !Seen.has(r.k)).length || "";
  },
  async start() {
    await DB.open();
    this.skin();
    await Eng.seed();
    await syncBirths();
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
      navigator.serviceWorker.register("service-worker.js", { updateViaCache: "none" }).catch(() => {});
  },
  rem(D) {
    const t = today(),
      w = addD(t, this.S.warnDays),
      w1 = addD(w, 1),
      R = [],
      a = (d, x, m, id) =>
        R.push({ d: d || "", x, m, id, k: m + "|" + (id ?? "") + "|" + x + "|" + (d || "") }),
      nm = (id) => Eng.nm(D, id),
      // Eski (terhis / ayrılan) personele ait kayıtlar hatırlatma üretmez
      act = (id) => !pOld(D.personnel.find((p) => p.id === id));
    D.tasks
      .filter(
        (r) =>
          !["Tamamlandı", "İptal edildi"].includes(r.status) &&
          r.due &&
          r.due <= w,
      )
      .forEach((r) =>
        a(r.due, `Görev: ${r.title}${r.due < t ? " (gecikti)" : ""}`, "gorev", r.id),
      );
    D.vehicles
      .filter((r) => r.nm && r.nm <= w)
      .forEach((r) => a(r.nm, `Bakım: ${r.name}`, "arac", r.id));
    D.meetings
      .filter((r) => r.date >= t && r.date <= w)
      .forEach((r) => a(r.date, `Toplantı: ${r.name}`, "toplanti", r.id));
    D.inspections
      .filter((r) => r.date >= t && r.date <= w)
      .forEach((r) => a(r.date, `Denetleme: ${r.name}`, "denetleme", r.id));
    D.firing
      .filter((r) => r.status !== "Onaylandı")
      .forEach((r) =>
        a(r.date, `Atış raporu onay bekliyor: ${r.no}`, "atis", r.id),
      );
    D.barrel
      .filter((r) => r.ver !== "Doğrulandı" || /UYARI/.test(r.res))
      .forEach((r) =>
        a(r.date, `Namlu ölçüm kontrolü: ${r.code}`, "namlu", r.id),
      );
    const lb = D.barrel
      .map((r) => r.date)
      .sort()
      .pop();
    if (lb && addD(lb, this.S.barrelDays) <= t)
      a(addD(lb, this.S.barrelDays), "Namlu ölçüm kontrol periyodu doldu", "namlu");
    const la = D.ammo
      .map((r) => r.cd)
      .sort()
      .pop();
    if (la && addD(la, this.S.ammoDays) <= t)
      a(addD(la, this.S.ammoDays), "Mühimmat sayım periyodu doldu", "muhimmat");
    D.leave
      .filter((r) => r.status === "Onaylandı" && r.start >= t && r.start <= w && act(r.p))
      .forEach((r) =>
        a(r.start, `İzin başlıyor: ${nm(r.p)} (${r.type})`, "izin", r.id),
      );
    // Ajanda notları
    D.agenda.forEach((r) => {
      const rep = r.rep && r.rep !== "Tekrar yok";
      if (!rep) {
        if (r.st !== "Tamamlandı" && r.date && r.date <= w)
          a(
            r.date,
            `Ajanda: ${r.title}${r.ts ? " " + r.ts : ""}${r.date < t ? " (geçti)" : ""}`,
            "ajanda",
            r.id,
          );
      } else
        occ(r.date, r.rep, t, w1, r.until).forEach((d) =>
          a(d, `Ajanda: ${r.title}${r.ts ? " " + r.ts : ""}`, "ajanda", r.id),
        );
    });
    // Önemli tarihler (yıllık tekrar dahil) ve doğum günleri
    D.dates.forEach((r) =>
      occ(r.date, r.rep || "Her yıl", t, w1).forEach((d) =>
        a(d, `⭐ ${r.title}`, "tarih", r.id),
      ),
    );
    // Sağlık: kontrol tarihleri ve biten raporlar
    D.health.filter((r) => act(r.p)).forEach((r) => {
      if (r.ctrl && r.ctrl <= w && HL_OPEN(r))
        a(r.ctrl, `Hastane kontrolü: ${nm(r.p)}${r.hosp ? " – " + r.hosp : ""}${r.ctrlT ? " " + r.ctrlT : ""}${r.ctrl < t ? " (geçti)" : ""}`, "saglik", r.id);
      if (r.re && r.re >= t && r.re <= w)
        a(r.re, `Rapor bitiyor: ${nm(r.p)} (${r.rkind || r.type || "rapor"})`, "saglik", r.id);
    });
    // RDM: planlanan ve sonraki görüşmeler
    D.rdm.filter((r) => act(r.p)).forEach((r) => {
      if (r.status === "Planlandı" && r.date <= w)
        a(r.date, `RDM görüşmesi: ${nm(r.p)}${r.time ? " " + r.time : ""}${r.date < t ? " (geçti)" : ""}`, "rdm", r.id);
      if (r.next && r.next <= w && RDM_OPEN(r) && !D.rdm.some((x) => x.p === r.p && x.id !== r.id && x.date >= r.next))
        a(r.next, `RDM takip görüşmesi: ${nm(r.p)}${r.nextT ? " " + r.nextT : ""}${r.next < t ? " (gecikti)" : ""}`, "rdm", r.id);
    });
    D.personnel
      .filter((p) => p.licEnd && p.licEnd <= w && !pOld(p))
      .forEach((p) =>
        a(p.licEnd, `Ehliyet geçerlilik süresi: ${nm(p.id)}`, "personel", p.id),
      );
    D.petitions
      .filter((r) => PET_OPEN(r) && r.due && r.due <= w && act(r.p))
      .forEach((r) =>
        a(r.due, `Dilekçe cevap süresi: ${r.subj} (${nm(r.p)})`, "dilekce", r.id),
      );
    D.handover
      .filter((r) => HO_OUT(r) > 0 && r.due && r.due <= w)
      .forEach((r) => {
        const it = D.items.find((x) => x.id === r.item);
        a(
          r.due,
          `Malzeme iadesi: ${it ? it.name : "?"} ×${HO_OUT(r)} – ${r.to}${r.due < t ? " (gecikti)" : ""}`,
          "teslim",
          r.id,
        );
      });
    D.intake
      .filter((r) => IN_OUT(r) > 0 && r.due && r.due <= w)
      .forEach((r) =>
        a(
          r.due,
          `İade edilecek malzeme: ${r.name} ×${IN_OUT(r)} → ${r.fromUnit || r.from}${r.due < t ? " (gecikti)" : ""}`,
          "alinan",
          r.id,
        ),
      );
    // Emirler: tebliği tamamlanmayanlar (eski personel hariç)
    D.orders.forEach((r) => {
      const no = tbS(r).no.filter(act);
      if (!no.length) return;
      const back = no.filter((p) => r.tb?.[p]?.why && Att.day(D, t).rows[p]?.c === "Hazır");
      a(
        r.due && r.due > t ? r.due : t,
        `Tebliğ bekliyor: ${r.subj} (${r.no}) – ${no.length} kişi${back.length ? `, ${back.length} kişi şu an mesaide` : ""}${r.due && r.due < t ? " (son tarih geçti)" : ""}`,
        "emir",
        r.id,
      );
    });
    // Danışmanlık: bu ayın rutini, planlananlar ve takip tarihleri
    const cm = t.slice(0, 7),
      miss = actP(D).filter((p) => dnState(D, p.id, cm).s === "no"),
      me = addD(mAdd(cm, 1) + "-01", -1);
    if (miss.length && addD(t, this.S.warnDays) >= me)
      a(me, `Aylık danışmanlık yapılmadı (${mLabel(cm)}): ${miss.length} personel – ${miss.slice(0, 5).map((p) => nm(p.id)).join(", ")}${miss.length > 5 ? "…" : ""}`, "danisma");
    D.counsel
      .filter((r) => act(r.p))
      .forEach((r) => {
        if (r.status === "Planlandı" && r.date <= w)
          a(r.date, `Danışmanlık: ${nm(r.p)} (${r.kind})${r.time ? " " + r.time : ""}${r.date < t ? " (yapılmadı)" : ""}`, "danisma", r.id);
        if (r.follow && r.follow <= w && r.follow >= addD(t, -30) && !D.counsel.some((x) => x.p === r.p && x.id !== r.id && x.date >= r.follow))
          a(r.follow, `Danışmanlık takibi: ${nm(r.p)}${r.follow < t ? " (gecikti)" : ""}`, "danisma", r.id);
      });
    const bk = localStorage.bysBk;
    if (
      D.personnel.length &&
      (!bk || addD(bk.slice(0, 10), this.S.backupDays) <= t)
    )
      a(t, "Yedekleme zamanı geldi", "yedek");
    return R.sort((x, y) => x.d.localeCompare(y.d));
  },
};

// ----- Kontrol paneli -----
const LI = (L) =>
  L.length
    ? `<div class="list">${L.map(
        (x) =>
          `<a class="li" href="${x.h || "javascript:void 0"}"${x.h ? "" : ' tabindex="-1"'}><span>${esc(x.x)}</span>${x.s ? `<small>${esc(x.s)}</small>` : ""}</a>`,
      ).join("")}</div>`
    : '<p class="muted">Kayıt yok.</p>';
App.reg(
  "pano",
  "Kontrol Paneli",
  "📊",
  async (el) => {
    const D = await DB.load();
    // Panoda eski personele ait sağlık / RDM / dilekçe / izin kayıtları sayılmaz
    const OLD = new Set(D.personnel.filter((p) => pOld(p)).map((p) => p.id));
    for (const s of ["health", "rdm", "petitions", "leave", "counsel"]) D[s] = D[s].filter((r) => !OLD.has(r.p));
    const t = today(),
      w = addD(t, 30),
      P = actP(D),
      nm = (id) => Eng.nm(D, id),
      AT = Att.day(D, t).rows,
      cats = Att.cats(D),
      pl = (A) =>
        A.map((p) => ({
          x: nm(p.id),
          s: [AT[p.id]?.c, AT[p.id]?.n || AT[p.id]?.src].filter(Boolean).join(" · "),
          h: "#personel",
        })),
      byC = (c) => P.filter((p) => AT[p.id]?.c === c),
      duty = Att.duty(D, t, 1),
      open = D.tasks.filter(
        (r) => !["Tamamlandı", "İptal edildi"].includes(r.status),
      ),
      late = open.filter((r) => r.due && r.due < t),
      up = (A, k) =>
        A.filter((r) => r[k] >= t && r[k] <= w).sort((a, b) =>
          a[k].localeCompare(b[k]),
        ),
      stock = Eng.stock(D),
      agT = Eng.M.ajanda.evs
        ? D.agenda
            .flatMap((r) =>
              occ(r.date, r.rep, t, addD(t, 1), r.until).map(() => r),
            )
            .sort((a, b) => (a.ts || "").localeCompare(b.ts || ""))
        : [],
      by = (A, k) =>
        A.slice()
          .sort((a, b) => (b[k] || "").localeCompare(a[k] || ""))
          .slice(0, 5),
      itm = (id) => D.items.find((x) => x.id === id)?.name || "?",
      ho = D.handover.filter((r) => HO_OUT(r) > 0),
      R = App.rem(D);
    const C = [
      { l: "Toplam personel", L: pl(P), go: "personel", i: "👤" },
      ...cats.map((c) => ({
        l: c,
        L: pl(byC(c)),
        go: "yoklama",
        i: { Hazır: "✅", İzinli: "🏖️", Raporlu: "🩺", Kursta: "🎓", Görevlendirmede: "🧭", Nöbette: "🛡️", İstirahatli: "😴" }[c] || "•",
        tone: c === "Hazır" ? "ok" : "",
      })),
      {
        l: "Bugünkü nöbetçi",
        L: duty.map((r) => ({
          x: nm(r.p),
          s: `${r.place || r.type} · ${trD(r.s)} – ${trD(r.e)}${dutyOut(r) ? " · kışla dışı (yoklamada Nöbette)" : ""}`,
          h: "#nobet",
        })),
        go: "nobet",
        i: "🛡️",
      },
      {
        l: "Bugünkü ajanda",
        L: agT.map((r) => ({
          x: r.title,
          s: [r.ts && r.ts + (r.te ? "–" + r.te : ""), r.cat, r.loc].filter(Boolean).join(" · "),
          h: "#takvim",
        })),
        go: "takvim",
        i: "🗒️",
      },
      {
        l: "Açık görev",
        L: open.map((r) => ({ x: r.title, s: `${nm(r.p)} · son: ${trD(r.due)} · ${r.status || ""}`, h: "#gorev" })),
        go: "gorev",
        i: "📌",
      },
      {
        l: "Geciken iş",
        L: late.map((r) => ({ x: r.title, s: `${nm(r.p)} · son: ${trD(r.due)}`, h: "#gorev" })),
        go: "gorev",
        i: "⏰",
        tone: late.length ? "bad" : "",
      },
      {
        l: "Açık dilekçe / talep",
        L: D.petitions.filter(PET_OPEN).map((r) => ({ x: r.subj, s: `${nm(r.p)} · ${r.type || ""} · ${r.status || ""}`, h: "#dilekce" })),
        go: "dilekce",
        i: "✉️",
      },
      {
        l: "Tebliğ bekleyen emir",
        L: D.orders
          .filter((r) => !TB_DONE(r))
          .map((r) => {
            const s = tbS(r);
            return { x: `${r.subj} (${r.no})`, s: `${s.ok.length}/${s.T.length} tebliğ edildi · bekleyen: ${s.no.map((p) => nm(p) + (r.tb?.[p]?.why ? " – " + r.tb[p].why : "")).join(", ")}`, h: "#emir" };
          }),
        go: "emir",
        i: "📜",
      },
      {
        l: `Aylık danışmanlık yapılmayan (${mLabel(t.slice(0, 7))})`,
        L: P.filter((p) => dnState(D, p.id, t.slice(0, 7)).s !== "ok").map((p) => {
          const s = dnState(D, p.id, t.slice(0, 7));
          return { x: nm(p.id), s: s.s === "plan" ? "Planlandı: " + trD(s.r.date) : "Bu ay rutin danışmanlık yok", h: "#danisma" };
        }),
        go: "danisma",
        i: "💬",
      },
      {
        l: "Sağlık takibindeki personel",
        L: [...new Set(D.health.filter(HL_OPEN).map((r) => r.p))].map((p) => ({
          x: nm(p),
          s: D.health.filter((r) => r.p === p && HL_OPEN(r)).map((r) => [r.diag || r.type, r.status].filter(Boolean).join(" · ")).join(" | "),
          h: "#saglik",
        })),
        go: "saglik",
        i: "🩺",
      },
      {
        l: "Yaklaşan hastane kontrolü (30g)",
        L: D.health
          .filter((r) => r.ctrl && HL_OPEN(r) && r.ctrl <= w)
          .sort((a, b) => a.ctrl.localeCompare(b.ctrl))
          .map((r) => ({ x: nm(r.p), s: `${trD(r.ctrl)}${r.ctrlT ? " " + r.ctrlT : ""} · ${r.hosp || ""}${r.ctrl < t ? " (geçti)" : ""}`, h: "#saglik" })),
        go: "saglik",
        i: "🏥",
      },
      {
        l: "RDM takibindeki personel",
        L: (() => {
          const last = {};
          D.rdm.slice().sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).forEach((r) => (last[r.p] = r));
          return Object.values(last)
            .filter(RDM_OPEN)
            .map((r) => ({ x: nm(r.p), s: `${r.status} · ${r.reason || ""}${r.next ? " · sonraki: " + trD(r.next) : ""}`, h: "#rdm" }));
        })(),
        go: "rdm",
        i: "🤝",
      },
      {
        l: "Dışarıdaki malzeme",
        L: ho.map((r) => ({ x: `${itm(r.item)} ×${HO_OUT(r)}`, s: `${r.to}${r.toUnit ? " (" + r.toUnit + ")" : ""} · iade: ${trD(r.due) || "—"}`, h: "#teslim" })),
        go: "teslim",
        i: "📤",
      },
      {
        l: "Dışarıdan alınan (bizde)",
        L: D.intake
          .filter((r) => IN_OUT(r) > 0)
          .map((r) => ({ x: `${r.name} ×${IN_OUT(r)}`, s: `${r.fromUnit || r.from} · iade: ${trD(r.due) || "—"}`, h: "#alinan" })),
        go: "alinan",
        i: "📥",
      },
      {
        l: "Yaklaşan izin (30g)",
        L: up(D.leave.filter((r) => r.status !== "Reddedildi"), "start").map((r) => ({ x: nm(r.p), s: `${r.type} · ${trD(r.start)} – ${trD(r.end)}`, h: "#izin" })),
        go: "izin",
        i: "🏖️",
      },
      {
        l: "Yaklaşan bakım (30g)",
        L: up(D.vehicles, "nm").map((r) => ({ x: r.name, s: `${r.code} · ${trD(r.nm)}`, h: "#arac" })),
        go: "arac",
        i: "🔧",
      },
      {
        l: "Yaklaşan denetleme",
        L: up(D.inspections, "date").map((r) => ({ x: r.name, s: trD(r.date), h: "#denetleme" })),
        go: "denetleme",
        i: "🔍",
      },
      {
        l: "Yaklaşan toplantı",
        L: up(D.meetings, "date").map((r) => ({ x: r.name, s: trD(r.date), h: "#toplanti" })),
        go: "toplanti",
        i: "🗣️",
      },
      {
        l: "Açık arıza",
        L: D.faults.filter((r) => r.status !== "Tamamlandı").map((r) => ({ x: Eng.val(Eng.M.ariza, Eng.M.ariza.cols[0], r, D), s: `${trD(r.date)} · ${r.status || ""}${r.req ? " · " + r.req : ""}`, h: "#ariza" })),
        go: "ariza",
        i: "⚠️",
      },
      {
        l: "Bekleyen iş isteği",
        L: D.requests.filter((r) => r.status !== "Tamamlandı").map((r) => ({ x: `${r.no || ""} ${r.title}`, s: `${trD(r.date)} · ${r.status || ""}`, h: "#talep" })),
        go: "talep",
        i: "📝",
      },
      {
        l: "Okunmamış hatırlatma",
        L: R.filter((r) => !Seen.has(r.k)).map((r) => ({ x: r.x, s: trD(r.d), h: "#hatirlatma" })),
        go: "hatirlatma",
        i: "🔔",
      },
      {
        l: "Eğitim kaydı",
        L: by(D.training, "date").map((r) => ({ x: r.name, s: `${nm(r.p)} · ${trD(r.date)}`, h: "#egitim" })),
        n: D.training.length,
        go: "egitim",
        i: "🎓",
      },
      {
        l: "Onay bekleyen atış raporu",
        L: D.firing.filter((r) => r.status !== "Onaylandı").map((r) => ({ x: r.no, s: `${trD(r.date)} · ${r.status || ""}`, h: "#atis" })),
        go: "atis",
        i: "🎯",
      },
      {
        l: "Mühimmat kalan (toplam)",
        L: stock.map(([k, v]) => ({ x: k, s: String(v), h: "#muhimmat" })),
        n: stock.reduce((a, x) => a + x[1], 0),
        go: "muhimmat",
        i: "📊",
      },
    ];
    const pnl = (t2, L, go) =>
      `<div class="panel"><div class="ph"><h3>${t2}</h3>${go ? `<a class="more" href="#${go}">Tümü →</a>` : ""}</div>${LI(L)}</div>`;
    el.innerHTML = `<h2>📊 Kontrol Paneli</h2><div class="warn">⚠️ ${DISC} Veriler yalnızca bu tarayıcıda saklanır; düzenli JSON yedeği alın.</div>
 <div class="cards">${C.map((c, i) => `<button type="button" class="card ${c.tone || ""}" data-c="${i}"><span class="ci">${c.i}</span><b>${c.n ?? c.L.length}</b><span>${esc(c.l)}</span></button>`).join("")}</div>
 <div class="g2"><div class="panel"><h3>Bugünkü personel durumu</h3><canvas id="c1" height="170"></canvas></div><div class="panel"><h3>Görev durumları</h3><canvas id="c2" height="170"></canvas></div></div>
 <div class="g2">${pnl("Günlük yoklama özeti (" + trD(t) + ")", [{ x: `Toplam ${P.length} · Mesaide ${byC("Hazır").length} · Mevcut olmayan ${P.length - byC("Hazır").length}`, h: "#yoklama" }, ...cats.filter((c) => c !== "Hazır" && byC(c).length).map((c) => ({ x: `${c}: ${byC(c).length}`, s: byC(c).map((p) => nm(p.id)).join(", "), h: "#yoklama" }))], "yoklama")}
 ${pnl("Günlük nöbet bilgileri", C.find((c) => c.go === "nobet").L, "nobet")}
 ${pnl("Hatırlatmalar", R.filter((r) => !Seen.has(r.k)).slice(0, 8).map((r) => ({ x: r.x, s: trD(r.d), h: "#hatirlatma" })), "hatirlatma")}
 ${pnl("Geciken işler", C.find((c) => c.l === "Geciken iş").L, "gorev")}
 ${pnl("Son atış eğitimi kayıtları", by(D.firing, "date").map((r) => ({ x: r.no, s: `${trD(r.date)} · ${r.status}`, h: "#atis" })), "atis")}
 ${pnl("Namlu ölçüm kayıtları", by(D.barrel, "date").map((r) => ({ x: `${r.code}: ${r.val} ${r.unit}`, s: `${trD(r.date)} · ${r.res}`, h: "#namlu" })), "namlu")}
 ${pnl("Son yapılan işlemler", D.log.slice(-8).reverse().map((l) => ({ x: `${l.a}: ${l.n}`, s: new Date(l.t).toLocaleString("tr-TR"), h: "#gecmis" })), "gecmis")}</div>
 <p class="foot">${CREDIT}</p>`;
    $(".cards", el).onclick = (e) => {
      const b = e.target.closest("[data-c]");
      if (!b) return;
      const c = C[b.dataset.c];
      App.view(
        `<h3>${c.i} ${esc(c.l)} <span class="pill">${c.n ?? c.L.length}</span></h3>${LI(c.L)}`,
        `<a class="btn" href="#${c.go}">Modüle git →</a>`,
      );
    };
    const pc = cats.map((c) => byC(c).length),
      ts = Eng.opts(Eng.M.gorev, Eng.fld(Eng.M.gorev, "status"));
    Eng.chart("c1", {
      type: "doughnut",
      data: {
        labels: cats,
        datasets: [
          {
            data: pc,
            backgroundColor: ["#4b5d3a", "#56758a", "#8a5a2f", "#c9a227", "#7a3f3f", "#6b6f3a", "#777", "#a05a1a", "#5a4a7a"],
          },
        ],
      },
      options: {
        onClick: (_, a) => a[0] && $(`.card[data-c="${a[0].index + 1}"]`)?.click(),
      },
    });
    Eng.chart("c2", {
      type: "bar",
      data: {
        labels: ts,
        datasets: [
          {
            label: "Görev",
            data: ts.map((s) => D.tasks.filter((r) => r.status === s).length),
            backgroundColor: "#4b5d3a",
          },
        ],
      },
      options: { plugins: { legend: { display: false } } },
    });
  },
  "Genel",
);

// ----- Hatırlatmalar -----
App.reg(
  "hatirlatma",
  "Hatırlatmalar",
  "🔔",
  async (el) => {
    const draw = async () => {
      const R = App.rem(await DB.load()),
        t = today(),
        hide = localStorage.bysHideSeen === "1",
        G = [
          ["Gecikmiş / süresi geçmiş", R.filter((r) => r.d && r.d < t)],
          ["Bugün", R.filter((r) => r.d === t)],
          ["Yaklaşan", R.filter((r) => !r.d || r.d > t)],
        ],
        un = R.filter((r) => !Seen.has(r.k)).length;
      el.innerHTML = `<h2>🔔 Hatırlatmalar</h2><div class="tools"><span class="pill big">${un} okunmamış / ${R.length}</span><button id="ra">✓ Tümünü okundu işaretle</button><button id="ru" class="ghost">Tümünü okunmadı yap</button><label class="sw"><input type="checkbox" id="rh"${hide ? " checked" : ""}> Okunanları gizle</label></div>
 <p class="muted">Bir hatırlatmaya tıkladığınızda okundu sayılır ve zil üzerindeki sayı azalır. Kutucukla okundu/okunmadı olarak değiştirebilirsiniz.</p>
 ${G.map(
   ([h, A]) => {
     const V = A.filter((r) => !hide || !Seen.has(r.k));
     return V.length
       ? `<div class="panel"><h3>${h} (${V.length})</h3>${V.map(
           (r) =>
             `<div class="rem${Seen.has(r.k) ? " seen" : ""}" data-k="${esc(r.k)}"><input type="checkbox" class="rk" title="Okundu"${Seen.has(r.k) ? " checked" : ""}><span class="rd">${trD(r.d)}</span><a href="#${r.m}">${esc(r.x)}</a></div>`,
         ).join("")}</div>`
       : "";
   },
 ).join("") || '<div class="panel">Bekleyen hatırlatma yok.</div>'}`;
      $("#ra").onclick = () => {
        R.forEach((r) => Seen.set(r.k));
        draw();
      };
      $("#ru").onclick = () => {
        R.forEach((r) => Seen.set(r.k, false));
        draw();
      };
      $("#rh").onchange = (e) => {
        localStorage.bysHideSeen = e.target.checked ? "1" : "";
        draw();
      };
      App.badge();
    };
    el.onclick = (e) => {
      const row = e.target.closest(".rem");
      if (!row) return;
      if (e.target.classList.contains("rk")) {
        Seen.set(row.dataset.k, e.target.checked);
        row.classList.toggle("seen", e.target.checked);
        App.badge();
      } else if (e.target.closest("a")) Seen.set(row.dataset.k);
    };
    await draw();
  },
  "Genel",
);

// ----- İşlem geçmişi -----
App.reg(
  "gecmis",
  "İşlem Geçmişi",
  "🕘",
  async (el) => {
    let A = [];
    el.innerHTML = `<h2>🕘 İşlem Geçmişi</h2><div class="tools"><input id="lq" type="search" placeholder="Ara…"><button id="lsel" class="ghost">Seçilenleri sil</button><select id="lold"><option value="">Eski kayıtları sil…</option><option value="30">30 günden eski</option><option value="90">90 günden eski</option><option value="365">1 yıldan eski</option></select><button id="lall" class="danger">Tüm geçmişi sil</button></div>
 <table><thead><tr><th><input type="checkbox" id="lck" title="Tümünü seç"></th><th>Tarih</th><th>İşlem</th><th>Modül</th><th>Kayıt</th><th>Not</th><th></th></tr></thead><tbody id="lb"></tbody></table>`;
    const vis = () => {
      const q = $("#lq").value.toLowerCase();
      return A.filter(
        (l) => !q || (l.a + l.s + l.n + l.x).toLowerCase().includes(q),
      ).slice(0, 500);
    };
    const d = () => {
      $("#lb").innerHTML =
        vis()
          .map(
            (l) =>
              `<tr><td><input type="checkbox" class="lc" value="${l.id}"></td><td data-l="Tarih">${new Date(l.t).toLocaleString("tr-TR")}</td><td data-l="İşlem">${esc(l.a)}</td><td data-l="Modül">${esc(l.s)}</td><td data-l="Kayıt">${esc(l.n)}</td><td data-l="Not">${esc(l.x)}</td><td><button class="ghost sm" data-del="${l.id}" title="Sil">✕</button></td></tr>`,
          )
          .join("") || '<tr><td colspan="7">Kayıt yok.</td></tr>';
    };
    const load = async () => {
      A = (await DB.all("log")).reverse();
      d();
    };
    const rmIds = async (ids, msg) => {
      if (!ids.length) return alert("Silinecek kayıt seçilmedi.");
      if (!(await Eng.pin("İşlem geçmişini silmek için PIN girin."))) return;
      if (!confirm(msg || `${ids.length} geçmiş kaydı silinsin mi? Bu işlem geri alınamaz.`)) return;
      for (const id of ids) await DB.rm("log", id);
      load();
    };
    $("#lq").oninput = d;
    $("#lck").onchange = (e) => $$(".lc").forEach((c) => (c.checked = e.target.checked));
    $("#lsel").onclick = () => rmIds($$(".lc:checked").map((c) => +c.value));
    $("#lold").onchange = (e) => {
      const n = +e.target.value;
      e.target.value = "";
      if (!n) return;
      const lim = new Date(Date.now() - n * 864e5).toISOString();
      rmIds(A.filter((l) => l.t < lim).map((l) => l.id), `${n} günden eski geçmiş kayıtları silinsin mi?`);
    };
    $("#lall").onclick = async () => {
      if (!A.length) return;
      if (!(await Eng.pin("Tüm işlem geçmişini silmek için PIN girin."))) return;
      if (!confirm("Tüm işlem geçmişi silinsin mi? Bu işlem geri alınamaz.")) return;
      await DB.clear("log");
      load();
    };
    $("#lb").onclick = (e) => {
      const b = e.target.closest("[data-del]");
      if (b) rmIds([+b.dataset.del], "Bu geçmiş kaydı silinsin mi?");
    };
    await load();
  },
  "Yönetim",
);
