import { db } from '../db';
import { userPreferencesTable } from '../db/schema';
import { type GetUserInput, type UserPreferences } from '../schema';
import { eq } from 'drizzle-orm';

export async function getUserPreferences(input: GetUserInput): Promise<UserPreferences | null> {
  try {
    // Query user preferences by user_id
    const results = await db.select()
      .from(userPreferencesTable)
      .where(eq(userPreferencesTable.user_id, input.user_id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const preferences = results[0];
    
    // Convert numeric fields to numbers and handle type conversions
    return {
      ...preferences,
      min_price: preferences.min_price ? parseFloat(preferences.min_price) : null,
      max_price: preferences.max_price ? parseFloat(preferences.max_price) : null,
      preferred_locations: preferences.preferred_locations as string[] | null,
      property_types: preferences.property_types as ('apartment' | 'house' | 'condo' | 'townhouse' | 'villa' | 'studio')[] | null,
      preferred_amenities: preferences.preferred_amenities as string[] | null
    };
  } catch (error) {
    console.error('Get user preferences failed:', error);
    throw error;
  }
}