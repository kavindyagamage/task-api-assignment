const { validateCreateTask, validateUpdateTask, validateAssignTask } = require('../src/utils/validators');

describe('validators', () => {
  describe('validateCreateTask', () => {
    it('should return null for valid task', () => {
      expect(validateCreateTask({ title: 'Valid task' })).toBeNull();
    });

    it('should reject missing title', () => {
      expect(validateCreateTask({})).toBe('title is required and must be a non-empty string');
    });

    it('should reject empty title string', () => {
      expect(validateCreateTask({ title: '' })).toBe('title is required and must be a non-empty string');
    });

    it('should reject whitespace-only title', () => {
      expect(validateCreateTask({ title: '   ' })).toBe('title is required and must be a non-empty string');
    });

    it('should reject non-string title', () => {
      expect(validateCreateTask({ title: 123 })).toBe('title is required and must be a non-empty string');
    });

    it('should reject invalid status', () => {
      expect(validateCreateTask({ title: 'Task', status: 'invalid' })).toBe('status must be one of: todo, in_progress, done');
    });

    it('should accept valid status values', () => {
      expect(validateCreateTask({ title: 'Task', status: 'todo' })).toBeNull();
      expect(validateCreateTask({ title: 'Task', status: 'in_progress' })).toBeNull();
      expect(validateCreateTask({ title: 'Task', status: 'done' })).toBeNull();
    });

    it('should reject invalid priority', () => {
      expect(validateCreateTask({ title: 'Task', priority: 'urgent' })).toBe('priority must be one of: low, medium, high');
    });

    it('should accept valid priority values', () => {
      expect(validateCreateTask({ title: 'Task', priority: 'low' })).toBeNull();
      expect(validateCreateTask({ title: 'Task', priority: 'medium' })).toBeNull();
      expect(validateCreateTask({ title: 'Task', priority: 'high' })).toBeNull();
    });

    it('should reject invalid dueDate', () => {
      expect(validateCreateTask({ title: 'Task', dueDate: 'not-a-date' })).toBe('dueDate must be a valid ISO date string');
    });

    it('should accept valid dueDate', () => {
      expect(validateCreateTask({ title: 'Task', dueDate: '2026-12-31T23:59:59Z' })).toBeNull();
    });
  });

  describe('validateUpdateTask', () => {
    it('should return null for valid update', () => {
      expect(validateUpdateTask({ title: 'Updated' })).toBeNull();
    });

    it('should reject empty body', () => {
      expect(validateUpdateTask({})).toBe('request body cannot be empty');
    });

    it('should reject empty title string', () => {
      expect(validateUpdateTask({ title: '' })).toBe('title must be a non-empty string');
    });

    it('should reject whitespace-only title', () => {
      expect(validateUpdateTask({ title: '   ' })).toBe('title must be a non-empty string');
    });

    it('should allow partial updates', () => {
      expect(validateUpdateTask({ status: 'done' })).toBeNull();
      expect(validateUpdateTask({ priority: 'high' })).toBeNull();
    });

    it('should reject invalid status', () => {
      expect(validateUpdateTask({ status: 'archived' })).toBe('status must be one of: todo, in_progress, done');
    });

    it('should reject invalid priority', () => {
      expect(validateUpdateTask({ priority: 'critical' })).toBe('priority must be one of: low, medium, high');
    });

    it('should reject invalid dueDate', () => {
      expect(validateUpdateTask({ dueDate: 'tomorrow' })).toBe('dueDate must be a valid ISO date string');
    });
  });

  describe('validateAssignTask', () => {
    it('should return null for valid assignee', () => {
      expect(validateAssignTask({ assignee: 'Alice' })).toBeNull();
    });

    it('should reject missing assignee', () => {
      expect(validateAssignTask({})).toBe('assignee is required');
    });

    it('should reject non-string assignee', () => {
      expect(validateAssignTask({ assignee: 123 })).toBe('assignee must be a string');
    });

    it('should reject empty string assignee', () => {
      expect(validateAssignTask({ assignee: '' })).toBe('assignee cannot be an empty string');
    });

    it('should reject whitespace-only assignee', () => {
      expect(validateAssignTask({ assignee: '   ' })).toBe('assignee cannot be an empty string');
    });
  });
});