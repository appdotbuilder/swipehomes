import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, userPreferencesTable } from '../db/schema';
import { type UpdateUserPreferencesInput } from '../schema';
import { updateUserPreferences } from '../handlers/update_user_preferences';
import { eq } from 'drizzle-orm';

// Test user data
const testUser = {
  id: 'user-123',
  email: 'test@example.com',
  name: 'Test User',
  profile_picture_url: null,
  auth_provider: 'email' as const,
  auth_provider_id: 'auth-123',
  created_at: new Date(),
  updated_at: new Date()
};

// Basic test input for creating new preferences
const createInput: UpdateUserPreferencesInput = {
  user_id: 'user-123',
  min_price: 1000,
  max_price: 5000,
  preferred_locations: ['Downtown', 'Midtown'],
  property_types: ['apartment', 'condo'],
  min_bedrooms: 1,
  max_bedrooms: 3,
  preferred_amenities: ['gym', 'pool', 'parking']
};

// Partial update input
const updateInput: UpdateUserPreferencesInput = {
  user_id: 'user-123',
  min_price: 1500,
  max_price: 4000,
  property_types: ['house', 'villa']
};

describe('updateUserPreferences', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create new user preferences when none exist', async () => {
    // First create the test user
    await db.insert(usersTable).values(testUser).execute();

    const result = await updateUserPreferences(createInput);

    // Verify basic fields
    expect(result.user_id).toEqual('user-123');
    expect(result.min_price).toEqual(1000);
    expect(result.max_price).toEqual(5000);
    expect(result.preferred_locations).toEqual(['Downtown', 'Midtown']);
    expect(result.property_types).toEqual(['apartment', 'condo']);
    expect(result.min_bedrooms).toEqual(1);
    expect(result.max_bedrooms).toEqual(3);
    expect(result.preferred_amenities).toEqual(['gym', 'pool', 'parking']);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify numeric types
    expect(typeof result.min_price).toBe('number');
    expect(typeof result.max_price).toBe('number');
  });

  it('should save new preferences to database correctly', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    const result = await updateUserPreferences(createInput);

    // Query database to verify storage
    const dbPreferences = await db.select()
      .from(userPreferencesTable)
      .where(eq(userPreferencesTable.id, result.id))
      .execute();

    expect(dbPreferences).toHaveLength(1);
    const stored = dbPreferences[0];
    expect(stored.user_id).toEqual('user-123');
    expect(parseFloat(stored.min_price!)).toEqual(1000);
    expect(parseFloat(stored.max_price!)).toEqual(5000);
    expect(stored.preferred_locations).toEqual(['Downtown', 'Midtown']);
    expect(stored.property_types).toEqual(['apartment', 'condo']);
    expect(stored.min_bedrooms).toEqual(1);
    expect(stored.max_bedrooms).toEqual(3);
    expect(stored.preferred_amenities).toEqual(['gym', 'pool', 'parking']);
  });

  it('should update existing preferences', async () => {
    // Create test user and initial preferences
    await db.insert(usersTable).values(testUser).execute();
    await updateUserPreferences(createInput);

    const result = await updateUserPreferences(updateInput);

    // Should update only specified fields
    expect(result.user_id).toEqual('user-123');
    expect(result.min_price).toEqual(1500); // Updated
    expect(result.max_price).toEqual(4000); // Updated
    expect(result.property_types).toEqual(['house', 'villa']); // Updated
    
    // Should keep unchanged fields
    expect(result.preferred_locations).toEqual(['Downtown', 'Midtown']);
    expect(result.min_bedrooms).toEqual(1);
    expect(result.max_bedrooms).toEqual(3);
    expect(result.preferred_amenities).toEqual(['gym', 'pool', 'parking']);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should handle null/undefined values correctly', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    const nullInput: UpdateUserPreferencesInput = {
      user_id: 'user-123',
      min_price: null,
      max_price: null,
      preferred_locations: null,
      property_types: null,
      min_bedrooms: null,
      max_bedrooms: null,
      preferred_amenities: null
    };

    const result = await updateUserPreferences(nullInput);

    expect(result.min_price).toBeNull();
    expect(result.max_price).toBeNull();
    expect(result.preferred_locations).toBeNull();
    expect(result.property_types).toBeNull();
    expect(result.min_bedrooms).toBeNull();
    expect(result.max_bedrooms).toBeNull();
    expect(result.preferred_amenities).toBeNull();
  });

  it('should handle partial updates without overwriting unspecified fields', async () => {
    // Create test user and initial preferences
    await db.insert(usersTable).values(testUser).execute();
    await updateUserPreferences(createInput);

    // Update only price range
    const partialUpdate: UpdateUserPreferencesInput = {
      user_id: 'user-123',
      min_price: 2000,
      max_price: 6000
    };

    const result = await updateUserPreferences(partialUpdate);

    // Price should be updated
    expect(result.min_price).toEqual(2000);
    expect(result.max_price).toEqual(6000);

    // Other fields should remain unchanged
    expect(result.preferred_locations).toEqual(['Downtown', 'Midtown']);
    expect(result.property_types).toEqual(['apartment', 'condo']);
    expect(result.min_bedrooms).toEqual(1);
    expect(result.max_bedrooms).toEqual(3);
    expect(result.preferred_amenities).toEqual(['gym', 'pool', 'parking']);
  });

  it('should update arrays correctly', async () => {
    // Create test user and initial preferences
    await db.insert(usersTable).values(testUser).execute();
    await updateUserPreferences(createInput);

    // Update arrays
    const arrayUpdate: UpdateUserPreferencesInput = {
      user_id: 'user-123',
      preferred_locations: ['Uptown', 'Westside', 'Eastside'],
      preferred_amenities: ['elevator', 'balcony']
    };

    const result = await updateUserPreferences(arrayUpdate);

    expect(result.preferred_locations).toEqual(['Uptown', 'Westside', 'Eastside']);
    expect(result.preferred_amenities).toEqual(['elevator', 'balcony']);
    
    // Other fields should remain unchanged
    expect(result.min_price).toEqual(1000);
    expect(result.max_price).toEqual(5000);
    expect(result.property_types).toEqual(['apartment', 'condo']);
  });

  it('should handle empty arrays', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    const emptyArrayInput: UpdateUserPreferencesInput = {
      user_id: 'user-123',
      preferred_locations: [],
      property_types: [],
      preferred_amenities: []
    };

    const result = await updateUserPreferences(emptyArrayInput);

    expect(result.preferred_locations).toEqual([]);
    expect(result.property_types).toEqual([]);
    expect(result.preferred_amenities).toEqual([]);
  });

  it('should maintain correct timestamps for create vs update operations', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    // Create preferences
    const createResult = await updateUserPreferences(createInput);
    const createTime = createResult.created_at;
    const initialUpdateTime = createResult.updated_at;

    // Wait a moment then update
    await new Promise(resolve => setTimeout(resolve, 10));

    const updateResult = await updateUserPreferences(updateInput);

    // Should maintain the same creation time but update the updated_at timestamp
    expect(updateResult.created_at).toEqual(createTime);
    expect(updateResult.updated_at.getTime()).toBeGreaterThan(initialUpdateTime.getTime());
  });

  it('should verify there is only one preference record per user', async () => {
    // Create test user
    await db.insert(usersTable).values(testUser).execute();

    // Create initial preferences
    await updateUserPreferences(createInput);

    // Update preferences
    await updateUserPreferences(updateInput);

    // Verify only one record exists
    const allPreferences = await db.select()
      .from(userPreferencesTable)
      .where(eq(userPreferencesTable.user_id, 'user-123'))
      .execute();

    expect(allPreferences).toHaveLength(1);
  });
});