import { db } from '../db';
import { userFavoritesTable, propertiesTable } from '../db/schema';
import { type GetUserInput, type Property } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getUserFavorites(input: GetUserInput): Promise<Property[]> {
  try {
    // Join user favorites with properties to get full property details
    const results = await db.select()
      .from(userFavoritesTable)
      .innerJoin(propertiesTable, eq(userFavoritesTable.property_id, propertiesTable.id))
      .where(eq(userFavoritesTable.user_id, input.user_id))
      .orderBy(desc(userFavoritesTable.created_at))
      .execute();

    // Extract and convert property data from joined results
    return results.map(result => {
      const property = result.properties;
      return {
        ...property,
        price: parseFloat(property.price),
        latitude: property.latitude ? parseFloat(property.latitude) : null,
        longitude: property.longitude ? parseFloat(property.longitude) : null,
        area_sqft: property.area_sqft ? parseFloat(property.area_sqft) : null,
        amenities: property.amenities as string[]
      };
    });
  } catch (error) {
    console.error('Failed to get user favorites:', error);
    throw error;
  }
}