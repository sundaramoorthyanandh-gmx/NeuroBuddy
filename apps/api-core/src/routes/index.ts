import { Router } from 'express';
import { uploadRoutes } from './upload.routes';
import { chatRoutes } from './chat.routes';
import { userRoutes } from './user.routes';

export const router = Router();

router.use('/upload', uploadRoutes);
router.use('/chat', chatRoutes);
router.use('/users', userRoutes);
