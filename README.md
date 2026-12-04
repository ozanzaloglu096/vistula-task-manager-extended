# Vistula Task Manager Extended

A task manager web application with **task categories**, built with HTML, CSS and JavaScript,
using **Supabase (PostgreSQL)** through the **Supabase REST API**, and deployed on **GitHub Pages**.
No backend server is used: the browser talks to Supabase directly with `fetch()`.

| | |
|---|---|
| **Student** | Ozan Zaloglu |
| **Student ID** | **79789** |
| **Course** | Team Project – IT, Vistula University |
| **Live application** | https://ozanzaloglu096.github.io/vistula-task-manager-extended/ |
| **Statistics page** | https://ozanzaloglu096.github.io/vistula-task-manager-extended/statistics.html |
| **Application info** | https://ozanzaloglu096.github.io/vistula-task-manager-extended/info.json |

## Features

- Display, create, edit and delete tasks
- Mark tasks as completed or incomplete (checkbox)
- Display and create categories
- Assign a category to a task, and change the category of an existing task (dropdown on each task)
- Category name shown next to every task
- Filter by category and by completion status. The filters can be combined, for example *University* + *Incomplete*
- Statistics page (`statistics.html`) implemented by my partner through a Pull Request
- All data is stored in Supabase and is still there after refreshing the page

## Project structure

```
vistula-task-manager-extended/
├── index.html        main application
├── statistics.html   statistics page (partner contribution, Pull Request)
├── css/style.css     styles
├── js/api.js         Supabase REST API client (all HTTP requests)
├── js/app.js         UI logic: rendering, forms, filters
├── config.json       PUBLIC Supabase configuration (project URL + anon key)
├── info.json         application information
├── database.sql      tables, relationship, RLS policies, sample data
└── README.md
```

## Database structure

### Table `categories`

| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | Primary key, generated automatically (`generated always as identity`) |
| `name` | TEXT | Required (`not null`) |

### Table `tasks`

| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | Primary key, generated automatically |
| `title` | TEXT | Required (`not null`) |
| `description` | TEXT | Optional |
| `completed` | BOOLEAN | `not null`, default `false` |
| `category_id` | BIGINT | Foreign key → `categories.id` (`on delete set null`) |

The SQL that creates everything (tables, foreign key, index, Row Level Security policies, sample data)
is in [`database.sql`](database.sql).

## Relationship between tasks and categories

It is a **one-to-many** relationship:

- one category can have **many** tasks,
- each task belongs to **at most one** category.

```
categories (1) ───────< (many) tasks
   id  (PK)  <────────────  category_id (FK)
```

- **Primary key (PK)** – a column that uniquely identifies every row (`categories.id`, `tasks.id`).
- **Foreign key (FK)** – `tasks.category_id` stores the `id` of a row in `categories`.
  PostgreSQL does not allow a value that does not exist in `categories`.
  When a category is deleted, its tasks are kept and `category_id` becomes `NULL` (`on delete set null`).

Because of this foreign key, Supabase can return a task together with its category name in one request
(`select=*,categories(name)`). This works like a SQL `JOIN`:

```sql
select t.*, c.name
from tasks t
left join categories c on c.id = t.category_id;
```

## Security (Row Level Security)

- RLS is **enabled** on both tables.
- Policies allow the public `anon` role (used by this web page) to read categories and tasks,
  create categories, and create, update and delete tasks. This is acceptable for a
  **separate demonstration database**.
- `config.json` contains only the **public** project URL and **anon (publishable) key**, which are designed to be used in a browser.
  The `service_role` key and the database password are **not** in the repository.

## REST API requests

Base URL: `https://<project>.supabase.co/rest/v1`.
Every request sends the headers `apikey: <anon key>` and `Authorization: Bearer <anon key>`.

| Method | Endpoint | Description | Used in |
|---|---|---|---|
| GET | `/categories?select=*` | Retrieve all categories | `getCategories()` |
| POST | `/categories` | Create a category | `createCategory()` |
| GET | `/tasks?select=*,categories(name)` | Retrieve tasks together with category names | `getTasks()` |
| GET | `/tasks?category_id=eq.1` | Retrieve tasks from one category | `getTasks({ categoryId })` |
| GET | `/tasks?completed=eq.false` | Retrieve incomplete tasks | `getTasks({ completed })` |
| POST | `/tasks` | Create a task | `createTask()` |
| PATCH | `/tasks?id=eq.1` | Update a task, including its category | `updateTask()` |
| DELETE | `/tasks?id=eq.1` | Delete a task | `deleteTask()` |

Example requests (replace `URL` and `KEY` with the values from `config.json`):

```bash
# all categories
curl "URL/rest/v1/categories?select=*" -H "apikey: KEY" -H "Authorization: Bearer KEY"

# create a category
curl -X POST "URL/rest/v1/categories" -H "apikey: KEY" -H "Authorization: Bearer KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"name": "Sport"}'

# tasks with category names
curl "URL/rest/v1/tasks?select=*,categories(name)" -H "apikey: KEY" -H "Authorization: Bearer KEY"

# tasks from category 1
curl "URL/rest/v1/tasks?select=*&category_id=eq.1" -H "apikey: KEY" -H "Authorization: Bearer KEY"

# incomplete tasks
curl "URL/rest/v1/tasks?select=*&completed=eq.false" -H "apikey: KEY" -H "Authorization: Bearer KEY"

# incomplete tasks from category 1 (filters combined)
curl "URL/rest/v1/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false" -H "apikey: KEY" -H "Authorization: Bearer KEY"

# update task 1: mark completed and move it to category 2
curl -X PATCH "URL/rest/v1/tasks?id=eq.1" -H "apikey: KEY" -H "Authorization: Bearer KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"completed": true, "category_id": 2}'
```

Example response of `GET /tasks?select=*,categories(name)`:

```json
[
  {
    "id": 1,
    "title": "Finish REST API assignment",
    "description": "Team Project - IT",
    "completed": true,
    "category_id": 1,
    "categories": { "name": "University" }
  }
]
```

## Running locally

The page loads `config.json` with `fetch()`, so it must be served over HTTP (not opened as a file):

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Setting up the database

1. Create a Supabase project.
2. Open **SQL Editor**, paste [`database.sql`](database.sql) and click **Run**.
3. Copy the **Project URL** and the **anon / publishable key** from *Project Settings → API* into `config.json`.

## Team collaboration (Pull Requests)

- Pull Request from my partner Murat (79865), statistics page in my repository: https://github.com/ozanzaloglu096/vistula-task-manager-extended/pull/1
- My Pull Request in my partner's repository (murat79865/vistula-task-manager-extended): https://github.com/murat79865/vistula-task-manager-extended/pull/1
