# Collaborative Whiteboard

A real-time collaborative whiteboard built with **React**, **Node.js + Express** and **Socket.IO**. Share a room code, and everyone in the room draws on the same board at the same time, with live cursors, undo/redo and a live user count.

There is **no login, no registration and no separate database**. Everything runs 100% locally on your own machine.

---

## Table of contents

1. [Features](#1-features)
2. [Tech stack and what each tool is used for](#2-tech-stack-and-what-each-tool-is-used-for)
3. [Project structure](#3-project-structure)
4. [How it works](#4-how-it-works)
5. [Setup and running](#5-setup-and-running)
6. [Environment variables](#6-environment-variables)
7. [REST API](#7-rest-api)
8. [Socket.IO events](#8-socketio-events)
9. [Data model and storage](#9-data-model-and-storage)
10. [Troubleshooting](#10-troubleshooting)
11. [Limitations](#11-limitations)
12. [Possible improvements](#12-possible-improvements)

---

## 1. Features

**Room management**
- Join with a 6-8 character alphanumeric code (letters and numbers only, not case sensitive)
- A room is created automatically if it doesn't exist
- When the **last person leaves** (Leave button, closed tab or lost connection), the room is **deleted**. The same code can then be reused for a fresh, empty board

**Drawing**
- Pencil in four colours: black, red, blue, green
- Adjustable stroke width with a slider (1-20)
- **Undo** and **Redo** buttons (also `Ctrl+Z` and `Ctrl+Y`)
- Smooth lines on an HTML5 canvas, with mouse and touch support

**Real-time collaboration**
- Live drawing sync between all users in a room
- Live cursors, with a unique colour for each user
- Live user count
- Late joiners instantly receive everything already drawn
- Automatic rejoin if the connection drops and comes back

---

## 2. Tech stack and what each tool is used for

### Frontend (`client/`)

| Tool | Version | What it is used for |
|---|---|---|
| **React** | 18 | Builds the UI as components (join screen, toolbar, canvas, cursors) and re-renders when state changes |
| **react-dom** | 18 | Mounts the React app into the page (`main.jsx`) |
| **Vite** | 5 | Dev server with instant reload, and the bundler for production builds |
| **@vitejs/plugin-react** | 4 | Lets Vite understand JSX and enables React fast refresh |
| **socket.io-client** | 4 | Real-time two-way connection to the server (drawing, cursors, user count) |
| **HTML5 Canvas API** | built in | Draws the lines. Pointer Events handle mouse and touch in one API |
| **Fetch API** | built in | Calls the REST endpoint to join/create a room |
| **Plain CSS** | n/a | All styling in `index.css`, no framework needed |

### Backend (`server/`)

| Tool | Version | What it is used for |
|---|---|---|
| **Node.js** | 18+ | JavaScript runtime for the server |
| **Express** | 4 | HTTP server and REST routes (`/api/rooms/...`) |
| **Socket.IO** | 4 | Real-time WebSocket server: rooms, broadcasting strokes, cursors and undo/redo |
| **cors** | 2 | Allows the client (port 5173) to call the server (port 8000) |
| **dotenv** | 16 | Loads settings from the `.env` file (port, client URL) |
| **fs (built in)** | n/a | Mirrors rooms to a local JSON file. No database needed |

---

## 3. Project structure

```
rtCWB/
├── README.md
│
├── client/                          
│   ├── index.html                   
│   ├── vite.config.js               
│   ├── package.json                 
│   ├── .env                         
│   └── src/
│       ├── main.jsx                 
│       ├── App.jsx                  
│       ├── socket.js                
│       ├── index.css                
│       └── components/
│           ├── RoomJoin.jsx         
│           ├── Whiteboard.jsx       
│           ├── DrawingCanvas.jsx    
│           ├── Toolbar.jsx          
│           └── UserCursors.jsx      
│
└── server/                          
    ├── server.js                    
    ├── store.js                     
    ├── routes/
    │   └── roomRoutes.js            
    ├── socket/
    │   └── socketHandlers.js       
    ├── data/
    │   └── rooms.json               
    ├── package.json                 
    └── .env                         
```

### What each file does

**Client**

| File | Responsibility |
|---|---|
| `main.jsx` | Starts React and renders `<App />` |
| `App.jsx` | Holds one piece of state, `roomId`. Without it shows `RoomJoin`, with it shows `Whiteboard` |
| `socket.js` | Creates one Socket.IO connection (not connected until the board opens) and exports `BACKEND_URL` |
| `RoomJoin.jsx` | Validates the code (6-8 letters/numbers), calls the REST API, then tells `App` to open the board |
| `Whiteboard.jsx` | Connects the socket, joins the room, tracks user count and cursors, sends your cursor position (throttled to every 30 ms), handles `Ctrl+Z` / `Ctrl+Y` |
| `DrawingCanvas.jsx` | Turns mouse/touch into strokes, draws them instantly on your canvas, sends them to the server and draws other users' strokes as they arrive |
| `Toolbar.jsx` | Colour swatches, width slider, Undo, Redo, Leave, room code and user count |
| `UserCursors.jsx` | Shows a coloured pointer for every other user, positioned by percentage |

**Server**

| File | Responsibility |
|---|---|
| `server.js` | Creates the Express app and HTTP server, attaches Socket.IO, applies CORS, mounts the routes |
| `store.js` | The room "database": a `Map` in memory, saved to `data/rooms.json` after changes. Also validates room codes |
| `roomRoutes.js` | `POST /join` creates or returns a room, `GET /:roomId` returns details |
| `socketHandlers.js` | Handles every real-time event and broadcasts to the right room |

---

## 4. How it works

### 4.1 Overall architecture

```
 Browser A ─┐                                       ┌─ Browser B
 (React)    │   HTTP  POST /api/rooms/join          │  (React)
            ├────────────────►  Express  ◄──────────┤
            │   WebSocket  draw / cursor / undo     │
            └────────────────► Socket.IO ◄──────────┘
                                   │
                          Rooms in memory (Map)
                                   │
                         server/data/rooms.json
                         (local mirror, no database)
```
[![Architecture diagram of imran788116/collab-whiteboard](https://gitdiagram.com/imran788116/collab-whiteboard/diagram.png)](https://gitdiagram.com/imran788116/collab-whiteboard?utm_source=readme&utm_medium=picture)
### 4.2 Joining a room

1. The user types a code in `RoomJoin`. The client checks it matches 6-8 letters/numbers.
2. The client sends `POST /api/rooms/join`. The server cleans the code (lowercase) and creates the room if needed.
3. `App` stores the `roomId` and shows `Whiteboard`.
4. `Whiteboard` connects the socket. On every `connect` (including reconnects) it emits `join-room`.
5. The server adds the socket to a Socket.IO room, gives the user a colour, sends the existing drawing (`init-canvas`) and broadcasts the new `user-count`.

### 4.3 Drawing and syncing

- Drawing uses **Pointer Events**: pointer down starts a stroke, move extends it, up ends it.
- Your own line is drawn **immediately** on your canvas, so drawing never feels laggy. The same points are also sent to the server.
- The server relays `draw-start`, `draw-move` and `draw-end` to everyone else in the room (`socket.to(roomId)`), and every receiver draws the segment on their own canvas.
- Coordinates are **normalized (0 to 1)** instead of pixels. The canvas has a fixed logical size of 1200 x 700 but is scaled with CSS, so a stroke lands in the same place on any screen size.
- Each user's in-progress stroke is tracked separately, so two people drawing at once never mix their lines.

### 4.4 Cursors

- `Whiteboard` sends `cursor-move` at most every 30 ms.
- The server adds the user's colour and `id` and broadcasts `cursor-update`.
- `UserCursors` places each pointer using percentages, so cursors line up on every screen size.
- When someone disconnects, `user-left` removes their cursor.

### 4.5 Undo and redo

- Every stroke on the server is stored with an `owner` (the socket id of who drew it).
- **Undo** removes **your own** most recent stroke and moves it to your personal redo list. Other people's strokes are never affected.
- **Redo** puts your last undone stroke back.
- Drawing something new clears your redo list.
- After either action the server sends the updated stroke list as `init-canvas`, and every client redraws the board from scratch. This keeps everyone perfectly in sync.

### 4.6 Late joiners

When someone joins, the server sends all stored strokes in one `init-canvas` event. The client clears its canvas and replays them, so a new user sees the full drawing immediately.

### 4.7 Room deletion

Socket.IO fires `disconnecting` while the leaving user is still counted in the room. If the count is `1`, that user was the last one, so the server deletes the room from memory and from `rooms.json`. This covers the Leave button, closing the tab and a dropped connection. The next person to use that code gets a brand new room.

### 4.8 Storage

Rooms live in a `Map` in server memory (fast). A debounced `save()` writes them to `server/data/rooms.json` one second after changes, so the file mirrors the live rooms. Because every room is empty after a restart, the old file is cleared when the server starts.

---

## 5. Setup and running

### Prerequisites
- Node.js v18 or above
- npm

No MongoDB or any other database is needed.

### Step 1: Server

```bash
cd server
npm install
```

Create `server/.env` (see [section 6](#6-environment-variables)), then:

```bash
npm run dev
```

You should see: `Server on http://localhost:8000`

### Step 2: Client

Open a **second terminal**:

```bash
cd client
npm install
```

Create `client/.env`, then:

```bash
npm run dev
```

### Step 3: Use it

Open **http://localhost:5173** in two browser tabs, enter the same room code in both, and draw.

> Run `npm install` separately inside `client` and `server`. Not in the project root.

### Scripts

| Folder | Command | What it does |
|---|---|---|
| `server` | `npm run dev` | Starts the server and restarts it when files change |
| `server` | `npm start` | Starts the server normally |
| `client` | `npm run dev` | Starts the Vite dev server |
| `client` | `npm run build` | Builds the production frontend into `client/dist` |
| `client` | `npm run preview` | Serves the production build locally |

### Playing on other devices ( under same Wi-Fi)

1. Find your computer's IP address (for example `192.168.1.10`).
2. In `client/.env` set `VITE_BACKEND_URL=http://192.168.1.10:8000`.
3. In `server/.env` set `CLIENT_URL=http://192.168.1.10:5173`.
4. Start the client with `npm run dev -- --host`.
5. Open `http://192.168.1.10:5173` on the other device.

---

## 6. Environment variables

**`server/.env`**

```
PORT=8000
CLIENT_URL=http://localhost:5173
```

| Variable | Meaning |
|---|---|
| `PORT` | Port the server listens on (default 8000) |
| `CLIENT_URL` | The exact address the frontend runs on, used for CORS |

**`client/.env`**

```
VITE_BACKEND_URL=http://localhost:8000
```

| Variable | Meaning |
|---|---|
| `VITE_BACKEND_URL` | Address of the server. Vite only exposes variables starting with `VITE_`. Restart the client after changing it |

---

## 7. REST API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/rooms/join` | Join or create a room |
| GET | `/api/rooms/:roomId` | Get room details |

**Join or create**

```http
POST /api/rooms/join
Content-Type: application/json

{ "roomId": "abc123" }
```

Response `200`:

```json
{ "roomId": "abc123", "createdAt": 1766000000000 }
```

Invalid codes return `400`: `{ "error": "Room code must be 6-8 letters/numbers" }`

**Get details**

```http
GET /api/rooms/abc123
```

Response `200`:

```json
{ "roomId": "abc123", "createdAt": 1766000000000, "strokeCount": 12 }
```

Unknown rooms return `404`.

---

## 8. Socket.IO events

### Client to server

| Event | Payload | Purpose |
|---|---|---|
| `join-room` | `{ roomId }` | Join a room |
| `cursor-move` | `{ x, y }` | Send mouse position (0 to 1) |
| `draw-start` | `{ x, y, color, width }` | Begin a stroke |
| `draw-move` | `{ x, y }` | Add a point to the current stroke |
| `draw-end` | none | Finish the stroke |
| `undo` | none | Remove your last stroke |
| `redo` | none | Restore your last undone stroke |

### Server to client

| Event | Payload | Purpose |
|---|---|---|
| `init-canvas` | `strokes[]` | Full drawing: sent to new joiners and after every undo/redo |
| `user-count` | `number` | Users currently in the room |
| `cursor-update` | `{ id, x, y, color }` | Another user's cursor |
| `user-left` | `{ id }` | Remove that user's cursor |
| `draw-start` | `{ id, x, y, color, width }` | Another user began a stroke |
| `draw-move` | `{ id, x, y }` | Another user's stroke continues |
| `draw-end` | `{ id }` | Another user finished a stroke |

---

## 9. Data model and storage

**Room**

```json
{
  "roomId": "abc123",
  "createdAt": 1766000000000,
  "strokes": [
    {
      "owner": "socketId",
      "color": "#2563eb",
      "width": 4,
      "points": [[0.12, 0.30], [0.13, 0.31], [0.15, 0.33]]
    }
  ]
}
```

- `points` are normalized coordinates (0 to 1).
- `owner` is the socket id of the user who drew the stroke, used for undo.
- A room keeps at most **5000 strokes**. The oldest are dropped beyond that.

**Storage behaviour**

| Event | Result |
|---|---|
| Room created or drawn on | Held in memory, mirrored to `rooms.json` shortly after |
| Last user leaves | Room removed from memory and the file |
| Server restarts | Old file cleared, every room starts empty |

To wipe everything manually: stop the server, delete `server/data/rooms.json`, start the server again.

---

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot find module 'dotenv'` (or any package) | Run `npm install` inside the `server` folder, not the project root |
| `Failed to resolve import "./components/RoomJoin.jsx"` | `client/src/components/` or its files are missing. Check all five component files exist with the `.jsx` extension |
| `EADDRINUSE` on port 8000 | An old server is still running. Close it, or in PowerShell run `Stop-Process -Name node -Force` |
| "Cannot reach server" on the join screen | Start the server and check `VITE_BACKEND_URL`. Restart the client after editing `.env` |
| CORS error in the browser | `CLIENT_URL` in `server/.env` must exactly match the address the client runs on |
| Old rooms still appear | Stop the server, delete `server/data/rooms.json`, start again |
| Undo does nothing | Undo only removes **your own** strokes drawn in this session |
| Drawing missing after refresh | If you were alone, the room was deleted when you left. This is expected |

---

## 11. Limitations

- Rooms exist only while someone is in them. They are not meant for long-term storage.
- Undo and redo apply to your own strokes drawn in the current connection. After a refresh you can't undo earlier strokes, though they stay on the board.
- There is no eraser, shapes, text or image export.
- One Node process holds all rooms in memory, which is fine for local use and small groups, but not for large-scale deployment.

---

## 12. Possible improvements

- Eraser, shapes, text and colour picker
- Export the board as a PNG
- Per-user save-a-copy on their own device
- Room passwords
- Display names next to cursors
- Deploy with a reverse proxy and a persistent store if online hosting is ever needed
