import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type Property } from '../schema';
import { desc } from 'drizzle-orm';

export const getAllProperties = async (): Promise<Property[]> => {
  try {
    // Fetch all properties ordered by created_at descending (newest first)
    const results = await db.select()
      .from(propertiesTable)
      .orderBy(desc(propertiesTable.created_at))
      .execute();

    // Convert numeric fields back to numbers for the schema
    return results.map(property => ({
      ...property,
      price: parseFloat(property.price),
      latitude: property.latitude ? parseFloat(property.latitude) : null,
      longitude: property.longitude ? parseFloat(property.longitude) : null,
      area_sqft: property.area_sqft ? parseFloat(property.area_sqft) : null,
      amenities: property.amenities as string[]
    }));
  } catch (error) {
    console.error('Failed to fetch all properties:', error);
    throw error;
  }
};