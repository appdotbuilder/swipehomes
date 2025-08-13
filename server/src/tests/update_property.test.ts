import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertiesTable } from '../db/schema';
import { type UpdatePropertyInput, type CreatePropertyInput } from '../schema';
import { updateProperty } from '../handlers/update_property';
import { eq } from 'drizzle-orm';

// Test property data for creating initial records
const testPropertyData: CreatePropertyInput = {
  title: 'Test Property',
  description: 'A beautiful test property',
  price: 250000,
  location: '123 Test Street',
  city: 'Test City',
  country: 'Test Country',
  latitude: 40.7128,
  longitude: -74.0060,
  property_type: 'apartment',
  bedrooms: 2,
  bathrooms: 1,
  area_sqft: 1000,
  amenities: ['parking', 'gym'],
  owner_name: 'Test Owner',
  owner_email: 'owner@test.com',
  owner_phone: '+1234567890'
};

describe('updateProperty', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update basic property fields', async () => {
    // Create initial property
    const createResult = await db.insert(propertiesTable)
      .values({
        id: 'test-property-1',
        ...testPropertyData,
        price: testPropertyData.price.toString(),
        latitude: testPropertyData.latitude!.toString(),
        longitude: testPropertyData.longitude!.toString(),
        area_sqft: testPropertyData.area_sqft!.toString(),
        amenities: testPropertyData.amenities
      })
      .returning()
      .execute();

    const propertyId = createResult[0].id;

    // Update property
    const updateInput: UpdatePropertyInput = {
      id: propertyId,
      title: 'Updated Test Property',
      price: 300000,
      bedrooms: 3
    };

    const result = await updateProperty(updateInput);

    // Verify updated fields
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(propertyId);
    expect(result!.title).toEqual('Updated Test Property');
    expect(result!.price).toEqual(300000);
    expect(result!.bedrooms).toEqual(3);
    
    // Verify unchanged fields
    expect(result!.description).toEqual('A beautiful test property');
    expect(result!.location).toEqual('123 Test Street');
    expect(result!.bathrooms).toEqual(1);
    
    // Verify numeric field types
    expect(typeof result!.price).toBe('number');
    expect(typeof result!.latitude).toBe('number');
    expect(typeof result!.longitude).toBe('number');
    expect(typeof result!.area_sqft).toBe('number');
  });

  it('should update nullable fields to null', async () => {
    // Create initial property
    const createResult = await db.insert(propertiesTable)
      .values({
        id: 'test-property-2',
        ...testPropertyData,
        price: testPropertyData.price.toString(),
        latitude: testPropertyData.latitude!.toString(),
        longitude: testPropertyData.longitude!.toString(),
        area_sqft: testPropertyData.area_sqft!.toString(),
        amenities: testPropertyData.amenities
      })
      .returning()
      .execute();

    const propertyId = createResult[0].id;

    // Update nullable fields to null
    const updateInput: UpdatePropertyInput = {
      id: propertyId,
      latitude: null,
      longitude: null,
      area_sqft: null,
      owner_phone: null
    };

    const result = await updateProperty(updateInput);

    expect(result).not.toBeNull();
    expect(result!.latitude).toBeNull();
    expect(result!.longitude).toBeNull();
    expect(result!.area_sqft).toBeNull();
    expect(result!.owner_phone).toBeNull();
  });

  it('should update property type and boolean fields', async () => {
    // Create initial property
    const createResult = await db.insert(propertiesTable)
      .values({
        id: 'test-property-3',
        ...testPropertyData,
        price: testPropertyData.price.toString(),
        latitude: testPropertyData.latitude!.toString(),
        longitude: testPropertyData.longitude!.toString(),
        area_sqft: testPropertyData.area_sqft!.toString(),
        amenities: testPropertyData.amenities,
        is_active: true
      })
      .returning()
      .execute();

    const propertyId = createResult[0].id;

    // Update property type and is_active
    const updateInput: UpdatePropertyInput = {
      id: propertyId,
      property_type: 'house',
      is_active: false
    };

    const result = await updateProperty(updateInput);

    expect(result).not.toBeNull();
    expect(result!.property_type).toEqual('house');
    expect(result!.is_active).toEqual(false);
  });

  it('should update amenities array', async () => {
    // Create initial property
    const createResult = await db.insert(propertiesTable)
      .values({
        id: 'test-property-4',
        ...testPropertyData,
        price: testPropertyData.price.toString(),
        latitude: testPropertyData.latitude!.toString(),
        longitude: testPropertyData.longitude!.toString(),
        area_sqft: testPropertyData.area_sqft!.toString(),
        amenities: testPropertyData.amenities
      })
      .returning()
      .execute();

    const propertyId = createResult[0].id;

    // Update amenities
    const newAmenities = ['pool', 'garden', 'balcony'];
    const updateInput: UpdatePropertyInput = {
      id: propertyId,
      amenities: newAmenities
    };

    const result = await updateProperty(updateInput);

    expect(result).not.toBeNull();
    expect(result!.amenities).toEqual(newAmenities);
    expect(Array.isArray(result!.amenities)).toBe(true);
  });

  it('should update multiple fields at once', async () => {
    // Create initial property
    const createResult = await db.insert(propertiesTable)
      .values({
        id: 'test-property-5',
        ...testPropertyData,
        price: testPropertyData.price.toString(),
        latitude: testPropertyData.latitude!.toString(),
        longitude: testPropertyData.longitude!.toString(),
        area_sqft: testPropertyData.area_sqft!.toString(),
        amenities: testPropertyData.amenities
      })
      .returning()
      .execute();

    const propertyId = createResult[0].id;

    // Update multiple fields
    const updateInput: UpdatePropertyInput = {
      id: propertyId,
      title: 'Completely Updated Property',
      description: 'New description',
      price: 350000,
      location: '456 New Street',
      city: 'New City',
      country: 'New Country',
      property_type: 'villa',
      bedrooms: 4,
      bathrooms: 3,
      area_sqft: 1500,
      amenities: ['pool', 'spa', 'garden'],
      owner_name: 'New Owner',
      owner_email: 'newowner@test.com'
    };

    const result = await updateProperty(updateInput);

    expect(result).not.toBeNull();
    expect(result!.title).toEqual('Completely Updated Property');
    expect(result!.description).toEqual('New description');
    expect(result!.price).toEqual(350000);
    expect(result!.location).toEqual('456 New Street');
    expect(result!.city).toEqual('New City');
    expect(result!.country).toEqual('New Country');
    expect(result!.property_type).toEqual('villa');
    expect(result!.bedrooms).toEqual(4);
    expect(result!.bathrooms).toEqual(3);
    expect(result!.area_sqft).toEqual(1500);
    expect(result!.amenities).toEqual(['pool', 'spa', 'garden']);
    expect(result!.owner_name).toEqual('New Owner');
    expect(result!.owner_email).toEqual('newowner@test.com');
  });

  it('should save updates to database', async () => {
    // Create initial property
    const createResult = await db.insert(propertiesTable)
      .values({
        id: 'test-property-6',
        ...testPropertyData,
        price: testPropertyData.price.toString(),
        latitude: testPropertyData.latitude!.toString(),
        longitude: testPropertyData.longitude!.toString(),
        area_sqft: testPropertyData.area_sqft!.toString(),
        amenities: testPropertyData.amenities
      })
      .returning()
      .execute();

    const propertyId = createResult[0].id;

    // Update property
    const updateInput: UpdatePropertyInput = {
      id: propertyId,
      title: 'Verified Database Update',
      price: 275000
    };

    await updateProperty(updateInput);

    // Verify in database
    const properties = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, propertyId))
      .execute();

    expect(properties).toHaveLength(1);
    expect(properties[0].title).toEqual('Verified Database Update');
    expect(parseFloat(properties[0].price)).toEqual(275000);
    expect(properties[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return null for non-existent property', async () => {
    const updateInput: UpdatePropertyInput = {
      id: 'non-existent-property',
      title: 'This should not work'
    };

    const result = await updateProperty(updateInput);

    expect(result).toBeNull();
  });

  it('should return null when no fields to update', async () => {
    // Create initial property
    const createResult = await db.insert(propertiesTable)
      .values({
        id: 'test-property-7',
        ...testPropertyData,
        price: testPropertyData.price.toString(),
        latitude: testPropertyData.latitude!.toString(),
        longitude: testPropertyData.longitude!.toString(),
        area_sqft: testPropertyData.area_sqft!.toString(),
        amenities: testPropertyData.amenities
      })
      .returning()
      .execute();

    const propertyId = createResult[0].id;

    // Update with only id (no fields to update)
    const updateInput: UpdatePropertyInput = {
      id: propertyId
    };

    const result = await updateProperty(updateInput);

    expect(result).toBeNull();
  });

  it('should update timestamp automatically', async () => {
    // Create initial property
    const createResult = await db.insert(propertiesTable)
      .values({
        id: 'test-property-8',
        ...testPropertyData,
        price: testPropertyData.price.toString(),
        latitude: testPropertyData.latitude!.toString(),
        longitude: testPropertyData.longitude!.toString(),
        area_sqft: testPropertyData.area_sqft!.toString(),
        amenities: testPropertyData.amenities
      })
      .returning()
      .execute();

    const propertyId = createResult[0].id;
    const originalUpdatedAt = createResult[0].updated_at;

    // Wait a bit to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 100));

    // Update property
    const updateInput: UpdatePropertyInput = {
      id: propertyId,
      title: 'Updated for timestamp test'
    };

    const result = await updateProperty(updateInput);

    expect(result).not.toBeNull();
    expect(result!.updated_at).toBeInstanceOf(Date);
    expect(result!.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });
});