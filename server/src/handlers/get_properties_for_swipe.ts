import { db } from '../db';
import { propertiesTable, userPropertyInteractionsTable } from '../db/schema';
import { type PropertySearchFilters, type Property } from '../schema';
import { eq, and, gte, lte, inArray, notInArray, SQL } from 'drizzle-orm';

export async function getPropertiesForSwipe(input: PropertySearchFilters): Promise<Property[]> {
  try {
    // Build conditions array for filtering
    const conditions: SQL<unknown>[] = [
      eq(propertiesTable.is_active, true)
    ];

    // Apply price filters
    if (input.min_price !== undefined && input.min_price !== null) {
      conditions.push(gte(propertiesTable.price, input.min_price.toString()));
    }

    if (input.max_price !== undefined && input.max_price !== null) {
      conditions.push(lte(propertiesTable.price, input.max_price.toString()));
    }

    // Apply location filters
    if (input.locations && input.locations.length > 0) {
      conditions.push(inArray(propertiesTable.city, input.locations));
    }

    // Apply property type filters
    if (input.property_types && input.property_types.length > 0) {
      conditions.push(inArray(propertiesTable.property_type, input.property_types));
    }

    // Apply bedroom filters
    if (input.min_bedrooms !== undefined && input.min_bedrooms !== null) {
      conditions.push(gte(propertiesTable.bedrooms, input.min_bedrooms));
    }

    if (input.max_bedrooms !== undefined && input.max_bedrooms !== null) {
      conditions.push(lte(propertiesTable.bedrooms, input.max_bedrooms));
    }

    // Handle excluding properties user has already interacted with
    if (input.exclude_interacted !== false) { // Default to true if not specified
      // Get properties the user has already interacted with
      const interactedProperties = await db.select({ property_id: userPropertyInteractionsTable.property_id })
        .from(userPropertyInteractionsTable)
        .where(eq(userPropertyInteractionsTable.user_id, input.user_id))
        .execute();

      if (interactedProperties.length > 0) {
        const interactedPropertyIds = interactedProperties.map(p => p.property_id);
        conditions.push(notInArray(propertiesTable.id, interactedPropertyIds));
      }
    }

    // Build and execute query with all conditions
    const whereClause = conditions.length === 1 ? conditions[0] : and(...conditions);
    
    const results = await db.select()
      .from(propertiesTable)
      .where(whereClause)
      .execute();

    // Convert numeric fields to numbers and filter by amenities if specified
    let properties = results.map(property => ({
      ...property,
      price: parseFloat(property.price),
      latitude: property.latitude ? parseFloat(property.latitude) : null,
      longitude: property.longitude ? parseFloat(property.longitude) : null,
      area_sqft: property.area_sqft ? parseFloat(property.area_sqft) : null,
      amenities: property.amenities as string[]
    }));

    // Filter by amenities (done in JavaScript since it's a JSON field)
    if (input.amenities && input.amenities.length > 0) {
      properties = properties.filter(property => {
        return input.amenities!.some(amenity => 
          property.amenities.includes(amenity)
        );
      });
    }

    return properties;
  } catch (error) {
    console.error('Failed to get properties for swipe:', error);
    throw error;
  }
}