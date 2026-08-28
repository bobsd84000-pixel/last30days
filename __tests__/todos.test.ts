import { TodoService } from '../src/services/TodoService';

describe('TodoService', () => {
  const userId = 'user123';

  describe('create', () => {
    it('should create a todo', () => {
      const todo = TodoService.create(userId, { title: 'Buy milk' });

      expect(todo).toHaveProperty('id');
      expect(todo.title).toBe('Buy milk');
      expect(todo.userId).toBe(userId);
      expect(todo.completed).toBe(false);
      expect(todo).toHaveProperty('createdAt');
    });

    it('should reject empty title', () => {
      try {
        TodoService.create(userId, { title: '  ' });
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('INVALID_INPUT');
        expect(error.statusCode).toBe(400);
      }
    });
  });

  describe('getAll', () => {
    it('should return empty array for new user', () => {
      const todos = TodoService.getAll('newuser');
      expect(todos).toEqual([]);
    });

    it('should return todos for user', () => {
      TodoService.create(userId, { title: 'Task 1' });
      TodoService.create(userId, { title: 'Task 2' });
      const todos = TodoService.getAll(userId);

      expect(todos).toHaveLength(2);
      expect(todos[0].title).toBe('Task 1');
      expect(todos[1].title).toBe('Task 2');
    });

    it('should not return todos from other users', () => {
      const otherUserId = 'otheruser';
      TodoService.create(userId, { title: 'My task' });
      TodoService.create(otherUserId, { title: 'Their task' });

      const myTodos = TodoService.getAll(userId);
      expect(myTodos).toHaveLength(1);
      expect(myTodos[0].title).toBe('My task');
    });
  });

  describe('getById', () => {
    it('should get todo by id', () => {
      const created = TodoService.create(userId, { title: 'Find me' });
      const found = TodoService.getById(created.id, userId);

      expect(found).toEqual(created);
    });

    it('should reject non-existent todo', () => {
      try {
        TodoService.getById('nonexistent', userId);
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('NOT_FOUND');
        expect(error.statusCode).toBe(404);
      }
    });

    it('should reject access to other user todo', () => {
      const todo = TodoService.create(userId, { title: 'Secret' });

      try {
        TodoService.getById(todo.id, 'otheruser');
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('NOT_FOUND');
      }
    });
  });

  describe('update', () => {
    it('should update todo title', () => {
      const todo = TodoService.create(userId, { title: 'Old title' });
      const updated = TodoService.update(todo.id, userId, { title: 'New title' });

      expect(updated.title).toBe('New title');
      expect(updated.updatedAt.getTime()).toBeGreaterThan(todo.createdAt.getTime());
    });

    it('should update todo completed status', () => {
      const todo = TodoService.create(userId, { title: 'Task' });
      const updated = TodoService.update(todo.id, userId, { completed: true });

      expect(updated.completed).toBe(true);
    });

    it('should not allow empty title update', () => {
      const todo = TodoService.create(userId, { title: 'Task' });

      try {
        TodoService.update(todo.id, userId, { title: '' });
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('INVALID_INPUT');
      }
    });
  });

  describe('delete', () => {
    it('should delete todo', () => {
      const todo = TodoService.create(userId, { title: 'Delete me' });
      TodoService.delete(todo.id, userId);

      try {
        TodoService.getById(todo.id, userId);
        fail('Should have thrown');
      } catch {
        expect(true);
      }
    });

    it('should reject deleting other user todo', () => {
      const todo = TodoService.create(userId, { title: 'Not mine' });

      try {
        TodoService.delete(todo.id, 'otheruser');
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('NOT_FOUND');
      }
    });
  });
});
