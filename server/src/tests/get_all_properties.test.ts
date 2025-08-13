import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type CreatePropertyInput } from '../schema';
import { getAllProperties } from '../handlers/get_all_properties';
import { randomUUID } from 'crypto';

// Helper function to safely convert values for database insertion
const toDbString = (value: number | null): string | null => {
  if (value === null) return null;
  return value.toString();
};

const toDbValue = (value: string | null): string | null => {
  return value;
};

// Test property inputs - explicitly typed to avoid undefined
const testProperty1 = {
  title: 'Modern Apartment',
  description: 'A beautiful modern apartment in the city center',
  price: 1500.00,
  location: '123 Main St',
  city: 'New York',
  country: 'USA',
  latitude: 40.7128 as number,
  longitude: -74.0060 as number,
  property_type: 'apartment' as const,
  bedrooms: 2,
  bathrooms: 1,
  area_sqft: 800 as number,
  amenities: ['wifi', 'gym', 'parking'],
  owner_name: 'John Doe',
  owner_email: 'john@example.com',
  owner_phone: '+1234567890' as string
};

const testProperty2 = {
  title: 'Cozy House',
  description: 'A cozy family house with garden',
  price: 2500.50,
  location: '456 Oak Ave',
  city: 'Boston',
  country: 'USA',
  latitude: null as null,
  longitude: null as null,
  property_type: 'house' as const,
  bedrooms: 3,
  bathrooms: 2,
  area_sqft: null as null,
  amenities: ['garden', 'fireplace'],
  owner_name: 'Jane Smith',
  owner_email: 'jane@example.com',
  owner_phone: null as null
};

describe('getAllProperties', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no properties exist', async () => {
    const result = await getAllProperties();

    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should fetch all properties from database', async () => {
    // Insert test properties
    const property1Id = randomUUID();
    const property2Id = randomUUID();

    await db.insert(propertiesTable)
      .values([
        {
          id: property1Id,
          title: testProperty1.title,
          description: testProperty1.description,
          price: testProperty1.price.toString(),
          location: testProperty1.location,
          city: testProperty1.city,
          country: testProperty1.country,
          latitude: toDbString(testProperty1.latitude),
          longitude: toDbString(testProperty1.longitude),
          property_type: testProperty1.property_type,
          bedrooms: testProperty1.bedrooms,
          bathrooms: testProperty1.bathrooms,
          area_sqft: toDbString(testProperty1.area_sqft),
          amenities: testProperty1.amenities,
          owner_name: testProperty1.owner_name,
          owner_email: testProperty1.owner_email,
          owner_phone: toDbValue(testProperty1.owner_phone)
        },
        {
          id: property2Id,
          title: testProperty2.title,
          description: testProperty2.description,
          price: testProperty2.price.toString(),
          location: testProperty2.location,
          city: testProperty2.city,
          country: testProperty2.country,
          latitude: null,
          longitude: null,
          property_type: testProperty2.property_type,
          bedrooms: testProperty2.bedrooms,
          bathrooms: testProperty2.bathrooms,
          area_sqft: null,
          amenities: testProperty2.amenities,
          owner_name: testProperty2.owner_name,
          owner_email: testProperty2.owner_email,
          owner_phone: null
        }
      ])
      .execute();

    const result = await getAllProperties();

    expect(result).toHaveLength(2);
    expect(Array.isArray(result)).toBe(true);

    // Verify all properties are returned
    const propertyIds = result.map(p => p.id);
    expect(propertyIds).toContain(property1Id);
    expect(propertyIds).toContain(property2Id);
  });

  it('should return properties with correct data types and values', async () => {
    // Insert test property with all numeric fields
    const propertyId = randomUUID();
    await db.insert(propertiesTable)
      .values({
        id: propertyId,
        title: testProperty1.title,
        description: testProperty1.description,
        price: testProperty1.price.toString(),
        location: testProperty1.location,
        city: testProperty1.city,
        country: testProperty1.country,
        latitude: toDbString(testProperty1.latitude),
        longitude: toDbString(testProperty1.longitude),
        property_type: testProperty1.property_type,
        bedrooms: testProperty1.bedrooms,
        bathrooms: testProperty1.bathrooms,
        area_sqft: toDbString(testProperty1.area_sqft),
        amenities: testProperty1.amenities,
        owner_name: testProperty1.owner_name,
        owner_email: testProperty1.owner_email,
        owner_phone: toDbValue(testProperty1.owner_phone)
      })
      .execute();

    const result = await getAllProperties();

    expect(result).toHaveLength(1);
    const property = result[0];

    // Verify basic fields
    expect(property.id).toBe(propertyId);
    expect(property.title).toBe(testProperty1.title);
    expect(property.description).toBe(testProperty1.description);
    expect(property.location).toBe(testProperty1.location);
    expect(property.city).toBe(testProperty1.city);
    expect(property.country).toBe(testProperty1.country);
    expect(property.property_type).toBe(testProperty1.property_type);
    expect(property.bedrooms).toBe(testProperty1.bedrooms);
    expect(property.bathrooms).toBe(testProperty1.bathrooms);
    expect(property.amenities).toEqual(testProperty1.amenities);
    expect(property.owner_name).toBe(testProperty1.owner_name);
    expect(property.owner_email).toBe(testProperty1.owner_email);
    expect(property.owner_phone).toBe(testProperty1.owner_phone);
    expect(property.is_active).toBe(true);

    // Verify numeric type conversions
    expect(property.price).toBe(1500.00);
    expect(typeof property.price).toBe('number');
    expect(property.latitude).toBe(40.7128);
    expect(typeof property.latitude).toBe('number');
    expect(property.longitude).toBe(-74.0060);
    expect(typeof property.longitude).toBe('number');
    expect(property.area_sqft).toBe(800);
    expect(typeof property.area_sqft).toBe('number');

    // Verify timestamp fields
    expect(property.created_at).toBeInstanceOf(Date);
    expect(property.updated_at).toBeInstanceOf(Date);
  });

  it('should handle null numeric fields correctly', async () => {
    // Insert property with null numeric fields
    const propertyId = randomUUID();
    await db.insert(propertiesTable)
      .values({
        id: propertyId,
        title: testProperty2.title,
        description: testProperty2.description,
        price: testProperty2.price.toString(),
        location: testProperty2.location,
        city: testProperty2.city,
        country: testProperty2.country,
        latitude: null,
        longitude: null,
        property_type: testProperty2.property_type,
        bedrooms: testProperty2.bedrooms,
        bathrooms: testProperty2.bathrooms,
        area_sqft: null,
        amenities: testProperty2.amenities,
        owner_name: testProperty2.owner_name,
        owner_email: testProperty2.owner_email,
        owner_phone: null
      })
      .execute();

    const result = await getAllProperties();

    expect(result).toHaveLength(1);
    const property = result[0];

    // Verify null numeric fields remain null
    expect(property.latitude).toBeNull();
    expect(property.longitude).toBeNull();
    expect(property.area_sqft).toBeNull();
    expect(property.owner_phone).toBeNull();

    // Verify non-null numeric field is converted
    expect(property.price).toBe(2500.50);
    expect(typeof property.price).toBe('number');
  });

  it('should return properties ordered by creation date (newest first)', async () => {
    // Insert properties with slight delay to ensure different timestamps
    const property1Id = randomUUID();
    const property2Id = randomUUID();
    const property3Id = randomUUID();

    // Insert first property
    await db.insert(propertiesTable)
      .values({
        id: property1Id,
        title: 'First Property',
        description: testProperty1.description,
        price: testProperty1.price.toString(),
        location: testProperty1.location,
        city: testProperty1.city,
        country: testProperty1.country,
        latitude: toDbString(testProperty1.latitude),
        longitude: toDbString(testProperty1.longitude),
        property_type: testProperty1.property_type,
        bedrooms: testProperty1.bedrooms,
        bathrooms: testProperty1.bathrooms,
        area_sqft: toDbString(testProperty1.area_sqft),
        amenities: testProperty1.amenities,
        owner_name: testProperty1.owner_name,
        owner_email: testProperty1.owner_email,
        owner_phone: toDbValue(testProperty1.owner_phone)
      })
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    // Insert second property
    await db.insert(propertiesTable)
      .values({
        id: property2Id,
        title: 'Second Property',
        description: testProperty2.description,
        price: testProperty2.price.toString(),
        location: testProperty2.location,
        city: testProperty2.city,
        country: testProperty2.country,
        latitude: null,
        longitude: null,
        property_type: testProperty2.property_type,
        bedrooms: testProperty2.bedrooms,
        bathrooms: testProperty2.bathrooms,
        area_sqft: null,
        amenities: testProperty2.amenities,
        owner_name: testProperty2.owner_name,
        owner_email: testProperty2.owner_email,
        owner_phone: null
      })
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    // Insert third property
    await db.insert(propertiesTable)
      .values({
        id: property3Id,
        title: 'Third Property',
        description: testProperty1.description,
        price: testProperty1.price.toString(),
        location: testProperty1.location,
        city: testProperty1.city,
        country: testProperty1.country,
        latitude: toDbString(testProperty1.latitude),
        longitude: toDbString(testProperty1.longitude),
        property_type: testProperty1.property_type,
        bedrooms: testProperty1.bedrooms,
        bathrooms: testProperty1.bathrooms,
        area_sqft: toDbString(testProperty1.area_sqft),
        amenities: testProperty1.amenities,
        owner_name: testProperty1.owner_name,
        owner_email: testProperty1.owner_email,
        owner_phone: toDbValue(testProperty1.owner_phone)
      })
      .execute();

    const result = await getAllProperties();

    expect(result).toHaveLength(3);

    // Verify properties are ordered by creation date (newest first)
    expect(result[0].title).toBe('Third Property');
    expect(result[1].title).toBe('Second Property');
    expect(result[2].title).toBe('First Property');

    // Verify timestamps are in descending order
    expect(result[0].created_at >= result[1].created_at).toBe(true);
    expect(result[1].created_at >= result[2].created_at).toBe(true);
  });

  it('should include both active and inactive properties', async () => {
    // Insert active and inactive properties
    const activePropertyId = randomUUID();
    const inactivePropertyId = randomUUID();

    await db.insert(propertiesTable)
      .values([
        {
          id: activePropertyId,
          title: 'Active Property',
          description: testProperty1.description,
          price: testProperty1.price.toString(),
          location: testProperty1.location,
          city: testProperty1.city,
          country: testProperty1.country,
          latitude: toDbString(testProperty1.latitude),
          longitude: toDbString(testProperty1.longitude),
          property_type: testProperty1.property_type,
          bedrooms: testProperty1.bedrooms,
          bathrooms: testProperty1.bathrooms,
          area_sqft: toDbString(testProperty1.area_sqft),
          amenities: testProperty1.amenities,
          owner_name: testProperty1.owner_name,
          owner_email: testProperty1.owner_email,
          owner_phone: toDbValue(testProperty1.owner_phone),
          is_active: true
        },
        {
          id: inactivePropertyId,
          title: 'Inactive Property',
          description: testProperty2.description,
          price: testProperty2.price.toString(),
          location: testProperty2.location,
          city: testProperty2.city,
          country: testProperty2.country,
          latitude: null,
          longitude: null,
          property_type: testProperty2.property_type,
          bedrooms: testProperty2.bedrooms,
          bathrooms: testProperty2.bathrooms,
          area_sqft: null,
          amenities: testProperty2.amenities,
          owner_name: testProperty2.owner_name,
          owner_email: testProperty2.owner_email,
          owner_phone: null,
          is_active: false
        }
      ])
      .execute();

    const result = await getAllProperties();

    expect(result).toHaveLength(2);

    // Find properties by title
    const activeProperty = result.find(p => p.title === 'Active Property');
    const inactiveProperty = result.find(p => p.title === 'Inactive Property');

    expect(activeProperty).toBeDefined();
    expect(inactiveProperty).toBeDefined();
    expect(activeProperty?.is_active).toBe(true);
    expect(inactiveProperty?.is_active).toBe(false);
  });
});