import { db } from '../db';
import { userFavoritesTable, usersTable, propertiesTable } from '../db/schema';
import { type UserPropertyInteractionInput } from '../schema';
import { and, eq } from 'drizzle-orm';

export async function removeFromFavorites(input: UserPropertyInteractionInput): Promise<boolean> {
  try {
    // Verify that the user exists
    const userExists = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (userExists.length === 0) {
      throw new Error(`User with id ${input.user_id} not found`);
    }

    // Verify that the property exists
    const propertyExists = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .execute();

    if (propertyExists.length === 0) {
      throw new Error(`Property with id ${input.property_id} not found`);
    }

    // Remove the property from user's favorites
    const result = await db.delete(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, input.user_id),
        eq(userFavoritesTable.property_id, input.property_id)
      ))
      .execute();

    // Return true if at least one record was deleted, false if no favorite existed
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    console.error('Remove from favorites failed:', error);
    throw error;
  }
}