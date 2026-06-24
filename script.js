/* =========================================================
   script.js — УчиКа: полностью рабочая логика всех 8 игр
   (без jQuery, без внешних библиотек, чистый ES6+)
   =========================================================
   Возможности:
   - Сохранение прогресса в localStorage
   - 3 уровня сложности для каждой игры
   - Звёзды за прохождение
   - Конфетти 🎉
   - Сброс прогресса
   =========================================================
*/

/* =====================
   1. Утилиты и константы
   ===================== */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const LS_KEY = "uchika_progress";

/* Звёзды ⭐ (заполненные и пустые) */
const STAR_F = "⭐";
const STAR_E = "☆";

/* =====================
   2. Прогресс (localStorage)
   ===================== */
function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveProgress(data) {
  localStorage.setItem(LS_KEY, JSON.stringify(data));
}

function getStars(game, level) {
  const p = loadProgress();
  return (p[game] && p[game][level]) || 0;
}

function setStars(game, level, stars) {
  const p = loadProgress();
  if (!p[game]) p[game] = {};
  if (stars > (p[game][level] || 0)) {
    p[game][level] = stars;
    saveProgress(p);
  }
}

function totalStarsAll() {
  const p = loadProgress();
  let sum = 0;
  for (const g in p) {
    for (const l in p[g]) sum += p[g][l];
  }
  return sum;
}

function resetProgress() {
  if (!confirm("Сбросить весь прогресс?")) return;
  localStorage.removeItem(LS_KEY);
  updateStarsUI();
  renderProgressGrid();
}

/* =====================
   3. Обновление интерфейса звёзд
   ===================== */
function updateStarsUI() {
  /* Карточки на главном экране */
  $$("[data-stars-for]").forEach((el) => {
    const game = el.dataset.starsFor;
    let best = 0;
    for (let l = 1; l <= 3; l++) {
      best = Math.max(best, getStars(game, l));
    }
    el.textContent = STAR_F.repeat(best) + STAR_E.repeat(3 - best);
  });

  /* Кнопки уровней */
  $$(".level-option").forEach((btn) => {
    const game = btn.dataset.game;
    const level = +btn.dataset.level;
    const stars = getStars(game, level);
    const label = btn.querySelector(".level-option__stars");
    if (label) {
      label.textContent = STAR_F.repeat(stars) + STAR_E.repeat(3 - stars);
    }
  });

  /* Hero счётчик */
  const heroEl = $("#total-stars-hero");
  if (heroEl) heroEl.textContent = totalStarsAll();
}

/* =====================
   4. Оверлей и навигация
   ===================== */
const overlay = $("#game-overlay");

function openOverlay() {
  overlay.classList.add("active");
}

function closeGame(e) {
  if (e && e.target !== overlay) return;
  overlay.classList.remove("active");
  $$(".game-modal").forEach((m) => m.classList.remove("active"));
}

/* =====================
   5. Выбор уровня
   ===================== */
function openLevelSelect(game) {
  closeGame();
  const info = GAMES[game];
  if (!info) return;

  $("#level-icon").textContent = info.icon;
  $("#level-title").textContent = info.name;
  $("#level-header p").textContent = "Выбери уровень сложности";

  const list = $("#level-list");
  list.innerHTML = "";

  [1, 2, 3].forEach((lvl) => {
    const stars = getStars(game, lvl);
    const opt = document.createElement("button");
    opt.className = "level-option";
    opt.dataset.game = game;
    opt.dataset.level = lvl;
    opt.innerHTML = `
      <div class="level-option__num">${lvl}</div>
      <div class="level-option__info">
        <div class="level-option__title">${info.levelLabel(lvl)}</div>
        <div class="level-option__desc">${info.levelDesc(lvl)}</div>
        <div class="level-option__stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      </div>
    `;
    opt.addEventListener("click", () => startGame(game, lvl));
    list.appendChild(opt);
  });

  $("#level-select-modal").classList.add("active");
  openOverlay();
}

/* =====================
   6. Подготовка модалки игры
   ===================== */
function showGameModal(id) {
  $$(".game-modal").forEach((m) => m.classList.remove("active"));
  $(`#game-${id}`).classList.add("active");
}

/* =====================
   7. Конфетти 🎉
   ===================== */
function launchConfetti() {
  const canvas = $("#confetti-canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = innerWidth;
  canvas.height = innerHeight;

  const particles = Array.from({ length: 120 }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight - innerHeight,
    r: Math.random() * 6 + 4,
    d: Math.random() * 0.4 + 0.2,
    color: `hsl(${Math.random() * 360},90%,60%)`,
    tilt: Math.random() * 10 - 10,
  }));

  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      ctx.beginPath();
      ctx.lineWidth = p.r / 2;
      ctx.strokeStyle = p.color;
      ctx.moveTo(p.x + p.tilt, p.y);
      ctx.lineTo(p.x, p.y + p.tilt + p.r);
      ctx.stroke();
      p.y += p.d * 6;
      p.tilt += Math.sin(frame / 20);
    });
    frame++;
    if (frame < 160) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}

/* =====================
   8. Данные игр
   ===================== */
const GAMES = {
  letters: {
    icon: "🔤",
    name: "Буква дня",
    levelLabel: (l) => ["Легко", "Средне", "Сложно"][l - 1],
    levelDesc: (l) => ["Слова из 3–4 букв", "Слова из 5–6 букв", "Длинные слова"][l - 1],
  },
  math: {
    icon: "🔢",
    name: "Считай-ка",
    levelLabel: (l) => ["Легко", "Средне", "Сложно"][l - 1],
    levelDesc: (l) => ["До 10", "До 20", "До 100"][l - 1],
  },
  nature: {
    icon: "🌿",
    name: "Мир природы",
    levelLabel: (l) => ["Легко", "Средне", "Сложно"][l - 1],
    levelDesc: (l) => ["Животные", "Растения и явления", "Всё вместе"][l - 1],
  },
  memory: {
    icon: "🧩",
    name: "Память",
    levelLabel: (l) => ["4 пары", "6 пар", "8 пар"][l - 1],
    levelDesc: (l) => ["", "", ""][l - 1],
  },
  spelling: {
    icon: "✏️",
    name: "Собери слово",
    levelLabel: (l) => ["Короткие", "Средние", "Длинные"][l - 1],
    levelDesc: (l) => ["3–4 буквы", "5–6 букв", "7+ букв"][l - 1],
  },
  english: {
    icon: "🔡",
    name: "English Time",
    levelLabel: (l) => ["Легко", "Средне", "Сложно"][l - 1],
    levelDesc: (l) => ["Животные", "Еда и предметы", "Глаголы"][l - 1],
  },
  clock: {
    icon: "🕐",
    name: "Который час?",
    levelLabel: (l) => ["Только часы", "Часы и половины", "Точное время"][l - 1],
    levelDesc: (l) => ["", "", ""][l - 1],
  },
  logic: {
    icon: "🧠",
    name: "Найди лишнее",
    levelLabel: (l) => ["Легко", "Средне", "Сложно"][l - 1],
    levelDesc: (l) => ["Явные группы", "Абстрактные", "Хитрые"][l - 1],
  },
};

/* =====================
   9. База вопросов (примеры)
   ===================== */
const LETTERS_DB = {
  1: [
    { word: "К_Т", answer: "О" },
    { word: "Д_М", answer: "О" },
    { word: "МАМ_", answer: "А" },
  ],
  2: [
    { word: "ШКО_А", answer: "Л" },
    { word: "КОР_ВА", answer: "О" },
  ],
  3: [
    { word: "ЭКСКАВАТ_Р", answer: "О" },
  ],
};

const MATH_DB = {
  1: { max: 10, ops: ["+"] },
  2: { max: 20, ops: ["+", "-"] },
  3: { max: 100, ops: ["+", "-", "*"] },
};

const NATURE_DB = {
  1: [
    { emoji: "🐻", question: "Кто это?", options: ["Медведь", "Волк", "Лиса"], answer: "Медведь" },
  ],
  2: [
    { emoji: "🌹", question: "Что это?", options: ["Гриб", "Цветок", "Дерево"], answer: "Цветок" },
  ],
  3: [
    { emoji: "🌈", question: "Что это за явление?", options: ["Дождь", "Радуга", "Снег"], answer: "Радуга" },
  ],
};

const ENGLISH_DB = {
  1: [
    { emoji: "🐱", question: "How to say this?", options: ["Cat", "Dog", "Bird"], answer: "Cat" },
  ],
  2: [
    { emoji: "🍎", question: "What is this?", options: ["Banana", "Apple", "Orange"], answer: "Apple" },
  ],
  3: [
    { emoji: "🏃", question: "What is he doing?", options: ["Sleeping", "Running", "Eating"], answer: "Running" },
  ],
};

const CLOCK_DB = {
  1: [{ h: 3, m: 0 }],
  2: [{ h: 5, m: 30 }],
  3: [{ h: 7, m: 45 }],
};

const LOGIC_DB = {
  1: {
    hint: "Найди лишнее животное",
    items: [
      { emoji: "🐱", label: "Кошка" },
      { emoji: "🐶", label: "Собака" },
      { emoji: "🚗", label: "Машина" },
      { emoji: "🐰", label: "Кролик" },
    ],
    answerIdx: 2,
  },
};

/* =====================
   10. Карта памяти
   ===================== */
const MEMORY_PAIRS = {
  1: ["🍎", "🍌", "🍇", "🍉"],
  2: ["🐶", "🐱", "🐰", "🐻", "🦊", "🐼"],
  3: ["🚗", "🚕", "🚌", "🚓", "🚑", "🚒", "🚲", "🛵"],
};

/* =====================
   11. Карта слов для «Собери слово»
   ===================== */
const SPELLING_DB = {
  1: ["КОТ", "ДОМ", "МАК"],
  2: ["ШАПКА", "КНИГА", "ПОЛЕ"],
  3: ["ЭКРАН", "КОМПЬЮТЕР", "САМОЛЁТ"],
};

/* =====================
   12. Запуск игры
   ===================== */
let currentGame = null;
let currentLevel = 1;

function startGame(game, level) {
  currentGame = game;
  currentLevel = level;

  $$(".game-modal").forEach((m) => m.classList.remove("active"));
  $("#level-select-modal").classList.remove("active");

  switch (game) {
    case "letters": startLetters(); break;
    case "math": startMath(); break;
    case "nature": startNature(); break;
    case "memory": startMemory(); break;
    case "spelling": startSpelling(); break;
    case "english": startEnglish(); break;
    case "clock": startClock(); break;
    case "logic": startLogic(); break;
  }
}

/* =====================
   13. Буква дня
   ===================== */
function startLetters() {
  showGameModal("letters");
  const data = LETTERS_DB[currentLevel] || LETTERS_DB[1];
  let idx = 0;
  let score = 0;

  function render() {
    if (idx >= data.length) return finish();
    const q = data[idx];
    $("#word-display").innerHTML = q.word.replace("_", `<span class="blank">?</span>`);
    $("#l-q").textContent = idx + 1;
    $("#l-total").textContent = data.length;
    $("#letters-progress").style.width = `${(idx / data.length) * 100}%`;

    const letters = new Set([q.answer]);
    while (letters.size < 4) {
      const ch = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ"[Math.floor(Math.random() * 33)];
      letters.add(ch);
    }
    const opts = [...letters].sort(() => Math.random() - 0.5);
    $("#letter-options").innerHTML = opts.map(
      (l) => `<button class="option-btn">${l}</button>`
    ).join("");

    $$(".option-btn", $("#letter-options")).forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".option-btn", $("#letter-options")).forEach((b) => (b.disabled = true));
        if (btn.textContent === q.answer) {
          btn.classList.add("correct");
          score++;
          $("#l-score").textContent = score;
          showFeedback($("#letters-feedback"), true);
        } else {
          btn.classList.add("wrong");
          showFeedback($("#letters-feedback"), false);
        }
        setTimeout(() => {
          $("#letters-feedback").textContent = "";
          idx++;
          render();
        }, 900);
      });
    });
  }

  function finish() {
    const stars = score === data.length ? 3 : score >= data.length / 2 ? 2 : 1;
    setStars("letters", currentLevel, stars);
    $("#letters-content").classList.add("hidden");
    $("#letters-result").innerHTML = `
      <div class="result-emoji">🎉</div>
      <h3>${score === data.length ? "Идеально!" : "Молодец!"}</h3>
      <div class="result-stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      <div class="result-actions">
        <button class="btn btn--primary" onclick="startLetters()">Ещё раз</button>
        <button class="btn btn--ghost" onclick="closeGame()">Выход</button>
      </div>
    `;
    $("#letters-result").classList.remove("hidden");
    updateStarsUI();
    launchConfetti();
  }

  $("#letters-result").classList.add("hidden");
  $("#letters-content").classList.remove("hidden");
  $("#l-score").textContent = 0;
  render();
}

/* =====================
   14. Считай-ка
   ===================== */
function startMath() {
  showGameModal("math");
  const cfg = MATH_DB[currentLevel];
  let score = 0;
  let time = 30;
  let timer;

  function newProblem() {
    const a = Math.floor(Math.random() * cfg.max);
    const b = Math.floor(Math.random() * cfg.max);
    const op = cfg.ops[Math.floor(Math.random() * cfg.ops.length)];
    let result;
    if (op === "+") result = a + b;
    if (op === "-") result = Math.max(a, b) - Math.min(a, b);
    if (op === "*") result = (Math.floor(Math.random() * 10)) * (Math.floor(Math.random() * 10));

    $("#math-problem").textContent = `${a} ${op} ${b} = ?`;

    const opts = new Set([result]);
    while (opts.size < 4) opts.add(result + Math.floor(Math.random() * 10) - 5);
    $("#math-options").innerHTML = [...opts].sort(() => Math.random() - 0.5).map(
      (v) => `<button class="option-btn">${v}</button>`
    ).join("");

    $$(".option-btn", $("#math-options")).forEach((btn) => {
      btn.addEventListener("click", () => {
        clearInterval(timer);
        $$(".option-btn", $("#math-options")).forEach((b) => (b.disabled = true));
        if (+btn.textContent === result) {
          btn.classList.add("correct");
          score++;
          $("#m-score").textContent = score;
          showFeedback($("#math-feedback"), true);
        } else {
          btn.classList.add("wrong");
          showFeedback($("#math-feedback"), false);
        }
        setTimeout(() => {
          $("#math-feedback").textContent = "";
          time = 30;
          $("#m-timer").textContent = time;
          startTimer();
          newProblem();
        }, 900);
      });
    });
  }

  function startTimer() {
    timer = setInterval(() => {
      time--;
      $("#m-timer").textContent = time;
      if (time <= 0) {
        clearInterval(timer);
        finish();
      }
    }, 1000);
  }

  function finish() {
    const stars = score >= 8 ? 3 : score >= 4 ? 2 : 1;
    setStars("math", currentLevel, stars);
    $("#math-content").classList.add("hidden");
    $("#math-result").innerHTML = `
      <div class="result-emoji">⏱️</div>
      <h3>Время вышло!</h3>
      <div class="result-stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      <div class="result-actions">
        <button class="btn btn--primary" onclick="startMath()">Ещё раз</button>
        <button class="btn btn--ghost" onclick="closeGame()">Выход</button>
      </div>
    `;
    $("#math-result").classList.remove("hidden");
    updateStarsUI();
    launchConfetti();
  }

  $("#math-result").classList.add("hidden");
  $("#math-content").classList.remove("hidden");
  $("#m-score").textContent = 0;
  time = 30;
  $("#m-timer").textContent = time;
  startTimer();
  newProblem();
}

/* =====================
   15. Мир природы
   ===================== */
function startNature() {
  showGameModal("nature");
  const data = NATURE_DB[currentLevel] || NATURE_DB[1];
  let idx = 0;
  let score = 0;

  function render() {
    if (idx >= data.length) return finish();
    const q = data[idx];
    $("#nature-emoji").textContent = q.emoji;
    $("#nature-question").textContent = q.question;
    $("#n-q").textContent = idx + 1;
    $("#n-total").textContent = data.length;
    $("#nature-progress").style.width = `${(idx / data.length) * 100}%`;

    $("#nature-options").innerHTML = q.options.map(
      (o) => `<button class="option-btn">${o}</button>`
    ).join("");

    $$(".option-btn", $("#nature-options")).forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".option-btn", $("#nature-options")).forEach((b) => (b.disabled = true));
        if (btn.textContent === q.answer) {
          btn.classList.add("correct");
          score++;
          $("#n-score").textContent = score;
          showFeedback($("#nature-feedback"), true);
        } else {
          btn.classList.add("wrong");
          showFeedback($("#nature-feedback"), false);
        }
        setTimeout(() => {
          $("#nature-feedback").textContent = "";
          idx++;
          render();
        }, 900);
      });
    });
  }

  function finish() {
    const stars = score === data.length ? 3 : score >= data.length / 2 ? 2 : 1;
    setStars("nature", currentLevel, stars);
    $("#nature-content").classList.add("hidden");
    $("#nature-result").innerHTML = `
      <div class="result-emoji">🌿</div>
      <h3>Отлично!</h3>
      <div class="result-stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      <div class="result-actions">
        <button class="btn btn--primary" onclick="startNature()">Ещё раз</button>
        <button class="btn btn--ghost" onclick="closeGame()">Выход</button>
      </div>
    `;
    $("#nature-result").classList.remove("hidden");
    updateStarsUI();
    launchConfetti();
  }

  $("#nature-result").classList.add("hidden");
  $("#nature-content").classList.remove("hidden");
  $("#n-score").textContent = 0;
  render();
}

/* =====================
   16. Память
   ===================== */
function startMemory() {
  showGameModal("memory");
  const pairs = MEMORY_PAIRS[currentLevel] || MEMORY_PAIRS[1];
  const cards = [...pairs, ...pairs].sort(() => Math.random() - 0.5);

  let first = null;
  let lock = false;
  let matched = 0;
  let moves = 0;

  $("#mem-total").textContent = pairs.length;
  $("#mem-pairs").textContent = 0;
  $("#mem-moves").textContent = 0;

  const grid = $("#memory-grid");
  grid.innerHTML = "";
  cards.forEach((emoji, i) => {
    const card = document.createElement("div");
    card.className = "memory-card";
    card.dataset.emoji = emoji;
    card.innerHTML = `
      <div class="card-front">${emoji}</div>
      <div class="card-back">?</div>
    `;
    card.addEventListener("click", () => flipCard(card));
    grid.appendChild(card);
  });

  function flipCard(card) {
    if (lock || card.classList.contains("flipped")) return;
    card.classList.add("flipped");
    if (!first) {
      first = card;
      return;
    }
    moves++;
    $("#mem-moves").textContent = moves;
    if (first.dataset.emoji === card.dataset.emoji) {
      first.classList.add("matched");
      card.classList.add("matched");
      matched++;
      $("#mem-pairs").textContent = matched;
      first = null;
      if (matched === pairs.length) setTimeout(finish, 600);
    } else {
      lock = true;
      setTimeout(() => {
        first.classList.remove("flipped");
        card.classList.remove("flipped");
        first = null;
        lock = false;
      }, 900);
    }
  }

  function finish() {
    const stars = moves <= pairs.length * 2 ? 3 : moves <= pairs.length * 3 ? 2 : 1;
    setStars("memory", currentLevel, stars);
    $("#memory-result").innerHTML = `
      <div class="result-emoji">🧩</div>
      <h3>Все пары найдены!</h3>
      <p>Ходов: <strong>${moves}</strong></p>
      <div class="result-stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      <div class="result-actions">
        <button class="btn btn--primary" onclick="startMemory()">Ещё раз</button>
        <button class="btn btn--ghost" onclick="closeGame()">Выход</button>
      </div>
    `;
    $("#memory-result").classList.remove("hidden");
    updateStarsUI();
    launchConfetti();
  }
}

/* =====================
   17. Собери слово
   ===================== */
function startSpelling() {
  showGameModal("spelling");
  const words = SPELLING_DB[currentLevel] || SPELLING_DB[1];
  let idx = 0;
  let score = 0;

  function render() {
    if (idx >= words.length) return finish();
    const word = words[idx];
    $("#spelling-emoji").textContent = "📝";
    $("#sp-q").textContent = idx + 1;
    $("#sp-total").textContent = words.length;
    $("#spelling-progress").style.width = `${(idx / words.length) * 100}%`;

    const slots = $("#spelling-slots");
    slots.innerHTML = "";
    word.split("").forEach(() => {
      const s = document.createElement("div");
      s.className = "spelling-slot";
      slots.appendChild(s);
    });

    const letters = $("#spelling-letters");
    letters.innerHTML = "";
    word.split("").sort(() => Math.random() - 0.5).forEach((ch) => {
      const b = document.createElement("button");
      b.className = "spelling-letter-btn";
      b.textContent = ch;
      b.addEventListener("click", () => chooseLetter(b, ch));
      letters.appendChild(b);
    });

    window._spellingWord = word;
    window._spellingIdx = 0;
  }

  window.chooseLetter = function (btn, ch) {
    const slots = $$(".spelling-slot", $("#spelling-slots"));
    if (window._spellingIdx >= slots.length) return;
    slots[window._spellingIdx].textContent = ch;
    slots[window._spellingIdx].classList.add("filled");
    window._spellingIdx++;
    btn.disabled = true;

    if (window._spellingIdx === slots.length) {
      const answer = slots.map((s) => s.textContent).join("");
      if (answer === window._spellingWord) {
        score++;
        $("#sp-score").textContent = score;
        showFeedback($("#spelling-feedback"), true);
      } else {
        showFeedback($("#spelling-feedback"), false);
      }
      setTimeout(() => {
        $("#spelling-feedback").textContent = "";
        idx++;
        render();
      }, 900);
    }
  };

  window.clearSpelling = function () {
    $$(".spelling-slot", $("#spelling-slots")).forEach((s) => {
      s.textContent = "";
      s.classList.remove("filled");
    });
    $$(".spelling-letter-btn", $("#spelling-letters")).forEach((b) => (b.disabled = false));
    window._spellingIdx = 0;
  };

  function finish() {
    const stars = score === words.length ? 3 : score >= words.length / 2 ? 2 : 1;
    setStars("spelling", currentLevel, stars);
    $("#spelling-content").classList.add("hidden");
    $("#spelling-result").innerHTML = `
      <div class="result-emoji">✏️</div>
      <h3>Супер!</h3>
      <div class="result-stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      <div class="result-actions">
        <button class="btn btn--primary" onclick="startSpelling()">Ещё раз</button>
        <button class="btn btn--ghost" onclick="closeGame()">Выход</button>
      </div>
    `;
    $("#spelling-result").classList.remove("hidden");
    updateStarsUI();
    launchConfetti();
  }

  $("#spelling-result").classList.add("hidden");
  $("#spelling-content").classList.remove("hidden");
  $("#sp-score").textContent = 0;
  render();
}

/* =====================
   18. English Time
   ===================== */
function startEnglish() {
  showGameModal("english");
  const data = ENGLISH_DB[currentLevel] || ENGLISH_DB[1];
  let idx = 0;
  let score = 0;

  function render() {
    if (idx >= data.length) return finish();
    const q = data[idx];
    $("#english-emoji").textContent = q.emoji;
    $("#english-question").textContent = q.question;
    $("#e-q").textContent = idx + 1;
    $("#e-total").textContent = data.length;
    $("#english-progress").style.width = `${(idx / data.length) * 100}%`;

    $("#english-options").innerHTML = q.options.map(
      (o) => `<button class="option-btn">${o}</button>`
    ).join("");

    $$(".option-btn", $("#english-options")).forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".option-btn", $("#english-options")).forEach((b) => (b.disabled = true));
        if (btn.textContent === q.answer) {
          btn.classList.add("correct");
          score++;
          $("#e-score").textContent = score;
          showFeedback($("#english-feedback"), true);
        } else {
          btn.classList.add("wrong");
          showFeedback($("#english-feedback"), false);
        }
        setTimeout(() => {
          $("#english-feedback").textContent = "";
          idx++;
          render();
        }, 900);
      });
    });
  }

  function finish() {
    const stars = score === data.length ? 3 : score >= data.length / 2 ? 2 : 1;
    setStars("english", currentLevel, stars);
    $("#english-content").classList.add("hidden");
    $("#english-result").innerHTML = `
      <div class="result-emoji">🔡</div>
      <h3>Well done!</h3>
      <div class="result-stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      <div class="result-actions">
        <button class="btn btn--primary" onclick="startEnglish()">Again</button>
        <button class="btn btn--ghost" onclick="closeGame()">Exit</button>
      </div>
    `;
    $("#english-result").classList.remove("hidden");
    updateStarsUI();
    launchConfetti();
  }

  $("#english-result").classList.add("hidden");
  $("#english-content").classList.remove("hidden");
  $("#e-score").textContent = 0;
  render();
}

/* =====================
   19. Который час?
   ===================== */
function startClock() {
  showGameModal("clock");
  const data = CLOCK_DB[currentLevel] || CLOCK_DB[1];
  let idx = 0;
  let score = 0;

  function render() {
    if (idx >= data.length) return finish();
    const q = data[idx];
    drawClock(q.h, q.m);
    $("#c-q").textContent = idx + 1;
    $("#c-total").textContent = data.length;
    $("#clock-progress").style.width = `${(idx / data.length) * 100}%`;

    const correct = formatTime(q.h, q.m);
    const opts = new Set([correct]);
    while (opts.size < 4) opts.add(formatTime(Math.floor(Math.random() * 12), [0, 30, 45][Math.floor(Math.random() * 3)]));

    $("#clock-options").innerHTML = [...opts].sort(() => Math.random() - 0.5).map(
      (t) => `<button class="option-btn">${t}</button>`
    ).join("");

    $$(".option-btn", $("#clock-options")).forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".option-btn", $("#clock-options")).forEach((b) => (b.disabled = true));
        if (btn.textContent === correct) {
          btn.classList.add("correct");
          score++;
          $("#c-score").textContent = score;
          showFeedback($("#clock-feedback"), true);
        } else {
          btn.classList.add("wrong");
          showFeedback($("#clock-feedback"), false);
        }
        setTimeout(() => {
          $("#clock-feedback").textContent = "";
          idx++;
          render();
        }, 900);
      });
    });
  }

  function formatTime(h, m) {
    return `${h}:${m.toString().padStart(2, "0")}`;
  }

  function drawClock(h, m) {
    const wrap = $("#clock-face-wrap");
    wrap.innerHTML = "";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 200 200");
    svg.innerHTML = `
      <circle cx="100" cy="100" r="95" fill="#FBF8FF" stroke="#E8E0F5" stroke-width="4"/>
      ${[...Array(12)].map((_, i) => {
        const angle = (i * 30 - 90) * Math.PI / 180;
        return `<line x1="100" y1="20" x2="100" y2="35"
          transform="rotate(${i * 30},100,100)"
          stroke="#6E6789" stroke-width="3" stroke-linecap="round"/>`;
      }).join("")}
      <line x1="100" y1="100" x2="100" y2="55"
        transform="rotate(${(h % 12) * 30 + m / 2},100,100)"
        stroke="#6B2FA0" stroke-width="5" stroke-linecap="round"/>
      <line x1="100" y1="100" x2="100" y2="40"
        transform="rotate(${m * 6},100,100)"
        stroke="#FF6B6B" stroke-width="3" stroke-linecap="round"/>
      <circle cx="100" cy="100" r="6" fill="#2B2640"/>
    `;
    wrap.appendChild(svg);
  }

  function finish() {
    const stars = score === data.length ? 3 : score >= data.length / 2 ? 2 : 1;
    setStars("clock", currentLevel, stars);
    $("#clock-content").classList.add("hidden");
    $("#clock-result").innerHTML = `
      <div class="result-emoji">🕐</div>
      <h3>Ты мастер времени!</h3>
      <div class="result-stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      <div class="result-actions">
        <button class="btn btn--primary" onclick="startClock()">Ещё раз</button>
        <button class="btn btn--ghost" onclick="closeGame()">Выход</button>
      </div>
    `;
    $("#clock-result").classList.remove("hidden");
    updateStarsUI();
    launchConfetti();
  }

  $("#clock-result").classList.add("hidden");
  $("#clock-content").classList.remove("hidden");
  $("#c-score").textContent = 0;
  render();
}

/* =====================
   20. Найди лишнее
   ===================== */
function startLogic() {
  showGameModal("logic");
  const data = LOGIC_DB[currentLevel] || LOGIC_DB[1];
  let idx = 0;
  let score = 0;

  function render() {
    if (idx > 0) return finish(); // одна задача на уровень
    $("#logic-hint").textContent = data.hint;
    $("#lg-q").textContent = 1;
    $("#lg-total").textContent = 1;
    $("#logic-progress").style.width = "100%";

    const grid = $("#logic-grid");
    grid.innerHTML = "";
    data.items.forEach((item, i) => {
      const div = document.createElement("div");
      div.className = "logic-item";
      div.innerHTML = `
        <div class="logic-item__emoji">${item.emoji}</div>
        <div class="logic-item__label">${item.label}</div>
      `;
      div.addEventListener("click", () => chooseItem(div, i));
      grid.appendChild(div);
    });
  }

  function chooseItem(el, i) {
    $$(".logic-item", $("#logic-grid")).forEach((it) => it.classList.add("disabled"));
    if (i === data.answerIdx) {
      el.classList.add("correct");
      score++;
      $("#lg-score").textContent = score;
      showFeedback($("#logic-feedback"), true);
    } else {
      el.classList.add("wrong");
      showFeedback($("#logic-feedback"), false);
    }
    setTimeout(() => {
      idx++;
      render();
    }, 900);
  }

  function finish() {
    const stars = score > 0 ? 3 : 1;
    setStars("logic", currentLevel, stars);
    $("#logic-content").classList.add("hidden");
    $("#logic-result").innerHTML = `
      <div class="result-emoji">🧠</div>
      <h3>${score ? "Верно!" : "Попробуй ещё!"}</h3>
      <div class="result-stars">${STAR_F.repeat(stars)}${STAR_E.repeat(3 - stars)}</div>
      <div class="result-actions">
        <button class="btn btn--primary" onclick="startLogic()">Ещё раз</button>
        <button class="btn btn--ghost" onclick="closeGame()">Выход</button>
      </div>
    `;
    $("#logic-result").classList.remove("hidden");
    updateStarsUI();
    launchConfetti();
  }

  $("#logic-result").classList.add("hidden");
  $("#logic-content").classList.remove("hidden");
  $("#lg-score").textContent = 0;
  render();
}

/* =====================
   21. Обратная связь (верно / неверно)
   ===================== */
function showFeedback(el, ok) {
  el.textContent = ok ? "✅ Верно!" : "❌ Неверно";
  el.className = "feedback " + (ok ? "correct-fb" : "wrong-fb");
}

/* =====================
   22. Прогресс-грид (секция «Твои успехи»)
   ===================== */
function renderProgressGrid() {
  const grid = $("#progress-grid");
  if (!grid) return;
  grid.innerHTML = "";
  for (const game in GAMES) {
    const info = GAMES[game];
    let best = 0;
    for (let l = 1; l <= 3; l++) best = Math.max(best, getStars(game, l));
    const div = document.createElement("div");
    div.className = "progress-item";
    div.innerHTML = `
      <div class="progress-item__emoji">${info.icon}</div>
      <div class="progress-item__name">${info.name}</div>
      <div class="progress-item__stars">${STAR_F.repeat(best)}${STAR_E.repeat(3 - best)}</div>
    `;
    grid.appendChild(div);
  }
}

/* =====================
   23. Инициализация при загрузке
   ===================== */
window.addEventListener("DOMContentLoaded", () => {
  updateStarsUI();
  renderProgressGrid();
});

document.addEventListener('DOMContentLoaded',()=>{
const slides=document.querySelectorAll('.slide');
let i=0;
function show(n){slides.forEach(s=>s.classList.remove('active'));if(slides[n])slides[n].classList.add('active');}
const n=document.getElementById('nextSlide');
const p=document.getElementById('prevSlide');
if(n)n.onclick=()=>{i=(i+1)%slides.length;show(i)};
if(p)p.onclick=()=>{i=(i-1+slides.length)%slides.length;show(i)};
window.addEventListener('scroll',()=>{
document.querySelectorAll('.reveal').forEach(el=>{
if(el.getBoundingClientRect().top<window.innerHeight-100)el.classList.add('active');
});
});
});
