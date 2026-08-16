const taskService = require('../src/services/taskService');

describe('taskService', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('create', () => {
    it('should create a task with default values', () => {
      const task = taskService.create({ title: 'Test task' });
      expect(task.title).toBe('Test task');
      expect(task.status).toBe('todo');
      expect(task.priority).toBe('medium');
      expect(task.id).toBeDefined();
      expect(task.assignee).toBeNull();
    });

    it('should create a task with all fields provided', () => {
      const task = taskService.create({
        title: 'Full task',
        description: 'A description',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2026-12-31T23:59:59Z',
      });
      expect(task.description).toBe('A description');
      expect(task.status).toBe('in_progress');
      expect(task.priority).toBe('high');
      expect(task.dueDate).toBe('2026-12-31T23:59:59Z');
    });

    it('should generate unique IDs for each task', () => {
      const t1 = taskService.create({ title: 'Task 1' });
      const t2 = taskService.create({ title: 'Task 2' });
      expect(t1.id).not.toBe(t2.id);
    });
  });

  describe('getAll', () => {
    it('should return empty array when no tasks exist', () => {
      expect(taskService.getAll()).toEqual([]);
    });

    it('should return all created tasks', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      expect(taskService.getAll()).toHaveLength(2);
    });
  });

  describe('findById', () => {
    it('should return undefined for non-existent id', () => {
      expect(taskService.findById('fake-id')).toBeUndefined();
    });

    it('should return the correct task by id', () => {
      const created = taskService.create({ title: 'Find me' });
      const found = taskService.findById(created.id);
      expect(found.title).toBe('Find me');
    });
  });

  describe('getByStatus', () => {
    it('should return tasks with exact status match', () => {
      taskService.create({ title: 'Todo task', status: 'todo' });
      taskService.create({ title: 'Done task', status: 'done' });
      
      const todoTasks = taskService.getByStatus('todo');
      expect(todoTasks).toHaveLength(1);
      expect(todoTasks[0].title).toBe('Todo task');
    });

    it('should NOT match partial status strings (BUG TEST)', () => {
      taskService.create({ title: 'In progress task', status: 'in_progress' });
      const result = taskService.getByStatus('in');
      expect(result).toHaveLength(0);
    });

    it('should return empty array for unknown status', () => {
      taskService.create({ title: 'Task', status: 'todo' });
      expect(taskService.getByStatus('unknown')).toEqual([]);
    });
  });

  describe('getPaginated', () => {
    beforeEach(() => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }
    });

    it('should return first page correctly', () => {
      const page1 = taskService.getPaginated(1, 5);
      expect(page1).toHaveLength(5);
      expect(page1[0].title).toBe('Task 1');
      expect(page1[4].title).toBe('Task 5');
    });

    it('should return second page correctly', () => {
      const page2 = taskService.getPaginated(2, 5);
      expect(page2).toHaveLength(5);
      expect(page2[0].title).toBe('Task 6');
      expect(page2[4].title).toBe('Task 10');
    });

    it('should return remaining items on last page', () => {
      const page3 = taskService.getPaginated(3, 5);
      expect(page3).toHaveLength(5);
      expect(page3[0].title).toBe('Task 11');
      expect(page3[4].title).toBe('Task 15');
    });

    it('should return empty array for page beyond data', () => {
      const page4 = taskService.getPaginated(4, 5);
      expect(page4).toEqual([]);
    });
  });

  describe('getStats', () => {
    it('should return zero counts when no tasks exist', () => {
      expect(taskService.getStats()).toEqual({
        todo: 0,
        in_progress: 0,
        done: 0,
        overdue: 0,
      });
    });

    it('should count tasks by status correctly', () => {
      taskService.create({ title: 'T1', status: 'todo' });
      taskService.create({ title: 'T2', status: 'todo' });
      taskService.create({ title: 'T3', status: 'in_progress' });
      taskService.create({ title: 'T4', status: 'done' });

      expect(taskService.getStats()).toMatchObject({
        todo: 2,
        in_progress: 1,
        done: 1,
        overdue: 0,
      });
    });

    it('should count overdue tasks correctly', () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      taskService.create({ title: 'Overdue', status: 'todo', dueDate: pastDate });
      taskService.create({ title: 'Not overdue', status: 'todo', dueDate: null });
      taskService.create({ title: 'Done but overdue', status: 'done', dueDate: pastDate });

      const stats = taskService.getStats();
      expect(stats.overdue).toBe(1);
    });
  });

  describe('update', () => {
    it('should update allowed fields', () => {
      const created = taskService.create({ title: 'Original' });
      const updated = taskService.update(created.id, { title: 'Updated' });
      expect(updated.title).toBe('Updated');
      expect(updated.id).toBe(created.id);
    });

    it('should return null for non-existent id', () => {
      expect(taskService.update('fake-id', { title: 'New' })).toBeNull();
    });

    it('should NOT allow overwriting id or createdAt (BUG TEST)', () => {
      const created = taskService.create({ title: 'Original' });
      const updated = taskService.update(created.id, {
        title: 'Updated',
        id: 'hacked-id',
        createdAt: 'hacked-date',
      });
      expect(updated.id).toBe(created.id);
      expect(updated.createdAt).toBe(created.createdAt);
    });
  });

  describe('remove', () => {
    it('should remove an existing task', () => {
      const created = taskService.create({ title: 'To delete' });
      expect(taskService.remove(created.id)).toBe(true);
      expect(taskService.findById(created.id)).toBeUndefined();
    });

    it('should return false for non-existent id', () => {
      expect(taskService.remove('fake-id')).toBe(false);
    });
  });

  describe('completeTask', () => {
    it('should mark task as done and set completedAt', () => {
      const created = taskService.create({ title: 'To complete', priority: 'high' });
      const completed = taskService.completeTask(created.id);
      expect(completed.status).toBe('done');
      expect(completed.completedAt).toBeDefined();
      expect(completed.priority).toBe('high');
    });

    it('should return null for non-existent id', () => {
      expect(taskService.completeTask('fake-id')).toBeNull();
    });

    it('should preserve original priority when completing (BUG TEST)', () => {
      const created = taskService.create({ title: 'High priority', priority: 'high' });
      const completed = taskService.completeTask(created.id);
      expect(completed.priority).toBe('high');
    });
  });

  describe('assignTask', () => {
    it('should assign a user to a task', () => {
      const created = taskService.create({ title: 'To assign' });
      const assigned = taskService.assignTask(created.id, 'Alice');
      expect(assigned.assignee).toBe('Alice');
    });

    it('should reassign a task to a different user', () => {
      const created = taskService.create({ title: 'Reassign' });
      taskService.assignTask(created.id, 'Alice');
      const reassigned = taskService.assignTask(created.id, 'Bob');
      expect(reassigned.assignee).toBe('Bob');
    });

    it('should return null for non-existent id', () => {
      expect(taskService.assignTask('fake-id', 'Alice')).toBeNull();
    });
  });
});