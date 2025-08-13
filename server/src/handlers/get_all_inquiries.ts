import { db } from '../db';
import { propertyInquiriesTable } from '../db/schema';
import { type PropertyInquiry } from '../schema';
import { desc } from 'drizzle-orm';

export const getAllInquiries = async (): Promise<PropertyInquiry[]> => {
  try {
    // Fetch all property inquiries ordered by most recent first
    const results = await db.select()
      .from(propertyInquiriesTable)
      .orderBy(desc(propertyInquiriesTable.created_at))
      .execute();

    // Convert numeric fields back to numbers and ensure proper date types
    return results.map(inquiry => ({
      ...inquiry,
      created_at: new Date(inquiry.created_at),
      updated_at: new Date(inquiry.updated_at)
    }));
  } catch (error) {
    console.error('Failed to fetch all inquiries:', error);
    throw error;
  }
};