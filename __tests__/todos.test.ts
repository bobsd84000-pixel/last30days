import { TodoService } from '../src/services/TodoService';

describe('TodoService', () => {
  const userId = 'user123';

  // Le store est un Map au niveau module: sans reset, les cas se contaminent.
  beforeEach(() => {
    TodoService.reset();
  });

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
      expect.assertions(2);

      try {
        TodoService.create(userId, { title: '  ' });
      } catch (error: any) {
        expect(error.code).toBe('INVALID_INPUT');
        expect(error.statusCode).toBe(400);
      }
    });

    it('should give distinct ids to todos created in the same millisecond', () => {
      const ids = new Set(
        Array.from({ length: 50 }, (_, i) => TodoService.create(userId, { title: `T${i}` }).id),
      );

      expect(ids.size).toBe(50);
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
      expect(todos.map((todo) => todo.title)).toEqual(['Task 1', 'Task 2']);
    });

    it('should not return todos from other users', () => {
      TodoService.create(userId, { title: 'My task' });
      TodoService.create('otheruser', { title: 'Their task' });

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

    it('should not expose the stored object to callers', () => {
      const created = TodoService.create(userId, { title: 'Original' });

      TodoService.getById(created.id, userId).title = 'Tampered';

      expect(TodoService.getById(created.id, userId).title).toBe('Original');
    });

    it('should reject non-existent todo', () => {
      expect.assertions(2);

      try {
        TodoService.getById('nonexistent', userId);
      } catch (error: any) {
        expect(error.code).toBe('NOT_FOUND');
        expect(error.statusCode).toBe(404);
      }
    });

    it('should reject access to other user todo', () => {
      expect.assertions(1);
      const todo = TodoService.create(userId, { title: 'Secret' });

      try {
        TodoService.getById(todo.id, 'otheruser');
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
      // Même milliseconde possible: l'horodatage ne doit pas reculer.
      expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(todo.createdAt.getTime());
    });

    it('should not mutate the object returned by create', () => {
      const todo = TodoService.create(userId, { title: 'Old title' });
      TodoService.update(todo.id, userId, { title: 'New title' });

      expect(todo.title).toBe('Old title');
    });

    it('should update todo completed status', () => {
      const todo = TodoService.create(userId, { title: 'Task' });
      const updated = TodoService.update(todo.id, userId, { completed: true });

      expect(updated.completed).toBe(true);
      expect(updated.title).toBe('Task');
    });

    it('should not allow empty title update', () => {
      expect.assertions(1);
      const todo = TodoService.create(userId, { title: 'Task' });

      try {
        TodoService.update(todo.id, userId, { title: '' });
      } catch (error: any) {
        expect(error.code).toBe('INVALID_INPUT');
      }
    });
  });

  describe('delete', () => {
    it('should delete todo', () => {
      expect.assertions(1);
      const todo = TodoService.create(userId, { title: 'Delete me' });
      TodoService.delete(todo.id, userId);

      try {
        TodoService.getById(todo.id, userId);
      } catch (error: any) {
        expect(error.code).toBe('NOT_FOUND');
      }
    });

    it('should reject deleting other user todo', () => {
      expect.assertions(2);
      const todo = TodoService.create(userId, { title: 'Not mine' });

      try {
        TodoService.delete(todo.id, 'otheruser');
      } catch (error: any) {
        expect(error.code).toBe('NOT_FOUND');
      }

      // La suppression refusée ne doit rien avoir retiré du store.
      expect(TodoService.getById(todo.id, userId).title).toBe('Not mine');
    });
  });
});
