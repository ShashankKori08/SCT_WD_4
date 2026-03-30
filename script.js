// ===== Keys =====
const ROUTINE_KEY = 'planner_routine';
const TASKS_KEY   = 'planner_tasks';
const WATER_KEY   = 'planner_water';
const THEME_KEY   = 'planner_theme';

// ===== Default Routine =====
const defaultRoutine = [
  { id: 'r1', icon: '🌅', label: 'Morning Stretch (10 min)', done: false },
  { id: 'r2', icon: '🥗', label: 'Eat a Healthy Breakfast',  done: false },
  { id: 'r3', icon: '📖', label: 'Read for 20 Minutes',      done: false },
  { id: 'r4', icon: '🏃', label: 'Exercise / Walk',          done: false },
  { id: 'r5', icon: '🧘', label: 'Meditate (5 min)',         done: false },
  { id: 'r6', icon: '🌙', label: "Plan Tomorrow's Tasks",    done: false },
];

// ===== State =====
let routine = JSON.parse(localStorage.getItem(ROUTINE_KEY)) || defaultRoutine.map(r => ({ ...r }));
let tasks   = JSON.parse(localStorage.getItem(TASKS_KEY))   || [];
let water   = JSON.parse(localStorage.getItem(WATER_KEY))   || 0;
let editId  = null;

const MAX_WATER  = 3000;
const CUP_SIZE   = 250;
const TOTAL_CUPS = MAX_WATER / CUP_SIZE;

// ===== DOM =====
const routineList  = document.getElementById('routine-list');
const routineBadge = document.getElementById('routine-badge');
const taskList     = document.getElementById('task-list');
const tasksBadge   = document.getElementById('tasks-badge');
const taskInput    = document.getElementById('task-input');
const taskDate     = document.getElementById('task-date');
const taskTime     = document.getElementById('task-time');
const taskPriority = document.getElementById('task-priority');
const addBtn       = document.getElementById('add-btn');
const quickAddBtn  = document.getElementById('quick-add-btn');
const emptyMsg     = document.getElementById('empty-msg');
const progressBar  = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const waterBar     = document.getElementById('water-bar');
const waterText    = document.getElementById('water-text');
const waterCups    = document.getElementById('water-cups');
const waterBtn     = document.getElementById('water-btn');
const waterReset   = document.getElementById('water-reset');
const darkToggle   = document.getElementById('darkToggle');
const modalOverlay = document.getElementById('modal-overlay');
const editInput    = document.getElementById('edit-input');
const modalSave    = document.getElementById('modal-save');
const modalCancel  = document.getElementById('modal-cancel');
const currentDate  = document.getElementById('current-date');
const tabGlider    = document.getElementById('tab-glider');
const tabBtns      = document.querySelectorAll('.tab-btn');
const panels       = document.querySelectorAll('.panel');

// ===== Init =====
function init() {
  currentDate.textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  if (localStorage.getItem(THEME_KEY) === 'dark') setTheme('dark');

  renderRoutine();
  renderTasks();
  renderWater();
  updateProgress();
}

// ===== TABS =====
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;

    // Update buttons
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Slide glider
    tabGlider.classList.toggle('right', tab === 'tasks');

    // Switch panels
    panels.forEach(p => p.classList.remove('active'));
    document.getElementById('panel-' + tab).classList.add('active');
  });
});

// ===== THEME =====
function setTheme(mode) {
  document.documentElement.setAttribute('data-theme', mode);
  darkToggle.innerHTML = mode === 'dark'
    ? '<i class="fa-solid fa-sun"></i>'
    : '<i class="fa-solid fa-moon"></i>';
  localStorage.setItem(THEME_KEY, mode);
}

darkToggle.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  setTheme(cur === 'dark' ? 'light' : 'dark');
});

// ===== ROUTINE =====
function renderRoutine() {
  routineList.innerHTML = '';
  routine.forEach(item => {
    const li = document.createElement('li');
    li.className = 'routine-item' + (item.done ? ' done' : '');
    li.innerHTML = `
      <input type="checkbox" class="custom-cb" id="${item.id}" ${item.done ? 'checked' : ''}/>
      <span class="routine-icon">${item.icon}</span>
      <label class="routine-label" for="${item.id}">${item.label}</label>
    `;
    li.querySelector('.custom-cb').addEventListener('change', e => {
      item.done = e.target.checked;
      li.classList.toggle('done', item.done);
      save(ROUTINE_KEY, routine);
      updateProgress();
      updateRoutineBadge();
    });
    routineList.appendChild(li);
  });
  updateRoutineBadge();
}

function updateRoutineBadge() {
  const done = routine.filter(r => r.done).length;
  routineBadge.textContent = `${done} / ${routine.length}`;
}

// ===== TASKS =====
function renderTasks() {
  taskList.innerHTML = '';
  updateEmptyState();
  tasks.forEach((t, i) => taskList.appendChild(createTaskEl(t, i + 1)));
  updateTasksBadge();
}

function createTaskEl(t, num) {
  const li = document.createElement('li');
  li.className = `task-item priority-${t.priority}` + (t.done ? ' task-done' : '');
  li.dataset.id = t.id;
  
  // Format due date/time display
  let dueDateDisplay = '';
  let dateClass = '';
  
  if (t.dueDate) {
    const due = new Date(t.dueDate + (t.dueTime ? 'T' + t.dueTime : ''));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    
    if (dueDay < today && !t.done) {
      dateClass = 'task-overdue';
      dueDateDisplay = '⚠️ Overdue';
    } else if (dueDay.getTime() === today.getTime()) {
      dateClass = 'task-due-today';
      dueDateDisplay = '📅 Due Today';
    } else {
      dueDateDisplay = due.toLocaleDateString('en-US', { 
        month: 'short', day: 'numeric'
      });
    }
    
    if (t.dueTime) {
      dueDateDisplay += ` at ${due.toLocaleTimeString('en-US', { 
        hour: 'numeric', minute: '2-digit', hour12: true 
      })}`;
    }
  } else {
    dueDateDisplay = `Added ${t.createdDate}`;
  }
  
  li.innerHTML = `
    <button class="btn-done-check ${t.done ? 'checked' : ''}" title="${t.done ? 'Mark Undone' : 'Mark Done'}">
      <i class="fa-solid ${t.done ? 'fa-circle-check' : 'fa-circle'}"></i>
    </button>
    <div class="task-text">
      <span class="task-name">${escHtml(t.name)}</span>
      <div class="task-meta">
        <span class="task-date-info ${dateClass}">
          <i class="fa-regular fa-clock"></i> ${dueDateDisplay}
        </span>
        <span class="task-priority ${t.priority}">
          <i class="fa-solid fa-flag"></i> ${t.priority}
        </span>
      </div>
    </div>
    <div class="task-actions">
      <button class="btn-icon btn-edit" title="Edit"><i class="fa-solid fa-pen"></i></button>
      <button class="btn-icon btn-delete" title="Delete"><i class="fa-solid fa-trash"></i></button>
    </div>
  `;

  li.querySelector('.btn-done-check').addEventListener('click', () => toggleTaskDone(t.id, li));
  li.querySelector('.btn-edit').addEventListener('click', () => openEdit(t.id));
  li.querySelector('.btn-delete').addEventListener('click', () => deleteTask(t.id, li));
  return li;
}

function addTask(isQuick = false) {
  const name = taskInput.value.trim();
  if (!name) { taskInput.focus(); shake(taskInput); return; }

  const t = {
    id: Date.now().toString(),
    name,
    done: false,
    priority: isQuick ? 'medium' : taskPriority.value,
    createdDate: new Date().toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  };
  
  // Add due date/time if provided (not for quick add)
  if (!isQuick) {
    if (taskDate.value) t.dueDate = taskDate.value;
    if (taskTime.value) t.dueTime = taskTime.value;
  }

  tasks.unshift(t);
  save(TASKS_KEY, tasks);
  
  // Clear form
  taskInput.value = '';
  if (!isQuick) {
    taskDate.value = '';
    taskTime.value = '';
    taskPriority.value = 'medium';
  }

  renderTasks();
  updateProgress();
}

function toggleTaskDone(id, li) {
  const t = tasks.find(t => t.id === id);
  t.done = !t.done;
  save(TASKS_KEY, tasks);

  li.classList.toggle('task-done', t.done);
  const btn = li.querySelector('.btn-done-check');
  btn.classList.toggle('checked', t.done);
  btn.innerHTML = `<i class="fa-solid ${t.done ? 'fa-circle-check' : 'fa-circle'}"></i>`;
  btn.title = t.done ? 'Mark Undone' : 'Mark Done';

  updateProgress();
  updateTasksBadge();
}

function deleteTask(id, li) {
  li.classList.add('removing');
  li.addEventListener('animationend', () => {
    tasks = tasks.filter(t => t.id !== id);
    save(TASKS_KEY, tasks);
    renderTasks();
    updateProgress();
  }, { once: true });
}

function updateEmptyState() {
  emptyMsg.style.display = tasks.length ? 'none' : 'flex';
}

function updateTasksBadge() {
  const done  = tasks.filter(t => t.done).length;
  const total = tasks.length;
  tasksBadge.textContent = total ? `${done} / ${total} done` : '0 tasks';
}

// ===== EDIT MODAL =====
function openEdit(id) {
  editId = id;
  editInput.value = tasks.find(t => t.id === id).name;
  modalOverlay.classList.add('open');
  setTimeout(() => editInput.focus(), 80);
}

function closeModal() {
  modalOverlay.classList.remove('open');
  editId = null;
}

modalSave.addEventListener('click', () => {
  const name = editInput.value.trim();
  if (!name) return;
  const t = tasks.find(t => t.id === editId);
  t.name = name;
  save(TASKS_KEY, tasks);
  const el = taskList.querySelector(`[data-id="${editId}"] .task-name`);
  if (el) el.textContent = name;
  closeModal();
});

modalCancel.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
editInput.addEventListener('keydown', e => { if (e.key === 'Enter') modalSave.click(); });

// ===== WATER =====
function renderWater() {
  const pct = Math.min((water / MAX_WATER) * 100, 100);
  waterBar.style.width = pct + '%';
  const liters = (water / 1000);
  waterText.textContent = liters.toFixed(liters % 1 === 0 ? 0 : 2) + ' / 3 L';

  waterCups.innerHTML = '';
  const filled = Math.floor(water / CUP_SIZE);
  for (let i = 0; i < TOTAL_CUPS; i++) {
    const cup = document.createElement('div');
    cup.className = 'cup' + (i < filled ? ' filled' : '');
    cup.title = `${(i + 1) * CUP_SIZE} ml`;
    waterCups.appendChild(cup);
  }
}

waterBtn.addEventListener('click', () => {
  if (water >= MAX_WATER) return;
  water = Math.min(water + CUP_SIZE, MAX_WATER);
  save(WATER_KEY, water);
  renderWater();
});

waterReset.addEventListener('click', () => {
  water = 0;
  save(WATER_KEY, water);
  renderWater();
});

// ===== PROGRESS =====
function updateProgress() {
  const routineDone = routine.filter(r => r.done).length;
  const tasksDone   = tasks.filter(t => t.done).length;
  const total = routine.length + tasks.length;
  const done  = routineDone + tasksDone;
  const pct   = total ? Math.round((done / total) * 100) : 0;
  progressBar.style.width = pct + '%';
  progressText.textContent = `${done} of ${total} tasks completed`;
}

// ===== HELPERS =====
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function shake(el) {
  el.style.animation = 'none';
  el.offsetHeight; // reflow
  el.style.animation = 'shake 0.35s ease';
  el.addEventListener('animationend', () => el.style.animation = '', { once: true });
}

// ===== EVENTS =====
addBtn.addEventListener('click', () => addTask(false));
quickAddBtn.addEventListener('click', () => addTask(true));
taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(false); });

// ===== START =====
init();
