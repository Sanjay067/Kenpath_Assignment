import jwt from 'jsonwebtoken';
import { findUserById } from '../models/userModel.js';
import { AppError } from '../utils/AppError.js';


export async function isAuthenticated(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication required.', 401);
  }

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError('Invalid or expired token.', 401);
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    throw new AppError('Invalid or expired token.', 401);
  }

  req.user = user;

  // pass to next error handling middleware
  next();
}

// Restrict a route to users with a specific role (e.g. 'doctor').
export function requireRole(role) {
  return (req, _res, next) => {
    if (!req.user || req.user.role !== role) {
      throw new AppError('Access denied.', 403);
    }
    next();
  };
}
