import { db } from '../db';
import { userPropertyInteractionsTable } from '../db/schema';
import { type ResetUserInteractionsInput } from '../schema';
import { eq } from 'drizzle-orm';

export const resetUserInteractions = async (input: ResetUserInteractionsInput): Promise<boolean> => {
  try {
    // Delete all property interactions for the specified user
    const result = await db
      .delete(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, input.user_id))
      .execute();

    // Return true if operation completed successfully
    return true;
  } catch (error) {
    console.error('Reset user interactions failed:', error);
    throw error;
  }
};