// WORDLINK render — one clear job: turn game state into what the player
// sees. Every number, word and message on screen comes from here, so a
// screenshot always shows the true game: the category, the required
// letter, the chain, the score and the feedback for the last move.

function $(id) { return document.getElementById(id); }

function showScreen(name) {
  ["start", "play", "end"].forEach(function (n) {
    $("screen-" + n).style.display = n === name ? "block" : "none";
  });
}

function heartsFor(lives) {
  let out = "";
  for (let i = 0; i < START_LIVES; i++) out += i < lives ? "♥" : "♡";
  return out;
}

function dotsFor(linksInCategory) {
  let out = "";
  for (let i = 0; i < LINKS_PER_CATEGORY; i++) {
    out += i < linksInCategory ? "●" : "○";
  }
  return out;
}

// Start screen: category chips with live word counts, best score.
function renderStart(state) {
  const chips = $("cat-chips");
  chips.innerHTML = "";
  categoryKeys().forEach(function (key) {
    const cat = CATEGORIES[key];
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.innerHTML = cat.icon + " " + cat.label + " · " + cat.words.length + " words";
    chips.appendChild(chip);
  });
  $("start-best").textContent = "Best score: " + state.best;
}

// Play screen: HUD, category banner, timer, required letter, chain.
function renderPlay(state) {
  const cat = CATEGORIES[state.categoryKey];
  $("hud-score").textContent = state.score;
  $("hud-streak").textContent = "×" + multiplierFor(state.streak);
  $("hud-best").textContent = state.best;
  $("hud-lives").textContent = heartsFor(state.lives);

  const banner = $("cat-banner");
  banner.style.background = cat.color;
  $("cat-name").textContent = cat.icon + " " + cat.label;
  $("cat-prompt").textContent = cat.prompt;
  const left = LINKS_PER_CATEGORY - state.linksInCategory;
  $("cat-count").textContent = "CATEGORY — CHANGES IN " + left + (left === 1 ? " LINK" : " LINKS");
  $("cat-dots").textContent = dotsFor(state.linksInCategory);
  const next = CATEGORIES[state.nextCategoryKey];
  $("next-cat").textContent = "Next up: " + next.icon + " " + next.label;

  const announce = $("banner");
  if (state.banner) {
    announce.textContent = state.banner;
    announce.style.display = "block";
  } else {
    announce.style.display = "none";
  }

  updateTimer(state);

  const last = state.chain.length ? state.chain[state.chain.length - 1].word.toUpperCase() : "—";
  $("lastword").innerHTML = "Last word: <b>" + last + "</b> — your word must start with <b>" + state.requiredLetter + "</b>";
  $("letter-tile").textContent = state.requiredLetter;
  $("letter-tile").style.background = cat.color;

  const input = $("word-input");
  input.placeholder = "Type a " + cat.label.toLowerCase() + " word starting with " + state.requiredLetter + "…";
  $("btn-skip").textContent = "⏭ SKIP (" + state.skipsLeft + ")";
  $("btn-sound").textContent = state.muted ? "🔇 MUTED" : "🔊 SOUND";

  const fb = $("feedback");
  fb.textContent = state.feedback || "";
  fb.className = "feedback " + (state.feedbackKind || "");

  $("chain-count").textContent = state.chain.length;
  const list = $("chain-list");
  list.innerHTML = "";
  state.chain.forEach(function (entry, i) {
    const li = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = "cdot";
    dot.style.background = CATEGORIES[entry.categoryKey].color;
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = "#" + (i + 1);
    const wd = document.createElement("span");
    wd.className = "wd";
    wd.textContent = entry.word.toUpperCase();
    const pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = "+" + entry.points;
    li.appendChild(dot);
    li.appendChild(num);
    li.appendChild(wd);
    li.appendChild(pts);
    list.appendChild(li);
  });
}

function updateTimer(state) {
  const pct = Math.max(0, Math.min(100, (state.timeLeft / state.timeLimit) * 100));
  const fill = $("timer-fill");
  fill.style.width = pct + "%";
  fill.style.background = pct > 50 ? "#34d399" : pct > 25 ? "#fbbf24" : "#f87171";
  $("timer-text").textContent = Math.ceil(Math.max(0, state.timeLeft)) + "s";
}

// End screen: final score, stats, rank title and the chain that was built.
function renderEnd(state) {
  $("end-title").textContent = "CHAIN BROKEN!";
  $("end-reason").textContent = state.endReason;
  $("end-newbest").style.display = state.isNewBest ? "block" : "none";
  $("end-score").textContent = state.score;
  $("end-words").textContent = state.chain.length;
  $("end-longest").textContent = (state.longestWord || "—").toUpperCase();
  $("end-streak").textContent = state.bestStreak;
  $("end-rank").textContent = "🏅 Rank: " + rankTitleFor(state.score);
  $("end-best").textContent = "Best score: " + state.best;
  const recap = state.chain.slice(0, 8).map(function (e) { return e.word.toUpperCase(); }).join(" → ");
  $("end-chain").textContent = state.chain.length > 8
    ? "Your chain: " + recap + " → … (" + state.chain.length + " words)"
    : "Your chain: " + (recap || "—");
}

function renderAll(state) {
  showScreen(state.screen);
  if (state.screen === "start") renderStart(state);
  if (state.screen === "play") renderPlay(state);
  if (state.screen === "end") renderEnd(state);
}
