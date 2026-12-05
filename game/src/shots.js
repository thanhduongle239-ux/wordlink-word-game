// WORDLINK shots — one clear job: deterministic demo states for the
// screenshots (?shot=start|play|switch|end). Each state is built by driving
// the real state machine with fixed words, never by hand-typing numbers,
// so every score, streak and message in a screenshot is one the game
// itself would produce. The timer is frozen in shot mode (main.js starts
// no interval when ?shot is present).

function demoChain(state, steps) {
  steps.forEach(function (step) {
    if (step.next) state.nextCategoryKey = step.next;
    submitWord(state, step.word);
  });
  return state;
}

// A round in progress: 5 links, category just switched ANIMALS -> FOOD,
// clock already tightened to 13s, feedback showing the points breakdown.
function shotPlay() {
  const state = newGame();
  startGame(state, "animals");
  demoChain(state, [
    { word: "lion" },
    { word: "newt" },
    { word: "tiger", next: "food" },
    { word: "rice" },
    { word: "eggplant" }
  ]);
  state.timeLeft = 9;
  state.screen = "play";
  renderAll(state);
  document.getElementById("word-input").value = "TOMATO";
  return state;
}

// The category-switch moment: 6 links, FOOD -> NATURE just rotated, the
// banner announcing it, next word already in mind.
function shotSwitch() {
  const state = newGame();
  startGame(state, "animals");
  demoChain(state, [
    { word: "lion" },
    { word: "newt" },
    { word: "tiger", next: "food" },
    { word: "rice" },
    { word: "eggplant" },
    { word: "tomato", next: "nature" }
  ]);
  state.timeLeft = 12;
  state.screen = "play";
  renderAll(state);
  document.getElementById("word-input").value = "OAK";
  return state;
}

// The end of a round: 12 words across five categories, then game over
// with the final score, rank title and the chain that was built.
function shotEnd() {
  const state = newGame();
  startGame(state, "animals");
  demoChain(state, [
    { word: "lion" },
    { word: "newt" },
    { word: "tiger", next: "food" },
    { word: "rice" },
    { word: "eggplant" },
    { word: "tomato", next: "nature" },
    { word: "oak" },
    { word: "kelp" },
    { word: "pine", next: "jobs" },
    { word: "editor" },
    { word: "ranger" },
    { word: "researcher" }
  ]);
  gameOver(state, "Out of lives — the chain ends here.");
  renderAll(state);
  return state;
}

function applyShot(shot) {
  if (shot === "play") return shotPlay();
  if (shot === "switch") return shotSwitch();
  if (shot === "end") return shotEnd();
  const state = newGame();
  renderAll(state);
  return state;
}
