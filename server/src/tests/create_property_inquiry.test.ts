import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertyInquiriesTable, usersTable, propertiesTable } from '../db/schema';
import { type CreatePropertyInquiryInput } from '../schema';
import { createPropertyInquiry } from '../handlers/create_property_inquiry';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

const createTestUser = async () => {
  const userId = randomUUID();
  await db.insert(usersTable)
    .values({
      id: userId,
      email: 'test@example.com',
      name: 'Test User',
      auth_provider: 'email',
      auth_provider_id: 'test-auth-id'
    })
    .execute();
  return userId;
};

const createTestProperty = async () => {
  const propertyId = randomUUID();
  await db.insert(propertiesTable)
    .values({
      id: propertyId,
      title: 'Test Property',
      description: 'A test property for inquiries',
      price: '500000',
      location: '123 Test St',
      city: 'Test City',
      country: 'Test Country',
      property_type: 'apartment',
      bedrooms: 2,
      bathrooms: 1,
      amenities: ['parking', 'gym'],
      owner_name: 'Property Owner',
      owner_email: 'owner@example.com'
    })
    .execute();
  return propertyId;
};

describe('createPropertyInquiry', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a property inquiry', async () => {
    // Create prerequisite data
    const userId = await createTestUser();
    const propertyId = await createTestProperty();

    const testInput: CreatePropertyInquiryInput = {
      property_id: propertyId,
      user_id: userId,
      user_name: 'John Doe',
      user_email: 'john@example.com',
      user_phone: '+1234567890',
      message: 'I am interested in this property. Can we schedule a viewing?'
    };

    const result = await createPropertyInquiry(testInput);

    // Basic field validation
    expect(result.property_id).toEqual(propertyId);
    expect(result.user_id).toEqual(userId);
    expect(result.user_name).toEqual('John Doe');
    expect(result.user_email).toEqual('john@example.com');
    expect(result.user_phone).toEqual('+1234567890');
    expect(result.message).toEqual('I am interested in this property. Can we schedule a viewing?');
    expect(result.status).toEqual('pending');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create inquiry without phone number', async () => {
    // Create prerequisite data
    const userId = await createTestUser();
    const propertyId = await createTestProperty();

    const testInput: CreatePropertyInquiryInput = {
      property_id: propertyId,
      user_id: userId,
      user_name: 'Jane Smith',
      user_email: 'jane@example.com',
      message: 'What are the lease terms?'
    };

    const result = await createPropertyInquiry(testInput);

    expect(result.user_name).toEqual('Jane Smith');
    expect(result.user_email).toEqual('jane@example.com');
    expect(result.user_phone).toBeNull();
    expect(result.message).toEqual('What are the lease terms?');
    expect(result.status).toEqual('pending');
  });

  it('should save inquiry to database', async () => {
    // Create prerequisite data
    const userId = await createTestUser();
    const propertyId = await createTestProperty();

    const testInput: CreatePropertyInquiryInput = {
      property_id: propertyId,
      user_id: userId,
      user_name: 'Test Inquirer',
      user_email: 'inquirer@example.com',
      user_phone: '+9876543210',
      message: 'Is this property still available?'
    };

    const result = await createPropertyInquiry(testInput);

    // Query using proper drizzle syntax
    const inquiries = await db.select()
      .from(propertyInquiriesTable)
      .where(eq(propertyInquiriesTable.id, result.id))
      .execute();

    expect(inquiries).toHaveLength(1);
    expect(inquiries[0].property_id).toEqual(propertyId);
    expect(inquiries[0].user_id).toEqual(userId);
    expect(inquiries[0].user_name).toEqual('Test Inquirer');
    expect(inquiries[0].user_email).toEqual('inquirer@example.com');
    expect(inquiries[0].user_phone).toEqual('+9876543210');
    expect(inquiries[0].message).toEqual('Is this property still available?');
    expect(inquiries[0].status).toEqual('pending');
    expect(inquiries[0].created_at).toBeInstanceOf(Date);
    expect(inquiries[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error if user does not exist', async () => {
    // Create only property, not user
    const propertyId = await createTestProperty();
    const nonExistentUserId = randomUUID();

    const testInput: CreatePropertyInquiryInput = {
      property_id: propertyId,
      user_id: nonExistentUserId,
      user_name: 'Ghost User',
      user_email: 'ghost@example.com',
      message: 'This should fail'
    };

    await expect(createPropertyInquiry(testInput))
      .rejects.toThrow(/User with ID .* not found/i);
  });

  it('should throw error if property does not exist', async () => {
    // Create only user, not property
    const userId = await createTestUser();
    const nonExistentPropertyId = randomUUID();

    const testInput: CreatePropertyInquiryInput = {
      property_id: nonExistentPropertyId,
      user_id: userId,
      user_name: 'Valid User',
      user_email: 'valid@example.com',
      message: 'This should also fail'
    };

    await expect(createPropertyInquiry(testInput))
      .rejects.toThrow(/Property with ID .* not found/i);
  });

  it('should create multiple inquiries for the same property', async () => {
    // Create prerequisite data
    const userId = await createTestUser();
    const propertyId = await createTestProperty();

    const firstInput: CreatePropertyInquiryInput = {
      property_id: propertyId,
      user_id: userId,
      user_name: 'First Inquirer',
      user_email: 'first@example.com',
      message: 'First inquiry'
    };

    const secondInput: CreatePropertyInquiryInput = {
      property_id: propertyId,
      user_id: userId,
      user_name: 'Second Inquirer',
      user_email: 'second@example.com',
      message: 'Second inquiry'
    };

    const firstResult = await createPropertyInquiry(firstInput);
    const secondResult = await createPropertyInquiry(secondInput);

    // Verify both inquiries exist
    expect(firstResult.id).not.toEqual(secondResult.id);
    expect(firstResult.property_id).toEqual(secondResult.property_id);
    expect(firstResult.user_name).toEqual('First Inquirer');
    expect(secondResult.user_name).toEqual('Second Inquirer');

    // Check database contains both
    const allInquiries = await db.select()
      .from(propertyInquiriesTable)
      .where(eq(propertyInquiriesTable.property_id, propertyId))
      .execute();

    expect(allInquiries).toHaveLength(2);
  });
});