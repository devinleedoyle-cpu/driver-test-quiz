// Iowa Learner's Permit Study App - Main Application

// ==================== DATA LOADING ====================
let allQuestions = [];

async function loadQuestions() {
    try {
        const response = await fetch('data/questions.json');
        const data = await response.json();
        allQuestions = data.questions;
        initializeApp();
    } catch (e) {
        console.error('Failed to load questions:', e);
    }
}

// ==================== STATE MANAGEMENT ====================
function getDefaultState() {
    return {
        answered: {},
        totalCorrect: 0,
        totalIncorrect: 0,
        categoryStats: {},
        missedQuestions: {},
        mockTestResults: [],
        practiceResults: [],
        dailyGoal: 20,
        dailyCount: 0,
        dailyDate: getTodayStr(),
        streak: 0,
        bestStreak: 0,
        studyDays: [],
        lastStudyDate: null
    };
}

function getState() {
    const saved = localStorage.getItem('iowaPermitState');
    if (saved) {
        const state = JSON.parse(saved);
        if (state.dailyDate !== getTodayStr()) {
            updateStreak(state);
            state.dailyCount = 0;
            state.dailyDate = getTodayStr();
        }
        return state;
    }
    return getDefaultState();
}

function saveState(state) {
    localStorage.setItem('iowaPermitState', JSON.stringify(state));
}

function getTodayStr() {
    return new Date().toISOString().split('T')[0];
}

function updateStreak(state) {
    const today = getTodayStr();
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (state.lastStudyDate === today) return;
    if (state.dailyCount > 0) {
        if (!state.studyDays.includes(state.dailyDate)) {
            state.studyDays.push(state.dailyDate);
        }
    }
    if (state.lastStudyDate === yesterday || state.lastStudyDate === today) {
        if (state.dailyCount > 0) {
            state.streak++;
        }
    } else if (state.lastStudyDate !== today) {
        state.streak = state.dailyCount > 0 ? 1 : 0;
    }
    if (state.streak > state.bestStreak) {
        state.bestStreak = state.streak;
    }
    state.lastStudyDate = today;
}

function markStudiedToday(state) {
    const today = getTodayStr();
    if (state.lastStudyDate !== today) {
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        if (state.lastStudyDate === yesterday || state.lastStudyDate === today) {
            if (state.dailyCount <= 1) state.streak++;
        } else {
            state.streak = 1;
        }
        state.lastStudyDate = today;
        if (!state.studyDays.includes(today)) {
            state.studyDays.push(today);
        }
    }
    if (state.streak > state.bestStreak) {
        state.bestStreak = state.streak;
    }
}

// ==================== INITIALIZATION ====================
function initializeApp() {
    setupNavigation();
    setupDailyGoal();
    updateDashboard();
}

function setupNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchView(btn.dataset.view);
        });
    });
}

function setupDailyGoal() {
    const state = getState();
    document.getElementById('dailyGoalInput').value = state.dailyGoal;
}

function switchView(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

    const viewMap = {
        dashboard: 'dashboardView',
        study: 'studyView',
        practice: 'practiceView',
        mock: 'mockView',
        review: 'reviewView',
        progress: 'progressView',
        settings: 'settingsView'
    };

    const targetId = viewMap[view];
    if (targetId) {
        document.getElementById(targetId).classList.add('active');
    }

    const navBtn = document.querySelector(`.nav-btn[data-view="${view}"]`);
    if (navBtn) navBtn.classList.add('active');

    if (view === 'dashboard') updateDashboard();
    if (view === 'progress') updateProgressView();
    if (view === 'study') initStudyMode();
    if (view === 'practice') startPractice();
    if (view === 'settings') setupDailyGoal();
}

// ==================== DASHBOARD ====================
function updateDashboard() {
    const state = getState();
    const today = new Date();
    document.getElementById('todayDate').textContent = today.toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    document.getElementById('dailyCount').textContent = state.dailyCount;
    document.getElementById('dailyGoalDisplay').textContent = state.dailyGoal;
    const dailyPct = Math.min(100, (state.dailyCount / state.dailyGoal) * 100);
    document.getElementById('dailyProgressBar').style.width = dailyPct + '%';
    const remaining = Math.max(0, state.dailyGoal - state.dailyCount);
    document.getElementById('dailyMessage').textContent = remaining > 0
        ? `${remaining} more question${remaining !== 1 ? 's' : ''} to reach today's goal!`
        : 'Daily goal reached! Great work!';

    const total = state.totalCorrect + state.totalIncorrect;
    const accuracy = total > 0 ? Math.round((state.totalCorrect / total) * 100) : 0;
    document.getElementById('totalAnswered').textContent = total;
    document.getElementById('overallAccuracy').textContent = accuracy + '%';
    document.getElementById('questionsMissedCount').textContent = Object.keys(state.missedQuestions).length;
    document.getElementById('mockTestsCompleted').textContent = state.mockTestResults.length;

    document.getElementById('currentStreak').textContent = state.streak;
    document.getElementById('bestStreak').textContent = state.bestStreak;

    updateReadiness(state);
    updateTwoWeekCalendar(state);
    updateCategoryPerformance(state);
}

function updateReadiness(state) {
    const total = state.totalCorrect + state.totalIncorrect;
    if (total === 0) {
        document.getElementById('readinessPercent').textContent = '0%';
        document.getElementById('readinessCircle').className = 'readiness-circle';
        document.getElementById('readinessDetails').innerHTML = '<p>Start studying to see your readiness!</p>';
        return;
    }

    const accuracy = (state.totalCorrect / total) * 100;
    const recentPractice = state.practiceResults.length > 0
        ? state.practiceResults.slice(-5).reduce((a, r) => a + r.percentage, 0) / Math.min(5, state.practiceResults.length)
        : accuracy;
    const mockAvg = state.mockTestResults.length > 0
        ? state.mockTestResults.reduce((a, r) => a + r.percentage, 0) / state.mockTestResults.length
        : 0;
    const weakCats = getWeakCategories(state).length;

    let score = 0;
    score += Math.min(30, (accuracy / 100) * 30);
    score += Math.min(25, (recentPractice / 100) * 25);
    score += Math.min(20, (state.mockTestResults.length / 5) * 20);
    score += Math.min(15, (Math.min(total, 200) / 200) * 15);
    score += Math.max(0, 10 - (weakCats * 2));

    score = Math.round(Math.min(100, Math.max(0, score)));

    document.getElementById('readinessPercent').textContent = score + '%';
    const circle = document.getElementById('readinessCircle');
    circle.className = 'readiness-circle ' + (score >= 80 ? 'high' : score >= 50 ? 'medium' : 'low');

    let advice = '';
    if (score >= 90) advice = 'Excellent! You are well prepared for the test.';
    else if (score >= 75) advice = 'Good progress! Keep practicing to solidify your knowledge.';
    else if (score >= 50) advice = 'You are getting there. Focus on your weak areas.';
    else advice = 'Keep studying! Use Study Mode to learn the material.';

    document.getElementById('readinessDetails').innerHTML = `
        <p><strong>Overall accuracy:</strong> ${accuracy}%</p>
        <p><strong>Recent practice:</strong> ${Math.round(recentPractice)}%</p>
        <p><strong>Mock tests:</strong> ${state.mockTestResults.length} completed</p>
        <p><strong>Weak categories:</strong> ${weakCats}</p>
        <p style="margin-top:8px;font-weight:500;">${advice}</p>
    `;
}

function updateTwoWeekCalendar(state) {
    const container = document.getElementById('twoWeekCalendar');
    container.innerHTML = '';
    const today = new Date();
    for (let i = 0; i < 14; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - 13 + i);
        const dateStr = d.toISOString().split('T')[0];
        const dayNum = d.getDate();
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
        const isCompleted = state.studyDays.includes(dateStr);
        const isToday = dateStr === getTodayStr();

        const div = document.createElement('div');
        div.className = 'day-item' + (isCompleted ? ' completed' : '') + (isToday ? ' today' : '');
        div.innerHTML = `<span class="day-num">${dayNum}</span><span>${dayName.substring(0, 2)}</span>`;
        container.appendChild(div);
    }
}

function updateCategoryPerformance(state) {
    const container = document.getElementById('categoryPerformance');
    const categories = {};

    allQuestions.forEach(q => {
        if (!categories[q.category]) categories[q.category] = { correct: 0, total: 0 };
        categories[q.category].total++;
        if (state.answered[q.id] === true) categories[q.category].correct++;
    });

    const hasData = Object.values(categories).some(c => c.correct > 0 || (state.categoryStats[c] && state.categoryStats[c].total > 0));

    if (!hasData) {
        container.innerHTML = '<p class="empty-state">Complete some questions to see your category performance!</p>';
        return;
    }

    container.innerHTML = '';
    Object.entries(categories).sort((a, b) => {
        const aPct = a[1].total > 0 ? a[1].correct / a[1].total : 0;
        const bPct = b[1].total > 0 ? b[1].correct / b[1].total : 0;
        return bPct - aPct;
    }).forEach(([cat, data]) => {
        const pct = data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0;
        const level = pct >= 80 ? 'high' : pct >= 60 ? 'medium' : 'low';
        const div = document.createElement('div');
        div.className = 'category-item';
        div.innerHTML = `
            <span class="category-name">${cat}</span>
            <div class="category-bar-container">
                <div class="category-bar ${level}" style="width:${pct}%"></div>
            </div>
            <span class="category-percent">${pct}%</span>
        `;
        container.appendChild(div);
    });
}

// ==================== QUIZ ENGINE ====================
function shuffleArray(arr) {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function getShuffledOptions(question) {
    const options = question.options.map((text, idx) => ({ text, originalIndex: idx }));
    return shuffleArray(options);
}

function renderQuestion(container, question, options, callback) {
    const letters = ['A', 'B', 'C', 'D'];
    const questionEl = container.querySelector('.question-display');
    const optionsEl = container.querySelector('.options-list');

    questionEl.innerHTML = `
        <span class="question-category">${question.category}</span>
        <p>${question.question}</p>
    `;

    optionsEl.innerHTML = '';
    options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span class="option-letter">${letters[i]}</span><span>${opt.text}</span>`;
        btn.addEventListener('click', () => handleAnswer(container, btn, optionsEl, question, opt, callback));
        optionsEl.appendChild(btn);
    });
}

function handleAnswer(container, selectedBtn, optionsEl, question, selectedOpt, callback) {
    const isCorrect = selectedOpt.originalIndex === question.answer;
    const state = getState();

    state.answered[question.id] = isCorrect;
    if (!state.categoryStats[question.category]) {
        state.categoryStats[question.category] = { correct: 0, total: 0 };
    }
    state.categoryStats[question.category].total++;

    if (isCorrect) {
        state.totalCorrect++;
        state.categoryStats[question.category].correct++;
        if (state.missedQuestions[question.id]) {
            state.missedQuestions[question.id].corrected = true;
        }
    } else {
        state.totalIncorrect++;
        if (!state.missedQuestions[question.id]) {
            state.missedQuestions[question.id] = { count: 0, category: question.category, corrected: false };
        }
        state.missedQuestions[question.id].count++;
        state.missedQuestions[question.id].corrected = false;
    }

    state.dailyCount++;
    markStudiedToday(state);
    saveState(state);

    optionsEl.querySelectorAll('.option-btn').forEach(btn => {
        btn.classList.add('disabled');
        const optText = btn.querySelector('span:last-child').textContent;
        const isThisCorrect = question.options[question.answer] === optText;
        if (isThisCorrect) btn.classList.add('correct');
    });
    if (!isCorrect) selectedBtn.classList.add('incorrect');

    const feedbackEl = container.querySelector('.feedback-area');
    feedbackEl.className = 'feedback-area ' + (isCorrect ? 'correct-feedback' : 'incorrect-feedback');
    feedbackEl.innerHTML = `
        <h4>${isCorrect ? 'Correct!' : 'Incorrect'}</h4>
        <p>${question.explanation}</p>
        ${question.source ? `<p class="source">Source: ${question.source}</p>` : ''}
    `;
    feedbackEl.classList.remove('hidden');

    const nextBtn = container.querySelector('.next-btn');
    if (nextBtn) nextBtn.classList.remove('hidden');

    if (callback) callback(isCorrect, question);
}

// ==================== STUDY MODE ====================
let studyState = { questions: [], index: 0 };

function initStudyMode() {
    studyState.questions = shuffleArray([...allQuestions]);
    studyState.index = 0;
    showStudyQuestion();
}

function showStudyQuestion() {
    if (studyState.index >= studyState.questions.length) {
        studyState.index = 0;
        studyState.questions = shuffleArray([...allQuestions]);
    }
    const q = studyState.questions[studyState.index];
    const opts = getShuffledOptions(q);
    const container = document.getElementById('studyContainer');
    document.getElementById('studyCounter').textContent =
        `Question ${studyState.index + 1} / ${studyState.questions.length}`;

    document.getElementById('studyFeedback').classList.add('hidden');
    document.getElementById('studyNext').classList.add('hidden');

    renderQuestion(container, q, opts, () => {});
}

function nextStudyQuestion() {
    studyState.index++;
    showStudyQuestion();
}

// ==================== PRACTICE MODE ====================
let practiceState = { questions: [], index: 0, correct: 0, incorrect: 0, missedList: [] };

function startPractice() {
    practiceState = {
        questions: shuffleArray([...allQuestions]).slice(0, 20),
        index: 0, correct: 0, incorrect: 0, missedList: []
    };
    switchViewDirect('practice');
    showPracticeQuestion();
}

function switchViewDirect(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const viewMap = { practice: 'practiceView' };
    if (viewMap[view]) document.getElementById(viewMap[view]).classList.add('active');
}

function showPracticeQuestion() {
    if (practiceState.index >= practiceState.questions.length) {
        showPracticeResults();
        return;
    }
    const q = practiceState.questions[practiceState.index];
    const opts = getShuffledOptions(q);
    const container = document.getElementById('practiceContainer');
    document.getElementById('practiceCounter').textContent =
        `${practiceState.index + 1} / ${practiceState.questions.length}`;
    document.getElementById('practiceProgressFill').style.width =
        ((practiceState.index / practiceState.questions.length) * 100) + '%';

    document.getElementById('practiceFeedback').classList.add('hidden');
    document.getElementById('practiceNext').classList.add('hidden');

    renderQuestion(container, q, opts, (isCorrect, question) => {
        if (isCorrect) practiceState.correct++;
        else {
            practiceState.incorrect++;
            practiceState.missedList.push(question);
        }
    });
}

function nextPracticeQuestion() {
    practiceState.index++;
    showPracticeQuestion();
}

function showPracticeResults() {
    switchViewDirect('practiceResults');
    const total = practiceState.correct + practiceState.incorrect;
    const pct = total > 0 ? Math.round((practiceState.correct / total) * 100) : 0;

    const state = getState();
    state.practiceResults.push({
        date: getTodayStr(),
        score: practiceState.correct,
        total: total,
        percentage: pct
    });
    saveState(state);

    document.getElementById('practiceResultsScore').innerHTML =
        `<span class="${pct >= 80 ? 'pass' : 'fail'}">${pct}%</span>`;
    document.getElementById('practiceResultsScore').querySelector('span').style.cssText =
        `font-size:3rem;font-weight:700;`;

    let missedCategories = {};
    practiceState.missedList.forEach(q => {
        if (!missedCategories[q.category]) missedCategories[q.category] = 0;
        missedCategories[q.category]++;
    });

    document.getElementById('practiceResultsDetails').innerHTML = `
        <div class="detail-row"><span>Total Questions</span><span>${total}</span></div>
        <div class="detail-row"><span>Correct</span><span style="color:var(--correct)">${practiceState.correct}</span></div>
        <div class="detail-row"><span>Incorrect</span><span style="color:var(--incorrect)">${practiceState.incorrect}</span></div>
        <div class="detail-row"><span>Accuracy</span><span>${pct}%</span></div>
        ${Object.keys(missedCategories).length > 0 ? `<div class="detail-row"><span>Categories Missed</span><span>${Object.keys(missedCategories).join(', ')}</span></div>` : ''}
    `;

    const missedContainer = document.getElementById('practiceResultsMissed');
    if (practiceState.missedList.length > 0) {
        missedContainer.innerHTML = '<h4>Questions Missed</h4>' +
            practiceState.missedList.map(q =>
                `<div class="missed-item"><div class="missed-q">${q.question}</div><div class="missed-a">Correct: ${q.options[q.answer]}</div></div>`
            ).join('');
    } else {
        missedContainer.innerHTML = '<h4 style="color:var(--correct)">Perfect Score!</h4>';
    }
}

function retryMissedPractice() {
    if (practiceState.missedList.length === 0) {
        showToast('No missed questions to retry!');
        return;
    }
    practiceState = {
        questions: shuffleArray([...practiceState.missedList]),
        index: 0, correct: 0, incorrect: 0, missedList: []
    };
    switchViewDirect('practice');
    showPracticeQuestion();
}

// ==================== MOCK PERMIT TEST ====================
let mockState = { questions: [], index: 0, answers: [], submitted: false };

function startMockTest() {
    mockState = {
        questions: shuffleArray([...allQuestions]).slice(0, 35),
        index: 0, answers: [], submitted: false
    };
    switchViewDirect('mock');
    showMockQuestion();
}

function switchViewDirect(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const viewMap = {
        practice: 'practiceView',
        practiceResults: 'practiceResultsView',
        mock: 'mockView',
        mockResults: 'mockResultsView',
        review: 'reviewView'
    };
    if (viewMap[view]) document.getElementById(viewMap[view]).classList.add('active');
}

function showMockQuestion() {
    if (mockState.index >= mockState.questions.length) {
        showMockResults();
        return;
    }
    const q = mockState.questions[mockState.index];
    const opts = getShuffledOptions(q);
    const container = document.getElementById('mockContainer');
    document.getElementById('mockCounter').textContent =
        `${mockState.index + 1} / ${mockState.questions.length}`;
    document.getElementById('mockProgressFill').style.width =
        ((mockState.index / mockState.questions.length) * 100) + '%';

    const optionsEl = container.querySelector('.options-list');
    const questionEl = container.querySelector('.question-display');
    const letters = ['A', 'B', 'C', 'D'];

    questionEl.innerHTML = `<p>${q.question}</p>`;
    optionsEl.innerHTML = '';

    opts.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span class="option-letter">${letters[i]}</span><span>${opt.text}</span>`;
        btn.addEventListener('click', () => {
            optionsEl.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            mockState.answers[mockState.index] = opt;
        });
        optionsEl.appendChild(btn);
    });

    document.getElementById('mockNext').textContent =
        mockState.index === mockState.questions.length - 1 ? 'Submit Test' : 'Next Question →';
}

function nextMockQuestion() {
    if (!mockState.answers[mockState.index]) {
        showToast('Please select an answer before continuing.');
        return;
    }
    mockState.index++;
    showMockQuestion();
}

function showMockResults() {
    switchViewDirect('mockResults');
    const totalQuestions = mockState.questions.length;
    let correct = 0;
    const missed = [];

    mockState.questions.forEach((q, i) => {
        const answer = mockState.answers[i];
        if (answer && answer.originalIndex === q.answer) {
            correct++;
        } else {
            missed.push(q);
            const state = getState();
            if (!state.missedQuestions[q.id]) {
                state.missedQuestions[q.id] = { count: 0, category: q.category, corrected: false };
            }
            state.missedQuestions[q.id].count++;
            state.missedQuestions[q.id].corrected = false;
            state.answered[q.id] = false;
            state.totalIncorrect++;
        }
    });

    const incorrect = totalQuestions - correct;
    const pct = Math.round((correct / totalQuestions) * 100);
    const passing = pct >= 80;

    const state = getState();
    state.mockTestResults.push({
        date: getTodayStr(),
        score: correct,
        total: totalQuestions,
        percentage: pct,
        passed: passing
    });
    saveState(state);

    document.getElementById('mockResultsScore').innerHTML =
        `<span style="font-size:3rem;font-weight:700;color:${passing ? 'var(--correct)' : 'var(--incorrect)'}">${correct}/${totalQuestions}</span>`;
    document.getElementById('mockResultsScore').innerHTML +=
        `<br><span style="font-size:1.5rem;font-weight:600;">${pct}%</span>`;

    document.getElementById('mockResultsStatus').className = 'results-status ' + (passing ? 'pass' : 'fail');
    document.getElementById('mockResultsStatus').textContent = passing
        ? 'PASSED! You would pass the Iowa permit test!'
        : 'DID NOT PASS. You need 80% (28/35) to pass. Keep studying!';

    document.getElementById('mockResultsDetails').innerHTML = `
        <div class="detail-row"><span>Total Questions</span><span>${totalQuestions}</span></div>
        <div class="detail-row"><span>Correct</span><span style="color:var(--correct)">${correct}</span></div>
        <div class="detail-row"><span>Incorrect</span><span style="color:var(--incorrect)">${incorrect}</span></div>
        <div class="detail-row"><span>Passing Score</span><span>28/35 (80%)</span></div>
        <div class="detail-row"><span>Your Score</span><span>${correct}/35 (${pct}%)</span></div>
    `;

    const missedContainer = document.getElementById('mockResultsMissed');
    if (missed.length > 0) {
        missedContainer.innerHTML = '<h4>Questions Missed</h4>' +
            missed.map(q => {
                const userAns = mockState.answers[mockState.questions.indexOf(q)];
                return `<div class="missed-item">
                    <div class="missed-q">${q.question}</div>
                    <div class="missed-a">Your answer: ${userAns ? userAns.text : 'None'}<br>Correct: ${q.options[q.answer]}</div>
                </div>`;
            }).join('');
    } else {
        missedContainer.innerHTML = '<h4 style="color:var(--correct)">Perfect Score!</h4>';
    }
}

function exitMockTest() {
    if (mockState.index > 0 && !mockState.submitted && mockState.index < mockState.questions.length) {
        if (confirm('Are you sure you want to exit? Your progress will be lost.')) {
            switchView('dashboard');
        }
    } else {
        switchView('dashboard');
    }
}

// ==================== REVIEW MISSED ====================
let reviewState = { questions: [], index: 0 };

function startReviewMissed() {
    const state = getState();
    const missedIds = Object.keys(state.missedQuestions)
        .filter(id => !state.missedQuestions[id].corrected);

    if (missedIds.length === 0) {
        switchView('review');
        document.getElementById('reviewEmpty').classList.remove('hidden');
        document.getElementById('reviewContainer').style.display = 'none';
        return;
    }

    const questions = missedIds
        .map(id => allQuestions.find(q => q.id === parseInt(id)))
        .filter(Boolean);

    reviewState = { questions: shuffleArray(questions), index: 0 };
    switchView('review');
    document.getElementById('reviewEmpty').classList.add('hidden');
    document.getElementById('reviewContainer').style.display = '';
    showReviewQuestion();
}

function showReviewQuestion() {
    if (reviewState.index >= reviewState.questions.length) {
        document.getElementById('reviewContainer').innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">&#127881;</span>
                <h3>All Caught Up!</h3>
                <p>You've reviewed all your missed questions.</p>
                <button class="action-btn" onclick="switchView('dashboard')">Back to Home</button>
            </div>`;
        return;
    }

    const q = reviewState.questions[reviewState.index];
    const opts = getShuffledOptions(q);
    const container = document.getElementById('reviewContainer');
    document.getElementById('reviewCounter').textContent =
        `${reviewState.index + 1} / ${reviewState.questions.length}`;

    document.getElementById('reviewFeedback').classList.add('hidden');
    document.getElementById('reviewNext').classList.add('hidden');

    renderQuestion(container, q, opts, () => {});
}

function nextReviewQuestion() {
    reviewState.index++;
    showReviewQuestion();
}

// ==================== WEAK AREAS ====================
function getWeakCategories(state) {
    const categories = {};
    allQuestions.forEach(q => {
        if (!categories[q.category]) categories[q.category] = { correct: 0, total: 0 };
        categories[q.category].total++;
        if (state.answered[q.id] === true) categories[q.category].correct++;
    });

    return Object.entries(categories)
        .filter(([_, data]) => data.total > 0)
        .map(([cat, data]) => ({
            category: cat,
            accuracy: (data.correct / data.total) * 100,
            total: data.total
        }))
        .filter(c => c.accuracy < 80)
        .sort((a, b) => a.accuracy - b.accuracy);
}

function startWeakAreas() {
    const state = getState();
    const weak = getWeakCategories(state);

    if (weak.length === 0) {
        showToast('No weak areas identified yet. Keep practicing!');
        return;
    }

    const weakCategories = weak.map(w => w.category);
    const questions = allQuestions.filter(q => weakCategories.includes(q.category));

    if (questions.length < 10) {
        showToast('Not enough questions in weak areas. Try practicing more first!');
        return;
    }

    practiceState = {
        questions: shuffleArray(questions).slice(0, Math.min(20, questions.length)),
        index: 0, correct: 0, incorrect: 0, missedList: []
    };

    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById('practiceView').classList.add('active');
    showPracticeQuestion();
}

// ==================== PROGRESS VIEW ====================
function updateProgressView() {
    const state = getState();
    const total = state.totalCorrect + state.totalIncorrect;
    const accuracy = total > 0 ? Math.round((state.totalCorrect / total) * 100) : 0;

    document.getElementById('pTotalAnswered').textContent = total;
    document.getElementById('pAccuracy').textContent = accuracy + '%';
    document.getElementById('pCorrect').textContent = state.totalCorrect;
    document.getElementById('pIncorrect').textContent = state.totalIncorrect;

    const categories = {};
    allQuestions.forEach(q => {
        if (!categories[q.category]) categories[q.category] = { correct: 0, total: 0 };
        categories[q.category].total++;
        if (state.answered[q.id] === true) categories[q.category].correct++;
    });

    const breakdownEl = document.getElementById('progressCategoryBreakdown');
    if (Object.values(categories).some(c => c.correct > 0)) {
        breakdownEl.innerHTML = Object.entries(categories)
            .filter(([_, data]) => data.correct > 0 || data.total > 0)
            .sort((a, b) => {
                const aPct = a[1].total > 0 ? a[1].correct / a[1].total : 0;
                const bPct = b[1].total > 0 ? b[1].correct / b[1].total : 0;
                return bPct - aPct;
            })
            .map(([cat, data]) => {
                const pct = data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0;
                return `<div class="category-breakdown-item">
                    <span class="category-name">${cat}</span>
                    <div class="category-bar-container">
                        <div class="category-bar ${pct >= 80 ? 'high' : pct >= 60 ? 'medium' : 'low'}" style="width:${pct}%"></div>
                    </div>
                    <span class="category-percent">${pct}%</span>
                </div>`;
            }).join('');
    } else {
        breakdownEl.innerHTML = '<p class="empty-state">No category data yet.</p>';
    }

    const catEntries = Object.entries(categories)
        .filter(([_, data]) => data.total > 0)
        .map(([cat, data]) => ({ cat, pct: Math.round((data.correct / data.total) * 100) }))
        .sort((a, b) => b.pct - a.pct);

    const bestWorstEl = document.getElementById('progressBestWorst');
    if (catEntries.length > 0) {
        bestWorstEl.innerHTML = `
            <div class="best-worst-item best"><strong>Best:</strong> ${catEntries[0].cat} (${catEntries[0].pct}%)</div>
            <div class="best-worst-item worst"><strong>Weakest:</strong> ${catEntries[catEntries.length - 1].cat} (${catEntries[catEntries.length - 1].pct}%)</div>
        `;
    } else {
        bestWorstEl.innerHTML = '<p class="empty-state">No data yet.</p>';
    }

    const mockHistoryEl = document.getElementById('progressMockHistory');
    if (state.mockTestResults.length > 0) {
        mockHistoryEl.innerHTML = state.mockTestResults.slice(-10).reverse().map(r =>
            `<div class="mock-history-item">
                <span>${r.date}</span>
                <span>${r.score}/${r.total} (${r.percentage}%)</span>
                <span style="color:${r.passed ? 'var(--correct)' : 'var(--incorrect)'}">${r.passed ? 'Passed' : 'Failed'}</span>
            </div>`
        ).join('');
    }

    const recentScoresEl = document.getElementById('progressRecentScores');
    if (state.practiceResults.length > 0) {
        recentScoresEl.innerHTML = state.practiceResults.slice(-10).reverse().map(r =>
            `<div class="score-history-item">
                <span>${r.date}</span>
                <span>${r.score}/${r.total} (${r.percentage}%)</span>
            </div>`
        ).join('');
    }
}

// ==================== SETTINGS ====================
function saveDailyGoal() {
    const val = parseInt(document.getElementById('dailyGoalInput').value);
    if (val < 5 || val > 100) {
        showToast('Please enter a value between 5 and 100.');
        return;
    }
    const state = getState();
    state.dailyGoal = val;
    saveState(state);
    showToast('Daily goal saved!');
}

function resetProgress() {
    showModal('Reset Progress', 'Clear all scores and statistics?', () => {
        const state = getState();
        const fresh = getDefaultState();
        state.totalCorrect = 0;
        state.totalIncorrect = 0;
        state.categoryStats = {};
        state.answered = {};
        state.practiceResults = [];
        state.mockTestResults = [];
        saveState(state);
        updateDashboard();
        showToast('Progress reset!');
    });
}

function resetMissed() {
    showModal('Reset Missed Questions', 'Clear your missed questions list?', () => {
        const state = getState();
        state.missedQuestions = {};
        saveState(state);
        showToast('Missed questions reset!');
    });
}

function resetStreak() {
    showModal('Reset Streak', 'Reset your study streak to zero?', () => {
        const state = getState();
        state.streak = 0;
        state.bestStreak = 0;
        state.studyDays = [];
        state.lastStudyDate = null;
        saveState(state);
        updateDashboard();
        showToast('Streak reset!');
    });
}

function resetAll() {
    showModal('Reset Everything', 'This will delete ALL your progress data. This cannot be undone!', () => {
        localStorage.removeItem('iowaPermitState');
        updateDashboard();
        showToast('All data reset!');
    }, true);
}

// ==================== MODAL ====================
function showModal(title, message, onConfirm, isDanger = false) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = message;
    const btn = document.getElementById('modalConfirmBtn');
    btn.className = 'confirm-btn' + (isDanger ? ' danger' : '');
    btn.onclick = () => { closeModal(); onConfirm(); };
    document.getElementById('confirmModal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('confirmModal').classList.add('hidden');
}

// ==================== TOAST ====================
function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ==================== START ====================
document.addEventListener('DOMContentLoaded', loadQuestions);
