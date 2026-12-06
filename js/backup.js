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
 <div class="panel"><h3>Yedekten geri yükle</h3><input type="file" id="bf" accept=".json"><p><small>Önce içerik önizlenir; mevcut veriler sizin seçiminiz olmadan değiştirilmez. Yedekte açılır liste seçenekleriniz (kategoriler vb.) de bulunur.</small></p></div><div id="bo"></div>`;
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
        ver: 3,
        date: new Date().toISOString(),
        note: DISC,
        counts: Object.fromEntries(DB.STORES.map((s) => [s, D[s].length])),
        sum,
      };
      dl(
        `BYS_yedek_${today()}.json`,
        new Blob([JSON.stringify({ meta, data, opt: Opt.A })], {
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
          "﻿" +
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
      D.items.forEach((it) => {
        if (outQ(D, it.id) > it.total)
          P.push(`Malzeme “${it.name}”: zimmet + dışarıdaki miktar toplamı aşıyor`);
      });
      D.faults
        .filter((x) => x.req && !D.requests.some((r) => r.no === x.req))
        .forEach((x) => P.push(`Arıza #${x.id}: “${x.req}” numaralı iş isteği bulunamadı`));
      $("#bo").innerHTML =
        `<div class="panel"><h3>Veri bütünlüğü</h3>${P.map((x) => `<div>${esc(x)}</div>`).join("") || "✅ Sorun bulunamadı."}</div>`;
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
          `<div class="panel"><h3>İçe aktarma önizlemesi (${esc(trD(J.meta.date.slice(0, 10)))})</h3><p>${ok ? "✅ Bütünlük doğrulandı." : "⚠️ Bütünlük özeti uyuşmuyor; dosya değiştirilmiş olabilir."}</p>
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
          if (J.opt) Object.entries(J.opt).forEach(([k, A]) => (A || []).forEach((v) => Opt.add(k, v)));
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

// ================= AYARLAR =================
App.reg(
  "ayarlar",
  "Ayarlar",
  "⚙️",
  (el) => {
    const S = App.S,
      TABS = [
        ["genel", "🏷️", "Genel"],
        ["app", "📲", "Uygulamayı yükle"],
        ["izin", "🗓️", "İzin ve nöbet"],
        ["hat", "🔔", "Hatırlatmalar"],
        ["olcum", "📏", "Ölçüm"],
        ["liste", "📋", "Açılır listeler"],
        ["guv", "🔒", "Güvenlik ve PIN"],
        ["veri", "🗑️", "Veri yönetimi"],
        ["hak", "ℹ️", "Hakkında"],
      ],
      i = (k, l, t = "text", h = "") =>
        `<label><span>${l}</span><input name="${k}" type="${t}" value="${esc(S[k])}"${t === "number" ? ' step="any"' : ""}>${h ? `<small class="hint">${h}</small>` : ""}</label>`,
      seg = (k, o) =>
        `<div class="seg">${o.map(([v, l]) => `<label><input type="radio" name="${k}" value="${v}"${String(S[k] || "") === v ? " checked" : ""}><span>${l}</span></label>`).join("")}</div>`,
      card = (t, d, b) => `<div class="scard"><h3>${t}</h3>${d ? `<p class="muted">${d}</p>` : ""}${b}</div>`,
      save = '<div class="row"><button>💾 Ayarları kaydet</button></div>';
    let tab = localStorage.bysSetTab || "genel";
    // Tüm açılır listeler (modül alanları + yoklama)
    const LISTS = () => [
      ...Object.values(Eng.M).flatMap((M) =>
        M.fields
          .filter((f) => f.t === "sel")
          .map((f) => ({ k: M.id + "." + f.k, t: `${M.icon} ${M.title} › ${f.l}`, base: typeof f.o === "function" ? f.o() : f.o || [], s: M.store, f: f.k })),
      ),
      { k: "yoklama.c", t: "✅ Günlük Yoklama › Durum", base: CAT0, lock: 1 },
    ];
    const LK = (k) => LISTS().find((L) => L.k === k);
    // Bir seçeneği kullanan kayıtlar (yoklamada personel satırları)
    const uses = async (L, v) => {
      if (L.k === "yoklama.c") {
        const A = await DB.all("attendance");
        return A.filter((r) => Object.values(r.rows || {}).some((x) => x.c === v));
      }
      return (await DB.all(L.s)).filter((r) => r[L.f] === v);
    };
    const B = (a, v, ic, t) => `<button type="button" class="x" data-${a}="${esc(v)}" title="${t}">${ic}</button>`;
    const listsHtml = (q = "") =>
      LISTS()
        .filter((L) => !q || L.t.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr")))
        .map((L) => {
          const h = Opt.hid(L.k);
          return `<div class="olist" data-k="${esc(L.k)}"><b>${esc(L.t)}</b><div class="chips">${L.base
            .map((o) =>
              h.includes(o)
                ? `<span class="pill base hid" title="Gizlendi — formlarda görünmez">${esc(o)}${B("show", o, "↺", "Geri getir")}</span>`
                : `<span class="pill base">${esc(o)}${L.lock ? "" : B("hide", o, "✕", "Listeden kaldır")}</span>`,
            )
            .join("")}${Opt.get(L.k)
            .map((o) => `<span class="pill own">${esc(o)}${B("ed", o, "✎", "Düzenle")}${B("del", o, "✕", "Sil")}</span>`)
            .join("")}</div><div class="addrow"><input placeholder="Yeni seçenek…" maxlength="60"><button type="button" data-add>Ekle</button></div></div>`;
        })
        .join("");
    // Yeniden adlandırma penceresi
    const askName = (old) =>
      new Promise((res) => {
        let out = null;
        const d = App.modal(
          `<form><h3>✎ Seçeneği düzenle</h3><label><span>Yeni ad</span><input name="n" value="${esc(old)}" maxlength="60" autofocus></label><div class="row"><button>Kaydet</button><button type="button" class="ghost" data-x>Vazgeç</button></div></form>`,
          (v) => {
            const n = (v.n || "").trim();
            if (!n) return "Ad boş olamaz.";
            out = n;
          },
        );
        d.addEventListener("closed", () => res(out));
      });
    const lg = localStorage.bysLogo;
    el.innerHTML = `<h2>⚙️ Ayarlar</h2><div class="set"><nav class="snav">${TABS.map(([id, ic, l]) => `<button type="button" data-t="${id}"><span>${ic}</span>${l}</button>`).join("")}</nav>
 <form id="sf" class="sbody">
 <section data-s="genel">${card("Birim ve görünüm", "", `<div class="fg">${i("unit", "Birim adı", "text", "Üst çubukta ve çıktılarda görünür")}<label><span>Tema</span>${seg("theme", [["light", "☀️ Açık"], ["dark", "🌙 Koyu"]])}</label><label><span>Tablo görünümü</span>${seg("dense", [["", "Normal"], ["1", "Sıkı"]])}</label></div>`)}
 ${card("Logo", "Yetkili kullanıcı yükler; en çok 200 KB (PNG/JPG).", `<div class="logo-row">${lg ? `<img src="${lg}" alt="Logo">` : '<span class="muted">Logo yok</span>'}<label><input type="file" name="logo" accept="image/png,image/jpeg"></label>${lg ? '<button type="button" class="ghost" id="lgx">Logoyu kaldır</button>' : ""}</div>`)}${save}</section>
 <section data-s="app">${card("📲 Uygulamayı cihaza yükle", "BYS'yi telefonunuza veya bilgisayarınıza uygulama olarak kurabilirsiniz. Kurulduktan sonra ana ekrandan / masaüstünden ayrı bir pencerede açılır ve internet olmadan da çalışır. Veriler aynı tarayıcıda kaldığı için kayıtlarınız kaybolmaz.", '<div id="pwa"></div>')}
 ${card("🔄 Güncelleme", "Yeni sürüm yayınlandıysa uygulama bir sonraki açılışta güncellenir. Hemen denetlemek için:", '<div class="row"><button type="button" class="ghost" id="pupd">Güncellemeleri denetle</button></div><p class="muted" id="pupm"></p>')}</section>
 <section data-s="izin">${card("Varsayılan izin hakları", "Personel kartında “İzin hakları” boş bırakılan herkes için geçerlidir. Hakkı farklı olan personelin hakkını kendi kartından (Personel › Düzenle › İzin hakları) girin; o kişi için bu değer yerine kartındaki kullanılır.", `<div class="fg">${i("annual", "Varsayılan yıllık izin hakkı (gün)", "number")}${i("excuse", "Varsayılan mazeret izni hakkı (gün)", "number")}</div>`)}
 ${card("Nöbet", "", `<div class="fg">${i("restH", "Nöbet sonrası istirahat (saat)", "number", "İstirahatteki personel yoklamada otomatik “İstirahatli” görünür")}</div>`)}${save}</section>
 <section data-s="hat">${card("Hatırlatma süreleri", "", `<div class="fg">${i("warnDays", "Hatırlatma süresi (gün)", "number", "Kaç gün önceden uyarılsın")}${i("backupDays", "Yedekleme hatırlatma (gün)", "number")}${i("ammoDays", "Mühimmat sayım periyodu (gün)", "number")}${i("barrelDays", "Namlu ölçüm kontrol periyodu (gün)", "number")}</div>`)}${save}</section>
 <section data-s="olcum">${card("Namlu ölçümü", "Uyarı eşikleri yetkili kurumun genel bakım kriterlerine göre sizin tarafınızdan girilir; varsayılan değer yoktur.", `<div class="fg">${i("bu", "Varsayılan ölçüm birimi")}${i("lo", "Uyarı eşiği — alt", "number")}${i("hi", "Uyarı eşiği — üst", "number")}</div>`)}${save}</section>
 <section data-s="liste">${card("Açılır liste seçenekleri", "Formlardaki her açılır listede “➕ Yeni seçenek ekle…” ile de ekleme yapabilirsiniz. Eklenen seçenekler bu tarayıcıda saklanır, filtre ve istatistiklerde görünür ve JSON yedeğe dahil edilir. Yeşil olanlar sizin eklediklerinizdir: ✎ ile düzenleyebilir (isterseniz eski kayıtlar da güncellenir), ✕ ile silebilirsiniz. Gri olanlar sabit seçeneklerdir: ✕ ile listeden kaldırılır, ↺ ile geri getirilir.", `<input type="search" id="olq" placeholder="Liste ara (ör. kategori, durum)…"><div id="olists">${listsHtml()}</div>`)}</section>
 <section data-s="guv">${card("Düzenleme PIN'i", `Durum: <b>${S.pin ? "🔒 PIN tanımlı" : "🔓 PIN tanımlı değil"}</b>. PIN; atış/mühimmat/namlu kayıtları, işlem geçmişi silme ve tüm verileri silme işlemlerinde sorulur.`, `<div class="fg"><label><span>Yeni PIN (4–12 karakter)</span><input id="p1" type="password" inputmode="numeric" autocomplete="new-password"></label><label><span>Yeni PIN (tekrar)</span><input id="p2" type="password" inputmode="numeric" autocomplete="new-password"></label></div><div class="row"><button type="button" id="pset">${S.pin ? "PIN'i değiştir" : "PIN belirle"}</button>${S.pin ? '<button type="button" class="ghost" id="pclr">PIN\'i kaldır</button>' : ""}</div><p class="muted">PIN gerçek bir güvenlik önlemi değildir; yalnızca yanlışlıkla değişikliği önler. PIN'i unutursanız tarayıcı verilerini temizlemeniz gerekir.</p>`)}</section>
 <section data-s="veri">${card("Depolama", "", '<p id="stor" class="muted">Hesaplanıyor…</p><a class="btn ghost" href="#yedek">💾 Yedekleme sayfasına git</a>')}
 ${card("⚠️ Tüm verileri sil", "Bu tarayıcıdaki tüm kayıtları (personel, izin, yoklama, malzeme, dosya ekleri, işlem geçmişi vb.) kalıcı olarak siler. Önce JSON yedek almanız önerilir. Bu işlem için PIN gereklidir.", `<label class="sw"><input type="checkbox" id="wset"> Ayarları, açılır liste seçeneklerini ve logoyu da sıfırla (PIN korunur)</label><div class="row"><button type="button" class="danger" id="wipe">🗑️ Tüm verileri sil</button></div>`)}</section>
 <section data-s="hak">${card("Batarya Yönetim Sistemi (BYS)", "", `<p>Sunucusuz, çevrimdışı çalışabilen idari takip uygulaması. Tüm veriler yalnızca bu cihazın tarayıcısında saklanır.</p><p class="credit-big">${CREDIT}</p><p><a class="btn" href="https://instagram.com/nurhatduman" target="_blank" rel="noopener">📷 instagram.com/nurhatduman</a></p><p class="muted">${DISC}</p>`)}</section>
 </form></div>`;
    const show = (t) => {
      tab = t;
      localStorage.bysSetTab = t;
      $$(".snav button", el).forEach((b) => b.classList.toggle("on", b.dataset.t === t));
      $$("section[data-s]", el).forEach((s) => (s.hidden = s.dataset.s !== t));
    };
    show(TABS.some((x) => x[0] === tab) ? tab : "genel");
    $(".snav", el).onclick = (e) => {
      const b = e.target.closest("[data-t]");
      if (b) show(b.dataset.t);
    };
    // Uygulamayı yükle
    const pwa = () => {
      const b = $("#pwa", el);
      if (!b) return PWA.on.delete(pwa);
      const inst = PWA.standalone() || PWA.done || localStorage.bysInst;
      b.innerHTML = `${
        PWA.standalone()
          ? '<p class="ok-msg">✅ BYS şu anda yüklü uygulama olarak çalışıyor.</p>'
          : inst
            ? '<p class="ok-msg">✅ Uygulama bu cihaza daha önce yüklendi.</p>'
            : ""
      }<div class="row"><button type="button" id="pins">📲 Uygulamayı yükle</button><button type="button" class="ghost" id="prei">🔁 Üzerine yeniden yükle</button></div>
 <p class="muted">“Üzerine yeniden yükle” uygulama dosyalarını internetten baştan indirir ve önbelleği yeniler; <b>kayıtlarınız silinmez</b>. Uygulama bozuk görünüyorsa veya yeni sürüm gelmiyorsa kullanın.</p><div id="phelp"></div>`;
      $("#pins", el).onclick = async () => {
        if (PWA.ev) {
          if (await PWA.install()) return;
        }
        const step = (L) => `<ol class="steps">${L.map((x) => `<li>${x}</li>`).join("")}</ol>`;
        $("#phelp", el).innerHTML = `<div class="scard" style="margin-top:10px"><p class="muted">${
          inst
            ? "Uygulama zaten yüklü olduğu için tarayıcı yükleme penceresini tekrar açmıyor. Ana ekrandaki / masaüstündeki BYS simgesinden açabilirsiniz. Yeni sürüm almak için “🔁 Üzerine yeniden yükle”yi kullanın. Tamamen yeniden kurmak isterseniz önce uygulamayı kaldırıp (simgeye basılı tutun › Kaldır) aşağıdaki adımlarla tekrar yükleyin; kayıtlarınız tarayıcıda kalır."
            : "Tarayıcınız otomatik yükleme penceresi sunmadı (sayfa henüz hazır olmayabilir ya da tarayıcı desteklemiyor olabilir). Elle yüklemek için:"
        }</p>${
          PWA.ios()
            ? `<p><b>iPhone / iPad (Safari):</b></p>${step(["Alttaki <b>Paylaş</b> düğmesine (□↑) dokunun.", "<b>Ana Ekrana Ekle</b>'yi seçin.", "Sağ üstte <b>Ekle</b>'ye dokunun."])}<p class="muted">iOS'ta yükleme yalnızca Safari'den yapılabilir.</p>`
            : `<p><b>Android (Chrome / Samsung Internet):</b></p>${step(["Sağ üstteki <b>⋮</b> menüsünü açın.", "<b>Uygulamayı yükle</b> veya <b>Ana ekrana ekle</b>'yi seçin."])}<p><b>Bilgisayar (Chrome / Edge):</b></p>${step(["Adres çubuğunun sağındaki <b>yükle</b> simgesine (⊕ / 🖥️) tıklayın", "ya da menüden <b>Uygulamalar › Bu siteyi uygulama olarak yükle</b>'yi seçin."])}`
        }<p class="muted">Not: Yükleme için sayfanın https (GitHub Pages) veya localhost üzerinden açılmış olması gerekir.</p></div>`;
      };
      $("#prei", el).onclick = async () => {
        if (!navigator.onLine) return alert("Yeniden yükleme için internet bağlantısı gerekir.");
        if (!confirm("Uygulama dosyaları baştan indirilecek ve sayfa yenilenecek. Kayıtlarınız silinmez. Devam edilsin mi?")) return;
        const m = $("#pupm") || {};
        m.textContent = "Yeniden yükleniyor…";
        const SW = navigator.serviceWorker;
        let res = "ok";
        try {
          if (!SW) throw 0;
          const reg = await SW.register("service-worker.js", { updateViaCache: "none" });
          await reg.update().catch(() => {});
          // Yeni sürüm kuruluyorsa kurulum zaten tüm dosyaları baştan indirir
          if (reg.installing || reg.waiting) {
            await new Promise((ok) => {
              SW.addEventListener("controllerchange", ok, { once: true });
              setTimeout(ok, 20000);
            });
            return location.reload();
          }
          const w = SW.controller || (await SW.ready).active;
          // Service worker tüm dosyaları önbelleği atlayarak yeniden indirir
          res = await new Promise((ok) => {
            const ch = new MessageChannel();
            ch.port1.onmessage = (e) => ok(e.data);
            w.postMessage("reinstall", [ch.port2]);
            setTimeout(() => ok("timeout"), 30000);
          });
        } catch {
          res = "nosw";
        }
        if (res !== "ok")
          alert(res === "nosw" ? "Çevrimdışı önbellek bu tarayıcıda kullanılamıyor; sayfa yenilenecek." : "Dosyaların bir kısmı indirilemedi (" + res + "). İnternet bağlantısını kontrol edip tekrar deneyin.");
        location.reload();
      };
    };
    PWA.on.add(pwa);
    pwa();
    $("#pupd").onclick = async () => {
      const m = $("#pupm");
      const r = await navigator.serviceWorker?.getRegistration?.();
      if (!r) return (m.textContent = "Çevrimdışı önbellek etkin değil (sayfa https/localhost üzerinden açılmalı).");
      m.textContent = "Denetleniyor…";
      try {
        await r.update();
        m.textContent = r.installing || r.waiting ? "Yeni sürüm bulundu. Sayfa yenileniyor…" : "Uygulama güncel.";
        if (r.installing || r.waiting) {
          navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
          setTimeout(() => location.reload(), 6000);
        }
      } catch {
        m.textContent = "Denetlenemedi (internet bağlantısı yok olabilir).";
      }
    };
    navigator.storage?.estimate?.().then((e) => {
      const s = $("#stor");
      if (s) s.textContent = `Kullanılan: ${(e.usage / 1048576).toFixed(1)} MB · Kullanılabilir: ${(e.quota / 1048576).toFixed(0)} MB`;
    });
    $("#sf").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      for (const k of ["unit", "theme", "dense", "bu"]) S[k] = fd.get(k) ?? S[k];
      for (const k of ["annual", "excuse", "restH", "warnDays", "ammoDays", "barrelDays", "backupDays"])
        S[k] = Math.max(0, +fd.get(k) || 0);
      ["lo", "hi"].forEach((k) => (S[k] = fd.get(k) === "" ? "" : +fd.get(k)));
      if (S.lo !== "" && S.hi !== "" && S.lo > S.hi) return alert("Alt eşik üst eşikten büyük olamaz.");
      const L = fd.get("logo");
      if (L && L.size) {
        if (L.size > 2e5) return alert("Logo en fazla 200 KB olmalı.");
        localStorage.bysLogo = await b2d(L);
      }
      App.save();
      App.route();
      setTimeout(() => alert("Ayarlar kaydedildi."), 50);
    };
    $("#lgx") &&
      ($("#lgx").onclick = () => {
        delete localStorage.bysLogo;
        App.skin();
        App.route();
      });
    // Açılır listeler
    $("#olq").oninput = (e) => ($("#olists").innerHTML = listsHtml(e.target.value));
    $("#olists").onclick = async (e) => {
      const box = e.target.closest(".olist"),
        ds = e.target.dataset;
      if (!box) return;
      const k = box.dataset.k,
        L = LK(k),
        all = () => [...L.base.filter((x) => !Opt.hid(k).includes(x)), ...Opt.get(k)];
      if (ds.del != null) {
        const n = (await uses(L, ds.del)).length;
        if (!confirm(`“${ds.del}” seçeneği silinsin mi?${n ? `\n\nBu değer ${n} kayıtta kullanılıyor; o kayıtlar değişmez.` : ""}`)) return;
        Opt.del(k, ds.del);
      } else if (ds.hide != null) {
        if (!confirm(`“${ds.hide}” sabit seçeneği listeden kaldırılsın mı?\n\nFormlarda artık görünmez; mevcut kayıtlar değişmez. İstediğiniz zaman ↺ ile geri getirebilirsiniz.`)) return;
        Opt.hide(k, ds.hide);
      } else if (ds.show != null) Opt.hide(k, ds.show, false);
      else if (ds.ed != null) {
        const o = ds.ed,
          n = await askName(o);
        if (!n || n === o) return;
        if (all().includes(n)) return alert(`“${n}” bu listede zaten var.`);
        Opt.ren(k, o, n);
        const R = await uses(L, o);
        if (R.length && confirm(`“${o}” değeri ${R.length} kayıtta kullanılıyor.\nBu kayıtlar da “${n}” olarak güncellensin mi?`)) {
          for (const r of R) {
            if (k === "yoklama.c") Object.values(r.rows).forEach((x) => x.c === o && (x.c = n));
            else r[L.f] = n;
            await DB.raw(k === "yoklama.c" ? "attendance" : L.s, r);
          }
          await DB.log("sistem", "Seçenek yeniden adlandırıldı", { name: `${L.t}: ${o} → ${n} (${R.length} kayıt)` });
        }
      } else if (ds.add != null) {
        const v = $("input", box).value.trim();
        if (!v) return;
        if (Opt.hid(k).includes(v)) Opt.hide(k, v, false);
        else if (all().includes(v)) return alert(`“${v}” bu listede zaten var.`);
        else Opt.add(k, v);
      } else return;
      $("#olists").innerHTML = listsHtml($("#olq").value);
    };
    $("#olists").onkeydown = (e) => {
      if (e.key === "Enter" && e.target.matches(".addrow input")) {
        e.preventDefault();
        e.target.nextElementSibling.click();
      }
    };
    // PIN
    $("#pset").onclick = async () => {
      const a = $("#p1").value,
        b = $("#p2").value;
      if (a.length < 4 || a.length > 12) return alert("PIN 4–12 karakter olmalı.");
      if (a !== b) return alert("PIN'ler aynı değil.");
      if (S.pin && !(await Eng.pin("PIN'i değiştirmek için mevcut PIN'i girin."))) return;
      S.pin = await sha(a);
      App.save();
      alert("PIN kaydedildi.");
      App.route();
    };
    $("#pclr") &&
      ($("#pclr").onclick = async () => {
        if (!(await Eng.pin("PIN'i kaldırmak için mevcut PIN'i girin."))) return;
        S.pin = "";
        App.save();
        alert("PIN kaldırıldı.");
        App.route();
      });
    // Tümünü sil
    $("#wipe").onclick = async () => {
      if (!S.pin) {
        alert("Tüm verileri silmek için önce bir PIN belirlemelisiniz. “Güvenlik ve PIN” sekmesine yönlendiriliyorsunuz.");
        return show("guv");
      }
      if (!(await Eng.pin("Tüm verileri silmek için PIN kodunuzu girin."))) return;
      const ok = await new Promise((res) => {
        let y = false;
        const d = App.modal(
          `<form><h3>⚠️ Son onay</h3><p>Bu işlem <b>geri alınamaz</b>. Onaylamak için kutuya büyük harflerle <b>SİL</b> yazın.</p><label><span>Onay</span><input name="c" autocomplete="off" autofocus></label><div class="row"><button class="danger">Tüm verileri sil</button><button type="button" class="ghost" data-x>Vazgeç</button></div></form>`,
          (v) => {
            if ((v.c || "").trim().toLocaleUpperCase("tr") !== "SİL") return "Onay metni hatalı.";
            y = true;
          },
        );
        d.addEventListener("closed", () => res(y));
      });
      if (!ok) return;
      await DB.wipe();
      if ($("#wset").checked) {
        const pin = S.pin;
        ["bysOpt", "bysSeen", "bysCalOff", "bysCalView", "bysLogo", "bysBk", "bysSetTab", "bysHideSeen"].forEach((k) => delete localStorage[k]);
        Opt.A = {};
        Seen.S = {};
        App.S = { ...DEF, pin };
        App.save();
      }
      await Eng.seed();
      await DB.log("sistem", "Tüm veriler silindi", { name: "Tümü" });
      alert("Tüm veriler silindi.");
      location.hash = "#pano";
      App.route();
    };
  },
  "Yönetim",
);
