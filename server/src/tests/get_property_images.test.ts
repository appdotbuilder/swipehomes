import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertiesTable, propertyImagesTable } from '../db/schema';
import { type GetPropertyInput } from '../schema';
import { getPropertyImages } from '../handlers/get_property_images';

// Generate simple UUID-like strings for testing
const generateTestId = () => `test-${Math.random().toString(36).substr(2, 9)}-${Date.now()}`;

describe('getPropertyImages', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch all images for a property ordered by sort_order', async () => {
    // Generate test data for this test
    const testProperty = {
      id: generateTestId(),
      title: 'Test Property',
      description: 'A test property description',
      price: '299999.99',
      location: '123 Test Street',
      city: 'Test City',
      country: 'Test Country',
      latitude: '40.7128',
      longitude: '-74.0060',
      property_type: 'apartment' as const,
      bedrooms: 2,
      bathrooms: 1,
      area_sqft: '1200.50',
      amenities: JSON.stringify(['wifi', 'parking']),
      owner_name: 'Test Owner',
      owner_email: 'owner@test.com',
      owner_phone: '+1234567890',
      is_active: true
    };

    // Test images data with different sort orders
    const testImages = [
      {
        id: generateTestId(),
        property_id: testProperty.id,
        image_url: 'https://example.com/image3.jpg',
        is_cover: false,
        sort_order: 3
      },
      {
        id: generateTestId(),
        property_id: testProperty.id,
        image_url: 'https://example.com/image1.jpg',
        is_cover: true,
        sort_order: 1
      },
      {
        id: generateTestId(),
        property_id: testProperty.id,
        image_url: 'https://example.com/image2.jpg',
        is_cover: false,
        sort_order: 2
      }
    ];

    // Create test property
    await db.insert(propertiesTable)
      .values(testProperty)
      .execute();

    // Create test images
    await db.insert(propertyImagesTable)
      .values(testImages)
      .execute();

    const input: GetPropertyInput = {
      property_id: testProperty.id
    };

    const result = await getPropertyImages(input);

    // Should return all 3 images
    expect(result).toHaveLength(3);

    // Verify images are sorted by sort_order (1, 2, 3)
    expect(result[0].sort_order).toBe(1);
    expect(result[0].image_url).toBe('https://example.com/image1.jpg');
    expect(result[0].is_cover).toBe(true);

    expect(result[1].sort_order).toBe(2);
    expect(result[1].image_url).toBe('https://example.com/image2.jpg');
    expect(result[1].is_cover).toBe(false);

    expect(result[2].sort_order).toBe(3);
    expect(result[2].image_url).toBe('https://example.com/image3.jpg');
    expect(result[2].is_cover).toBe(false);

    // Verify all fields are present and correct type
    result.forEach(image => {
      expect(image.id).toBeDefined();
      expect(typeof image.id).toBe('string');
      expect(image.property_id).toBe(testProperty.id);
      expect(typeof image.image_url).toBe('string');
      expect(typeof image.is_cover).toBe('boolean');
      expect(typeof image.sort_order).toBe('number');
      expect(image.created_at).toBeInstanceOf(Date);
    });
  });

  it('should return empty array for property with no images', async () => {
    // Generate test property for this test
    const testProperty = {
      id: generateTestId(),
      title: 'Test Property',
      description: 'A test property description',
      price: '299999.99',
      location: '123 Test Street',
      city: 'Test City',
      country: 'Test Country',
      latitude: '40.7128',
      longitude: '-74.0060',
      property_type: 'apartment' as const,
      bedrooms: 2,
      bathrooms: 1,
      area_sqft: '1200.50',
      amenities: JSON.stringify(['wifi', 'parking']),
      owner_name: 'Test Owner',
      owner_email: 'owner@test.com',
      owner_phone: '+1234567890',
      is_active: true
    };

    // Create test property without images
    await db.insert(propertiesTable)
      .values(testProperty)
      .execute();

    const input: GetPropertyInput = {
      property_id: testProperty.id
    };

    const result = await getPropertyImages(input);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return empty array for non-existent property', async () => {
    const input: GetPropertyInput = {
      property_id: generateTestId() // Non-existent property ID
    };

    const result = await getPropertyImages(input);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should only return images for the specified property', async () => {
    const testProperty = {
      id: generateTestId(),
      title: 'Test Property',
      description: 'A test property description',
      price: '299999.99',
      location: '123 Test Street',
      city: 'Test City',
      country: 'Test Country',
      latitude: '40.7128',
      longitude: '-74.0060',
      property_type: 'apartment' as const,
      bedrooms: 2,
      bathrooms: 1,
      area_sqft: '1200.50',
      amenities: JSON.stringify(['wifi', 'parking']),
      owner_name: 'Test Owner',
      owner_email: 'owner@test.com',
      owner_phone: '+1234567890',
      is_active: true
    };

    const anotherProperty = {
      ...testProperty,
      id: generateTestId(),
      title: 'Another Property'
    };

    const testImages = [
      {
        id: generateTestId(),
        property_id: testProperty.id,
        image_url: 'https://example.com/image1.jpg',
        is_cover: true,
        sort_order: 1
      },
      {
        id: generateTestId(),
        property_id: testProperty.id,
        image_url: 'https://example.com/image2.jpg',
        is_cover: false,
        sort_order: 2
      },
      {
        id: generateTestId(),
        property_id: testProperty.id,
        image_url: 'https://example.com/image3.jpg',
        is_cover: false,
        sort_order: 3
      }
    ];

    const anotherPropertyImage = {
      id: generateTestId(),
      property_id: anotherProperty.id,
      image_url: 'https://example.com/other.jpg',
      is_cover: true,
      sort_order: 1
    };

    // Create two properties
    await db.insert(propertiesTable)
      .values([testProperty, anotherProperty])
      .execute();

    // Create images for both properties
    await db.insert(propertyImagesTable)
      .values([...testImages, anotherPropertyImage])
      .execute();

    const input: GetPropertyInput = {
      property_id: testProperty.id
    };

    const result = await getPropertyImages(input);

    // Should only return images for the requested property
    expect(result).toHaveLength(3);
    result.forEach(image => {
      expect(image.property_id).toBe(testProperty.id);
    });

    // Verify none of the results belong to the other property
    const otherPropertyImages = result.filter(image => 
      image.property_id === anotherProperty.id
    );
    expect(otherPropertyImages).toHaveLength(0);
  });

  it('should handle properties with single image', async () => {
    const testProperty = {
      id: generateTestId(),
      title: 'Test Property',
      description: 'A test property description',
      price: '299999.99',
      location: '123 Test Street',
      city: 'Test City',
      country: 'Test Country',
      latitude: '40.7128',
      longitude: '-74.0060',
      property_type: 'apartment' as const,
      bedrooms: 2,
      bathrooms: 1,
      area_sqft: '1200.50',
      amenities: JSON.stringify(['wifi', 'parking']),
      owner_name: 'Test Owner',
      owner_email: 'owner@test.com',
      owner_phone: '+1234567890',
      is_active: true
    };

    const singleImage = {
      id: generateTestId(),
      property_id: testProperty.id,
      image_url: 'https://example.com/image1.jpg',
      is_cover: true,
      sort_order: 1
    };

    // Create test property
    await db.insert(propertiesTable)
      .values(testProperty)
      .execute();

    // Create single image
    await db.insert(propertyImagesTable)
      .values(singleImage)
      .execute();

    const input: GetPropertyInput = {
      property_id: testProperty.id
    };

    const result = await getPropertyImages(input);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(singleImage.id);
    expect(result[0].image_url).toBe(singleImage.image_url);
    expect(result[0].sort_order).toBe(singleImage.sort_order);
  });
});