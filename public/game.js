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
const remaining = () =>
  categories()
    .map((_, i) => i)
    .filter((i) => !current().stars.includes(i));
function wheel() {
  let a = remaining(),
    step = 360 / a.length;
  return `<div class="wheel"><div class="disc" style="background:conic-gradient(from ${-step / 2}deg,${a.map((c, i) => colors[c] + " " + i * step + "deg " + (i + 1) * step + "deg").join(",")})">${a.map((c, i) => `<span style="transform:rotate(${i * step}deg) translateY(-145%) rotate(${-i * step}deg)">${c + 1}</span>`).join("")}</div><button data-action="spin">${t("Spin", "Dreh")}</button></div>
<p>${t("Drag the wheel or tap Spin", "Zieh am Rad oder tippe auf Dreh")}</p>`;
}
function play() {
  let p = current(),
    q = banks[s.mode][s.question],
    result = s.phase === "result",
    won = s.phase === "won";
  return `<section class="scores"><h2>Clever<em>Smart</em></h2>${s.players.map((o) => `<div class="score ${p === o ? "active" : ""}">${avatar(o)}<div>${label(o)}<div>${colors.map((c, i) => `<span style="color:${o.stars.includes(i) ? c : "#585482"}">★</span>`).join("")}</div></div></div>`).join("")}
${button("exit", t("End game", "Spiel beenden"), "exit")}</section>
<section class="panel board"><h2>${won ? "🏆 " : ""}${label(p)}${won ? t(" wins!", " gewinnt!") : ""}</h2>
${
  won
    ? `<img src="space.svg" alt="">${primary(t("Play again", "Noch mal spielen"))}`
    : s.phase === "wheel"
      ? wheel() +
        `<div class="key">${categories()
          .map(
            (c, i) =>
              `<div><b style="background:${colors[i]}">${p.stars.includes(i) ? "★" : i + 1}</b>${c}</div>`,
          )
          .join("")}</div>`
      : `<strong class="badge" style="background:${colors[q[0]]}">${categories()[q[0]]}</strong>
<h2 class="question">${q[2 + s.de]}</h2><div class="answers">${s.order.map((i) => button("answer" + i, (result ? (i === 0 ? "✓ " : s.pick === i ? "✕ " : "") : "") + escapeText(q[4 + s.de][i]), result ? (i === 0 ? "right" : s.pick === i ? "wrong" : "") : "", result ? "disabled" : "")).join("")}</div>
${result ? `<h3>${s.pick === 0 ? t("Correct! +1 star", "Richtig! +1 Stern") : t("The green answer is correct.", "Die grüne Antwort ist richtig.")}</h3>${primary(p.stars.length === 6 ? t("See results", "Ergebnis") : t("Pass to ", "Weiter an ") + label(s.players[(s.turn + 1) % s.players.length]))}` : ""}`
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
  if (s.phase === "wheel") bindWheel();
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
let spinning = false;
function bindWheel() {
  const disc = main.querySelector(".disc");
  let angle = 0,
    last;
  function bearing(e) {
    const r = disc.parentElement.getBoundingClientRect();
    return (
      (Math.atan2(
        e.clientY - r.y - r.height / 2,
        e.clientX - r.x - r.width / 2,
      ) *
        180) /
      Math.PI
    );
  }
  disc.onpointerdown = (e) => {
    if (!spinning) {
      last = bearing(e);
      disc.setPointerCapture(e.pointerId);
    }
  };
  disc.onpointermove = (e) => {
    if (spinning || !disc.hasPointerCapture(e.pointerId)) return;
    let next = bearing(e);
    angle += ((next - last + 540) % 360) - 180;
    last = next;
    disc.style.transform = "rotate(" + angle + "deg)";
  };
  disc.onpointerup = (e) => {
    if (disc.hasPointerCapture(e.pointerId)) spin(angle);
  };
}
function spin(angle = 0) {
  if (spinning) return;
  spinning = true;
  const a = remaining(),
    index = Math.floor(Math.random() * a.length),
    c = a[index];
  const disc = main.querySelector(".disc");
  disc.style.transition = "transform 1.5s cubic-bezier(.15,.55,.18,1)";
  disc.style.transform =
    "rotate(" +
    (Math.ceil(angle / 360) * 360 + 1080 - (index * 360) / a.length) +
    "deg)";
  setTimeout(() => {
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
    spinning = false;
    render();
  }, 1550);
}
function reset() {
  s.players.forEach((p) => (p.stars = []));
  s.phase = "setup";
  render();
}
main.onclick = (e) => {
  let a = e.target.closest("button")?.dataset.action;
  if (!a || spinning) return;
  let i = Number(a.slice(-1));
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
  if (a === "spin") return spin();
  if (a.startsWith("mode")) s.mode = i;
  if (a.startsWith("level")) s.level = i;
  if (a.startsWith("remove")) s.players.splice(i, 1);
  if (a === "add")
    s.players.push(
      player(colors.findIndex((_, id) => !s.players.some((p) => p.id === id))),
    );
  if (a.startsWith("answer") && s.phase === "question") {
    s.pick = i;
    if (!i) current().stars.push(banks[s.mode][s.question][0]);
    s.phase = "result";
  }
  if (a === "next") {
    if (s.phase === "won") return reset();
    if (s.phase === "setup")
      Object.assign(s, {
        turn: 0,
        phase: "wheel",
        decks: colors.map(() => []),
        last: [],
      });
    else if (current().stars.length === 6) s.phase = "won";
    else {
      s.turn = (s.turn + 1) % s.players.length;
      s.phase = "wheel";
    }
  }
  render();
};
lang.onclick = (e) => {
  if (!spinning && e.target.matches("button")) {
    s.de = Number(e.target.textContent === "DE");
    render();
  }
};
help.onclick = () => {
  if (spinning) return;
  dialog.innerHTML = `<h2>${t("How to play", "Spielregeln")}</h2><p>${t("Enter 2–6 names. Drag the dots to change turn order. Choose Classic for general knowledge or Lea’s Mode for medicine.", "Gebt 2–6 Namen ein. Zieht an den Punkten, um die Reihenfolge zu ändern. Wählt Klassisch für Allgemeinwissen oder Lea’s Mode für Medizin.")}</p><p>${t("Spin the wheel and tap one answer. A correct answer earns a star and removes that category from your wheel. Pass the iPad after every question. First to six stars wins!", "Dreht das Rad und tippt auf eine Antwort. Für jede richtige Antwort gibt es einen Stern und die Kategorie verschwindet vom eigenen Rad. Gebt das iPad nach jeder Frage weiter. Wer zuerst sechs Sterne hat, gewinnt!")}</p><p>${categories().join(" · ")}</p>${button("close", "OK", "primary")}`;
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
