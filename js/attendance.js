const CAT = [
  "Genel",
  "Kazan",
  "Kazan dışı gayrı",
  "Kazan içi gayrı",
  "Hazır",
  "İzinli",
  "Raporlu",
  "Görevlendirmede",
  "Kursta",
  "Diğer",
];
App.reg(
  "yoklama",
  "Günlük Yoklama",
  "✅",
  async (el) => {
    el.innerHTML = `<h2>✅ Günlük Yoklama</h2><div class="tools"><input type="date" id="yd" value="${today()}"><select id="ya"><option value="">Tümünü ayarla…</option>${CAT.map((c) => `<option>${c}</option>`).join("")}</select><button id="ys">Kaydet</button><select id="yp"></select></div>
 <div id="ysum" class="panel"></div><table><thead><tr><th>Personel</th><th>Kategori</th><th>Beyan / açıklama</th></tr></thead><tbody id="yb"></tbody></table><div id="yh"></div>`;
    let D;
    const sum = () => {
      const c = {};
      document
        .querySelectorAll(".yc")
        .forEach((s) => (c[s.value] = (c[s.value] || 0) + 1));
      $("#ysum").innerHTML =
        `<b>${esc($("#yd").value)}</b> — ` +
        (Object.entries(c)
          .map(([k, v]) => `${k}: ${v}`)
          .join(" · ") || "Personel yok");
    };
    const draw = async () => {
      D = await DB.load();
      const d = $("#yd").value,
        rows = D.attendance.find((r) => r.date === d)?.rows || {};
      $("#yp").innerHTML =
        '<option value="">Personel geçmişi…</option>' +
        D.personnel
          .map(
            (p) => `<option value="${p.id}">${esc(Eng.nm(D, p.id))}</option>`,
          )
          .join("");
      $("#yb").innerHTML =
        D.personnel
          .map((p) => {
            const leave = D.leave.some(
                (l) =>
                  l.p === p.id &&
                  l.status === "Onaylandı" &&
                  l.type !== "Saatlik izin" &&
                  l.start <= d &&
                  l.end >= d,
              );
            const x = rows[p.id] || {
              c: leave
                ? "İzinli"
                : ["Hazır", "İzinli", "Raporlu", "Kursta", "Görevlendirmede"].includes(p.status)
                  ? p.status
                  : p.status === "Görevde"
                    ? "Hazır"
                    : "Genel",
              n: "",
            };
            return `<tr><td data-l="Personel">${esc(Eng.nm(D, p.id))}</td><td data-l="Kategori"><select class="yc" data-p="${p.id}">${CAT.map((c) => `<option${c === x.c ? " selected" : ""}>${c}</option>`).join("")}</select></td><td data-l="Açıklama"><input data-n="${p.id}" value="${esc(x.n)}" maxlength="200" placeholder="Beyan / açıklama"></td></tr>`;
          })
          .join("") || "<tr><td>Önce personel ekleyin.</td></tr>";
      sum();
    };
    $("#yd").onchange = draw;
    $("#yb").onchange = sum;
    $("#ya").onchange = (e) => {
      if (e.target.value) {
        document
          .querySelectorAll(".yc")
          .forEach((s) => (s.value = e.target.value));
        sum();
      }
    };
    $("#ys").onclick = async () => {
      const d = $("#yd").value;
      if (!d) return;
      const rows = {};
      document
        .querySelectorAll(".yc")
        .forEach(
          (s) =>
            (rows[s.dataset.p] = {
              c: s.value,
              n: $(`[data-n="${s.dataset.p}"]`).value.trim(),
            }),
        );
      const rec = D.attendance.find((r) => r.date === d);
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
      $("#yh").innerHTML = id
        ? `<div class="panel"><h3>Yoklama geçmişi</h3>${
            D.attendance
              .filter((r) => r.rows[id])
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 60)
              .map(
                (r) =>
                  `<div>${r.date} — ${esc(r.rows[id].c)} ${esc(r.rows[id].n)}</div>`,
              )
              .join("") || "Kayıt yok."
          }</div>`
        : "";
    };
    await draw();
  },
  "Personel",
);
