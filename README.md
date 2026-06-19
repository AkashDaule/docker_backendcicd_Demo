# User Management API

A REST API built with Node.js, Express, and MongoDB Atlas.

---

## Table of Contents

- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Docker Setup](#docker-setup)
- [Docker Commands Reference](#docker-commands-reference)
- [Docker Compose](#docker-compose)
- [CI/CD with GitHub Actions](#cicd-with-github-actions)
- [GitHub Secrets Setup](#github-secrets-setup)
- [API Endpoints](#api-endpoints)

---

## Project Structure

```
user-management-api/
├── controllers/
│   └── userController.js
├── models/
│   └── User.js
├── routes/
│   └── userRoutes.js
├── .github/
│   └── workflows/
│       └── ci-cd.yml          # GitHub Actions CI/CD pipeline
├── .dockerignore
├── .env                        # Never commit this
├── .gitignore
├── docker-compose.yml
├── Dockerfile
├── index.js
└── package.json
```

---

## Prerequisites

Make sure you have these installed:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18+ | https://nodejs.org |
| Docker Desktop | Latest | https://www.docker.com/products/docker-desktop |
| Git | Latest | https://git-scm.com |

Verify installations:

```bash
node -v
docker -v
docker compose version
git -v
```

---

## Environment Variables

Create a `.env` file in the root directory:

```env
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/<dbname>?retryWrites=true&w=majority
PORT=3000
```

> Never commit `.env` to Git. It is already listed in `.gitignore`.

---

## Docker Setup

### Step 1 — Understand the Dockerfile

```dockerfile
FROM node:18-alpine          # Base image: Node 18 on Alpine Linux (small ~50MB)

WORKDIR /app                 # All commands run inside /app

COPY package*.json ./        # Copy dependency files first (layer cache optimization)
RUN npm ci --only=production # Install only production dependencies

COPY . .                     # Copy source code (after install to use cache)

EXPOSE 3000                  # Document the port the app listens on

CMD ["node", "index.js"]     # Command to start the app
```

### Step 2 — Build the Docker Image

```bash
# Basic build
docker build -t user-management-api .

# Build with a specific tag/version
docker build -t user-management-api:1.0.0 .

# Build with multiple tags
docker build -t user-management-api:latest -t user-management-api:1.0.0 .
```

### Step 3 — Run the Container

```bash
# Run with .env file (recommended)
docker run -d \
  --name user-management-api \
  -p 3000:3000 \
  --env-file .env \
  user-management-api

# Run with inline environment variables
docker run -d \
  --name user-management-api \
  -p 3000:3000 \
  -e MONGO_URI="your_mongo_uri_here" \
  -e PORT=3000 \
  user-management-api
```

### Step 4 — Verify It Is Running

```bash
# Check running containers
docker ps

# Test the health endpoint
curl http://localhost:3000
# Expected: {"message":"User Management API is running"}
```

---

## Docker Commands Reference

### Image Commands

```bash
# Build image
docker build -t user-management-api .

# List all images
docker images

# Remove an image
docker rmi user-management-api

# Remove all unused images
docker image prune -a

# Tag an existing image
docker tag user-management-api:latest user-management-api:1.0.0

# Push image to Docker Hub
docker tag user-management-api:latest <dockerhub-username>/user-management-api:latest
docker push <dockerhub-username>/user-management-api:latest

# Push image to GitHub Container Registry
docker tag user-management-api:latest ghcr.io/<github-username>/user-management-api:latest
docker push ghcr.io/<github-username>/user-management-api:latest
```

### Container Commands

```bash
# Run container in background (detached)
docker run -d --name user-management-api -p 3000:3000 --env-file .env user-management-api

# Run container in foreground (see logs live)
docker run --name user-management-api -p 3000:3000 --env-file .env user-management-api

# Stop a container
docker stop user-management-api

# Start a stopped container
docker start user-management-api

# Restart a container
docker restart user-management-api

# Remove a container (must be stopped first)
docker rm user-management-api

# Force remove a running container
docker rm -f user-management-api

# List running containers
docker ps

# List all containers (including stopped)
docker ps -a
```

### Logs and Debugging

```bash
# View container logs
docker logs user-management-api

# Follow logs in real time
docker logs -f user-management-api

# View last 50 lines of logs
docker logs --tail 50 user-management-api

# Open a shell inside the running container
docker exec -it user-management-api sh

# Inspect container details (IP, env vars, mounts, etc.)
docker inspect user-management-api

# View resource usage (CPU, memory)
docker stats user-management-api
```

### Cleanup Commands

```bash
# Remove all stopped containers----------------------------
docker container prune

# Remove all unused images
docker image prune -a

# Remove everything unused (containers, images, networks, cache)
docker system prune -a

# Check disk usage
docker system df
```

---

## Docker Compose

`docker-compose.yml` lets you start the app with a single command. It reads your `.env` file automatically.

```yaml
version: "3.9"

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - MONGO_URI=${MONGO_URI}
      - PORT=3000
    env_file:
      - .env
    restart: unless-stopped
```

### Docker Compose Commands

```bash
# Build and start the app
docker compose up --build

# Start in background (detached)
docker compose up --build -d

# Stop the app
docker compose down

# Stop and remove volumes
docker compose down -v

# View logs
docker compose logs

# Follow logs in real time
docker compose logs -f

# Rebuild without cache
docker compose build --no-cache

# Check running services
docker compose ps
```

---

## CI/CD with GitHub Actions

The pipeline lives in [.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml).

### How It Works

```
Push code to GitHub
        │
        ▼
┌─────────────────────────────────────────┐
│         GitHub Actions Triggers          │
│  • Push to main  → build + push + deploy │
│  • Pull Request  → build only (no push)  │
└─────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────────┐
│       Job 1: build-and-push              │
│  1. Checkout code                        │
│  2. Login to GitHub Container Registry   │
│  3. Build Docker image                   │
│  4. Push image → ghcr.io/<repo>:latest   │
└─────────────────────────────────────────┘
        │
        ▼  (only on push to main)
┌─────────────────────────────────────────┐
│       Job 2: deploy                      │
│  1. SSH into your server                 │
│  2. Pull latest image from ghcr.io       │
│  3. Stop & remove old container          │
│  4. Run new container with MONGO_URI     │
└─────────────────────────────────────────┘
```

### Pipeline File Explained

```yaml
on:
  push:
    branches: [main]       # Triggers full pipeline (build + push + deploy)
  pull_request:
    branches: [main]       # Triggers build only (no deploy)

jobs:
  build-and-push:
    - actions/checkout@v4            # Pull source code
    - docker/login-action@v3         # Login to ghcr.io using GITHUB_TOKEN
    - docker/metadata-action@v5      # Auto-generate image tags (latest, branch, sha)
    - docker/build-push-action@v5    # Build and push the image

  deploy:
    needs: build-and-push            # Waits for image to be pushed first
    - appleboy/ssh-action            # SSH into server and restart container
```

### Image Tags Generated Automatically

| Event | Tags Applied |
|-------|-------------|
| Push to `main` | `latest`, `main`, `sha-<commit>` |
| Push to other branch | `<branch-name>`, `sha-<commit>` |
| Pull Request | image built but NOT pushed |

---

## GitHub Secrets Setup

Go to: **GitHub → Your Repo → Settings → Secrets and variables → Actions → New repository secret**

| Secret Name | Description | Example |
|-------------|-------------|---------|
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster...` |
| `DEPLOY_HOST` | Your server IP or domain | `192.168.1.100` or `api.yourdomain.com` |
| `DEPLOY_USER` | SSH username on your server | `ubuntu` or `root` |
| `DEPLOY_SSH_KEY` | Full private SSH key content | Contents of `~/.ssh/id_rsa` |

> `GITHUB_TOKEN` is provided automatically by GitHub — you do not need to add it.

### How to Generate SSH Key for Deployment

```bash
# On your local machine — generate a dedicated deploy key
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/deploy_key

# Copy the PUBLIC key to your server
ssh-copy-id -i ~/.ssh/deploy_key.pub user@your-server-ip

# Copy the PRIVATE key content into the DEPLOY_SSH_KEY secret
cat ~/.ssh/deploy_key
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| GET | `/api/users` | Get all users |
| GET | `/api/users/:id` | Get user by ID |
| POST | `/api/users` | Create a new user |
| PUT | `/api/users/:id` | Update a user |
| DELETE | `/api/users/:id` | Delete a user |

---

## Quick Start (Local with Docker)

```bash
# 1. Clone the repo
git clone https://github.com/<your-username>/user-management-api.git
cd user-management-api

# 2. Create your .env file
cp .env.example .env
# Edit .env and add your MONGO_URI

# 3. Build and run with Docker Compose
docker compose up --build

# 4. Test the API
curl http://localhost:3000
```
