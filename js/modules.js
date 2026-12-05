const f = (t, k, l, x = {}) => ({ t, k, l, ...x }),
  T = (k, l, x) => f("text", k, l, x),
  A = (k, l, x) => f("area", k, l, x),
  N = (k, l, x) => f("num", k, l, x),
  Dt = (k, l, x) => f("date", k, l, x),
  Dm = (k, l, x) => f("dt", k, l, x),
  S = (k, l, o, x) => f("sel", k, l, { o, ...x }),
  P = (k, l, x) => f("person", k, l, x),
  PM = (k, l, x) => f("pmulti", k, l, x),
  R = (k, l, s, lab, x) => f("ref", k, l, { s, lab, ...x }),
  F = (k, l, x) => f("file", k, l, x);
const NT =
  "Bu kayıtlar yalnızca eğitim ve idari amaçlıdır. Hedef, koordinat, ateş emri, balistik, sevk gibi operasyonel/hassas bilgiler girilemez. BYS gerçek bir askerî bilgi sistemi değildir ve gerçek operasyonlarda kullanılamaz.";
const RK = [
    "Er",
    "Onbaşı",
    "Çavuş",
    "Uzman Çavuş",
    "Asb.Açvş.",
    "Asb.Çvş.",
    "Asb.Kd.Çvş.",
    "Asb.Üçvş.",
    "Asb.Kd.Üçvş.",
    "Asb.Bçvş.",
    "Asb.Kd.Bçvş.",
    "Asteğmen",
    "Teğmen",
    "Üsteğmen",
    "Yüzbaşı",
    "Binbaşı",
  ],
  SEL = {};
const outQ = (D, id) =>
  D.assign
    .filter((a) => a.item === id && a.st === "Zimmette")
    .reduce((s, a) => s + a.qty, 0);
const late = (r) =>
  r.due &&
  r.due < today() &&
  !["Tamamlandı", "İptal edildi"].includes(r.status);
const done = (s) => /Tamam|Kontrol/.test(s);
const SEED = [
  [
    "Toplantı tutanağı",
    "Toplantı adı|Tarih|Katılımcılar|Konu|Alınan kararlar|Yapılacak işler ve sorumlular|Sonuç",
  ],
  [
    "Günlük yoklama formu",
    "Tarih|Genel|Kazan|Kazan dışı gayrı|Kazan içi gayrı|Hazır|İzinli|Raporlu|Görevlendirmede|Kursta|Diğer|Beyan ve açıklamalar",
  ],
  [
    "Haftalık faaliyet raporu",
    "Hafta|Yapılan faaliyetler|Yoklama özeti|Nöbet özeti|Tamamlanan işler|Geciken işler|Planlanan faaliyetler",
  ],
  [
    "Aylık faaliyet raporu",
    "Ay|Faaliyet özeti|İzin özeti|Eğitim özeti|Bakım özeti|Denetleme özeti|Değerlendirme",
  ],
  [
    "Malzeme teslim formu",
    "Malzeme adı ve kodu|Miktar|Teslim eden|Teslim alan|Teslim tarihi|İade tarihi|Açıklama",
  ],
  [
    "Bakım kayıt formu",
    "Araç adı ve kodu|Bakım tarihi|Bakım türü|Yapılan işlem|Sonraki bakım tarihi|Açıklama",
  ],
  ["İş isteği formu", "Talep başlığı|Talep tarihi|Talep eden|Açıklama|Öncelik"],
  [
    "Denetleme eksiklik formu",
    "Denetleme adı|Tarih|Tespit edilen eksiklik|Sorumlu|Tamamlanma tarihi|Açıklama",
  ],
  [
    "Personel eğitim değerlendirme formu",
    "Personel|Eğitim adı|Tarih|Sonuç|Değerlendirme",
  ],
  [
    "Atış eğitim değerlendirme formu",
    "Rapor no|Eğitim tarihi|Birlik|Katılımcılar|Atış / başarılı / başarısız / tekrar adedi|Emniyet ve prosedür kontrolü|Genel sonuç|Not: hedef, koordinat, ateş emri gibi bilgiler yazılmaz",
  ],
  [
    "Mühimmat sayım ve hareket formu",
    "Anonim kayıt kodu|Genel tür|Birim|Başlangıç|Kullanılan|İade|Hasarlı|Kalan|Sayım tarihi|Sayımı yapan",
  ],
  [
    "Namlu ölçüm kayıt formu",
    "Ölçüm tarihi|Sistem kodu|Anonim kayıt kodu|Ölçüm türü|Değer ve birim|Kabul aralığı|Sonuç|Ölçümü yapan|Kontrol eden",
  ],
];

Eng.def({
  id: "personel",
  store: "personnel",
  title: "Personel",
  icon: "👤",
  g: "Personel",
  rt: 1,
  fields: [
    T("name", "Adı soyadı", { req: 1 }),
    S("rank", "Rütbe", RK),
    T("code", "Sicili/Tertibi", { req: 1 }),
    T("role", "Görevi"),
    T("title", "Görev unvanı"),
    T("unit", "Birimi"),
    Dt("start", "Göreve başlama"),
    S("status", "Durum", [
      "Hazır",
      "İzinli",
      "Raporlu",
      "Kursta",
      "Görevlendirmede",
    ]),
    F("photo", "Fotoğraf"),
  ],
  cols: ["name", "rank", "code", "role", "unit", "status"],
  filter: "status",
  sort: "name",
  v: (v, D, id) =>
    D.personnel.some((x) => x.code === v.code && x.id !== id) &&
    "Bu personel kodu zaten kayıtlı.",
  acts: [
    {
      l: "Detay",
      fn: (p, D) => {
        const out = Object.values(Eng.M)
          .filter((m) => m.pk && m.store !== "personnel")
          .map((m) => {
            const L = D[m.store].filter((r) =>
              [].concat(r[m.pk]).includes(p.id),
            );
            return L.length
              ? `<h4>${esc(m.title)} (${L.length})</h4>` +
                  L.slice(-6)
                    .map(
                      (r) =>
                        `<div>${esc(
                          [
                            r[m.dk],
                            ...m.cols
                              .filter(
                                (c) => typeof c === "string" && c !== m.pk,
                              )
                              .slice(0, 2)
                              .map((c) => Eng.val(m, c, r, D)),
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        )}</div>`,
                    )
                    .join("")
              : "";
          })
          .join("");
        App.view(
          `<h3>${esc(Eng.nm(D, p.id))}</h3><p>${esc([p.role, p.title, p.unit, p.status, "Kod: " + p.code].filter(Boolean).join(" · "))}</p>${out || "Bağlı kayıt yok."}`,
        );
      },
    },
  ],
});

Eng.def({
  id: "izin",
  store: "leave",
  title: "İzin",
  icon: "🏖️",
  g: "Personel",
  rt: 1,
  c: "#4b5d3a",
  pk: "p",
  dk: "start",
  filter: "type",
  sort: "start",
  fields: [
    P("p", "Personel", { req: 1 }),
    S("type", "İzin türü", [
      "Yıllık izin",
      "Mazeret izni",
      "Günlük izin",
      "Garnizon Terk İzni",
    ]),
    Dt("start", "Başlangıç", { req: 1, def: today }),
    Dt("end", "Bitiş", { req: 1, def: today }),
    N("hours", "Saat (Günlük izin)"),
    S("status", "Onay durumu", ["Onay bekliyor", "Onaylandı", "Reddedildi"]),
    A("note", "Açıklama"),
  ],
  cols: [
    "p",
    "type",
    "start",
    "end",
    {
      l: "Süre",
      fn: (r) =>
        r.type === "Günlük izin" ? r.hours + " saat" : r.days + " gün",
    },
    "status",
  ],
  v: (v, D, id) => {
    if (v.end < v.start) return "Bitiş tarihi başlangıçtan önce olamaz.";
    const sh = v.type === "Günlük izin";
    if (sh && !(v.hours > 0)) return "Günlük izin için saat giriniz.";
    v.days = sh ? 0 : (Date.parse(v.end) - Date.parse(v.start)) / 864e5 + 1;
    const c = D.leave.find(
      (x) =>
        x.id !== id &&
        x.p === v.p &&
        x.status !== "Reddedildi" &&
        x.start <= v.end &&
        x.end >= v.start,
    );
    if (c) return `Aynı personelin çakışan izni var (${c.start} – ${c.end}).`;
    const lim =
      v.type === "Yıllık izin"
        ? App.S.annual
        : v.type === "Mazeret izni"
          ? App.S.excuse
          : 0;
    if (lim) {
      const u = D.leave
        .filter(
          (x) =>
            x.id !== id &&
            x.p === v.p &&
            x.type === v.type &&
            x.status !== "Reddedildi" &&
            x.start.slice(0, 4) === v.start.slice(0, 4),
        )
        .reduce((a, x) => a + x.days, 0);
      if (u + v.days > lim)
        return `${v.type} hakkı aşılıyor (kullanılan ${u}, hak ${lim}, istenen ${v.days}).`;
    }
  },
  top: (D) => {
    const y = String(new Date().getFullYear()),
      sm = (p, t) =>
        D.leave
          .filter(
            (x) =>
              x.p === p &&
              x.type === t &&
              x.status !== "Reddedildi" &&
              x.start.slice(0, 4) === y,
          )
          .reduce((a, x) => a + x.days, 0),
      C = {};
    D.leave
      .filter((x) => x.status !== "Reddedildi" && x.type !== "Günlük izin")
      .forEach((x) => {
        for (let t = Date.parse(x.start); t <= Date.parse(x.end); t += 864e5) {
          const k = new Date(t).toISOString().slice(0, 10);
          C[k] = (C[k] || 0) + 1;
        }
      });
    const hot = Object.entries(C)
      .filter((e) => e[1] > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    return `<div class="g2"><div class="panel"><h3>${y} izin bakiyesi</h3>${
      D.personnel
        .map((p) => {
          const a = sm(p.id, "Yıllık izin"),
            m = sm(p.id, "Mazeret izni"),
            h = D.leave
              .filter(
                (x) =>
                  x.p === p.id &&
                  x.type === "Günlük izin" &&
                  x.status !== "Reddedildi",
              )
              .reduce((s, x) => s + x.hours, 0);
          return `<div>${esc(p.name)}: yıllık ${a}/${App.S.annual} (kalan ${App.S.annual - a}) · mazeret ${m}/${App.S.excuse} (kalan ${App.S.excuse - m}) · saatlik ${h} sa</div>`;
        })
        .join("") || "Personel yok."
    }</div>
  <div class="panel"><h3>İzin yoğunluğu (çakışan günler)</h3>${hot.map(([d, c]) => `<div>${d}: ${c} kişi izinli</div>`).join("") || "Çakışma yok."}</div></div>`;
  },
  ev: (r, D) => ({
    title: Eng.nm(D, r.p) + " – " + r.type,
    start: r.start,
    end: addD(r.end, 1),
    allDay: true,
  }),
});

Eng.def({
  id: "takdir",
  store: "awards",
  title: "Takdir",
  icon: "🏅",
  g: "Personel",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  fields: [
    P("p", "Personel", { req: 1 }),
    T("type", "Takdir türü", { req: 1 }),
    Dt("date", "Tarih", { req: 1, def: today }),
    A("desc", "Açıklama"),
    F("file", "Belge"),
  ],
  cols: ["p", "type", "date", "desc"],
});

Eng.def({
  id: "disiplin",
  store: "discipline",
  title: "Disiplin Kayıtları",
  icon: "📁",
  g: "Personel",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "status",
  notice:
    "Bu modül yalnızca idari kayıt ve arşiv amaçlıdır; hukuki değerlendirme veya otomatik karar üretmez.",
  fields: [
    P("p", "Personel", { req: 1 }),
    Dt("date", "İşlem tarihi", { req: 1, def: today }),
    T("cat", "İşlem kategorisi", { req: 1 }),
    A("desc", "Açıklama"),
    S("status", "Süreç durumu", ["Başlatıldı", "Devam ediyor", "Sonuçlandı"]),
    F("file", "İlgili belge"),
    Dt("res", "Sonuç tarihi"),
  ],
  cols: ["p", "date", "cat", "status", "res"],
  v: (v) =>
    v.res && v.res < v.date && "Sonuç tarihi işlem tarihinden önce olamaz.",
});

Eng.def({
  id: "egitim",
  store: "training",
  title: "Eğitim ve Performans",
  icon: "🎓",
  g: "Personel",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "cat",
  c: "#3d6f7a",
  notice:
    "Atış eğitimi kayıtları yalnızca katılım ve genel değerlendirme bilgisiyle sınırlıdır.",
  fields: [
    P("p", "Personel", { req: 1 }),
    S("cat", "Kategori", [
      "Spor",
      "Atış eğitimi",
      "Sınav",
      "Kurs",
      "Diğer eğitim",
    ]),
    T("name", "Eğitim / sınav adı", { req: 1 }),
    Dt("date", "Tarih", { req: 1, def: today }),
    N("score", "Puan / sonuç"),
    T("eval", "Değerlendirme"),
    A("note", "Açıklama"),
  ],
  cols: ["p", "cat", "name", "date", "score", "eval"],
  ban: 0,
  v: (v) =>
    //koordinat|ate[şs]\s*emri|balistik/
  i.test(v.note + v.name) &&
    "Operasyonel ifade tespit edildi; eğitim kaydında yer alamaz.",
  top: (D) =>
    `<div class="panel"><h3>Personel gelişim grafiği</h3><select id="tps"><option value="">Personel seçin…</option>${D.personnel.map((p) => `<option value="${p.id}"${SEL.t == p.id ? " selected" : ""}>${esc(Eng.nm(D, p.id))}</option>`).join("")}</select><canvas id="tcv" height="70"></canvas></div>`,
  mount: (el, D) => {
    const s = $("#tps"),
      go = () => {
        SEL.t = s.value;
        const L = D.training
          .filter((r) => r.p == s.value && r.score !== "")
          .sort((a, b) => a.date.localeCompare(b.date));
        Eng.chart("tcv", {
          type: "line",
          data: {
            labels: L.map((r) => r.date),
            datasets: [
              {
                label: "Puan",
                data: L.map((r) => r.score),
                borderColor: "#4b5d3a",
              },
            ],
          },
        });
      };
    s.onchange = go;
    go();
  },
  ev: (r) => ({ title: r.cat + ": " + r.name, start: r.date }),
});

Eng.def({
  id: "gorev",
  store: "tasks",
  title: "Görevler",
  icon: "📌",
  g: "Görev & Nöbet",
  rt: 1,
  pk: "p",
  dk: "due",
  sort: "due",
  filter: "status",
  c: "#8a5a2f",
  fields: [
    T("title", "Görev başlığı", { req: 1 }),
    A("desc", "Görev açıklaması"),
    P("p", "Sorumlu personel"),
    Dt("start", "Başlangıç", { def: today }),
    Dt("due", "Son teslim", { req: 1 }),
    S("pri", "Öncelik", ["Düşük", "Normal", "Yüksek", "Acil"], {
      def: "Normal",
    }),
    S("status", "Durum", TS),
    Dt("done", "Tamamlanma tarihi"),
    A("note", "Açıklama"),
    F("file", "Ek dosya"),
  ],
  cols: ["title", "p", "due", "pri", "status"],
  flag: (r) => (late(r) ? "GECİKTİ" : ""),
  v: (v) => {
    if (v.due < v.start && v.start)
      return "Son teslim başlangıçtan önce olamaz.";
    if (v.status === "Tamamlandı" && !v.done) v.done = today();
  },
  ev: (r) => r.due && { title: "Görev: " + r.title, start: r.due },
});

Eng.def({
  id: "nobet",
  store: "duty",
  title: "Nöbet ve İstirahat",
  icon: "🛡️",
  g: "Görev & Nöbet",
  rt: 1,
  pk: "p",
  dk: "s",
  sort: "s",
  filter: "type",
  c: "#2a2e2d",
  fields: [
    P("p", "Nöbetçi personel", { req: 1 }),
    S("type", "Nöbet türü", [
      "Nöbet",
      "Gece nöbeti",
      "Hafta sonu nöbeti",
      "Diğer",
    ]),
    Dm("s", "Başlangıç", { req: 1 }),
    Dm("e", "Bitiş", { req: 1 }),
    N("rest", "İstirahat süresi (saat)", { def: () => App.S.restH }),
    Dm("rs", "İstirahat başlangıcı", { ro: 1 }),
    Dm("re", "İstirahat bitişi", { ro: 1 }),
    A("note", "Açıklama"),
  ],
  cols: ["p", "type", "s", "e", "rest", "re"],
  v: (v, D, id) => {
    if (v.e <= v.s) return "Bitiş zamanı başlangıçtan sonra olmalı.";
    const h = v.rest === "" ? App.S.restH : v.rest;
    v.rest = h;
    v.rs = v.e;
    v.re = new Date(Date.parse(v.e + ":00Z") + h * 36e5)
      .toISOString()
      .slice(0, 16);
    const c = D.duty.find(
      (x) => x.id !== id && x.p === v.p && x.s < v.re && v.s < x.re,
    );
    if (c)
      return `Çakışan nöbet/istirahat kaydı var (${c.s.replace("T", " ")}).`;
  },
  ev: (r, D) => ({ title: "Nöbet: " + Eng.nm(D, r.p), start: r.s, end: r.e }),
});

Eng.def({
  id: "toplanti",
  store: "meetings",
  title: "Toplantılar",
  icon: "🗣️",
  g: "Görev & Nöbet",
  rt: 1,
  pk: "ppl",
  dk: "date",
  sort: "date",
  c: "#c9a227",
  fields: [
    T("name", "Toplantı adı", { req: 1 }),
    Dt("date", "Tarih", { req: 1, def: today }),
    PM("ppl", "Katılımcılar"),
    T("topic", "Konu"),
    A("decisions", "Alınan kararlar"),
    A("todos", "Yapılacak işler"),
    T("owners", "Sorumlu kişiler"),
    A("results", "Sonuçlar"),
    F("file", "Ek belge"),
  ],
  cols: ["name", "date", "topic", "ppl"],
  acts: [
    {
      l: "PDF",
      fn: (r, D) => Eng.print(r.name, Eng.detail(Eng.M.toplanti, r, D)),
    },
    {
      l: "Paylaş",
      fn: (r) => {
        const t = `${r.name} (${r.date})\nKonu: ${r.topic || ""}\nKararlar: ${r.decisions || ""}`;
        navigator.share
          ? navigator.share({ title: r.name, text: t }).catch(() => {})
          : navigator.clipboard
              .writeText(t)
              .then(() =>
                alert(
                  "Panoya kopyalandı. Paylaşmadan önce hassas bilgi olmadığından emin olun.",
                ),
              );
      },
    },
  ],
  ev: (r) => ({ title: "Toplantı: " + r.name, start: r.date }),
});

Eng.def({
  id: "tarih",
  store: "dates",
  title: "Önemli Tarihler",
  icon: "⭐",
  g: "Görev & Nöbet",
  dk: "date",
  sort: "date",
  c: "#444",
  fields: [
    T("title", "Başlık", { req: 1 }),
    Dt("date", "Tarih", { req: 1 }),
    A("note", "Not"),
  ],
  cols: ["title", "date", "note"],
  ev: (r) => ({ title: "⭐ " + r.title, start: r.date }),
});

Eng.def({
  id: "malzeme",
  store: "items",
  title: "Malzemeler",
  icon: "📦",
  g: "Malzeme & Araç",
  rt: 1,
  sort: "name",
  filter: "status",
  fields: [
    T("name", "Malzeme adı", { req: 1 }),
    S("cat", "Kategori", [
      "Genel",
      "Kırtasiye",
      "Teçhizat",
      "Temizlik",
      "Diğer",
    ]),
    T("code", "Malzeme kodu", { req: 1 }),
    N("total", "Toplam miktar", { req: 1 }),
    T("loc", "Depo / konum"),
    S("status", "Durum", ["Kullanılabilir", "Bakımda", "Kayıp", "Hurda"]),
    A("note", "Açıklama"),
  ],
  cols: [
    "name",
    "cat",
    "code",
    "total",
    { l: "Kullanılabilir", fn: (r, D) => r.total - outQ(D, r.id) },
    {
      l: "Kimde",
      fn: (r, D) =>
        D.assign
          .filter((a) => a.item === r.id && a.st === "Zimmette")
          .map((a) => Eng.nm(D, a.p) + " ×" + a.qty)
          .join(", "),
    },
    "loc",
    "status",
  ],
  v: (v, D, id) => {
    if (D.items.some((x) => x.code === v.code && x.id !== id))
      return "Bu malzeme kodu zaten kayıtlı.";
    if (!(v.total >= 0)) return "Toplam miktar negatif olamaz.";
    if (id && v.total < outQ(D, id))
      return "Toplam miktar zimmetteki miktardan az olamaz.";
  },
  acts: [
    {
      l: "Hareketler",
      fn: (r, D) =>
        App.view(
          `<h3>${esc(r.name)} — hareket geçmişi</h3>${
            D.assign
              .filter((a) => a.item === r.id)
              .sort((a, b) => b.date.localeCompare(a.date))
              .map(
                (a) =>
                  `<div>${a.date} · ${esc(Eng.nm(D, a.p))} · ${a.qty} adet · ${esc(a.st)}${a.ret ? " (" + a.ret + ")" : ""}</div>`,
              )
              .join("") || "Hareket yok."
          }`,
        ),
    },
  ],
});

Eng.def({
  id: "zimmet",
  store: "assign",
  title: "Zimmet Kayıtları",
  icon: "🤝",
  g: "Malzeme & Araç",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "st",
  fields: [
    R("item", "Malzeme", "items", "name", { req: 1 }),
    P("p", "Teslim alan", { req: 1 }),
    Dt("date", "Teslim tarihi", { req: 1, def: today }),
    N("qty", "Miktar", { req: 1, def: 1 }),
    P("giver", "Teslim eden"),
    Dt("ret", "İade tarihi"),
    S("st", "İade durumu", ["Zimmette", "İade edildi"]),
  ],
  cols: ["item", "p", "date", "qty", "giver", "ret", "st"],
  v: (v, D, id) => {
    if (!(v.qty > 0)) return "Miktar 0’dan büyük olmalı.";
    const o = D.assign.find((x) => x.id === id),
      it = D.items.find((x) => x.id === v.item);
    let av = it.total - outQ(D, v.item);
    if (o && o.item === v.item && o.st === "Zimmette") av += o.qty;
    if (v.st === "Zimmette" && v.qty > av)
      return `Yeterli miktar yok (kullanılabilir: ${av}).`;
    if (v.st === "İade edildi" && !v.ret) v.ret = today();
  },
});

Eng.def({
  id: "demirbas",
  store: "assets",
  title: "Demirbaşlar",
  icon: "🗄️",
  g: "Malzeme & Araç",
  rt: 1,
  sort: "name",
  filter: "status",
  fields: [
    T("name", "Demirbaş adı", { req: 1 }),
    N("qty", "Miktar", { req: 1, def: 1 }),
    T("loc", "Konum"),
    S("status", "Durum", ["Kullanılabilir", "Bakımda", "Arızalı", "Kayıp"]),
    A("note", "Açıklama"),
  ],
  cols: ["name", "qty", "loc", "status"],
  acts: [
    {
      l: "Geçmiş",
      fn: async (r) =>
        App.view(
          `<h3>${esc(r.name)} — kayıt geçmişi</h3>${
            (await DB.all("log"))
              .filter((l) => l.s === "assets" && l.n === r.name)
              .reverse()
              .map(
                (l) =>
                  `<div>${new Date(l.t).toLocaleString("tr-TR")} — ${esc(l.a)}</div>`,
              )
              .join("") || "Kayıt yok."
          }`,
        ),
    },
  ],
});

Eng.def({
  id: "sarf",
  store: "consum",
  title: "Sarf Malzemeleri",
  icon: "🧴",
  g: "Malzeme & Araç",
  rt: 1,
  dk: "date",
  sort: "date",
  filter: "mv",
  fields: [
    T("name", "Malzeme", { req: 1 }),
    S("mv", "Hareket", ["Giriş", "Çıkış"]),
    N("qty", "Miktar", { req: 1 }),
    Dt("date", "Tarih", { req: 1, def: today }),
    A("note", "Açıklama"),
  ],
  cols: [
    "name",
    "mv",
    "qty",
    "date",
    {
      l: "Kalan",
      fn: (r, D) =>
        D.consum
          .filter((x) => x.name === r.name)
          .reduce((a, x) => a + (x.mv === "Giriş" ? x.qty : -x.qty), 0),
    },
  ],
  v: (v, D, id) => {
    if (!(v.qty > 0)) return "Miktar 0’dan büyük olmalı.";
    const s = D.consum
      .filter((x) => x.id !== id && x.name === v.name)
      .reduce((a, x) => a + (x.mv === "Giriş" ? x.qty : -x.qty), 0);
    if (v.mv === "Çıkış" && v.qty > s) return `Stok yetersiz (mevcut: ${s}).`;
  },
});

Eng.def({
  id: "arac",
  store: "vehicles",
  title: "Araçlar",
  icon: "🚚",
  g: "Malzeme & Araç",
  rt: 1,
  sort: "name",
  filter: "status",
  c: "#6b6f3a",
  dk: "nm",
  fields: [
    T("name", "Araç adı", { req: 1 }),
    T("code", "Plakası", { req: 1 }),
    T("brand", "Marka / model"),
    S("status", "Genel durum", ["Hizmette", "Bakımda", "Arızalı"]),
    Dt("lm", "Son bakım"),
    Dt("nm", "Sonraki bakım"),
    Dt("clean", "Son temizlik kontrolü"),
    A("note", "Açıklama"),
  ],
  cols: ["name", "code", "status", "lm", "nm", "clean"],
  flag: (r) =>
    r.nm && r.nm <= addD(today(), App.S.warnDays) ? "BAKIM YAKLAŞTI" : "",
  v: (v, D, id) =>
    D.vehicles.some((x) => x.code === v.code && x.id !== id) &&
    "Bu araç plakası zaten kayıtlı.",
  ev: (r) => r.nm && { title: "Bakım: " + r.name, start: r.nm },
});

Eng.def({
  id: "bakim",
  store: "maint",
  title: "Bakım Geçmişi",
  icon: "🔧",
  g: "Malzeme & Araç",
  rt: 1,
  dk: "date",
  sort: "date",
  fields: [
    R("veh", "Araç", "vehicles", "name", { req: 1 }),
    Dt("date", "Bakım tarihi", { req: 1, def: today }),
    T("type", "Bakım türü"),
    A("desc", "Açıklama"),
    F("file", "Belge / fotoğraf"),
  ],
  cols: ["veh", "date", "type", "desc"],
  after: async (v, D) => {
    const c = D.vehicles.find((x) => x.id === v.veh);
    if (c && (!c.lm || c.lm < v.date))
      await DB.put("vehicles", { ...c, lm: v.date }, 0, 1);
  },
});

Eng.def({
  id: "ariza",
  store: "faults",
  title: "Arıza Kayıtları",
  icon: "⚠️",
  g: "Malzeme & Araç",
  rt: 1,
  dk: "date",
  sort: "date",
  filter: "status",
  fields: [
    R("veh", "Araç", "vehicles", "name", { req: 1 }),
    Dt("date", "Arıza tarihi", { req: 1, def: today }),
    T("cat", "Arıza kategorisi"),
    A("desc", "Açıklama"),
    S("status", "İşlem durumu", ["Açık", "İşlemde", "Tamamlandı"]),
    Dt("done", "Tamamlanma tarihi"),
    F("file", "Belge / fotoğraf"),
  ],
  cols: ["veh", "date", "cat", "status", "done"],
  v: (v) => {
    if (v.status === "Tamamlandı" && !v.done) v.done = today();
  },
});

Eng.def({
  id: "talep",
  store: "requests",
  title: "İş İstekleri",
  icon: "📝",
  g: "Malzeme & Araç",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "status",
  fields: [
    T("title", "Talep başlığı", { req: 1 }),
    Dt("date", "Talep tarihi", { req: 1, def: today }),
    P("p", "Talep eden"),
    A("desc", "Açıklama"),
    S("pri", "Öncelik", ["Düşük", "Normal", "Yüksek", "Acil"], {
      def: "Normal",
    }),
    S("status", "Durum", ["Bekliyor", "İşlemde", "Tamamlandı"]),
    Dt("done", "Tamamlanma tarihi"),
    F("file", "Fotoğraf / belge"),
  ],
  cols: ["title", "date", "p", "pri", "status", "done"],
  v: (v) => {
    if (v.status === "Tamamlandı" && !v.done) v.done = today();
  },
});

Eng.def({
  id: "denetleme",
  store: "inspections",
  title: "Denetlemeler",
  icon: "🔍",
  g: "Denetleme & Belge",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "cat",
  c: "#7a3f3f",
  fields: [
    T("name", "Denetleme adı", { req: 1 }),
    Dt("date", "Tarih", { req: 1, def: today }),
    T("cat", "Kategori"),
    A("desc", "Açıklama"),
    P("p", "Sorumlu kişi"),
    Dt("done", "Tamamlanma tarihi"),
    A("result", "Sonuç"),
  ],
  cols: [
    "name",
    "date",
    "cat",
    "p",
    {
      l: "Eksiklik (açık/toplam)",
      fn: (r, D) => {
        const a = D.findings.filter((y) => y.insp === r.id);
        return a.filter((y) => !done(y.status)).length + "/" + a.length;
      },
    },
    "done",
  ],
  acts: [
    {
      l: "Karşılaştır",
      fn: (r, D) =>
        App.view(
          `<h3>${esc(r.cat || "Denetleme")} — karşılaştırma</h3>${D.inspections
            .filter((x) => x.cat === r.cat)
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((x) => {
              const a = D.findings.filter((y) => y.insp === x.id);
              return `<div>${x.date} — ${esc(x.name)}: ${a.length} eksiklik, ${a.filter((y) => !done(y.status)).length} açık</div>`;
            })
            .join("")}`,
        ),
    },
  ],
  ev: (r) => ({ title: "Denetleme: " + r.name, start: r.date }),
});

Eng.def({
  id: "eksiklik",
  store: "findings",
  title: "Denetleme Eksiklikleri",
  icon: "📋",
  g: "Denetleme & Belge",
  rt: 1,
  pk: "p",
  sort: "insp",
  filter: "status",
  fields: [
    R("insp", "Denetleme", "inspections", "name", { req: 1 }),
    T("desc", "Eksiklik", { req: 1 }),
    P("p", "Sorumlu"),
    S("status", "Durum", ["Açık", "İşlemde", "Tamamlandı", "Kontrol edildi"]),
    A("note", "Tamamlama açıklaması"),
    Dt("done", "Tamamlanma tarihi"),
  ],
  cols: ["insp", "desc", "p", "status", "done"],
  v: (v) => {
    if (done(v.status) && !v.done) v.done = today();
  },
});

Eng.def({
  id: "belge",
  store: "docs",
  title: "Belgeler",
  icon: "🗂️",
  g: "Denetleme & Belge",
  rt: 1,
  dk: "date",
  sort: "date",
  filter: "cat",
  fields: [
    T("name", "Belge adı", { req: 1 }),
    Dt("date", "Tarih", { req: 1, def: today }),
    S("cat", "Kategori", [
      "Genel",
      "Personel",
      "Araç",
      "Denetleme",
      "Eğitim",
      "Diğer",
    ]),
    A("desc", "Açıklama"),
    F("file", "Dosya", { req: 1 }),
  ],
  cols: ["name", "date", "cat", "desc"],
  mount: async () => {
    const e = await navigator.storage?.estimate?.();
    if (e)
      $("#tp").innerHTML =
        `<div class="panel">Depolama: ${(e.usage / 1048576).toFixed(1)} MB / ${(e.quota / 1048576).toFixed(0)} MB kullanılabilir. Dosya başına sınır 5 MB; PDF ve resimler “Dosya” düğmesiyle uygulama içinde açılır.</div>`;
  },
});

Eng.def({
  id: "sablon",
  store: "templates",
  title: "Şablonlar",
  icon: "📄",
  g: "Denetleme & Belge",
  sort: "name",
  fields: [T("name", "Şablon adı", { req: 1 }), A("body", "İçerik")],
  cols: ["name"],
  acts: [
    {
      l: "Yazdır / PDF",
      fn: (r) =>
        Eng.print(
          r.name,
          '<pre style="white-space:pre-wrap;font:14px sans-serif">' +
            esc(r.body) +
            "</pre>",
        ),
    },
    {
      l: "Önizle",
      fn: (r) =>
        App.view(
          `<h3>${esc(r.name)}</h3><pre style="white-space:pre-wrap">${esc(r.body)}</pre>`,
        ),
    },
  ],
});

Eng.def({
  id: "duyuru",
  store: "announcements",
  title: "Duyurular",
  icon: "📢",
  g: "Denetleme & Belge",
  rt: 1,
  dk: "date",
  sort: "date",
  filter: "ar",
  fields: [
    T("title", "Başlık", { req: 1 }),
    A("text", "Duyuru metni"),
    Dt("date", "Duyuru tarihi", { req: 1, def: today }),
    Dt("until", "Son geçerlilik"),
  ],
  cols: ["title", "date", "until", { l: "Durum", fn: (r) => r.ar }],
  calc: (r) => ({ ar: r.until && r.until < today() ? "Arşiv" : "Aktif" }),
  v: (v) =>
    v.until &&
    v.until < v.date &&
    "Son geçerlilik tarihi duyuru tarihinden önce olamaz.",
});

Eng.def({
  id: "atis",
  store: "firing",
  title: "Atış Eğitimi Raporları",
  icon: "🎯",
  g: "Atış Eğitimi",
  rt: 1,
  pk: "ppl",
  dk: "date",
  sort: "date",
  filter: "status",
  ban: 1,
  guard: 1,
  notice: NT,
  c: "#a05a1a",
  lock: (r) => r.status === "Onaylandı",
  flag: (r) => (r.file ? "" : "BELGE EKSİK"),
  fields: [
    T("no", "Rapor numarası", { req: 1 }),
    Dt("date", "Eğitim / atış tarihi", { req: 1, def: today }),
    S("type", "Eğitim türü", [
      "Eğitim atışı",
      "Tatbikat",
      "Değerlendirme",
      "Diğer",
    ]),
    T("place", "Yer (genel, hassas olmayan)"),
    T("unit", "Birlik / alt birim", { req: 1 }),
    P("instr", "Sorumlu eğitici", { req: 1 }),
    PM("ppl", "Katılan personel", { req: 1 }),
    T("sys", "Sistemin genel adı"),
    S("status", "Kayıt durumu", ["Taslak", "Onay bekliyor", "Onaylandı"]),
    T("appr", "Onaylayan kullanıcı"),
    Dt("appd", "Onay tarihi"),
    T("series", "Seri / safha no"),
    N("ord", "Atış sırası"),
    N("cnt", "Atış adedi", { req: 1, def: 0 }),
    N("ok", "Başarılı sonuç adedi", { def: 0 }),
    N("fail", "Başarısız sonuç adedi", { def: 0 }),
    N("redo", "Tekrar gerektiren adet", { def: 0 }),
    T("goal", "Eğitim hedefi / değerlendirme başlığı"),
    T("res", "Genel sonuç"),
    S("safe", "Emniyet ve prosedür kontrolü", ["Yapılmadı", "Yapıldı"]),
    T("refd", "Form / talimat referansı"),
    A("note", "Genel açıklama"),
    F("file", "Ek belge / fotoğraf"),
  ],
  cols: ["no", "date", "type", "unit", "instr", "cnt", "ok", "fail", "status"],
  v: (v, D, id) => {
    if (!/^[\w\-\/.]+$/.test(v.no))
      return "Rapor numarası yalnızca harf, rakam, - / . içerebilir.";
    if (D.firing.some((x) => x.no === v.no && x.id !== id))
      return "Bu rapor numarası zaten kayıtlı (yinelenen rapor).";
    if (v.date > today()) return "Eğitim tarihi gelecekte olamaz.";
    ["cnt", "ok", "fail", "redo"].forEach((k) => (v[k] = +v[k] || 0));
    if (v.ok + v.fail + v.redo !== v.cnt)
      return "Tutarsız: başarılı + başarısız + tekrar gereken adet, atış adedine eşit olmalı.";
    if (v.status === "Onaylandı") {
      if (!v.appr) return "Onay için onaylayan kullanıcı giriniz.";
      if (v.safe !== "Yapıldı")
        return "Onay için emniyet ve prosedür kontrolü “Yapıldı” olmalı.";
      v.appd = v.appd || today();
    }
  },
  ev: (r) => ({ title: "Atış eğitimi: " + r.no, start: r.date }),
});

Eng.def({
  id: "muhimmat",
  store: "ammo",
  title: "Mühimmat Özeti",
  icon: "📊",
  g: "Atış Eğitimi",
  rt: 1,
  dk: "cd",
  sort: "cd",
  filter: "mv",
  ban: 1,
  guard: 1,
  notice: NT,
  c: "#7a6a2a",
  fields: [
    T("code", "Anonim kayıt kodu", { req: 1 }),
    T("type", "Mühimmat türü (genel)", { req: 1 }),
    T("cls", "Genel mühimmat sınıfı"),
    S("use", "Kullanım durumu", ["Eğitim amaçlı"]),
    T("unit", "Birim", { req: 1 }),
    N("st", "Başlangıç miktarı", { req: 1, def: 0 }),
    N("used", "Kullanılan miktar", { def: 0 }),
    N("ret", "İade edilen miktar", { def: 0 }),
    N("dmg", "Hasarlı / kullanılamaz miktar", { def: 0 }),
    N("rem", "Kalan miktar (otomatik)", { ro: 1 }),
    Dt("cd", "Sayım tarihi", { req: 1, def: today }),
    P("cnt", "Sayımı yapan"),
    T("store", "Depolama (genel ifade)"),
    S("mv", "Hareket türü", ["Sayım", "Kullanım", "İade", "Hasar", "Giriş"]),
    A("desc", "Hareket açıklaması"),
    F("file", "Belge / teslim formu"),
  ],
  cols: ["code", "type", "cd", "st", "used", "ret", "dmg", "rem", "mv"],
  v: (v) => {
    ["st", "used", "ret", "dmg"].forEach((k) => (v[k] = +v[k] || 0));
    if ([v.st, v.used, v.ret, v.dmg].some((x) => x < 0))
      return "Miktarlar negatif olamaz.";
    if (v.used + v.ret + v.dmg > v.st)
      return "Tutarsız: kullanılan + iade + hasarlı miktar başlangıç miktarını aşıyor.";
    v.rem = v.st - v.used - v.ret - v.dmg;
  },
  top: (D) =>
    `<div class="panel"><h3>Stok özeti (son sayıma göre)</h3>${
      Eng.stock(D)
        .map(([k, v]) => `<div>${esc(k)}: ${v}</div>`)
        .join("") || "Kayıt yok."
    }</div>`,
  ev: (r) => ({ title: "Mühimmat sayımı: " + r.code, start: r.cd }),
});

Eng.def({
  id: "namlu",
  store: "barrel",
  title: "Namlu Ölçüm Kayıtları",
  icon: "📏",
  g: "Atış Eğitimi",
  rt: 1,
  dk: "date",
  sort: "date",
  filter: "ver",
  ban: 1,
  guard: 1,
  notice: NT,
  c: "#5a4a7a",
  flag: (r) => (/UYARI/.test(r.res) ? "UYARI" : ""),
  fields: [
    Dt("date", "Ölçüm tarihi", { req: 1, def: today }),
    P("by", "Ölçümü yapan"),
    T("sys", "Sistem / araç kodu", { req: 1 }),
    T("code", "Namlu / ekipman anonim kayıt kodu", { req: 1 }),
    T("mt", "Ölçüm türü", { req: 1 }),
    N("val", "Ölçüm değeri", { req: 1 }),
    T("unit", "Ölçüm birimi", { req: 1, def: () => App.S.bu }),
    N("lo", "Kabul aralığı alt sınırı"),
    N("hi", "Kabul aralığı üst sınırı"),
    T("res", "Sonuç (otomatik)", { ro: 1 }),
    N("chg", "Önceki ölçümle değişim (otomatik)", { ro: 1 }),
    T("dev", "Cihaz / yöntem (genel ad)"),
    S("maint", "Bakım gereksinimi", ["Yok", "Var"]),
    P("chk", "Kontrol eden"),
    S("ver", "Doğrulama", ["Doğrulama bekliyor", "Doğrulandı"]),
    A("desc", "Açıklama"),
    F("file", "Ek belge / fotoğraf"),
  ],
  cols: [
    "date",
    "sys",
    "code",
    "mt",
    { l: "Değer", fn: (r) => r.val + " " + r.unit },
    "res",
    "chg",
    "ver",
  ],
  v: (v, D, id) => {
    if (!v.unit) return "Ölçüm birimi zorunludur.";
    if (v.lo === "") v.lo = App.S.lo;
    if (v.hi === "") v.hi = App.S.hi;
    if (v.lo !== "" && v.hi !== "" && v.lo > v.hi)
      return "Alt sınır üst sınırdan büyük olamaz.";
    v.res =
      v.lo === "" || v.hi === ""
        ? "Aralık tanımsız"
        : v.val < v.lo || v.val > v.hi
          ? "UYARI: kabul aralığı dışında"
          : "Uygun";
    const p = D.barrel
      .filter(
        (x) =>
          x.id !== id && x.code === v.code && x.mt === v.mt && x.date <= v.date,
      )
      .sort((a, b) => a.date.localeCompare(b.date))
      .pop();
    v.chg = p ? Math.round((v.val - p.val) * 1e4) / 1e4 : "";
  },
  top: (D) => {
    const c = D.barrel.filter(
        (r) => /UYARI/.test(r.res) || r.ver !== "Doğrulandı",
      ),
      cs = [...new Set(D.barrel.map((r) => r.code))];
    return `<div class="g2"><div class="panel"><h3>Kritik / doğrulama bekleyen (${c.length})</h3>${
      c
        .slice(0, 8)
        .map(
          (r) =>
            `<div>${r.date} · ${esc(r.code)} · ${esc(r.mt)}: ${r.val} ${esc(r.unit)} — ${esc(r.res)} / ${esc(r.ver)}</div>`,
        )
        .join("") || "Yok."
    }</div>
  <div class="panel"><h3>Ölçüm geçmişi</h3><select id="bs">${cs.map((c) => `<option${SEL.b === c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select><canvas id="bcv" height="90"></canvas></div></div>`;
  },
  mount: (el, D) => {
    const s = $("#bs");
    if (!s) return;
    const go = () => {
      SEL.b = s.value;
      const L = D.barrel
        .filter((r) => r.code === s.value)
        .sort((a, b) => a.date.localeCompare(b.date));
      Eng.chart("bcv", {
        type: "line",
        data: {
          labels: L.map((r) => r.date),
          datasets: [
            {
              label: "Ölçüm",
              data: L.map((r) => r.val),
              borderColor: "#c9a227",
            },
            {
              label: "Alt sınır",
              data: L.map((r) => r.lo),
              borderDash: [4, 4],
              borderColor: "#8a2f2f",
            },
            {
              label: "Üst sınır",
              data: L.map((r) => r.hi),
              borderDash: [4, 4],
              borderColor: "#8a2f2f",
            },
          ],
        },
      });
    };
    s.onchange = go;
    go();
  },
  ev: (r) => ({ title: "Namlu ölçümü: " + r.code, start: r.date }),
});
