// FELIXIFY - A1 / B / C TOPICS (LIST · FLASHCARD 3D · QUIZ · SKILL LAB) + LOCALSTORAGE
const menuToggle = document.getElementById("menuToggle");
const navbar = document.getElementById("navbar");

if (menuToggle && navbar) {
    menuToggle.addEventListener("click", () => {
        const isOpen = navbar.classList.toggle("active");
        menuToggle.textContent = isOpen ? "✕" : "☰";
    });
    navbar.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", (e) => {
            if (currentMode === "quiz" && link.getAttribute("href") === "#flashcards") {
                e.preventDefault();
                showQuizLockNotice();
                return;
            }
            navbar.classList.remove("active");
            menuToggle.textContent = "☰";
        });
    });
}

let currentLevel = "A1";
let TOPICS = Array.isArray(window.A1_TOPICS) ? window.A1_TOPICS : [];
const MASTERED_KEY = "felixify_a1_mastered_v1";
const VIEWED_CARDS_KEY = "felixify_viewed_cards_v1";

let audioCtx = null;
function playSound(isCorrect) {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === "suspended") audioCtx.resume();

        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (isCorrect) {
            osc.type = "sine";
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.12);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.26);
        } else {
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.linearRampToValueAtTime(125, now + 0.22);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.26);
        }
    } catch {
        // Bỏ qua nếu trình duyệt chặn âm thanh
    }
}

function loadSet(key) {
    try {
        return new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch {
        return new Set();
    }
}

function saveSet(key, set) {
    localStorage.setItem(key, JSON.stringify([...set]));
}

function loadMastered() {
    return loadSet(MASTERED_KEY);
}

function saveMastered(set) {
    saveSet(MASTERED_KEY, set);
}

function wordKey(topicId, word) {
    return `${currentLevel}::${topicId}::${String(word || "").toLowerCase()}`;
}

function speakWord(text) {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
}

let mastered = loadMastered();
let viewedCards = loadSet(VIEWED_CARDS_KEY);
let activeTopicIndex = 0;
let searchQuery = "";
let currentMode = "flashcard"; // "list" | "flashcard" | "quiz"
let fcIndex = 0;
let fcFlipped = false;

const topicSelect = document.getElementById("topicSelect");
const topicSearch = document.getElementById("topicSearch");
const topicChips = document.getElementById("topicChips");
const modeListView = document.getElementById("modeListView");
const modeFlashcardView = document.getElementById("modeFlashcardView");
const modeQuizMount = document.getElementById("modeQuizMount");
const quizDockedNote = document.getElementById("quizDockedNote");
const quizBox = document.querySelector("#practice .quiz-box");
const quizParent = quizBox?.parentElement;

function getCurrentTopic() {
    return TOPICS[activeTopicIndex] || { id: 0, title: "Chủ đề", words: [] };
}

function getTopicViewedCount(topic = getCurrentTopic()) {
    const words = topic.words || [];
    if (!words.length) return 0;
    return words.filter((w) => viewedCards.has(wordKey(topic.id, w.word))).length;
}

function isTopicQuizUnlocked(topic = getCurrentTopic()) {
    const words = topic.words || [];
    if (!words.length) return true;
    return getTopicViewedCount(topic) >= words.length;
}

function markWordViewed(topicId, word) {
    if (!word) return;
    const key = wordKey(topicId, word);
    if (!viewedCards.has(key)) {
        viewedCards.add(key);
        saveSet(VIEWED_CARDS_KEY, viewedCards);
    }
}

function showQuizLockNotice() {
    const topic = getCurrentTopic();
    const total = (topic.words || []).length;
    const seen = getTopicViewedCount(topic);
    const msg = `Hãy xem hết thẻ của ${topic.title} (${seen}/${total} từ) trước khi mở Trắc nghiệm nhé.`;
    if (modeFlashcardView && !modeFlashcardView.hidden) {
        const el = document.getElementById("fcOpenedText");
        if (el) el.textContent = `🔒 ${msg}`;
    } else {
        alert(msg);
    }
}

function syncQuizGateUI() {
    const topic = getCurrentTopic();
    const total = (topic.words || []).length;
    const seen = getTopicViewedCount(topic);
    const unlocked = isTopicQuizUnlocked(topic);

    const quizBtn = document.querySelector('.a1-mode-btn[data-mode="quiz"]');
    if (quizBtn) {
        quizBtn.disabled = !unlocked;
        quizBtn.classList.toggle("is-locked", !unlocked);
        quizBtn.textContent = unlocked
            ? "✅ Trắc nghiệm"
            : `🔒 Trắc nghiệm (${seen}/${total})`;
        quizBtn.title = unlocked
            ? "Bắt đầu trắc nghiệm chủ đề này"
            : `Học hết ${total} thẻ của bài này để mở khóa (${seen}/${total})`;
    }

    const flashcardModeBtn = document.querySelector('.a1-mode-btn[data-mode="flashcard"]');
    const navFlashcardLink = navbar?.querySelector('a[href="#flashcards"]');
    const hideStudyPeeks = currentMode === "quiz";

    if (flashcardModeBtn) flashcardModeBtn.hidden = hideStudyPeeks;
    if (navFlashcardLink) navFlashcardLink.style.display = hideStudyPeeks ? "none" : "";
    if (topicSearch) topicSearch.hidden = hideStudyPeeks;
}

function getFilteredWords() {
    const topic = getCurrentTopic();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return topic.words;
    return topic.words.filter((w) =>
        [w.word, w.ipa, w.meaning, w.pos, w.en, w.vi]
            .filter(Boolean)
            .some((v) => v.toLowerCase().includes(q))
    );
}

function updateTopicProgress() {
    const topic = getCurrentTopic();
    const total = topic.words.length;
    const done = topic.words.filter((w) => mastered.has(wordKey(topic.id, w.word))).length;
    const badge = document.getElementById("fcTopic");
    if (badge) badge.textContent = `Đã thuộc: ${done} / ${total}`;
    syncQuizGateUI();
}

function renderTopicControls() {
    if (topicSelect) {
        topicSelect.innerHTML = TOPICS.map(
            (t, idx) => `<option value="${idx}" ${idx === activeTopicIndex ? "selected" : ""}>${t.title}</option>`
        ).join("");
    }
    if (topicChips) {
        topicChips.innerHTML = TOPICS.map(
            (t, idx) =>
                `<button type="button" class="a1-chip ${idx === activeTopicIndex ? "active" : ""}" data-topic-idx="${idx}">Bài ${t.id}</button>`
        ).join("");
        topicChips.querySelectorAll(".a1-chip").forEach((btn) => {
            btn.addEventListener("click", () => selectTopic(Number(btn.dataset.topicIdx)));
        });
    }
}

function setMode(mode) {
    if (mode === "quiz" && !isTopicQuizUnlocked()) {
        showQuizLockNotice();
        mode = "flashcard";
    }

    currentMode = mode;
    document.querySelectorAll(".a1-mode-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mode === mode);
    });

    if (modeListView) modeListView.hidden = mode !== "list";
    if (modeFlashcardView) modeFlashcardView.hidden = mode !== "flashcard";
    if (modeQuizMount) modeQuizMount.hidden = mode !== "quiz";

    if (mode === "quiz" && quizBox && modeQuizMount) {
        modeQuizMount.appendChild(quizBox);
        if (quizDockedNote) quizDockedNote.hidden = false;
        resetQuizForTopic();
    } else if (quizBox && quizParent && quizBox.parentElement !== quizParent) {
        quizParent.appendChild(quizBox);
        if (quizDockedNote) quizDockedNote.hidden = true;
    }

    syncQuizGateUI();
    renderActiveMode();
    window.dispatchEvent(new CustomEvent("felixify:levelchange", { detail: { level: currentLevel, topicIdx: activeTopicIndex } }));
}

function renderListMode() {
    if (!modeListView) return;
    const topic = getCurrentTopic();
    const words = getFilteredWords();
    if (!words.length) {
        modeListView.innerHTML = `<p class="fc-opened">Không tìm thấy từ phù hợp trong ${topic.title}.</p>`;
        return;
    }
    modeListView.innerHTML = words
        .map((w) => {
            const key = wordKey(topic.id, w.word);
            const isDone = mastered.has(key);
            return `
                <article class="a1-word-row ${isDone ? "is-learned" : ""}">
                    <div>
                        <strong>${w.word}</strong> <span class="fc-ipa">${w.ipa || ""}</span>
                        <div class="fc-pos" style="text-align:left">${w.meaning} · ${w.pos || ""}</div>
                        <small style="color:#94a3b8">${w.en || ""}</small>
                    </div>
                    <div class="a1-word-actions">
                        <button type="button" class="a1-mini-btn" data-speak="${encodeURIComponent(w.word)}">🔊</button>
                        <button type="button" class="a1-mini-btn" data-open-word="${encodeURIComponent(w.word)}">Lật thẻ</button>
                        <button type="button" class="a1-mini-btn" data-toggle-done="${encodeURIComponent(w.word)}">${isDone ? "✓ Đã thuộc" : "Đánh dấu"}</button>
                    </div>
                </article>`;
        })
        .join("");

    modeListView.querySelectorAll("[data-speak]").forEach((btn) =>
        btn.addEventListener("click", () => speakWord(decodeURIComponent(btn.dataset.speak)))
    );
    modeListView.querySelectorAll("[data-open-word]").forEach((btn) =>
        btn.addEventListener("click", () => {
            const targetWord = decodeURIComponent(btn.dataset.openWord);
            searchQuery = "";
            if (topicSearch) topicSearch.value = "";
            const words = getCurrentTopic().words;
            const foundIdx = words.findIndex((item) => item.word === targetWord);
            fcIndex = foundIdx >= 0 ? foundIdx : 0;
            fcFlipped = false;
            markWordViewed(topic.id, targetWord);
            setMode("flashcard");
        })
    );
    modeListView.querySelectorAll("[data-toggle-done]").forEach((btn) =>
        btn.addEventListener("click", () => {
            const word = decodeURIComponent(btn.dataset.toggleDone);
            const key = wordKey(topic.id, word);
            if (mastered.has(key)) mastered.delete(key);
            else {
                mastered.add(key);
                markWordViewed(topic.id, word);
            }
            saveMastered(mastered);
            updateTopicProgress();
            renderListMode();
        })
    );
}

function renderFlashcard() {
    const topic = getCurrentTopic();
    const words = getFilteredWords();
    const total = words.length;
    const fcCard = document.getElementById("fcCard");
    if (!fcCard) return;

    if (!total) {
        document.getElementById("fcWord").textContent = "Không có từ khớp";
        document.getElementById("fcIpa").textContent = "Thử xóa từ khóa tìm kiếm";
        document.getElementById("fcOpenedText").textContent = "0 / 0 từ";
        return;
    }

    fcIndex = ((fcIndex % total) + total) % total;
    const card = words[fcIndex];
    markWordViewed(topic.id, card.word);

    const key = wordKey(topic.id, card.word);
    const isDone = mastered.has(key);

    document.getElementById("fcIndex").textContent = `${fcIndex + 1} / ${total}`;
    document.getElementById("fcIndexBack").textContent = `${fcIndex + 1} / ${total}`;
    document.getElementById("fcWord").textContent = card.word;
    document.getElementById("fcIpa").textContent = card.ipa || "";
    document.getElementById("fcMeaning").textContent = card.meaning;
    document.getElementById("fcPos").textContent = card.pos || "";
    document.getElementById("fcCollocation").textContent = card.collocation || "";
    document.getElementById("fcLevelBadge").textContent = `${currentLevel} · BÀI ${topic.id}`;
    document.getElementById("fcDictLink").href =
        `https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(card.word.replace(/\s+/g, "-"))}`;
    document.getElementById("fcEn").textContent = card.en || "";
    document.getElementById("fcVi").textContent = card.vi || "";

    const doneCount = topic.words.filter((w) => mastered.has(wordKey(topic.id, w.word))).length;
    const seenCount = getTopicViewedCount(topic);
    document.getElementById("fcOpenedText").textContent =
        `Đã thuộc ${doneCount}/${topic.words.length} từ · Đã xem ${seenCount}/${topic.words.length} thẻ`;

    document.getElementById("fcFlipBtn").textContent = fcFlipped ? "▣ Xem từ" : "⇄ Lật thẻ";
    fcCard.classList.toggle("flipped", fcFlipped);
    document.getElementById("fcMarkLearned")?.classList.toggle("is-active", isDone);
    document.getElementById("fcMarkReview")?.classList.toggle("is-active", !isDone);
    syncQuizGateUI();
}

// QUIZ NÂNG CAO BÁM THEO CHỦ ĐỀ / CẤP ĐỘ ĐANG CHỌN
const questionEl = document.getElementById("question");
const answerListEl = document.getElementById("answerList");
const feedbackEl = document.getElementById("feedback");
const nextBtn = document.getElementById("nextBtn");
const scoreEl = document.getElementById("score");
const questionCountEl = document.getElementById("questionCount");
const progressBarEl = document.getElementById("progressBar");

const QUIZ_MAX_QUESTIONS = 15;

let quizQuestions = [];
let qIndex = 0;
let qScore = 0;
let qAnswered = false;
let qDone = false;

function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function maskSentenceWord(sentence = "", word = "") {
    if (!sentence || !word) return sentence;
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return sentence.replace(new RegExp(`\\b${escaped}[a-zA-Z]*`, "gi"), "_____");
}

function pickDistractors(candidates, correctValue, count = 3) {
    const unique = [...new Set(candidates.filter((v) => v && v !== correctValue))];
    return shuffleArray(unique).slice(0, count);
}

function buildTopicQuiz() {
    const topic = getCurrentTopic();
    const allWords = TOPICS.flatMap((t) => t.words || []);
    const topicWords = topic.words || [];

    const pool = topicWords.length >= QUIZ_MAX_QUESTIONS
        ? shuffleArray(topicWords).slice(0, QUIZ_MAX_QUESTIONS)
        : shuffleArray([
            ...topicWords,
            ...shuffleArray(allWords.filter((w) => !topicWords.includes(w)))
        ]).slice(0, Math.min(QUIZ_MAX_QUESTIONS, allWords.length || topicWords.length));

    const letters = ["A", "B", "C", "D"];

    return pool.map((item, idx) => {
        const samePosWords = allWords.filter((w) => w.pos && item.pos && w.pos === item.pos);
        const meaningPool = (samePosWords.length >= 4 ? samePosWords : allWords).map((w) => w.meaning);
        const wordPool = (samePosWords.length >= 4 ? samePosWords : allWords).map((w) => w.word);

        const type = idx % 3;

        if (type === 1 && item.en) {
            const masked = maskSentenceWord(item.en, item.word);
            if (masked !== item.en) {
                const distractors = pickDistractors(wordPool, item.word, 3);
                const options = shuffleArray([...distractors, item.word]);
                return {
                    word: item.word,
                    question: `Điền từ đúng: "${masked}"`,
                    answers: options.map((opt, i) => `${letters[i]}. ${opt}`),
                    correct: options.indexOf(item.word),
                    explanation: `${item.word} (${item.meaning}) — ${item.en}`
                };
            }
        }

        if (type === 2 && item.collocation) {
            const distractors = pickDistractors(meaningPool, item.meaning, 3);
            const options = shuffleArray([...distractors, item.meaning]);
            return {
                word: item.word,
                question: `Cụm "${item.collocation}" mang nghĩa nào?`,
                answers: options.map((opt, i) => `${letters[i]}. ${opt}`),
                correct: options.indexOf(item.meaning),
                explanation: `${item.collocation} → ${item.word}: ${item.meaning}`
            };
        }

        const distractors = pickDistractors(meaningPool, item.meaning, 3);
        const options = shuffleArray([...distractors, item.meaning]);
        return {
            word: item.word,
            question: `What does "${item.word}" mean?`,
            answers: options.map((opt, i) => `${letters[i]}. ${opt}`),
            correct: options.indexOf(item.meaning),
            explanation: `${item.word} (${item.ipa || ""}) = ${item.meaning}.`
        };
    });
}

function resetQuizForTopic() {
    quizQuestions = buildTopicQuiz();
    qIndex = 0;
    qScore = 0;
    qAnswered = false;
    qDone = false;
    renderQuestion();
}

function renderQuestion() {
    if (!questionEl || !quizQuestions.length) return;
    qAnswered = false;
    qDone = false;
    const topic = getCurrentTopic();
    const item = quizQuestions[qIndex];

    questionEl.innerHTML = "";
    const span = document.createElement("span");
    span.textContent = item.question;
    const audioBtn = document.createElement("button");
    audioBtn.type = "button";
    audioBtn.textContent = "🔊 Nghe";
    audioBtn.className = "a1-mini-btn";
    audioBtn.style.marginLeft = "10px";
    audioBtn.addEventListener("click", () => speakWord(item.word));
    questionEl.append(span, audioBtn);

    questionCountEl.textContent = `${currentLevel} · BÀI ${topic.id} · ${String(qIndex + 1).padStart(2, "0")} / ${String(quizQuestions.length).padStart(2, "0")}`;
    progressBarEl.style.width = `${((qIndex + 1) / quizQuestions.length) * 100}%`;
    feedbackEl.textContent = "Chọn một đáp án để kiểm tra theo chủ đề đang chọn.";
    feedbackEl.className = "feedback";
    nextBtn.textContent = qIndex === quizQuestions.length - 1 ? "XEM KẾT QUẢ →" : "CÂU TIẾP THEO →";
    nextBtn.disabled = true;
    scoreEl.textContent = `SCORE: ${qScore} / ${quizQuestions.length}`;

    answerListEl.innerHTML = "";
    item.answers.forEach((ans, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "answer-btn";
        btn.textContent = ans;
        btn.addEventListener("click", () => {
            if (qAnswered) return;
            qAnswered = true;
            answerListEl.querySelectorAll(".answer-btn").forEach((b, i) => {
                b.disabled = true;
                if (i === item.correct) b.classList.add("correct");
            });
            if (idx === item.correct) {
                qScore++;
                playSound(true);
                feedbackEl.textContent = "✓ Chính xác! " + item.explanation;
                feedbackEl.className = "feedback good";
            } else {
                btn.classList.add("wrong");
                playSound(false);
                feedbackEl.textContent = "✗ Chưa đúng! " + item.explanation;
                feedbackEl.className = "feedback bad";
            }
            scoreEl.textContent = `SCORE: ${qScore} / ${quizQuestions.length}`;
            nextBtn.disabled = false;
        });
        answerListEl.appendChild(btn);
    });
}

nextBtn?.addEventListener("click", () => {
    if (qDone) return resetQuizForTopic();
    if (!qAnswered) return;
    qIndex++;
    if (qIndex < quizQuestions.length) return renderQuestion();
    qDone = true;
    progressBarEl.style.width = "100%";
    questionEl.textContent = "Hoàn thành chủ đề!";
    answerListEl.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:20px;"><h2 style="color:#fbbf24;font-size:40px;">${qScore} / ${quizQuestions.length}</h2></div>`;
    nextBtn.textContent = "LÀM LẠI ↻";
    nextBtn.disabled = false;
});

function renderActiveMode() {
    updateTopicProgress();
    if (currentMode === "list") renderListMode();
    else if (currentMode === "flashcard") renderFlashcard();
    else renderQuestion();
}

function selectTopic(idx) {
    if (idx < 0 || idx >= TOPICS.length) return;
    activeTopicIndex = idx;
    fcIndex = 0;
    fcFlipped = false;
    renderTopicControls();
    resetQuizForTopic();
    if (currentMode === "quiz" && !isTopicQuizUnlocked()) {
        setMode("flashcard");
        showQuizLockNotice();
        return;
    }
    renderActiveMode();
}

document.querySelectorAll(".a1-mode-btn").forEach((btn) =>
    btn.addEventListener("click", () => setMode(btn.dataset.mode))
);
topicSelect?.addEventListener("change", (e) => selectTopic(Number(e.target.value)));
topicSearch?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    fcIndex = 0;
    renderActiveMode();
});

const fcCard = document.getElementById("fcCard");
fcCard?.addEventListener("click", () => {
    fcFlipped = !fcFlipped;
    renderFlashcard();
});
document.getElementById("fcFlipBtn")?.addEventListener("click", () => {
    fcFlipped = !fcFlipped;
    renderFlashcard();
});
document.getElementById("fcPrevBtn")?.addEventListener("click", () => {
    fcIndex--;
    fcFlipped = false;
    renderFlashcard();
});
document.getElementById("fcNextBtn")?.addEventListener("click", () => {
    fcIndex++;
    fcFlipped = false;
    renderFlashcard();
});
document.getElementById("fcSpeakFront")?.addEventListener("click", (e) => {
    e.stopPropagation();
    speakWord(getFilteredWords()[fcIndex]?.word);
});
document.getElementById("fcSpeakBack")?.addEventListener("click", (e) => {
    e.stopPropagation();
    speakWord(getFilteredWords()[fcIndex]?.word);
});
document.getElementById("fcMarkLearned")?.addEventListener("click", () => {
    const topic = getCurrentTopic();
    const card = getFilteredWords()[fcIndex];
    if (!card) return;
    mastered.add(wordKey(topic.id, card.word));
    markWordViewed(topic.id, card.word);
    saveMastered(mastered);
    updateTopicProgress();
    renderFlashcard();
});
document.getElementById("fcMarkReview")?.addEventListener("click", () => {
    const topic = getCurrentTopic();
    const card = getFilteredWords()[fcIndex];
    if (!card) return;
    mastered.delete(wordKey(topic.id, card.word));
    saveMastered(mastered);
    updateTopicProgress();
    renderFlashcard();
});

renderTopicControls();
resetQuizForTopic();
setMode("flashcard");

/// SKILL LAB (LISTENING · SPEAKING · READING · WRITING)
(() => {
    const cards = Array.from(document.querySelectorAll(".skill-card[data-skill]"));
    const lab = document.getElementById("skillLab");
    const badge = document.getElementById("skillLabBadge");
    const title = document.getElementById("skillLabTitle");
    const body = document.getElementById("skillLabBody");
    const prevBtn = document.getElementById("skillPrevWord");
    const nextBtn = document.getElementById("skillNextWord");

    if (!cards.length || !lab || !body) return;

    const LEVEL_MAP = {
        A1: () => (Array.isArray(window.A1_TOPICS) ? window.A1_TOPICS : []),
        B: () => (Array.isArray(window.B_TOPICS) ? window.B_TOPICS : []),
        C: () => (Array.isArray(window.C_TOPICS) ? window.C_TOPICS : [])
    };

    const getLevelWords = () => {
        const topics = (LEVEL_MAP[currentLevel] && LEVEL_MAP[currentLevel]()) || TOPICS || [];
        const activeWords = topics[activeTopicIndex]?.words || [];
        if (activeWords.length) return activeWords;

        const levelWords = topics.flatMap((t) => t.words || []);
        if (levelWords.length) return levelWords;

        return [
            ...(window.A1_TOPICS || []),
            ...(window.B_TOPICS || []),
            ...(window.C_TOPICS || [])
        ].flatMap((t) => t.words || []);
    };

    let activeSkill = "listening";
    let wordIndex = 0;

    const speak = (text, rate = 1) => {
        if (!("speechSynthesis" in window)) return;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "en-US";
        utter.rate = rate;
        window.speechSynthesis.speak(utter);
    };

    const escapeHtml = (str = "") =>
        String(str).replace(/[&<>"']/g, (m) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[m]));

    const renderLab = () => {
        const words = getLevelWords();
        if (!words.length) return;

        wordIndex = ((wordIndex % words.length) + words.length) % words.length;
        const item = words[wordIndex];

        cards.forEach((c) => c.classList.toggle("is-active", c.dataset.skill === activeSkill));
        badge.textContent = `${currentLevel} · ${activeSkill.toUpperCase()}`;

        if (activeSkill === "listening") {
            title.textContent = `Nghe & nhận diện: ${item.ipa || ""}`;
            body.innerHTML = `
                <p><strong>Collocation:</strong> ${escapeHtml(item.collocation || "")}</p>
                <p><strong>Câu ví dụ:</strong> ${escapeHtml(item.en || "")}</p>
                <div class="skill-lab__row">
                    <button type="button" id="btnListenWord">Nghe từ (1.0x)</button>
                    <button type="button" id="btnListenSlow">Nghe chậm (0.75x)</button>
                    <button type="button" id="btnRevealMeaning">Hiện đáp án</button>
                </div>
                <p id="skillAnswer" class="skill-lab__feedback" hidden>
                    <strong>${escapeHtml(item.word)}</strong> — ${escapeHtml(item.meaning || "")} (${escapeHtml(item.vi || "")})
                </p>
            `;
            document.getElementById("btnListenWord")?.addEventListener("click", () => speak(item.word, 1));
            document.getElementById("btnListenSlow")?.addEventListener("click", () => speak(item.en || item.word, 0.75));
            document.getElementById("btnRevealMeaning")?.addEventListener("click", () => {
                const el = document.getElementById("skillAnswer");
                if (el) el.hidden = !el.hidden;
            });
        }

        if (activeSkill === "speaking") {
            const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
            title.textContent = `Shadowing: ${item.word} (${item.ipa || ""})`;
            body.innerHTML = `
                <p>Đọc to câu mẫu: <em>"${escapeHtml(item.en || item.word)}"</em></p>
                <div class="skill-lab__row">
                    <button type="button" id="btnSpeakSample">Nghe mẫu</button>
                    ${SpeechRec ? '<button type="button" id="btnMic">Bật mic chấm thử</button>' : ""}
                    <button type="button" id="btnMarkSpoken">Đánh dấu đã đọc</button>
                </div>
                <p id="skillFeedback" class="skill-lab__feedback"></p>
            `;
            document.getElementById("btnSpeakSample")?.addEventListener("click", () => speak(item.en || item.word, 0.95));
            document.getElementById("btnMarkSpoken")?.addEventListener("click", () => {
                const fb = document.getElementById("skillFeedback");
                if (fb) fb.textContent = `Đã ghi nhận lượt đọc "${item.word}".`;
            });
            document.getElementById("btnMic")?.addEventListener("click", () => {
                const fb = document.getElementById("skillFeedback");
                const rec = new SpeechRec();
                rec.lang = "en-US";
                if (fb) fb.textContent = "Đang nghe...";
                rec.onresult = (e) => {
                    const heard = e.results[0][0].transcript;
                    if (fb) fb.textContent = `Bạn nói: "${heard}" — Mục tiêu: "${item.word}"`;
                };
                rec.onerror = () => {
                    if (fb) fb.textContent = "Không truy cập được mic, bạn dùng nút Đánh dấu đã đọc nhé.";
                };
                rec.start();
            });
        }

        if (activeSkill === "reading") {
            title.textContent = `Đọc hiểu ngữ cảnh: ${item.word} (${item.pos || ""})`;
            body.innerHTML = `
                <p><strong>EN:</strong> ${escapeHtml(item.en || "")}</p>
                <p><strong>Collocation:</strong> ${escapeHtml(item.collocation || "")}</p>
                <div class="skill-lab__row">
                    <button type="button" id="btnToggleVi">Hiện / Ẩn nghĩa tiếng Việt</button>
                </div>
                <p id="skillVi" class="skill-lab__feedback" hidden>
                    <strong>Nghĩa:</strong> ${escapeHtml(item.meaning || "")} — ${escapeHtml(item.vi || "")}
                </p>
            `;
            document.getElementById("btnToggleVi")?.addEventListener("click", () => {
                const el = document.getElementById("skillVi");
                if (el) el.hidden = !el.hidden;
            });
        }

        if (activeSkill === "writing") {
            title.textContent = `Đặt câu với: ${item.word}`;
            body.innerHTML = `
                <p>Gợi ý nghĩa: <strong>${escapeHtml(item.meaning || "")}</strong> · Cụm: <code>${escapeHtml(item.collocation || "")}</code></p>
                <input id="writingInput" class="skill-lab__input" type="text" placeholder="Viết 1 câu tiếng Anh có chứa '${escapeHtml(item.word)}'..." />
                <div class="skill-lab__row">
                    <button type="button" id="btnCheckWriting">Kiểm tra câu</button>
                    <button type="button" id="btnShowSample">Xem câu mẫu</button>
                </div>
                <p id="writingFeedback" class="skill-lab__feedback"></p>
            `;
            document.getElementById("btnCheckWriting")?.addEventListener("click", () => {
                const val = (document.getElementById("writingInput")?.value || "").trim();
                const fb = document.getElementById("writingFeedback");
                if (!fb) return;
                const ok = val.toLowerCase().includes(item.word.toLowerCase());
                fb.textContent = ok
                    ? "Ổn rồi, câu có chứa từ mục tiêu. So sánh thêm với câu mẫu nhé."
                    : `Chưa thấy từ "${item.word}" trong câu của bạn.`;
            });
            document.getElementById("btnShowSample")?.addEventListener("click", () => {
                const fb = document.getElementById("writingFeedback");
                if (fb) fb.textContent = `Mẫu: ${item.en || ""} (${item.vi || ""})`;
            });
        }
    };

    cards.forEach((card) => {
        const activate = () => {
            activeSkill = card.dataset.skill || "listening";
            renderLab();
            lab.scrollIntoView({ behavior: "smooth", block: "nearest" });
        };
        card.addEventListener("click", activate);
        card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                activate();
            }
        });
    });

    prevBtn?.addEventListener("click", () => {
        wordIndex--;
        renderLab();
    });
    nextBtn?.addEventListener("click", () => {
        wordIndex++;
        renderLab();
    });

    window.addEventListener("felixify:levelchange", () => {
        wordIndex = 0;
        renderLab();
    });

    renderLab();
})();

// CHUYỂN CẤP ĐỘ TỪ 3 THẺ KHÓA HỌC (A1 / B / C)
(() => {
    const LEVEL_DATA = {
        A1: () => (Array.isArray(window.A1_TOPICS) ? window.A1_TOPICS : []),
        B: () => (Array.isArray(window.B_TOPICS) ? window.B_TOPICS : []),
        C: () => (Array.isArray(window.C_TOPICS) ? window.C_TOPICS : [])
    };

    const cards = Array.from(document.querySelectorAll(".course-card"));
    const links = Array.from(document.querySelectorAll(".course-link[data-target-level]"));

    const applyLevel = (lv, shouldScroll = false) => {
        const nextTopics = (LEVEL_DATA[lv] && LEVEL_DATA[lv]()) || [];
        if (!nextTopics.length) {
            alert(`Chưa có dữ liệu cho cấp ${lv}. Kiểm tra lại file data-${lv.toLowerCase()}.js và thẻ <script> trong index.html nhé.`);
            return false;
        }

        currentLevel = lv;
        TOPICS = nextTopics;
        activeTopicIndex = 0;
        fcIndex = 0;
        fcFlipped = false;
        searchQuery = "";
        if (topicSearch) topicSearch.value = "";

        cards.forEach((card) => {
            const linkLv = card.querySelector(".course-link")?.dataset.targetLevel;
            card.classList.toggle("is-selected-level", linkLv === lv);
        });

        const label = document.getElementById("levelCurrentLabel");
        if (label) label.textContent = lv;

        renderTopicControls();
        resetQuizForTopic();
        setMode("flashcard");
        window.dispatchEvent(new CustomEvent("felixify:levelchange", { detail: { level: lv } }));

        const badge = document.getElementById("fcLevelBadge");
        if (badge) badge.textContent = `${lv} · BÀI ${TOPICS[0]?.id ?? 1}`;

        if (shouldScroll) {
            document.getElementById("flashcards")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return true;
    };

    links.forEach((link) => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const lv = link.dataset.targetLevel || "A1";
            applyLevel(lv, true);
        });
    });

    cards.forEach((card) => {
        const link = card.querySelector(".course-link[data-target-level]");
        if (!link) return;
        card.style.cursor = "pointer";
        card.addEventListener("click", (e) => {
            if (e.target.closest("a")) return;
            applyLevel(link.dataset.targetLevel || "A1", true);
        });
    });
})();