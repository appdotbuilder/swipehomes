import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type CreatePropertyInput, type Property } from '../schema';
import { randomUUID } from 'crypto';

export const createProperty = async (input: CreatePropertyInput): Promise<Property> => {
  try {
    // Insert property record
    const result = await db.insert(propertiesTable)
      .values({
        id: randomUUID(),
        title: input.title,
        description: input.description,
        price: input.price.toString(), // Convert number to string for numeric column
        location: input.location,
        city: input.city,
        country: input.country,
        latitude: input.latitude?.toString() || null, // Convert number to string for numeric column
        longitude: input.longitude?.toString() || null, // Convert number to string for numeric column
        property_type: input.property_type,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        area_sqft: input.area_sqft?.toString() || null, // Convert number to string for numeric column
        amenities: input.amenities,
        owner_name: input.owner_name,
        owner_email: input.owner_email,
        owner_phone: input.owner_phone || null,
        is_active: true // Default to active
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const property = result[0];
    return {
      ...property,
      price: parseFloat(property.price), // Convert string back to number
      latitude: property.latitude ? parseFloat(property.latitude) : null,
      longitude: property.longitude ? parseFloat(property.longitude) : null,
      area_sqft: property.area_sqft ? parseFloat(property.area_sqft) : null,
      amenities: property.amenities as string[] // Cast JSON field to string array
    };
  } catch (error) {
    console.error('Property creation failed:', error);
    throw error;
  }
};