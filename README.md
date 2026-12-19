# CleverSmart

[Play on GitHub Pages](https://lennartkeller.github.io/cleversmart/)

A bilingual pass-and-play trivia game for 2–6 people sharing an iPad. Drag the handles to set turn order, then roll the die and tap a highlighted space or drag your piece there. Confirm the highlighted route. Everyone starts at the center. A ↻ space gives another roll and landing in the center lets you choose a category. Answer correctly at a ★ station to earn its colored slice. Every correct answer earns another roll. Pass the tablet after a miss. After collecting all six slices, land exactly in the center and answer a final question in a category chosen by the other players.

The game includes 540 bilingual questions, with Germany-related topics in every category and difficulty. Each mode offers three difficulty levels. EN and DE switch the entire game, including the current question. Progress and names stay in local storage.

Open in Safari and use Share → Add to Home Screen. Launch once while online to cache the game for offline use.

## Development

Use Node 22 or newer. No package installation is required.

```sh
node build.mjs
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080/. Rebuild after edits and close existing tabs to activate the updated service worker.

The workflow builds on pull requests and publishes main through GitHub Pages. Select GitHub Actions under Settings → Pages.

## Questions

Append rows to the relevant bank in public/questions.js. Each row has this format.

```js
[categoryIndex, difficultyIndex, questionEN, questionDE, choicesEN, choicesDE]
```

Use the category order in game.js, starting at zero. Difficulty runs from 0 to 2. Archived rows use -1 so older saved games can finish their current question. Supply four choices in matching order with the correct answer first. The game shuffles their positions and cycles each category deck independently. Keep existing row indices stable for saved games.

Nunito is bundled under the SIL Open Font License in public/LICENSE.txt.
