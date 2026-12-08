App.reg(
  "raporlar",
  "Raporlar",
  "📑",
  async (el) => {
    const D = await DB.load(),
      t = today(),
      Ms = Object.values(Eng.M).filter((M) => M.rt),
      st = { m: [], from: addD(t, -30), to: t, p: "", off: {}, pf: null, title: "" };
    let TB = [];
    const PRE = [
      ["İzin raporu", ["izin"], "🏖️"],
      ["Yoklama raporu", ["yoklama"], "✅"],
      ["Dilekçe / talep raporu", ["dilekce"], "✉️"],
      ["Açık dilekçeler", ["dilekce"], "📨", (r) => PET_OPEN(r)],
      ["Sağlık takip raporu", ["saglik"], "🩺"],
      ["Rapor (istirahat) kayıtları", ["saglik"], "📄", (r) => r.rkind && r.rkind !== "Yok"],
      ["Hastane kontrol takvimi", ["saglik"], "🏥", (r) => !!r.ctrl && HL_OPEN(r)],
      ["RDM görüşme raporu", ["rdm"], "🤝"],
      ["Nöbet raporu", ["nobet"], "🛡️"],
      ["Eğitim raporu", ["egitim"], "🎓"],
      ["Ajanda raporu", ["ajanda"], "🗒️"],
      ["Atış eğitimi raporu", ["atis"], "🎯"],
      ["Mühimmat kullanım raporu", ["muhimmat"], "📊"],
      ["Namlu ölçüm raporu", ["namlu"], "📏"],
      ["Ölçüm uyarıları", ["namlu"], "⚠️", (r) => /UYARI/.test(r.res) || r.ver !== "Doğrulandı"],
      ["Eksik / onay bekleyen atış raporları", ["atis"], "📝", (r) => r.status !== "Onaylandı" || !r.file],
      ["Takdir raporu", ["takdir"], "🏅"],
      ["Disiplin kayıt raporu", ["disiplin"], "📁"],
      ["Malzeme raporu", ["malzeme", "zimmet"], "📦"],
      ["Dışarıdaki malzemeler", ["teslim"], "📤", (r) => HO_OUT(r) > 0],
      ["Dışarıdan alınan malzemeler", ["alinan"], "📥", (r) => IN_OUT(r) > 0],
      ["Araç bakım raporu", ["bakim", "ariza"], "🔧"],
      ["İş isteği ve arıza raporu", ["talep", "ariza"], "📝"],
      ["Denetleme raporu", ["denetleme", "eksiklik"], "🔍"],
      ["Görev takip raporu", ["gorev"], "📌"],
      ["Emir ve tebliğ raporu", ["emir"], "📜"],
      ["Tebliği tamamlanmayan emirler", ["emir"], "⏳", (r) => !TB_DONE(r)],
      ["Danışmanlık raporu", ["danisma"], "💬"],
      ["Aylık rutin danışmanlıklar", ["danisma"], "📆", (r) => r.kind === DN_RUT],
      ["Personel raporu (aktif)", ["personel"], "👤", (p) => !pOld(p)],
      ["Eski personel (arşiv)", ["personel"], "🗄️", (p) => pOld(p)],
    ];
    const G = {};
    [{ id: "yoklama", title: "Günlük Yoklama", icon: "✅", g: "Personel" }, ...Ms].forEach((m) => (G[m.g] ||= []).push(m));
    const mon = () => {
      const d = new Date();
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return ymd(d);
    };
    const RNG = [
      ["Bugün", t, t],
      ["Bu hafta", mon(), t],
      ["Bu ay", t.slice(0, 8) + "01", t],
      ["Son 30 gün", addD(t, -30), t],
      ["Son 3 ay", addM(t, -3), t],
      ["Bu yıl", t.slice(0, 4) + "-01-01", t],
      ["Tümü", "", ""],
    ];
    el.innerHTML = `<h2>📑 Raporlama</h2><div class="warn">${DISC} Dışa aktarımlarda dosya içerikleri ve hassas/operasyonel ifadeler otomatik hariç tutulur.</div>
 <div class="panel"><h3>⚡ Hazır raporlar</h3><div class="pre-grid">${PRE.map((p, i) => `<button class="pre" data-pre="${i}"><span>${p[2]}</span>${esc(p[0])}</button>`).join("")}</div></div>
 <div class="panel rb"><div class="ph"><h3>🛠️ Özel rapor oluşturucu</h3><div class="qa"><button class="ghost sm" id="rall">Tümünü seç</button><button class="ghost sm" id="rnone">Temizle</button></div></div>
 <div class="step"><span class="sn">1</span><div><b>Modülleri seçin</b><small>Rapora dahil edilecek kayıt türleri</small></div></div>
 <div class="mgroups">${Object.entries(G)
   .map(([g, A]) => `<div class="mg"><small>${esc(g)}</small><div class="chips">${A.map((m) => `<label class="chip"><input type="checkbox" class="rm" value="${m.id}"><span>${m.icon} ${esc(m.title)}</span></label>`).join("")}</div></div>`)
   .join("")}</div>
 <div class="step"><span class="sn">2</span><div><b>Dönem ve personel</b><small>Tarih alanı olan kayıtlar bu aralığa göre süzülür</small></div></div>
 <div class="chips" id="rng">${RNG.map((r, i) => `<button class="chip-b${i === 3 ? " on" : ""}" data-rg="${i}">${r[0]}</button>`).join("")}</div>
 <div class="tools"><label>Başlangıç <input type="date" id="rf" value="${st.from}"></label><label>Bitiş <input type="date" id="rt" value="${st.to}"></label><label>Personel <select id="rp"><option value="">Tüm personel</option>${D.personnel.filter((p) => !pOld(p)).map((p) => `<option value="${p.id}">${esc(Eng.nm(D, p.id))}</option>`).join("")}${D.personnel.some((p) => pOld(p)) ? `<optgroup label="Eski personel (arşiv)">${D.personnel.filter((p) => pOld(p)).map((p) => `<option value="${p.id}">${esc(Eng.nm(D, p.id))}</option>`).join("")}</optgroup>` : ""}</select></label></div>
 <div class="step"><span class="sn">3</span><div><b>Gösterilecek alanlar</b><small>Her modülün sütunlarını açıp kapatın</small></div></div><div id="rfd"><p class="muted">Önce modül seçin.</p></div>
 <div class="step"><span class="sn">4</span><div><b>Başlık ve çıktı</b><small>PDF için tarayıcının “PDF olarak kaydet” seçeneğini kullanın</small></div></div>
 <div class="tools"><input id="rti" placeholder="Rapor başlığı (isteğe bağlı)"><button id="rc" class="ghost">⬇ CSV</button><button id="rx" class="ghost">⬇ Excel</button><button id="rpdf">🖨️ PDF / Yazdır</button></div></div>
 <div id="rsum"></div><div class="panel" id="rchw" hidden><canvas id="rch" height="70"></canvas></div><div id="rout"></div>`;
    const cats = Att.cats(D);
    const build = () => {
      const T = [],
        inR = (d) =>
          (!st.from || (d || "").slice(0, 10) >= st.from) &&
          (!st.to || (d || "").slice(0, 10) <= st.to);
      st.m.forEach((id) => {
        if (id === "yoklama") {
          const A = D.attendance
              .filter((r) => inR(r.date))
              .sort((a, b) => a.date.localeCompare(b.date)),
            CS = [...new Set([...cats, ...A.flatMap((r) => Object.values(r.rows).map((x) => x.c))])];
          T.push({
            t: "Yoklama — gün bazlı",
            id,
            h: ["Tarih", "Toplam", ...CS],
            r: A.map((r) => [
              trD(r.date),
              Object.keys(r.rows).length,
              ...CS.map((c) => Object.values(r.rows).filter((x) => x.c === c).length),
            ]),
          });
          T.push({
            t: "Yoklama — personel bazlı",
            id,
            h: ["Personel", ...CS],
            r: D.personnel
              .filter((p) => (!st.p || p.id == st.p) && (!pOld(p) || A.some((r) => r.rows[p.id])))
              .map((p) => [Eng.nm(D, p.id) + (pOld(p) ? " (eski)" : ""), ...CS.map((c) => A.filter((r) => r.rows[p.id]?.c === c).length)]),
          });
          return;
        }
        const M = Eng.M[id];
        let X = D[M.store]
          .map((r) => (M.calc ? { ...r, ...M.calc(r, D) } : r))
          .filter(
            (r) =>
              (!M.dk || inR(r[M.dk])) &&
              (!st.p || !M.pk || [].concat(r[M.pk]).includes(+st.p)),
          );
        if (M.dk) X.sort((a, b) => String(b[M.dk] || "").localeCompare(String(a[M.dk] || "")));
        if (st.pf && st.pf.id === id) X = X.filter(st.pf.f);
        T.push({ ...Eng.tab(M, X, D, st.off), ic: M.icon });
      });
      return T;
    };
    const out = () => {
      TB = build();
      const tot = TB.reduce((s, x) => s + x.r.length, 0);
      $("#rsum").innerHTML = TB.length
        ? `<div class="cards sm"><div class="card"><b>${tot}</b><span>Toplam satır</span></div><div class="card"><b>${TB.length}</b><span>Tablo</span></div><div class="card"><b style="font-size:15px">${st.from ? trD(st.from) : "Başlangıç yok"}</b><span>→ ${st.to ? trD(st.to) : "Bitiş yok"}</span></div><div class="card"><b style="font-size:15px">${esc(st.p ? Eng.nm(D, +st.p) : "Tüm personel")}</b><span>Personel</span></div></div>`
        : "";
      $("#rchw").hidden = TB.length < 2;
      $("#rout").innerHTML =
        TB.map(
          (x) =>
            `<div class="panel rtab"><div class="ph"><h3>${x.ic || "📄"} ${esc(x.t)}</h3><span class="pill">${x.r.length} kayıt</span></div><div class="scroll"><table class="rt"><thead><tr>${x.h.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${x.r
              .slice(0, 300)
              .map(
                (r) =>
                  `<tr>${r.map((c, i) => `<td data-l="${esc(x.h[i])}">${esc(c)}</td>`).join("")}</tr>`,
              )
              .join("") || `<tr><td colspan="${x.h.length}">Bu dönemde kayıt yok.</td></tr>`}</tbody></table></div>${x.r.length > 300 ? '<p class="muted">İlk 300 satır gösteriliyor; dışa aktarımda tamamı yer alır.</p>' : ""}</div>`,
        ).join("") || '<div class="empty">📑 Rapor için yukarıdan hazır rapor veya modül seçin.</div>';
      if (TB.length > 1)
        Eng.chart("rch", {
          type: "bar",
          data: {
            labels: TB.map((x) => x.t),
            datasets: [{ label: "Kayıt sayısı", data: TB.map((x) => x.r.length), backgroundColor: "#4b5d3a" }],
          },
          options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { precision: 0 } } } },
        });
    };
    const fields = () => {
      const L = st.m.filter((id) => id !== "yoklama");
      $("#rfd").innerHTML =
        L.map((id) => {
          const M = Eng.M[id],
            K = [
              ...M.fields.filter((f) => f.t !== "file").map((f) => [f.k, f.l]),
              ...M.cols.filter((c) => typeof c === "object").map((c) => [c.l, c.l]),
            ];
          return `<details class="fdet"><summary>${M.icon} ${esc(M.title)} <small>(${K.filter(([k]) => st.off[id + "." + k] !== false).length}/${K.length} alan)</small></summary><div class="chips">${K.map(
            ([k, l]) =>
              `<label class="chip sm"><input type="checkbox" class="rk" data-k="${esc(id + "." + k)}"${st.off[id + "." + k] === false ? "" : " checked"}><span>${esc(l)}</span></label>`,
          ).join("")}</div></details>`;
        }).join("") || '<p class="muted">Önce modül seçin.</p>';
    };
    const sync = () => {
      $$(".rm").forEach((x) => (x.checked = st.m.includes(x.value)));
      fields();
      out();
    };
    const setR = (from, to) => {
      st.from = from;
      st.to = to;
      $("#rf").value = from;
      $("#rt").value = to;
    };
    el.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.pre != null) {
        const p = PRE[b.dataset.pre];
        st.m = p[1];
        st.pf = p[3] ? { id: p[1][0], f: p[3] } : null;
        st.title = p[0];
        $("#rti").value = p[0];
        $$(".pre").forEach((x) => x.classList.toggle("on", x === b));
        sync();
        $("#rsum").scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (b.dataset.rg != null) {
        const r = RNG[b.dataset.rg];
        setR(r[1], r[2]);
        $$("#rng .chip-b").forEach((x) => x.classList.toggle("on", x === b));
        out();
      } else if (b.id === "rall") {
        st.m = ["yoklama", ...Ms.map((m) => m.id)];
        st.pf = null;
        sync();
      } else if (b.id === "rnone") {
        st.m = [];
        st.pf = null;
        sync();
      }
    };
    el.onchange = (e) => {
      const x = e.target;
      if (x.classList.contains("rm")) {
        st.m = $$(".rm:checked").map((i) => i.value);
        st.pf = null;
        $$(".pre").forEach((p) => p.classList.remove("on"));
        fields();
        out();
      } else if (x.classList.contains("rk")) {
        x.checked ? delete st.off[x.dataset.k] : (st.off[x.dataset.k] = false);
        const open = $$("#rfd details[open]").map((d) => d.querySelector(".rk")?.dataset.k);
        fields();
        $$("#rfd details").forEach((d) => open.includes(d.querySelector(".rk")?.dataset.k) && (d.open = true));
        out();
      } else if (["rf", "rt", "rp"].includes(x.id)) {
        st.from = $("#rf").value;
        st.to = $("#rt").value;
        st.p = $("#rp").value;
        $$("#rng .chip-b").forEach((b) => b.classList.remove("on"));
        out();
      }
    };
    $("#rti").oninput = (e) => (st.title = e.target.value);
    const q = (c) => `"${String(c).replace(/"/g, '""')}"`,
      ttl = () => st.title || "BYS Raporu",
      rng = () => `${st.from ? trD(st.from) : "…"} – ${st.to ? trD(st.to) : "…"}${st.p ? " · " + Eng.nm(D, +st.p) : ""}`;
    $("#rc").onclick = () =>
      TB.length &&
      dl(
        "BYS_rapor.csv",
        new Blob(
          [
            "﻿" +
              [[ttl()], [rng()], [DISC]].map((r) => r.map(q).join(";")).join("\n") +
              "\n\n" +
              TB.map((x) => [[x.t], x.h, ...x.r].map((r) => r.map(q).join(";")).join("\n")).join("\n\n"),
          ],
          { type: "text/csv" },
        ),
      );
    $("#rx").onclick = () => {
      if (!TB.length) return;
      const wb = XLSX.utils.book_new();
      TB.forEach((x, i) => {
        const ws = XLSX.utils.aoa_to_sheet([[ttl() + " — " + x.t], [rng()], [DISC], [], x.h, ...x.r]);
        ws["!cols"] = x.h.map((h, j) => ({ wch: Math.min(40, Math.max(10, h.length + 2, ...x.r.slice(0, 50).map((r) => String(r[j] ?? "").length + 2))) }));
        XLSX.utils.book_append_sheet(wb, ws, (i + 1 + "-" + x.t).replace(/[\\\/?*\[\]:]/g, "").slice(0, 31));
      });
      XLSX.writeFile(wb, "BYS_rapor.xlsx");
    };
    $("#rpdf").onclick = () =>
      TB.length &&
      Eng.print(
        ttl(),
        `<div class="sum"><div><b>${TB.reduce((s, x) => s + x.r.length, 0)}</b>Toplam satır</div><div><b>${TB.length}</b>Tablo</div><div><b style="font-size:13px">${esc(rng())}</b>Dönem</div></div>` +
          TB.map(
            (x) =>
              `<h3>${esc(x.t)} (${x.r.length})</h3><table><tr>${x.h.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${x.r.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${x.h.length}">Kayıt yok.</td></tr>`}</table>`,
          ).join(""),
        "Dönem: " + rng(),
      );
    out();
  },
  "Yönetim",
);
