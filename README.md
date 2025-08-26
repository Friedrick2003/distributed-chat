# Distributed Chat (Monorepo)

This repository contains:
- **chat-service**: Socket.IO based chat server using Redis adapter for horizontal scaling.
- **file-service**: File upload service (local disk) that returns shareable URLs.
- **web-client**: React + Vite single-page client.

## Prerequisites
- Node.js 18+ and npm 8+
- Redis (e.g., Docker: `docker run -p 6379:6379 redis:7`)

## Getting Started
```bash
npm install
docker run -p 6379:6379 redis:7
npm run dev
# open http://localhost:5173
```