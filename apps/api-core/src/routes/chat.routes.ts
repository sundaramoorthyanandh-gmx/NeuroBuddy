import { Router } from 'express';
import { chatController } from '../controllers/chat.controller';
import { authMiddleware } from '../middleware/auth.middleware';

export const chatRoutes = Router();

chatRoutes.use(authMiddleware);

chatRoutes.post('/query', chatController.query);
chatRoutes.get('/history', chatController.getHistory);
