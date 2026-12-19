const main = document.querySelector("main"),
  dialog = document.querySelector("dialog");
const colors = [
  "#68ceff",
  "#ff997e",
  "#c5a1ff",
  "#64e1ba",
  "#ffcb59",
  "#ff91c0",
];
let s = JSON.parse(localStorage.getItem("clever-v1")) || {
  de: 0,
  mode: 0,
  level: 1,
  players: [0, 1].map(player),
  phase: "setup",
};
// Rebuild medicine decks after regrading. Existing question indices stay valid.
if (!s.regraded) {
  if (s.mode && s.level) s.decks = colors.map(() => []);
  s.regraded = true;
}
if (s.phase === "wheel") s.phase = "board";
s.players.forEach((p, i) => (p.at ??= i * 3));
function player(id) {
  return { id, name: "", stars: [] };
}
const t = (en, de) => (s.de ? de : en);
const name = (p) => p.name.trim() || t("Player ", "Spieler ") + (p.id + 1);
const escapeText = (str) =>
  str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const label = (p) => escapeText(name(p));
const categories = () =>
  (s.mode
    ? t(
        "Anatomy|Senses|Heart & blood|Microbes|Nutrition|Medical history",
        "Anatomie|Sinne|Herz & Blut|Mikroben|Ernährung|Medizingeschichte",
      )
    : t(
        "Geography|History|Arts & Literature|Science & Nature|Sports & Leisure|Entertainment",
        "Erdkunde|Geschichte|Kunst & Literatur|Wissen & Natur|Sport & Freizeit|Unterhaltung",
      )
  ).split("|");
const save = () => localStorage.setItem("clever-v1", JSON.stringify(s));
const current = () => s.players[s.turn];
const avatar = (p) => `<i style="background:${colors[p.id]}"></i>`;
const button = (action, text, classes = "", attrs = "") =>
  `<button data-action="${action}" class="${classes}" ${attrs}>${text}</button>`;
const primary = (text) => button("next", text + " <span>→</span>", "primary");
const modes = () => [t("Classic", "Klassisch"), "Lea’s Mode"];
function setup() {
  return `<section class="hero"><h1>Clever<br><em>Smart</em></h1><p>${t("Pass & play trivia", "Quiz zum Weiterreichen")}</p><img src="space.svg" alt=""></section>
<section class="panel"><h2>${t("New game", "Neues Spiel")}</h2>
<h3>${t("Game mode", "Spielmodus")}</h3>
<div class="row">${modes()
    .map((m, i) =>
      button(
        "mode" + i,
        `<b>${i ? "🩺" : "🌍"}</b><strong>${m}<small>${i ? t("Medicine", "Medizin") : t("General trivia", "Allgemeinwissen")}</small></strong>`,
        "mode",
        `aria-pressed="${s.mode === i}"`,
      ),
    )
    .join("")}</div>
<h3>${t("Difficulty", "Schwierigkeit")}</h3><div class="row">${[t("Easy", "Leicht"), t("Medium", "Mittel"), t("Hard", "Schwer")].map((l, i) => button("level" + i, `<small>${"★".repeat(i + 1)}</small>${l}`, "level", `aria-pressed="${s.level === i}"`)).join("")}</div>
<h3>${t("Players", "Spieler")} <sub>${s.players.length}/6</sub></h3>
<div class="players">${s.players.map((p, i) => `<div class="person"><button class="grip" data-index="${i}" aria-label="${t("Move down", "Nach unten")}">⠿</button>${avatar(p)}<input maxlength="18" aria-label="${t("Name", "Name")} ${i + 1}" placeholder="${label({ ...p, name: "" })}" value="${escapeText(p.name)}">${s.players.length > 2 ? button("remove" + i, "×", "remove", 'aria-label="' + t("Remove", "Entfernen") + '"') : ""}</div>`).join("")}</div>
${s.players.length < 6 ? button("add", "＋ " + t("Add player", "Spieler hinzufügen"), "add") : ""}
${primary(t("Start game", "Spiel starten"))}</section>`;
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const hub = 72;
if (!s.radial) {
  s.players.forEach((p) => (p.at = hub));
  s.roll = 0;
  s.radial = true;
}
// Each sector has seven rim spaces and a five-space path to the hub.
const spaces = Array.from({ length: hub + 1 }, (_, i) => {
  const rim = i < 42,
    sector = rim ? Math.floor(i / 7) : Math.floor((i - 42) / 5);
  const offset = rim ? i % 7 : (i - 42) % 5;
  const angle = ((rim ? i / 7 : sector) * Math.PI) / 3;
  const radius = i === hub ? 0 : rim ? 46 : 39 - offset * 7.3;
  return {
    x: 50 + radius * Math.sin(angle),
    y: 50 - radius * Math.cos(angle),
    station: rim && offset === 0,
    bonus: rim && [2, 5].includes(offset),
    category: (sector + (rim ? [0, 3, 0, 1, 4, 0, 2][offset] : offset + 1)) % 6,
    links: [],
  };
});
function connect(a, b) {
  spaces[a].links.push(b);
  spaces[b].links.push(a);
}
for (let i = 0; i < 42; i++) connect(i, (i + 1) % 42);
for (let sector = 0; sector < 6; sector++) {
  let prev = sector * 7;
  for (let j = 0; j < 5; j++) {
    const next = 42 + sector * 5 + j;
    connect(prev, next);
    prev = next;
  }
  connect(prev, hub);
}
function moves() {
  const paths = new Map();
  function walk(at, left, path) {
    if (!left) {
      paths.set(at, path);
      return;
    }
    for (const next of spaces[at].links)
      if (!path.includes(next)) walk(next, left - 1, [...path, next]);
  }
  if (s.roll) walk(current().at, s.roll, [current().at]);
  return paths;
}
function token(p) {
  return `<b class="token" style="--player:${colors[p.id]}">${t("P", "S")}${p.id + 1}</b>`;
}
function sliceKey(p) {
  return `<div class="key">${categories()
    .map((name, i) => {
      const owned = p.stars.includes(i);
      return `<div class="${owned ? "owned" : ""}"><b style="background:${colors[i]}">${i + 1}</b>${name}<span aria-label="${owned ? t("Collected", "Gesammelt") : t("Missing", "Fehlt")}">${owned ? "✓" : "○"}</span></div>`;
    })
    .join("")}</div>`;
}
function score(o) {
  const fills = colors.map(
    (c, i) =>
      (o.stars.includes(i) ? c : "#51497c") +
      " " +
      i * 60 +
      "deg " +
      (i + 1) * 60 +
      "deg",
  );
  const earned = o.stars.map((i) => categories()[i]).join(" · ");
  return button(
    "score" + o.id,
    `${token(o)}<span class="summary">${label(o)}<small>${earned || t("No slices yet", "Noch keine Stücke")}</small></span><span class="pie" style="background:conic-gradient(${fills.join(",")})"></span><strong>${o.stars.length}/6</strong> ›`,
    "score " + (current() === o ? "active" : ""),
    'aria-haspopup="dialog"',
  );
}
function destination(i) {
  if (i === hub) return t("Center", "Mitte");
  const v = spaces[i];
  return v.bonus
    ? t("Roll again", "Noch mal würfeln")
    : (v.station ? "★ " : "") + categories()[v.category];
}
let preview = null;
function board() {
  const targets = moves(),
    path = targets.get(preview) || [];
  const tracks = spaces
    .flatMap((p, i) =>
      p.links
        .filter((j) => j > i)
        .map(
          (j) =>
            `<line x1="${p.x}" y1="${p.y}" x2="${spaces[j].x}" y2="${spaces[j].y}"/>`,
        ),
    )
    .join("");
  const route = path.map((i) => spaces[i].x + "," + spaces[i].y).join(" ");
  const prompt = s.roll
    ? t(
        "Tap a destination or drag your piece",
        "Ziel antippen oder Figur ziehen",
      )
    : current().stars.length === 6
      ? t("Reach the center for the final", "Zum Finale in die Mitte")
      : spaces[current().at].bonus
        ? t("Bonus roll!", "Bonuswurf!")
        : t("★ Earn a slice · ↻ Roll again", "★ Tortenstück · ↻ Noch mal");
  const controls = path.length
    ? button("confirm", s.roll + " · " + destination(preview) + " →", "rollbar")
    : s.roll
      ? `<strong>${s.roll} · ${prompt}</strong>`
      : button("roll", "⚄ " + t("Roll", "Würfeln"), "rollbar") +
        `<span>${prompt}</span>`;
  return `<div class="orbit"><svg viewBox="0 0 100 100">${tracks}<polyline points="${route}" fill="none" stroke="#ffdf53" stroke-width="2.5" class="path"/></svg>${spaces
    .map(({ x, y, station, bonus, category: c }, i) => {
      const here = current().at === i,
        legal = targets.has(i);
      const others = s.players.filter((o) => o !== current() && o.at === i);
      const content = here
        ? token(current())
        : i === hub
          ? "✦"
          : bonus
            ? "↻"
            : station
              ? current().stars.includes(c)
                ? "✓"
                : "★"
              : c + 1;
      const classes = [
        here && "pawn",
        legal && "legal",
        station && "station",
        i === hub && "hub",
        path.includes(i) && "route",
        preview === i && "target",
      ]
        .filter(Boolean)
        .join(" ");
      return `<button class="space ${classes}" data-action="move${i}" style="left:${x}%;top:${y}%;background:${i === hub ? "#ffda5d" : bonus ? "#fff" : colors[c]}" aria-label="${here ? label(current()) : destination(i)}" ${legal || here ? "" : "disabled"}>${content}<div>${others.map(token).join("")}</div></button>`;
    })
    .join("")}</div><div class="controls">${controls}</div>`;
}
function chooseCategory() {
  return `<h3>${s.final ? t("Final challenge · Other players choose", "Finale · Die anderen wählen") : t("Choose your category", "Wähle deine Kategorie")}</h3><div class="answers">${categories()
    .map((c, i) =>
      button("choose" + i, c, "", `style="background:${colors[i]}"`),
    )
    .join("")}</div>`;
}
function play() {
  let p = current(),
    q = banks[s.mode][s.question],
    result = s.phase === "result",
    won = s.phase === "won";
  return `<section class="scores"><h2>Clever<em>Smart</em></h2>${s.players.map(score).join("")}
${button("exit", t("End game", "Spiel beenden"), "exit")}</section>
<section class="panel board"><h2>${won ? "🏆 " : token(p) + " "}${label(p)}${won ? t(" wins!", " gewinnt!") : ""}</h2>
${
  won
    ? `<img src="space.svg" alt="">${primary(t("Play again", "Noch mal spielen"))}`
    : s.phase === "choose"
      ? chooseCategory()
      : s.phase === "board"
        ? board() + sliceKey(p)
        : `<strong class="badge" style="background:${colors[q[0]]}">${s.forSlice ? "★ " : ""}${categories()[q[0]]}</strong>
<h2 class="question">${q[2 + s.de]}</h2><div class="answers">${s.order.map((i) => button("answer" + i, (result ? (i === 0 ? "✓ " : s.pick === i ? "✕ " : "") : "") + escapeText(q[4 + s.de][i]), result ? (i === 0 ? "right" : s.pick === i ? "wrong" : "") : "", result ? "disabled" : "")).join("")}</div>
${result ? `<h3>${s.final && !s.pick ? t("You won!", "Gewonnen!") : s.pick === 0 ? (s.forSlice ? t("Correct! Slice earned!", "Richtig! Ein Tortenstück gewonnen!") : t("Correct! Roll again.", "Richtig! Würfle noch mal.")) : t("The green answer is correct.", "Die grüne Antwort ist richtig.")}</h3>${primary(s.final && s.pick === 0 ? t("See results", "Ergebnis") : s.pick === 0 ? t("Roll again", "Noch mal würfeln") : t("Pass to ", "Weiter an ") + label(s.players[(s.turn + 1) % s.players.length]))}` : ""}`
}
</section>`;
}
function render() {
  save();
  document.documentElement.lang = t("en", "de");
  Array.from(lang.children).forEach((b, i) =>
    b.setAttribute("aria-pressed", i === s.de),
  );
  main.className = s.phase === "setup" ? "" : "playing";
  main.innerHTML = s.phase === "setup" ? setup() : play();
  if (s.phase === "board") bindBoard();
  if (s.phase === "setup") bindPlayers();
}
function bindPlayers() {
  main.querySelectorAll("input").forEach(
    (el, i) =>
      (el.oninput = () => {
        s.players[i].name = el.value;
        save();
      }),
  );
  main.querySelectorAll(".grip").forEach((el, i) => {
    let start;
    el.onpointerdown = (e) => {
      start = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (el.hasPointerCapture(e.pointerId))
        el.parentElement.style.transform =
          "translateY(" + (e.clientY - start) + "px)";
    };
    el.onpointercancel = () => render();
    el.onpointerup = (e) => {
      let delta = e.clientY - start;
      move(
        Math.abs(delta) < 6
          ? (i + 1) % s.players.length
          : i + Math.round(delta / (el.parentElement.offsetHeight + 8)),
      );
    };
    el.onclick = (e) => {
      if (!e.detail) move((i + 1) % s.players.length);
    };
    function move(j) {
      s.players.splice(Math.max(0, j), 0, s.players.splice(i, 1)[0]);
      render();
    }
  });
}
function bindBoard() {
  const confirm = main.querySelector('[data-action="confirm"]');
  if (confirm)
    confirm.onpointerup = (e) => {
      if (
        e.pointerType === "touch" &&
        document.elementFromPoint(e.clientX, e.clientY) === confirm
      )
        move(preview);
    };
  const pawn = main.querySelector(".pawn");
  if (!s.roll) return;
  let x, y;
  pawn.onpointerdown = (e) => {
    x = e.clientX;
    y = e.clientY;
    pawn.setPointerCapture(e.pointerId);
  };
  pawn.onpointermove = (e) => {
    if (!pawn.hasPointerCapture(e.pointerId)) return;
    pawn.style.translate = e.clientX - x + "px " + (e.clientY - y) + "px";
  };
  pawn.onpointercancel = () => (pawn.style.translate = "");
  pawn.onpointerup = (e) => {
    pawn.style.translate = "";
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest(".legal");
    if (target) selectMove(Number(target.dataset.action.slice(4)));
  };
}
function selectMove(i) {
  if (!moves().has(i)) return;
  if (preview === i) return move(i);
  preview = i;
  render();
}
function move(i) {
  preview = null;
  if (!moves().has(i)) return;
  current().at = i;
  s.roll = 0;
  const c = spaces[i].category;
  s.forSlice = spaces[i].station && !current().stars.includes(c);
  s.final = i === hub && current().stars.length === 6;
  if (i === hub) {
    s.phase = "choose";
    return render();
  }
  if (spaces[i].bonus) return render();
  ask(c);
}
function ask(c) {
  let deck = s.decks[c];
  if (!deck.length) {
    deck = s.decks[c] = shuffle(
      banks[s.mode].flatMap(([cat, d], i) =>
        cat === c && d === s.level ? [i] : [],
      ),
    );
    if (deck.at(-1) === s.last[c]) deck.unshift(deck.pop());
  }
  s.question = s.last[c] = deck.pop();
  s.order = shuffle([0, 1, 2, 3]);
  s.phase = "question";

  render();
}
function reset() {
  preview = null;
  s.final = false;
  s.players.forEach((p, i) => {
    p.stars = [];
    p.at = hub;
  });
  s.roll = 0;
  s.phase = "setup";
  render();
}
main.onclick = (e) => {
  let a = e.target.closest("button")?.dataset.action;
  if (!a) return;
  let i = Number(a.slice(-1));
  if (a.startsWith("score")) {
    const o = s.players.find((player) => player.id === i);
    dialog.innerHTML = `<h2>${token(o)} ${label(o)}</h2><p>${t("Slices collected", "Gesammelte Stücke")} · ${o.stars.length}/6</p>${sliceKey(o)}${button("close", t("Back to game", "Zurück zum Spiel"), "primary")}`;
    dialog.showModal();
    return;
  }
  if (a === "exit") {
    dialog.innerHTML =
      "<h2>" +
      t("End this game?", "Spiel beenden?") +
      "</h2>" +
      button("close", t("Keep playing", "Weiterspielen")) +
      button("reset", t("End game", "Spiel beenden"), "primary");
    dialog.showModal();
    return;
  }
  if (a === "roll" && !s.roll) s.roll = 1 + Math.floor(Math.random() * 6);
  if (a === "confirm") return move(preview);
  if (a.startsWith("choose") && s.phase === "choose") return ask(i);
  if (a.startsWith("move")) return selectMove(Number(a.slice(4)));
  if (a.startsWith("mode")) s.mode = i;
  if (a.startsWith("level")) s.level = i;
  if (a.startsWith("remove")) s.players.splice(i, 1);
  if (a === "add")
    s.players.push(
      player(colors.findIndex((_, id) => !s.players.some((p) => p.id === id))),
    );
  if (a.startsWith("answer") && s.phase === "question") {
    s.pick = i;
    if (!i && s.forSlice) current().stars.push(banks[s.mode][s.question][0]);
    s.phase = "result";
  }
  if (a === "next") {
    if (s.phase === "won") return reset();
    if (s.phase === "setup") s.players.forEach((p, i) => (p.at = hub));
    if (s.phase === "setup")
      Object.assign(s, {
        turn: 0,
        phase: "board",
        decks: colors.map(() => []),
        last: [],
      });
    else if (s.final && s.pick === 0) s.phase = "won";
    else {
      if (s.pick !== 0) s.turn = (s.turn + 1) % s.players.length;
      s.phase = "board";
    }
  }
  render();
};
lang.onpointerup = lang.onclick = (e) => {
  if (e.target.matches("button")) {
    const next = Number(e.target.textContent === "DE");
    if (s.de === next) return;
    s.de = next;
    render();
  }
};
help.onclick = () => {
  dialog.innerHTML = `<h2>${t("How to play", "Spielregeln")}</h2><p>${t("Enter 2–6 names. Drag the dots to change turn order. Choose Classic for general knowledge or Lea’s Mode for medicine.", "Gebt 2–6 Namen ein. Zieht an den Punkten, um die Reihenfolge zu ändern. Wählt Klassisch für Allgemeinwissen oder Lea’s Mode für Medizin.")}</p><p>${t("Roll the die. Tap a lit space or drag your piece to preview the full roll, then confirm. ↻ gives a bonus roll. At the center you choose a category. Only ★ stations award slices. Answer correctly there to collect that color. Any correct answer lets you roll again. After a miss, pass the iPad. With six slices, land exactly on the center. The other players pick your final category. Answer correctly to win!", "Würfelt, tippt auf ein helles Feld oder zieht die Figur dorthin und bestätigt den Weg. ↻ gibt einen Bonuswurf. In der Mitte wählt ihr die Kategorie. Nur auf ★ gibt es für die richtige Antwort ein Tortenstück der jeweiligen Farbe. Nach jeder richtigen Antwort würfelt ihr erneut. Bei einer falschen Antwort gebt ihr das iPad weiter. Mit sechs Farben müsst ihr genau in der Mitte landen. Die anderen wählen die Kategorie der Finalfrage. Wer sie richtig beantwortet, gewinnt!")}</p><p>${categories().join(" · ")}</p>${button("close", "OK", "primary")}`;
  dialog.showModal();
};
dialog.onclick = (e) => {
  if (e.target.matches("button")) {
    dialog.close();
    if (e.target.dataset.action === "reset") reset();
  }
};
render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
