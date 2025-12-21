import { db, schema } from '../db';
import { eq } from 'drizzle-orm';

const { settings } = schema;

// Simple password hashing using Bun's built-in crypto
async function hashPassword(password: string): Promise<string> {
    return await Bun.password.hash(password, {
        algorithm: 'bcrypt',
        cost: 10,
    });
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
    return await Bun.password.verify(password, hash);
}

/**
 * Initialize admin password if not set
 */
export async function initializeAuth(defaultPassword = 'admin'): Promise<void> {
    const existing = await db.query.settings.findFirst({
        where: eq(settings.key, 'admin_password_hash'),
    });

    if (!existing) {
        const hash = await hashPassword(defaultPassword);
        await db.insert(settings).values({
            key: 'admin_password_hash',
            value: hash,
        });
        console.log('⚠️  Default admin password set to: admin');
        console.log('⚠️  Please change it immediately after first login!');
    }
}

/**
 * Verify admin login
 */
export async function verifyAdmin(password: string): Promise<boolean> {
    const setting = await db.query.settings.findFirst({
        where: eq(settings.key, 'admin_password_hash'),
    });

    if (!setting) return false;
    return await verifyPassword(password, setting.value);
}

/**
 * Change admin password
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<boolean> {
    const isValid = await verifyAdmin(currentPassword);
    if (!isValid) return false;

    const newHash = await hashPassword(newPassword);
    await db
        .update(settings)
        .set({ value: newHash })
        .where(eq(settings.key, 'admin_password_hash'));

    return true;
}

/**
 * Generate a session token
 */
export function generateSessionToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

// In-memory session store (for simplicity)
// In production, you might want to use Redis or store in DB
const sessions = new Map<string, { createdAt: Date }>();

export function createSession(): string {
    const token = generateSessionToken();
    sessions.set(token, { createdAt: new Date() });
    return token;
}

export function validateSession(token: string): boolean {
    const session = sessions.get(token);
    if (!session) return false;

    // Session expires after 24 hours
    const maxAge = 24 * 60 * 60 * 1000;
    if (Date.now() - session.createdAt.getTime() > maxAge) {
        sessions.delete(token);
        return false;
    }

    return true;
}

export function destroySession(token: string): void {
    sessions.delete(token);
}
