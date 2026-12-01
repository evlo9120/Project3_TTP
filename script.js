const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const originTextEl = document.querySelector("#origin-text p");
let originText = originTextEl.textContent;
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");

const wpmDisplay = document.querySelector("#wpm");
const errorDisplay = document.querySelector("#errors");
const scoreList = document.querySelector("#score-list");

const paragraphs = [
    "The quick brown fox jumps over the lazy dog while the morning sun climbs slowly above the quiet hills.",
    "Practice makes progress. Every keystroke you type with care today builds the speed and accuracy you will rely on tomorrow.",
    "A good programmer looks both ways before crossing a one-way street, because bugs can come from any direction at all.",
    "Rain tapped softly against the window as she opened her laptop, ready to finish the last chapter of her novel.",
    "Coffee, curiosity, and a stubborn refusal to give up are the three ingredients behind most great ideas.",
    "The library was silent except for the gentle rustle of pages and the distant hum of an old ceiling fan."
];

const SCORE_KEY = "typingTestTopScores";
let startTime = null;
let elapsedMs = 0;
let interval = null;
let timerRunning = false;
let errorCount = 0;
let prevLength = 0;
let finished = false;

// Add leading zero to numbers 9 or below (purely for aesthetics):
function leadingZero(time) {
    return time <= 9 ? "0" + time : time;
}

// Run a standard minute/second/hundredths timer:
function runTimer() {
    elapsedMs = Date.now() - startTime;
    const minutes = Math.floor(elapsedMs / 60000);
    const seconds = Math.floor(elapsedMs / 1000) % 60;
    const hundredths = Math.floor(elapsedMs / 10) % 100;
    theTimer.innerHTML = leadingZero(minutes) + ":" + leadingZero(seconds) + ":" + leadingZero(hundredths);
    updateWPM();
}

function updateWPM() {
    const seconds = elapsedMs / 1000;
    if (seconds <= 0) {
        wpmDisplay.textContent = "0";
        return;
    }
    const wpm = (testArea.value.length / 5) / (seconds / 60);
    wpmDisplay.textContent = Math.round(wpm);
}

function setBorder(state) {
    testWrapper.classList.remove("state-typing", "state-error", "state-done");
    if (state) testWrapper.classList.add("state-" + state);
}

// Match the text entered with the provided text on the page:
function spellCheck() {
    const value = testArea.value;

    if (value.length > prevLength) {
        for (let i = prevLength; i < value.length; i++) {
            if (value[i] !== originText[i]) errorCount++;
        }
        errorDisplay.textContent = errorCount;
    }
    prevLength = value.length;
    if (value.length === originText.length && value !== originText) alert(JSON.stringify(originText) + "\n" + JSON.stringify(value));

    if (value === originText) {
        finishTest();
    } else if (originText.substring(0, value.length) === value) {
        setBorder(value.length > 0 ? "typing" : null);
    } else {
        setBorder("error");
    }
}

function finishTest() {
    clearInterval(interval);
    interval = null;
    finished = true;
    runTimer();
    setBorder("done");
    testArea.readOnly = true;
    saveScore({
        time: elapsedMs,
        wpm: Math.round((originText.length / 5) / (elapsedMs / 1000 / 60)),
        errors: errorCount
    });
}

function loadScores() {
    try {
        const stored = JSON.parse(localStorage.getItem(SCORE_KEY));
        return Array.isArray(stored) ? stored : [];
    } catch (e) {
        return [];
    }
}

function saveScore(score) {
    const scores = loadScores();
    scores.push(score);
    scores.sort((a, b) => a.time - b.time);
    const top3 = scores.slice(0, 3);
    try {
        localStorage.setItem(SCORE_KEY, JSON.stringify(top3));
    } catch (e) {  }
    renderScores();
}

function formatTime(ms) {
    const m = Math.floor(ms / 60000);
    const s = Math.floor(ms / 1000) % 60;
    const h = Math.floor(ms / 10) % 100;
    return leadingZero(m) + ":" + leadingZero(s) + ":" + leadingZero(h);
}

function renderScores() {
    const scores = loadScores();
    scoreList.innerHTML = "";
    if (scores.length === 0) {
        const li = document.createElement("li");
        li.className = "no-scores";
        li.textContent = "No scores yet. Finish a test to set one.";
        scoreList.appendChild(li);
        return;
    }
    scores.forEach(function (s) {
        const li = document.createElement("li");
        li.textContent = formatTime(s.time) + " \u2013 " + s.wpm + " WPM, " + s.errors + " errors";
        scoreList.appendChild(li);
    });
}

function loadRandomParagraph() {
    let next;
    do {
        next = paragraphs[Math.floor(Math.random() * paragraphs.length)];
    } while (next === originText && paragraphs.length > 1);
    originText = next;
    originTextEl.textContent = next;
}

// Start the timer:
function start() {
    if (!timerRunning && !finished) {
        timerRunning = true;
        startTime = Date.now();
        interval = setInterval(runTimer, 10);
    }
}

// Reset everything:
function reset() {
    clearInterval(interval);
    interval = null;
    timerRunning = false;
    finished = false;
    startTime = null;
    elapsedMs = 0;
    prevLength = 0;
    errorCount = 0;

    testArea.value = "";
    testArea.readOnly = false;
    theTimer.innerHTML = "00:00:00";
    wpmDisplay.textContent = "0";
    errorDisplay.textContent = "0";
    setBorder(null);
    loadRandomParagraph();
    testArea.focus();
}

// Event listeners for keyboard input and the reset button:
testArea.addEventListener("keydown", start);
testArea.addEventListener("input", spellCheck);
resetButton.addEventListener("click", reset);

loadRandomParagraph();
renderScores();