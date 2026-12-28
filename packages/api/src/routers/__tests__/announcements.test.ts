import { describe, it, expect, vi, beforeEach } from 'vitest';
import { announcementsRouter } from '../announcements';
import { createCallerFactory } from '../../trpc';

const { mockDb, mockValues } = vi.hoisted(() => {
    const values = vi.fn();
    const db: any = {
        query: {
            courseTas: { findFirst: vi.fn() },
            courseStudents: { findMany: vi.fn() }
        },
        insert: vi.fn(() => ({ values }))
    };
    return { mockDb: db, mockValues: values };
});

vi.mock('@uni-track/db', () => ({ db: mockDb }));

vi.mock('@uni-track/db/schema', () => ({
    announcements: {},
    attachments: {},
    courseStudents: { courseId: 'course_id' },
    notifications: {},
    priorityEnum: { enumValues: ['Normal', 'Important'] },
    attachmentTypeEnum: { enumValues: ['file', 'link'] }
}));

vi.mock('@uni-track/storage', () => ({ storage: { upload: vi.fn() } }));

vi.mock('drizzle-orm', () => ({
    eq: vi.fn((col, val) => ({ col, val }))
}));

vi.mock('@uni-track/auth', () => ({
    auth: { api: { getSession: vi.fn() } }
}));

const createCaller = createCallerFactory(announcementsRouter);

describe('Announcements Router', () => {
    const caller = createCaller({
        session: { user: { id: 'ta-id', role: 'ta' } } as any,
        headers: new Headers(),
        db: mockDb
    });

    beforeEach(() => {
        vi.clearAllMocks();
        mockDb.query.courseTas.findFirst.mockResolvedValue({ taId: 'ta-id' });
        mockDb.query.courseStudents.findMany.mockResolvedValue([{ userId: 'student-id' }]);
        mockValues.mockReturnValue({
            returning: vi.fn().mockResolvedValue([{ id: 'announcement-id' }])
        });
    });

    it.each(['Normal', 'Important'] as const)(
        'creates a %s announcement and notifies enrolled students',
        async (priority) => {
            const result = await caller.create({
                title: 'Title',
                content: 'Content',
                courseId: '00000000-0000-4000-8000-000000000000',
                priority
            });

            expect(result).toEqual({ success: true });
            expect(mockValues).toHaveBeenCalledWith(expect.objectContaining({ priority }));
            expect(mockValues).toHaveBeenCalledWith([
                expect.objectContaining({ userId: 'student-id', entityId: 'announcement-id' })
            ]);
        }
    );
});
