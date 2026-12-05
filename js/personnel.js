(() => {
  const ST = ["Hazır", "İzinli", "Raporlu", "Kursta", "Görevlendirmede"],
    RK = [
      "Er",
      "Onbaşı",
      "Çavuş",
      "Uzman Çavuş",
      "Asb.Açvş",
      "Asb.Çvş.",
      "Asb.Kd.Çvş.",
      "Asb.Kd.Üçvş.",
      "Asb.Kd.Üçvş.",
      "Asb.Kd.Bçvş.",
      "Asb.Kd.Bçvş.",
      "Teğmen",
      "Üsteğmen",
      "Yüzbaşı",
      "Binbaşı",
    ];
  const sel = (n, a, v) =>
    `<select name="${n}">${a.map((x) => `<option${x === v ? " selected" : ""}>${x}</option>`).join("")}</select>`;
  const inp = (n, v, t = "text", r = "") =>
    `<input name="${n}" type="${t}" value="${esc(v)}" ${r}>`;
  const fld = (l, h) => `<label>${l}${h}</label>`;
  const form = (p, done) =>
    App.modal(
      `<form><h3>${p.id ? "Personeli düzenle" : "Yeni personel"}</h3>
 ${fld("Adı soyadı", inp("name", p.name, "text", "required maxlength=60"))}${fld("Rütbe", sel("rank", RK, p.rank))}
 ${fld("Personel kodu", inp("code", p.code, "text", "required maxlength=20"))}
 ${fld("Görevi", inp("role", p.role, "text", "maxlength=60"))}${fld("Görev unvanı", inp("title", p.title, "text", "maxlength=60"))}
 ${fld("Birimi", inp("unit", p.unit, "text", "maxlength=60"))}${fld("Göreve başlama tarihi", inp("start", p.start, "date"))}${fld("Durum", sel("status", ST, p.status))}
 <div class="row"><button>Kaydet</button><button type="button" class="ghost" data-x>İptal</button></div></form>`,
      async (v) => {
        v.name = v.name.trim();
        v.code = v.code.trim();
        if (!v.name || !v.code) return "Ad soyad ve personel kodu zorunludur.";
        if (
          (await DB.all("personnel")).some(
            (x) => x.code === v.code && x.id !== p.id,
          )
        )
          return "Bu personel kodu zaten kayıtlı.";
        await DB.put("personnel", { ...p, ...v });
        done();
      },
    );

  App.reg("personel", "Personel", "👤", (el) => {
    el.innerHTML = `<h2>Personel</h2><div class="warn">Yalnızca kurgusal/deneme verisi girin; gerçek kimlik veya hassas bilgi girilmemelidir.</div>
 <div class="tools"><input id="pq" type="search" placeholder="Ad, kod, görev, birim ara…" value="${esc(App.q)}">
 <select id="pf"><option value="">Tüm durumlar</option>${ST.map((x) => `<option>${x}</option>`).join("")}</select>
 <select id="ps"><option value="name">Ada göre</option><option value="rank">Rütbeye göre</option><option value="unit">Birime göre</option><option value="start">Başlama tarihine göre</option></select>
 <button id="pa">+ Yeni personel</button></div>
 <table><thead><tr><th>Ad soyad</th><th>Rütbe</th><th>Kod</th><th>Görev</th><th>Birim</th><th>Durum</th><th></th></tr></thead><tbody id="pl"></tbody></table>`;
    const draw = async () => {
      const q = $("#pq").value.toLowerCase(),
        f = $("#pf").value,
        s = $("#ps").value;
      const R = (await DB.all("personnel"))
        .filter(
          (p) =>
            (!f || p.status === f) &&
            (!q ||
              [p.name, p.code, p.role, p.title, p.unit, p.rank]
                .join(" ")
                .toLowerCase()
                .includes(q)),
        )
        .sort((a, b) =>
          String(a[s] || "").localeCompare(String(b[s] || ""), "tr"),
        );
      $("#pl").innerHTML =
        R.map(
          (
            p,
          ) => `<tr><td data-l="Ad soyad">${esc(p.name)}</td><td data-l="Rütbe">${esc(p.rank)}</td><td data-l="Kod">${esc(p.code)}</td><td data-l="Görev">${esc(p.role)}</td><td data-l="Birim">${esc(p.unit)}</td><td data-l="Durum">${esc(p.status)}</td>
   <td><button data-a="e" data-id="${p.id}">Düzenle</button> <button class="danger" data-a="d" data-id="${p.id}">Sil</button></td></tr>`,
        ).join("") || "<tr><td>Kayıt bulunamadı.</td></tr>";
    };
    $("#pq").oninput = $("#pf").onchange = $("#ps").onchange = draw;
    $("#pa").onclick = () => form({}, draw);
    $("#pl").onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const p = (await DB.all("personnel")).find((x) => x.id == b.dataset.id);
      if (!p) return;
      if (b.dataset.a === "e") form(p, draw);
      else if (confirm(`"${p.name}" kaydı silinsin mi?`)) {
        await DB.del("personnel", p.id);
        draw();
      }
    };
    draw();
  });
})();
