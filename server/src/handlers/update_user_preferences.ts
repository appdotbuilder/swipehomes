import { db } from '../db';
import { userPreferencesTable } from '../db/schema';
import { type UpdateUserPreferencesInput, type UserPreferences } from '../schema';
import { eq } from 'drizzle-orm';

export const updateUserPreferences = async (input: UpdateUserPreferencesInput): Promise<UserPreferences> => {
  try {
    // First, check if preferences already exist for this user
    const existingPreferences = await db.select()
      .from(userPreferencesTable)
      .where(eq(userPreferencesTable.user_id, input.user_id))
      .execute();

    const now = new Date();

    if (existingPreferences.length > 0) {
      // Update existing preferences
      const updateData: any = {
        updated_at: now
      };

      // Only update fields that were provided
      if (input.min_price !== undefined) {
        updateData.min_price = input.min_price ? input.min_price.toString() : null;
      }
      if (input.max_price !== undefined) {
        updateData.max_price = input.max_price ? input.max_price.toString() : null;
      }
      if (input.preferred_locations !== undefined) {
        updateData.preferred_locations = input.preferred_locations;
      }
      if (input.property_types !== undefined) {
        updateData.property_types = input.property_types;
      }
      if (input.min_bedrooms !== undefined) {
        updateData.min_bedrooms = input.min_bedrooms;
      }
      if (input.max_bedrooms !== undefined) {
        updateData.max_bedrooms = input.max_bedrooms;
      }
      if (input.preferred_amenities !== undefined) {
        updateData.preferred_amenities = input.preferred_amenities;
      }

      const result = await db.update(userPreferencesTable)
        .set(updateData)
        .where(eq(userPreferencesTable.user_id, input.user_id))
        .returning()
        .execute();

      const preferences = result[0];
      return {
        ...preferences,
        min_price: preferences.min_price ? parseFloat(preferences.min_price) : null,
        max_price: preferences.max_price ? parseFloat(preferences.max_price) : null,
        preferred_locations: preferences.preferred_locations as string[] | null,
        property_types: preferences.property_types as ('apartment' | 'house' | 'condo' | 'townhouse' | 'villa' | 'studio')[] | null,
        preferred_amenities: preferences.preferred_amenities as string[] | null
      };
    } else {
      // Create new preferences
      const result = await db.insert(userPreferencesTable)
        .values({
          user_id: input.user_id,
          min_price: input.min_price ? input.min_price.toString() : null,
          max_price: input.max_price ? input.max_price.toString() : null,
          preferred_locations: input.preferred_locations || null,
          property_types: input.property_types || null,
          min_bedrooms: input.min_bedrooms || null,
          max_bedrooms: input.max_bedrooms || null,
          preferred_amenities: input.preferred_amenities || null,
          created_at: now,
          updated_at: now
        })
        .returning()
        .execute();

      const preferences = result[0];
      return {
        ...preferences,
        min_price: preferences.min_price ? parseFloat(preferences.min_price) : null,
        max_price: preferences.max_price ? parseFloat(preferences.max_price) : null,
        preferred_locations: preferences.preferred_locations as string[] | null,
        property_types: preferences.property_types as ('apartment' | 'house' | 'condo' | 'townhouse' | 'villa' | 'studio')[] | null,
        preferred_amenities: preferences.preferred_amenities as string[] | null
      };
    }
  } catch (error) {
    console.error('User preferences update failed:', error);
    throw error;
  }
};