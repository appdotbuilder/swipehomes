import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type CreatePropertyInput } from '../schema';
import { createProperty } from '../handlers/create_property';
import { eq } from 'drizzle-orm';

// Simple test input with all required fields
const testInput: CreatePropertyInput = {
  title: 'Beautiful Downtown Apartment',
  description: 'A stunning apartment in the heart of the city with modern amenities and great views.',
  price: 2500.99,
  location: '123 Main Street',
  city: 'San Francisco',
  country: 'USA',
  latitude: 37.7749,
  longitude: -122.4194,
  property_type: 'apartment',
  bedrooms: 2,
  bathrooms: 1,
  area_sqft: 850.5,
  amenities: ['wifi', 'gym', 'parking', 'balcony'],
  owner_name: 'John Doe',
  owner_email: 'john.doe@example.com',
  owner_phone: '+1-555-0123'
};

// Minimal test input with only required fields
const minimalInput: CreatePropertyInput = {
  title: 'Cozy Studio',
  description: 'Small but comfortable studio apartment.',
  price: 1200,
  location: '456 Oak Avenue',
  city: 'Los Angeles',
  country: 'USA',
  property_type: 'studio',
  bedrooms: 0,
  bathrooms: 1,
  amenities: [],
  owner_name: 'Jane Smith',
  owner_email: 'jane.smith@example.com'
};

describe('createProperty', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a property with all fields', async () => {
    const result = await createProperty(testInput);

    // Basic field validation
    expect(result.title).toEqual('Beautiful Downtown Apartment');
    expect(result.description).toEqual(testInput.description);
    expect(result.price).toEqual(2500.99);
    expect(typeof result.price).toEqual('number');
    expect(result.location).toEqual('123 Main Street');
    expect(result.city).toEqual('San Francisco');
    expect(result.country).toEqual('USA');
    expect(result.latitude).toEqual(37.7749);
    expect(typeof result.latitude).toEqual('number');
    expect(result.longitude).toEqual(-122.4194);
    expect(typeof result.longitude).toEqual('number');
    expect(result.property_type).toEqual('apartment');
    expect(result.bedrooms).toEqual(2);
    expect(result.bathrooms).toEqual(1);
    expect(result.area_sqft).toEqual(850.5);
    expect(typeof result.area_sqft).toEqual('number');
    expect(result.amenities).toEqual(['wifi', 'gym', 'parking', 'balcony']);
    expect(result.owner_name).toEqual('John Doe');
    expect(result.owner_email).toEqual('john.doe@example.com');
    expect(result.owner_phone).toEqual('+1-555-0123');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(typeof result.id).toEqual('string');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a property with minimal fields', async () => {
    const result = await createProperty(minimalInput);

    expect(result.title).toEqual('Cozy Studio');
    expect(result.price).toEqual(1200);
    expect(typeof result.price).toEqual('number');
    expect(result.city).toEqual('Los Angeles');
    expect(result.property_type).toEqual('studio');
    expect(result.bedrooms).toEqual(0);
    expect(result.bathrooms).toEqual(1);
    expect(result.latitude).toBeNull();
    expect(result.longitude).toBeNull();
    expect(result.area_sqft).toBeNull();
    expect(result.amenities).toEqual([]);
    expect(result.owner_phone).toBeNull();
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
  });

  it('should save property to database', async () => {
    const result = await createProperty(testInput);

    // Query using proper drizzle syntax
    const properties = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, result.id))
      .execute();

    expect(properties).toHaveLength(1);
    const dbProperty = properties[0];
    expect(dbProperty.title).toEqual('Beautiful Downtown Apartment');
    expect(dbProperty.description).toEqual(testInput.description);
    expect(parseFloat(dbProperty.price)).toEqual(2500.99);
    expect(dbProperty.city).toEqual('San Francisco');
    expect(dbProperty.country).toEqual('USA');
    expect(parseFloat(dbProperty.latitude!)).toEqual(37.7749);
    expect(parseFloat(dbProperty.longitude!)).toEqual(-122.4194);
    expect(dbProperty.property_type).toEqual('apartment');
    expect(dbProperty.bedrooms).toEqual(2);
    expect(dbProperty.bathrooms).toEqual(1);
    expect(parseFloat(dbProperty.area_sqft!)).toEqual(850.5);
    expect(dbProperty.amenities).toEqual(['wifi', 'gym', 'parking', 'balcony']);
    expect(dbProperty.owner_name).toEqual('John Doe');
    expect(dbProperty.owner_email).toEqual('john.doe@example.com');
    expect(dbProperty.owner_phone).toEqual('+1-555-0123');
    expect(dbProperty.is_active).toEqual(true);
    expect(dbProperty.created_at).toBeInstanceOf(Date);
    expect(dbProperty.updated_at).toBeInstanceOf(Date);
  });

  it('should handle different property types', async () => {
    const houseInput: CreatePropertyInput = {
      ...testInput,
      title: 'Family House',
      property_type: 'house',
      bedrooms: 4,
      bathrooms: 3
    };

    const result = await createProperty(houseInput);

    expect(result.property_type).toEqual('house');
    expect(result.bedrooms).toEqual(4);
    expect(result.bathrooms).toEqual(3);
    expect(result.title).toEqual('Family House');
  });

  it('should handle zero bedrooms for studio', async () => {
    const studioInput: CreatePropertyInput = {
      ...testInput,
      title: 'Modern Studio',
      property_type: 'studio',
      bedrooms: 0,
      bathrooms: 1
    };

    const result = await createProperty(studioInput);

    expect(result.property_type).toEqual('studio');
    expect(result.bedrooms).toEqual(0);
    expect(result.bathrooms).toEqual(1);
  });

  it('should handle empty amenities array', async () => {
    const noAmenitiesInput: CreatePropertyInput = {
      ...testInput,
      amenities: []
    };

    const result = await createProperty(noAmenitiesInput);

    expect(result.amenities).toEqual([]);
  });

  it('should handle large amenities array', async () => {
    const manyAmenities = [
      'wifi', 'gym', 'parking', 'balcony', 'pool', 'elevator', 
      'laundry', 'dishwasher', 'air_conditioning', 'heating',
      'pet_friendly', 'security', 'concierge'
    ];
    
    const manyAmenitiesInput: CreatePropertyInput = {
      ...testInput,
      amenities: manyAmenities
    };

    const result = await createProperty(manyAmenitiesInput);

    expect(result.amenities).toEqual(manyAmenities);
    expect(result.amenities).toHaveLength(13);
  });

  it('should create multiple properties with unique IDs', async () => {
    const result1 = await createProperty(testInput);
    const result2 = await createProperty(minimalInput);

    expect(result1.id).not.toEqual(result2.id);
    expect(typeof result1.id).toEqual('string');
    expect(typeof result2.id).toEqual('string');

    // Verify both are in database
    const properties = await db.select()
      .from(propertiesTable)
      .execute();

    expect(properties).toHaveLength(2);
    const ids = properties.map(p => p.id);
    expect(ids).toContain(result1.id);
    expect(ids).toContain(result2.id);
  });

  it('should handle decimal prices correctly', async () => {
    const decimalInput: CreatePropertyInput = {
      ...testInput,
      price: 1999.99
    };

    const result = await createProperty(decimalInput);

    expect(result.price).toEqual(1999.99);
    expect(typeof result.price).toEqual('number');

    // Verify in database
    const properties = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, result.id))
      .execute();

    expect(parseFloat(properties[0].price)).toEqual(1999.99);
  });

  it('should handle coordinates with precision', async () => {
    const preciseInput: CreatePropertyInput = {
      ...testInput,
      latitude: 40.7589, // NYC coordinates with 4 decimal places
      longitude: -73.9851
    };

    const result = await createProperty(preciseInput);

    expect(result.latitude).toEqual(40.7589);
    expect(result.longitude).toEqual(-73.9851);
    expect(typeof result.latitude).toEqual('number');
    expect(typeof result.longitude).toEqual('number');
  });
});