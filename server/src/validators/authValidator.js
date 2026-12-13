import { AppError } from '../utils/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validates the incoming request body for the user registration route.
export function validateRegisterInput(body = {}) {
  const { name, email, password } = body;

  if (typeof name !== 'string' || !name.trim()) {
    throw new AppError('Please enter your name.', 400);
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError('Please enter a valid email address.', 400);
  }

  if (typeof password !== 'string' || password.length < 6) {
    throw new AppError('Password must be at least 6 characters.', 400);
  }

  return {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  };
}

// Validates the incoming request body for the user login route.

export function validateLoginInput(body = {}) {
  console.log("Req received");
  const { email, password } = body;

  if (typeof email !== 'string' || !email.trim()) {
    throw new AppError('Please enter your email.', 400);
  }

  if (typeof password !== 'string' || !password) {
    throw new AppError('Please enter your password.', 400);
  }

  return {
    email: email.trim().toLowerCase(),
    password,
  };
}
