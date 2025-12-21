# Webhook Relay

Transform any webhook to beautiful Discord embeds with a visual builder.

## Features

- 🔗 **Universal Webhook Receiver** - Accept webhooks from any source
- 📷 **Capture Mode** - Automatically learn payload structure from first request
- 🎨 **Visual Embed Builder** - Click-to-insert variables, live preview
- 📊 **Dashboard** - Real-time stats and activity monitoring
- 📜 **Logs** - Full history with retry functionality
- 🔒 **Secure** - Single admin authentication, optional secret tokens

## Quick Start

### Development

```bash
# Install dependencies
bun install

# Start API (port 3001)
cd apps/api && bun dev

# In another terminal, start Web (port 3000)
cd apps/web && bun dev
```

### Production (Docker)

```bash
docker-compose up -d
```

## Usage

1. **Login** with default password: `admin` (change it immediately!)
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
| `PORT` | `3001` | API server port |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed CORS origin |
| `DATABASE_PATH` | `./data/webhook-relay.db` | SQLite database path |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | API URL for frontend |

## Tech Stack

- **Backend**: [Bun](https://bun.sh) + [ElysiaJS](https://elysiajs.com)
- **Frontend**: [Next.js 15](https://nextjs.org) + [Tailwind CSS](https://tailwindcss.com)
- **Database**: SQLite + [Drizzle ORM](https://orm.drizzle.team)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com)

## License

MIT
