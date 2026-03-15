/* ============================================================
   LifeOS AI — App Logic
   Navigation · AI Chat · Daily Planner · Habit Tracker
   ============================================================ */

'use strict';

// ── Storage helpers ─────────────────────────────────────────
const store = {
  get: (k, def = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } },
  set: (k, v)          => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

// ── State ───────────────────────────────────────────────────
let tasks  = store.get('lifeos_tasks',  []);
let habits = store.get('lifeos_habits', []);
let currentView = 'home';

// ── Utilities ───────────────────────────────────────────────
function today() { return new Date().toISOString().slice(0, 10); }   // YYYY-MM-DD

function showToast(msg, emoji = '✅') {
  const t = document.getElementById('toast');
  t.textContent = emoji + '  ' + msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2800);
}

function fmtTime(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ── Navigation ──────────────────────────────────────────────
function navigateTo(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const el = document.getElementById('view-' + view);
  const nav = document.getElementById('nav-' + view);
  if (el)  el.classList.add('active');
  if (nav) nav.classList.add('active');

  currentView = view;

  if (view === 'home')    renderHome();
  if (view === 'planner') renderPlanner();
  if (view === 'habits')  renderHabits();
}

document.querySelectorAll('.nav-item[data-view]').forEach(item => {
  item.addEventListener('click', () => navigateTo(item.dataset.view));
});

// ── Greeting / Home ──────────────────────────────────────────
const TIPS = [
  "Start your morning with 5 minutes of planning — it multiplies your productivity all day. 🌅",
  "Break your biggest goal into 3 tiny steps. Focus only on step 1 today. 🎯",
  "Every habit you track builds evidence that you're the kind of person who follows through. 🔑",
  "The Pomodoro technique: 25 min deep work, 5 min break. Try it for your next study session. ⏱️",
  "Your sleep is your superpower. 7–8 hours improves memory, focus, and mood by 40%+. 😴",
  "Don't break the chain! Even 2 minutes counts to keep your habit streak alive. 🔥",
  "Write down your 3 most important tasks (MIT) before anything else. MIT = momentum. ✏️",
  "Drink water first thing in the morning — hydration boosts cognitive performance by up to 20%. 💧",
  "Procrastination is a signal, not a flaw. Ask: am I unclear on the next step? 🧠",
  "Progress > Perfection. A done task beats a perfect plan every time. 🚀",
];

function initGreeting() {
  const h = new Date().getHours();
  const emoji    = h < 12 ? '☀️' : h < 17 ? '🌤️' : h < 21 ? '🌆' : '🌙';
  const greet    = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night';
  const subs     = [
    'Ready to make today extraordinary? 🚀',
    'Let\'s build something great today! 💪',
    'Focus. Flow. Finish. You\'ve got this! 🎯',
    'Small steps, big results. Start now! ⚡',
  ];

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' });

  document.getElementById('greeting-emoji').textContent = emoji;
  document.getElementById('greeting-text').textContent  = greet + '!';
  document.getElementById('greeting-sub').textContent   = subs[Math.floor(Math.random() * subs.length)];
  document.getElementById('greeting-date').textContent  = dateStr;

  // Pick daily tip (rotates daily)
  const dayIndex = now.getDate() % TIPS.length;
  document.getElementById('daily-tip-text').textContent = TIPS[dayIndex];
}

function renderHome() {
  initGreeting();

  // Stats
  const todayTasks = tasks.filter(t => t.date === today());
  const doneTasks  = todayTasks.filter(t => t.done);
  document.getElementById('stat-tasks').textContent     = todayTasks.length;
  document.getElementById('stat-tasks-sub').textContent = doneTasks.length
    ? `${doneTasks.length} of ${todayTasks.length} done`
    : todayTasks.length ? 'Get started!' : 'Add some tasks';

  const todayHabitsDone = habits.filter(h => h.log.includes(today())).length;
  document.getElementById('stat-habits').textContent    = `${todayHabitsDone}/${habits.length}`;
  document.getElementById('stat-habits-sub').textContent = habits.length
    ? todayHabitsDone === habits.length ? 'All done! 🎉' : 'Keep going!'
    : 'No habits yet';

  const bestStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0);
  document.getElementById('stat-streak').textContent    = bestStreak + '🔥';

  // Task preview
  const preview = document.getElementById('home-task-preview');
  if (todayTasks.length === 0) {
    preview.innerHTML = `
      <div class="empty-state" style="padding:24px">
        <div class="empty-icon">📭</div>
        <p>No tasks yet. <span style="color:var(--accent);cursor:pointer" onclick="navigateTo('planner')">Add one →</span></p>
      </div>`;
    return;
  }

  preview.innerHTML = todayTasks.slice(0, 5).map(t => `
    <div class="task-preview-item ${t.done ? 'done' : ''}" id="prev-${t.id}">
      <div class="task-check-circle ${t.done ? 'done' : ''}" onclick="toggleTaskFromHome('${t.id}')">
        ${t.done ? '✓' : ''}
      </div>
      <span class="t-text">${escHtml(t.name)}</span>
      <span class="priority-dot p-${t.priority}" title="${t.priority} priority"></span>
    </div>
  `).join('');

  if (todayTasks.length > 5) {
    preview.innerHTML += `<div style="padding:10px 0;font-size:12px;color:var(--text-muted);text-align:center;cursor:pointer" onclick="navigateTo('planner')">+${todayTasks.length - 5} more tasks →</div>`;
  }
}

window.toggleTaskFromHome = function(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  t.done = !t.done;
  store.set('lifeos_tasks', tasks);
  renderHome();
};

// ── AI Chat ─────────────────────────────────────────────────
const AI_RESPONSES = {
  greet: [
    "Hey! 👋 I'm LifeOS AI, your personal productivity companion. How can I help you today? I can help you plan your day, set goals, study smarter, or just talk through what's on your mind! 🚀",
    "Hello! Ready to make today amazing? 🌟 Tell me what you're working on or what challenge you'd like to tackle.",
  ],
  plan: [
    "Great idea to plan your day! 📅 Here's a framework I recommend:\n\n**Morning (7–9 AM):** ☀️ 5-min journal + hydrate + top 3 tasks\n**Deep Work (9–12 PM):** Most important task, no distractions\n**Lunch (12–1 PM):** Rest, don't skip it!\n**Afternoon (1–5 PM):** Meetings, emails, secondary tasks\n**Evening (6–8 PM):** Light study or personal projects\n**Wind-down (9 PM+):** Reflect, prep tomorrow, sleep by 11 PM 😴\n\nWhat specifically do you need to plan? I'll make it personal to you!",
    "Let's build your perfect day! 🎯 First, what are the **3 most important things** you need to get done today? Once I know those, I'll help you schedule everything around them.",
  ],
  study: [
    "Study like a pro! 📚 Here are science-backed techniques:\n\n**1. Pomodoro Technique** ⏱️\n→ 25 min focus, 5 min break × 4, then 30 min break\n\n**2. Active Recall** 🧠\n→ Test yourself instead of re-reading — it's 3x more effective\n\n**3. Spaced Repetition** 📆\n→ Review material after 1 day, 3 days, 1 week, 1 month\n\n**4. The Feynman Technique** ✏️\n→ Explain it as if teaching a 5-year-old\n\nWhat subject are you studying? I'll give you a specific study plan!",
    "Smart studying beats hard studying! 💡 The key insight: **80% of your results come from 20% of your study material.** Find the core concepts, master those first, then expand. What are you learning?",
  ],
  procrastinate: [
    "Procrastination isn't a character flaw — it's an emotional response! 🧠 Here's how to beat it:\n\n**The 2-Minute Rule:** If it takes under 2 min, do it NOW.\n**Eat the Frog:** Do your most dreaded task first thing.\n**Implementation Intentions:** Say 'I will [task] at [time] in [place]'\n**Remove friction:** Open the app/book/doc before you feel ready.\n\nWhat specific task are you putting off? Let's make a micro-plan! 💪",
  ],
  habit: [
    "Habits are the architecture of your life! 🏗️ The science from *Atomic Habits*:\n\n**Stack habits:** Attach new habit to existing one\n→ 'After I brush teeth, I will meditate for 2 min'\n\n**Make it obvious:** Put your running shoes by the bed\n**Make it attractive:** Pair habit with something you enjoy\n**Make it easy:** Start with 2-minute version\n**Make it satisfying:** Track your streak! 🔥\n\nWhat habit do you want to build? I'll create a starting plan!",
  ],
  stress: [
    "First — breathe. You're doing better than you think. 💙\n\nHere are fast stress-relief strategies:\n\n**Right now:** 4-7-8 breathing (inhale 4s, hold 7s, exhale 8s) × 3 cycles\n**Physical reset:** 10 jumping jacks or a 5-minute walk\n**Mental dump:** Write every worry on paper — gets it out of your head\n**Perspective check:** Will this matter in 5 years? Probably not.\n\nRemember: stress is your brain saying *'this matters'* — that's actually good! What's overwhelming you right now? 🤝",
  ],
  goal: [
    "Let's set a goal that sticks! 🎯 Use the **SMART framework**:\n\n**S**pecific: What exactly do you want?\n**M**easurable: How will you know you've achieved it?\n**A**chievable: Is it realistic in your timeframe?\n**R**elevant: Why does this matter to you?\n**T**ime-bound: When exactly will you achieve it?\n\nThen break it into **weekly milestones** → **daily tasks**.\n\nWhat's the big goal you're working toward? 🚀",
  ],
  health: [
    "Your body is your most important productivity tool! 💪 Key pillars:\n\n**Sleep 7–8 hrs:** Non-negotiable for memory and focus\n**Move daily:** Even 20 min walk boosts mood by 30%\n**Hydrate:** 8 glasses of water — most people are chronically dehydrated\n**Eat real food:** Protein + complex carbs = sustained energy\n**Digital detox:** 1 hour before bed, no screens 📵\n\nWhich area would you like to improve first?",
  ],
  default: [
    "Great question! I'm thinking about the best way to help you with this. 🤔 As your AI life coach, I'd suggest approaching it step by step:\n\n1. **Define the outcome** — What does 'done' look like?\n2. **Break it into 3 actions** — What's the first tiny step?\n3. **Set a deadline** — When will you start?\n\nTell me more about what you're trying to achieve and I'll give you a personalized plan! 💡",
    "I love that you're thinking about this! 🌟 Here's my take: the best approach is always to start simple, track your progress, and adjust. What specific outcome are you hoping for? The more detail you give me, the better I can help you! 🚀",
    "That's a really important thing to focus on! Let me help you break it down. What's the main challenge you're facing — is it about time, motivation, clarity, or something else? 🎯",
  ],
};

function classifyMessage(msg) {
  const m = msg.toLowerCase();
  if (/hello|hi |hey|howdy|greet/i.test(m))                              return 'greet';
  if (/plan|schedule|organize|day|morning|routine/i.test(m))             return 'plan';
  if (/study|learn|exam|school|university|course|read|subject/i.test(m)) return 'study';
  if (/procrastinat|lazy|defer|avoid|distract/i.test(m))                 return 'procrastinate';
  if (/habit|routine|streak|daily|consistent/i.test(m))                  return 'habit';
  if (/stress|anxious|overwhelm|burnout|tired|exhaust|nervous/i.test(m)) return 'stress';
  if (/goal|dream|ambition|achieve|success|want to/i.test(m))            return 'goal';
  if (/health|sleep|exercise|eat|water|workout|fit/i.test(m))            return 'health';
  return 'default';
}

function pickResponse(category) {
  const arr = AI_RESPONSES[category] || AI_RESPONSES.default;
  return arr[Math.floor(Math.random() * arr.length)];
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function renderMarkdown(text) {
  // Very simple markdown: **bold**, line breaks, numbered lists
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function appendMsg(role, text, timeStr = null) {
  const container = document.getElementById('chat-messages');
  const now = timeStr || new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
  const isAI = role === 'ai';

  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = `
    <div class="msg-avatar">${isAI ? '🧠' : 'U'}</div>
    <div>
      <div class="msg-bubble">${isAI ? renderMarkdown(text) : escHtml(text)}</div>
      <div class="msg-time">${now}</div>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return div;
}

function showTyping() {
  const container = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'msg ai';
  div.id = 'typing-indicator';
  div.innerHTML = `
    <div class="msg-avatar">🧠</div>
    <div>
      <div class="msg-bubble" style="padding:0">
        <div class="typing-indicator">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      </div>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

window.sendMessage = function() {
  const input = document.getElementById('chat-input');
  const text  = input.value.trim();
  if (!text) return;

  appendMsg('user', text);
  input.value = '';
  input.style.height = 'auto';

  const btn = document.getElementById('chat-send-btn');
  btn.disabled = true;

  // Typing delay: 0.8–2 seconds
  const delay = 800 + Math.random() * 1200;
  showTyping();

  setTimeout(() => {
    removeTyping();
    const category = classifyMessage(text);
    const response = pickResponse(category);
    appendMsg('ai', response);
    btn.disabled = false;
  }, delay);
};

window.useChip = function(el) {
  const input = document.getElementById('chat-input');
  input.value = el.textContent.replace(/[📅📚🚀💪🧘🎯]/g, '').trim();
  input.focus();
};

// Auto-resize textarea
document.getElementById('chat-input').addEventListener('input', function() {
  this.style.height = 'auto';
  this.style.height = Math.min(this.scrollHeight, 120) + 'px';
});

document.getElementById('chat-input').addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

function initChat() {
  const container = document.getElementById('chat-messages');
  if (container.childElementCount > 0) return; // already seeded

  // Welcome message
  setTimeout(() => {
    appendMsg('ai', AI_RESPONSES.greet[0]);
    document.getElementById('chat-badge').style.display = 'flex';
  }, 400);
}

// ── Daily Planner ────────────────────────────────────────────
function renderDateStrip() {
  const strip = document.getElementById('date-strip');
  strip.innerHTML = '';
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const now  = new Date();

  for (let i = -2; i <= 4; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const isToday = iso === today();
    const hasTasks = tasks.some(t => t.date === iso);

    const pill = document.createElement('div');
    pill.className = 'date-pill' + (isToday ? ' today' : '');
    pill.innerHTML = `
      <span class="day-name">${days[d.getDay()]}</span>
      <span class="day-num">${d.getDate()}</span>
      ${hasTasks ? '<span class="has-tasks"></span>' : ''}
    `;
    strip.appendChild(pill);
  }
}

function renderPlanner() {
  renderDateStrip();
  renderTaskList();
}

function renderTaskList() {
  const list  = document.getElementById('task-list');
  const label = document.getElementById('task-count-label');
  const day   = today();
  const dayTasks = tasks.filter(t => t.date === day);

  const done  = dayTasks.filter(t => t.done).length;
  label.textContent = dayTasks.length ? `${done}/${dayTasks.length} done` : '';

  if (dayTasks.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎉</div>
        <p>No tasks for today yet.<br>Add one above and start winning your day!</p>
      </div>`;
    return;
  }

  // Sort: undone first, then by priority (high > medium > low)
  const pOrder = { high:0, medium:1, low:2 };
  const sorted = [...dayTasks].sort((a,b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return pOrder[a.priority] - pOrder[b.priority];
  });

  list.innerHTML = sorted.map(t => `
    <div class="task-item ${t.done ? 'done' : ''}" id="task-${t.id}">
      <div class="task-checkbox ${t.done ? 'checked' : ''}" onclick="toggleTask('${t.id}')">
        ${t.done ? '✓' : ''}
      </div>
      <span class="task-name">${escHtml(t.name)}</span>
      <span class="priority-dot p-${t.priority}" title="${t.priority}"></span>
      <span class="task-time">${fmtTime(t.created)}</span>
      <span class="task-delete" onclick="deleteTask('${t.id}')" title="Delete">🗑</span>
    </div>
  `).join('');
}

window.addTask = function() {
  const input = document.getElementById('task-input');
  const name  = input.value.trim();
  if (!name) { input.focus(); return; }

  const task = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2,5),
    name,
    priority: document.getElementById('task-priority').value,
    date: today(),
    done: false,
    created: new Date().toISOString(),
  };

  tasks.push(task);
  store.set('lifeos_tasks', tasks);
  input.value = '';
  renderTaskList();
  renderDateStrip();
  showToast('Task added!', '📌');
};

window.toggleTask = function(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  t.done = !t.done;
  store.set('lifeos_tasks', tasks);
  renderTaskList();
  if (t.done) showToast('Task complete!', '🎉');
};

window.deleteTask = function(id) {
  tasks = tasks.filter(t => t.id !== id);
  store.set('lifeos_tasks', tasks);
  renderTaskList();
  renderDateStrip();
  showToast('Task removed', '🗑');
};

document.getElementById('task-input').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') addTask();
});

// ── Habit Tracker ────────────────────────────────────────────
function calcStreak(log) {
  if (!log.length) return 0;
  const sorted = [...log].sort().reverse();
  let streak = 0;
  const d = new Date();

  for (let i = 0; i <= sorted.length; i++) {
    const check = new Date(d);
    check.setDate(d.getDate() - i);
    const iso = check.toISOString().slice(0, 10);
    if (sorted.includes(iso)) streak++;
    else if (i > 0) break; // Allow 1 miss (today may not be checked yet)
    // If i === 0 and today not in log, don't break yet (give grace for missing today)
  }
  return streak;
}

function getWeekDates() {
  const dates = [];
  const d = new Date();
  // Sun→Sat of current week
  const day = d.getDay(); // 0=Sun
  for (let i = 0; i < 7; i++) {
    const date = new Date(d);
    date.setDate(d.getDate() - day + i);
    dates.push(date.toISOString().slice(0, 10));
  }
  return dates;
}

function renderHabits() {
  const grid = document.getElementById('habits-grid');

  if (habits.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🌱</div>
        <p>No habits yet.<br>Add your first habit above and start building your best self!</p>
      </div>`;
    return;
  }

  const week = getWeekDates();
  const days = ['S','M','T','W','T','F','S'];
  const todayIso = today();

  grid.innerHTML = habits.map(h => {
    const checkedToday = h.log.includes(todayIso);
    const streak       = calcStreak(h.log);
    h.streak           = streak; // cache
    const pct          = Math.min(100, Math.round((h.log.length / 30) * 100));

    const weekDots = week.map((d, i) => {
      const filled  = h.log.includes(d);
      const isToday = d === todayIso;
      return `<div class="week-dot ${filled ? 'filled' : ''} ${isToday ? 'today-dot' : ''}">
        <span class="dot-mark"></span>
        <span>${days[i]}</span>
      </div>`;
    }).join('');

    return `
    <div class="habit-card ${checkedToday ? 'checked-today' : ''}" id="habit-card-${h.id}">
      <div class="habit-card-top">
        <div class="habit-emoji-display">${h.emoji}</div>
        <div>
          <div class="habit-name">${escHtml(h.name)}</div>
          <div class="habit-streak">
            ${streak > 0 ? `🔥 ${streak}` : '—'}
            <span class="streak-label">day streak</span>
          </div>
        </div>
      </div>

      <div class="week-dots">${weekDots}</div>

      <div class="habit-progress">
        <span style="font-size:11px">${pct}% this month</span>
        <div class="habit-progress-bar">
          <div class="habit-progress-fill" style="width:${pct}%"></div>
        </div>
        <span style="font-size:11px">${h.log.length}d</span>
      </div>

      <button class="habit-check-btn ${checkedToday ? 'done' : ''}" onclick="checkHabit('${h.id}')">
        ${checkedToday ? '✅ Done for today!' : '◯ Mark done today'}
      </button>

      <div class="habit-card-actions">
        <button class="habit-delete-btn" onclick="deleteHabit('${h.id}')">🗑 Remove habit</button>
      </div>
    </div>`;
  }).join('');
}

window.addHabit = function() {
  const input = document.getElementById('habit-input');
  const name  = input.value.trim();
  if (!name) { input.focus(); return; }

  const habit = {
    id:    Date.now().toString(36) + Math.random().toString(36).slice(2,5),
    name,
    emoji: document.getElementById('habit-emoji').value,
    log:   [],
    streak:0,
    created: new Date().toISOString(),
  };

  habits.push(habit);
  store.set('lifeos_habits', habits);
  input.value = '';
  renderHabits();
  showToast('Habit created!', '🌱');
};

window.checkHabit = function(id) {
  const h = habits.find(h => h.id === id);
  if (!h) return;

  const t = today();
  if (h.log.includes(t)) {
    // Uncheck
    h.log = h.log.filter(d => d !== t);
    store.set('lifeos_habits', habits);
    renderHabits();
    showToast('Unchecked', '↩️');
  } else {
    h.log.push(t);
    store.set('lifeos_habits', habits);
    renderHabits();
    showToast('Great job! Habit logged! 🎉', '🔥');
  }
};

window.deleteHabit = function(id) {
  habits = habits.filter(h => h.id !== id);
  store.set('lifeos_habits', habits);
  renderHabits();
  showToast('Habit removed', '🗑');
};

document.getElementById('habit-input').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') addHabit();
});

// ── Init ─────────────────────────────────────────────────────
(function init() {
  initGreeting();
  renderHome();
  initChat();  // seed welcome message

  // Re-render home stats every minute
  setInterval(() => {
    if (currentView === 'home') renderHome();
  }, 60_000);
})();
