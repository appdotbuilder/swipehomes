import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  propertiesTable, 
  propertyImagesTable, 
  userPropertyInteractionsTable,
  userFavoritesTable,
  propertyInquiriesTable,
  usersTable
} from '../db/schema';
import { type GetPropertyInput, type CreatePropertyInput } from '../schema';
import { deleteProperty } from '../handlers/delete_property';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

// Test property data
const testPropertyInput: CreatePropertyInput = {
  title: 'Test Property for Deletion',
  description: 'A property that will be deleted in tests',
  price: 250000,
  location: '123 Test Street',
  city: 'Test City',
  country: 'Test Country',
  latitude: 40.7128,
  longitude: -74.0060,
  property_type: 'apartment',
  bedrooms: 2,
  bathrooms: 1,
  area_sqft: 800,
  amenities: ['parking', 'gym'],
  owner_name: 'Test Owner',
  owner_email: 'owner@test.com',
  owner_phone: '+1234567890'
};

// Helper function to create a test property
const createTestProperty = async (propertyId?: string): Promise<string> => {
  const id = propertyId || randomUUID();
  
  await db.insert(propertiesTable)
    .values({
      id,
      title: testPropertyInput.title,
      description: testPropertyInput.description,
      price: testPropertyInput.price.toString(),
      location: testPropertyInput.location,
      city: testPropertyInput.city,
      country: testPropertyInput.country,
      latitude: testPropertyInput.latitude?.toString(),
      longitude: testPropertyInput.longitude?.toString(),
      property_type: testPropertyInput.property_type,
      bedrooms: testPropertyInput.bedrooms,
      bathrooms: testPropertyInput.bathrooms,
      area_sqft: testPropertyInput.area_sqft?.toString(),
      amenities: testPropertyInput.amenities,
      owner_name: testPropertyInput.owner_name,
      owner_email: testPropertyInput.owner_email,
      owner_phone: testPropertyInput.owner_phone,
      is_active: true
    })
    .execute();

  return id;
};

// Helper function to create a test user
const createTestUser = async (userId?: string): Promise<string> => {
  const id = userId || randomUUID();
  
  await db.insert(usersTable)
    .values({
      id,
      email: `user${id}@test.com`,
      name: 'Test User',
      auth_provider: 'email',
      auth_provider_id: `auth_${id}`
    })
    .execute();

  return id;
};

describe('deleteProperty', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing property', async () => {
    const propertyId = await createTestProperty();
    const input: GetPropertyInput = { property_id: propertyId };

    const result = await deleteProperty(input);

    expect(result).toBe(true);

    // Verify property is deleted
    const properties = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, propertyId))
      .execute();

    expect(properties).toHaveLength(0);
  });

  it('should return false for non-existent property', async () => {
    const nonExistentId = randomUUID();
    const input: GetPropertyInput = { property_id: nonExistentId };

    const result = await deleteProperty(input);

    expect(result).toBe(false);
  });

  it('should cascade delete related property images', async () => {
    const propertyId = await createTestProperty();
    const imageId = randomUUID();

    // Create a property image
    await db.insert(propertyImagesTable)
      .values({
        id: imageId,
        property_id: propertyId,
        image_url: 'https://example.com/image.jpg',
        is_cover: true,
        sort_order: 1
      })
      .execute();

    // Verify image exists
    const imagesBefore = await db.select()
      .from(propertyImagesTable)
      .where(eq(propertyImagesTable.property_id, propertyId))
      .execute();
    expect(imagesBefore).toHaveLength(1);

    // Delete property
    const input: GetPropertyInput = { property_id: propertyId };
    const result = await deleteProperty(input);

    expect(result).toBe(true);

    // Verify image is cascade deleted
    const imagesAfter = await db.select()
      .from(propertyImagesTable)
      .where(eq(propertyImagesTable.property_id, propertyId))
      .execute();
    expect(imagesAfter).toHaveLength(0);
  });

  it('should cascade delete user property interactions', async () => {
    const propertyId = await createTestProperty();
    const userId = await createTestUser();
    const interactionId = randomUUID();

    // Create a user interaction
    await db.insert(userPropertyInteractionsTable)
      .values({
        id: interactionId,
        user_id: userId,
        property_id: propertyId,
        action: 'liked'
      })
      .execute();

    // Verify interaction exists
    const interactionsBefore = await db.select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.property_id, propertyId))
      .execute();
    expect(interactionsBefore).toHaveLength(1);

    // Delete property
    const input: GetPropertyInput = { property_id: propertyId };
    const result = await deleteProperty(input);

    expect(result).toBe(true);

    // Verify interaction is cascade deleted
    const interactionsAfter = await db.select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.property_id, propertyId))
      .execute();
    expect(interactionsAfter).toHaveLength(0);
  });

  it('should cascade delete user favorites', async () => {
    const propertyId = await createTestProperty();
    const userId = await createTestUser();
    const favoriteId = randomUUID();

    // Create a user favorite
    await db.insert(userFavoritesTable)
      .values({
        id: favoriteId,
        user_id: userId,
        property_id: propertyId
      })
      .execute();

    // Verify favorite exists
    const favoritesBefore = await db.select()
      .from(userFavoritesTable)
      .where(eq(userFavoritesTable.property_id, propertyId))
      .execute();
    expect(favoritesBefore).toHaveLength(1);

    // Delete property
    const input: GetPropertyInput = { property_id: propertyId };
    const result = await deleteProperty(input);

    expect(result).toBe(true);

    // Verify favorite is cascade deleted
    const favoritesAfter = await db.select()
      .from(userFavoritesTable)
      .where(eq(userFavoritesTable.property_id, propertyId))
      .execute();
    expect(favoritesAfter).toHaveLength(0);
  });

  it('should cascade delete property inquiries', async () => {
    const propertyId = await createTestProperty();
    const userId = await createTestUser();
    const inquiryId = randomUUID();

    // Create a property inquiry
    await db.insert(propertyInquiriesTable)
      .values({
        id: inquiryId,
        property_id: propertyId,
        user_id: userId,
        user_name: 'Test User',
        user_email: 'test@example.com',
        user_phone: '+1234567890',
        message: 'I am interested in this property',
        status: 'pending'
      })
      .execute();

    // Verify inquiry exists
    const inquiriesBefore = await db.select()
      .from(propertyInquiriesTable)
      .where(eq(propertyInquiriesTable.property_id, propertyId))
      .execute();
    expect(inquiriesBefore).toHaveLength(1);

    // Delete property
    const input: GetPropertyInput = { property_id: propertyId };
    const result = await deleteProperty(input);

    expect(result).toBe(true);

    // Verify inquiry is cascade deleted
    const inquiriesAfter = await db.select()
      .from(propertyInquiriesTable)
      .where(eq(propertyInquiriesTable.property_id, propertyId))
      .execute();
    expect(inquiriesAfter).toHaveLength(0);
  });

  it('should handle deletion of property with multiple related records', async () => {
    const propertyId = await createTestProperty();
    const userId1 = await createTestUser();
    const userId2 = await createTestUser();

    // Create multiple related records
    await db.insert(propertyImagesTable)
      .values([
        {
          id: randomUUID(),
          property_id: propertyId,
          image_url: 'https://example.com/image1.jpg',
          is_cover: true,
          sort_order: 1
        },
        {
          id: randomUUID(),
          property_id: propertyId,
          image_url: 'https://example.com/image2.jpg',
          is_cover: false,
          sort_order: 2
        }
      ])
      .execute();

    await db.insert(userPropertyInteractionsTable)
      .values([
        {
          id: randomUUID(),
          user_id: userId1,
          property_id: propertyId,
          action: 'liked'
        },
        {
          id: randomUUID(),
          user_id: userId2,
          property_id: propertyId,
          action: 'skipped'
        }
      ])
      .execute();

    await db.insert(userFavoritesTable)
      .values({
        id: randomUUID(),
        user_id: userId1,
        property_id: propertyId
      })
      .execute();

    // Delete property
    const input: GetPropertyInput = { property_id: propertyId };
    const result = await deleteProperty(input);

    expect(result).toBe(true);

    // Verify all related records are deleted
    const imagesAfter = await db.select()
      .from(propertyImagesTable)
      .where(eq(propertyImagesTable.property_id, propertyId))
      .execute();
    expect(imagesAfter).toHaveLength(0);

    const interactionsAfter = await db.select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.property_id, propertyId))
      .execute();
    expect(interactionsAfter).toHaveLength(0);

    const favoritesAfter = await db.select()
      .from(userFavoritesTable)
      .where(eq(userFavoritesTable.property_id, propertyId))
      .execute();
    expect(favoritesAfter).toHaveLength(0);
  });

  it('should verify property existence before deletion', async () => {
    const propertyId = await createTestProperty();
    
    // Verify property exists
    const propertiesBefore = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, propertyId))
      .execute();
    expect(propertiesBefore).toHaveLength(1);

    // Delete property
    const input: GetPropertyInput = { property_id: propertyId };
    const result = await deleteProperty(input);

    expect(result).toBe(true);

    // Verify property no longer exists
    const propertiesAfter = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, propertyId))
      .execute();
    expect(propertiesAfter).toHaveLength(0);
  });
});