# CleverSmart

[Play on GitHub Pages](https://lennartkeller.github.io/cleversmart/)

A bilingual pass-and-play trivia game for 2–6 people sharing an iPad. Drag the handles to set turn order, then roll the die and tap a highlighted space or drag your piece there. Confirm the highlighted route. Everyone starts at the center. A ↻ space gives another roll and landing in the center lets you choose a category. Answer correctly at a ★ station to earn its colored slice. Every correct answer earns another roll. Pass the tablet after a miss. After collecting six slices (three in a quick game), land exactly in the center and answer a final question in a category chosen by the other players.

The game has 6,048 bilingual questions, including 120 picture questions. Classic, medicine and World Tour each have 2,016 questions. In every mode, each of the six categories has 84 questions at each difficulty (Easy, Medium, Hard and Expert). Classic’s Germany-only filter selects 720 of its questions, 30 per category and difficulty. World Tour covers food, drinks, landmarks, traditions, architecture and everyday culture.

Tap a player’s icon to change their piece and difficulty. EN and DE switch the entire game, including the current question and its explanation. Progress and names stay in local storage.

Open in Safari and use Share → Add to Home Screen. Launch once while online to cache the game for offline use.

## Player history

Open **Stats** on the setup screen for wins, completed games, accuracy, best streak and each player's questions. A new group can enter fresh names without losing anyone’s history. Returning players can tap a piece to reuse a saved name or type the same name in any seat. Capitalization and extra spaces do not matter. Blank names reuse the numbered seat’s history. Teams have separate records.

The shared deck favors questions the current player hasn't seen. Swapping a question counts as a view. Timeouts count as incorrect answers. Answers are saved even when a game ends early. History stays in this browser or installed app across updates. Anyone sharing it can view or clear a record. Clearing site data removes all records. History includes the prompts of imported cards even after removing a pack.

## Options

Choose teams to share pieces, set a 15, 30 or 60 second timer, or enable sounds and music. Each player gets one of each joker when enabled. Use 50:50 to remove two wrong answers, reroll before picking a destination, or change the category on an ordinary question. The timer continues when opening a scorecard or the rules. Germany-only play is available in Classic.

### Import a pack

Choose the mode first, then open Options and import a JSON file with up to 500 bilingual rows (300 KB maximum). Imported questions join the selected mode on this device. The Germany filter excludes custom questions. Use categories 0–5 in the order shown on the board and levels 0–3 for Easy through Expert. Put the correct answer first in both languages.

```json
[
  [0, 0, "Which city is on the Isar?", "Welche Stadt liegt an der Isar?", ["Munich","Berlin","Hamburg","Cologne"], ["München","Berlin","Hamburg","Köln"]]
]
```

## Development

Use Node 22 or newer. No package installation is required.

```sh
node build.mjs
node test.mjs
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080/. Rebuild after edits. The app checks for updates on launch and when it returns to the foreground. Use Options to see the build version or check manually. When an update is ready, choose **Reload now** on the setup screen. Active games continue uninterrupted.

The workflow builds on pull requests and publishes main through GitHub Pages. Select GitHub Actions under Settings → Pages.

## Questions

Append rows to the relevant bank in public/questions.js. Each row has this format.

```js
[categoryIndex, difficultyIndex, questionEN, questionDE, choicesEN, choicesDE]
```

Use the category order in game.js, starting at zero. Built-in difficulty runs from 0 (Easy) to 3 (Expert). Add bilingual explanations under the matching bank and row index in public/notes.js. Archived rows use -1 so older saved games can finish their current question. Supply four choices in matching order with the correct answer first. The game shuffles their positions and cycles each category deck independently. Keep existing row indices stable for saved games.

Nunito is bundled under the SIL Open Font License in public/LICENSE.txt.

## Writing questions

Check for the same fact across all modes, including questions that ask it in reverse. Write the prompt, choices and explanation in both languages. Give the same clues in each language and add a useful fact to the explanation. Keep Easy approachable without specialist training, including in medicine. Save technical detail for Hard and Expert.

Use alternatives from the same field and era, with similar levels of public recognition. If only one name is widely known, put that name in the question and ask about a detail instead. Keep units, grammatical forms and levels of detail consistent in both languages. Check that the question rules out every alternative.
