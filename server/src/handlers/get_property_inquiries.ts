import { db } from '../db';
import { propertyInquiriesTable } from '../db/schema';
import { type GetPropertyInput, type PropertyInquiry } from '../schema';
import { eq, desc } from 'drizzle-orm';

export const getPropertyInquiries = async (input: GetPropertyInput): Promise<PropertyInquiry[]> => {
  try {
    // Fetch all inquiries for the specific property, ordered by creation date (newest first)
    const results = await db.select()
      .from(propertyInquiriesTable)
      .where(eq(propertyInquiriesTable.property_id, input.property_id))
      .orderBy(desc(propertyInquiriesTable.created_at))
      .execute();

    // Return the results as-is since no numeric conversions needed
    // All fields in PropertyInquiry are strings, booleans, dates, or enums
    return results;
  } catch (error) {
    console.error('Failed to fetch property inquiries:', error);
    throw error;
  }
};