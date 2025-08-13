import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, propertiesTable, userPropertyInteractionsTable } from '../db/schema';
import { type PropertySearchFilters } from '../schema';
import { getPropertiesForSwipe } from '../handlers/get_properties_for_swipe';
import { eq } from 'drizzle-orm';

describe('getPropertiesForSwipe', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Test data setup
  const testUser = {
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    profile_picture_url: null,
    auth_provider: 'email' as const,
    auth_provider_id: 'auth-123'
  };

  const testProperties = [
    {
      id: 'prop-1',
      title: 'Modern Apartment',
      description: 'Beautiful modern apartment in downtown',
      price: '1500.00',
      location: '123 Main St',
      city: 'New York',
      country: 'USA',
      latitude: '40.7128',
      longitude: '-74.0060',
      property_type: 'apartment' as const,
      bedrooms: 2,
      bathrooms: 2,
      area_sqft: '1000.00',
      amenities: ['gym', 'pool', 'parking'],
      owner_name: 'John Doe',
      owner_email: 'john@example.com',
      owner_phone: '+1234567890',
      is_active: true
    },
    {
      id: 'prop-2',
      title: 'Luxury House',
      description: 'Spacious luxury house with garden',
      price: '3500.00',
      location: '456 Oak Ave',
      city: 'Los Angeles',
      country: 'USA',
      latitude: '34.0522',
      longitude: '-118.2437',
      property_type: 'house' as const,
      bedrooms: 4,
      bathrooms: 3,
      area_sqft: '2500.00',
      amenities: ['garden', 'garage', 'fireplace'],
      owner_name: 'Jane Smith',
      owner_email: 'jane@example.com',
      owner_phone: '+1987654321',
      is_active: true
    },
    {
      id: 'prop-3',
      title: 'Studio Condo',
      description: 'Compact studio in city center',
      price: '800.00',
      location: '789 Pine St',
      city: 'Chicago',
      country: 'USA',
      latitude: '41.8781',
      longitude: '-87.6298',
      property_type: 'studio' as const,
      bedrooms: 0,
      bathrooms: 1,
      area_sqft: '400.00',
      amenities: ['concierge', 'gym'],
      owner_name: 'Bob Wilson',
      owner_email: 'bob@example.com',
      owner_phone: null,
      is_active: true
    },
    {
      id: 'prop-4',
      title: 'Inactive Property',
      description: 'This property is not active',
      price: '2000.00',
      location: '321 Elm St',
      city: 'Miami',
      country: 'USA',
      latitude: null,
      longitude: null,
      property_type: 'condo' as const,
      bedrooms: 3,
      bathrooms: 2,
      area_sqft: null,
      amenities: ['pool'],
      owner_name: 'Alice Brown',
      owner_email: 'alice@example.com',
      owner_phone: null,
      is_active: false
    }
  ];

  const createTestData = async () => {
    // Create user
    await db.insert(usersTable).values(testUser).execute();

    // Create properties
    await db.insert(propertiesTable).values(testProperties).execute();
  };

  it('should return all active properties when no filters applied', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(3); // Only active properties
    expect(result.every(p => p.is_active)).toBe(true);
    
    // Check numeric conversions
    result.forEach(property => {
      expect(typeof property.price).toBe('number');
      if (property.latitude) expect(typeof property.latitude).toBe('number');
      if (property.longitude) expect(typeof property.longitude).toBe('number');
      if (property.area_sqft) expect(typeof property.area_sqft).toBe('number');
      expect(Array.isArray(property.amenities)).toBe(true);
    });
  });

  it('should filter by price range', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      min_price: 1000,
      max_price: 2000
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Modern Apartment');
    expect(result[0].price).toBe(1500);
  });

  it('should filter by locations', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      locations: ['New York', 'Chicago']
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(2);
    expect(result.map(p => p.city).sort()).toEqual(['Chicago', 'New York']);
  });

  it('should filter by property types', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      property_types: ['house', 'studio']
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(2);
    expect(result.map(p => p.property_type).sort()).toEqual(['house', 'studio']);
  });

  it('should filter by bedroom range', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      min_bedrooms: 1,
      max_bedrooms: 3
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(1);
    expect(result[0].bedrooms).toBe(2);
    expect(result[0].title).toBe('Modern Apartment');
  });

  it('should filter by amenities', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      amenities: ['gym']
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(2);
    result.forEach(property => {
      expect(property.amenities).toContain('gym');
    });
  });

  it('should exclude properties user has interacted with', async () => {
    await createTestData();

    // Create interaction for user with prop-1
    await db.insert(userPropertyInteractionsTable).values({
      id: 'interaction-1',
      user_id: testUser.id,
      property_id: 'prop-1',
      action: 'liked'
    }).execute();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      exclude_interacted: true
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(2);
    expect(result.every(p => p.id !== 'prop-1')).toBe(true);
  });

  it('should include interacted properties when exclude_interacted is false', async () => {
    await createTestData();

    // Create interaction for user with prop-1
    await db.insert(userPropertyInteractionsTable).values({
      id: 'interaction-1',
      user_id: testUser.id,
      property_id: 'prop-1',
      action: 'skipped'
    }).execute();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      exclude_interacted: false
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(3);
    expect(result.some(p => p.id === 'prop-1')).toBe(true);
  });

  it('should apply multiple filters simultaneously', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      min_price: 500,
      max_price: 2000,
      locations: ['New York', 'Chicago'],
      property_types: ['apartment', 'studio'],
      min_bedrooms: 0,
      max_bedrooms: 2,
      amenities: ['gym']
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(2);
    
    result.forEach(property => {
      expect(property.price).toBeGreaterThanOrEqual(500);
      expect(property.price).toBeLessThanOrEqual(2000);
      expect(['New York', 'Chicago']).toContain(property.city);
      expect(['apartment', 'studio']).toContain(property.property_type);
      expect(property.bedrooms).toBeLessThanOrEqual(2);
      expect(property.amenities).toContain('gym');
    });
  });

  it('should handle null price filters correctly', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      min_price: null,
      max_price: null
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(3); // All active properties
  });

  it('should return empty array when no properties match filters', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: testUser.id,
      min_price: 10000 // No properties match this high price
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(0);
  });

  it('should handle user with no interactions', async () => {
    await createTestData();

    const filters: PropertySearchFilters = {
      user_id: 'non-existent-user',
      exclude_interacted: true
    };

    const result = await getPropertiesForSwipe(filters);

    expect(result).toHaveLength(3); // All active properties since no interactions exist
  });

  it('should verify properties are saved correctly in database', async () => {
    await createTestData();

    const savedProperties = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, 'prop-1'))
      .execute();

    expect(savedProperties).toHaveLength(1);
    expect(savedProperties[0].title).toBe('Modern Apartment');
    expect(savedProperties[0].price).toBe('1500.00'); // Stored as string in DB
    expect(savedProperties[0].amenities).toEqual(['gym', 'pool', 'parking']);
  });
});