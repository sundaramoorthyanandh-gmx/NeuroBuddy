import { Router } from 'express';
import multer from 'multer';
import { uploadController } from '../controllers/upload.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { SUPPORTED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '@neurobuddy/shared-types';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (SUPPORTED_MIME_TYPES[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  },
});

export const uploadRoutes = Router();

uploadRoutes.use(authMiddleware);

uploadRoutes.post('/', upload.single('file'), uploadController.uploadFile);
uploadRoutes.get('/', uploadController.listDocuments);
uploadRoutes.get('/:documentId', uploadController.getDocument);
uploadRoutes.delete('/:documentId', uploadController.deleteDocument);
