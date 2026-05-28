# ChatFlow — WhatsApp-Style MERN Chat App

Real-time chat built with **MongoDB**, **Express**, **React**, and **Node.js** (Socket.io + WebRTC).

## Features

| Feature | Description |
|---------|-------------|
| **Auth** | Sign up, login, logout with JWT |
| **Messaging** | Real-time text via Socket.io |
| **Media** | Send images, videos, audio, documents |
| **Voice notes** | Hold mic button to record |
| **Profile** | Update name, about, phone, avatar |
| **Privacy** | Last seen, profile photo, about visibility, read receipts |
| **Chat options** | Pin, mute, archive, delete chat, block user |
| **Message options** | Reply, star, delete for me / everyone |
| **Calls** | Voice & video calls (WebRTC + Socket signaling) |
| **Groups** | Create group chats |

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [MongoDB](https://www.mongodb.com/try/download/community) running locally (or MongoDB Atlas URI)

## Quick Start

### 1. Backend

```bash
cd server
npm install
cp .env.example .env   # edit MONGODB_URI and JWT_SECRET if needed
npm run dev
```

Server runs at **http://localhost:5000**

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

App runs at **http://localhost:5173**

### 3. Use the app

1. Open http://localhost:5173
2. **Sign up** with two accounts (use two browsers or incognito)
3. Click **+** to search users and start a chat
4. Send messages, attach files, record voice notes
5. Right-click or **⋮** on chats/messages for WhatsApp-style options
6. Use **📞** / **📹** for voice/video calls (allow camera/mic permissions)

## Project Structure

```
real time chat/
├── server/          # Express API + Socket.io
│   ├── src/
│   │   ├── models/  # User, Chat, Message
│   │   ├── routes/  # REST endpoints
│   │   └── socket/  # Real-time + WebRTC signaling
│   └── uploads/     # Media files (auto-created)
└── client/          # React + Vite UI
    └── src/
        ├── components/
        ├── context/
        ├── hooks/     # WebRTC hook
        └── pages/
```

## API Overview

- `POST /api/auth/register` — Sign up
- `POST /api/auth/login` — Login
- `GET /api/chats` — List chats
- `POST /api/chats/direct` — Start 1:1 chat
- `POST /api/messages/:chatId` — Send message/media
- `PUT /api/users/profile` — Update profile
- `PUT /api/users/privacy` — Privacy settings

## Notes

- **WebRTC calls** use Google STUN servers; for production add a TURN server for NAT traversal.
- Change `JWT_SECRET` in production.
- Media files are stored in `server/uploads/`.

## Tech Stack

- **M**ongoDB + Mongoose
- **E**xpress.js
- **R**eact 18 + Vite
- **N**ode.js + Socket.io + WebRTC
