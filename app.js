// Change this if your backend runs on a different port.
const API = 'http://localhost:5000/api';

// ---------- helpers ----------
function getToken() { return localStorage.getItem('token'); }

function logout() {
  localStorage.clear();
  window.location.href = 'index.html';
}

function showMessage(text, ok = false) {
  const box = document.getElementById('message');
  box.textContent = text;
  box.className = ok ? 'message ok' : 'message';
}

// Escape text so user input can't inject HTML.
function esc(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

// One function for every API call. It adds the JWT token automatically.
async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (getToken()) headers.Authorization = 'Bearer ' + getToken();

  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() =>({}));

  if (res.status === 401 && getToken()) logout(); // token expired
  if (!res.ok) {
    // validation errors come as an array, other errors as one message
    throw new Error(data.errors?.[0]?.message || data.message || 'Something went wrong');
  }
  return data;
}

// ---------- login / register page ----------
function setupAuthPage() {
  if (getToken()) { window.location.href = 'tasks.html'; return; }

  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const showLogin = document.getElementById('showLogin');
  const showRegister = document.getElementById('showRegister');

  showLogin.onclick = () => {
    loginForm.classList.remove('hidden'); registerForm.classList.add('hidden');
    showLogin.classList.add('active'); showRegister.classList.remove('active');
    showMessage('');
  };
  showRegister.onclick = () => {
    registerForm.classList.remove('hidden'); loginForm.classList.add('hidden');
    showRegister.classList.add('active'); showLogin.classList.remove('active');
    showMessage('');
  };

  function saveAndGo(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('userName', data.user.name);
    window.location.href = 'tasks.html';
  }

  loginForm.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: document.getElementById('loginEmail').value,
          password: document.getElementById('loginPassword').value
        })
      });
      saveAndGo(data);
    } catch (err) { showMessage(err.message); }
  };

  registerForm.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('regName').value,
          email: document.getElementById('regEmail').value,
          password: document.getElementById('regPassword').value
        })
      });
      saveAndGo(data);
    } catch (err) { showMessage(err.message); }
  };
}

// ---------- tasks page ----------
function setupTasksPage() {
  if (!getToken()) { window.location.href = 'index.html'; return; }

  document.getElementById('userName').textContent = localStorage.getItem('userName') || '';
  document.getElementById('logoutBtn').onclick = logout;

  let currentPage = 1;
  let totalPages = 1;
  let editingId = null;
  let loadedTasks = [];

  const form = document.getElementById('taskForm');

  async function loadTasks() {
    const params = new URLSearchParams({
      search: document.getElementById('search').value,
      sortBy: document.getElementById('sortBy').value,
      order: document.getElementById('order').value,
      page: currentPage,
      limit: 5
    });
    const status = document.getElementById('filterStatus').value;
    if (status) params.append('status', status);

    try {
      const data = await request('/tasks?' + params.toString());
      loadedTasks = data.tasks;
      totalPages = Math.max(data.totalPages, 1);
      renderTasks();
      document.getElementById('pageInfo').textContent =
        `Page ${data.page} of ${totalPages} (${data.total} tasks)`;
      showMessage('');
    } catch (err) { showMessage(err.message); }
  }

  function renderTasks() {
    const list = document.getElementById('taskList');
    if (loadedTasks.length === 0) {
      list.innerHTML = '<li>No tasks found.</li>';
      return;
    }
    list.innerHTML = loadedTasks.map(t => `
      <li class="task">
        <h3>${esc(t.title)} <span class="badge ${t.status}">${t.status}</span></h3>
        <p>${esc(t.description)}</p>
        <small>Due: ${t.dueDate ? t.dueDate.slice(0, 10) : 'not set'}</small>
        <div class="actions">
          <button class="small" onclick="editTask('${t._id}')">Edit</button>
          <button class="small delete" onclick="deleteTask('${t._id}')">Delete</button>
        </div>
      </li>`).join('');
  }

  // These two are on window so the onclick buttons above can call them.
  window.editTask = (id) => {
    const t = loadedTasks.find(x => x._id === id);
    editingId = id;
    document.getElementById('title').value = t.title;
    document.getElementById('description').value = t.description;
    document.getElementById('status').value = t.status;
    document.getElementById('dueDate').value = t.dueDate ? t.dueDate.slice(0, 10) : '';
    document.getElementById('formTitle').textContent = 'Edit task';
    document.getElementById('saveBtn').textContent = 'Save changes';
    document.getElementById('cancelBtn').classList.remove('hidden');
    window.scrollTo(0, 0);
  };

  window.deleteTask = async (id) => {
    if (!confirm('Delete this task?')) return;
    try {
      await request('/tasks/' + id, { method: 'DELETE' });
      showMessage('Task deleted', true);
      loadTasks();
    } catch (err) { showMessage(err.message); }
  };

  function resetForm() {
    editingId = null;
    form.reset();
    document.getElementById('formTitle').textContent = 'Add a task';
    document.getElementById('saveBtn').textContent = 'Add task';
    document.getElementById('cancelBtn').classList.add('hidden');
  }
  document.getElementById('cancelBtn').onclick = resetForm;

  form.onsubmit = async (e) => {
    e.preventDefault();
    const body = JSON.stringify({
      title: document.getElementById('title').value,
      description: document.getElementById('description').value,
      status: document.getElementById('status').value,
      dueDate: document.getElementById('dueDate').value || null
    });
    try {
      if (editingId) {
        await request('/tasks/' + editingId, { method: 'PUT', body });
        showMessage('Task updated', true);
      } else {
        await request('/tasks', { method: 'POST', body });
        showMessage('Task added', true);
      }
      resetForm();
      loadTasks();
    } catch (err) { showMessage(err.message); }
  };

  // Reload when any filter changes (go back to page 1).
  ['filterStatus', 'sortBy', 'order'].forEach(id => {
    document.getElementById(id).onchange = () => { currentPage = 1; loadTasks(); };
  });
  let timer;
  document.getElementById('search').oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { currentPage = 1; loadTasks(); }, 400);
  };

  document.getElementById('prevBtn').onclick = () => {
    if (currentPage > 1) { currentPage--; loadTasks(); }
  };
  document.getElementById('nextBtn').onclick = () => {
    if (currentPage < totalPages) { currentPage++; loadTasks(); }
  };

  loadTasks();
}

// ---------- start ----------
const page = document.body.dataset.page;
if (page === 'auth') setupAuthPage();
if (page === 'tasks') setupTasksPage();
