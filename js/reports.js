App.reg(
  "raporlar",
  "Raporlar",
  "📑",
  async (el) => {
    const D = await DB.load(),
      t = today(),
      Ms = Object.values(Eng.M).filter((M) => M.rt),
      st = { m: [], from: addD(t, -30), to: t, p: "", off: {}, pf: null };
    let TB = [];
    const PRE = [
      ["İzin raporu", ["izin"]],
      ["Yoklama raporu", ["yoklama"]],
      ["Nöbet raporu", ["nobet"]],
      ["Eğitim raporu", ["egitim"]],
      ["Atış eğitimi raporu", ["atis"]],
      ["Mühimmat kullanım raporu", ["muhimmat"]],
      ["Namlu ölçüm raporu", ["namlu"]],
      [
        "Ölçüm uyarıları",
        ["namlu"],
        (r) => /UYARI/.test(r.res) || r.ver !== "Doğrulandı",
      ],
      [
        "Eksik / onay bekleyen atış raporları",
        ["atis"],
        (r) => r.status !== "Onaylandı" || !r.file,
      ],
      ["Takdir raporu", ["takdir"]],
      ["Disiplin kayıt raporu", ["disiplin"]],
      ["Malzeme raporu", ["malzeme", "zimmet"]],
      ["Araç bakım raporu", ["bakim", "ariza"]],
      ["Denetleme raporu", ["denetleme", "eksiklik"]],
      ["Görev takip raporu", ["gorev"]],
      ["Personel raporu", ["personel"]],
    ];
    el.innerHTML = `<h2>📑 Raporlama</h2><div class="warn">${DISC} Dışa aktarımlarda dosya içerikleri ve hassas/operasyonel ifadeler otomatik hariç tutulur.</div>
 <div class="panel"><h3>Hazır raporlar</h3><div class="tools">${PRE.map((p, i) => `<button class="ghost" data-pre="${i}">${p[0]}</button>`).join("")}</div></div>
 <div class="panel"><h3>Özel rapor</h3><div id="rmods" class="tools">${[["yoklama", "Yoklama"], ...Ms.map((m) => [m.id, m.title])].map(([id, l]) => `<label><input type="checkbox" class="rm" value="${id}"> ${esc(l)}</label>`).join("")}</div>
 <div class="tools"><label>Başlangıç <input type="date" id="rf" value="${st.from}"></label><label>Bitiş <input type="date" id="rt" value="${st.to}"></label><select id="rp"><option value="">Tüm personel</option>${D.personnel.map((p) => `<option value="${p.id}">${esc(Eng.nm(D, p.id))}</option>`).join("")}</select>
 <button class="ghost" data-r="0">Bugün</button><button class="ghost" data-r="7">Son 7 gün</button><button class="ghost" data-r="30">Son 30 gün</button></div><div id="rfd"></div></div>
 <div class="tools"><button id="rc">CSV</button><button id="rx">Excel</button><button id="rpdf">PDF / Yazdır</button></div><div class="panel"><canvas id="rch" height="70"></canvas></div><div id="rout"></div>`;
    const build = () => {
      const T = [],
        inR = (d) =>
          (!st.from || (d || "").slice(0, 10) >= st.from) &&
          (!st.to || (d || "").slice(0, 10) <= st.to);
      st.m.forEach((id) => {
        if (id === "yoklama") {
          const A = D.attendance
            .filter((r) => inR(r.date))
            .sort((a, b) => a.date.localeCompare(b.date));
          T.push({
            t: "Yoklama — kategori bazlı",
            h: ["Tarih", ...CAT],
            r: A.map((r) => [
              r.date,
              ...CAT.map(
                (c) => Object.values(r.rows).filter((x) => x.c === c).length,
              ),
            ]),
          });
          T.push({
            t: "Yoklama — personel bazlı",
            h: ["Personel", ...CAT],
            r: D.personnel
              .filter((p) => !st.p || p.id == st.p)
              .map((p) => [
                p.name,
                ...CAT.map(
                  (c) => A.filter((r) => r.rows[p.id]?.c === c).length,
                ),
              ]),
          });
          return;
        }
        const M = Eng.M[id];
        let X = D[M.store].filter(
          (r) =>
            (!M.dk || inR(r[M.dk])) &&
            (!st.p || !M.pk || [].concat(r[M.pk]).includes(+st.p)),
        );
        if (st.pf && st.pf.id === id) X = X.filter(st.pf.f);
        T.push(Eng.tab(M, X, D, st.off));
      });
      return T;
    };
    const out = () => {
      TB = build();
      $("#rout").innerHTML =
        TB.map(
          (x) =>
            `<div class="panel" style="overflow:auto"><h3>${esc(x.t)} (${x.r.length})</h3><table><thead><tr>${x.h.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${x.r
              .slice(0, 200)
              .map(
                (r) =>
                  `<tr>${r.map((c, i) => `<td data-l="${esc(x.h[i])}">${esc(c)}</td>`).join("")}</tr>`,
              )
              .join("")}</tbody></table></div>`,
        ).join("") || "Rapor için hazır rapor veya modül seçin.";
      Eng.chart("rch", {
        type: "bar",
        data: {
          labels: TB.map((x) => x.t),
          datasets: [
            {
              label: "Kayıt sayısı",
              data: TB.map((x) => x.r.length),
              backgroundColor: "#4b5d3a",
            },
          ],
        },
      });
    };
    const fields = () => {
      $("#rfd").innerHTML = st.m
        .filter((id) => id !== "yoklama")
        .map(
          (id) =>
            `<details><summary>${esc(Eng.M[id].title)} — alanlar</summary>${Eng.M[
              id
            ].fields
              .filter((f) => f.t !== "file")
              .map(
                (f) =>
                  `<label><input type="checkbox" class="rk" data-k="${id}.${f.k}"${st.off[id + "." + f.k] === false ? "" : " checked"}> ${esc(f.l)}</label>`,
              )
              .join(" ")}</details>`,
        )
        .join("");
    };
    const sync = () => {
      document
        .querySelectorAll(".rm")
        .forEach((x) => (x.checked = st.m.includes(x.value)));
      fields();
      out();
    };
    el.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.pre != null) {
        const p = PRE[b.dataset.pre];
        st.m = p[1];
        st.pf = p[2] ? { id: p[1][0], f: p[2] } : null;
        sync();
      }
      if (b.dataset.r != null) {
        st.to = t;
        st.from = addD(t, -b.dataset.r);
        $("#rf").value = st.from;
        $("#rt").value = st.to;
        out();
      }
    };
    el.onchange = (e) => {
      const x = e.target;
      if (x.classList.contains("rm")) {
        st.m = [...document.querySelectorAll(".rm:checked")].map(
          (i) => i.value,
        );
        st.pf = null;
        fields();
        out();
      } else if (x.classList.contains("rk")) {
        x.checked ? delete st.off[x.dataset.k] : (st.off[x.dataset.k] = false);
        out();
      } else if (x.id === "rf" || x.id === "rt" || x.id === "rp") {
        st.from = $("#rf").value;
        st.to = $("#rt").value;
        st.p = $("#rp").value;
        out();
      }
    };
    const q = (c) => `"${String(c).replace(/"/g, '""')}"`;
    $("#rc").onclick = () =>
      TB.length &&
      dl(
        "BYS_rapor.csv",
        new Blob(
          [
            "\ufeff" +
              DISC +
              "\n\n" +
              TB.map((x) =>
                [[x.t], x.h, ...x.r].map((r) => r.map(q).join(";")).join("\n"),
              ).join("\n\n"),
          ],
          { type: "text/csv" },
        ),
      );
    $("#rx").onclick = () => {
      if (!TB.length) return;
      const wb = XLSX.utils.book_new();
      TB.forEach((x, i) =>
        XLSX.utils.book_append_sheet(
          wb,
          XLSX.utils.aoa_to_sheet([[DISC], [], x.h, ...x.r]),
          (i + 1 + "-" + x.t).replace(/[\\\/?*\[\]:]/g, "").slice(0, 31),
        ),
      );
      XLSX.writeFile(wb, "BYS_rapor.xlsx");
    };
    $("#rpdf").onclick = () =>
      TB.length &&
      Eng.print(
        `BYS Raporu (${st.from} – ${st.to})`,
        TB.map(
          (x) =>
            `<h3>${esc(x.t)}</h3><table border="1" cellpadding="3" style="border-collapse:collapse;font-size:11px"><tr>${x.h.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${x.r.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`,
        ).join(""),
      );
    out();
  },
  "Yönetim",
);
