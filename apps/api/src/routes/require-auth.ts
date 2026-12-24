import { Elysia } from 'elysia';
import { validateSession } from '../services/auth';

/**
 * Lets only logged-in requests through.
 * `scoped` puts the check on the routes of the instance that uses this one. Without it the check
 * would cover only routes defined in here, and there are none.
 */
export const requireAuth = new Elysia({ name: 'require-auth' }).onBeforeHandle({ as: 'scoped' }, ({ cookie, set }) => {
    const token = cookie.session?.value;
    if (typeof token !== 'string' || !validateSession(token)) {
        set.status = 401;
        return { success: false, error: 'Not authenticated' };
    }
});
