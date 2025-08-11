const gridEl = document.getElementById("grid");
const movesEl = document.querySelector(".moves");
const matchesEl = document.querySelector(".matches");
const timerEl = document.querySelector(".timer");
const bestEl = document.querySelector(".best");
const difficultySelect = document.getElementById("difficulty");
const previewSelect = document.getElementById("previewLen");
const newGameBtn = document.getElementById("newGame");
const pauseBtn = document.getElementById("pauseBtn");
const hintBtn = document.getElementById("hintBtn");
const soundToggle = document.getElementById("soundToggle");
const winOverlay = document.getElementById("winOverlay");
const summaryP = document.querySelector(".summary");
const playAgainBtn = document.getElementById("playAgain");
const closeDialogBtn = document.getElementById("closeDialog");

let cols = 4;
let totalPairs = 8;
let cards = [];
let first = null,
  second = null;
let lock = false;
let matches = 0,
  moves = 0;
let timer = null,
  seconds = 0;
let isPaused = false;
let previewTimeout = null;

const EMOJI_POOL = [
  "😀",
  "😁",
  "😂",
  "🤣",
  "😎",
  "😍",
  "😘",
  "😅",
  "🤩",
  "😉",
  "🙂",
  "😇",
  "🤠",
  "🤖",
  "👻",
  "💩",
  "🐶",
  "🐱",
  "🐭",
  "🐹",
  "🐰",
  "🦊",
  "🐻",
  "🐼",
  "🐨",
  "🐯",
  "🦁",
  "🐮",
  "🐷",
  "🐸",
  "🐵",
  "🐔",
  "🍏",
  "🍎",
  "🍊",
  "🍌",
  "🍉",
  "🍇",
  "🍓",
  "🍒",
  "🍑",
  "🍍",
  "🥭",
  "🥝",
  "🍅",
  "🥑",
  "🍆",
  "🌽",
  "⚽",
  "🏀",
  "🏈",
  "🎾",
  "🎲",
  "🎮",
  "🎸",
  "🎹",
  "🎺",
  "🎷",
  "🎯",
  "🎳",
  "🚗",
  "✈️",
  "🚀",
  "🛸",
];

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
}

function playBeep(freq = 660, duration = 0.06) {
  if (!soundToggle.checked) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.value = 0.02;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    setTimeout(() => {
      o.stop();
      ctx.close();
    }, duration * 1000);
  } catch (e) {}
}

function configureFromUI() {
  cols = Number(difficultySelect.value);
  totalPairs = (cols * cols) / 2;
  gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
}

function buildCards() {
  const pool = shuffle([...EMOJI_POOL]).slice(0, totalPairs);
  const pairset = shuffle([...pool, ...pool]);
  cards = pairset.map((emoji, i) => ({ id: i, emoji }));
}

function renderGrid() {
  gridEl.innerHTML = "";
  cards.forEach((c) => {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.id = c.id;
    card.dataset.emoji = c.emoji;

    const inner = document.createElement("div");
    inner.className = "inner";

    const front = document.createElement("div");
    front.className = "face front";
    front.innerHTML = "❓";

    const back = document.createElement("div");
    back.className = "face back";
    back.textContent = c.emoji;

    inner.appendChild(front);
    inner.appendChild(back);
    card.appendChild(inner);
    gridEl.appendChild(card);

    card.addEventListener("click", () => onCardClick(card));
  });
}

function startTimer() {
  if (timer) return;
  timer = setInterval(() => {
    if (!isPaused) {
      seconds++;
      timerEl.textContent = "Time: " + formatTime(seconds);
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timer);
  timer = null;
}

function resetState() {
  stopTimer();
  seconds = 0;
  timerEl.textContent = "Time: 00:00";
  matches = 0;
  moves = 0;
  first = null;
  second = null;
  lock = false;
  isPaused = false;
  matchesEl.textContent = "Matches: 0";
  movesEl.textContent = "Moves: 0";
  pauseBtn.textContent = "Pause";
  updateBestDisplay();
}

function flipUI(el, show = true) {
  const inner = el.querySelector(".inner");
  if (show) inner.classList.add("flipped");
  else inner.classList.remove("flipped");
}

function onCardClick(cardEl) {
  if (lock || isPaused) return;
  const inner = cardEl.querySelector(".inner");
  if (inner.classList.contains("flipped")) return;

  playBeep(800, 0.05);
  flipUI(cardEl, true);

  if (!first) {
    first = cardEl;
    startTimer();
    return;
  }
  if (cardEl === first) return;
  second = cardEl;
  moves++;
  movesEl.textContent = "Moves: " + moves;

  const a = first.dataset.emoji;
  const b = second.dataset.emoji;
  if (a === b) {
    playBeep(1200, 0.12);
    matches++;
    matchesEl.textContent = "Matches: " + matches;
    first = null;
    second = null;

    if (matches === totalPairs) onWin();
  } else {
    lock = true;
    setTimeout(() => {
      flipUI(first, false);
      flipUI(second, false);
      first = null;
      second = null;
      lock = false;
    }, 700);
  }
}

function hintFlip() {
  if (isPaused || lock) return;
  const all = Array.from(document.querySelectorAll(".card"));
  const unmatched = all.filter(
    (c) => !c.querySelector(".inner").classList.contains("flipped")
  );
  if (unmatched.length < 2) return;
  const pick = shuffle(unmatched).slice(0, 2);
  pick.forEach((p) => flipUI(p, true));
  setTimeout(() => pick.forEach((p) => flipUI(p, false)), 1200);
  playBeep(500, 0.08);
}

function onWin() {
  stopTimer();
  playBeep(1800, 0.2);
  const key = "memory_best_" + cols;
  const current = { time: seconds, moves };
  const prev = JSON.parse(localStorage.getItem(key) || "null");
  let improved = false;
  if (
    !prev ||
    current.time < prev.time ||
    (current.time === prev.time && current.moves < prev.moves)
  ) {
    localStorage.setItem(key, JSON.stringify(current));
    improved = true;
  }

  summaryP.innerHTML = `Time: <strong>${formatTime(
    seconds
  )}</strong><br>Moves: <strong>${moves}</strong>${
    improved ? "<br><em>New best for this difficulty!</em>" : ""
  }`;
  winOverlay.style.display = "flex";
}

function updateBestDisplay() {
  const key = "memory_best_" + cols;
  const best = JSON.parse(localStorage.getItem(key) || "null");
  if (best)
    bestEl.textContent =
      "Best: " + formatTime(best.time) + " / " + best.moves + " moves";
  else bestEl.textContent = "Best: —";
}

function startNewGame() {
  winOverlay.style.display = "none";
  configureFromUI();
  resetState();
  buildCards();
  renderGrid();

  const previewSec = Number(previewSelect.value);
  if (previewSec > 0) {
    document.querySelectorAll(".card").forEach((c) => flipUI(c, true));
    previewTimeout = setTimeout(() => {
      document.querySelectorAll(".card").forEach((c) => flipUI(c, false));
    }, previewSec * 1000);
  }

  updateBestDisplay();
}

function togglePause() {
  if (!timer) {
    isPaused = !isPaused;
    pauseBtn.textContent = isPaused ? "Resume" : "Pause";
    return;
  }
  isPaused = !isPaused;
  pauseBtn.textContent = isPaused ? "Resume" : "Pause";
  playBeep(600, 0.06);
}

newGameBtn.addEventListener("click", () => {
  if (previewTimeout) clearTimeout(previewTimeout);
  startNewGame();
});

pauseBtn.addEventListener("click", () => {
  togglePause();
});

hintBtn.addEventListener("click", () => hintFlip());

playAgainBtn.addEventListener("click", () => {
  startNewGame();
});
closeDialogBtn.addEventListener("click", () => {
  winOverlay.style.display = "none";
});

difficultySelect.addEventListener("change", () => startNewGame());

startNewGame();
