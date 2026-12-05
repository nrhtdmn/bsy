const b2d = (b) =>
  new Promise((r) => {
    const f = new FileReader();
    f.onload = () => r(f.result);
    f.readAsDataURL(b);
  });
const ser = async (o) => {
  if (o && o.blob instanceof Blob)
    return { ...o, blob: await b2d(o.blob), __b: 1 };
  if (Array.isArray(o)) return Promise.all(o.map(ser));
  if (o && typeof o === "object") {
    const r = {};
    for (const k in o) r[k] = await ser(o[k]);
    return r;
  }
  return o;
};
const des = async (o) => {
  if (o && o.__b) {
    const { __b, ...x } = o;
    return { ...x, blob: await (await fetch(o.blob)).blob() };
  }
  if (Array.isArray(o)) return Promise.all(o.map(des));
  if (o && typeof o === "object") {
    const r = {};
    for (const k in o) r[k] = await des(o[k]);
    return r;
  }
  return o;
};
const sens = (D) => BAN.test(JSON.stringify([D.firing, D.ammo, D.barrel]));
App.reg(
  "yedek",
  "Yedekleme",
  "💾",
  (el) => {
    const lb = localStorage.bysBk;
    el.innerHTML = `<h2>💾 Yedekleme ve Veri Yönetimi</h2><div class="warn">Veriler yalnızca bu tarayıcıda (IndexedDB) saklanır; tarayıcı verileri silinirse kaybolur. Düzenli JSON yedeği alın. Atış, mühimmat ve namlu kayıtlarında hassas/operasyonel ifade bulunursa yedek engellenir. ${DISC}</div>
 <div class="panel">Son yedekleme: <b>${lb ? new Date(lb).toLocaleString("tr-TR") : "yok"}</b></div>
 <div class="tools"><button id="bj">JSON tam yedek indir</button><button id="bz">Tüm modüller CSV (ZIP)</button><button id="bi" class="ghost">Veri bütünlüğü kontrolü</button></div>
 <div class="panel"><h3>Yedekten geri yükle</h3><input type="file" id="bf" accept=".json"><p><small>Önce içerik önizlenir; mevcut veriler sizin seçiminiz olmadan değiştirilmez.</small></p></div><div id="bo"></div>`;
    $("#bj").onclick = async () => {
      const D = await DB.load();
      if (sens(D))
        return alert(
          "Atış/mühimmat/namlu kayıtlarında hassas veya operasyonel ifade tespit edildi; yedek oluşturulmadı. Kayıtları düzeltin.",
        );
      const data = await ser(
          Object.fromEntries(DB.STORES.map((s) => [s, D[s]])),
        ),
        sum = await sha(JSON.stringify(data));
      const meta = {
        app: "BYS",
        ver: 2,
        date: new Date().toISOString(),
        note: DISC,
        counts: Object.fromEntries(DB.STORES.map((s) => [s, D[s].length])),
        sum,
      };
      dl(
        `BYS_yedek_${today()}.json`,
        new Blob([JSON.stringify({ meta, data })], {
          type: "application/json",
        }),
      );
      localStorage.bysBk = new Date().toISOString();
      App.route();
    };
    $("#bz").onclick = async () => {
      const D = await DB.load(),
        z = new JSZip();
      Object.values(Eng.M).forEach((M) => {
        const t = Eng.tab(M, D[M.store], D);
        z.file(
          `${M.id}.csv`,
          "\ufeff" +
            DISC +
            "\n" +
            [t.h, ...t.r]
              .map((r) =>
                r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"),
              )
              .join("\n"),
        );
      });
      dl("BYS_csv.zip", await z.generateAsync({ type: "blob" }));
    };
    $("#bi").onclick = async () => {
      const D = await DB.load(),
        P = [];
      Object.values(Eng.M).forEach((M) =>
        M.fields
          .filter((f) => f.t === "person" || f.t === "ref" || f.t === "pmulti")
          .forEach((f) =>
            D[M.store].forEach((r) => {
              const S = f.t === "ref" ? D[f.s] : D.personnel;
              []
                .concat(r[f.k])
                .filter((x) => x !== "" && x != null)
                .forEach((x) => {
                  if (!S.some((y) => y.id === x))
                    P.push(
                      `${M.title} #${r.id}: “${f.l}” silinmiş kaydı gösteriyor`,
                    );
                });
            }),
          ),
      );
      ["personnel", "items", "vehicles"].forEach((s) => {
        const c = {};
        D[s].forEach((r) => {
          if (r.code) {
            if (c[r.code]) P.push(`${s}: ${r.code} kodu tekrar ediyor`);
            c[r.code] = 1;
          }
        });
      });
      $("#bo").innerHTML =
        `<div class="panel"><h3>Veri bütünlüğü</h3>${P.map((x) => `<div>${esc(x)}</div>`).join("") || "Sorun bulunamadı."}</div>`;
    };
    $("#bf").onchange = async (e) => {
      try {
        const J = JSON.parse(await e.target.files[0].text());
        if (J.meta?.app !== "BYS" || !J.data) throw "Geçersiz yedek dosyası.";
        const ok = (await sha(JSON.stringify(J.data))) === J.meta.sum;
        if (
          sens({
            firing: J.data.firing || [],
            ammo: J.data.ammo || [],
            barrel: J.data.barrel || [],
          })
        )
          throw "Yedekte hassas/operasyonel ifade tespit edildi; içe aktarılamaz.";
        const D = await DB.load(),
          rows = DB.STORES.map((s) => {
            const A = J.data[s] || [],
              ex = D[s],
              n = A.filter((r) => !ex.some((y) => y.id === r.id)).length,
              d = A.filter((r) => ex.some((y) => y.id === r.id)).length;
            return [s, A.length, n, d];
          });
        $("#bo").innerHTML =
          `<div class="panel"><h3>İçe aktarma önizlemesi (${esc(J.meta.date.slice(0, 10))})</h3><p>${ok ? "✅ Bütünlük doğrulandı." : "⚠️ Bütünlük özeti uyuşmuyor; dosya değiştirilmiş olabilir."}</p>
   <table><thead><tr><th>Depo</th><th>Yedekte</th><th>Yeni</th><th>Yinelenen</th></tr></thead><tbody>${rows
     .filter((r) => r[1])
     .map(
       (r) =>
         `<tr><td data-l="Depo">${r[0]}</td><td data-l="Yedekte">${r[1]}</td><td data-l="Yeni">${r[2]}</td><td data-l="Yinelenen">${r[3]}</td></tr>`,
     )
     .join("")}</tbody></table>
   <div class="tools"><button id="im">Birleştir (yalnızca yeni kayıtları ekle)</button><button id="ir" class="danger">Mevcut verinin yerine koy</button><button id="ic" class="ghost">İptal</button></div></div>`;
        const go = async (rep) => {
          if (
            rep &&
            !confirm(
              "Mevcut tüm veriler silinip yedekle değiştirilecek. Emin misiniz?",
            )
          )
            return;
          const X = await des(J.data);
          let n = 0;
          for (const s of DB.STORES) {
            if (rep) await DB.clear(s);
            const ex = rep ? [] : await DB.all(s);
            for (const r of X[s] || [])
              if (!ex.some((y) => y.id === r.id)) {
                await DB.raw(s, r);
                n++;
              }
          }
          await DB.log(
            "yedek",
            "İçe aktarıldı",
            { name: rep ? "Yerine koy" : "Birleştir" },
            n + " kayıt",
          );
          alert(n + " kayıt içe aktarıldı.");
          App.route();
        };
        $("#im").onclick = () => go(0);
        $("#ir").onclick = () => go(1);
        $("#ic").onclick = () => ($("#bo").innerHTML = "");
      } catch (x) {
        alert(x.message || x);
      }
    };
  },
  "Yönetim",
);

App.reg(
  "ayarlar",
  "Ayarlar",
  "⚙️",
  (el) => {
    const S = App.S,
      i = (k, l, t = "text") =>
        `<label>${l}<input name="${k}" type="${t}" value="${esc(S[k])}"></label>`;
    el.innerHTML = `<h2>⚙️ Ayarlar</h2><form id="sf" class="panel">${i("unit", "Birim adı")}<label>Tema<select name="theme"><option value="light">Açık</option><option value="dark"${S.theme === "dark" ? " selected" : ""}>Koyu</option></select></label>
 <label>Tablo görünümü<select name="dense"><option value="">Normal</option><option value="1"${S.dense ? " selected" : ""}>Sıkı</option></select></label>
 ${i("annual", "Yıllık izin hakkı (gün)", "number")}${i("excuse", "Mazeret izni hakkı (gün)", "number")}${i("restH", "Nöbet sonrası istirahat (saat)", "number")}${i("warnDays", "Hatırlatma süresi (gün)", "number")}${i("ammoDays", "Mühimmat sayım periyodu (gün)", "number")}${i("barrelDays", "Namlu ölçüm kontrol periyodu (gün)", "number")}${i("bu", "Varsayılan ölçüm birimi")}
 ${i("lo", "Namlu uyarı eşiği — alt (yetkili kurumun genel bakım kriteri)", "number")}${i("hi", "Namlu uyarı eşiği — üst", "number")}${i("backupDays", "Yedekleme hatırlatma (gün)", "number")}
 <label>Logo (yetkili kullanıcı yükler, en çok 200 KB)<input type="file" name="logo" accept="image/png,image/jpeg"></label>
 <label>Düzenleme PIN’i (atış/mühimmat/namlu kayıtları için; boş = değiştirme)<input name="pin" type="password" autocomplete="off"></label><label><input type="checkbox" name="clr"> PIN’i kaldır</label>
 <p><small>Resmî amblem yalnızca yetkili kullanıcı tarafından yüklenmelidir. ${DISC}</small></p><div class="row"><button>Kaydet</button></div></form>`;
    $("#sf").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if ((fd.get("clr") || fd.get("pin")) && !(await Eng.pin())) return;
      for (const k of ["unit", "theme", "dense", "bu"]) S[k] = fd.get(k);
      for (const k of [
        "annual",
        "excuse",
        "restH",
        "warnDays",
        "ammoDays",
        "barrelDays",
        "backupDays",
      ])
        S[k] = +fd.get(k) || 0;
      ["lo", "hi"].forEach((k) => (S[k] = fd.get(k) === "" ? "" : +fd.get(k)));
      const L = fd.get("logo");
      if (L && L.size) {
        if (L.size > 2e5) return alert("Logo en fazla 200 KB olmalı.");
        localStorage.bysLogo = await b2d(L);
      }
      if (fd.get("clr")) S.pin = "";
      else if (fd.get("pin")) S.pin = await sha(fd.get("pin"));
      App.save();
      alert("Ayarlar kaydedildi.");
    };
  },
  "Yönetim",
);
