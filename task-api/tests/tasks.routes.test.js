const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

describe('Tasks API Routes', () => {
  beforeEach(() => {
    taskService._reset();
  });

  // ── GET /tasks ──
  describe('GET /tasks', () => {
    it('should return empty array when no tasks exist', async () => {
      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('should return all tasks', async () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it('should filter tasks by status', async () => {
      taskService.create({ title: 'Todo task', status: 'todo' });
      taskService.create({ title: 'Done task', status: 'done' });
      const res = await request(app).get('/tasks?status=todo');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].status).toBe('todo');
    });

    it('should return empty array for status with no matches', async () => {
      taskService.create({ title: 'Task', status: 'todo' });
      const res = await request(app).get('/tasks?status=done');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('should paginate tasks', async () => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }
      const res = await request(app).get('/tasks?page=2&limit=5');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(5);
      expect(res.body[0].title).toBe('Task 6');
    });

    it('should default to page 1 and limit 10 when pagination params are missing', async () => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }
      const res = await request(app).get('/tasks?page=2');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(5);
    });
  });

  // ── POST /tasks ──
  describe('POST /tasks', () => {
    it('should create a new task with minimal fields', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'New task' });
      expect(res.status).toBe(201);
      expect(res.body.title).toBe('New task');
      expect(res.body.status).toBe('todo');
      expect(res.body.priority).toBe('medium');
    });

    it('should create a task with all fields', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({
          title: 'Full task',
          description: 'A description',
          status: 'in_progress',
          priority: 'high',
          dueDate: '2026-12-31T23:59:59Z',
        });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        title: 'Full task',
        description: 'A description',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2026-12-31T23:59:59Z',
      });
    });

    it('should reject missing title', async () => {
      const res = await request(app).post('/tasks').send({});
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('title is required');
    });

    it('should reject empty title', async () => {
      const res = await request(app).post('/tasks').send({ title: '' });
      expect(res.status).toBe(400);
    });

    it('should reject whitespace-only title', async () => {
      const res = await request(app).post('/tasks').send({ title: '   ' });
      expect(res.status).toBe(400);
    });

    it('should reject invalid status', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Task', status: 'invalid' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('status must be one of');
    });

    it('should reject invalid priority', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Task', priority: 'urgent' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('priority must be one of');
    });

    it('should reject invalid dueDate', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Task', dueDate: 'not-a-date' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('dueDate must be a valid ISO date string');
    });
  });

  // ── PUT /tasks/:id ──
  describe('PUT /tasks/:id', () => {
    it('should update an existing task', async () => {
      const created = taskService.create({ title: 'Original' });
      const res = await request(app)
        .put(`/tasks/${created.id}`)
        .send({ title: 'Updated', status: 'in_progress' });
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated');
      expect(res.body.status).toBe('in_progress');
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app)
        .put('/tasks/fake-id')
        .send({ title: 'Updated' });
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });

    it('should reject empty body', async () => {
      const created = taskService.create({ title: 'Task' });
      const res = await request(app)
        .put(`/tasks/${created.id}`)
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('cannot be empty');
    });

    it('should reject invalid status in update', async () => {
      const created = taskService.create({ title: 'Task' });
      const res = await request(app)
        .put(`/tasks/${created.id}`)
        .send({ status: 'archived' });
      expect(res.status).toBe(400);
    });

    it('should ignore protected fields (id, createdAt, completedAt)', async () => {
      const created = taskService.create({ title: 'Original' });
      const res = await request(app)
        .put(`/tasks/${created.id}`)
        .send({
          title: 'Updated',
          id: 'hacked',
          createdAt: 'hacked',
          completedAt: 'hacked',
        });
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(created.id);
      expect(res.body.createdAt).toBe(created.createdAt);
      expect(res.body.completedAt).toBeNull();
    });
  });

  // ── DELETE /tasks/:id ──
  describe('DELETE /tasks/:id', () => {
    it('should delete an existing task', async () => {
      const created = taskService.create({ title: 'To delete' });
      const res = await request(app).delete(`/tasks/${created.id}`);
      expect(res.status).toBe(204);
      expect(taskService.findById(created.id)).toBeUndefined();
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app).delete('/tasks/fake-id');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });
  });

  // ── PATCH /tasks/:id/complete ──
  describe('PATCH /tasks/:id/complete', () => {
    it('should mark task as completed', async () => {
      const created = taskService.create({ title: 'To complete', priority: 'high' });
      const res = await request(app).patch(`/tasks/${created.id}/complete`);
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('done');
      expect(res.body.completedAt).toBeDefined();
      expect(res.body.priority).toBe('high');
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app).patch('/tasks/fake-id/complete');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });
  });

  // ── GET /tasks/stats ──
  describe('GET /tasks/stats', () => {
    it('should return zero stats when no tasks', async () => {
      const res = await request(app).get('/tasks/stats');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ todo: 0, in_progress: 0, done: 0, overdue: 0 });
    });

    it('should return correct counts', async () => {
      taskService.create({ title: 'T1', status: 'todo' });
      taskService.create({ title: 'T2', status: 'todo' });
      taskService.create({ title: 'T3', status: 'in_progress' });
      taskService.create({ title: 'T4', status: 'done' });
      const res = await request(app).get('/tasks/stats');
      expect(res.body).toMatchObject({ todo: 2, in_progress: 1, done: 1, overdue: 0 });
    });
  });

  // ── PATCH /tasks/:id/assign (NEW FEATURE) ──
  describe('PATCH /tasks/:id/assign', () => {
    it('should assign a user to a task', async () => {
      const created = taskService.create({ title: 'To assign' });
      const res = await request(app)
        .patch(`/tasks/${created.id}/assign`)
        .send({ assignee: 'Alice' });
      expect(res.status).toBe(200);
      expect(res.body.assignee).toBe('Alice');
    });

    it('should reassign a task to a different user', async () => {
      const created = taskService.create({ title: 'Reassign' });
      taskService.assignTask(created.id, 'Alice');
      const res = await request(app)
        .patch(`/tasks/${created.id}/assign`)
        .send({ assignee: 'Bob' });
      expect(res.status).toBe(200);
      expect(res.body.assignee).toBe('Bob');
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app)
        .patch('/tasks/fake-id/assign')
        .send({ assignee: 'Alice' });
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });

    it('should reject missing assignee', async () => {
      const created = taskService.create({ title: 'Task' });
      const res = await request(app)
        .patch(`/tasks/${created.id}/assign`)
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('assignee is required');
    });

    it('should reject empty string assignee', async () => {
      const created = taskService.create({ title: 'Task' });
      const res = await request(app)
        .patch(`/tasks/${created.id}/assign`)
        .send({ assignee: '' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('assignee cannot be an empty string');
    });

    it('should reject whitespace-only assignee', async () => {
      const created = taskService.create({ title: 'Task' });
      const res = await request(app)
        .patch(`/tasks/${created.id}/assign`)
        .send({ assignee: '   ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('assignee cannot be an empty string');
    });

    it('should reject non-string assignee', async () => {
      const created = taskService.create({ title: 'Task' });
      const res = await request(app)
        .patch(`/tasks/${created.id}/assign`)
        .send({ assignee: 123 });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('assignee must be a string');
    });
  });
});