# Webhook Relay

Transform any webhook to beautiful Discord embeds with a visual builder.

## Features

- 🔗 **Universal Webhook Receiver** - Accept webhooks from any source
- 📷 **Capture Mode** - Automatically learn payload structure from first request
- 🎨 **Visual Embed Builder** - Write in the message itself, full Discord embed support with a preview
  - Title, Description, Author, Footer, Fields
  - Thumbnail & Image URLs
  - Color picker with presets
  - Click a received value to insert it as `{{path.to.value}}`
- 🤖 **AI Template Generation** - Auto-generate embed configs using GPT or Gemini
- 📨 **Latest Message** - The newest webhook fills the screen as soon as it arrives; coloured words came out of the payload
- 📜 **Logs** - Full history with retry, and any entry can be the sample for a template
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

### Updating from an image older than 2026-12-25

Images before `0.1.1` did not ask for a login on the settings and log pages. If your instance could be reached by others:

1. Update: `docker compose pull && docker compose up -d`
2. Replace the Discord webhook of every endpoint (in Discord: channel settings, Integrations, Webhooks), and delete the old one
3. Set a new secret on every endpoint that uses one
4. Set a new password if you used the same one elsewhere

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

# Tests
cd apps/api && bun run test
cd apps/web && bun run test
```

## Usage

1. **Login** - Use password from `ADMIN_PASSWORD` env var (or check console for generated password)
2. **新增端點** (new endpoint) with your Discord webhook URL; it starts by only receiving
3. **Copy the webhook URL** and configure your source service
4. **Trigger a webhook** from your source (e.g., push to GitHub)
5. **建立範本** (make a template): click the received values into the title and text
   - Or use **讓 AI 寫** to have the template written from the payload
   - **換一則訊息** tries the template with another received message
6. **儲存並啟用** - webhooks now go to Discord

See [docs/usage.md](docs/usage.md) for events, retries and troubleshooting.

## AI Template Generation

Generate Discord embed templates automatically using AI:

1. Go to **設定** (settings) and choose OpenAI or Gemini
2. Enter your API key. It is kept in this browser only; each request passes through the web server to the provider and is not stored there
3. Optionally set custom Base URL for proxies/self-hosted models
4. Open a template and click **讓 AI 寫**; it is written from the payload shown next to it
5. Check it and save

Supports:
- OpenAI API (GPT-4o-mini, or any compatible endpoint)
- Google Gemini API
- Custom models and endpoints

## API Endpoints

Everything except `/hook/:slug` and the login needs a session.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/hook/:slug` | Receive webhooks (public) |
| GET | `/api/endpoints` | List endpoints |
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
- 🔑 AI API keys stored in the browser only

## Tech Stack

- **Backend**: [Bun](https://bun.sh) + [ElysiaJS](https://elysiajs.com)
- **Frontend**: [Next.js 16](https://nextjs.org) + [Tailwind CSS](https://tailwindcss.com)
- **Database**: SQLite + [Drizzle ORM](https://orm.drizzle.team)
- **Typeface**: [Mona Sans](https://github.com/github/mona-sans) (OFL)

## Docker Images

- Docker Hub: `n1cat956/webhook-relay:latest`, or a fixed version such as `:0.1.1`
- GitHub Container Registry: `ghcr.io/956zs/webhook-relay:latest`

## License

MIT
