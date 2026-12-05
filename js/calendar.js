App.reg(
  "takvim",
  "Takvim",
  "📅",
  async (el) => {
    el.innerHTML =
      '<h2>📅 Takvim</h2><div id="lg" class="tools"></div><div class="panel"><div id="cal"></div></div>';
    const D = await DB.load(),
      E = [],
      Ms = Object.values(Eng.M).filter((M) => M.ev);
    Ms.forEach((M) =>
      D[M.store].forEach((r) => {
        const e = M.ev(r, D);
        if (e)
          E.push({ ...e, color: M.c, extendedProps: { m: M.id, i: r.id } });
      }),
    );
    $("#lg").innerHTML = Ms.map(
      (M) =>
        `<span style="border-left:12px solid ${M.c};padding-left:5px">${esc(M.title)}</span>`,
    ).join("");
    if (!window.FullCalendar)
      return ($("#cal").textContent = "Takvim kütüphanesi yüklenemedi.");
    new FullCalendar.Calendar($("#cal"), {
      initialView: "dayGridMonth",
      firstDay: 1,
      height: "auto",
      events: E,
      headerToolbar: {
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek,timeGridDay",
      },
      buttonText: { today: "Bugün", month: "Ay", week: "Hafta", day: "Gün" },
      eventClick: (i) => {
        const M = Eng.M[i.event.extendedProps.m],
          r = D[M.store].find((x) => x.id === i.event.extendedProps.i);
        App.view(
          `<h3>${esc(i.event.title)}</h3><small>${esc(M.title)}</small>${Eng.detail(M, r, D)}`,
        );
      },
    }).render();
  },
  "Genel",
);
