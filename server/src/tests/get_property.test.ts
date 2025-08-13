import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type GetPropertyInput } from '../schema';
import { getProperty } from '../handlers/get_property';
// Test property data
const testPropertyId = 'test-property-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
const testProperty = {
  id: testPropertyId,
  title: 'Beautiful Apartment',
  description: 'A lovely apartment in the city center',
  price: '1500.00', // Stored as string in DB
  location: '123 Main St',
  city: 'New York',
  country: 'USA',
  latitude: '40.7128', // Stored as string in DB
  longitude: '-74.0060', // Stored as string in DB
  property_type: 'apartment' as const,
  bedrooms: 2,
  bathrooms: 1,
  area_sqft: '800.50', // Stored as string in DB
  amenities: ['wifi', 'parking', 'gym'], // JSON array
  owner_name: 'John Doe',
  owner_email: 'john@example.com',
  owner_phone: '+1234567890',
  is_active: true
};

const testInput: GetPropertyInput = {
  property_id: testPropertyId
};

describe('getProperty', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return property with correct data types', async () => {
    // Create test property
    await db.insert(propertiesTable)
      .values(testProperty)
      .execute();

    const result = await getProperty(testInput);

    expect(result).toBeDefined();
    expect(result?.id).toEqual(testPropertyId);
    expect(result?.title).toEqual('Beautiful Apartment');
    expect(result?.description).toEqual(testProperty.description);
    
    // Verify numeric conversions
    expect(typeof result?.price).toBe('number');
    expect(result?.price).toEqual(1500.00);
    
    expect(typeof result?.latitude).toBe('number');
    expect(result?.latitude).toEqual(40.7128);
    
    expect(typeof result?.longitude).toBe('number');
    expect(result?.longitude).toEqual(-74.0060);
    
    expect(typeof result?.area_sqft).toBe('number');
    expect(result?.area_sqft).toEqual(800.50);

    // Verify other fields
    expect(result?.location).toEqual('123 Main St');
    expect(result?.city).toEqual('New York');
    expect(result?.country).toEqual('USA');
    expect(result?.property_type).toEqual('apartment');
    expect(result?.bedrooms).toEqual(2);
    expect(result?.bathrooms).toEqual(1);
    expect(result?.owner_name).toEqual('John Doe');
    expect(result?.owner_email).toEqual('john@example.com');
    expect(result?.owner_phone).toEqual('+1234567890');
    expect(result?.is_active).toBe(true);
    
    // Verify amenities array
    expect(Array.isArray(result?.amenities)).toBe(true);
    expect(result?.amenities).toEqual(['wifi', 'parking', 'gym']);
    
    // Verify timestamps
    expect(result?.created_at).toBeInstanceOf(Date);
    expect(result?.updated_at).toBeInstanceOf(Date);
  });

  it('should handle null numeric fields correctly', async () => {
    const propertyWithNulls = {
      ...testProperty,
      id: 'test-property-nulls-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      latitude: null,
      longitude: null,
      area_sqft: null,
      owner_phone: null
    };

    await db.insert(propertiesTable)
      .values(propertyWithNulls)
      .execute();

    const result = await getProperty({ property_id: propertyWithNulls.id });

    expect(result).toBeDefined();
    expect(result?.latitude).toBeNull();
    expect(result?.longitude).toBeNull();
    expect(result?.area_sqft).toBeNull();
    expect(result?.owner_phone).toBeNull();
    
    // Other numeric fields should still be converted
    expect(typeof result?.price).toBe('number');
    expect(result?.price).toEqual(1500.00);
  });

  it('should return null for non-existent property', async () => {
    const nonExistentId = 'non-existent-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    const result = await getProperty({ property_id: nonExistentId });

    expect(result).toBeNull();
  });

  it('should handle empty amenities array', async () => {
    const propertyWithEmptyAmenities = {
      ...testProperty,
      id: 'test-property-empty-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      amenities: []
    };

    await db.insert(propertiesTable)
      .values(propertyWithEmptyAmenities)
      .execute();

    const result = await getProperty({ property_id: propertyWithEmptyAmenities.id });

    expect(result).toBeDefined();
    expect(Array.isArray(result?.amenities)).toBe(true);
    expect(result?.amenities).toEqual([]);
  });

  it('should handle inactive properties', async () => {
    const inactiveProperty = {
      ...testProperty,
      id: 'test-property-inactive-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      is_active: false
    };

    await db.insert(propertiesTable)
      .values(inactiveProperty)
      .execute();

    const result = await getProperty({ property_id: inactiveProperty.id });

    expect(result).toBeDefined();
    expect(result?.is_active).toBe(false);
    // Should still return inactive properties - filtering is up to the caller
  });

  it('should handle different property types', async () => {
    const houseProperty = {
      ...testProperty,
      id: 'test-property-house-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      title: 'Modern House',
      property_type: 'house' as const,
      bedrooms: 4,
      bathrooms: 3
    };

    await db.insert(propertiesTable)
      .values(houseProperty)
      .execute();

    const result = await getProperty({ property_id: houseProperty.id });

    expect(result).toBeDefined();
    expect(result?.property_type).toEqual('house');
    expect(result?.bedrooms).toEqual(4);
    expect(result?.bathrooms).toEqual(3);
  });
});