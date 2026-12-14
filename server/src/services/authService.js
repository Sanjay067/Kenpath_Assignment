import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createUser, findUserByEmail } from '../models/userModel.js';
import { AppError } from '../utils/AppError.js';

const SALT_ROUNDS = 10;

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set in environment variables');
  }
  return process.env.JWT_SECRET;
}


function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// Validates incoming data and creates a new user record in the database.

export async function registerUser({ name, email, password }) {
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new AppError('Email is already registered!', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await createUser({
    name,
    email,
    password: hashedPassword,
  });

  const token = signToken(user);
  return { token, user };
}

// Handles the login flow: verifies the user's credentials and returns a JWT if they are valid.
export async function loginUser({ email, password }) {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new AppError('Invalid email or password!', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password!', 401);
  }

  const { password: _removed, ...safeUser } = user;
  const token = signToken(safeUser);

  return { message: "User login Sucessfull", token, user: safeUser };
}
