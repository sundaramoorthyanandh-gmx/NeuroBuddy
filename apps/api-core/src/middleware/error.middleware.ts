import { Request, Response, NextFunction } from 'express';

/** Typed application error — caught by errorMiddleware */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
    });
    return;
  }

  // Multer file size / type errors
  if (err.message?.includes('File too large')) {
    res.status(413).json({ status: 'error', message: 'File exceeds 50 MB limit' });
    return;
  }

  // Unexpected errors — don't leak internals in production
  console.error('[Unhandled Error]', err);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
  });
}
