import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type GetPropertyInput, type Property } from '../schema';
import { eq } from 'drizzle-orm';

export async function getProperty(input: GetPropertyInput): Promise<Property | null> {
  try {
    // Query property by ID
    const results = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const property = results[0];

    // Convert numeric fields back to numbers and parse JSON arrays
    return {
      ...property,
      price: parseFloat(property.price),
      latitude: property.latitude ? parseFloat(property.latitude) : null,
      longitude: property.longitude ? parseFloat(property.longitude) : null,
      area_sqft: property.area_sqft ? parseFloat(property.area_sqft) : null,
      amenities: Array.isArray(property.amenities) ? property.amenities as string[] : []
    };
  } catch (error) {
    console.error('Property fetch failed:', error);
    throw error;
  }
}