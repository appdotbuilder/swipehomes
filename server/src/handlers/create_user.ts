import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput, type User } from '../schema';
import { randomUUID } from 'crypto';

export const createUser = async (input: CreateUserInput): Promise<User> => {
  try {
    // Generate UUID for the new user
    const userId = randomUUID();

    // Insert user record
    const result = await db.insert(usersTable)
      .values({
        id: userId,
        email: input.email,
        name: input.name,
        profile_picture_url: input.profile_picture_url || null,
        auth_provider: input.auth_provider,
        auth_provider_id: input.auth_provider_id
      })
      .returning()
      .execute();

    // Return the created user (no numeric conversions needed for users table)
    return result[0];
  } catch (error) {
    console.error('User creation failed:', error);
    throw error;
  }
};