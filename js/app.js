// =============================================================
// app.js - user interface logic (rendering, forms, filters)
// All data comes from Supabase through functions in api.js.
// =============================================================
import {
  loadConfig, getCategories, createCategory,
  getTasks, createTask, updateTask, deleteTask
} from './api.js';

// ---- references to HTML elements ----
const taskForm = document.getElementById('task-form');
const taskIdInput = document.getElementById('task-id');
const titleInput = document.getElementById('task-title');
const descriptionInput = document.getElementById('task-description');
const categorySelect = document.getElementById('task-category');
const submitButton = document.getElementById('task-submit');
const cancelButton = document.getElementById('task-cancel');
const formTitle = document.getElementById('form-title');

const categoryForm = document.getElementById('category-form');
const categoryNameInput = document.getElementById('category-name');
const categoryList = document.getElementById('category-list');

const filterCategory = document.getElementById('filter-category');
const filterStatus = document.getElementById('filter-status');
const filterReset = document.getElementById('filter-reset');

const taskList = document.getElementById('task-list');
const taskCount = document.getElementById('task-count');
const message = document.getElementById('message');

let categories = [];   // all categories from the database
let tasks = [];        // tasks currently shown (after filtering)

// ---- helpers ----
function showMessage(text, type = 'ok') {
  message.textContent = text;
  message.className = `message ${type}`;
  if (type === 'ok') setTimeout(() => { if (message.textContent === text) message.textContent = ''; }, 2500);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

function categoryOptions(selectedId, emptyLabel) {
  const empty = `<option value="">${emptyLabel}</option>`;
  return empty + categories
    .map(c => `<option value="${c.id}" ${String(c.id) === String(selectedId) ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
    .join('');
}

// ---- categories ----
async function loadCategories() {
  categories = await getCategories();

  categoryList.innerHTML = categories.map(c => `<li>${escapeHtml(c.name)}</li>`).join('');

  const currentFormValue = categorySelect.value;
  categorySelect.innerHTML = categoryOptions(currentFormValue, '— No category —');

  const currentFilter = filterCategory.value;
  filterCategory.innerHTML = categoryOptions('', 'All categories') + '<option value="none">Without category</option>';
  filterCategory.value = currentFilter;
}

// ---- tasks ----
async function loadTasks() {
  tasks = await getTasks({ categoryId: filterCategory.value, completed: filterStatus.value });
  renderTasks();
}

function renderTasks() {
  taskCount.textContent = `${tasks.length} task(s) shown`;

  if (tasks.length === 0) {
    taskList.innerHTML = '<li class="empty-state">No tasks match the selected filters.</li>';
    return;
  }

  taskList.innerHTML = tasks.map(task => {
    // categories(name) from the REST API arrives as an object: { name: "University" } or null
    const categoryName = task.categories ? task.categories.name : null;
    return `
      <li class="task ${task.completed ? 'done' : ''}" data-id="${task.id}">
        <input type="checkbox" class="toggle" ${task.completed ? 'checked' : ''} title="Mark as completed / incomplete">
        <div>
          <p class="task-title">${escapeHtml(task.title)}</p>
          ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
          <div class="task-meta">
            <span class="category-tag ${categoryName ? '' : 'empty'}">${categoryName ? escapeHtml(categoryName) : 'No category'}</span>
            <select class="change-category" title="Change category">${categoryOptions(task.category_id, '— No category —')}</select>
          </div>
        </div>
        <div class="task-actions">
          <button class="btn small edit">Edit</button>
          <button class="btn small danger delete">Delete</button>
        </div>
      </li>`;
  }).join('');
}

async function refresh() {
  try {
    await loadCategories();
    await loadTasks();
  } catch (err) {
    showMessage(err.message, 'error');
  }
}

// ---- form: create / edit task ----
function resetTaskForm() {
  taskForm.reset();
  taskIdInput.value = '';
  formTitle.textContent = 'New task';
  submitButton.textContent = 'Add task';
  cancelButton.hidden = true;
}

taskForm.addEventListener('submit', async event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) { showMessage('Title is required', 'error'); return; }

  const data = {
    title,
    description: descriptionInput.value.trim() || null,
    category_id: categorySelect.value ? Number(categorySelect.value) : null
  };

  try {
    if (taskIdInput.value) {
      await updateTask(taskIdInput.value, data);
      showMessage('Task updated');
    } else {
      await createTask(data);
      showMessage('Task created');
    }
    resetTaskForm();
    await loadTasks();
  } catch (err) {
    showMessage(err.message, 'error');
  }
});

cancelButton.addEventListener('click', resetTaskForm);

// ---- form: create category ----
categoryForm.addEventListener('submit', async event => {
  event.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) return;
  try {
    await createCategory(name);
    categoryForm.reset();
    showMessage(`Category "${name}" created`);
    await loadCategories();
    await loadTasks();
  } catch (err) {
    showMessage(err.message, 'error');
  }
});

// ---- actions inside the task list (event delegation) ----
taskList.addEventListener('click', async event => {
  const item = event.target.closest('.task');
  if (!item) return;
  const id = item.dataset.id;
  const task = tasks.find(t => String(t.id) === id);

  try {
    if (event.target.classList.contains('delete')) {
      if (!confirm(`Delete task "${task.title}"?`)) return;
      await deleteTask(id);
      showMessage('Task deleted');
      await loadTasks();
    } else if (event.target.classList.contains('edit')) {
      taskIdInput.value = task.id;
      titleInput.value = task.title;
      descriptionInput.value = task.description ?? '';
      categorySelect.value = task.category_id ?? '';
      formTitle.textContent = 'Edit task';
      submitButton.textContent = 'Save changes';
      cancelButton.hidden = false;
      titleInput.focus();
    }
  } catch (err) {
    showMessage(err.message, 'error');
  }
});

taskList.addEventListener('change', async event => {
  const item = event.target.closest('.task');
  if (!item) return;
  const id = item.dataset.id;
  try {
    if (event.target.classList.contains('toggle')) {
      // PATCH /tasks?id=eq.<id>  { completed: true/false }
      await updateTask(id, { completed: event.target.checked });
      showMessage(event.target.checked ? 'Marked as completed' : 'Marked as incomplete');
    } else if (event.target.classList.contains('change-category')) {
      // PATCH /tasks?id=eq.<id>  { category_id: <id> }
      const value = event.target.value;
      await updateTask(id, { category_id: value ? Number(value) : null });
      showMessage('Category changed');
    }
    await loadTasks();
  } catch (err) {
    showMessage(err.message, 'error');
  }
});

// ---- filters ----
filterCategory.addEventListener('change', loadTasks);
filterStatus.addEventListener('change', loadTasks);
filterReset.addEventListener('click', () => {
  filterCategory.value = '';
  filterStatus.value = '';
  loadTasks();
});

// ---- start ----
loadConfig().then(refresh).catch(err => showMessage(err.message, 'error'));
