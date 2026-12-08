const f = (t, k, l, x = {}) => ({ t, k, l, ...x }),
  T = (k, l, x) => f("text", k, l, x),
  Tel = (k, l, x) => f("tel", k, l, x),
  A = (k, l, x) => f("area", k, l, x),
  N = (k, l, x) => f("num", k, l, x),
  Dt = (k, l, x) => f("date", k, l, x),
  Dm = (k, l, x) => f("dt", k, l, x),
  Tm = (k, l, x) => f("time", k, l, x),
  S = (k, l, o, x) => f("sel", k, l, { o, ...x }),
  P = (k, l, x) => f("person", k, l, x),
  PM = (k, l, x) => f("pmulti", k, l, x),
  R = (k, l, s, lab, x) => f("ref", k, l, { s, lab, ...x }),
  Cb = (k, l, src, x) => f("combo", k, l, { src, ...x }),
  F = (k, l, x) => f("file", k, l, x),
  H = (l) => f("sec", "_" + l, l);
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
const PRI = ["Düşük", "Normal", "Yüksek", "Acil"];
// Malzeme miktar hesapları: zimmet + dışarıya verilen
const outA = (D, id, ex) =>
  D.assign
    .filter((a) => a.item === id && a.st === "Zimmette" && a.id !== ex)
    .reduce((s, a) => s + (+a.qty || 0), 0);
const HO_OUT = (h) =>
  h.st === "İade edildi" ? 0 : Math.max(0, (+h.qty || 0) - (+h.rq || 0));
const outH = (D, id, ex) =>
  D.handover
    .filter((h) => h.item === id && h.id !== ex)
    .reduce((s, h) => s + HO_OUT(h), 0);
const outQ = (D, id) => outA(D, id) + outH(D, id);
const late = (r) =>
  r.due &&
  r.due < today() &&
  !["Tamamlandı", "İptal edildi"].includes(r.status);
const done = (s) => /Tamam|Kontrol/.test(s);
const PET_CLOSED = ["Kabul edildi", "Kısmen kabul edildi", "Reddedildi", "Sonuçlandı"];
const PET_OPEN = (r) => !PET_CLOSED.includes(r.status);
const COL = {
  Mavi: "#3b6ea5",
  Yeşil: "#4b7d3a",
  Kırmızı: "#a33b3b",
  Turuncu: "#c7792b",
  Mor: "#6b4fa0",
  Gri: "#6c6f6a",
};
const SEED = [
  [
    "Toplantı tutanağı",
    "Toplantı adı|Tarih|Katılımcılar|Konu|Alınan kararlar|Yapılacak işler ve sorumlular|Sonuç",
  ],
  [
    "Günlük yoklama formu",
    "Tarih|Toplam|Hazır (mesaide)|Görevlendirmede|Kursta|İzinli|Raporlu|İstirahatli|Beyan ve açıklamalar",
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
  ["İş isteği formu", "İş isteği no|Talep başlığı|Talep tarihi|Talep eden|Açıklama|Öncelik"],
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
const age = (b, d = today()) =>
  b ? +d.slice(0, 4) - +b.slice(0, 4) - (d.slice(5) < b.slice(5) ? 1 : 0) : "";
// Personel doğum tarihlerini "Önemli Tarihler"e otomatik doğum günü olarak işler
const syncBirths = async () => {
  const P = await DB.all("personnel"),
    A = await DB.all("dates");
  for (const p of P) {
    const r = A.find((x) => x.auto === "birth" && x.p === p.id);
    // Eski personelin doğum günü takvimden kaldırılır
    if (r && pOld(p)) await DB.rm("dates", r.id);
    else if (pOld(p)) continue;
    else if (p.birth && !r)
      await DB.put(
        "dates",
        { title: p.name + " doğum günü", cat: "Doğum günü", p: p.id, date: p.birth, rep: "Her yıl", note: "Personel kartından otomatik eklendi", auto: "birth" },
        0,
        1,
      );
    else if (p.birth && r && (r.date !== p.birth || r.rep !== "Her yıl"))
      await DB.put("dates", { ...r, date: p.birth, rep: "Her yıl" }, 0, 1);
    else if (!p.birth && r) await DB.rm("dates", r.id);
  }
  for (const r of A.filter((x) => x.auto === "birth" && !P.some((p) => p.id === x.p)))
    await DB.rm("dates", r.id);
};

// ================= PERSONEL =================
Eng.def({
  id: "personel",
  store: "personnel",
  title: "Personel",
  icon: "👤",
  g: "Personel",
  rt: 1,
  fields: [
    H("Temel bilgiler"),
    T("name", "Adı soyadı", { req: 1 }),
    S("rank", "Rütbe", RK),
    T("code", "Sicil / tertip no", { req: 1 }),
    T("role", "Görevi"),
    T("unit", "Birimi / takımı"),
    Dt("start", "Birliğe katılış tarihi"),
    F("photo", "Fotoğraf"),
    H("Görev durumu"),
    S("status", "Durum", ["Hazır", "İzinli", "Raporlu", "Kursta", "Görevlendirmede"], {
      hint: "Hazır dışındaki durumlarda yer, tarih ve neden alanları açılır; bilgiler yoklamaya yansır",
    }),
    T("sWhere", "Bulunduğu / görevlendirildiği yer", { w: ["status", ["Hazır", ""], 1] }),
    Dt("sFrom", "Başlangıç tarihi", { w: ["status", ["Hazır", ""], 1] }),
    Dt("sTo", "Bitiş / dönüş tarihi", {
      w: ["status", ["Hazır", ""], 1],
      hint: "Bu tarihten sonra yoklamada otomatik “Hazır” görünür",
    }),
    T("sDoc", "Görevlendirme emri / belge no", { w: ["status", ["Hazır", ""], 1] }),
    A("sNote", "Nedeni / açıklama", { w: ["status", ["Hazır", ""], 1] }),
    H("Kadro / ayrılış (terhis)"),
    S("kadro", "Kadro durumu", [KADRO_ACT, "Terhis oldu", "Tayin / nakil ile ayrıldı", "İlişiği kesildi", "Emekli oldu", "Diğer"], {
      hint: "Aktif dışı seçilince veya ayrılış tarihi gelince personel “Eski personel” arşivine taşınır",
    }),
    Dt("leaveD", "Ayrılış / terhis tarihi", { hint: "İleri bir tarih yazarsanız o gün otomatik arşive taşınır" }),
    T("leaveTo", "Gittiği yer / birlik", { w: ["kadro", [KADRO_ACT, ""], 1] }),
    A("leaveNote", "Ayrılış açıklaması", { w: ["kadro", [KADRO_ACT, ""], 1] }),
    H("İzin hakları"),
    N("annualDays", "Yıllık izin hakkı (gün)", { hint: "Boş bırakılırsa Ayarlar'daki varsayılan kullanılır" }),
    N("excuseDays", "Mazeret izni hakkı (gün)", { hint: "Boş bırakılırsa Ayarlar'daki varsayılan kullanılır" }),
    H("İletişim"),
    Tel("phone", "Cep telefonu", { hint: "WhatsApp için kullanılır (ör. 0532 123 45 67)" }),
    Tel("phone2", "İkinci telefon"),
    f("mail", "email", "E-posta"),
    T("emName", "Acil durumda aranacak kişi"),
    T("emRel", "Yakınlık derecesi"),
    Tel("emPhone", "Acil durum telefonu"),
    H("Kişisel bilgiler"),
    Dt("birth", "Doğum tarihi", { hint: "Önemli Tarihler'e her yıl tekrar eden doğum günü olarak otomatik eklenir" }),
    T("bplace", "Doğum yeri"),
    T("hometown", "Memleket (il / ilçe)"),
    S("blood", "Kan grubu", ["A Rh+", "A Rh-", "B Rh+", "B Rh-", "AB Rh+", "AB Rh-", "0 Rh+", "0 Rh-"], { blank: 1 }),
    N("height", "Boy (cm)"),
    N("weight", "Kilo (kg)"),
    T("size", "Elbise bedeni"),
    N("shoe", "Ayakkabı numarası"),
    A("health", "Sağlık durumu / alerji / sürekli kullanılan ilaç"),
    H("Adres bilgileri"),
    A("addr", "Ev adresi"),
    T("city", "İl / ilçe"),
    T("addr2", "Lojman / garnizon adresi"),
    T("addrFam", "Aile (memleket) adresi"),
    H("Öğrenim bilgileri"),
    S("edu", "Öğrenim durumu", ["İlkokul", "Ortaokul", "Lise", "Ön lisans", "Lisans", "Yüksek lisans", "Doktora"], { blank: 1 }),
    T("school", "Okul"),
    T("dept", "Bölüm"),
    N("gradY", "Mezuniyet yılı"),
    T("lang", "Yabancı dil ve seviyesi"),
    A("skills", "Uzmanlık / beceriler / sertifikalar"),
    H("Ehliyet bilgileri"),
    S("lic", "Ehliyet sınıfı", ["Yok", "A", "A2", "B", "BE", "C", "CE", "D", "DE", "F", "G"], { blank: 1 }),
    T("licNo", "Ehliyet belge no"),
    Dt("licDate", "Ehliyet veriliş tarihi"),
    Dt("licEnd", "Ehliyet geçerlilik tarihi", { hint: "Yaklaştığında hatırlatma çıkar" }),
    S("milLic", "Askerî sürücü belgesi", ["Yok", "Var"], { blank: 1 }),
    H("Kurs bilgileri"),
    A("courses", "Aldığı kurslar (kurs adı – yer – tarih, her satıra bir kurs)", { wide: 1 }),
    H("Aile bilgileri"),
    S("marital", "Medeni durum", ["Bekâr", "Evli", "Boşanmış", "Dul"], { blank: 1 }),
    T("spouse", "Eşinin adı soyadı"),
    T("spouseJob", "Eşinin mesleği"),
    Tel("spousePhone", "Eşinin telefonu"),
    Dt("marriage", "Evlilik tarihi"),
    N("kids", "Çocuk sayısı"),
    A("kidsInfo", "Çocuk bilgileri (ad – doğum tarihi – okul)"),
    T("mother", "Anne adı"),
    T("father", "Baba adı"),
    Tel("famPhone", "Aile iletişim telefonu"),
    A("famNote", "Aile ile ilgili notlar (ekonomik / sosyal durum vb.)"),
    H("Diğer"),
    T("hobby", "Hobiler / ilgi alanları"),
    T("sport", "Spor branşı"),
    A("note", "Notlar"),
  ],
  cols: [
    "name",
    "rank",
    "code",
    "role",
    "phone",
    "unit",
    {
      l: "Durum",
      fn: (p) => {
        if (pOld(p)) return "🗄️ " + (p.kadro && p.kadro !== KADRO_ACT ? p.kadro : "Ayrıldı") + (p.leaveD ? " (" + trD(p.leaveD) + ")" : "");
        const s = p.status || "Hazır",
          on = s !== "Hazır" && (!p.sTo || p.sTo >= today());
        return (on ? s : "Hazır") + (on && p.sWhere ? " – " + p.sWhere : "") + (on && p.sTo ? " (→ " + trD(p.sTo) + ")" : "") + (p.leaveD ? ` · ayrılış ${trD(p.leaveD)}` : "");
      },
    },
  ],
  views: [
    ["👥 Aktif personel", (p) => !pOld(p)],
    ["🗄️ Eski personel (arşiv)", (p) => pOld(p)],
    ["Tümü", () => true],
  ],
  filter: "status",
  sort: "name",
  v: (v, D, id) => {
    if (D.personnel.some((x) => x.code === v.code && x.id !== id)) return "Bu sicil / tertip numarası zaten kayıtlı.";
    if (!v.status || v.status === "Hazır") v.sWhere = v.sFrom = v.sTo = v.sDoc = v.sNote = "";
    if (v.sFrom && v.sTo && v.sTo < v.sFrom) return "Görev durumu bitiş tarihi başlangıçtan önce olamaz.";
    v.kadro ||= KADRO_ACT;
    if (v.kadro !== KADRO_ACT && !v.leaveD) v.leaveD = today();
    if (v.kadro === KADRO_ACT) v.leaveTo = v.leaveNote = "";
    if (v.leaveD && v.start && v.leaveD < v.start) return "Ayrılış tarihi katılış tarihinden önce olamaz.";
    if (v.kadro === KADRO_ACT && v.leaveD && v.leaveD <= today())
      return "Ayrılış tarihi geçmiş. Personel ayrıldıysa “Kadro durumu”nu (ör. Terhis oldu) seçin; tekrar aktif olacaksa ayrılış tarihini silin.";
    for (const k of ["annualDays", "excuseDays"]) if (v[k] !== "" && v[k] != null && +v[k] < 0) return "İzin hakkı negatif olamaz.";
  },
  after: () => syncBirths(),
  afterDel: () => syncBirths(),
  head: (p, D) => {
    const st = Att.day(D, today()).rows[p.id] || {},
      ph = p.photo?.blob ? URL.createObjectURL(p.photo.blob) : "",
      ini = (p.name || "?")
        .split(/\s+/)
        .map((x) => x[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
    const old = pOld(p),
      sn = !old && st.c && st.c !== "Hazır" ? st.n || "" : "";
    return `<div class="prof"><div class="ava">${ph ? `<img src="${ph}" alt="">` : esc(ini)}</div><div><h3>${esc(Eng.nm(D, p.id))}</h3><p class="muted">${esc([p.role, p.unit, p.code && "Sicil: " + p.code].filter(Boolean).join(" · "))}</p>${
      old
        ? `<span class="pill bad">🗄️ Eski personel — ${esc(p.kadro && p.kadro !== KADRO_ACT ? p.kadro : "Ayrıldı")}${p.leaveD ? " (" + trD(p.leaveD) + ")" : ""}${p.leaveTo ? " → " + esc(p.leaveTo) : ""}</span>`
        : `<span class="pill">${esc(st.c || p.status || "")}</span>${sn ? ` <small class="muted">${esc(sn)}</small>` : ""}`
    }${p.birth ? ` <span class="pill">🎂 ${trD(p.birth)} (${age(p.birth)} yaş)</span>` : ""}
 <div class="qa">${p.phone ? `<a class="btn" href="tel:${esc(p.phone)}">📞 Ara</a><a class="btn wa" target="_blank" rel="noopener" href="${waLink(p.phone, "")}">💬 WhatsApp</a>` : '<small class="muted">Telefon girilmemiş.</small>'}${p.emPhone ? `<a class="btn ghost" href="tel:${esc(p.emPhone)}">🚨 Acil: ${esc(p.emName || p.emPhone)}</a>` : ""}</div></div></div>`;
  },
  more: (p, D) => {
    const out = Object.values(Eng.M)
      .filter((m) => m.pk && m.store !== "personnel")
      .map((m) => {
        const L = D[m.store].filter((r) => [].concat(r[m.pk]).includes(p.id));
        return L.length
          ? `<h4>${m.icon} ${esc(m.title)} (${L.length})</h4>` +
              L.slice(-6)
                .reverse()
                .map(
                  (r) =>
                    `<div class="kv"><b>${esc(Eng.val(m, m.dk || m.cols[0], r, D))}</b><span>${esc(
                      m.cols
                        .filter((c) => c !== m.pk && c !== m.dk)
                        .slice(0, 3)
                        .map((c) => Eng.val(m, c, r, D))
                        .filter(Boolean)
                        .join(" · "),
                    )}</span></div>`,
                )
                .join("")
          : "";
      })
      .join("");
    const att = D.attendance.filter((r) => r.rows[p.id]),
      ac = {};
    att.forEach((r) => (ac[r.rows[p.id].c] = (ac[r.rows[p.id].c] || 0) + 1));
    return `<h4>📈 Özet</h4><div class="kv"><b>Yoklama dağılımı</b><span>${esc(Object.entries(ac).map(([k, v]) => k + ": " + v).join(" · ") || "Kayıt yok")}</span></div>${out}`;
  },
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
    Tm("ts", "Başlangıç saati", { w: ["type", ["Günlük izin"]] }),
    Tm("te", "Bitiş saati", { w: ["type", ["Günlük izin"]], hint: "Süre otomatik hesaplanır" }),
    N("hours", "Toplam süre (saat)", { ro: 1 }),
    S("status", "Onay durumu", ["Onay bekliyor", "Onaylandı", "Reddedildi"]),
    T("addr", "İzin adresi"),
    Tel("tel", "İzinde ulaşılacak telefon"),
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
        r.type === "Günlük izin"
          ? fmtH(r.hours) + (r.ts ? ` (${r.ts}–${r.te})` : "")
          : r.days + " gün",
    },
    "status",
  ],
  v: (v, D, id) => {
    if (v.end < v.start) return "Bitiş tarihi başlangıçtan önce olamaz.";
    const sh = v.type === "Günlük izin",
      n = dayDiff(v.start, v.end) + 1;
    if (sh) {
      if (!v.ts || !v.te) return "Günlük izin için başlangıç ve bitiş saatini seçin.";
      const m = mins(v.te) - mins(v.ts);
      if (m <= 0) return "Bitiş saati başlangıç saatinden sonra olmalı.";
      v.hours = Math.round((m * n) / 60 * 100) / 100;
      v.days = 0;
    } else {
      v.days = n;
      v.hours = "";
      v.ts = v.te = "";
    }
    const c = D.leave.find(
      (x) =>
        x.id !== id &&
        x.p === v.p &&
        x.status !== "Reddedildi" &&
        x.start <= v.end &&
        x.end >= v.start &&
        !(sh && x.type === "Günlük izin" && x.ts && (x.te <= v.ts || x.ts >= v.te)),
    );
    if (c)
      return `Aynı personelin çakışan izni var (${trD(c.start)} – ${trD(c.end)}${c.ts ? " " + c.ts + "–" + c.te : ""}).`;
    const per = D.personnel.find((x) => x.id === v.p),
      lim = leaveLim(per, v.type);
    if (["Yıllık izin", "Mazeret izni"].includes(v.type)) {
      const u = D.leave
        .filter(
          (x) =>
            x.id !== id &&
            x.p === v.p &&
            x.type === v.type &&
            x.status !== "Reddedildi" &&
            x.start.slice(0, 4) === v.start.slice(0, 4),
        )
        .reduce((a, x) => a + (+x.days || 0), 0);
      if (u + v.days > lim)
        return `${v.type} hakkı aşılıyor (kullanılan ${u}, hak ${lim}, istenen ${v.days}). Kişiye özel hak personel kartındaki “İzin hakları” bölümünden değiştirilebilir.`;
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
          .reduce((a, x) => a + (+x.days || 0), 0),
      C = {};
    D.leave
      .filter((x) => x.status !== "Reddedildi" && x.type !== "Günlük izin")
      .forEach((x) => {
        for (let d = x.start; d <= x.end; d = addD(d, 1)) C[d] = (C[d] || 0) + 1;
      });
    const hot = Object.entries(C)
      .filter((e) => e[1] > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    return `<div class="g2"><div class="panel"><h3>${y} izin bakiyesi</h3><table class="mini"><thead><tr><th>Personel</th><th>Yıllık</th><th>Mazeret</th><th>Saatlik</th></tr></thead><tbody>${
      actP(D)
        .map((p) => {
          const la = leaveLim(p, "Yıllık izin"),
            lm = leaveLim(p, "Mazeret izni"),
            own = (k) => (p[k] !== "" && p[k] != null ? ' <small title="Kişiye özel hak">★</small>' : ""),
            a = sm(p.id, "Yıllık izin"),
            m = sm(p.id, "Mazeret izni"),
            h = D.leave
              .filter(
                (x) =>
                  x.p === p.id &&
                  x.type === "Günlük izin" &&
                  x.status !== "Reddedildi" &&
                  x.start.slice(0, 4) === y,
              )
              .reduce((s, x) => s + (+x.hours || 0), 0);
          return `<tr><td>${esc(Eng.nm(D, p.id))}</td><td>${a}/${la}${own("annualDays")} <small>(kalan ${la - a})</small></td><td>${m}/${lm}${own("excuseDays")} <small>(kalan ${lm - m})</small></td><td>${fmtH(h)}</td></tr>`;
        })
        .join("") || '<tr><td colspan="4">Personel yok.</td></tr>'
    }</tbody></table></div>
  <div class="panel"><h3>İzin yoğunluğu (çakışan günler)</h3>${hot.map(([d, c]) => `<div>${trD(d)}: ${c} kişi izinli</div>`).join("") || "Çakışma yok."}</div></div>`;
  },
  ev: (r, D) =>
    r.type === "Günlük izin" && r.ts
      ? { title: Eng.nm(D, r.p) + " – Günlük izin", start: r.start + "T" + r.ts, end: r.start + "T" + r.te }
      : {
          title: Eng.nm(D, r.p) + " – " + r.type,
          start: r.start,
          end: addD(r.end, 1),
          allDay: true,
        },
});

Eng.def({
  id: "dilekce",
  store: "petitions",
  title: "Dilekçeler / Talepler",
  icon: "✉️",
  g: "Personel",
  rt: 1,
  c: "#3b6ea5",
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "status",
  fields: [
    P("p", "Dilekçe / talep sahibi", { req: 1 }),
    Dt("date", "Veriliş tarihi", { req: 1, def: today }),
    T("no", "Evrak / kayıt no"),
    S("type", "Talep türü", [
      "İzin talebi",
      "Nakil / tayin talebi",
      "Görev yeri değişikliği",
      "Malzeme / ihtiyaç talebi",
      "Sağlık / revir talebi",
      "Lojman talebi",
      "Kurs / eğitim talebi",
      "Şikâyet",
      "Öneri",
      "Diğer",
    ]),
    T("subj", "Konu", { req: 1 }),
    A("desc", "Talep detayı"),
    S("pri", "Öncelik", PRI, { def: "Normal" }),
    S("status", "Durum", [
      "Alındı",
      "İnceleniyor",
      "Üst makama iletildi",
      "Kabul edildi",
      "Kısmen kabul edildi",
      "Reddedildi",
      "Sonuçlandı",
    ]),
    P("by", "İlgilenen / takip eden"),
    Dt("due", "Cevap için son tarih"),
    Dt("res", "Sonuç tarihi"),
    A("answer", "Verilen cevap / sonuç"),
    F("file", "Dilekçe / ek belge"),
  ],
  cols: ["date", "p", "type", "subj", "pri", "status", { l: "Bekleme", fn: (r) => (PET_OPEN(r) ? dayDiff(r.date, today()) + " gün" : "Kapandı") }],
  flag: (r) =>
    PET_OPEN(r) && r.due && r.due < today()
      ? "SÜRESİ GEÇTİ"
      : PET_OPEN(r) && dayDiff(r.date, today()) > 14
        ? "BEKLİYOR"
        : "",
  v: (v) => {
    if (v.due && v.due < v.date) return "Son tarih veriliş tarihinden önce olamaz.";
    if (!PET_OPEN(v) && !v.res) v.res = today();
  },
  top: (D) => {
    const st = Eng.o("dilekce", "status"),
      c = (s) => D.petitions.filter((r) => r.status === s).length,
      ty = {};
    D.petitions.forEach((r) => (ty[r.type || "—"] = (ty[r.type || "—"] || 0) + 1));
    return `<div class="g2"><div class="panel"><h3>Durum özeti</h3><div class="chips">${st.map((s) => `<span class="pill">${esc(s)}: <b>${c(s)}</b></span>`).join("")}</div><p class="muted">Açık: ${D.petitions.filter(PET_OPEN).length} · Toplam: ${D.petitions.length}</p></div><div class="panel"><h3>Türe göre</h3><div class="chips">${Object.entries(ty).map(([k, v]) => `<span class="pill">${esc(k)}: <b>${v}</b></span>`).join("") || "Kayıt yok."}</div></div></div>`;
  },
  ev: (r, D) => r.due && PET_OPEN(r) && { title: "Dilekçe son gün: " + r.subj, start: r.due },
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
    S("type", "Takdir türü", ["Takdir belgesi", "Teşekkür belgesi", "Ödül", "Sözlü takdir", "Diğer"]),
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
    S("cat", "Kategori", ["Spor", "Atış eğitimi", "Sınav", "Kurs", "Diğer eğitim"]),
    T("name", "Eğitim / sınav adı", { req: 1 }),
    Dt("date", "Tarih", { req: 1, def: today }),
    N("score", "Puan / sonuç"),
    T("eval", "Değerlendirme"),
    A("note", "Açıklama"),
  ],
  cols: ["p", "cat", "name", "date", "score", "eval"],
  // Düzeltme: düzenli ifade eksikti, her kayıtta hata veriyordu
  v: (v) =>
    /koordinat|ate[şs]\s*emri|balistik/i.test((v.note || "") + " " + (v.name || "")) &&
    "Operasyonel ifade tespit edildi; eğitim kaydında yer alamaz.",
  top: (D) =>
    `<div class="panel"><h3>Personel gelişim grafiği</h3><select id="tps"><option value="">Personel seçin…</option>${D.personnel.map((p) => `<option value="${p.id}"${SEL.t == p.id ? " selected" : ""}>${esc(Eng.nm(D, p.id))}${pOld(p) ? " (eski personel)" : ""}</option>`).join("")}</select><canvas id="tcv" height="70"></canvas></div>`,
  mount: (el, D) => {
    const s = $("#tps"),
      go = () => {
        SEL.t = s.value;
        const L = D.training
          .filter((r) => r.p == s.value && r.score !== "" && r.score != null)
          .sort((a, b) => a.date.localeCompare(b.date));
        Eng.chart("tcv", {
          type: "line",
          data: {
            labels: L.map((r) => trD(r.date)),
            datasets: [{ label: "Puan", data: L.map((r) => r.score), borderColor: "#4b5d3a" }],
          },
        });
      };
    s.onchange = go;
    go();
  },
  ev: (r) => ({ title: r.cat + ": " + r.name, start: r.date }),
});

// ================= EMİRLER VE TEBLİĞ =================
// Tebliğ durumu kayıtta r.tb = { [personelId]: { ok, at, by, why, note } } olarak tutulur
const TB_WHY = ["Görevlendirmede", "Kursta", "İzinli", "Raporlu", "İstirahatli", "Nöbetçi", "Diğer"];
const tbS = (r) => {
  const T = r.targets || [],
    tb = r.tb || {},
    ok = T.filter((p) => tb[p]?.ok);
  return { T, ok, no: T.filter((p) => !tb[p]?.ok), tb };
};
const TB_DONE = (r) => {
  const s = tbS(r);
  return s.T.length > 0 && !s.no.length;
};
// Tebliğ işleme penceresi: edilenler işaretlenir, edilemeyenlerin nedeni yazılır
const tebligUI = async (r, D0, done = () => {}) => {
  const D = await DB.load();
  r = D.orders.find((x) => x.id === r.id) || r;
  const { T, tb } = tbS(r),
    now = nowT(),
    AT = Att.day(D, today()).rows,
    act = actP(D),
    whyO = (v) =>
      `<option value="">— Bekliyor —</option>${[...new Set([...TB_WHY, ...(v && !TB_WHY.includes(v) ? [v] : [])])].map((o) => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}`;
  const rows = T.map((id) => {
    const x = tb[id] || {},
      a = AT[id],
      why = x.ok ? "" : x.why ?? (a && a.c !== "Hazır" ? (TB_WHY.includes(a.c) ? a.c : "Diğer") : ""),
      note = x.ok ? "" : x.note ?? (a && a.c !== "Hazır" ? [a.c && !TB_WHY.includes(a.c) ? a.c : "", a.n].filter(Boolean).join(" – ") : "");
    return `<tr data-p="${id}"><td data-l="Personel"><b>${esc(Eng.nm(D, id))}</b>${a ? ` <small class="muted">(bugün: ${esc(a.c)})</small>` : ""}</td>
 <td data-l="Tebliğ edildi"><label class="sw"><input type="checkbox" name="ok_${id}"${x.ok ? " checked" : ""}> Edildi</label></td>
 <td data-l="Tarih / saat"><input type="datetime-local" name="at_${id}" value="${esc(x.at || "")}"></td>
 <td data-l="Tebliğ eden"><select name="by_${id}"><option value="">—</option>${D.personnel.filter((p) => !pOld(p) || p.id === x.by).map((p) => `<option value="${p.id}"${p.id === x.by ? " selected" : ""}>${esc(Eng.nm(D, p.id))}</option>`).join("")}</select></td>
 <td data-l="Edilemediyse nedeni" class="why"><select name="why_${id}">${whyO(why)}</select><input name="n_${id}" value="${esc(note)}" maxlength="200" placeholder="Açıklama (ör. 12.12'ye kadar Ankara'da kursta)"></td></tr>`;
  }).join("");
  const d = App.modal(
    `<form class="ef"><h3>📝 Tebliğ işle — ${esc(r.subj)}</h3><p class="muted">${esc(r.auth)} · Sayı: ${esc(r.no)} · ${trD(r.date)}</p>
 <div class="tools"><label>Tebliğ tarihi / saati <input type="datetime-local" id="tall" value="${now}"></label><label>Tebliğ eden <select id="tby"><option value="">—</option>${act.map((p) => `<option value="${p.id}"${p.id === r.by ? " selected" : ""}>${esc(Eng.nm(D, p.id))}</option>`).join("")}</select></label><button type="button" class="ghost" id="tok">✅ Mesaidekilerin tümünü edildi işaretle</button></div>
 <div class="scroll"><table class="rt tbl-tb"><thead><tr><th>Personel</th><th>Tebliğ</th><th>Tarih / saat</th><th>Tebliğ eden</th><th>Edilemediyse nedeni</th></tr></thead><tbody>${rows || '<tr><td colspan="5">Tebliğ edilecek personel seçilmemiş.</td></tr>'}</tbody></table></div>
 <p class="muted">İşaretlenmeyen ve nedeni boş bırakılan personel “bekliyor” sayılır. Nedeni bugünkü yoklama durumuna göre önerilir.</p>
 <div class="row sticky"><button>💾 Kaydet</button><button type="button" class="ghost" data-x>İptal</button></div></form>`,
    async (_, fd) => {
      const N = { ...tb };
      for (const id of T) {
        const ok = !!fd.get("ok_" + id);
        if (ok) {
          const at = fd.get("at_" + id) || $("#tall", d).value || nowT();
          if (at.slice(0, 10) < r.date) return `${Eng.nm(D, id)}: tebliğ tarihi emir tarihinden önce olamaz.`;
          N[id] = { ok: 1, at, by: +fd.get("by_" + id) || +$("#tby", d).value || "" };
        } else {
          const why = fd.get("why_" + id) || "",
            note = (fd.get("n_" + id) || "").trim();
          if (why === "Diğer" && !note) return `${Eng.nm(D, id)}: “Diğer” nedeni için açıklama yazın.`;
          N[id] = why || note ? { ok: 0, why, note } : {};
        }
      }
      await DB.put("orders", { ...r, tb: N }, "Tebliğ işlendi");
      done();
      App.badge();
    },
    "wide",
  );
  const upd = (tr) => {
    const ok = $("input[type=checkbox]", tr).checked;
    $(".why", tr).classList.toggle("off", ok);
    if (ok && !$("input[type=datetime-local]", tr).value) $("input[type=datetime-local]", tr).value = $("#tall", d).value;
    if (ok && !$("select[name^=by_]", tr).value) $("select[name^=by_]", tr).value = $("#tby", d).value;
  };
  $$("tr[data-p]", d).forEach((tr) => {
    $(".why", tr).classList.toggle("off", $("input[type=checkbox]", tr).checked);
    $("input[type=checkbox]", tr).onchange = () => upd(tr);
  });
  $("#tok", d).onclick = () =>
    $$("tr[data-p]", d).forEach((tr) => {
      const a = AT[tr.dataset.p];
      if (!a || a.c === "Hazır") {
        $("input[type=checkbox]", tr).checked = true;
        upd(tr);
      }
    });
};
const tbTable = (r, D) => {
  const { T, tb } = tbS(r);
  return `<table class="mini"><thead><tr><th>#</th><th>Personel</th><th>Durum</th><th>Tebliğ tarihi / saati</th><th>Tebliğ eden</th><th>Edilemediyse nedeni</th></tr></thead><tbody>${T.map((id, i) => {
    const x = tb[id] || {};
    return `<tr><td>${i + 1}</td><td>${esc(Eng.nm(D, id))}</td><td>${x.ok ? "✅ Tebliğ edildi" : x.why || x.note ? "❌ Edilemedi" : "⏳ Bekliyor"}</td><td>${x.ok ? esc(trD(x.at)) : ""}</td><td>${x.ok && x.by ? esc(Eng.nm(D, x.by)) : ""}</td><td>${esc([x.why, x.note].filter(Boolean).join(" – "))}</td></tr>`;
  }).join("")}</tbody></table>`;
};
Eng.def({
  id: "emir",
  store: "orders",
  title: "Emirler ve Tebliğ",
  icon: "📜",
  g: "Personel",
  rt: 1,
  c: "#7a4a2a",
  pk: "targets",
  dk: "date",
  sort: "date",
  filter: "type",
  notice: "Emir bilgilerini girip tebliğ edilecek personeli seçin. Ardından kayıttaki “📝 Tebliğ işle” ile tebliğ edilenleri işaretleyin; edilemeyenlerin nedenini (görevlendirme, kurs, izin vb.) yazın.",
  fields: [
    H("Emir bilgileri"),
    T("auth", "Emri çıkaran makam", { req: 1 }),
    T("no", "Sayı", { req: 1 }),
    Dt("date", "Emir tarihi", { req: 1, def: today }),
    T("subj", "Konu", { req: 1 }),
    S("type", "Emir türü", ["Genel emir", "Görevlendirme", "Kurs", "Nöbet / görev", "Personel", "Eğitim", "İdari", "Bilgi notu", "Diğer"]),
    S("prio", "Önem derecesi", ["Normal", "Önemli", "Acil"]),
    Dt("due", "Tebliğ için son tarih", { hint: "Tebliği tamamlanmayan emir bu tarihte hatırlatılır" }),
    A("summary", "Emrin özeti"),
    F("file", "Emir / ek dosyası"),
    H("Tebliğ"),
    PM("targets", "Tebliğ edilecek personel", { req: 1 }),
    P("by", "Tebliğ eden (varsayılan)"),
    A("note", "Açıklama"),
  ],
  cols: [
    "date",
    "no",
    "auth",
    "subj",
    "type",
    { l: "Tebliğ", fn: (r) => { const s = tbS(r); return `${s.ok.length}/${s.T.length}`; } },
    {
      l: "Durum",
      fn: (r, D) => {
        const s = tbS(r);
        if (TB_DONE(r)) return "✅ Tamamlandı";
        const no = s.no.filter((p) => s.tb[p]?.why || s.tb[p]?.note);
        return `⏳ ${s.no.length} kişi bekliyor${no.length ? ` (${no.map((p) => Eng.nm(D, p) + ": " + (s.tb[p].why || s.tb[p].note)).join(", ")})` : ""}`;
      },
    },
  ],
  flag: (r) => (TB_DONE(r) ? "" : r.due && r.due < today() ? "TEBLİĞ GECİKTİ" : r.prio === "Acil" ? "ACİL" : ""),
  v: (v) => {
    if (v.due && v.due < v.date) return "Tebliğ son tarihi emir tarihinden önce olamaz.";
  },
  acts: [
    { l: "📝 Tebliğ işle", fn: (r, D, done) => tebligUI(r, D, done) },
    {
      l: "Tebliğ listesi",
      fn: (r, D) =>
        Eng.print(
          "Emir Tebliğ Listesi",
          `<table><tr><th>Emri çıkaran makam</th><td>${esc(r.auth)}</td><th>Sayı</th><td>${esc(r.no)}</td></tr><tr><th>Tarih</th><td>${trD(r.date)}</td><th>Konu</th><td>${esc(r.subj)}</td></tr></table>${r.summary ? `<p>${esc(r.summary)}</p>` : ""}
 <table><tr><th>#</th><th>Personel</th><th>Tebliğ tarihi / saati</th><th>Edilemediyse nedeni</th><th>İmza</th></tr>${tbS(r)
   .T.map((id, i) => { const x = (r.tb || {})[id] || {}; return `<tr><td>${i + 1}</td><td>${esc(Eng.nm(D, id))}</td><td>${x.ok ? esc(trD(x.at)) : ""}</td><td>${esc([x.why, x.note].filter(Boolean).join(" – "))}</td><td style="width:22%"></td></tr>`; })
   .join("")}</table><div class="sig"><div>Tebliğ eden<br>${esc(Eng.nm(D, r.by) || "")}</div><div>Onaylayan<br></div></div>`,
          App.S.unit,
        ),
    },
  ],
  more: (r, D) => `<h4>📝 Tebliğ durumu (${tbS(r).ok.length}/${tbS(r).T.length})</h4>${tbTable(r, D)}`,
  top: (D) => {
    const O = D.orders.filter((r) => !TB_DONE(r)),
      late = O.filter((r) => r.due && r.due < today()),
      wait = O.reduce((s, r) => s + tbS(r).no.length, 0),
      why = {};
    O.forEach((r) => tbS(r).no.forEach((p) => { const w = r.tb?.[p]?.why || "Bekliyor"; why[w] = (why[w] || 0) + 1; }));
    return `<div class="cards sm"><div class="card"><b>${D.orders.length}</b><span>Toplam emir</span></div><div class="card ${O.length ? "bad" : "ok"}"><b>${O.length}</b><span>Tebliği tamamlanmayan</span></div><div class="card"><b>${wait}</b><span>Tebliğ bekleyen kişi</span></div><div class="card ${late.length ? "bad" : ""}"><b>${late.length}</b><span>Son tarihi geçen</span></div></div>${
      Object.keys(why).length ? `<p class="muted">Tebliğ edilemeyenlerin nedenleri: ${Object.entries(why).map(([k, n]) => `<span class="pill">${esc(k)}: ${n}</span>`).join(" ")}</p>` : ""
    }`;
  },
  evs: (r) =>
    [
      { title: `📜 Emir: ${r.subj} (${r.no})`, start: r.date, allDay: true, classNames: ["done"] },
      r.due && !TB_DONE(r) && { title: `📜 Tebliğ son günü: ${r.subj}`, start: r.due, allDay: true, color: "#a33b3b" },
    ].filter(Boolean),
});

// ================= SAĞLIK & RDM =================
const PRIV =
  "Sağlık ve RDM bilgileri özel nitelikli kişisel veridir. Yalnızca idari takip için gerekli olan genel bilgileri girin; ayrıntılı tıbbi/psikolojik değerlendirme yazmayın ve cihazı korumalı tutun.";
const HL_OPEN = (r) => !["İyileşti", "Takip sona erdi"].includes(r.status);
const HL_REST = ["İstirahat raporu", "Yatarak tedavi"];
// Belirli bir günde rapor kapsamındaki sağlık kaydı (yoklamada "Raporlu" için)
const hlOn = (D, pid, d) =>
  D.health.find((r) => r.p === pid && r.rs && r.rs <= d && (r.re || r.rs) >= d);
Eng.def({
  id: "saglik",
  store: "health",
  title: "Sağlık Takibi",
  icon: "🩺",
  g: "Sağlık & RDM",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "status",
  c: "#b5473a",
  notice: PRIV,
  fields: [
    H("Genel bilgiler"),
    P("p", "Personel", { req: 1 }),
    S("type", "Kayıt türü", ["Revir muayenesi", "Hastane muayenesi", "Hastane sevki", "Kontrol", "Ameliyat / girişim", "Kronik hastalık takibi", "Aşı", "Psikolojik destek sevki", "Diğer"]),
    Dt("date", "Tarih", { req: 1, def: today }),
    T("hosp", "Hastane / kurum"),
    T("dept", "Bölüm / poliklinik"),
    T("doctor", "Doktor"),
    T("diag", "Şikâyet / tanı (genel ifade)"),
    S("status", "Takip durumu", ["Devam ediyor", "Kontrol bekliyor", "Tedavi altında", "İyileşti", "Takip sona erdi"]),
    H("Rapor bilgileri"),
    S("rkind", "Rapor türü", ["Yok", "İstirahat raporu", "Hafif hizmet raporu", "Yatarak tedavi", "Sevk raporu", "Diğer"]),
    T("rno", "Rapor no", { w: ["rkind", ["İstirahat raporu", "Hafif hizmet raporu", "Yatarak tedavi", "Sevk raporu", "Diğer"]] }),
    Dt("rs", "Rapor başlangıcı", { w: ["rkind", ["İstirahat raporu", "Hafif hizmet raporu", "Yatarak tedavi", "Sevk raporu", "Diğer"]], hint: "İstirahat / yatarak tedavi raporunda personel yoklamada otomatik “Raporlu” görünür" }),
    Dt("re", "Rapor bitişi", { w: ["rkind", ["İstirahat raporu", "Hafif hizmet raporu", "Yatarak tedavi", "Sevk raporu", "Diğer"]] }),
    N("rdays", "Rapor süresi (gün)", { ro: 1 }),
    H("Kontrol ve kısıtlar"),
    Dt("ctrl", "Sonraki hastane kontrol tarihi", { hint: "Yaklaştığında hatırlatma çıkar" }),
    Tm("ctrlT", "Kontrol saati"),
    T("ctrlPlace", "Kontrol yeri"),
    S("lim", "Görev kısıtı", ["Yok", "Ağır iş yapamaz", "Nöbet tutamaz", "Araç kullanamaz", "Uzun süre ayakta kalamaz", "Spor yapamaz", "Diğer"], { blank: 1 }),
    Dt("limEnd", "Kısıt bitiş tarihi"),
    T("meds", "Kullandığı ilaçlar"),
    A("note", "Açıklama / yapılacaklar"),
    F("file", "Rapor / belge"),
  ],
  cols: [
    "p",
    "type",
    "date",
    "hosp",
    { l: "Rapor", fn: (r) => (r.rs && r.rkind && r.rkind !== "Yok" ? `${r.rkind} ${trD(r.rs)}–${trD(r.re || r.rs)} (${r.rdays} gün)` : "") },
    "ctrl",
    "status",
  ],
  flag: (r) => {
    const t = today();
    if (r.rs && r.rs <= t && (r.re || r.rs) >= t) return "RAPORLU";
    if (r.ctrl && HL_OPEN(r) && r.ctrl < t) return "KONTROL GEÇTİ";
    if (r.ctrl && HL_OPEN(r) && r.ctrl <= addD(t, App.S.warnDays)) return "KONTROL YAKLAŞTI";
    return "";
  },
  v: (v) => {
    if (!v.rkind || v.rkind === "Yok") {
      v.rs = v.re = v.rno = "";
      v.rdays = "";
    } else {
      if (!v.rs) return "Rapor başlangıç tarihini girin.";
      if (!v.re) v.re = v.rs;
      if (v.re < v.rs) return "Rapor bitişi başlangıçtan önce olamaz.";
      v.rdays = dayDiff(v.rs, v.re) + 1;
    }
    if (v.ctrl && v.ctrl < v.date) return "Kontrol tarihi kayıt tarihinden önce olamaz.";
    if (v.limEnd && v.limEnd < v.date) return "Kısıt bitişi kayıt tarihinden önce olamaz.";
  },
  top: (D) => {
    const t = today(),
      nm = (id) => Eng.nm(D, id),
      now = D.health.filter((r) => r.rs && r.rs <= t && (r.re || r.rs) >= t),
      ctl = D.health.filter((r) => r.ctrl && HL_OPEN(r) && r.ctrl >= addD(t, -30)).sort((a, b) => a.ctrl.localeCompare(b.ctrl)),
      lim = D.health.filter((r) => r.lim && r.lim !== "Yok" && (!r.limEnd || r.limEnd >= t)),
      sick = [...new Set(D.health.filter(HL_OPEN).map((r) => r.p))],
      y = t.slice(0, 4),
      days = {};
    D.health.filter((r) => r.rs && r.rs.startsWith(y)).forEach((r) => (days[r.p] = (days[r.p] || 0) + (+r.rdays || 0)));
    const kv = (a, b) => `<div class="kv"><b>${esc(a)}</b><span>${esc(b)}</span></div>`;
    return `<div class="cards sm"><div class="card bad"><b>${now.length}</b><span>Şu an raporlu</span></div><div class="card"><b>${sick.length}</b><span>Sağlık takibindeki personel</span></div><div class="card"><b>${ctl.filter((r) => r.ctrl >= t && r.ctrl <= addD(t, 30)).length}</b><span>30 gün içinde kontrol</span></div><div class="card ${ctl.some((r) => r.ctrl < t) ? "bad" : ""}"><b>${ctl.filter((r) => r.ctrl < t).length}</b><span>Kontrolü geçen</span></div><div class="card"><b>${lim.length}</b><span>Görev kısıtlı</span></div></div>
 <div class="g2"><div class="panel"><h3>🩺 Sağlık sorunlu / takipteki personel</h3>${sick.map((p) => { const L = D.health.filter((r) => r.p === p && HL_OPEN(r)); return kv(nm(p), L.map((r) => [r.diag || r.type, r.status].filter(Boolean).join(" · ")).join(" | ")); }).join("") || '<p class="muted">Takipte personel yok.</p>'}</div>
 <div class="panel"><h3>🏥 Hastane kontrol tarihleri</h3>${ctl.map((r) => kv(trD(r.ctrl) + (r.ctrlT ? " " + r.ctrlT : ""), `${nm(r.p)} · ${r.hosp || r.ctrlPlace || ""} ${r.dept || ""}${r.ctrl < t ? " (GEÇTİ)" : ""}`)).join("") || '<p class="muted">Planlı kontrol yok.</p>'}</div>
 <div class="panel"><h3>📄 Aktif raporlar</h3>${now.map((r) => kv(nm(r.p), `${r.rkind} · ${trD(r.rs)} – ${trD(r.re)} (kalan ${dayDiff(t, r.re) + 1} gün)`)).join("") || '<p class="muted">Aktif rapor yok.</p>'}</div>
 <div class="panel"><h3>⛔ Görev kısıtları</h3>${lim.map((r) => kv(nm(r.p), `${r.lim}${r.lim_d ? ": " + r.lim_d : ""}${r.limEnd ? " (→ " + trD(r.limEnd) + ")" : ""}`)).join("") || '<p class="muted">Kısıt yok.</p>'}</div></div>
 <div class="panel"><h3>${y} yılı rapor günleri (personel bazında)</h3><div class="chips">${Object.entries(days).sort((a, b) => b[1] - a[1]).map(([p, n]) => `<span class="pill">${esc(nm(+p))}: <b>${n} gün</b></span>`).join("") || '<span class="muted">Kayıt yok.</span>'}</div></div>`;
  },
  evs: (r, D) =>
    [
      r.rs && r.rkind && r.rkind !== "Yok" && { title: `🩺 ${Eng.nm(D, r.p)} – ${r.rkind}`, start: r.rs, end: addD(r.re || r.rs, 1), allDay: true },
      r.ctrl && { title: `🏥 Kontrol: ${Eng.nm(D, r.p)}${r.hosp ? " (" + r.hosp + ")" : ""}`, start: r.ctrl + (r.ctrlT ? "T" + r.ctrlT : ""), allDay: !r.ctrlT, color: "#d07a3a" },
    ].filter(Boolean),
});

const RDM_OPEN = (r) => !["Kapatıldı"].includes(r.status);
Eng.def({
  id: "rdm",
  store: "rdm",
  title: "RDM Görüşmeleri",
  icon: "🤝",
  g: "Sağlık & RDM",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "status",
  c: "#5a7d9a",
  notice: PRIV + " RDM: Rehberlik ve Danışma Merkezi.",
  fields: [
    H("Görüşme"),
    P("p", "Personel", { req: 1 }),
    Dt("date", "Görüşme tarihi", { req: 1, def: today }),
    Tm("time", "Saat"),
    S("type", "Görüşme türü", ["İlk görüşme", "Takip görüşmesi", "Komutan görüşmesi", "Aile görüşmesi", "RDM'ye sevk", "Bilgilendirme", "Diğer"]),
    S("how", "Görüşme şekli", ["Yüz yüze", "Telefon", "Ev / aile ziyareti", "Diğer"]),
    T("counselor", "Görüşmeyi yapan"),
    S("reason", "Görüşme nedeni", ["Uyum", "Aile", "Ekonomik", "Sağlık", "Arkadaş ilişkileri", "Moral / motivasyon", "Disiplin", "Diğer"], { blank: 1 }),
    S("prio", "Takip önceliği", ["Düşük", "Orta", "Yüksek"], { def: "Orta" }),
    S("status", "Durum", ["Planlandı", "Görüşüldü", "Takipte", "RDM'ye sevk edildi", "Kapatıldı"]),
    H("Sonuç ve takip"),
    A("summary", "Görüşme özeti (genel ifade)"),
    A("action", "Alınan önlemler / yapılacaklar"),
    Dt("next", "Sonraki görüşme tarihi", { hint: "Yaklaştığında hatırlatma çıkar" }),
    Tm("nextT", "Sonraki görüşme saati"),
    T("ref", "Sevk edilen birim / kişi"),
    F("file", "Belge"),
  ],
  cols: ["p", "date", "time", "type", "reason", "prio", "status", "next"],
  flag: (r) =>
    r.status === "Planlandı" && r.date < today()
      ? "GÖRÜŞME YAPILMADI"
      : r.next && RDM_OPEN(r) && r.next < today()
        ? "TAKİP GECİKTİ"
        : r.prio === "Yüksek" && RDM_OPEN(r)
          ? "YÜKSEK ÖNCELİK"
          : "",
  v: (v) => {
    if (v.next && v.next < v.date) return "Sonraki görüşme tarihi görüşme tarihinden önce olamaz.";
    if (!v.next) v.nextT = "";
  },
  // Sonraki görüşmeyi tek tıkla planla
  acts: [
    {
      l: "+ Sonraki görüşme",
      fn: (r, D, done) =>
        Eng.form(Eng.M.rdm, null, done, {
          p: r.p,
          date: r.next || today(),
          time: r.nextT || "",
          type: "Takip görüşmesi",
          reason: r.reason,
          reason_d: r.reason_d,
          prio: r.prio,
          status: "Planlandı",
          counselor: r.counselor,
        }),
    },
  ],
  top: (D) => {
    const t = today(),
      nm = (id) => Eng.nm(D, id),
      last = {};
    D.rdm
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
      .forEach((r) => (last[r.p] = r));
    const fol = Object.values(last).filter(RDM_OPEN),
      up = D.rdm
        .flatMap((r) => [
          r.status === "Planlandı" && { d: r.date, h: r.time, r, k: "Planlı görüşme" },
          r.next && RDM_OPEN(r) && last[r.p] === r && { d: r.next, h: r.nextT, r, k: "Takip görüşmesi" },
        ])
        .filter(Boolean)
        .sort((a, b) => a.d.localeCompare(b.d)),
      kv = (a, b) => `<div class="kv"><b>${esc(a)}</b><span>${esc(b)}</span></div>`;
    return `<div class="cards sm"><div class="card"><b>${fol.length}</b><span>Takipteki personel</span></div><div class="card bad"><b>${fol.filter((r) => r.prio === "Yüksek").length}</b><span>Yüksek öncelik</span></div><div class="card"><b>${up.filter((x) => x.d >= t && x.d <= addD(t, 7)).length}</b><span>7 gün içinde görüşme</span></div><div class="card ${up.some((x) => x.d < t) ? "bad" : ""}"><b>${up.filter((x) => x.d < t).length}</b><span>Geciken görüşme</span></div><div class="card"><b>${D.rdm.filter((r) => r.date.startsWith(t.slice(0, 7)) && r.status !== "Planlandı").length}</b><span>Bu ay yapılan</span></div></div>
 <div class="g2"><div class="panel"><h3>📅 Görüşme takvimi</h3>${up.map((x) => kv(trD(x.d) + (x.h ? " " + x.h : ""), `${nm(x.r.p)} · ${x.k}${x.d < t ? " (GECİKTİ)" : ""}`)).join("") || '<p class="muted">Planlı görüşme yok.</p>'}</div>
 <div class="panel"><h3>👥 Takipteki personel</h3>${fol.map((r) => kv(nm(r.p), `${r.status} · ${r.reason || "—"} · öncelik ${r.prio || "—"} · son görüşme ${trD(r.date)} · toplam ${D.rdm.filter((x) => x.p === r.p && x.status !== "Planlandı").length} görüşme`)).join("") || '<p class="muted">Takipte personel yok.</p>'}</div></div>`;
  },
  evs: (r, D) =>
    [
      { title: `🤝 RDM: ${Eng.nm(D, r.p)}`, start: r.date + (r.time ? "T" + r.time : ""), allDay: !r.time, classNames: r.status === "Planlandı" ? [] : ["done"] },
      r.next && RDM_OPEN(r) && { title: `🤝 RDM takip: ${Eng.nm(D, r.p)}`, start: r.next + (r.nextT ? "T" + r.nextT : ""), allDay: !r.nextT },
    ].filter(Boolean),
});

// ================= DANIŞMANLIK =================
// Aylık rutin: her personel için ayda bir. İhtiyaca yönelik görüşmeler ayrıca kaydedilir ve rutini etkilemez.
const DN_RUT = "Aylık rutin",
  DN_ADH = "İhtiyaca yönelik",
  DN_VOID = ["Ertelendi", "Yapılamadı"];
const dnRut = (D, p, m) =>
  D.counsel.filter((r) => r.p === p && r.kind === DN_RUT && (r.date || "").startsWith(m) && !DN_VOID.includes(r.status));
const dnState = (D, p, m) => {
  const L = dnRut(D, p, m),
    ok = L.find((r) => r.status === "Yapıldı");
  return ok ? { s: "ok", r: ok } : L.length ? { s: "plan", r: L[0] } : { s: "no" };
};
const mLabel = (m) => new Date(m + "-15").toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
const mAdd = (m, n) => {
  const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
};
Eng.def({
  id: "danisma",
  store: "counsel",
  title: "Danışmanlıklar",
  icon: "💬",
  g: "Sağlık & RDM",
  rt: 1,
  c: "#4a7a6a",
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "kind",
  notice: PRIV + " Her personel için ayda bir “Aylık rutin” danışmanlık yapılır. Arada yapılan görüşmeleri “İhtiyaca yönelik” olarak kaydedin; bunlar aylık rutini etkilemez ve yerine sayılmaz.",
  fields: [
    H("Danışmanlık"),
    P("p", "Personel", { req: 1 }),
    S("kind", "Danışmanlık türü", [DN_RUT, DN_ADH]),
    Dt("date", "Tarih", { req: 1, def: today }),
    Tm("time", "Saat"),
    P("by", "Danışmanlığı yapan"),
    S("how", "Görüşme şekli", ["Yüz yüze", "Telefon", "Diğer"]),
    S("status", "Durum", ["Planlandı", "Yapıldı", "Ertelendi", "Yapılamadı"]),
    S("why", "İhtiyaç nedeni", ["Personelin talebi", "Aile / sosyal sorun", "Ekonomik sorun", "Sağlık", "Uyum sorunu", "Görev / iş", "Disiplin sonrası", "Moral / motivasyon", "Diğer"], {
      w: ["kind", [DN_ADH]],
    }),
    S("topic", "Görüşülen konular", ["Genel durum", "Aile / sosyal", "Ekonomik", "Sağlık", "Uyum", "Görev / iş", "Kariyer / eğitim", "İzin talebi", "Diğer"], { blank: 1 }),
    H("Sonuç ve takip"),
    A("summary", "Görüşme özeti (genel ifade)"),
    A("action", "Alınan karar / yapılacaklar"),
    Dt("follow", "Takip tarihi", { hint: "Yaklaştığında hatırlatma çıkar" }),
    T("ref", "Yönlendirilen birim / kişi (RDM, sağlık vb.)"),
    F("file", "Belge"),
  ],
  cols: ["p", "kind", "date", "time", "by", "status", { l: "Konu / neden", fn: (r) => [r.kind === DN_ADH ? r.why : "", r.topic].filter(Boolean).join(" · ") }, "follow"],
  flag: (r) =>
    r.status === "Planlandı" && r.date < today()
      ? "YAPILMADI"
      : r.follow && r.follow < today() && r.status !== "Yapılamadı"
        ? "TAKİP GECİKTİ"
        : "",
  v: (v, D, id) => {
    if (v.kind !== DN_ADH) v.why = "";
    if (v.follow && v.follow < v.date) return "Takip tarihi danışmanlık tarihinden önce olamaz.";
    if (v.status === "Yapıldı" && v.date > today()) return "İleri tarihli danışmanlık “Yapıldı” olamaz; durumu “Planlandı” seçin.";
    if (v.kind === DN_RUT && !DN_VOID.includes(v.status)) {
      const m = v.date.slice(0, 7),
        x = dnRut(D, v.p, m).find((r) => r.id !== id);
      if (x)
        return `Bu personelin ${mLabel(m)} aylık rutin danışmanlığı zaten kayıtlı (${trD(x.date)}, ${x.status}). Ek görüşme için türü “${DN_ADH}” seçin; aylık rutin etkilenmez.`;
    }
  },
  acts: [
    {
      l: "+ İhtiyaca yönelik",
      fn: (r, D, done) => Eng.form(Eng.M.danisma, null, done, { p: r.p, kind: DN_ADH, date: today(), status: "Yapıldı", by: r.by }),
    },
  ],
  top: (D) => {
    const m = SEL.dm || today().slice(0, 7),
      P = D.personnel.filter((p) => pAct(p, m + "-28") || D.counsel.some((r) => r.p === p.id && r.date.startsWith(m))),
      M6 = [-5, -4, -3, -2, -1, 0].map((n) => mAdd(m, n)),
      st = P.map((p) => dnState(D, p.id, m)),
      ok = st.filter((x) => x.s === "ok").length,
      pl = st.filter((x) => x.s === "plan").length,
      adh = D.counsel.filter((r) => r.kind === DN_ADH && r.date.startsWith(m) && r.status === "Yapıldı"),
      ic = { ok: "✅", plan: "📅", no: "❌" };
    return `<div class="ph"><h3>📆 Aylık rutin takibi</h3><div class="qa"><button type="button" class="ghost sm" data-dm="-1">◀</button><input type="month" id="dm" value="${m}"><button type="button" class="ghost sm" data-dm="1">▶</button></div></div>
 <div class="cards sm"><div class="card ok"><b>${ok}/${P.length}</b><span>Rutin yapılan (${esc(mLabel(m))})</span></div><div class="card"><b>${pl}</b><span>Planlanan</span></div><div class="card ${P.length - ok - pl ? "bad" : ""}"><b>${P.length - ok - pl}</b><span>Rutin yapılmayan</span></div><div class="card"><b>${adh.length}</b><span>İhtiyaca yönelik (bu ay)</span></div></div>
 <div class="panel scroll"><table class="mini dn"><thead><tr><th>Personel</th>${M6.map((x) => `<th>${esc(mLabel(x)).replace(" ", "<br>")}</th>`).join("")}<th>İhtiyaca yönelik<br>(bu ay)</th><th></th></tr></thead><tbody>${
   P.map((p) => {
     const a = D.counsel.filter((r) => r.p === p.id && r.kind === DN_ADH && r.date.startsWith(m));
     return `<tr><td>${esc(Eng.nm(D, p.id))}${pOld(p) ? ' <small class="muted">(eski)</small>' : ""}</td>${M6.map((x) => {
       const s = dnState(D, p.id, x);
       // O ay birlikte değilse (katılış öncesi / ayrılış sonrası) boş göster
       if (s.s === "no" && !pAct(p, x + "-28") && !pAct(p, x + "-01")) return '<td class="muted" title="Bu ay birlikte değil">—</td>';
       return `<td title="${s.r ? esc(trD(s.r.date) + " · " + s.r.status) : "Rutin danışmanlık yok"}">${ic[s.s]}${s.r ? `<small> ${s.r.date.slice(8, 10)}</small>` : ""}</td>`;
     }).join("")}<td>${a.length ? `${a.length} <small class="muted">(son ${trD(a.map((r) => r.date).sort().pop())})</small>` : "—"}</td><td class="act">${dnState(D, p.id, m).s === "no" ? `<button type="button" class="sm" data-dadd="${p.id}" data-k="${DN_RUT}">+ Rutin</button>` : ""}<button type="button" class="ghost sm" data-dadd="${p.id}" data-k="${DN_ADH}">+ İhtiyaca yönelik</button></td></tr>`;
   }).join("") || '<tr><td colspan="9">Personel yok.</td></tr>'
 }</tbody></table><p class="muted">✅ yapıldı · 📅 planlandı · ❌ yapılmadı. İhtiyaca yönelik görüşmeler bu çizelgede rutin yerine sayılmaz.</p></div>`;
  },
  mount: (el, D, draw) => {
    const i = $("#dm", el);
    if (!i) return;
    i.onchange = () => {
      SEL.dm = i.value || today().slice(0, 7);
      draw();
    };
    $$("[data-dm]", el).forEach((b) => (b.onclick = () => {
      SEL.dm = mAdd(SEL.dm || today().slice(0, 7), +b.dataset.dm);
      draw();
    }));
    $$("[data-dadd]", el).forEach((b) => (b.onclick = () => {
      const m = SEL.dm || today().slice(0, 7),
        k = b.dataset.k;
      Eng.form(Eng.M.danisma, null, draw, {
        p: +b.dataset.dadd,
        kind: k,
        date: k === DN_RUT && m !== today().slice(0, 7) ? (m < today().slice(0, 7) ? m + "-28" : m + "-01") : today(),
        status: k === DN_RUT && m > today().slice(0, 7) ? "Planlandı" : "Yapıldı",
      });
    }));
  },
  evs: (r, D) =>
    [
      { title: `💬 ${r.kind === DN_RUT ? "Aylık danışmanlık" : "Danışmanlık"}: ${Eng.nm(D, r.p)}`, start: r.date + (r.time ? "T" + r.time : ""), allDay: !r.time, classNames: r.status === "Planlandı" ? [] : ["done"] },
      r.follow && { title: `💬 Danışmanlık takibi: ${Eng.nm(D, r.p)}`, start: r.follow, allDay: true },
    ].filter(Boolean),
});

// ================= GÖREV & NÖBET =================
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
    S("pri", "Öncelik", PRI, { def: "Normal" }),
    S("status", "Durum", TS),
    Dt("done", "Tamamlanma tarihi"),
    A("note", "Açıklama"),
    F("file", "Ek dosya"),
  ],
  cols: ["title", "p", "due", "pri", "status"],
  flag: (r) => (late(r) ? "GECİKTİ" : ""),
  v: (v) => {
    if (v.start && v.due < v.start) return "Son teslim başlangıçtan önce olamaz.";
    if (v.status === "Tamamlandı" && !v.done) v.done = today();
    if (v.status !== "Tamamlandı") v.done = "";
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
  filter: "place",
  c: "#2a2e2d",
  fields: [
    P("p", "Nöbetçi personel", { req: 1 }),
    S("type", "Nöbet türü", ["Nöbet", "Gece nöbeti", "Hafta sonu nöbeti", "Bayram nöbeti", "Diğer"]),
    S("place", "Nöbet yeri", ["Nizamiye", "Karargâh", "Batarya", "Garaj / park alanı", "Diğer"]),
    S("att", "Yoklamaya etkisi", [DUTY_IN, DUTY_OUT], {
      hint: "Kışla içi nöbet yoklamayı etkilemez ve yoklamada görünmez. Kışla dışı nöbette personel nöbet süresince “Nöbette” olur, Hazır'dan düşer. Nöbet sonrası istirahat her iki durumda da yoklamaya işlenir.",
    }),
    Dm("s", "Başlangıç", { req: 1 }),
    Dm("e", "Bitiş", { req: 1 }),
    N("rest", "İstirahat süresi (saat)", { def: () => App.S.restH }),
    Dm("rs", "İstirahat başlangıcı", { ro: 1 }),
    Dm("re", "İstirahat bitişi", { ro: 1 }),
    A("note", "Açıklama"),
  ],
  cols: ["p", "type", "place", { l: "Yoklamaya etkisi", fn: (r) => (dutyOut(r) ? "Var (kışla dışı)" : "Yok (kışla içi)") }, "s", "e", "re"],
  v: (v, D, id) => {
    v.att ||= DUTY_IN;
    if (v.e <= v.s) return "Bitiş zamanı başlangıçtan sonra olmalı.";
    const h = v.rest === "" ? App.S.restH : v.rest;
    if (h < 0) return "İstirahat süresi negatif olamaz.";
    v.rest = h;
    v.rs = v.e;
    v.re = new Date(Date.parse(v.e + ":00Z") + h * 36e5)
      .toISOString()
      .slice(0, 16);
    const c = D.duty.find(
      (x) => x.id !== id && x.p === v.p && x.s < v.re && v.s < x.re,
    );
    if (c)
      return `Çakışan nöbet/istirahat kaydı var (${trD(c.s)}).`;
  },
  top: (D) => {
    const per = SEL.np || "ay",
      t = today(),
      L = D.duty.filter((r) =>
        per === "ay"
          ? r.s.startsWith(t.slice(0, 7))
          : per === "yil"
            ? r.s.startsWith(t.slice(0, 4))
            : true,
      ),
      PL = [...new Set(L.map((r) => r.place || "—"))],
      rows = D.personnel
        .filter((p) => !pOld(p) || L.some((r) => r.p === p.id))
        .map((p) => {
          const X = L.filter((r) => r.p === p.id);
          return {
            p,
            n: X.length,
            h: X.reduce((s, r) => s + (Date.parse(r.e) - Date.parse(r.s)) / 36e5, 0),
            by: PL.map((pl) => X.filter((r) => (r.place || "—") === pl).length),
            last: D.duty.filter((r) => r.p === p.id).map((r) => r.s).sort().pop(),
          };
        })
        .sort((a, b) => b.n - a.n),
      now = nowT(),
      onD = D.duty.filter((r) => r.s <= now && r.e > now),
      rest = D.duty.filter((r) => r.rs <= now && r.re > now);
    return `<div class="g2"><div class="panel"><h3>Şu an</h3><div class="kv"><b>🛡️ Nöbette</b><span>${esc(onD.map((r) => `${Eng.nm(D, r.p)} (${r.place || r.type})`).join(", ") || "—")}</span></div><div class="kv"><b>😴 İstirahatte</b><span>${esc(rest.map((r) => `${Eng.nm(D, r.p)} (→ ${trD(r.re)})`).join(", ") || "—")}</span></div></div>
 <div class="panel"><h3>Nöbet yerine göre</h3><div class="chips">${PL.map((pl) => `<span class="pill">${esc(pl)}: <b>${L.filter((r) => (r.place || "—") === pl).length}</b></span>`).join("") || "Kayıt yok."}</div></div></div>
 <div class="panel"><div class="ph"><h3>Kim kaç nöbet tuttu?</h3><select id="np"><option value="ay"${per === "ay" ? " selected" : ""}>Bu ay</option><option value="yil"${per === "yil" ? " selected" : ""}>Bu yıl</option><option value="tum"${per === "tum" ? " selected" : ""}>Tümü</option></select></div>
 <div class="scroll"><table class="mini"><thead><tr><th>Personel</th><th>Nöbet sayısı</th><th>Toplam saat</th>${PL.map((p) => `<th>${esc(p)}</th>`).join("")}<th>Son nöbet</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(Eng.nm(D, r.p.id))}${pOld(r.p) ? ' <small class="muted">(eski)</small>' : ""}</td><td><b>${r.n}</b></td><td>${Math.round(r.h)}</td>${r.by.map((x) => `<td>${x}</td>`).join("")}<td>${trD(r.last) || "—"}</td></tr>`).join("") || '<tr><td colspan="9">Personel yok.</td></tr>'}</tbody></table></div><canvas id="ncv" height="60"></canvas></div>`;
  },
  mount: (el, D, draw) => {
    const s = $("#np");
    if (!s) return;
    s.onchange = () => {
      SEL.np = s.value;
      draw();
    };
    const per = SEL.np || "ay",
      t = today(),
      L = D.duty.filter((r) =>
        per === "ay" ? r.s.startsWith(t.slice(0, 7)) : per === "yil" ? r.s.startsWith(t.slice(0, 4)) : true,
      ),
      P = D.personnel.filter((p) => L.some((r) => r.p === p.id));
    Eng.chart("ncv", {
      type: "bar",
      data: {
        labels: P.map((p) => p.name),
        datasets: [{ label: "Nöbet sayısı", data: P.map((p) => L.filter((r) => r.p === p.id).length), backgroundColor: "#4b5d3a" }],
      },
      options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { precision: 0 } } } },
    });
  },
  ev: (r, D) => ({
    title: "Nöbet: " + Eng.nm(D, r.p) + (r.place ? " (" + r.place + ")" : ""),
    start: r.s,
    end: r.e,
  }),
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
    Tm("time", "Saat"),
    PM("ppl", "Katılımcılar"),
    T("topic", "Konu"),
    A("decisions", "Alınan kararlar"),
    A("todos", "Yapılacak işler"),
    T("owners", "Sorumlu kişiler"),
    A("results", "Sonuçlar"),
    F("file", "Ek belge"),
  ],
  cols: ["name", "date", "time", "topic", "ppl"],
  acts: [
    {
      l: "Paylaş",
      fn: (r) => {
        const t = `${r.name} (${trD(r.date)}${r.time ? " " + r.time : ""})\nKonu: ${r.topic || ""}\nKararlar: ${r.decisions || ""}`;
        navigator.share
          ? navigator.share({ title: r.name, text: t }).catch(() => {})
          : navigator.clipboard
              .writeText(t)
              .then(() =>
                alert("Panoya kopyalandı. Paylaşmadan önce hassas bilgi olmadığından emin olun."),
              );
      },
    },
  ],
  ev: (r) => ({ title: "Toplantı: " + r.name, start: r.date + (r.time ? "T" + r.time : "") }),
});

Eng.def({
  id: "tarih",
  store: "dates",
  title: "Önemli Tarihler",
  icon: "⭐",
  g: "Görev & Nöbet",
  rt: 1,
  pk: "p",
  dk: "date",
  sort: "date",
  filter: "cat",
  c: "#b0558c",
  fields: [
    T("title", "Başlık", { req: 1 }),
    S("cat", "Tür", ["Doğum günü", "Evlilik yıldönümü", "Resmî tatil", "Bayram", "Anma günü", "Özel gün", "Diğer"], { blank: 1 }),
    P("p", "İlgili personel"),
    Dt("date", "Tarih", { req: 1, hint: "Geçmiş bir yıl da girilebilir (ör. doğum tarihi)" }),
    S("rep", "Tekrar", ["Her yıl", "Tek seferlik"]),
    A("note", "Not"),
  ],
  cols: [
    "title",
    "cat",
    "date",
    "rep",
    { l: "Sonraki tarih", fn: (r) => trD(nextOcc(r.date, r.rep || "Her yıl", today())) },
    {
      l: "Kalan gün",
      fn: (r) => {
        const n = nextOcc(r.date, r.rep || "Her yıl", today());
        return n ? (n === today() ? "Bugün" : dayDiff(today(), n) + " gün") : "Geçti";
      },
    },
  ],
  evs: (r, D, from, to) =>
    occ(r.date, r.rep || "Her yıl", from, to).map((d) => {
      const n = +d.slice(0, 4) - +r.date.slice(0, 4);
      return {
        title: (r.cat === "Doğum günü" ? "🎂 " : "⭐ ") + r.title + (n > 0 && (r.rep || "Her yıl") === "Her yıl" ? r.cat === "Doğum günü" ? ` (${n} yaş)` : ` (${n}. yıl)` : ""),
        start: d,
        allDay: true,
      };
    }),
});

// ================= AJANDA =================
Eng.def({
  id: "ajanda",
  store: "agenda",
  title: "Ajanda / Notlar",
  icon: "🗒️",
  g: "Genel",
  rt: 1,
  dk: "date",
  sort: "date",
  filter: "cat",
  c: "#3b6ea5",
  fields: [
    T("title", "Başlık", { req: 1 }),
    Dt("date", "Tarih", { req: 1, def: today }),
    Tm("ts", "Başlangıç saati", { hint: "Boş bırakılırsa tüm gün" }),
    Tm("te", "Bitiş saati"),
    S("cat", "Tür", ["Not", "Randevu", "Görüşme", "Toplantı", "Hatırlatma", "Kişisel", "Diğer"]),
    S("rep", "Tekrar", ["Tekrar yok", "Her gün", "Her hafta", "Her ay", "Her yıl"]),
    Dt("until", "Tekrar bitişi", { w: ["rep", ["Her gün", "Her hafta", "Her ay", "Her yıl"]], hint: "Boş = süresiz" }),
    T("loc", "Yer"),
    S("color", "Renk", Object.keys(COL)),
    S("st", "Durum", ["Yapılacak", "Tamamlandı"]),
    A("note", "Not / açıklama", { wide: 1 }),
    F("file", "Ek dosya"),
  ],
  cols: [
    "title",
    "date",
    { l: "Saat", fn: (r) => (r.ts ? r.ts + (r.te ? "–" + r.te : "") : "Tüm gün") },
    "cat",
    "rep",
    "st",
  ],
  flag: (r) =>
    r.st !== "Tamamlandı" && (!r.rep || r.rep === "Tekrar yok") && r.date < today()
      ? "GEÇTİ"
      : "",
  v: (v) => {
    if (v.ts && v.te && v.te <= v.ts) return "Bitiş saati başlangıç saatinden sonra olmalı.";
    if (!v.ts) v.te = "";
    if (v.until && v.until < v.date) return "Tekrar bitişi başlangıç tarihinden önce olamaz.";
  },
  acts: [
    {
      l: "✓ Tamamlandı",
      fn: async (r, D, done) => {
        await DB.put("agenda", { ...r, st: r.st === "Tamamlandı" ? "Yapılacak" : "Tamamlandı" });
        done();
        App.badge();
      },
    },
  ],
  evs: (r, D, from, to) =>
    occ(r.date, r.rep, from, to, r.until).map((d) => ({
      title: (r.st === "Tamamlandı" ? "✓ " : "") + r.title,
      start: d + (r.ts ? "T" + r.ts : ""),
      end: r.ts && r.te ? d + "T" + r.te : undefined,
      allDay: !r.ts,
      color: COL[r.color] || "#3b6ea5",
      classNames: r.st === "Tamamlandı" ? ["done"] : [],
    })),
});

// ================= MALZEME & ARAÇ =================
Eng.def({
  id: "malzeme",
  store: "items",
  title: "Malzemeler",
  icon: "📦",
  g: "Malzeme & Araç",
  rt: 1,
  sort: "name",
  filter: "cat",
  fields: [
    T("name", "Malzeme adı", { req: 1 }),
    S("cat", "Kategori", [], { blank: 1, hint: "Listeden “➕ Yeni seçenek ekle…” ile kendi kategorilerinizi oluşturun" }),
    T("code", "Malzeme kodu", { req: 1 }),
    N("total", "Toplam miktar", { req: 1 }),
    T("unitT", "Birim (adet, takım, kutu…)"),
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
        [
          ...D.assign
            .filter((a) => a.item === r.id && a.st === "Zimmette")
            .map((a) => Eng.nm(D, a.p) + " ×" + a.qty),
          ...D.handover
            .filter((h) => h.item === r.id && HO_OUT(h) > 0)
            .map((h) => "📤 " + h.to + " ×" + HO_OUT(h)),
        ].join(", "),
    },
    "loc",
    "status",
  ],
  v: (v, D, id) => {
    if (D.items.some((x) => x.code === v.code && x.id !== id))
      return "Bu malzeme kodu zaten kayıtlı.";
    if (!(v.total >= 0)) return "Toplam miktar negatif olamaz.";
    if (id && v.total < outQ(D, id))
      return `Toplam miktar zimmette/dışarıda olan miktardan (${outQ(D, id)}) az olamaz.`;
  },
  top: (D) => {
    const c = {};
    D.items.forEach((r) => (c[r.cat || "Kategorisiz"] = (c[r.cat || "Kategorisiz"] || 0) + (+r.total || 0)));
    return `<div class="panel"><h3>Kategoriye göre toplam miktar</h3><div class="chips">${Object.entries(c).map(([k, v]) => `<span class="pill">${esc(k)}: <b>${v}</b></span>`).join("") || "Kayıt yok."}</div></div>`;
  },
  acts: [
    {
      l: "Hareketler",
      fn: (r, D) =>
        App.view(
          `<h3>${esc(r.name)} — hareket geçmişi</h3>${
            [
              ...D.assign
                .filter((a) => a.item === r.id)
                .map((a) => [a.date, `🤝 Zimmet: ${Eng.nm(D, a.p)} · ${a.qty} adet · ${a.st}${a.ret ? " (iade " + trD(a.ret) + ")" : ""}`]),
              ...D.handover
                .filter((h) => h.item === r.id)
                .map((h) => [h.at || "", `📤 Dışarı: ${h.to}${h.toUnit ? " (" + h.toUnit + ")" : ""} · ${h.qty} adet · ${h.st}${h.rq ? " · iade " + h.rq : ""}`]),
            ]
              .sort((a, b) => b[0].localeCompare(a[0]))
              .map(([d, x]) => `<div class="kv"><b>${trD(d)}</b><span>${esc(x)}</span></div>`)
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
    A("note", "Açıklama"),
  ],
  cols: ["item", "p", "date", "qty", "giver", "ret", "st"],
  v: (v, D, id) => {
    if (!(v.qty > 0)) return "Miktar 0’dan büyük olmalı.";
    const it = D.items.find((x) => x.id === v.item);
    if (!it) return "Malzeme bulunamadı.";
    const av = it.total - outA(D, v.item, id) - outH(D, v.item);
    if (v.st === "Zimmette" && v.qty > av)
      return `Yeterli miktar yok (kullanılabilir: ${av}).`;
    if (v.st === "İade edildi" && !v.ret) v.ret = today();
    if (v.ret && v.ret < v.date) return "İade tarihi teslim tarihinden önce olamaz.";
  },
});

Eng.def({
  id: "teslim",
  store: "handover",
  title: "Dışarıya Verilen Malzemeler",
  icon: "📤",
  g: "Malzeme & Araç",
  rt: 1,
  pk: "giver",
  dk: "at",
  sort: "at",
  filter: "st",
  c: "#7a5a2a",
  notice: "Başka birlik, kurum veya kişilere geçici/sürekli verilen malzemeleri buradan takip edin. Dışarıdaki miktar stoktan otomatik düşülür.",
  fields: [
    H("Teslim bilgileri"),
    R("item", "Malzeme", "items", "name", { req: 1 }),
    N("qty", "Adet", { req: 1, def: 1 }),
    P("giver", "Teslim eden (bizden)", { req: 1 }),
    T("to", "Teslim alan kişi", { req: 1 }),
    T("toUnit", "Teslim alanın birliği / kurumu"),
    Tel("toPhone", "Teslim alanın telefonu"),
    Dm("at", "Teslim tarihi ve saati", { req: 1, def: nowT }),
    S("purpose", "Teslim amacı", ["Geçici kullanım", "Ödünç", "Onarım / bakım", "Tatbikat / eğitim", "Devir", "Diğer"]),
    S("cond", "Teslimdeki durumu", ["Sağlam", "Kusurlu", "Hasarlı"]),
    Dt("due", "Planlanan iade tarihi"),
    T("doc", "Tutanak / belge no"),
    H("İade bilgileri"),
    S("st", "Durum", ["Teslim edildi", "Kısmen iade edildi", "İade edildi", "Kayıp", "Hasarlı iade", "Devredildi"]),
    N("rq", "İade edilen adet", { def: 0 }),
    Dm("rat", "İade tarihi ve saati"),
    P("rby", "İade alan (bizden)"),
    S("rcond", "İadedeki durumu", ["Sağlam", "Kusurlu", "Hasarlı", "Eksik parça"], { blank: 1 }),
    A("note", "Açıklama"),
    F("file", "Tutanak / fotoğraf"),
  ],
  cols: [
    "item",
    "qty",
    { l: "Dışarıda", fn: (r) => HO_OUT(r) },
    "to",
    "toUnit",
    "at",
    "due",
    "st",
  ],
  flag: (r) => (HO_OUT(r) > 0 && r.due && r.due < today() ? "İADE GECİKTİ" : ""),
  v: (v, D, id) => {
    v.qty = +v.qty || 0;
    v.rq = +v.rq || 0;
    if (!(v.qty > 0)) return "Adet 0’dan büyük olmalı.";
    if (v.rq < 0 || v.rq > v.qty) return "İade edilen adet 0 ile teslim edilen adet arasında olmalı.";
    if (v.st === "İade edildi") {
      v.rq = v.qty;
      v.rat ||= nowT();
    } else if (v.rq === v.qty && ["Teslim edildi", "Kısmen iade edildi"].includes(v.st)) {
      v.st = "İade edildi";
      v.rat ||= nowT();
    } else if (v.rq > 0 && v.st === "Teslim edildi") v.st = "Kısmen iade edildi";
    if (v.due && v.due < v.at.slice(0, 10)) return "Planlanan iade tarihi teslim tarihinden önce olamaz.";
    if (v.rat && v.rat < v.at) return "İade zamanı teslim zamanından önce olamaz.";
    const it = D.items.find((x) => x.id === v.item);
    if (!it) return "Malzeme bulunamadı.";
    const av = it.total - outA(D, v.item) - outH(D, v.item, id);
    if (HO_OUT(v) > av) return `Yeterli miktar yok (kullanılabilir: ${av}).`;
  },
  top: (D) => {
    const O = D.handover.filter((h) => HO_OUT(h) > 0),
      L = O.filter((h) => h.due && h.due < today());
    return `<div class="cards sm"><div class="card"><b>${O.length}</b><span>Açık teslim</span></div><div class="card"><b>${O.reduce((s, h) => s + HO_OUT(h), 0)}</b><span>Dışarıdaki toplam adet</span></div><div class="card ${L.length ? "bad" : ""}"><b>${L.length}</b><span>İadesi geciken</span></div><div class="card"><b>${D.handover.filter((h) => h.st === "İade edildi").length}</b><span>Tamamlanan</span></div></div>`;
  },
  acts: [
    {
      l: "Tutanak",
      fn: (r, D) => {
        const M = Eng.M.teslim;
        Eng.print(
          "Malzeme Teslim Tutanağı",
          Eng.detail(M, r, D) +
            `<div class="sig"><div>Teslim eden<br>${esc(Eng.nm(D, r.giver))}</div><div>Teslim alan<br>${esc(r.to)}${r.toUnit ? "<br>" + esc(r.toUnit) : ""}</div></div>`,
          r.doc ? "Belge no: " + r.doc : "",
        );
      },
    },
  ],
  ev: (r, D) =>
    r.due && HO_OUT(r) > 0 && {
      title: "İade: " + (D.items.find((x) => x.id === r.item)?.name || "?") + " ← " + r.to,
      start: r.due,
    },
});

// Dışarıdan alınan (emanet / ödünç) malzemeler — kendi stoğumuza eklenmez
const IN_OUT = (r) =>
  ["İade edildi", "Devralındı", "Kayıp"].includes(r.st) ? 0 : Math.max(0, (+r.qty || 0) - (+r.rq || 0));
Eng.def({
  id: "alinan",
  store: "intake",
  title: "Dışarıdan Alınan Malzemeler",
  icon: "📥",
  g: "Malzeme & Araç",
  rt: 1,
  pk: "recv",
  dk: "name",
  sort: "at",
  filter: "st",
  c: "#2a6a7a",
  notice: "Başka birlik, kurum veya kişilerden geçici/ödünç alınan malzemeleri buradan takip edin. Bu malzemeler kendi stoğunuza eklenmez; iade tarihi yaklaşınca hatırlatma çıkar.",
  fields: [
    H("Alınan malzeme"),
    T("name", "Malzeme adı", { req: 1 }),
    S("cat", "Kategori", []),
    T("serial", "Seri / envanter no"),
    N("qty", "Adet", { req: 1, def: 1 }),
    T("from", "Teslim eden kişi", { req: 1 }),
    T("fromUnit", "Teslim edenin birliği / kurumu", { req: 1 }),
    Tel("fromPhone", "Teslim edenin telefonu"),
    P("recv", "Teslim alan (bizden)", { req: 1 }),
    P("resp", "Sorumlu personel (kullanan)"),
    Dm("at", "Alış tarihi ve saati", { req: 1, def: nowT }),
    S("purpose", "Alış amacı", ["Geçici kullanım", "Ödünç", "Tatbikat / eğitim", "Onarım / bakım için", "Devir", "Diğer"]),
    S("cond", "Alındığındaki durumu", ["Sağlam", "Kusurlu", "Hasarlı"]),
    Dt("due", "Planlanan iade tarihi"),
    T("doc", "Tutanak / belge no"),
    H("İade bilgileri"),
    S("st", "Durum", ["Bizde", "Kısmen iade edildi", "İade edildi", "Devralındı", "Kayıp"]),
    N("rq", "İade edilen adet", { def: 0 }),
    Dm("rat", "İade tarihi ve saati"),
    P("rby", "İade eden (bizden)"),
    T("rto", "İade edilen kişi"),
    S("rcond", "İadedeki durumu", ["Sağlam", "Kusurlu", "Hasarlı", "Eksik parça"], { blank: 1 }),
    A("note", "Açıklama"),
    F("file", "Tutanak / fotoğraf"),
  ],
  cols: [
    "name",
    "qty",
    { l: "Bizde", fn: (r) => IN_OUT(r) },
    "fromUnit",
    "recv",
    "at",
    "due",
    "st",
  ],
  flag: (r) => (IN_OUT(r) > 0 && r.due && r.due < today() ? "İADE GECİKTİ" : ""),
  v: (v) => {
    v.qty = +v.qty || 0;
    v.rq = +v.rq || 0;
    if (!(v.qty > 0)) return "Adet 0’dan büyük olmalı.";
    if (v.rq < 0 || v.rq > v.qty) return "İade edilen adet 0 ile alınan adet arasında olmalı.";
    if (v.st === "İade edildi") {
      v.rq = v.qty;
      v.rat ||= nowT();
    } else if (v.rq === v.qty && ["Bizde", "Kısmen iade edildi"].includes(v.st)) {
      v.st = "İade edildi";
      v.rat ||= nowT();
    } else if (v.rq > 0 && v.st === "Bizde") v.st = "Kısmen iade edildi";
    if (v.due && v.due < v.at.slice(0, 10)) return "Planlanan iade tarihi alış tarihinden önce olamaz.";
    if (v.rat && v.rat < v.at) return "İade zamanı alış zamanından önce olamaz.";
  },
  top: (D) => {
    const O = D.intake.filter((h) => IN_OUT(h) > 0),
      L = O.filter((h) => h.due && h.due < today()),
      U = {};
    O.forEach((h) => (U[h.fromUnit || "—"] = (U[h.fromUnit || "—"] || 0) + IN_OUT(h)));
    return `<div class="cards sm"><div class="card"><b>${O.length}</b><span>Bizdeki emanet kaydı</span></div><div class="card"><b>${O.reduce((s, h) => s + IN_OUT(h), 0)}</b><span>Bizdeki toplam adet</span></div><div class="card ${L.length ? "bad" : ""}"><b>${L.length}</b><span>İadesi geciken</span></div><div class="card"><b>${D.intake.filter((h) => h.st === "İade edildi").length}</b><span>İade edilen</span></div></div>${
      Object.keys(U).length
        ? `<p class="muted">Kurum bazında bizdeki adet: ${Object.entries(U)
            .map(([k, n]) => `<span class="pill">${esc(k)}: ${n}</span>`)
            .join(" ")}</p>`
        : ""
    }`;
  },
  acts: [
    {
      l: "Tutanak",
      fn: (r, D) => {
        const M = Eng.M.alinan;
        Eng.print(
          "Malzeme Teslim Alma Tutanağı",
          Eng.detail(M, r, D) +
            `<div class="sig"><div>Teslim eden<br>${esc(r.from)}${r.fromUnit ? "<br>" + esc(r.fromUnit) : ""}</div><div>Teslim alan<br>${esc(Eng.nm(D, r.recv))}</div></div>`,
          r.doc ? "Belge no: " + r.doc : "",
        );
      },
    },
  ],
  ev: (r) =>
    r.due && IN_OUT(r) > 0 && {
      title: "İade edilecek: " + r.name + " → " + (r.fromUnit || r.from),
      start: r.due,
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
    N("year", "Model yılı"),
    P("driver", "Sorumlu sürücü"),
    S("status", "Genel durum", ["Hizmette", "Bakımda", "Arızalı"]),
    N("km", "Kilometre"),
    Dt("lm", "Son bakım"),
    Dt("nm", "Sonraki bakım"),
    Dt("clean", "Son temizlik kontrolü"),
    Dt("ins", "Sigorta / muayene bitişi"),
    A("note", "Açıklama"),
  ],
  cols: ["name", "code", "status", "lm", "nm", "clean"],
  flag: (r) =>
    r.nm && r.nm <= addD(today(), App.S.warnDays) ? "BAKIM YAKLAŞTI" : "",
  v: (v, D, id) =>
    D.vehicles.some((x) => x.code === v.code && x.id !== id) &&
    "Bu araç plakası zaten kayıtlı.",
  more: (r, D) => {
    const L = D.maint.filter((m) => m.veh === r.id).sort((a, b) => b.date.localeCompare(a.date)),
      F2 = D.faults.filter((m) => m.veh === r.id).sort((a, b) => b.date.localeCompare(a.date));
    return `<h4>🔧 Bakım geçmişi (${L.length})</h4>${L.slice(0, 8).map((m) => `<div class="kv"><b>${trD(m.date)}</b><span>${esc([m.type, m.desc].filter(Boolean).join(" · "))}</span></div>`).join("")}<h4>⚠️ Arızalar (${F2.length})</h4>${F2.slice(0, 8).map((m) => `<div class="kv"><b>${trD(m.date)}</b><span>${esc([m.cat, m.status, m.req].filter(Boolean).join(" · "))}</span></div>`).join("")}`;
  },
  ev: (r) => r.nm && { title: "Bakım: " + r.name, start: r.nm },
});

const MPER = {
  "Günlük Bakım": (d) => addD(d, 1),
  "Haftalık Bakım": (d) => addD(d, 7),
  "Aylık Bakım": (d) => addM(d, 1),
  "3 Aylık Bakım": (d) => addM(d, 3),
  "6 Aylık Bakım": (d) => addM(d, 6),
  "Yıllık Bakım": (d) => addM(d, 12),
};
Eng.def({
  id: "bakim",
  store: "maint",
  title: "Bakım Geçmişi",
  icon: "🔧",
  g: "Malzeme & Araç",
  rt: 1,
  dk: "date",
  sort: "date",
  filter: "type",
  fields: [
    R("veh", "Araç", "vehicles", "name", { req: 1 }),
    Dt("date", "Bakım tarihi", { req: 1, def: today }),
    S("type", "Bakım türü", Object.keys(MPER)),
    P("by", "Bakımı yapan / sorumlu"),
    N("km", "Kilometre / çalışma saati"),
    A("desc", "Yapılan işlemler"),
    Dt("nx", "Sonraki bakım (otomatik)", { ro: 1 }),
    F("file", "Belge / fotoğraf"),
  ],
  cols: ["veh", "date", "type", "by", "desc", "nx"],
  v: (v) => {
    v.nx = MPER[v.type] ? MPER[v.type](v.date) : "";
  },
  after: async (v, D) => {
    const c = D.vehicles.find((x) => x.id === v.veh);
    if (!c) return;
    const u = { ...c };
    if (!u.lm || u.lm < v.date) u.lm = v.date;
    if (v.nx) u.nm = !u.nm || u.nm <= v.date ? v.nx : u.nm < v.nx ? u.nm : v.nx;
    if (v.km && (!u.km || u.km < v.km)) u.km = v.km;
    await DB.put("vehicles", u, 0, 1);
  },
});

const reqNo = (D) => {
  const y = today().slice(0, 4),
    n = Math.max(
      0,
      ...D.requests
        .map((r) => String(r.no || "").match(new RegExp(`^İİ-${y}-(\\d+)$`)))
        .filter(Boolean)
        .map((m) => +m[1]),
    );
  return `İİ-${y}-${String(n + 1).padStart(3, "0")}`;
};
const FDONE = (r) => r.status === "Tamamlandı";
let RQOLD = "";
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
    R("veh", "Araç", "vehicles", "name"),
    T("eq", "Arızalı ekipman / malzeme (araç dışı ise)"),
    Cb("req", "İş isteği no", (D) => D.requests.map((r) => ({ v: r.no, l: `${r.title} (${r.status || ""})` })), {
      hint: "Listeden seçin veya yazın. Yeni numara yazarsanız iş isteği otomatik açılır.",
    }),
    Dt("date", "Arıza tarihi", { req: 1, def: today }),
    S("cat", "Arıza kategorisi", ["Motor", "Elektrik", "Mekanik", "Lastik", "Kaporta", "Hidrolik", "Diğer"], { blank: 1 }),
    A("desc", "Açıklama"),
    S("status", "İşlem durumu", ["Açık", "İşlemde", "Parça bekliyor", "Tamamlandı"]),
    Dt("done", "Tamamlanma tarihi"),
    F("file", "Belge / fotoğraf"),
  ],
  cols: [
    { l: "Araç / ekipman", fn: (r, D) => [D.vehicles.find((x) => x.id === r.veh)?.name, r.eq].filter(Boolean).join(" · ") },
    "date",
    "cat",
    "req",
    { l: "İş isteği durumu", fn: (r, D) => (r.req ? D.requests.find((x) => x.no === r.req)?.status || "—" : "") },
    "status",
    "done",
  ],
  v: (v) => {
    if (!v.veh && !v.eq) return "Araç seçin veya arızalı ekipmanı yazın.";
    v.req = (v.req || "").trim();
    if (FDONE(v) && !v.done) v.done = today();
    if (!FDONE(v)) v.done = "";
  },
  // İş isteği ile koordinasyon
  after: async (v, D) => {
    if (!v.req) return;
    let q = D.requests.find((x) => x.no === v.req);
    const what = [D.vehicles.find((x) => x.id === v.veh)?.name, v.eq].filter(Boolean).join(" · ");
    if (!q) {
      await DB.put("requests", {
        no: v.req,
        title: "Arıza: " + what,
        date: v.date,
        p: "",
        desc: v.desc || "",
        pri: "Normal",
        status: FDONE(v) ? "Tamamlandı" : "Bekliyor",
        done: FDONE(v) ? v.done : "",
      });
      return;
    }
    const L = D.faults.filter((x) => x.req === v.req);
    let st = q.status;
    if (L.length && L.every(FDONE)) st = "Tamamlandı";
    else if (L.some((x) => !FDONE(x) && x.status !== "Açık") && st === "Bekliyor") st = "İşlemde";
    else if (st === "Tamamlandı" && L.some((x) => !FDONE(x))) st = "İşlemde";
    if (st !== q.status)
      await DB.put("requests", { ...q, status: st, done: st === "Tamamlandı" ? q.done || today() : "" }, "Bağlı arıza kaydına göre güncellendi");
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
    T("no", "İş isteği no", { req: 1, def: reqNo, hint: "Otomatik verilir, değiştirilebilir" }),
    T("title", "Talep başlığı", { req: 1 }),
    Dt("date", "Talep tarihi", { req: 1, def: today }),
    P("p", "Talep eden"),
    T("to", "İletilen birim / atölye"),
    A("desc", "Açıklama"),
    S("pri", "Öncelik", PRI, { def: "Normal" }),
    S("status", "Durum", ["Bekliyor", "İşlemde", "Tamamlandı"]),
    Dt("done", "Tamamlanma tarihi"),
    F("file", "Fotoğraf / belge"),
  ],
  cols: [
    "no",
    "title",
    "date",
    "p",
    "pri",
    "status",
    {
      l: "Bağlı arıza (açık/toplam)",
      fn: (r, D) => {
        const L = D.faults.filter((x) => x.req && x.req === r.no);
        return L.length ? L.filter((x) => !FDONE(x)).length + "/" + L.length : "";
      },
    },
  ],
  v: (v, D, id) => {
    v.no = v.no.trim();
    if (D.requests.some((x) => x.no === v.no && x.id !== id)) return "Bu iş isteği numarası zaten kayıtlı.";
    if (v.status === "Tamamlandı" && !v.done) v.done = today();
    if (v.status !== "Tamamlandı") v.done = "";
    const o = D.requests.find((x) => x.id === id);
    RQOLD = o && o.no !== v.no ? o.no : "";
  },
  // Numara değiştiyse bağlı arıza kayıtlarını da güncelle
  after: async (v, D) => {
    if (!RQOLD) return;
    for (const x of D.faults.filter((x) => x.req === RQOLD))
      await DB.put("faults", { ...x, req: v.no }, 0, 1);
    RQOLD = "";
  },
  more: (r, D) => {
    const L = D.faults.filter((x) => x.req && x.req === r.no);
    return `<h4>⚠️ Bağlı arıza kayıtları (${L.length})</h4>${L.map((x) => `<div class="kv"><b>${trD(x.date)}</b><span>${esc([D.vehicles.find((v) => v.id === x.veh)?.name, x.eq, x.cat, x.status].filter(Boolean).join(" · "))}</span></div>`).join("") || '<p class="muted">Bağlı arıza yok.</p>'}`;
  },
  acts: [
    {
      l: "+ Arıza kaydı",
      fn: (r, D, done) => Eng.form(Eng.M.ariza, null, done, { req: r.no, date: today(), desc: r.desc }),
    },
  ],
});

// ================= DENETLEME & BELGE =================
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
              return `<div class="kv"><b>${trD(x.date)}</b><span>${esc(x.name)}: ${a.length} eksiklik, ${a.filter((y) => !done(y.status)).length} açık</span></div>`;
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
    S("cat", "Kategori", ["Genel", "Personel", "Araç", "Denetleme", "Eğitim", "Diğer"]),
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
          '<pre style="white-space:pre-wrap;font:14px sans-serif">' + esc(r.body) + "</pre>",
        ),
    },
  ],
});

// Duyuru alıcıları: seçili personel + elle yazılan numaralar
const annTo = (r, D) => {
  const L = (r.to || [])
    .map((id) => D.personnel.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => ({ n: Eng.nm(D, p.id), ph: p.phone || "" }));
  String(r.phones || "")
    .split(/\n|,|;/)
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((s) => {
      const m = s.match(/[+\d][\d\s()-]{6,}/);
      L.push({ n: m ? s.replace(m[0], "").replace(/[-–:]/g, " ").trim() || m[0].trim() : s, ph: m ? m[0] : "" });
    });
  return L;
};
const annText = (r) =>
  `📢 *${r.title}*\n${r.text || ""}\n\n${trD(r.date)}${App.S.unit ? " – " + App.S.unit : ""}`;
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
    PM("to", "WhatsApp ile gönderilecek personel", { hint: "Personel kartındaki cep telefonu kullanılır" }),
    A("phones", "Ek telefon numaraları", { hint: "Her satıra bir numara; isterseniz yanına isim: 0532 111 22 33 Ahmet" }),
  ],
  cols: [
    "title",
    "date",
    "until",
    { l: "Durum", fn: (r) => r.ar },
    { l: "Alıcı", fn: (r, D) => annTo(r, D).length || "" },
  ],
  calc: (r) => ({ ar: r.until && r.until < today() ? "Arşiv" : "Aktif" }),
  v: (v) =>
    v.until &&
    v.until < v.date &&
    "Son geçerlilik tarihi duyuru tarihinden önce olamaz.",
  acts: [
    {
      l: "💬 WhatsApp",
      fn: (r, D) => {
        const L = annTo(r, D),
          d = App.view(
            `<h3>💬 WhatsApp ile gönder</h3><label><span>Mesaj (düzenleyebilirsiniz)</span><textarea id="wtx" rows="6">${esc(annText(r))}</textarea></label>
 <div class="qa"><a class="btn wa" id="wall" target="_blank" rel="noopener" href="#">WhatsApp'ta aç (kişi / grup seç)</a><button type="button" class="ghost" id="wcp">Mesajı kopyala</button></div>
 <h4>Alıcılar (${L.length})</h4><p class="muted">Tarayıcılar aynı anda birden çok pencere açmaya izin vermediği için her kişiye ayrı ayrı “Gönder” düğmesiyle gönderilir. Gönderilenler işaretlenir.</p>
 <div class="list">${L.map((x, i) => `<div class="li"><span>${esc(x.n || x.ph)} <small>${esc(x.ph || "telefon yok")}</small></span>${x.ph ? `<a class="btn wa sm" target="_blank" rel="noopener" data-w="${i}" href="#">Gönder</a>` : ""}</div>`).join("") || '<p class="muted">Duyuruda alıcı seçilmemiş. Düzenle’den personel seçin veya numara ekleyin.</p>'}</div>`,
            "",
            "wide",
          );
        const tx = () => $("#wtx", d).value;
        $("#wall", d).onclick = (e) => {
          e.preventDefault();
          window.open("https://wa.me/?text=" + encodeURIComponent(tx()), "_blank");
        };
        $("#wcp", d).onclick = () =>
          navigator.clipboard?.writeText(tx()).then(() => ($("#wcp", d).textContent = "✓ Kopyalandı"));
        $$("[data-w]", d).forEach((a) => {
          a.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.open(waLink(L[a.dataset.w].ph, tx()), "_blank");
            a.textContent = "✓ Gönderildi";
            a.classList.add("ok");
          };
        });
      },
    },
  ],
});

// ================= ATIŞ EĞİTİMİ =================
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
    S("type", "Eğitim türü", ["Eğitim atışı", "Tatbikat", "Değerlendirme", "Diğer"]),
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
    if ([v.cnt, v.ok, v.fail, v.redo].some((x) => x < 0)) return "Adetler negatif olamaz.";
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
      .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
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
            `<div>${trD(r.date)} · ${esc(r.code)} · ${esc(r.mt)}: ${r.val} ${esc(r.unit)} — ${esc(r.res)} / ${esc(r.ver)}</div>`,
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
          labels: L.map((r) => trD(r.date)),
          datasets: [
            { label: "Ölçüm", data: L.map((r) => r.val), borderColor: "#c9a227" },
            { label: "Alt sınır", data: L.map((r) => r.lo), borderDash: [4, 4], borderColor: "#8a2f2f" },
            { label: "Üst sınır", data: L.map((r) => r.hi), borderDash: [4, 4], borderColor: "#8a2f2f" },
          ],
        },
      });
    };
    s.onchange = go;
    go();
  },
  ev: (r) => ({ title: "Namlu ölçümü: " + r.code, start: r.date }),
});
