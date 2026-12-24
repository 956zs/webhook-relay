import { app } from './app';
import { initializeAuth } from './services/auth';
import { initializeDatabase } from './db/migrate';

const PORT = process.env.PORT || 3001;

// Initialize database and auth
await initializeDatabase();
await initializeAuth();

app.listen(PORT);

console.log(`🚀 Webhook Relay API running at http://localhost:${PORT}`);
console.log(`📡 Webhook endpoint: http://localhost:${PORT}/hook/{slug}`);
