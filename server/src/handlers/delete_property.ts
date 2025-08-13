import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type GetPropertyInput } from '../schema';
import { eq } from 'drizzle-orm';

export const deleteProperty = async (input: GetPropertyInput): Promise<boolean> => {
  try {
    // Check if property exists first
    const existingProperty = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .limit(1)
      .execute();

    if (existingProperty.length === 0) {
      return false; // Property not found, return false
    }

    // Delete the property - cascade deletes will handle related records
    const result = await db.delete(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .returning()
      .execute();

    return result.length > 0;
  } catch (error) {
    console.error('Property deletion failed:', error);
    throw error;
  }
};