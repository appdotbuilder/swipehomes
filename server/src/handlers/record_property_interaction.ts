import { db } from '../db';
import { userPropertyInteractionsTable, usersTable, propertiesTable } from '../db/schema';
import { type UserPropertyInteractionInput, type UserPropertyInteraction } from '../schema';
import { eq, and } from 'drizzle-orm';
import { randomUUID } from 'crypto';

export async function recordPropertyInteraction(input: UserPropertyInteractionInput): Promise<UserPropertyInteraction> {
  try {
    // First verify that the user exists
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();
    
    if (user.length === 0) {
      throw new Error('User not found');
    }

    // Verify that the property exists
    const property = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .execute();
    
    if (property.length === 0) {
      throw new Error('Property not found');
    }

    // Check if an interaction already exists for this user-property pair
    const existingInteraction = await db.select()
      .from(userPropertyInteractionsTable)
      .where(
        and(
          eq(userPropertyInteractionsTable.user_id, input.user_id),
          eq(userPropertyInteractionsTable.property_id, input.property_id)
        )
      )
      .execute();

    // If interaction exists, update it; otherwise, create a new one
    let result;
    
    if (existingInteraction.length > 0) {
      // Update existing interaction
      result = await db.update(userPropertyInteractionsTable)
        .set({
          action: input.action
        })
        .where(eq(userPropertyInteractionsTable.id, existingInteraction[0].id))
        .returning()
        .execute();
    } else {
      // Create new interaction
      const interactionId = randomUUID();
      result = await db.insert(userPropertyInteractionsTable)
        .values({
          id: interactionId,
          user_id: input.user_id,
          property_id: input.property_id,
          action: input.action
        })
        .returning()
        .execute();
    }

    return result[0];
  } catch (error) {
    console.error('Property interaction recording failed:', error);
    throw error;
  }
}