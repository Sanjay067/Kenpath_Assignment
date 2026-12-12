# Sweety

Blood Glucose Tracker application with a React (Vite) client and Node.js server.

## Project Structure

```
sweety/
├── client/          # React + Vite frontend
├── server/          # Node.js backend API
├── docker-compose.yml
├── .dockerignore
├── .gitignore
└── README.md
```

## Getting Started

### Using Docker Compose

```bash
docker compose up --build
```

- Client: `http://localhost:5173`
- Server: `http://localhost:5000`

### Local Development

- **Client**: `cd client && npm install && npm run dev`
- **Server**: `cd server && npm install && npm run dev`
