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
const MASTERED_KEY = "felixify_mastered_v1";
const VIEWED_CARDS_KEY = "felixify_viewed_cards_v1";

// KHO LỜI KHEN RANDOM THEO 4 MỨC ĐIỂM
const PRAISE_POOL = {
    mastery: [
        "Quá đỉnh luôn! Nghe, đọc, viết, nói đều chắc tay — giữ nhịp này là bứt tốc cực nhanh.",
        "Xuất sắc thực sự! Tới mức này thì từ vựng gần như nằm gọn trong phản xạ rồi.",
        "10/10 không có nhưng! Sự kiên trì của bạn đang trả quả ngọt rõ rệt đó.",
        "Cực mượt! Bạn hoàn thành chủ đề này như một người đã quen dùng tiếng Anh hằng ngày."
    ],
    good: [
        "Nền tảng rất ổn rồi, chỉ cần rà lại vài từ dễ nhầm là chạm mốc Mastery ngay.",
        "Khá tốt quá chừng! Thêm một lượt ôn nhẹ nữa là điểm sẽ nhảy vọt.",
        "Phong độ đang rất sáng — giữ nhịp học đều đặn như vậy nhé!",
        "Bạn làm tốt hơn mình nghĩ đó! Tập trung thêm xíu ở kỹ năng còn hơi khựng là hoàn hảo."
    ],
    keepGoing: [
        "Đi đúng hướng rồi đó! Ưu tiên nghe lại phát âm chậm và đặt thêm câu ngắn nhé.",
        "Khởi đầu ổn áp rồi, chỉ cần lật thêm vài vòng flashcard là nhớ sâu hơn hẳn.",
        "Mỗi lần làm là một lần não quen từ hơn — cứ giữ đà này nha!",
        "Chưa đỉnh nhất nhưng chắc chắn đang tiến bộ. Nghỉ chút rồi làm lại sẽ mượt hơn."
    ],
    review: [
        "Không sao cả, coi như làm nóng thôi — mở lại flashcard lật vài vòng rồi quay lại nhé!",
        "Sai ở bước luyện tập là cách nhớ lâu nhất đó, mình ôn lại nhẹ nhàng thôi.",
        "Ai bắt đầu cũng cần vài vòng làm quen. Lần sau quay lại chắc chắn điểm sẽ khác hẳn!",
        "Hít thở sâu rồi xem lại các từ vừa trượt nhé, bạn làm được mà!"
    ]
};

function getRandomPraise(percent) {
    let key = "review";
    let label = "Cần ôn lại (Review Needed)";
    if (percent >= 90) {
        key = "mastery";
        label = "Xuất sắc (Mastery)";
    } else if (percent >= 75) {
        key = "good";
        label = "Khá tốt (Good Progress)";
    } else if (percent >= 50) {
        key = "keepGoing";
        label = "Đạt yêu cầu (Keep Practicing)";
    }
    const list = PRAISE_POOL[key];
    const message = list[Math.floor(Math.random() * list.length)];
    return { label, message };
}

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

function triggerStudyEvent() {
    window.dispatchEvent(new CustomEvent("felixify:study"));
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

const isZaloWebView = /Zalo/i.test(navigator.userAgent || "");
let fallbackAudio = null;

function playFallbackTts(text, rate = 0.92) {
    try {
        if (!fallbackAudio) fallbackAudio = new Audio();
        fallbackAudio.pause();
        fallbackAudio.src =
            `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=${encodeURIComponent(text)}`;
        fallbackAudio.playbackRate = rate;
        fallbackAudio.play().catch(() => {});
    } catch {
        // Bỏ qua nếu bị chặn
    }
}

function speakWord(text, rate = 0.92) {
    const clean = String(text || "").trim();
    if (!clean) return;

    if (isZaloWebView || !("speechSynthesis" in window)) {
        playFallbackTts(clean, rate);
        return;
    }

    try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = "en-US";
        u.rate = rate;

        const voices = window.speechSynthesis.getVoices() || [];
        const enVoice =
            voices.find((v) => /en-US/i.test(v.lang)) ||
            voices.find((v) => /^en/i.test(v.lang));
        if (enVoice) u.voice = enVoice;

        let started = false;
        u.onstart = () => { started = true; };
        u.onerror = () => {
            if (!started) playFallbackTts(clean, rate);
        };

        window.speechSynthesis.speak(u);

        setTimeout(() => {
            if (!started && !window.speechSynthesis.speaking) {
                playFallbackTts(clean, rate);
            }
        }, 450);
    } catch {
        playFallbackTts(clean, rate);
    }
}

if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
    };
}

let mastered = loadMastered();
let viewedCards = loadSet(VIEWED_CARDS_KEY);
const unlockedTopicKeys = new Set();
let unlockAnimTimer = null;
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
const practiceSection = document.getElementById("practice");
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

function shakeElement(el) {
    if (!el) return;
    el.classList.remove("is-shaking");
    void el.offsetWidth;
    el.classList.add("is-shaking");
    clearTimeout(el._shakeTimer);
    el._shakeTimer = setTimeout(() => el.classList.remove("is-shaking"), 460);
}

function showQuizLockNotice() {
    const topic = getCurrentTopic();
    const total = (topic.words || []).length;
    const seen = getTopicViewedCount(topic);
    const msg = `Hoàn thành bài học để khám phá (${seen}/${total} thẻ)`;

    const quizBtn = document.querySelector('.a1-mode-btn[data-mode="quiz"]');
    shakeElement(quizBtn);

    const overlay = practiceSection?.querySelector(".fx-chain-lock-overlay");
    if (overlay) {
        shakeElement(overlay);
        const msgEl = overlay.querySelector(".fx-chain-lock-msg");
        if (msgEl) msgEl.textContent = `🔒 ${msg}`;
    }

    let notice = document.getElementById("quizLockToast");
    if (!notice && modeFlashcardView) {
        notice = document.createElement("div");
        notice.id = "quizLockToast";
        notice.style.cssText =
            "margin:10px 0;padding:10px 14px;border-radius:10px;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.45);color:#fde68a;font-size:14px;";
        modeFlashcardView.prepend(notice);
    }
    if (notice) {
        notice.textContent = `🔒 ${msg}`;
        notice.hidden = false;
        clearTimeout(notice._timer);
        notice._timer = setTimeout(() => {
            notice.hidden = true;
        }, 3200);
    } else {
        alert(msg);
    }
}

function buildChainLockSVG() {
    return `
        <svg viewBox="0 0 560 92" fill="none" aria-hidden="true">
            <path d="M12 46 H244" stroke="#94a3b8" stroke-width="10" stroke-linecap="round" stroke-dasharray="18 10"/>
            <path d="M316 46 H548" stroke="#94a3b8" stroke-width="10" stroke-linecap="round" stroke-dasharray="18 10"/>
            <circle cx="280" cy="46" r="36" fill="#0f172a" stroke="#fbbf24" stroke-width="3.5"/>
            <path d="M268 44 V35.5 C268 28.8 273.4 24 280 24 C286.6 24 292 28.8 292 35.5 V44" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round"/>
            <rect x="263" y="43" width="34" height="26" rx="6" fill="#fbbf24"/>
            <circle cx="280" cy="54" r="3.5" fill="#0f172a"/>
            <path d="M280 57.5 V63" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
        </svg>
    `;
}

function playUnlockSound() {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const now = audioCtx.currentTime;
        [587.33, 783.99, 1046.5].forEach((freq, idx) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);
            gain.gain.setValueAtTime(0.14, now + idx * 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.26);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.28);
        });
    } catch {
        // Bỏ qua nếu trình duyệt chặn âm thanh
    }
}

function triggerUnlockAndScroll(lockHost, overlay) {
    const target = practiceSection || lockHost;
    if (target) {
        target.hidden = false;
        target.style.display = "";
        target.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    playUnlockSound();

    if (!overlay) {
        lockHost?.classList.remove("is-locked-section");
        practiceSection?.classList.remove("is-locked-section");
        return;
    }

    const msgEl = overlay.querySelector(".fx-chain-lock-msg");
    if (msgEl) {
        msgEl.textContent = "🔓 Đã hoàn thành bài học — Đang mở khóa...";
    }

    overlay.classList.remove("is-unlocking");
    void overlay.offsetWidth;
    overlay.classList.add("is-unlocking");

    clearTimeout(unlockAnimTimer);
    unlockAnimTimer = setTimeout(() => {
        lockHost?.classList.remove("is-locked-section");
        practiceSection?.classList.remove("is-locked-section");
        overlay.remove();
    }, 950);
}

function syncPracticeSection() {
    if (!practiceSection) return;
    const topic = getCurrentTopic();
    const topicKey = `${currentLevel}::${topic.id}`;
    const unlocked = isTopicQuizUnlocked(topic);
    const lockHost = quizBox || practiceSection;

    if (currentMode === "quiz") {
        unlockedTopicKeys.add(topicKey);
        practiceSection.hidden = true;
        practiceSection.style.display = "none";
        lockHost.classList.remove("is-locked-section");
        practiceSection.classList.remove("is-locked-section");
        const existing = practiceSection.querySelector(".fx-chain-lock-overlay");
        if (existing) existing.remove();
        return;
    }

    practiceSection.hidden = false;
    practiceSection.style.display = "";

    let overlay = lockHost.querySelector(".fx-chain-lock-overlay");
    if (quizBox) {
        practiceSection.querySelectorAll(":scope > .fx-chain-lock-overlay").forEach((el) => el.remove());
    }

    if (!unlocked) {
        unlockedTopicKeys.delete(topicKey);
        practiceSection.classList.add("is-locked-section");
        lockHost.classList.add("is-locked-section");

        const total = (topic.words || []).length;
        const seen = getTopicViewedCount(topic);

        if (!overlay) {
            overlay = document.createElement("div");
            overlay.className = "fx-chain-lock-overlay";
            overlay.setAttribute("role", "button");
            overlay.setAttribute("tabindex", "0");
            overlay.innerHTML = `
                <div class="fx-chain-visual">${buildChainLockSVG()}</div>
                <div class="fx-chain-lock-msg"></div>
            `;
            const triggerShake = (e) => {
                e.preventDefault();
                e.stopPropagation();
                showQuizLockNotice();
            };
            overlay.addEventListener("click", triggerShake);
            overlay.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") triggerShake(e);
            });
            lockHost.appendChild(overlay);
        }

        const msgEl = overlay.querySelector(".fx-chain-lock-msg");
        if (msgEl) {
            msgEl.textContent = `🔒 Hoàn thành bài học để khám phá (${seen}/${total} thẻ)`;
        }
    } else {
        const justUnlocked = !unlockedTopicKeys.has(topicKey);
        unlockedTopicKeys.add(topicKey);

        if (justUnlocked && (overlay || lockHost.classList.contains("is-locked-section"))) {
            triggerUnlockAndScroll(lockHost, overlay);
        } else {
            lockHost.classList.remove("is-locked-section");
            practiceSection.classList.remove("is-locked-section");
            if (overlay && !overlay.classList.contains("is-unlocking")) {
                overlay.remove();
            }
        }
    }
}

function syncQuizGateUI() {
    const topic = getCurrentTopic();
    const total = (topic.words || []).length;
    const seen = getTopicViewedCount(topic);
    const unlocked = isTopicQuizUnlocked(topic);

    const quizBtn = document.querySelector('.a1-mode-btn[data-mode="quiz"]');
    if (quizBtn) {
        quizBtn.disabled = false;
        quizBtn.setAttribute("aria-disabled", String(!unlocked));
        quizBtn.classList.toggle("is-locked", !unlocked);
        quizBtn.textContent = unlocked
            ? "✅ Trắc nghiệm"
            : `⛓️🔒 Trắc nghiệm (${seen}/${total})`;
        quizBtn.title = unlocked
            ? "Bắt đầu trắc nghiệm chủ đề này"
            : `Hoàn thành bài học để khám phá (${seen}/${total})`;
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
    syncPracticeSection();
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
        return;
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
    syncPracticeSection();
    renderActiveMode();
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
                triggerStudyEvent();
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
    syncPracticeSection();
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
            triggerStudyEvent();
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
    triggerStudyEvent();
    progressBarEl.style.width = "100%";

    const percent = Math.round((qScore / quizQuestions.length) * 100);
    const topic = typeof getCurrentTopic === "function" ? getCurrentTopic() : null;
window.dispatchEvent(new CustomEvent("felixify:quiz-complete", {
  detail: {
    level: typeof currentLevel !== "undefined" ? currentLevel : "A1",
    topicId: topic && topic.id != null ? topic.id : (typeof activeTopicIndex !== "undefined" ? activeTopicIndex : 0),
    topicIndex: typeof activeTopicIndex !== "undefined" ? activeTopicIndex : 0,
    score: qScore,
    total: quizQuestions.length,
    scoreRatio: quizQuestions.length ? qScore / quizQuestions.length : 0
  }
}));

    const { label, message } = getRandomPraise(percent);

    questionEl.textContent = "Hoàn thành chủ đề!";
    answerListEl.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:22px 16px;">
            <h2 style="color:#fbbf24;font-size:40px;margin:0 0 6px;">${qScore} / ${quizQuestions.length} (${percent}%)</h2>
            <p style="color:#fde68a;font-weight:700;font-size:16px;margin:0 0 8px;">${label}</p>
            <p style="color:#e2e8f0;font-size:15px;margin:0;line-height:1.5;">${message}</p>
        </div>
    `;
    feedbackEl.textContent = "Nhấn Làm lại để thử lại chủ đề này hoặc chuyển sang bài tiếp theo.";
    feedbackEl.className = "feedback";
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
    window.dispatchEvent(new CustomEvent("felixify:levelchange", { detail: { level: currentLevel, topicIdx: idx } }));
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
    triggerStudyEvent();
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
syncPracticeSection();

// SKILL LAB (LISTENING · SPEAKING · READING · WRITING)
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

    const speak = (text, rate = 1) => speakWord(text, rate);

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
                triggerStudyEvent();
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
                if (ok) triggerStudyEvent();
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
