import { Request, Response, NextFunction } from 'express';
import config from '../config/index.js';
import logger from '../utils/logger.js';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  // If no API key is configured, skip authentication (for development)
  if (!config.security.apiKey) {
    logger.warn('No API key configured - authentication disabled');
    return next();
  }

  const apiKey = req.headers['x-api-key'] as string;

  if (!apiKey) {
    logger.warn('Missing API key', { ip: req.ip });
    return res.status(401).json({
      success: false,
      error: 'Missing API key',
    });
  }

  if (apiKey !== config.security.apiKey) {
    logger.warn('Invalid API key', { ip: req.ip });
    return res.status(401).json({
      success: false,
      error: 'Invalid API key',
    });
  }

  next();
};


