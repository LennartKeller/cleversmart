// Setup options are stored with the match. Imported text never becomes markup.
const faces = [
  "🚀",
  "🪐",
  "🌙",
  "👽",
  "🛰️",
  "☄️",
  "🐙",
  "🦊",
  "🐋",
  "🐼",
  "🦄",
  "🌟",
];
const goal = () => (s.quick ? 3 : 6);
const levels = () => [
  t("Easy", "Leicht"),
  t("Medium", "Mittel"),
  t("Hard", "Schwer"),
  t("Expert", "Profi"),
];
const difficulty = (p) => p.level ?? s.level;
const enabled = (key, title) =>
  `<label class="choice"><input type="checkbox" data-option="${key}" ${s[key] ? "checked" : ""}>${title}</label>`;
function settings() {
  return `<h2>${t("Game options", "Spieloptionen")}</h2>
 <div class="options">
 <div class="updates" role="status">${updatePanel(true)}</div>
 ${enabled("quick", t("Quick game · 3 slices", "Kurzspiel · 3 Stücke"))}
 ${enabled("teams", t("Teams · share a piece", "Teams · gemeinsame Figur"))}
 ${enabled("jokers", t("50:50, reroll and category swap", "50:50, Neuwurf und Kategoriewechsel"))}
 ${enabled("sound", t("Sound effects", "Soundeffekte"))}
 ${enabled("music", t("Background music", "Hintergrundmusik"))}
 <label>${t("Question timer", "Zeit pro Frage")} <select id="timer">${[0, 15, 30, 60].map((n) => `<option value="${n}" ${s.seconds === n ? "selected" : ""}>${n ? n + " s" : t("Off", "Aus")}</option>`).join("")}</select></label>
 <h3>${t("Question pack", "Fragenpaket")}</h3>
 ${s.mode === 0 ? enabled("germany", t("Germany only", "Nur Deutschland")) : ""}
 <label class="file">${t("Import custom JSON", "Eigene JSON-Datei laden")}<input type="file" id="import" accept=".json,application/json"></label>
 <small>${t("Local only. Imported cards join the selected mode. See README for the format.", "Nur lokal. Die Karten ergänzen den gewählten Modus. Format siehe README.")}</small>
 <div id="import-status" role="status">${s.custom?.length ? s.custom.length + " " + t("cards", "Karten") + button("clearpack", t("Remove", "Entfernen")) : ""}</div></div>
 ${button("close", t("Done", "Fertig"), "primary")}`;
}
function profile(p) {
  const saved = roster(p)
    .map(({ v, i }) => button("reuse-" + i, profileName(v), "soft"))
    .join(" ");
  return `<h2>${label(p)}</h2>${saved ? "<h3>" + t("Saved names", "Gespeicherte Namen") + "</h3>" + saved : ""}<h3>${t("Personal difficulty", "Eigene Schwierigkeit")}</h3>
 <div class="profiles">${[t("Default", "Standard"), ...levels()].map((l, i) => button("setlevel" + i, l, "", `aria-pressed="${(p.level ?? -1) === i - 1}"`)).join("")}</div>
 <h3>${t("Piece", "Spielfigur")}</h3>
 <div class="faces">${["#", ...faces].map((face, i) => button("face" + i, face, "", `aria-pressed="${(p.face || 0) === i}"`)).join("")}</div>
 ${button("close", t("Done", "Fertig"), "primary")}`;
}
function validatePack(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 500) throw Error();
  for (const row of rows) {
    if (
      !Array.isArray(row) ||
      row.length !== 6 ||
      ![0, 1, 2, 3, 4, 5].includes(row[0]) ||
      ![0, 1, 2, 3].includes(row[1])
    )
      throw Error();
    for (const a of row.slice(4))
      if (!Array.isArray(a) || a.length !== 4 || new Set(a).size !== 4)
        throw Error();
    for (const x of row.slice(2).flat())
      if (typeof x !== "string" || !x.trim() || x.length > 240) throw Error();
  }
  return rows;
}
function bindOptions() {
  dialog.onchange = async (e) => {
    const el = e.target;
    if (el.dataset.option) {
      s[el.dataset.option] = el.checked;
      syncMusic();
      if (s.sound) tone(520);
    }
    if (el.id === "timer") s.seconds = Number(el.value);
    if (el.id === "import" && el.files[0]) {
      try {
        if (el.files[0].size > 300000) throw Error();
        s.custom = validatePack(JSON.parse(await el.files[0].text()));
        s.customMode = s.mode;
        dialog.innerHTML = settings();
      } catch {
        dialog.querySelector("#import-status").textContent = t(
          "Invalid pack. Check the README.",
          "Ungültige Datei. Bitte README prüfen.",
        );
      }
    }
    render();
  };
}
function emptyStats() {
  return { total: 0, right: 0, run: 0, best: 0, by: colors.map(() => [0, 0]) };
}
function record(p, c, correct) {
  const stats = (p.stats ??= emptyStats());
  stats.total++;
  stats.by[c][1]++;
  if (correct) {
    stats.right++;
    stats.by[c][0]++;
    stats.run++;
    stats.best = Math.max(stats.best, stats.run);
  } else stats.run = 0;
}
function results() {
  return `<div class="results">${s.players
    .map((p) => {
      const a = p.stats || emptyStats();
      const best = a.by
        .map(([hits, n], i) => ({ hits, rate: hits / n, i }))
        .filter((v) => v.hits)
        .sort((a, b) => b.rate - a.rate || b.hits - a.hits)[0];
      return `<article>${token(p)} <div>${label(p)} · ${a.right}/${a.total} ${a.total ? "(" + Math.round((100 * a.right) / a.total) + "%)" : ""}<small>${t("Best streak", "Beste Serie")} ${a.best} · ${t("Strongest", "Stärkste Kategorie")} ${best ? categories()[best.i] : "–"}</small></div></article>`;
    })
    .join("")}</div>`;
}
function card(index = s.question) {
  if (index < 0) return s.custom?.[-index - 1];
  return banks[s.mode][index];
}
function buildDeck(c, level, key) {
  const deck = banks[s.mode].flatMap(([cat, d], i) => {
    if (c !== cat || d !== level) return [];
    if (s.mode === 0 && s.germany && !germanCards.has(i)) return [];
    return [i];
  });
  if (s.customMode === s.mode && !(s.mode === 0 && s.germany))
    s.custom?.forEach(([cat, d], i) => {
      if (cat === c && level === d) deck.push(-1 - i);
    });
  const recent = s.history?.[key] || [];
  // Draw from the end. Prefer unseen pictures, then unseen text, then oldest cards.
  const priority = (i) =>
    recent.includes(i)
      ? recent.indexOf(i) - recent.length
      : illustrations[s.mode][i] !== undefined
        ? 2
        : i < 0
          ? 1
          : 0;
  return shuffle(deck).sort((a, b) => priority(a) - priority(b));
}
function explanation() {
  const text = notes[s.mode][s.question]?.[s.de];
  return text ? `<p class="fact">${escapeText(text)}</p>` : "";
}
function picture(mode = s.mode, index = s.question) {
  const tile = illustrations[mode][index];
  if (tile === undefined) return "";
  if (tile >= 12) {
    const sheet = tile >= 24 ? "cards3.jpg" : "cards2.jpg";
    const idx = tile >= 24 ? tile - 24 : tile - 12;
    const rows = tile >= 24 ? 2 : 4;
    const col = idx % 3,
      row = Math.floor(idx / 3);
    return `<div class="art" style="aspect-ratio:1/1"><div class="tile" role="img" aria-label="${t("Picture question", "Bilderfrage")}" style="background-image:url(${sheet});background-size:300% ${rows * 100}%;background-position:${(col * 100) / 2}% ${(row * 100) / (rows - 1)}%"></div></div>`;
  }
  const row = Math.floor(tile / 4);
  // Atlas bands have different heights. Position each crop relative to the remaining image height.
  const height = [341, 307, 376][row],
    top = [0, 341, 648][row];
  const labels =
    tile === 6
      ? [
          [18, 45, t("Kidney", "Niere")],
          [46, 86, t("Ureter", "Harnleiter")],
        ]
      : tile === 7
        ? [
            [33, 52, t("Lens", "Linse")],
            [85, 56, t("Optic nerve", "Sehnerv")],
          ]
        : [];
  const show = s.phase === "result" && labels.length > 0;
  return `<div class="art" style="aspect-ratio:384/${height}"><div class="tile" role="img" aria-label="${t("Picture question", "Bilderfrage")}" style="background-size:400% ${102400 / height}%;background-position:${((tile % 4) * 100) / 3}% ${(top * 100) / (1024 - height)}%"></div>${show ? labels.map(([x, y], i) => `<b style="left:${x}%;top:${y}%">${i + 1}</b>`).join("") : ""}</div>${show ? `<small class="legend">${labels.map(([, , name], i) => i + 1 + " · " + name).join("　")}</small>` : ""}`;
}
let clockId;
function countdown() {
  if (typeof window === "undefined") return;
  clearInterval(clockId);
  if (s.phase !== "question" || !s.deadline) return;
  const update = () => {
    const remaining = Math.ceil((s.deadline - Date.now()) / 1000);
    if (remaining <= 0) {
      clearInterval(clockId);
      dialog.close();
      answer(4);
      render();
      return;
    }
    const el = main.querySelector("time");
    if (el) el.textContent = remaining + " s";
  };
  clockId = setInterval(update, 200);
  update();
}
let audioContext, musicId;
function tone(freq, duration = 0.11, volume = 0.05) {
  if (!window.AudioContext) return;
  const ctx = (audioContext ??= new AudioContext());
  if (ctx.state === "suspended") ctx.resume();
  const note = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime;
  note.frequency.value = freq;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  note.connect(gain);
  gain.connect(ctx.destination);
  note.start();
  note.stop(now + duration);
}
function syncMusic() {
  clearInterval(musicId);
  if (!s.music || document.hidden) return;
  let n = 0;
  const tick = () =>
    tone(
      [
        196, 294, 392, 494, 440, 330, 247, 294, 220, 330, 392, 523, 494, 392,
        294, 247,
      ][n++ % 16],
      1.6,
      0.018,
    );
  tick();
  musicId = setInterval(tick, 670);
}
const motion = () =>
  typeof window !== "undefined" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let busy = false;
async function animateMove(path) {
  const pawn = main.querySelector(".pawn>.token");
  if (!pawn || !motion()) return;
  const origin = spaces[path[0]],
    width = main.querySelector(".orbit").clientWidth;
  const frames = path.map((i) => ({
    transform: `translate(${((spaces[i].x - origin.x) * width) / 100}px,${((spaces[i].y - origin.y) * width) / 100}px)`,
  }));
  busy = true;
  try {
    await pawn.animate(frames, {
      duration: 170 * (path.length - 1),
      easing: "ease-in-out",
      fill: "forwards",
    }).finished;
  } finally {
    busy = false;
  }
}
function celebrate() {
  if (!motion()) return;
  const burst = document.createElement("div");
  burst.className = "burst";
  document.body.append(burst);
  for (let i = 0; i < 34; i++) {
    const bit = document.createElement("b");
    bit.style.background = colors[i % 6];
    burst.append(bit);
    const x = Math.random() * 100 - 50;
    bit.animate(
      [
        { transform: "translate(0,0)" },
        {
          transform: `translate(${x * 0.65}vw,-${Math.random() * 40 + 10}vh) rotate(200deg)`,
          offset: 0.35,
        },
        { transform: `translate(${x}vw,65vh) rotate(600deg)` },
      ],
      {
        duration: 900 + Math.random() * 600,
        easing: "ease-out",
        fill: "forwards",
      },
    );
  }
  setTimeout(() => burst.remove(), 1600);
}

// Opposite faces add to seven. Rotate the chosen face toward the viewer.
async function rollDie(value) {
  const rotations = [
    [0, 0],
    [0, 90],
    [90, 0],
    [-90, 0],
    [0, -90],
    [0, 180],
  ];
  const [x, y] = rotations[value - 1];
  const stage = document.createElement("div");
  stage.className = "stage";
  stage.innerHTML = `<div class="tumble"><div class="cube">${rotations.map(([a, b], i) => `<span style="transform:rotateX(${a}deg) rotateY(${b}deg) translateZ(33px)">${"⚀⚁⚂⚃⚄⚅"[i]}</span>`).join("")}</div></div>`;
  main.querySelector(".orbit").append(stage);
  const tumble = stage.firstChild;
  busy = true;
  try {
    tumble.animate(
      [
        { transform: "translate(-90px,18px)" },
        { transform: "translate(-35px,-72px)", offset: 0.32 },
        { transform: "translate(-12px,0)", offset: 0.62 },
        { transform: "translate(-5px,-16px)", offset: 0.78 },
        { transform: "translate(0,0)" },
      ],
      { duration: 680, easing: "ease-out" },
    );
    await tumble.firstChild.animate(
      [
        { transform: "rotateX(0deg) rotateY(0deg)" },
        {
          transform: `rotateX(${720 - x}deg) rotateY(${720 - y}deg)`,
          offset: 0.76,
        },
        { transform: `rotateX(${720 - x}deg) rotateY(${720 - y}deg)` },
      ],
      { duration: 850, easing: "ease-out" },
    ).finished;
  } finally {
    busy = false;
    stage.remove();
    render();
  }
}
