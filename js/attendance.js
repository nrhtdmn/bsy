// Yoklama kategorileri: sabit + kullanıcının eklediği
const CAT0 = ["Hazır", "Görevlendirmede", "Kursta", "İzinli", "Raporlu", "İstirahatli"];
const Att = {
  cats(D) {
    const s = new Set([...CAT0, ...Opt.get("yoklama.c")]);
    return [...s];
  },
  // Kayıt yoksa otomatik durum: onaylı izin > nöbet istirahati > personel durumu > Hazır
  auto(D, p, d) {
    const lv = D.leave.find(
      (l) =>
        l.p === p.id &&
        l.status === "Onaylandı" &&
        l.type !== "Günlük izin" &&
        l.start <= d &&
        l.end >= d,
    );
    if (lv) return { c: "İzinli", src: lv.type };
    const hr = hlOn(D, p.id, d);
    if (hr && HL_REST.includes(hr.rkind))
      return { c: "Raporlu", src: `${hr.rkind} (${trD(hr.rs)} – ${trD(hr.re)})` };
    const rs = D.duty.find(
      (x) =>
        x.p === p.id &&
        x.rs &&
        x.re &&
        x.rs < d + "T17:00" &&
        x.re > d + "T08:00",
    );
    if (rs)
      return {
        c: "İstirahatli",
        src: `Nöbet sonrası istirahat (${trD(rs.rs)} – ${trD(rs.re)})`,
      };
    // Personel kartındaki durum (tarih aralığı varsa yalnızca o aralıkta geçerli)
    if (p.status && p.status !== "Hazır" && (!p.sFrom || p.sFrom <= d) && (!p.sTo || p.sTo >= d))
      return { c: p.status, src: "Personel kartındaki durum", n: stInfo(p) };
    return { c: "Hazır", src: "" };
  },
  // O gün birlikte olan personel + o gün için kaydı bulunanlar
  ppl(D, d) {
    const rec = D.attendance.find((r) => r.date === d);
    return D.personnel.filter((p) => pAct(p, d) || rec?.rows?.[p.id]);
  },
  hourly(D, p, d) {
    const hr = hlOn(D, p.id, d),
      hh = hr && !HL_REST.includes(hr.rkind) ? [`${hr.rkind} (→ ${trD(hr.re)})`] : [];
    return [...hh, ...D.leave
      .filter(
        (l) =>
          l.p === p.id &&
          l.type === "Günlük izin" &&
          l.status === "Onaylandı" &&
          l.start <= d &&
          l.end >= d,
      )
      .map((l) => `Saatlik izin ${l.ts || ""}–${l.te || ""}`)].join(", ");
  },
  day(D, d) {
    const rec = D.attendance.find((r) => r.date === d),
      rows = {};
    this.ppl(D, d).forEach((p) => {
      const s = rec?.rows?.[p.id],
        a = this.auto(D, p, d),
        h = [a.n, this.hourly(D, p, d)].filter(Boolean).join(", ");
      rows[p.id] = s
        ? { c: s.c, n: s.n, saved: 1, auto: a }
        : { ...a, n: h, auto: a };
    });
    return { rec, rows };
  },
  duty(D, d) {
    return D.duty.filter((r) => r.s.slice(0, 10) <= d && r.e.slice(0, 10) >= d);
  },
};

App.reg(
  "yoklama",
  "Günlük Yoklama",
  "✅",
  async (el) => {
    el.innerHTML = `<h2>✅ Günlük Yoklama</h2>
 <div class="tools"><button class="ghost" id="yprev" title="Önceki gün">◀</button><input type="date" id="yd" value="${today()}" style="flex:0 1 170px"><button class="ghost" id="ynext" title="Sonraki gün">▶</button><button class="ghost" id="ytd">Bugün</button>
 <select id="ya"></select><button class="ghost" id="yauto" title="Kaydedilmemiş satırları izin/nöbet/personel durumuna göre doldurur">Otomatik doldur</button><button id="ys">💾 Yoklamayı kaydet</button></div>
 <div id="yst"></div><div id="ysum"></div>
 <div class="panel"><h3>Personel listesi</h3><table class="rt"><thead><tr><th>Personel</th><th>Durum</th><th>Beyan / açıklama</th><th>Bilgi</th></tr></thead><tbody id="yb"></tbody></table></div>
 <div class="panel"><div class="ph"><h3>Personel yoklama geçmişi</h3><select id="yp"></select></div><div id="yh"><p class="muted">Geçmişini görmek istediğiniz personeli seçin.</p></div></div>`;
    let D, day;
    // Seçili gün birlikte olan personel (eski personel yoklamaya girmez)
    const P = () => Att.ppl(D, $("#yd").value || today());
    const cats = () => Att.cats(D),
      cur = () => {
        const o = {};
        $$(".yc").forEach(
          (s) =>
            (o[s.dataset.p] = {
              c: s.value,
              n: $(`[data-n="${s.dataset.p}"]`).value.trim(),
            }),
        );
        return o;
      },
      groups = () => {
        const rows = cur(),
          G = {};
        P().forEach((p) => rows[p.id] && (G[rows[p.id].c] ||= []).push({ p, n: rows[p.id].n }));
        return G;
      },
      text = () => {
        const d = $("#yd").value,
          G = groups(),
          tot = P().length,
          here = (G["Hazır"] || []).length,
          duty = Att.duty(D, d);
        return [
          `📋 *GÜNLÜK YOKLAMA – ${trD(d)}*`,
          App.S.unit ? `Birim: ${App.S.unit}` : "",
          `Toplam: ${tot} | Mesaide: ${here} | Mevcut olmayan: ${tot - here}`,
          "",
          ...cats()
            .filter((c) => c !== "Hazır" && G[c]?.length)
            .map((c) => `*${c} (${G[c].length}):* ${G[c].map((x) => Eng.nm(D, x.p.id) + (x.n ? ` (${x.n})` : "")).join(", ")}`),
          ...Object.keys(G)
            .filter((c) => !cats().includes(c))
            .map((c) => `*${c} (${G[c].length}):* ${G[c].map((x) => Eng.nm(D, x.p.id)).join(", ")}`),
          duty.length ? `\n🛡️ Nöbetçi: ${duty.map((r) => Eng.nm(D, r.p) + (r.place ? ` (${r.place})` : "")).join(", ")}` : "",
        ]
          .filter((x) => x !== "")
          .join("\n");
      };
    const sum = () => {
      const d = $("#yd").value,
        G = groups(),
        tot = P().length,
        here = (G["Hazır"] || []).length,
        duty = Att.duty(D, d),
        CS = [...new Set([...cats(), ...Object.keys(G)])];
      $("#ysum").innerHTML = `<div class="panel daysum"><div class="ph"><h3>📋 Günlük özet — ${trD(d)}</h3><div class="qa"><button class="ghost sm" id="ypr">🖨️ Yazdır</button><button class="ghost sm" id="ycp">📋 Kopyala</button><a class="btn wa sm" id="ywa" target="_blank" rel="noopener" href="#">💬 WhatsApp</a></div></div>
 <div class="cards sm"><div class="card"><b>${tot}</b><span>Toplam</span></div><div class="card ok"><b>${here}</b><span>Mesaide (Hazır)</span></div><div class="card ${tot - here ? "bad" : ""}"><b>${tot - here}</b><span>Mevcut olmayan</span></div>${CS.filter((c) => c !== "Hazır").map((c) => `<div class="card"><b>${(G[c] || []).length}</b><span>${esc(c)}</span></div>`).join("")}<div class="card"><b>${duty.length}</b><span>Nöbetçi</span></div></div>
 <div class="g3">${CS.filter((c) => c !== "Hazır" && G[c]?.length)
   .map((c) => `<div class="grp"><h4>${esc(c)} (${G[c].length})</h4>${G[c].map((x) => `<div>${esc(Eng.nm(D, x.p.id))}${x.n ? ` <small class="muted">— ${esc(x.n)}</small>` : ""}</div>`).join("")}</div>`)
   .join("")}${duty.length ? `<div class="grp"><h4>🛡️ Nöbetçiler (${duty.length})</h4>${duty.map((r) => `<div>${esc(Eng.nm(D, r.p))} <small class="muted">— ${esc(r.place || r.type)} · ${trD(r.s)} – ${trD(r.e)}</small></div>`).join("")}</div>` : ""}</div>
 ${tot - here === 0 && tot ? '<p class="muted">Tüm personel mesaide.</p>' : ""}</div>`;
      $("#ywa").href = "https://wa.me/?text=" + encodeURIComponent(text());
      $("#ycp").onclick = () =>
        navigator.clipboard?.writeText(text().replace(/\*/g, "")).then(() => ($("#ycp").textContent = "✓ Kopyalandı"));
      $("#ypr").onclick = () => {
        const G2 = groups();
        Eng.print(
          "Günlük Yoklama — " + trD(d),
          `<div class="sum"><div><b>${tot}</b>Toplam</div><div><b>${here}</b>Mesaide</div><div><b>${tot - here}</b>Mevcut olmayan</div>${CS.filter((c) => c !== "Hazır").map((c) => `<div><b>${(G2[c] || []).length}</b>${esc(c)}</div>`).join("")}</div>
 <table><tr><th>#</th><th>Personel</th><th>Durum</th><th>Açıklama</th></tr>${P().map((p, i) => `<tr><td>${i + 1}</td><td>${esc(Eng.nm(D, p.id))}</td><td>${esc(cur()[p.id]?.c)}</td><td>${esc(cur()[p.id]?.n)}</td></tr>`).join("")}</table>
 ${duty.length ? `<h3>Nöbetçiler</h3>${duty.map((r) => `<div>${esc(Eng.nm(D, r.p))} — ${esc(r.place || r.type)} (${trD(r.s)} – ${trD(r.e)})</div>`).join("")}` : ""}`,
          App.S.unit,
        );
      };
    };
    const draw = async () => {
      D = await DB.load();
      const d = $("#yd").value;
      day = Att.day(D, d);
      const duty = Att.duty(D, d);
      $("#ya").innerHTML =
        '<option value="">Tümünü ayarla…</option>' + cats().map((c) => `<option>${esc(c)}</option>`).join("");
      $("#yst").innerHTML = day.rec
        ? `<div class="okbox">✓ Bu tarihin yoklaması kaydedilmiş. Değişiklik yapıp tekrar kaydederseniz “düzeltme” olarak işlenir.</div>`
        : `<div class="warn">Bu tarih için henüz yoklama kaydedilmedi. Liste izin, nöbet istirahati ve personel durumuna göre otomatik dolduruldu; kontrol edip kaydedin.</div>`;
      $("#yp").innerHTML =
        '<option value="">Personel seçin…</option>' +
        D.personnel.map((p) => `<option value="${p.id}">${esc(Eng.nm(D, p.id))}${pOld(p) ? " (eski personel)" : ""}</option>`).join("");
      $("#yb").innerHTML =
        P()
          .map((p) => {
            const x = day.rows[p.id],
              L = cats().includes(x.c) ? cats() : [...cats(), x.c],
              dt = duty.filter((r) => r.p === p.id),
              info = [
                x.saved && x.auto.c !== x.c ? `Otomatik öneri: ${x.auto.c}` : "",
                x.auto.src && (!x.saved || x.auto.c === x.c) ? x.auto.src : "",
                dt.length ? `🛡️ Nöbetçi (${dt.map((r) => r.place || r.type).join(", ")})` : "",
              ].filter(Boolean);
            return `<tr><td data-l="Personel"><b>${esc(Eng.nm(D, p.id))}</b></td><td data-l="Durum"><select class="yc st-${esc(x.c)}" data-p="${p.id}" data-opt="yoklama.c">${L.map((c) => `<option${c === x.c ? " selected" : ""}>${esc(c)}</option>`).join("")}<option value="__add">➕ Yeni durum ekle…</option></select></td><td data-l="Açıklama"><input data-n="${p.id}" value="${esc(x.n)}" maxlength="200" placeholder="Beyan / açıklama"></td><td data-l="Bilgi"><small class="muted">${esc(info.join(" · "))}</small></td></tr>`;
          })
          .join("") || '<tr><td colspan="4">Önce personel ekleyin.</td></tr>';
      sum();
    };
    Eng.wire($("#yb"));
    $("#yb").addEventListener("change", (e) => {
      if (e.target.classList.contains("yc")) e.target.className = "yc st-" + e.target.value;
      sum();
    });
    $("#yb").addEventListener("input", sum);
    const go = (n) => {
      $("#yd").value = n ? addD($("#yd").value || today(), n) : today();
      draw();
    };
    $("#yd").onchange = draw;
    $("#yprev").onclick = () => go(-1);
    $("#ynext").onclick = () => go(1);
    $("#ytd").onclick = () => go(0);
    $("#ya").onchange = (e) => {
      if (e.target.value) {
        $$(".yc").forEach((s) => {
          s.value = e.target.value;
          s.className = "yc st-" + s.value;
        });
        e.target.value = "";
        sum();
      }
    };
    $("#yauto").onclick = () => {
      const d = $("#yd").value;
      P().forEach((p) => {
        const a = Att.auto(D, p, d),
          s = $(`.yc[data-p="${p.id}"]`);
        if (s) {
          s.value = a.c;
          s.className = "yc st-" + a.c;
        }
        const n = $(`[data-n="${p.id}"]`);
        if (n && !n.value) n.value = [a.n, Att.hourly(D, p, d)].filter(Boolean).join(", ");
      });
      sum();
    };
    $("#ys").onclick = async () => {
      const d = $("#yd").value;
      if (!d) return;
      if (!P().length) return alert("Önce personel ekleyin.");
      const rows = cur(),
        rec = D.attendance.find((r) => r.date === d);
      await DB.put(
        "attendance",
        { ...rec, date: d, rows },
        rec ? "Yoklama düzeltildi" : "",
      );
      alert(rec ? "Yoklama düzeltildi." : "Yoklama kaydedildi.");
      draw();
    };
    $("#yp").onchange = (e) => {
      const id = e.target.value;
      if (!id) return ($("#yh").innerHTML = '<p class="muted">Geçmişini görmek istediğiniz personeli seçin.</p>');
      const L = D.attendance.filter((r) => r.rows[id]).sort((a, b) => b.date.localeCompare(a.date)),
        c = {};
      L.forEach((r) => (c[r.rows[id].c] = (c[r.rows[id].c] || 0) + 1));
      $("#yh").innerHTML = `<div class="chips">${Object.entries(c).map(([k, v]) => `<span class="pill">${esc(k)}: <b>${v}</b></span>`).join("") || ""}</div>${
        L.slice(0, 90)
          .map((r) => `<div class="kv"><b>${trD(r.date)}</b><span>${esc(r.rows[id].c)}${r.rows[id].n ? " — " + esc(r.rows[id].n) : ""}</span></div>`)
          .join("") || '<p class="muted">Kayıt yok.</p>'
      }`;
    };
    await draw();
  },
  "Personel",
);
