# Webhook Relay

Transform any webhook to beautiful Discord embeds with a visual builder.

## Features

- 🔗 **Universal Webhook Receiver** - Accept webhooks from any source
- 📷 **Capture Mode** - Automatically learn payload structure from first request
- 🎨 **Visual Embed Builder** - Click-to-insert variables, live preview
- 📊 **Dashboard** - Real-time stats and activity monitoring
- 📜 **Logs** - Full history with retry functionality
- 🔒 **Secure** - Single admin authentication, optional secret tokens, login lockout protection

## Quick Start

### Docker Compose (Recommended)

```bash
# Create directory and download files
mkdir webhook-relay && cd webhook-relay
wget https://raw.githubusercontent.com/956zs/webhook-relay/master/docker-compose.yml
wget https://raw.githubusercontent.com/956zs/webhook-relay/master/.env.example -O .env

# Configure environment variables
vim .env  # Set ADMIN_PASSWORD and other options

# Start
docker compose up -d

# Update to latest version
docker compose pull && docker compose up -d
```

### Docker Run

```bash
docker run -d \
  -p 3000:3000 \
  -p 3001:3001 \
  -v ./data:/app/data \
  -e ADMIN_PASSWORD=your_secure_password \
  n1cat956/webhook-relay:latest
```

### Development

```bash
# Install dependencies
bun install

# Start API (port 3001)
cd apps/api && bun dev

# In another terminal, start Web (port 3000)
cd apps/web && bun dev
```

## Usage

1. **Login** - Use password from `ADMIN_PASSWORD` env var (or check console for generated password)
2. **Create an Endpoint** with Capture Mode enabled
3. **Copy the webhook URL** and configure your source service
4. **Trigger a webhook** from your source (e.g., push to GitHub)
5. **Configure the Template** using the visual builder
6. **Save and activate** - webhooks will now forward to Discord!

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/hook/:slug` | Receive webhooks (public) |
| GET | `/api/endpoints` | List endpoints (auth required) |
| POST | `/api/endpoints` | Create endpoint |
| GET | `/api/templates` | List templates |
| POST | `/api/templates` | Create template |
| GET | `/api/logs` | Query logs |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `ADMIN_PASSWORD` | (random) | Admin login password |
| `PORT` | `3001` | API server port |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed CORS origin |
| `DATABASE_PATH` | `./data/webhook-relay.db` | SQLite database path |

## Security Features

- 🔐 Bcrypt password hashing
- 🚫 Login lockout after 5 failed attempts (15 min)
- 🛡️ Timing-safe secret token comparison
- 📦 Request size limit (1MB)
- 👤 Non-root container user

## Tech Stack

- **Backend**: [Bun](https://bun.sh) + [ElysiaJS](https://elysiajs.com)
- **Frontend**: [Next.js 15](https://nextjs.org) + [Tailwind CSS](https://tailwindcss.com)
- **Database**: SQLite + [Drizzle ORM](https://orm.drizzle.team)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com)

## Docker Images

- Docker Hub: `n1cat956/webhook-relay:latest`
- GitHub Container Registry: `ghcr.io/956zs/webhook-relay:latest`

## License

MIT
