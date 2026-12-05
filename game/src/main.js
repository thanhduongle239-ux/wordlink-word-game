// WORDLINK main — one clear job: wire the screens together. It owns the
// event listeners, the 100ms timer loop, the keyboard shortcuts and the
// ?shot= demo states, and nothing else. Game logic lives in state.js,
// the rules in rules.js, the pixels in render.js.
//
// The smoke test reads window.CATEGORIES and the element ids btn-start,
// cat-name, word-input, word-form, chain-list, chain-count, hud-score,
// hud-lives, btn-hint, btn-skip and lastword, so those names never change.

window.CATEGORIES = CATEGORIES;

let state = newGame();
let timerId = null;

function startTimer() {
  stopTimer();
  timerId = window.setInterval(function () {
    const before = state.lives;
    const screenBefore = state.screen;
    tickTimer(state, 0.1);
    if (state.screen !== screenBefore) {
      playSound("over", state.muted);
      stopTimer();
    } else if (state.lives < before) {
      playSound("bad", state.muted);
    }
    renderAll(state);
  }, 100);
}

function stopTimer() {
  if (timerId !== null) { window.clearInterval(timerId); timerId = null; }
}

function beginGame() {
  state = newGame();
  state.muted = window.__wordlinkMuted === true;
  startGame(state);
  renderAll(state);
  startTimer();
  document.getElementById("word-input").focus();
}

function submitCurrentWord() {
  const input = document.getElementById("word-input");
  const typed = input.value;
  if (!typed.trim()) return;
  const livesBefore = state.lives;
  const hadBanner = state.banner;
  const ok = submitWord(state, typed);
  input.value = "";
  if (state.screen === "end") {
    playSound("over", state.muted);
    stopTimer();
  } else if (ok) {
    playSound(state.banner && state.banner !== hadBanner ? "switch" : "good", state.muted);
  } else if (state.lives < livesBefore) {
    playSound("bad", state.muted);
  }
  renderAll(state);
  if (state.screen === "play") input.focus();
}

function init() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (shot) {
    // Deterministic demo state for screenshots: no timer, no listeners
    // racing it. The game itself is untouched — this only picks a state.
    applyShot(shot);
    return;
  }

  renderAll(state);

  document.getElementById("btn-start").addEventListener("click", function () {
    ensureAudio();
    beginGame();
  });
  document.getElementById("btn-again").addEventListener("click", function () {
    beginGame();
  });
  document.getElementById("word-form").addEventListener("submit", function (e) {
    e.preventDefault();
    submitCurrentWord();
  });
  document.getElementById("btn-hint").addEventListener("click", function () {
    const hint = useHint(state);
    if (hint) document.getElementById("word-input").value = hint;
    renderAll(state);
    document.getElementById("word-input").focus();
  });
  document.getElementById("btn-skip").addEventListener("click", function () {
    if (useSkip(state)) renderAll(state);
    document.getElementById("word-input").focus();
  });
  document.getElementById("btn-sound").addEventListener("click", function () {
    state.muted = !state.muted;
    window.__wordlinkMuted = state.muted;
    renderAll(state);
  });
  document.addEventListener("keydown", function (e) {
    if (state.screen !== "play") return;
    // Never steal letters the player is typing into the word box.
    if (e.target && e.target.id === "word-input") return;
    if (e.key === "h" || e.key === "H") {
      const hint = useHint(state);
      if (hint) document.getElementById("word-input").value = hint;
      renderAll(state);
    } else if (e.key === "s" || e.key === "S") {
      if (useSkip(state)) renderAll(state);
    } else if (e.key === "m" || e.key === "M") {
      state.muted = !state.muted;
      window.__wordlinkMuted = state.muted;
      renderAll(state);
    }
  });
}

document.addEventListener("DOMContentLoaded", init);
