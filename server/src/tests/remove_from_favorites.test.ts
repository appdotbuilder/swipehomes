import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, propertiesTable, userFavoritesTable } from '../db/schema';
import { type UserPropertyInteractionInput } from '../schema';
import { removeFromFavorites } from '../handlers/remove_from_favorites';
import { eq, and } from 'drizzle-orm';

// Test data
const testUser = {
  id: 'user-123',
  email: 'test@example.com',
  name: 'Test User',
  profile_picture_url: null,
  auth_provider: 'email' as const,
  auth_provider_id: 'test-auth-123'
};

const testProperty = {
  id: 'property-123',
  title: 'Test Property',
  description: 'A beautiful test property',
  price: '1000.00',
  location: '123 Test St',
  city: 'Test City',
  country: 'Test Country',
  latitude: null,
  longitude: null,
  property_type: 'apartment' as const,
  bedrooms: 2,
  bathrooms: 1,
  area_sqft: null,
  amenities: ['wifi', 'parking'],
  owner_name: 'Property Owner',
  owner_email: 'owner@example.com',
  owner_phone: null,
  is_active: true
};

const testFavorite = {
  id: 'favorite-123',
  user_id: 'user-123',
  property_id: 'property-123'
};

const testInput: UserPropertyInteractionInput = {
  user_id: 'user-123',
  property_id: 'property-123',
  action: 'liked'
};

describe('removeFromFavorites', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should remove property from favorites successfully', async () => {
    // Create prerequisite data
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty).execute();
    await db.insert(userFavoritesTable).values(testFavorite).execute();

    // Verify favorite exists before removal
    const favoritesBefore = await db.select()
      .from(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, testInput.user_id),
        eq(userFavoritesTable.property_id, testInput.property_id)
      ))
      .execute();

    expect(favoritesBefore).toHaveLength(1);

    // Remove from favorites
    const result = await removeFromFavorites(testInput);

    expect(result).toBe(true);

    // Verify favorite was removed
    const favoritesAfter = await db.select()
      .from(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, testInput.user_id),
        eq(userFavoritesTable.property_id, testInput.property_id)
      ))
      .execute();

    expect(favoritesAfter).toHaveLength(0);
  });

  it('should return false when favorite does not exist', async () => {
    // Create prerequisite data but no favorite
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty).execute();

    // Try to remove non-existent favorite
    const result = await removeFromFavorites(testInput);

    expect(result).toBe(false);

    // Verify no favorites exist
    const favorites = await db.select()
      .from(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, testInput.user_id),
        eq(userFavoritesTable.property_id, testInput.property_id)
      ))
      .execute();

    expect(favorites).toHaveLength(0);
  });

  it('should throw error when user does not exist', async () => {
    // Create only property, no user
    await db.insert(propertiesTable).values(testProperty).execute();

    await expect(removeFromFavorites(testInput))
      .rejects.toThrow(/user with id user-123 not found/i);
  });

  it('should throw error when property does not exist', async () => {
    // Create only user, no property
    await db.insert(usersTable).values(testUser).execute();

    await expect(removeFromFavorites(testInput))
      .rejects.toThrow(/property with id property-123 not found/i);
  });

  it('should only remove the specific user-property favorite', async () => {
    // Create multiple users and properties
    const secondUser = {
      ...testUser,
      id: 'user-456',
      email: 'user2@example.com',
      auth_provider_id: 'test-auth-456'
    };

    const secondProperty = {
      ...testProperty,
      id: 'property-456',
      title: 'Second Property'
    };

    await db.insert(usersTable).values([testUser, secondUser]).execute();
    await db.insert(propertiesTable).values([testProperty, secondProperty]).execute();

    // Create multiple favorites
    const multipleFavorites = [
      { id: 'favorite-1', user_id: 'user-123', property_id: 'property-123' },
      { id: 'favorite-2', user_id: 'user-123', property_id: 'property-456' },
      { id: 'favorite-3', user_id: 'user-456', property_id: 'property-123' },
      { id: 'favorite-4', user_id: 'user-456', property_id: 'property-456' }
    ];

    await db.insert(userFavoritesTable).values(multipleFavorites).execute();

    // Remove specific favorite
    const result = await removeFromFavorites(testInput);

    expect(result).toBe(true);

    // Verify only the specific favorite was removed
    const remainingFavorites = await db.select()
      .from(userFavoritesTable)
      .execute();

    expect(remainingFavorites).toHaveLength(3);

    // Verify the specific favorite is gone
    const targetFavorite = remainingFavorites.find(f => 
      f.user_id === 'user-123' && f.property_id === 'property-123'
    );
    expect(targetFavorite).toBeUndefined();

    // Verify other favorites remain
    const otherFavorites = remainingFavorites.filter(f => 
      !(f.user_id === 'user-123' && f.property_id === 'property-123')
    );
    expect(otherFavorites).toHaveLength(3);
  });

  it('should handle different action types in input', async () => {
    // Create prerequisite data
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty).execute();
    await db.insert(userFavoritesTable).values(testFavorite).execute();

    // Test with 'skipped' action (should still work as action is not used in logic)
    const inputWithSkipped: UserPropertyInteractionInput = {
      ...testInput,
      action: 'skipped'
    };

    const result = await removeFromFavorites(inputWithSkipped);

    expect(result).toBe(true);

    // Verify favorite was removed
    const favorites = await db.select()
      .from(userFavoritesTable)
      .where(and(
        eq(userFavoritesTable.user_id, testInput.user_id),
        eq(userFavoritesTable.property_id, testInput.property_id)
      ))
      .execute();

    expect(favorites).toHaveLength(0);
  });
});