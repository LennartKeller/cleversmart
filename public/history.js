// Names follow players between seats. Anonymous seats and teams have separate identities.
function identity(p) {
  const key = p.name
    .normalize("NFC")
    .trim()
    .replace(/\s+/gu, " ")
    .toLowerCase();
  return (s.teams ? "team:" : "solo:") + (key ? "name:" + key : "seat:" + p.id);
}
function attachProfiles() {
  const people = (s.people ??= []);
  const taken = new Set();
  for (const p of s.players) {
    const key = identity(p);
    let person = people.find((v) => v.key === key && !taken.has(v));
    if (!person) {
      person = {
        key,
        name: p.name.trim(),
        id: p.id,
        teams: !!s.teams,
        games: 0,
        wins: 0,
        seen: {},
        best: 0,
      };
      people.push(person);
    }
    taken.add(person);
    p.person = people.indexOf(person);
  }
}
const lifetime = (p) => s.people[p.person];
function profileName(v) {
  return escapeText(
    v.name || (v.teams ? "Team " : t("Player ", "Spieler ")) + (v.id + 1),
  );
}
// Built-in banks are append-only. A replacement pack can reuse negative indices.
function cardKey(i, create = false) {
  if (i >= 0) return s.mode + ":" + i;
  const prompts = (s.prompts ??= []);
  const row = card(i);
  let id = prompts.findIndex((q) => q[2] === row[2] && q[3] === row[3]);
  if (id < 0 && create) id = prompts.push(row.slice(0, 4)) - 1;
  return s.mode + ":p" + id;
}
function showCard() {
  const seen = lifetime(current()).seen;
  const entry = (seen[cardKey(s.question, true)] ??= {
    views: 0,
    hits: 0,
    answers: 0,
  });
  entry.views++;
  entry.last = s.sequence = (s.sequence || 0) + 1;
  entry.result = null;
}
function answerCard(p, choice) {
  const person = lifetime(p);
  const entry = person.seen[cardKey(s.question)];
  entry.answers++;
  entry.hits += Number(choice === 0);
  entry.result = choice;
  person.best = Math.max(person.best, p.stats.best);
}
function draw(deck) {
  const seen = lifetime(current()).seen;
  // Keep the shuffled deck's tie order. Draw unseen cards first, then least recently seen.
  let best = deck.length - 1,
    oldest = Infinity;
  for (let n = best; n >= 0; n--) {
    const last = seen[cardKey(deck[n])]?.last || 0;
    if (last < oldest) {
      best = n;
      oldest = last;
    }
    if (!last) break;
  }
  return deck.splice(best, 1)[0];
}
function roster(p) {
  return (s.people || [])
    .map((v, i) => ({ v, i }))
    .filter(
      ({ v }) =>
        v.teams === !!s.teams &&
        (!p ||
          (v.name && !s.players.some((o) => o !== p && identity(o) === v.key))),
    );
}
function statsList() {
  const rows = roster()
    .map(({ v, i }) =>
      button(
        "stats-" + i,
        profileName(v) +
          " <span>" +
          Object.keys(v.seen).length +
          " " +
          t("seen", "gesehen") +
          " ›</span>",
        "soft",
      ),
    )
    .join("");
  return (
    '<section class="logbook"><h2>' +
    t("Statistics", "Statistik") +
    (s.teams ? " · Teams" : "") +
    "</h2><p>" +
    t(
      "Saved on this device. Use the same name next game to continue. Blank names track the numbered seat.",
      "Auf diesem Gerät gespeichert. Spielt mit demselben Namen weiter. Ohne Namen zählt der nummerierte Platz.",
    ) +
    "</p>" +
    rows +
    button("close", t("Done", "Fertig"), "primary") +
    "</section>"
  );
}
function statsPage(i, page = 0) {
  const person = s.people[i];
  const entries = Object.entries(person.seen).sort(
    (a, b) => b[1].last - a[1].last,
  );
  let hits = 0,
    total = 0;
  for (const [, v] of entries) {
    hits += v.hits;
    total += v.answers;
  }
  const size = 10;
  const rows = entries
    .slice(page * size, (page + 1) * size)
    .map(([key, v]) => {
      const [m, id] = key.split(":");
      const row = id.startsWith("p") ? s.prompts[id.slice(1)] : banks[m][id];
      const result =
        v.result === null
          ? t("Viewed", "Gesehen")
          : v.result === 0
            ? t("✓ Correct", "✓ Richtig")
            : v.result === 4
              ? t("Time up", "Zeit abgelaufen")
              : t("✕ Incorrect", "✕ Falsch");
      return `<article><small>${modes()[m]} · ${levels()[row[1]] || "–"} · ${result}</small>${picture(m, id)}${escapeText(row[2 + s.de])}<small>${v.views}× ${t("seen", "gesehen")} · ${v.hits}/${v.answers} ${t("correct", "richtig")}</small></article>`;
    })
    .join("");
  const metric = (n, title) => `<div><b>${n}</b>${title}</div>`;
  const nav = (n, title) => button("stats-" + i + "-" + n, title, "soft");
  return `<section class="logbook"><div class="setuphead">${button("library", "‹ " + t("All", "Alle"), "soft")}${button("close", t("Done", "Fertig"), "soft")}</div><h2>${profileName(person)}</h2>
 <div class="metrics">${metric(person.wins + "/" + person.games, t("Wins / games", "Siege / Spiele"))}${metric(hits + "/" + total, t("Correct", "Richtig"))}${metric(total ? Math.round((100 * hits) / total) + "%" : "–", t("Accuracy", "Trefferquote"))}${metric(person.best, t("Best streak", "Beste Serie"))}</div>
 <h3>${t("Questions seen", "Gesehene Fragen")} · ${entries.length}</h3>${rows}
 <div class="row">${page ? nav(page - 1, t("‹ Newer", "‹ Neuer")) : ""}${entries.length > (page + 1) * size ? nav(page + 1, t("Older ›", "Älter ›")) : ""}</div>
 ${button("forget-" + i, t("Clear this history", "Diese Statistik löschen"), "soft")}</section>`;
}
