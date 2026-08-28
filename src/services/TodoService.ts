import { ITodo, ICreateTodoRequest, IUpdateTodoRequest } from '../types';

// In-memory storage
const todos: Map<string, ITodo> = new Map();

export class TodoService {
  static create(userId: string, req: ICreateTodoRequest): ITodo {
    if (!req.title || req.title.trim().length === 0) {
      throw { code: 'INVALID_INPUT', message: 'Title is required', statusCode: 400 };
    }

    const id = `todo_${Date.now()}`;
    const todo: ITodo = {
      id,
      userId,
      title: req.title,
      completed: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    todos.set(id, todo);
    return todo;
  }

  static getAll(userId: string): ITodo[] {
    return Array.from(todos.values()).filter((t) => t.userId === userId);
  }

  static getById(id: string, userId: string): ITodo {
    const todo = todos.get(id);
    if (!todo || todo.userId !== userId) {
      throw { code: 'NOT_FOUND', message: 'Todo not found', statusCode: 404 };
    }
    return todo;
  }

  static update(id: string, userId: string, req: IUpdateTodoRequest): ITodo {
    const todo = this.getById(id, userId);

    if (req.title !== undefined) {
      if (req.title.trim().length === 0) {
        throw { code: 'INVALID_INPUT', message: 'Title cannot be empty', statusCode: 400 };
      }
      todo.title = req.title;
    }

    if (req.completed !== undefined) {
      todo.completed = req.completed;
    }

    todo.updatedAt = new Date();
    todos.set(id, todo);
    return todo;
  }

  static delete(id: string, userId: string): void {
    const todo = this.getById(id, userId);
    todos.delete(id);
  }
}
