import { describe, it, expect, vi, beforeEach } from 'vitest';
import { notificationsRouter } from '../notifications';
import { createCallerFactory } from '../../trpc';

const { mockDb } = vi.hoisted(() => {
    const db: any = {
        query: {
            notifications: { findMany: vi.fn() }
        }
    };
    return { mockDb: db };
});

vi.mock('@uni-track/db', () => ({ db: mockDb }));

vi.mock('@uni-track/db/schema', () => ({
    notifications: { id: 'notification_id', userId: 'user_id', createdAt: 'created_at' }
}));

vi.mock('@uni-track/auth', () => ({
    auth: { api: { getSession: vi.fn() } }
}));

const createCaller = createCallerFactory(notificationsRouter);

describe('Notifications Router', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const caller = createCaller({
        session: { user: { id: 'user-id', role: 'student' } } as any,
        headers: new Headers(),
        db: mockDb as any
    });

    describe('getUnreadCount', () => {
        it('returns a zero count and no latest id when nothing is unread', async () => {
            mockDb.query.notifications.findMany.mockResolvedValueOnce([]);

            await expect(caller.getUnreadCount()).resolves.toEqual({ count: 0, latestUnreadId: null });
        });

        it('returns the count and an unread id when notifications are unread', async () => {
            mockDb.query.notifications.findMany.mockResolvedValueOnce([{ id: 'n-2' }, { id: 'n-1' }]);

            await expect(caller.getUnreadCount()).resolves.toEqual({ count: 2, latestUnreadId: 'n-2' });
        });
    });
});
