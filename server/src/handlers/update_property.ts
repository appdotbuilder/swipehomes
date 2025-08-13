import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type UpdatePropertyInput, type Property } from '../schema';
import { eq } from 'drizzle-orm';

export const updateProperty = async (input: UpdatePropertyInput): Promise<Property | null> => {
  try {
    // Extract id and other fields
    const { id, ...updateData } = input;

    // Build the update object with proper numeric conversions
    const updateValues: any = {};
    
    // Handle all possible fields that might be updated
    if (updateData.title !== undefined) updateValues.title = updateData.title;
    if (updateData.description !== undefined) updateValues.description = updateData.description;
    if (updateData.price !== undefined) updateValues.price = updateData.price.toString();
    if (updateData.location !== undefined) updateValues.location = updateData.location;
    if (updateData.city !== undefined) updateValues.city = updateData.city;
    if (updateData.country !== undefined) updateValues.country = updateData.country;
    if (updateData.latitude !== undefined) updateValues.latitude = updateData.latitude ? updateData.latitude.toString() : null;
    if (updateData.longitude !== undefined) updateValues.longitude = updateData.longitude ? updateData.longitude.toString() : null;
    if (updateData.property_type !== undefined) updateValues.property_type = updateData.property_type;
    if (updateData.bedrooms !== undefined) updateValues.bedrooms = updateData.bedrooms;
    if (updateData.bathrooms !== undefined) updateValues.bathrooms = updateData.bathrooms;
    if (updateData.area_sqft !== undefined) updateValues.area_sqft = updateData.area_sqft ? updateData.area_sqft.toString() : null;
    if (updateData.amenities !== undefined) updateValues.amenities = updateData.amenities;
    if (updateData.owner_name !== undefined) updateValues.owner_name = updateData.owner_name;
    if (updateData.owner_email !== undefined) updateValues.owner_email = updateData.owner_email;
    if (updateData.owner_phone !== undefined) updateValues.owner_phone = updateData.owner_phone;
    if (updateData.is_active !== undefined) updateValues.is_active = updateData.is_active;

    // Always update the updated_at timestamp
    updateValues.updated_at = new Date();

    // If no fields to update, return null
    if (Object.keys(updateValues).length === 1) { // Only updated_at
      return null;
    }

    // Update the property
    const result = await db.update(propertiesTable)
      .set(updateValues)
      .where(eq(propertiesTable.id, id))
      .returning()
      .execute();

    // Return null if property not found
    if (result.length === 0) {
      return null;
    }

    // Convert numeric fields back to numbers before returning
    const property = result[0];
    return {
      ...property,
      price: parseFloat(property.price),
      latitude: property.latitude ? parseFloat(property.latitude) : null,
      longitude: property.longitude ? parseFloat(property.longitude) : null,
      area_sqft: property.area_sqft ? parseFloat(property.area_sqft) : null,
      amenities: property.amenities as string[]
    };
  } catch (error) {
    console.error('Property update failed:', error);
    throw error;
  }
};