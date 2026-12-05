// WORDLINK rules — one clear job: decide whether a word links, and what
// it is worth. Pure functions only: no DOM, no timers, no state.
//
// The link rule: the word must (1) start with the required letter, (2)
// belong to the current category, (3) be at least 3 letters, (4) not have
// been played already. Every rejection names its exact reason, so the
// player always knows what to fix.

const MIN_WORD_LENGTH = 3;
const LINKS_PER_CATEGORY = 3;
const RARE_LETTERS = ["Q", "J", "X", "Z"];
const LONG_WORD_LENGTH = 8;
const LONG_WORD_BONUS = 20;
const HINT_COST = 10;
const SKIPS_PER_GAME = 3;
const START_LIVES = 3;

function cleanWord(raw) {
  return String(raw || "").trim().toLowerCase();
}

function lastLetterOf(word) {
  return word.slice(-1).toUpperCase();
}

// The streak multiplier: x1 under 5 in a row, x2 from 5, x3 from 10.
function multiplierFor(streakAfter) {
  if (streakAfter >= 10) return 3;
  if (streakAfter >= 5) return 2;
  return 1;
}

// The clock tightens as the chain grows: 15s, then 13s, 11s, never below 9s.
function timeLimitFor(linksPlayed) {
  if (linksPlayed >= 15) return 9;
  if (linksPlayed >= 10) return 11;
  if (linksPlayed >= 5) return 13;
  return 15;
}

function isRareLetter(letter) {
  return RARE_LETTERS.indexOf(letter) !== -1;
}

// Points for one accepted word. Returns the total plus the breakdown the
// feedback line shows, so the player sees exactly how the score was made.
function pointsFor(word, streakAfter) {
  const letters = word.length;
  const mult = multiplierFor(streakAfter);
  let base = letters * 10 * mult;
  let rare = 0;
  let longBonus = 0;
  if (isRareLetter(word[0].toUpperCase())) {
    rare = base; // rare starting letter doubles the word
    base = base * 2;
  }
  if (letters >= LONG_WORD_LENGTH) {
    longBonus = LONG_WORD_BONUS;
    base = base + longBonus;
  }
  const parts = [letters + " letters x 10"];
  if (mult > 1) parts.push("STREAK x" + mult);
  if (rare > 0) parts.push("RARE x2");
  if (longBonus > 0) parts.push("LONG WORD +" + longBonus);
  return { total: base, breakdown: parts.join(" · ") };
}

// Validate one typed word against the live game. `state` carries
// categoryKey, requiredLetter and the set of used words.
function validateWord(raw, state) {
  const word = cleanWord(raw);
  if (!word) return { ok: false, reason: "Type a word first." };
  if (word.length < MIN_WORD_LENGTH) {
    return { ok: false, reason: '"' + word.toUpperCase() + '" is too short — 3 letters or more.' };
  }
  if (!/^[a-z]+$/.test(word)) {
    return { ok: false, reason: "Letters only — no spaces, numbers or symbols." };
  }
  if (word[0].toUpperCase() !== state.requiredLetter) {
    return { ok: false, reason: '"' + word.toUpperCase() + '" must start with ' + state.requiredLetter + "." };
  }
  if (state.used.has(word)) {
    return { ok: false, reason: '"' + word.toUpperCase() + '" is already in your chain.' };
  }
  if (!wordSetFor(state.categoryKey).has(word)) {
    return { ok: false, reason: '"' + word.toUpperCase() + '" is not in ' + CATEGORIES[state.categoryKey].label + "." };
  }
  return { ok: true, word: word };
}

// All unused words in this category that could legally follow now.
function continuationsFor(categoryKey, requiredLetter, used) {
  return CATEGORIES[categoryKey].words.filter(function (w) {
    return w[0].toUpperCase() === requiredLetter && !used.has(w);
  });
}

// Is there any legal next word in this category for this letter?
function hasContinuation(categoryKey, requiredLetter, used) {
  return continuationsFor(categoryKey, requiredLetter, used).length > 0;
}

// A hint is one legal next word, longest first (long words score more).
function findHintWord(categoryKey, requiredLetter, used) {
  const options = continuationsFor(categoryKey, requiredLetter, used);
  if (!options.length) return null;
  options.sort(function (a, b) { return b.length - a.length; });
  return options[0];
}

// Pick the next category: any category except the current one that still
// has a legal word for the required letter (so the shift never dead-ends).
function pickNextCategory(currentKey, requiredLetter, used) {
  const others = categoryKeys().filter(function (k) { return k !== currentKey; });
  const playable = others.filter(function (k) { return hasContinuation(k, requiredLetter, used); });
  const pool = playable.length ? playable : others;
  return pool[Math.floor(Math.random() * pool.length)];
}

// A fresh required letter that actually has a legal word in this category.
function pickFreshLetter(categoryKey, used, avoidLetter) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter(function (L) {
    return L !== avoidLetter && hasContinuation(categoryKey, L, used);
  });
  if (!letters.length) return null;
  return letters[Math.floor(Math.random() * letters.length)];
}

// End-of-game rank title from the final score.
function rankTitleFor(score) {
  if (score >= 1500) return "WORDLINK LEGEND";
  if (score >= 1000) return "CHAIN MASTER";
  if (score >= 600) return "LINK BUILDER";
  if (score >= 300) return "WORD SPROUT";
  return "FIRST LINKS";
}
