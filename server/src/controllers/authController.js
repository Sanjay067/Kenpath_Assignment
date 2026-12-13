import { registerUser, loginUser } from '../services/authService.js';
import {
  validateRegisterInput,
  validateLoginInput,
} from '../validators/authValidator.js';

/**
 * POST /api/auth/register
 */

export async function register(req, res) {
  const input = validateRegisterInput(req.body);
  const result = await registerUser(input);
  res.status(201).json(result);
}

/**
 * POST /api/auth/login
 */
export async function login(req, res) {
  const input = validateLoginInput(req.body);
  const result = await loginUser(input);
  res.status(200).json(result);
}

/**
 * GET /api/auth/me
 */
export function me(req, res) {
  res.status(200).json({ user: req.user });
}
