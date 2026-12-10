/**
 * ForgeGrid 3D — Sequential Level Campaign + Coin Skip Unlock + Direct Bluesky Post
 */

const SECRET_PEPPER = "DG_FORGE_3D_LVL_V7_99281";
const STORAGE_KEY = "forgegrid_3d_lvl_v7";
const SEEN_KEY = "forgegrid_3d_seen_v7";
const FEEDBACK_LOG_KEY = "forgegrid_3d_feedback_logs";

const MAX_LEVELS = 10;
const RENEW_COST = 15;
const HINT_COST = 10;
const INITIAL_COINS = 40;

const RANK_TITLES = [
  "Rookie Spark",
  "Grid Explorer",
  "Code Runner",
  "Anime Scholar",
  "Cinephile Pro",
  "Cyber Sensei",
  "Forge Master",
  "Arena Champion",
  "Mythic Mind",
  "Bluesky Legend"
];

const FALLBACK_BANK = {
  TECH: [
    { id: "t1", cat: "TECH", q: "Which Linux kernel scheduler manages fair CPU time allocation?", options: ["CFS (Completely Fair Scheduler)", "NTFS Mapper", "Dalvik ART", "DirectX HAL"], answer: "CFS (Completely Fair Scheduler)" },
    { id: "t2", cat: "TECH", q: "What does HTTP status code 429 indicate?", options: ["Too Many Requests", "Payload Too Large", "Gateway Timeout", "Forbidden Resource"], answer: "Too Many Requests" },
    { id: "t3", cat: "TECH", q: "Which Git command creates and switches to a new branch in one step?", options: ["git checkout -b", "git branch -d", "git merge --init", "git reset --hard"], answer: "git checkout -b" },
    { id: "t4", cat: "TECH", q: "Which language is officially preferred by Google for modern Android apps?", options: ["Kotlin", "Swift", "Objective-C", "Ruby"], answer: "Kotlin" },
    { id: "t5", cat: "TECH", q: "What does DNS stand for in networking?", options: ["Domain Name System", "Dynamic Network Socket", "Digital Node Server", "Data Naming Service"], answer: "Domain Name System" },
    { id: "t6", cat: "TECH", q: "Which cryptographic hash function outputs a 256-bit digest?", options: ["SHA-256", "MD5", "Base64", "AES-128"], answer: "SHA-256" }
  ],
  ANIME: [
    { id: "a1", cat: "ANIME", q: "In 'Attack on Titan', who was the original inheritor of the Founding Titan?", options: ["Ymir Fritz", "Historia Reiss", "Frieda Reiss", "Zeke Yeager"], answer: "Ymir Fritz" },
    { id: "a2", cat: "ANIME", q: "Which studio animated 'Demon Slayer: Kimetsu no Yaiba'?", options: ["ufotable", "MAPPA", "Wit Studio", "Madhouse"], answer: "ufotable" },
    { id: "a3", cat: "ANIME", q: "In 'Death Note', what is the name of Light Yagami's Shinigami?", options: ["Ryuk", "Rem", "Gelus", "Sidoh"], answer: "Ryuk" },
    { id: "a4", cat: "ANIME", q: "In 'Jujutsu Kaisen', what is Satoru Gojo's Domain Expansion called?", options: ["Unlimited Void", "Malevolent Shrine", "Chimera Shadow Garden", "Idle Death Gamble"], answer: "Unlimited Void" },
    { id: "a5", cat: "ANIME", q: "In 'Naruto', what is the name of the Nine-Tailed Fox?", options: ["Kurama", "Shukaku", "Gyuki", "Matatabi"], answer: "Kurama" },
    { id: "a6", cat: "ANIME", q: "Who is the captain of the Straw Hat Pirates in 'One Piece'?", options: ["Monkey D. Luffy", "Roronoa Zoro", "Trafalgar Law", "Portgas D. Ace"], answer: "Monkey D. Luffy" }
  ],
  MOVIE: [
    { id: "m1", cat: "CINEMA", q: "In 'Interstellar', 1 hour on Miller's planet equals how many years on Earth?", options: ["7 Years", "12 Years", "3 Years", "21 Years"], answer: "7 Years" },
    { id: "m2", cat: "CINEMA", q: "Which sci-fi classic features the rogue AI named 'HAL 9000'?", options: ["2001: A Space Odyssey", "Blade Runner", "Ex Machina", "The Matrix"], answer: "2001: A Space Odyssey" },
    { id: "m3", cat: "CINEMA", q: "Who composed the musical score for 'Dune' (2021) and 'Inception'?", options: ["Hans Zimmer", "Ludwig Göransson", "John Williams", "Ramin Djawadi"], answer: "Hans Zimmer" },
    { id: "m4", cat: "CINEMA", q: "In 'The Matrix' (1999), which pill does Neo choose to see the truth?", options: ["Red Pill", "Blue Pill", "Green Pill", "Yellow Pill"], answer: "Red Pill" },
    { id: "m5", cat: "CINEMA", q: "Who directed the 2023 biographical thriller 'Oppenheimer'?", options: ["Christopher Nolan", "Denis Villeneuve", "Martin Scorsese", "Ridley Scott"], answer: "Christopher Nolan" },
    { id: "m6", cat: "CINEMA", q: "What metal is Captain America's shield primarily made of in the MCU?", options: ["Vibranium", "Adamantium", "Uru", "Titanium"], answer: "Vibranium" }
  ]
};

// Local Mobile Vault State
let state = {
  streak: 0,
  coins: INITIAL_COINS,
  points: 0,
  highestUnlockedLevel: 1, // Level 1 unlocked by default
  clearedLevels: []        // Array of cleared level numbers e.g. [1, 2]
};

let selectedLevel = 1;
let selectedCategory = "MIX";
let selectedRating = 5;

let session = {
  active: false,
  level: 1,
  questions: [],
  currentIndex: 0,
  telemetry: [],
  usedHint: false,
  timer: null,
  roundDuration: 15,
  timeLeft: 15,
  locked: false,
  roundPoints: 0,
  roundCoins: 0
};

/* =========================================================
   LEVEL ECONOMY CALCULATORS
   ========================================================= */
function getLevelCoinReward(lvl) {
  return 25 + lvl * 5; // Level 1 = +30 Coins, Level 2 = +35 Coins, etc.
}

function getLevelSkipCost(lvl) {
  return 20 + lvl * 15; // Unlock Level 2 = 50 Coins, Level 3 = 65 Coins, etc.
}

function getLevelTimeLimit(lvl) {
  return Math.max(9, 16 - Math.floor(lvl / 2)); // Higher levels get slightly faster timer (15s down to 10s)
}

/* =========================================================
   TOAST & HELPERS
   ========================================================= */
function showToast(msg) {
  const box = document.getElementById("toastBox");
  document.getElementById("toastMsg").textContent = msg;
  box.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => box.classList.add("hidden"), 3200);
}

function decodeHTML(html) {
  const txt = document.createElement("textarea");
  txt.innerHTML = html;
  return txt.value;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* =========================================================
   MOBILE LOCAL VAULT & LEVEL MAP UI
   ========================================================= */
async function generateHash(str) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(str + "|" + SECRET_PEPPER)
  );
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

async function saveVault() {
  const sig = await generateHash(JSON.stringify(state));
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ data: state, sig }));
  renderLobbyAndStats();
}

async function loadVault() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    await saveVault();
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    const check = await generateHash(JSON.stringify(parsed.data));
    if (check === parsed.sig) {
      state = { ...state, ...parsed.data };
    } else {
      await saveVault();
    }
  } catch {
    await saveVault();
  }
  selectedLevel = Math.min(MAX_LEVELS, state.highestUnlockedLevel);
  renderLobbyAndStats();
}

function renderLobbyAndStats() {
  document.getElementById("streakCount").textContent = state.streak;
  document.getElementById("coinCount").textContent = state.coins;
  document.getElementById("pointCount").textContent = state.points;

  const unlocked = state.highestUnlockedLevel;
  const pct = Math.min(100, Math.round((unlocked / MAX_LEVELS) * 100));
  document.getElementById("unlockedLevelText").textContent = unlocked;
  document.getElementById("rankTitle").textContent = RANK_TITLES[Math.min(RANK_TITLES.length - 1, unlocked - 1)];
  document.getElementById("xpBarFill").style.width = `${pct}%`;

  // Render 10-Level Sequential Grid
  const grid = document.getElementById("levelGrid");
  grid.innerHTML = "";

  for (let lvl = 1; lvl <= MAX_LEVELS; lvl++) {
    const isCleared = state.clearedLevels.includes(lvl);
    const isUnlocked = lvl <= state.highestUnlockedLevel;
    const isSelected = lvl === selectedLevel;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lvl-tile";
    if (isCleared) btn.classList.add("cleared");
    else if (isUnlocked) btn.classList.add("unlocked");
    else btn.classList.add("locked");

    if (isSelected) btn.classList.add("selected");

    const statusLabel = isCleared ? "DONE" : isUnlocked ? "OPEN" : "LOCK";
    btn.innerHTML = `<strong>L${lvl}</strong><small>${statusLabel}</small>`;

    btn.addEventListener("click", () => {
      selectedLevel = lvl;
      renderLobbyAndStats();
    });

    grid.appendChild(btn);
  }

  // Update Play Button & Coin Unlock Box based on selectedLevel
  const unlockBox = document.getElementById("coinUnlockBox");
  const startBtn = document.getElementById("startBtn");
  const isSelectedUnlocked = selectedLevel <= state.highestUnlockedLevel;

  if (isSelectedUnlocked) {
    unlockBox.classList.add("hidden");
    startBtn.disabled = false;
    const reward = getLevelCoinReward(selectedLevel);
    startBtn.textContent = `Play Level ${selectedLevel} (+${reward} Coins Reward)`;
  } else {
    unlockBox.classList.remove("hidden");
    startBtn.disabled = true;
    startBtn.textContent = `Level ${selectedLevel} is Locked`;

    const isImmediateNext = selectedLevel === state.highestUnlockedLevel + 1;
    const skipCost = getLevelSkipCost(selectedLevel);
    const unlockBtn = document.getElementById("unlockWithCoinsBtn");

    document.getElementById("unlockTitle").textContent = `Level ${selectedLevel} Locked`;

    if (isImmediateNext) {
      document.getElementById("unlockSub").textContent =
        `Clear Level ${selectedLevel - 1} (4/4) OR spend ${skipCost} Coins to unlock now`;
      unlockBtn.classList.remove("hidden");
      unlockBtn.textContent = `Unlock (${skipCost} Coins)`;
      unlockBtn.disabled = state.coins < skipCost;
    } else {
      document.getElementById("unlockSub").textContent =
        `Unlock Level ${state.highestUnlockedLevel + 1} first to reach Level ${selectedLevel}`;
      unlockBtn.classList.add("hidden");
    }
  }
}

// Direct Coin Unlock Handler
document.getElementById("unlockWithCoinsBtn").addEventListener("click", async () => {
  const targetLvl = state.highestUnlockedLevel + 1;
  if (selectedLevel !== targetLvl) return;

  const cost = getLevelSkipCost(targetLvl);
  if (state.coins < cost) {
    showToast(`Need ${cost} Coins to unlock Level ${targetLvl}`);
    return;
  }

  state.coins -= cost;
  state.highestUnlockedLevel = targetLvl;
  await saveVault();
  showToast(`Level ${targetLvl} Unlocked! (-${cost} Coins)`);
});

/* =========================================================
   DIRECT BLUESKY APP POST SYSTEM
   ========================================================= */
function buildBlueskyPostText(isRoundShare = false) {
  const pageUrl = window.location.href;
  const rankName = RANK_TITLES[Math.min(RANK_TITLES.length - 1, state.highestUnlockedLevel - 1)];

  if (isRoundShare && session.telemetry.length > 0) {
    const bars = session.telemetry
      .map(t => {
        const meter = t.status === "fast" ? "■■■■■" : t.status === "hint" ? "■■■□□" : "■□□□□";
        return `${t.cat.padEnd(6, " ")} [${meter}] ${t.pts}p`;
      })
      .join("\n");

    return `ForgeGrid 3D • Level ${session.level} (${rankName})
Unlocked Stage: ${state.highestUnlockedLevel}/${MAX_LEVELS} | Points: ${state.points}

${bars}

Play here:
${pageUrl}`;
  }

  return `ForgeGrid 3D Progress Card
Highest Level Unlocked: ${state.highestUnlockedLevel}/${MAX_LEVELS} (${rankName})
Points: ${state.points} | Coins: ${state.coins}

Play here:
${pageUrl}`;
}

function postOnBlueskyApp(text) {
  const encoded = encodeURIComponent(text);
  const appLink = `bluesky://intent/compose?text=${encoded}`;
  const webLink = `https://bsky.app/intent/compose?text=${encoded}`;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isMobile) {
    window.location.href = appLink;
    setTimeout(() => {
      if (!document.hidden) {
        window.open(webLink, "_blank", "noopener,noreferrer");
      }
    }, 1200);
  } else {
    window.open(webLink, "_blank", "noopener,noreferrer");
  }
}

document.getElementById("postStatsBskyBtn").addEventListener("click", () => {
  postOnBlueskyApp(buildBlueskyPostText(false));
});

/* =========================================================
   DIRECT WORKING FEEDBACK SYSTEM
   ========================================================= */
const feedbackModal = document.getElementById("feedbackModal");

function openFeedbackModal() {
  feedbackModal.classList.remove("hidden");
}

document.getElementById("openFeedbackBtn").addEventListener("click", openFeedbackModal);
document.getElementById("resultFeedbackBtn").addEventListener("click", openFeedbackModal);
document.getElementById("closeFeedbackBtn").addEventListener("click", () => {
  feedbackModal.classList.add("hidden");
});

document.querySelectorAll(".rate-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".rate-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedRating = Number(btn.dataset.rate);
  });
});

function buildFeedbackPayload() {
  const topic = document.getElementById("fbTopicSelect").value;
  const msg = document.getElementById("fbMessageInput").value.trim();

  return {
    topic,
    msg,
    rating: selectedRating,
    timestamp: new Date().toISOString(),
    formattedText: `@droidforge.bsky.social ForgeGrid 3D Feedback (${selectedRating}/5 ★)
Topic: ${topic} | Stage: Level ${state.highestUnlockedLevel}
Message: ${msg}`
  };
}

function storeFeedbackLocally(payload) {
  try {
    const existing = JSON.parse(localStorage.getItem(FEEDBACK_LOG_KEY)) || [];
    existing.push(payload);
    localStorage.setItem(FEEDBACK_LOG_KEY, JSON.stringify(existing.slice(-50)));
  } catch {}
}

document.getElementById("submitFbBskyBtn").addEventListener("click", () => {
  const payload = buildFeedbackPayload();
  if (!payload.msg) {
    showToast("Please write your feedback message first");
    return;
  }
  storeFeedbackLocally(payload);
  document.getElementById("fbMessageInput").value = "";
  feedbackModal.classList.add("hidden");
  showToast("Opening Bluesky to post feedback...");
  postOnBlueskyApp(payload.formattedText);
});

document.getElementById("saveFbLocalBtn").addEventListener("click", async () => {
  const payload = buildFeedbackPayload();
  if (!payload.msg) {
    showToast("Please write your feedback message first");
    return;
  }
  storeFeedbackLocally(payload);
  try {
    await navigator.clipboard.writeText(payload.formattedText);
    showToast("Feedback saved & copied to clipboard!");
  } catch {
    showToast("Feedback saved locally!");
  }
  document.getElementById("fbMessageInput").value = "";
  feedbackModal.classList.add("hidden");
});

/* =========================================================
   QUESTION FETCHER (DIFFICULTY SCALED BY LEVEL)
   ========================================================= */
function getSeenIds() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY)) || [];
  } catch {
    return [];
  }
}

function addSeenIds(ids) {
  const set = new Set(getSeenIds());
  ids.forEach(id => set.add(id));
  localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(set).slice(-250)));
}

async function fetchQuestions(catKey, count = 4, lvl = 1) {
  const seen = new Set(getSeenIds());
  const diffParam = lvl <= 3 ? "&difficulty=easy" : lvl <= 7 ? "&difficulty=medium" : "&difficulty=hard";

  const catConfig = {
    TECH: [{ id: 18, cat: "TECH", amount: count + 2 }],
    ANIME: [{ id: 31, cat: "ANIME", amount: count + 2 }],
    MOVIE: [{ id: 11, cat: "CINEMA", amount: count + 2 }],
    MIX: [
      { id: 18, cat: "TECH", amount: 3 },
      { id: 31, cat: "ANIME", amount: 3 },
      { id: 11, cat: "CINEMA", amount: 3 }
    ]
  };

  const targets = catConfig[catKey] || catConfig.MIX;

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 4000);
    const responses = await Promise.all(
      targets.map(t =>
        fetch(`https://opentdb.com/api.php?amount=${t.amount}&category=${t.id}&type=multiple${diffParam}`, {
          signal: controller.signal
        }).then(r => r.json())
      )
    );
    clearTimeout(tid);

    let pool = [];
    responses.forEach((res, idx) => {
      if (res.response_code === 0 && Array.isArray(res.results)) {
        res.results.forEach(item => {
          const cleanQ = decodeHTML(item.question);
          const qId = "api_" + btoa(unescape(encodeURIComponent(cleanQ))).slice(0, 16);
          if (!seen.has(qId)) {
            const correct = decodeHTML(item.correct_answer);
            pool.push({
              id: qId,
              cat: targets[idx].cat,
              q: cleanQ,
              options: shuffleArray([correct, ...item.incorrect_answers.map(decodeHTML)]),
              answer: correct
            });
          }
        });
      }
    });

    if (pool.length >= count) {
      const chosen = shuffleArray(pool).slice(0, count);
      addSeenIds(chosen.map(q => q.id));
      return chosen;
    }
    throw new Error("Fallback");
  } catch {
    let bank =
      catKey === "MIX"
        ? [...FALLBACK_BANK.TECH, ...FALLBACK_BANK.ANIME, ...FALLBACK_BANK.MOVIE]
        : [...(FALLBACK_BANK[catKey] || FALLBACK_BANK.TECH)];

    let unseen = bank.filter(q => !seen.has(q.id));
    if (unseen.length < count) {
      localStorage.removeItem(SEEN_KEY);
      unseen = bank;
    }
    const chosen = shuffleArray(unseen).slice(0, count).map(q => ({
      ...q,
      options: shuffleArray(q.options)
    }));
    addSeenIds(chosen.map(q => q.id));
    return chosen;
  }
}

/* =========================================================
   GAMEPLAY & LEVEL COMPLETION LOGIC
   ========================================================= */
document.querySelectorAll(".cat-choice").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".cat-choice").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedCategory = btn.dataset.cat;
  });
});

function switchScreen(id) {
  ["startScreen", "gameScreen", "resultScreen"].forEach(s => {
    document.getElementById(s).classList.add("hidden");
  });
  document.getElementById(id).classList.remove("hidden");
}

async function startLevelGame(lvlToPlay) {
  if (lvlToPlay > state.highestUnlockedLevel) {
    showToast(`Unlock Level ${lvlToPlay} first!`);
    return;
  }

  const startBtn = document.getElementById("startBtn");
  startBtn.disabled = true;
  startBtn.textContent = `Loading Level ${lvlToPlay}...`;

  const qs = await fetchQuestions(selectedCategory, 4, lvlToPlay);
  const duration = getLevelTimeLimit(lvlToPlay);

  startBtn.disabled = false;

  session = {
    active: true,
    level: lvlToPlay,
    questions: qs,
    currentIndex: 0,
    telemetry: [],
    usedHint: false,
    timer: null,
    roundDuration: duration,
    timeLeft: duration,
    locked: false,
    roundPoints: 0,
    roundCoins: 0
  };

  document.querySelectorAll("#roundDots .dot").forEach((d, idx) => {
    d.className = idx === 0 ? "dot active" : "dot";
  });

  switchScreen("gameScreen");
  renderQuestion();
}

function renderQuestion() {
  const qObj = session.questions[session.currentIndex];
  session.usedHint = false;
  session.locked = false;
  session.timeLeft = session.roundDuration;

  document.getElementById("qCategory").textContent = `LEVEL ${session.level} • ${qObj.cat}`;
  document.getElementById("qNumber").textContent = `QUESTION ${session.currentIndex + 1} OF 4`;
  document.getElementById("questionText").textContent = qObj.q;

  document.getElementById("renewBtn").disabled = state.coins < RENEW_COST;
  document.getElementById("hintBtn").disabled = state.coins < HINT_COST;

  const container = document.getElementById("optionsContainer");
  container.innerHTML = "";
  const keys = ["A", "B", "C", "D"];

  qObj.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-btn";
    btn.innerHTML = `<span class="option-key">${keys[i]}</span> <span>${opt}</span>`;
    btn.addEventListener("click", () => handleAnswer(btn, opt));
    container.appendChild(btn);
  });

  startTimer();
}

function startTimer() {
  clearInterval(session.timer);
  const timerBox = document.getElementById("timerBox");
  const timeLeftEl = document.getElementById("timeLeft");
  timerBox.classList.remove("danger");
  timeLeftEl.textContent = session.timeLeft;

  session.timer = setInterval(() => {
    session.timeLeft--;
    timeLeftEl.textContent = session.timeLeft;
    if (session.timeLeft <= 5) timerBox.classList.add("danger");
    if (session.timeLeft <= 0) {
      clearInterval(session.timer);
      handleTimeout();
    }
  }, 1000);
}

function markDot(index, cls) {
  const dots = document.querySelectorAll("#roundDots .dot");
  if (dots[index]) dots[index].className = `dot ${cls}`;
  if (dots[index + 1]) dots[index + 1].classList.add("active");
}

function handleAnswer(clickedBtn, selectedOpt) {
  if (session.locked) return;
  session.locked = true;
  clearInterval(session.timer);

  const qObj = session.questions[session.currentIndex];
  const isCorrect = selectedOpt === qObj.answer;
  const timeTaken = Math.max(1, session.roundDuration - session.timeLeft);

  if (isCorrect) {
    clickedBtn.classList.add("correct");
    const status = session.usedHint ? "hint" : "fast";
    const pts = (session.usedHint ? 50 : 100) + session.timeLeft * 2;
    session.roundPoints += pts;

    session.telemetry.push({ cat: qObj.cat, status, timeTaken, pts });
    markDot(session.currentIndex, session.usedHint ? "done-yellow" : "done-green");
  } else {
    clickedBtn.classList.add("wrong");
    revealCorrect(qObj.answer);
    session.telemetry.push({ cat: qObj.cat, status: "miss", timeTaken, pts: 0 });
    markDot(session.currentIndex, "done-red");
  }

  setTimeout(nextQuestion, 950);
}

function handleTimeout() {
  if (session.locked) return;
  session.locked = true;

  const qObj = session.questions[session.currentIndex];
  revealCorrect(qObj.answer);
  session.telemetry.push({ cat: qObj.cat, status: "miss", timeTaken: session.roundDuration, pts: 0 });
  markDot(session.currentIndex, "done-red");
  setTimeout(nextQuestion, 950);
}

function revealCorrect(ans) {
  document.querySelectorAll(".option-btn").forEach(btn => {
    const span = btn.querySelector("span:last-child");
    if (span && span.textContent === ans) btn.classList.add("correct");
  });
}

function nextQuestion() {
  session.currentIndex++;
  if (session.currentIndex < session.questions.length) {
    renderQuestion();
  } else {
    finishLevel();
  }
}

async function finishLevel() {
  session.active = false;
  clearInterval(session.timer);

  const hits = session.telemetry.filter(t => t.status !== "miss").length;
  const isLevelCleared = hits === 4; // Must complete all 4 questions to clear level

  const badgeTag = document.getElementById("resultBadgeTag");
  const resTitle = document.getElementById("resultTitle");
  const resSub = document.getElementById("resultSub");
  const nextBtn = document.getElementById("nextLevelOrRetryBtn");

  state.points += session.roundPoints;

  if (isLevelCleared) {
    const coinReward = getLevelCoinReward(session.level);
    session.roundCoins = coinReward;
    state.coins += coinReward;
    state.streak++;

    if (!state.clearedLevels.includes(session.level)) {
      state.clearedLevels.push(session.level);
    }

    const nextLvl = Math.min(MAX_LEVELS, session.level + 1);
    const newlyUnlocked = nextLvl > state.highestUnlockedLevel;
    if (newlyUnlocked) {
      state.highestUnlockedLevel = nextLvl;
    }

    badgeTag.textContent = `LEVEL ${session.level} CLEARED`;
    resTitle.textContent =
      session.level < MAX_LEVELS
        ? `Level ${nextLvl} Unlocked! (+${coinReward} Coins)`
        : `Final Stage Mastered! (+${coinReward} Coins)`;
    resSub.textContent = "All 4 questions solved! Next stage is now open.";

    selectedLevel = nextLvl;
    nextBtn.textContent =
      session.level < MAX_LEVELS ? `Play Level ${nextLvl}` : `Replay Level ${MAX_LEVELS}`;
  } else {
    session.roundCoins = hits * 3; // Small consolation coins per hit
    state.coins += session.roundCoins;
    state.streak = 0;

    badgeTag.textContent = `LEVEL ${session.level} INCOMPLETE`;
    resTitle.textContent = `${hits}/4 Solved — Need 4/4 to Unlock Next Level`;
    resSub.textContent = `Retry Level ${session.level} OR unlock Level ${Math.min(MAX_LEVELS, session.level + 1)} with Coins from Level Map.`;

    selectedLevel = session.level;
    nextBtn.textContent = `Retry Level ${session.level}`;
  }

  await saveVault();

  document.getElementById("resLevel").textContent = session.level;
  document.getElementById("resStreak").textContent = state.streak;

  const barsContainer = document.getElementById("telemetryBars");
  barsContainer.innerHTML = "";
  session.telemetry.forEach((item, idx) => {
    const widthPct =
      item.status === "miss"
        ? 12
        : Math.max(
            35,
            Math.min(100, Math.round(((session.roundDuration - item.timeTaken + 3) / session.roundDuration) * 100))
          );

    const row = document.createElement("div");
    row.className = "t-row";
    row.innerHTML = `
      <span>Q${idx + 1} ${item.cat}</span>
      <div class="t-track">
        <div class="t-fill ${item.status}" style="width: ${widthPct}%"></div>
      </div>
      <span style="text-align:right">${item.pts > 0 ? `+${item.pts}p` : "MISS"}</span>
    `;
    barsContainer.appendChild(row);
  });

  const accuracyPct = Math.round((hits / 4) * 100);
  const avgSec = (
    session.telemetry.reduce((acc, cur) => acc + cur.timeTaken, 0) / 4
  ).toFixed(1);

  document.getElementById("metricAccuracy").textContent = `${accuracyPct}%`;
  document.getElementById("metricSpeed").textContent = `${avgSec}s`;
  document.getElementById("metricReward").textContent = `+${session.roundPoints}p / +${session.roundCoins}c`;

  switchScreen("resultScreen");
}

/* =========================================================
   POWER-UPS, RESTART & RESET CONTROLS
   ========================================================= */
document.getElementById("renewBtn").addEventListener("click", async () => {
  if (session.locked || state.coins < RENEW_COST) return;
  clearInterval(session.timer);
  state.coins -= RENEW_COST;
  await saveVault();

  document.getElementById("questionText").textContent = "Fetching fresh question...";
  const [freshQ] = await fetchQuestions(selectedCategory, 1, session.level);
  if (freshQ) session.questions[session.currentIndex] = freshQ;
  showToast("Question Renewed (-15 Coins)");
  renderQuestion();
});

document.getElementById("hintBtn").addEventListener("click", async () => {
  if (session.locked || session.usedHint || state.coins < HINT_COST) return;
  state.coins -= HINT_COST;
  await saveVault();

  session.usedHint = true;
  document.getElementById("hintBtn").disabled = true;

  const qObj = session.questions[session.currentIndex];
  const wrongBtns = Array.from(document.querySelectorAll(".option-btn")).filter(
    b => b.querySelector("span:last-child").textContent !== qObj.answer
  );
  shuffleArray(wrongBtns)
    .slice(0, 2)
    .forEach(b => b.classList.add("eliminated"));
  showToast("50/50 Hint Active (-10 Coins)");
});

document.getElementById("skipBtn").addEventListener("click", () => {
  if (session.locked) return;
  session.locked = true;
  clearInterval(session.timer);

  const qObj = session.questions[session.currentIndex];
  revealCorrect(qObj.answer);
  session.telemetry.push({ cat: qObj.cat, status: "miss", timeTaken: session.roundDuration, pts: 0 });
  markDot(session.currentIndex, "done-skip");
  setTimeout(nextQuestion, 850);
});

document.getElementById("startBtn").addEventListener("click", () => startLevelGame(selectedLevel));
document.getElementById("nextLevelOrRetryBtn").addEventListener("click", () => startLevelGame(selectedLevel));

document.getElementById("midRestartBtn").addEventListener("click", () => {
  clearInterval(session.timer);
  session.active = false;
  showToast(`Restarting Level ${session.level}...`);
  startLevelGame(session.level);
});

document.getElementById("backLobbyBtn").addEventListener("click", () => {
  clearInterval(session.timer);
  session.active = false;
  renderLobbyAndStats();
  switchScreen("startScreen");
});

document.getElementById("bskyShareBtn").addEventListener("click", () => {
  postOnBlueskyApp(buildBlueskyPostText(true));
});

document.getElementById("copyScoreBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(buildBlueskyPostText(true));
    showToast("Score card copied to clipboard");
  } catch {
    showToast("Copy unavailable");
  }
});

async function fullResetAll() {
  if (!confirm("Reset all Levels back to Level 1, Coins (back to 40), Points & Streak?")) return;
  clearInterval(session.timer);
  session.active = false;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SEEN_KEY);

  state = {
    streak: 0,
    coins: INITIAL_COINS,
    points: 0,
    highestUnlockedLevel: 1,
    clearedLevels: []
  };
  selectedLevel = 1;
  await saveVault();
  showToast("All Levels & Coins reset cleanly");
  switchScreen("startScreen");
}

document.getElementById("lobbyResetBtn").addEventListener("click", fullResetAll);

// Boot
loadVault();
