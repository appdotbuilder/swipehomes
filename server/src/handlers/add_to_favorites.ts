import { db } from '../db';
import { userFavoritesTable, usersTable, propertiesTable } from '../db/schema';
import { type UserPropertyInteractionInput, type UserFavorite } from '../schema';
import { eq, and } from 'drizzle-orm';
import { randomUUID } from 'crypto';

export const addToFavorites = async (input: UserPropertyInteractionInput): Promise<UserFavorite> => {
  try {
    // Only add to favorites if the action is 'liked'
    if (input.action !== 'liked') {
      throw new Error('Only liked properties can be added to favorites');
    }

    // Verify that the user exists
    const userExists = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (userExists.length === 0) {
      throw new Error('User not found');
    }

    // Verify that the property exists
    const propertyExists = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .execute();

    if (propertyExists.length === 0) {
      throw new Error('Property not found');
    }

    // Check if the favorite already exists
    const existingFavorite = await db.select()
      .from(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, input.user_id),
        eq(userFavoritesTable.property_id, input.property_id)
      ))
      .execute();

    if (existingFavorite.length > 0) {
      // Return the existing favorite instead of creating a duplicate
      return existingFavorite[0];
    }

    // Insert the favorite record
    const favoriteId = randomUUID();
    const result = await db.insert(userFavoritesTable)
      .values({
        id: favoriteId,
        user_id: input.user_id,
        property_id: input.property_id
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Add to favorites failed:', error);
    throw error;
  }
};