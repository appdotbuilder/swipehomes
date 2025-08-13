import { db } from '../db';
import { propertyImagesTable } from '../db/schema';
import { type GetPropertyInput, type PropertyImage } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getPropertyImages = async (input: GetPropertyInput): Promise<PropertyImage[]> => {
  try {
    // Query property images ordered by sort_order for consistent display
    const results = await db.select()
      .from(propertyImagesTable)
      .where(eq(propertyImagesTable.property_id, input.property_id))
      .orderBy(asc(propertyImagesTable.sort_order))
      .execute();

    // Convert database results to match schema types
    return results.map(image => ({
      ...image,
      // All other fields are already in correct format
      // created_at is already a Date object from timestamp column
    }));
  } catch (error) {
    console.error('Failed to fetch property images:', error);
    throw error;
  }
};