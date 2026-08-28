import { randomUUID } from 'node:crypto';
import { ITodo, ICreateTodoRequest, IUpdateTodoRequest } from '../types';

// In-memory storage (replace with DB in production)
const todos: Map<string, ITodo> = new Map();

/** Copie défensive: le store ne doit jamais rendre une référence modifiable. */
function copy(todo: ITodo): ITodo {
  return { ...todo };
}

function findOwned(id: string, userId: string): ITodo {
  const todo = todos.get(id);
  if (!todo || todo.userId !== userId) {
    throw { code: 'NOT_FOUND', message: 'Todo not found', statusCode: 404 };
  }
  return todo;
}

export class TodoService {
  static create(userId: string, req: ICreateTodoRequest): ITodo {
    const title = (req.title || '').trim();
    if (title.length === 0) {
      throw { code: 'INVALID_INPUT', message: 'Title is required', statusCode: 400 };
    }

    const now = new Date();
    const todo: ITodo = {
      id: randomUUID(),
      userId,
      title,
      completed: false,
      createdAt: now,
      updatedAt: now,
    };

    todos.set(todo.id, todo);
    return copy(todo);
  }

  static getAll(userId: string): ITodo[] {
    return Array.from(todos.values())
      .filter((todo) => todo.userId === userId)
      .map(copy);
  }

  static getById(id: string, userId: string): ITodo {
    return copy(findOwned(id, userId));
  }

  static update(id: string, userId: string, req: IUpdateTodoRequest): ITodo {
    const existing = findOwned(id, userId);

    let title = existing.title;
    if (req.title !== undefined) {
      title = req.title.trim();
      if (title.length === 0) {
        throw { code: 'INVALID_INPUT', message: 'Title cannot be empty', statusCode: 400 };
      }
    }

    const updated: ITodo = {
      ...existing,
      title,
      completed: req.completed !== undefined ? req.completed : existing.completed,
      updatedAt: new Date(),
    };

    todos.set(id, updated);
    return copy(updated);
  }

  static delete(id: string, userId: string): void {
    findOwned(id, userId);
    todos.delete(id);
  }

  /** Vide le store. Réservé aux tests — l'état module est partagé entre les cas. */
  static reset(): void {
    todos.clear();
  }
}
