# Crowdfunding Platform

A responsive crowdfunding web application where users can create campaigns, browse approved campaigns, and pledge donations. Built with vanilla **HTML5**, **CSS3**, and **JavaScript (ES6+)** — no frameworks — and backed by [JSON Server](https://github.com/typicode/json-server) as a mock REST API.

---

## ✨ Features

### Public
- Browse approved campaigns with image, progress bar, and goal/raised stats
- Search campaigns by title or description
- View full campaign details and recent donations
- Mobile-first responsive layout (1 / 2 / 3–4 columns)

### Authenticated Users
- Register and log in (session persisted in `localStorage`)
- Create campaigns with title, description, goal, deadline, and Base64 cover image
- Personal dashboard listing **My Campaigns** and **My Donations**
- Pledge donations with a fake payment confirmation modal

### Admin
- Manage users (block / unblock)
- Moderate campaigns (approve / reject / delete)
- Cascading delete removes related pledges

### UX
- Sticky navbar, smooth hover/transition effects
- Toast notifications for success and error states
- Loading indicators on async operations
- Form validation with inline error messages

---

## 🛠 Tech Stack

| Layer    | Technology                          |
| -------- | ----------------------------------- |
| Markup   | HTML5                               |
| Styling  | CSS3 (Flexbox + Grid, custom theme) |
| Logic    | Vanilla JavaScript (ES6+, `fetch`)  |
| Backend  | JSON Server (REST mock)             |
| Static   | `http-server` (via `npx`)           |

---

## 📁 Project Structure

```
Crowdfunding/
├── index.html          # Home — discover approved campaigns
├── campaign.html       # Campaign details + donation flow
├── login.html          # Login / Register
├── dashboard.html      # User dashboard (my campaigns + donations)
├── create.html         # Create a new campaign
├── admin.html          # Admin panel (users + campaigns moderation)
├── css/
│   └── style.css
├── js/
│   ├── main.js         # Page initializers, API calls, rendering
│   └── notifications.js
├── database.json       # JSON Server data (users, campaigns, pledges)
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 16+ and npm

### 1. Install dependencies
```bash
npm install
```

### 2. Start the mock API (port 3000)
```bash
npm run server
```

### 3. Serve the frontend (port 8080) — in a second terminal
```bash
npm run serve
```

### 4. Open the app
Navigate to **http://localhost:8080/index.html**

---

## 🔌 API Endpoints

JSON Server auto-generates a REST API from `database.json`:

| Method   | Endpoint              | Purpose                        |
| -------- | --------------------- | ------------------------------ |
| `GET`    | `/campaigns`          | List campaigns (supports `?status=approved&_sort=deadline`) |
| `GET`    | `/campaigns/:id`      | Fetch a single campaign        |
| `POST`   | `/campaigns`          | Create a new campaign          |
| `PATCH`  | `/campaigns/:id`      | Update status, raised amount   |
| `DELETE` | `/campaigns/:id`      | Remove a campaign              |
| `GET`    | `/users`              | List users (admin)             |
| `POST`   | `/users`              | Register a new user            |
| `PATCH`  | `/users/:id`          | Block / unblock a user         |
| `GET`    | `/pledges`            | List pledges (filter by `userId` or `campaignId`) |
| `POST`   | `/pledges`            | Record a donation              |

---

## 👤 Demo Accounts

| Role  | Email               | Password    |
| ----- | ------------------- | ----------- |
| Admin | `admin@example.com` | `admin123`  |
| User  | `jane@example.com`  | `demo123`   |
| User  | `alex@example.com`  | `demo123`   |

---

## 📝 Notes

- The cover image upload in **Create Campaign** accepts files up to **1.5 MB** and stores them as Base64 data URLs directly inside `database.json`.
- Newly created campaigns start with `status: "pending"` and only appear on the home page after an admin approves them.
- Authentication is a demo only — passwords are stored as plain text in `database.json`. **Do not use in production.**
- Session is held in `localStorage` under the key `cf_current_user`.

---

## 📄 License

This project is provided for educational purposes.
