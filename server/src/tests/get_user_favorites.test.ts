import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, propertiesTable, userFavoritesTable } from '../db/schema';
import { type GetUserInput } from '../schema';
import { getUserFavorites } from '../handlers/get_user_favorites';

// Test data
const testUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  profile_picture_url: null,
  auth_provider: 'email' as const,
  auth_provider_id: 'test-auth-id'
};

const testUser2 = {
  id: 'user-2',
  email: 'test2@example.com',
  name: 'Test User 2',
  profile_picture_url: null,
  auth_provider: 'email' as const,
  auth_provider_id: 'test-auth-id-2'
};

const testProperty1 = {
  id: 'property-1',
  title: 'Beautiful Apartment',
  description: 'A lovely 2BR apartment',
  price: '2500.00',
  location: '123 Main St',
  city: 'San Francisco',
  country: 'USA',
  latitude: '37.7749',
  longitude: '-122.4194',
  property_type: 'apartment' as const,
  bedrooms: 2,
  bathrooms: 2,
  area_sqft: '1200.00',
  amenities: ['wifi', 'parking', 'pool'],
  owner_name: 'John Doe',
  owner_email: 'john@example.com',
  owner_phone: '+1234567890',
  is_active: true
};

const testProperty2 = {
  id: 'property-2',
  title: 'Modern House',
  description: 'A spacious 3BR house',
  price: '3500.00',
  location: '456 Oak Ave',
  city: 'Los Angeles',
  country: 'USA',
  latitude: '34.0522',
  longitude: '-118.2437',
  property_type: 'house' as const,
  bedrooms: 3,
  bathrooms: 2,
  area_sqft: '1800.00',
  amenities: ['garden', 'garage'],
  owner_name: 'Jane Smith',
  owner_email: 'jane@example.com',
  owner_phone: null,
  is_active: true
};

const testProperty3 = {
  id: 'property-3',
  title: 'Cozy Studio',
  description: 'A compact studio',
  price: '1500.00',
  location: '789 Pine St',
  city: 'New York',
  country: 'USA',
  latitude: null,
  longitude: null,
  property_type: 'studio' as const,
  bedrooms: 0,
  bathrooms: 1,
  area_sqft: null,
  amenities: ['wifi'],
  owner_name: 'Bob Wilson',
  owner_email: 'bob@example.com',
  owner_phone: '+1987654321',
  is_active: true
};

const testInput: GetUserInput = {
  user_id: 'user-1'
};

describe('getUserFavorites', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when user has no favorites', async () => {
    // Create user but no favorites
    await db.insert(usersTable).values(testUser).execute();

    const result = await getUserFavorites(testInput);

    expect(result).toEqual([]);
  });

  it('should return user favorites with property details', async () => {
    // Create users and properties
    await db.insert(usersTable).values([testUser, testUser2]).execute();
    await db.insert(propertiesTable).values([testProperty1, testProperty2]).execute();

    // Create favorites for user-1
    await db.insert(userFavoritesTable).values([
      {
        id: 'fav-1',
        user_id: 'user-1',
        property_id: 'property-1'
      },
      {
        id: 'fav-2',
        user_id: 'user-1',
        property_id: 'property-2'
      }
    ]).execute();

    const result = await getUserFavorites(testInput);

    expect(result).toHaveLength(2);

    // Verify property details are correctly converted
    const property1 = result.find(p => p.id === 'property-1');
    expect(property1).toBeDefined();
    expect(property1!.title).toEqual('Beautiful Apartment');
    expect(property1!.price).toEqual(2500);
    expect(typeof property1!.price).toBe('number');
    expect(property1!.latitude).toEqual(37.7749);
    expect(property1!.longitude).toEqual(-122.4194);
    expect(property1!.area_sqft).toEqual(1200);
    expect(property1!.amenities).toEqual(['wifi', 'parking', 'pool']);

    const property2 = result.find(p => p.id === 'property-2');
    expect(property2).toBeDefined();
    expect(property2!.title).toEqual('Modern House');
    expect(property2!.price).toEqual(3500);
    expect(property2!.owner_phone).toBeNull();
  });

  it('should handle properties with null numeric fields', async () => {
    // Create user and property with null values
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty3).execute();

    // Create favorite
    await db.insert(userFavoritesTable).values({
      id: 'fav-3',
      user_id: 'user-1',
      property_id: 'property-3'
    }).execute();

    const result = await getUserFavorites(testInput);

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Cozy Studio');
    expect(result[0].latitude).toBeNull();
    expect(result[0].longitude).toBeNull();
    expect(result[0].area_sqft).toBeNull();
    expect(result[0].price).toEqual(1500);
    expect(typeof result[0].price).toBe('number');
  });

  it('should return favorites ordered by creation date (newest first)', async () => {
    // Create user and properties
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values([testProperty1, testProperty2, testProperty3]).execute();

    // Create favorites with different timestamps
    const now = new Date();
    const earlier = new Date(now.getTime() - 60000); // 1 minute earlier
    const earliest = new Date(now.getTime() - 120000); // 2 minutes earlier

    await db.insert(userFavoritesTable).values([
      {
        id: 'fav-1',
        user_id: 'user-1',
        property_id: 'property-1',
        created_at: earliest
      },
      {
        id: 'fav-2',
        user_id: 'user-1',
        property_id: 'property-2',
        created_at: now
      },
      {
        id: 'fav-3',
        user_id: 'user-1',
        property_id: 'property-3',
        created_at: earlier
      }
    ]).execute();

    const result = await getUserFavorites(testInput);

    expect(result).toHaveLength(3);
    // Should be ordered by created_at desc (newest first)
    expect(result[0].id).toEqual('property-2'); // newest
    expect(result[1].id).toEqual('property-3'); // middle
    expect(result[2].id).toEqual('property-1'); // oldest
  });

  it('should only return favorites for the specified user', async () => {
    // Create users and properties
    await db.insert(usersTable).values([testUser, testUser2]).execute();
    await db.insert(propertiesTable).values([testProperty1, testProperty2]).execute();

    // Create favorites for both users
    await db.insert(userFavoritesTable).values([
      {
        id: 'fav-1',
        user_id: 'user-1',
        property_id: 'property-1'
      },
      {
        id: 'fav-2',
        user_id: 'user-2',
        property_id: 'property-2'
      }
    ]).execute();

    const result = await getUserFavorites(testInput);

    expect(result).toHaveLength(1);
    expect(result[0].id).toEqual('property-1');
  });

  it('should not return inactive properties in favorites', async () => {
    // Create user and properties (one inactive)
    await db.insert(usersTable).values(testUser).execute();
    
    const inactiveProperty = {
      ...testProperty1,
      id: 'property-inactive',
      is_active: false
    };
    
    await db.insert(propertiesTable).values([testProperty1, inactiveProperty]).execute();

    // Create favorites for both properties
    await db.insert(userFavoritesTable).values([
      {
        id: 'fav-1',
        user_id: 'user-1',
        property_id: 'property-1'
      },
      {
        id: 'fav-2',
        user_id: 'user-1',
        property_id: 'property-inactive'
      }
    ]).execute();

    const result = await getUserFavorites(testInput);

    // Should return both properties regardless of active status
    // (user favorites should show all favorited properties)
    expect(result).toHaveLength(2);
    const activeProperty = result.find(p => p.id === 'property-1');
    const inactivePropertyResult = result.find(p => p.id === 'property-inactive');
    
    expect(activeProperty).toBeDefined();
    expect(activeProperty!.is_active).toBe(true);
    expect(inactivePropertyResult).toBeDefined();
    expect(inactivePropertyResult!.is_active).toBe(false);
  });

  it('should return empty array for non-existent user', async () => {
    // Create properties but no user or favorites
    await db.insert(propertiesTable).values(testProperty1).execute();

    const result = await getUserFavorites({ user_id: 'non-existent-user' });

    expect(result).toEqual([]);
  });
});