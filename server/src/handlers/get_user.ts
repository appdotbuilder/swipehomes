import { db } from '../db';
import { usersTable } from '../db/schema';
import { type GetUserInput, type User } from '../schema';
import { eq } from 'drizzle-orm';

export const getUser = async (input: GetUserInput): Promise<User | null> => {
  try {
    const result = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (result.length === 0) {
      return null;
    }

    const user = result[0];
    return {
      ...user,
      created_at: user.created_at,
      updated_at: user.updated_at
    };
  } catch (error) {
    console.error('Get user failed:', error);
    throw error;
  }
};