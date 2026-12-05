App.reg(
  "takvim",
  "Takvim",
  "📅",
  async (el) => {
    el.innerHTML = `<div class="ph"><h2>📅 Takvim ve Ajanda</h2><button id="cadd">+ Not / etkinlik ekle</button></div>
 <p class="muted">Takvimde bir güne veya (Hafta/Gün görünümünde) bir saate tıklayarak ya da sürükleyerek hızlıca saatli not ekleyebilirsiniz. Önemli tarihler ve doğum günleri (personel kartındaki doğum tarihinden otomatik) her yıl tekrar eder.</p>
 <div id="lg" class="legend"></div><div class="calw"><div class="panel"><div id="cal"></div></div><div class="panel" id="cag"></div></div>`;
    let D = await DB.load(),
      cal;
    const off = new Set(jp(localStorage.bysCalOff, [])),
      Ms = Object.values(Eng.M).filter((M) => M.ev || M.evs),
      SRC = Ms.map((M) => [M.id, M.title, M.c || "#666"]);
    const gen = (from, to) => {
      const E = [];
      Ms.forEach((M) => {
        if (off.has(M.id)) return;
        D[M.store].forEach((r) => {
          const L = M.evs ? M.evs(r, D, from, to) : [M.ev(r, D)];
          L.filter(Boolean).forEach((e) =>
            E.push({ ...e, color: e.color || M.c, extendedProps: { m: M.id, i: r.id } }),
          );
        });
      });
      return E;
    };
    const legend = () =>
      ($("#lg").innerHTML = SRC.map(
        ([id, t, c]) =>
          `<label class="lgi${off.has(id) ? " off" : ""}"><input type="checkbox" value="${id}"${off.has(id) ? "" : " checked"}><i style="background:${c}"></i>${esc(t)}</label>`,
      ).join(""));
    const side = () => {
      const t = today(),
        L = gen(t, addD(t, 8))
          .filter((e) => e.start.slice(0, 10) >= t)
          .sort((a, b) => a.start.localeCompare(b.start));
      let last = "";
      $("#cag").innerHTML = `<h3>Önümüzdeki 7 gün</h3>${
        L.map((e) => {
          const d = e.start.slice(0, 10),
            h = d !== last ? `<h4>${d === t ? "Bugün" : d === addD(t, 1) ? "Yarın" : new Date(d + "T12:00").toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}</h4>` : "";
          last = d;
          return `${h}<a class="li ev" href="javascript:void 0" data-m="${e.extendedProps.m}" data-i="${e.extendedProps.i}" style="border-left-color:${e.color}"><span>${esc(e.title)}</span><small>${e.start.length > 10 ? e.start.slice(11, 16) + (e.end && e.end.length > 10 ? "–" + e.end.slice(11, 16) : "") : "Tüm gün"}</small></a>`;
        }).join("") || '<p class="muted">Yaklaşan etkinlik yok.</p>'
      }`;
    };
    const refresh = async () => {
      D = await DB.load();
      cal?.refetchEvents();
      side();
    };
    const open = (m, i) => {
      const M = Eng.M[m],
        r = D[M.store].find((x) => x.id == i);
      if (r) Eng.show(M, r, refresh);
    };
    const add = (pre = {}) => Eng.form(Eng.M.ajanda, null, refresh, { date: today(), ...pre });
    legend();
    side();
    $("#cadd").onclick = () => add();
    $("#lg").onchange = (e) => {
      const id = e.target.value;
      e.target.checked ? off.delete(id) : off.add(id);
      localStorage.bysCalOff = JSON.stringify([...off]);
      legend();
      refresh();
    };
    $("#cag").onclick = (e) => {
      const a = e.target.closest("[data-m]");
      if (a) open(a.dataset.m, a.dataset.i);
    };
    if (!window.FullCalendar)
      return ($("#cal").textContent = "Takvim kütüphanesi yüklenemedi.");
    cal = new FullCalendar.Calendar($("#cal"), {
      initialView: localStorage.bysCalView || "dayGridMonth",
      locale: "tr",
      firstDay: 1,
      height: "auto",
      selectable: true,
      selectLongPressDelay: 350,
      nowIndicator: true,
      dayMaxEvents: 4,
      events: (info, ok) => ok(gen(ymd(info.start), ymd(info.end))),
      headerToolbar: {
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek,timeGridDay,listMonth",
      },
      buttonText: { today: "Bugün", month: "Ay", week: "Hafta", day: "Gün", list: "Ajanda" },
      allDayText: "Tüm gün",
      noEventsText: "Bu dönemde etkinlik yok",
      moreLinkText: (n) => `+${n} daha`,
      slotMinTime: "06:00:00",
      scrollTime: "08:00:00",
      slotLabelFormat: { hour: "2-digit", minute: "2-digit", hour12: false },
      eventTimeFormat: { hour: "2-digit", minute: "2-digit", hour12: false },
      datesSet: (a) => (localStorage.bysCalView = a.view.type),
      select: (s) => {
        cal.unselect();
        add(
          s.allDay
            ? { date: ymd(s.start) }
            : { date: ymd(s.start), ts: hm(s.start), te: hm(s.end) },
        );
      },
      eventClick: (i) => {
        i.jsEvent.preventDefault();
        open(i.event.extendedProps.m, i.event.extendedProps.i);
      },
    });
    cal.render();
  },
  "Genel",
);
