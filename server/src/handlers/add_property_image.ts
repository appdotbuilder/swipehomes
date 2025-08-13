import { db } from '../db';
import { propertyImagesTable, propertiesTable } from '../db/schema';
import { type AddPropertyImageInput, type PropertyImage } from '../schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

export const addPropertyImage = async (input: AddPropertyImageInput): Promise<PropertyImage> => {
  try {
    // First verify that the property exists
    const existingProperty = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .limit(1)
      .execute();

    if (existingProperty.length === 0) {
      throw new Error(`Property with id ${input.property_id} not found`);
    }

    // Get the next sort order if not provided
    let sortOrder = input.sort_order;
    if (sortOrder === undefined) {
      const maxSortResult = await db.select()
        .from(propertyImagesTable)
        .where(eq(propertyImagesTable.property_id, input.property_id))
        .execute();
      
      sortOrder = maxSortResult.length > 0 
        ? Math.max(...maxSortResult.map(img => img.sort_order)) + 1
        : 0;
    }

    // Insert the new property image
    const result = await db.insert(propertyImagesTable)
      .values({
        id: randomUUID(),
        property_id: input.property_id,
        image_url: input.image_url,
        is_cover: input.is_cover || false,
        sort_order: sortOrder
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Property image creation failed:', error);
    throw error;
  }
};