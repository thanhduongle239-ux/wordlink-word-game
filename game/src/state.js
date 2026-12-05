// WORDLINK state — one clear job: the game state machine. It owns the
// score, lives, streak, chain, category, timer and turn flow, and nothing
// else. Rendering lives in render.js; this file never touches the DOM.
//
// Flow: newGame() -> startGame(seedCategory) -> submitWord() / useHint() /
// useSkip() / onTimeout() -> rotateCategory() every 3 links in one
// category -> gameOver() at 0 lives. A dead end (no legal word for the
// required letter) never costs a life: the category shifts for free.

function newGame() {
  return {
    screen: "start", // start | play | end
    score: 0,
    best: loadBest(),
    lives: START_LIVES,
    streak: 0,
    bestStreak: 0,
    links: 0, // accepted words this game
    linksInCategory: 0,
    categoryKey: "animals",
    nextCategoryKey: "food",
    requiredLetter: "L",
    used: new Set(),
    chain: [], // { word, points, categoryKey }
    longestWord: "",
    timeLeft: 15,
    timeLimit: 15,
    skipsLeft: SKIPS_PER_GAME,
    feedback: "",
    feedbackKind: "", // good | bad | info
    banner: "", // big one-line announcement (category switch, speed up)
    endReason: "",
    muted: false
  };
}

function loadBest() {
  try {
    return Number(window.localStorage.getItem("wordlink-best") || 0) || 0;
  } catch (e) { return 0; }
}

function saveBest(score) {
  try { window.localStorage.setItem("wordlink-best", String(score)); } catch (e) { /* private mode */ }
}

// The opening move: a fixed seed word per category, so a new game always
// starts from a letter that has plenty of continuations.
function startGame(state, categoryKey) {
  const key = categoryKey || categoryKeys()[Math.floor(Math.random() * categoryKeys().length)];
  state.screen = "play";
  state.categoryKey = key;
  state.nextCategoryKey = pickNextCategory(key, "A", new Set());
  state.requiredLetter = CATEGORIES[key].words[0][0].toUpperCase();
  state.linksInCategory = 0;
  state.timeLimit = timeLimitFor(0);
  state.timeLeft = state.timeLimit;
  state.feedback = "First word: any " + CATEGORIES[key].label + " word starting with " + state.requiredLetter + ".";
  state.feedbackKind = "info";
  state.banner = "";
  return state;
}

function loseLife(state, reason) {
  state.lives -= 1;
  state.streak = 0;
  state.feedback = reason;
  state.feedbackKind = "bad";
  state.timeLeft = state.timeLimit;
  if (state.lives <= 0) gameOver(state, reason);
  return state;
}

function gameOver(state, reason) {
  state.screen = "end";
  state.lives = 0;
  state.endReason = reason || "Out of lives — the chain ends here.";
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.score);
    state.isNewBest = true;
  } else {
    state.isNewBest = false;
  }
  return state;
}

// Accept one typed word. Returns true when the word linked.
function submitWord(state, raw) {
  if (state.screen !== "play") return false;
  const check = validateWord(raw, state);
  if (!check.ok) {
    loseLife(state, check.reason + "  −1 life.");
    return false;
  }
  const word = check.word;
  state.links += 1;
  state.streak += 1;
  if (state.streak > state.bestStreak) state.bestStreak = state.streak;
  const pts = pointsFor(word, state.streak);
  state.score += pts.total;
  state.used.add(word);
  state.chain.push({ word: word, points: pts.total, categoryKey: state.categoryKey });
  if (word.length > state.longestWord.length) state.longestWord = word;
  state.linksInCategory += 1;
  state.requiredLetter = lastLetterOf(word);
  state.feedback = "Nice! " + word.toUpperCase() + " +" + pts.total + "  ·  " + pts.breakdown;
  state.feedbackKind = "good";

  // Clock tightens at 5 and 10 links — announce it once, when it changes.
  const newLimit = timeLimitFor(state.links);
  if (newLimit < state.timeLimit) {
    state.timeLimit = newLimit;
    state.banner = "SPEED UP! Only " + newLimit + " seconds a word now.";
  } else {
    state.banner = "";
  }
  state.timeLeft = state.timeLimit;

  // Category rotates every 3 links — or sooner if this letter dead-ends.
  if (state.linksInCategory >= LINKS_PER_CATEGORY) {
    rotateCategory(state, "CATEGORY SWITCH! Now: ");
  } else if (!hasContinuation(state.categoryKey, state.requiredLetter, state.used)) {
    rotateCategory(state, "No " + CATEGORIES[state.categoryKey].label + " word starts with " + state.requiredLetter + " — category shifts! Now: ");
  }
  return true;
}

function rotateCategory(state, bannerPrefix) {
  const next = state.nextCategoryKey;
  state.categoryKey = next;
  state.nextCategoryKey = pickNextCategory(next, state.requiredLetter, state.used);
  state.linksInCategory = 0;
  state.banner = (bannerPrefix || "CATEGORY SWITCH! Now: ") + CATEGORIES[next].icon + " " + CATEGORIES[next].label;
  // If even the new category has no word for this letter, hand the player
  // a fresh letter instead of a dead end.
  if (!hasContinuation(state.categoryKey, state.requiredLetter, state.used)) {
    const fresh = pickFreshLetter(state.categoryKey, state.used, state.requiredLetter);
    if (fresh) {
      state.requiredLetter = fresh;
      state.banner += "  ·  Fresh letter: " + fresh;
    }
  }
  return state;
}

// HINT: fills the input with a legal word for −10 points. Never a life.
function useHint(state) {
  if (state.screen !== "play") return null;
  const hint = findHintWord(state.categoryKey, state.requiredLetter, state.used);
  if (!hint) {
    state.feedback = "No hint — no " + CATEGORIES[state.categoryKey].label + " word starts with " + state.requiredLetter + ". Try SKIP.";
    state.feedbackKind = "bad";
    return null;
  }
  state.score = Math.max(0, state.score - HINT_COST);
  state.feedback = "Hint: " + hint.toUpperCase() + "  (−" + HINT_COST + " pts)";
  state.feedbackKind = "info";
  return hint;
}

// SKIP: a new required letter that has a legal word (3 per game, no life).
function useSkip(state) {
  if (state.screen !== "play" || state.skipsLeft <= 0) return false;
  const fresh = pickFreshLetter(state.categoryKey, state.used, state.requiredLetter);
  if (!fresh) return false;
  state.skipsLeft -= 1;
  state.requiredLetter = fresh;
  state.timeLeft = state.timeLimit;
  state.feedback = "Skipped! Your word must now start with " + fresh + ". (" + state.skipsLeft + " skips left)";
  state.feedbackKind = "info";
  state.banner = "";
  return true;
}

// One timer tick (called every 100ms by main.js). A timeout costs a life.
function tickTimer(state, dtSeconds) {
  if (state.screen !== "play") return state;
  state.timeLeft -= dtSeconds;
  if (state.timeLeft <= 0) {
    loseLife(state, "Time! No word in " + state.timeLimit + " seconds.  −1 life.");
  }
  return state;
}
