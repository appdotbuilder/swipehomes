import { db } from '../db';
import { propertyInquiriesTable, usersTable, propertiesTable } from '../db/schema';
import { type CreatePropertyInquiryInput, type PropertyInquiry } from '../schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

export const createPropertyInquiry = async (input: CreatePropertyInquiryInput): Promise<PropertyInquiry> => {
  try {
    // Verify that the user exists
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (user.length === 0) {
      throw new Error(`User with ID ${input.user_id} not found`);
    }

    // Verify that the property exists
    const property = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .execute();

    if (property.length === 0) {
      throw new Error(`Property with ID ${input.property_id} not found`);
    }

    // Insert property inquiry record
    const result = await db.insert(propertyInquiriesTable)
      .values({
        id: randomUUID(),
        property_id: input.property_id,
        user_id: input.user_id,
        user_name: input.user_name,
        user_email: input.user_email,
        user_phone: input.user_phone || null,
        message: input.message,
        status: 'pending'
      })
      .returning()
      .execute();

    const inquiry = result[0];
    return inquiry;
  } catch (error) {
    console.error('Property inquiry creation failed:', error);
    throw error;
  }
};