import { Router, Request, Response, NextFunction } from 'express';
import { TodoService } from '../services/TodoService';
import { authenticateJWT } from '../middleware/auth';
import { ICreateTodoRequest, IUpdateTodoRequest } from '../types';

const router = Router();
router.use(authenticateJWT);

router.get('/', (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const todos = TodoService.getAll(userId);
    res.status(200).json(todos);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const todo = TodoService.getById(req.params.id, userId);
    res.status(200).json(todo);
  } catch (error) {
    next(error);
  }
});

router.post('/', (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const body = req.body as ICreateTodoRequest;
    const todo = TodoService.create(userId, body);
    res.status(201).json(todo);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const body = req.body as IUpdateTodoRequest;
    const todo = TodoService.update(req.params.id, userId, body);
    res.status(200).json(todo);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    TodoService.delete(req.params.id, userId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
