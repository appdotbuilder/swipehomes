import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, propertiesTable, userFavoritesTable } from '../db/schema';
import { type UserPropertyInteractionInput } from '../schema';
import { addToFavorites } from '../handlers/add_to_favorites';
import { eq, and } from 'drizzle-orm';
import { randomUUID } from 'crypto';

// Test data
const testUserId = randomUUID();
const testUser = {
  id: testUserId,
  email: 'test@example.com',
  name: 'Test User',
  profile_picture_url: null,
  auth_provider: 'email' as const,
  auth_provider_id: 'test-auth-id'
};

const testPropertyId = randomUUID();
const testProperty = {
  id: testPropertyId,
  title: 'Test Property',
  description: 'A beautiful test property',
  price: '500000.00',
  location: '123 Test St',
  city: 'Test City',
  country: 'Test Country',
  latitude: null,
  longitude: null,
  property_type: 'house' as const,
  bedrooms: 3,
  bathrooms: 2,
  area_sqft: '1500.00',
  amenities: ['parking', 'garden'],
  owner_name: 'Test Owner',
  owner_email: 'owner@example.com',
  owner_phone: '+1234567890',
  is_active: true
};

const validLikedInput: UserPropertyInteractionInput = {
  user_id: testUserId,
  property_id: testPropertyId,
  action: 'liked'
};

const validSkippedInput: UserPropertyInteractionInput = {
  user_id: testUserId,
  property_id: testPropertyId,
  action: 'skipped'
};

describe('addToFavorites', () => {
  beforeEach(async () => {
    await createDB();
    // Create test user and property
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty).execute();
  });

  afterEach(resetDB);

  it('should add a property to favorites when action is liked', async () => {
    const result = await addToFavorites(validLikedInput);

    // Validate returned favorite
    expect(result.user_id).toEqual(testUserId);
    expect(result.property_id).toEqual(testPropertyId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);

    // Verify favorite was saved to database
    const favorites = await db.select()
      .from(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, testUserId),
        eq(userFavoritesTable.property_id, testPropertyId)
      ))
      .execute();

    expect(favorites).toHaveLength(1);
    expect(favorites[0].user_id).toEqual(testUserId);
    expect(favorites[0].property_id).toEqual(testPropertyId);
    expect(favorites[0].created_at).toBeInstanceOf(Date);
  });

  it('should return existing favorite when already exists', async () => {
    // Add favorite first time
    const firstResult = await addToFavorites(validLikedInput);

    // Try to add the same favorite again
    const secondResult = await addToFavorites(validLikedInput);

    // Should return the existing favorite (same ID)
    expect(secondResult.id).toEqual(firstResult.id);
    expect(secondResult.user_id).toEqual(firstResult.user_id);
    expect(secondResult.property_id).toEqual(firstResult.property_id);

    // Verify only one favorite exists in database
    const favorites = await db.select()
      .from(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, testUserId),
        eq(userFavoritesTable.property_id, testPropertyId)
      ))
      .execute();

    expect(favorites).toHaveLength(1);
  });

  it('should throw error when action is not liked', async () => {
    await expect(addToFavorites(validSkippedInput)).rejects.toThrow(/only liked properties can be added to favorites/i);

    // Verify no favorite was created
    const favorites = await db.select()
      .from(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, testUserId),
        eq(userFavoritesTable.property_id, testPropertyId)
      ))
      .execute();

    expect(favorites).toHaveLength(0);
  });

  it('should throw error when user does not exist', async () => {
    const nonExistentUserId = randomUUID();
    const invalidInput: UserPropertyInteractionInput = {
      user_id: nonExistentUserId,
      property_id: testPropertyId,
      action: 'liked'
    };

    await expect(addToFavorites(invalidInput)).rejects.toThrow(/user not found/i);
  });

  it('should throw error when property does not exist', async () => {
    const nonExistentPropertyId = randomUUID();
    const invalidInput: UserPropertyInteractionInput = {
      user_id: testUserId,
      property_id: nonExistentPropertyId,
      action: 'liked'
    };

    await expect(addToFavorites(invalidInput)).rejects.toThrow(/property not found/i);
  });

  it('should handle multiple different properties for same user', async () => {
    // Create a second test property
    const secondPropertyId = randomUUID();
    const secondProperty = {
      ...testProperty,
      id: secondPropertyId,
      title: 'Second Test Property'
    };

    await db.insert(propertiesTable).values(secondProperty).execute();

    // Add both properties to favorites
    const firstInput: UserPropertyInteractionInput = {
      user_id: testUserId,
      property_id: testPropertyId,
      action: 'liked'
    };

    const secondInput: UserPropertyInteractionInput = {
      user_id: testUserId,
      property_id: secondPropertyId,
      action: 'liked'
    };

    const firstResult = await addToFavorites(firstInput);
    const secondResult = await addToFavorites(secondInput);

    // Both should be different favorites
    expect(firstResult.id).not.toEqual(secondResult.id);
    expect(firstResult.property_id).toEqual(testPropertyId);
    expect(secondResult.property_id).toEqual(secondPropertyId);

    // Verify both favorites exist in database
    const favorites = await db.select()
      .from(userFavoritesTable)
      .where(eq(userFavoritesTable.user_id, testUserId))
      .execute();

    expect(favorites).toHaveLength(2);
  });
});