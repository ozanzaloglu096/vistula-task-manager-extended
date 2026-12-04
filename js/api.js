// =============================================================
// api.js - communication with the Supabase REST API (PostgREST)
// Plain fetch() is used, no Supabase SDK, so every HTTP request
// is visible: method, URL, headers and JSON body.
// =============================================================

let config = null;

// Reads the PUBLIC Supabase URL and anon key from config.json
export async function loadConfig() {
  const response = await fetch('config.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Cannot load config.json');
  config = await response.json();
  return config;
}

// Generic helper: sends one request to <supabaseUrl>/rest/v1/<path>
async function request(method, path, body) {
  if (!config) await loadConfig();

  const response = await fetch(`${config.supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: config.supabaseAnonKey,
      Authorization: `Bearer ${config.supabaseAnonKey}`,
      'Content-Type': 'application/json',
      // ask Supabase to send back the created/updated rows
      Prefer: 'return=representation'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${method} ${path} failed (${response.status}): ${text}`);
  }
  // DELETE with return=representation also returns JSON
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// ---------- categories ----------

// GET /categories?select=*
export function getCategories() {
  return request('GET', 'categories?select=*&order=name.asc');
}

// POST /categories
export function createCategory(name) {
  return request('POST', 'categories', { name });
}

// ---------- tasks ----------

// GET /tasks?select=*,categories(name)
// Optional filters:
//   categoryId -> &category_id=eq.<id>
//   completed  -> &completed=eq.true / eq.false
export function getTasks({ categoryId = '', completed = '' } = {}) {
  let path = 'tasks?select=*,categories(name)&order=id.asc';
  if (categoryId === 'none') path += '&category_id=is.null';
  else if (categoryId) path += `&category_id=eq.${categoryId}`;
  if (completed !== '') path += `&completed=eq.${completed}`;
  return request('GET', path);
}

// POST /tasks
export function createTask(task) {
  return request('POST', 'tasks', task);
}

// PATCH /tasks?id=eq.<id>  (title, description, completed or category_id)
export function updateTask(id, changes) {
  return request('PATCH', `tasks?id=eq.${id}`, changes);
}

// DELETE /tasks?id=eq.<id>
export function deleteTask(id) {
  return request('DELETE', `tasks?id=eq.${id}`);
}
