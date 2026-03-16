# Simple Poll 📊

A lightweight web application that lets users **create polls**, **vote**, and **view real-time results**.

## Tech Stack

| Layer      | Technology                      |
|-----------|---------------------------------|
| Frontend  | HTML5, CSS3, Vanilla JS (ES6)   |
| Backend   | Node.js + Express.js            |
| Database  | Firebase Firestore              |
| Real-Time | setInterval polling (3s)        |

## Project Structure

```
/frontend
├── index.html      → Homepage (list all polls)
├── create.html     → Create a new poll
├── vote.html       → Vote & view results
├── style.css       → All styles
└── app.js          → Shared JS utilities

/backend
├── server.js       → Express entry point
├── config/db.js    → Firebase connection
├── controllers/    → Business logic
└── routes/         → API endpoints
```

## Setup & Run

### Prerequisites
- **Node.js** 18+
- A **Firebase project** with Firestore enabled

### 1. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a project (or use an existing one)
3. Enable **Firestore Database** (Start in test mode)
4. Go to **Project Settings → Service Accounts**
5. Click **"Generate new private key"** → download the JSON file
6. Save it as `backend/config/serviceAccountKey.json`

### 2. Install Dependencies

```bash
cd backend
npm install
```

### 3. Start

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Endpoints

| Method   | Endpoint                   | Description          |
|----------|---------------------------|----------------------|
| `POST`   | `/api/polls`              | Create a poll        |
| `GET`    | `/api/polls`              | List all polls       |
| `GET`    | `/api/polls/:id`          | Get a poll by ID     |
| `DELETE` | `/api/polls/:id`          | Delete a poll        |
| `POST`   | `/api/polls/:id/vote`     | Submit a vote        |
| `GET`    | `/api/polls/:id/results`  | Get poll results     |

## Features

- ✅ Create polls with 2–10 options
- ✅ One vote per person per poll (IP-based)
- ✅ Real-time results with animated progress bars
- ✅ Mobile responsive dark-mode UI
- ✅ Shareable poll links
- ✅ Firebase Firestore cloud database

## License

MIT © 2026 Nandin Biju
