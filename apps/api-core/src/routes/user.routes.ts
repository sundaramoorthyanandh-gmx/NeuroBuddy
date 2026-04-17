import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth.middleware';

export const userRoutes = Router();

userRoutes.use(authMiddleware);

userRoutes.get('/profile', userController.getProfile);
userRoutes.put('/profile', userController.updateProfile);
userRoutes.put('/profession', userController.updateProfession);
userRoutes.get('/reminders', userController.getReminders);
userRoutes.put('/reminders/:reminderId/dismiss', userController.dismissReminder);
