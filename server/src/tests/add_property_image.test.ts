import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertiesTable, propertyImagesTable, usersTable } from '../db/schema';
import { type AddPropertyImageInput } from '../schema';
import { addPropertyImage } from '../handlers/add_property_image';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

describe('addPropertyImage', () => {
  let testPropertyId: string;
  let testUserId: string;

  beforeEach(async () => {
    await createDB();

    // Create a test user first
    testUserId = randomUUID();
    await db.insert(usersTable)
      .values({
        id: testUserId,
        email: 'test@example.com',
        name: 'Test User',
        auth_provider: 'email',
        auth_provider_id: 'test123'
      })
      .execute();

    // Create a test property
    testPropertyId = randomUUID();
    await db.insert(propertiesTable)
      .values({
        id: testPropertyId,
        title: 'Test Property',
        description: 'A property for testing',
        price: '150000.00',
        location: '123 Test Street',
        city: 'Test City',
        country: 'Test Country',
        property_type: 'apartment',
        bedrooms: 2,
        bathrooms: 1,
        amenities: ['parking', 'gym'],
        owner_name: 'Property Owner',
        owner_email: 'owner@example.com'
      })
      .execute();
  });

  afterEach(resetDB);

  it('should add a property image with basic information', async () => {
    const testInput: AddPropertyImageInput = {
      property_id: testPropertyId,
      image_url: 'https://example.com/image1.jpg'
    };

    const result = await addPropertyImage(testInput);

    // Basic field validation
    expect(result.property_id).toEqual(testPropertyId);
    expect(result.image_url).toEqual('https://example.com/image1.jpg');
    expect(result.is_cover).toEqual(false); // Default value
    expect(result.sort_order).toEqual(0); // Default for first image
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should add a property image with custom is_cover and sort_order', async () => {
    const testInput: AddPropertyImageInput = {
      property_id: testPropertyId,
      image_url: 'https://example.com/cover.jpg',
      is_cover: true,
      sort_order: 5
    };

    const result = await addPropertyImage(testInput);

    expect(result.property_id).toEqual(testPropertyId);
    expect(result.image_url).toEqual('https://example.com/cover.jpg');
    expect(result.is_cover).toEqual(true);
    expect(result.sort_order).toEqual(5);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save property image to database', async () => {
    const testInput: AddPropertyImageInput = {
      property_id: testPropertyId,
      image_url: 'https://example.com/test-image.jpg',
      is_cover: true,
      sort_order: 2
    };

    const result = await addPropertyImage(testInput);

    // Query the database to verify the image was saved
    const images = await db.select()
      .from(propertyImagesTable)
      .where(eq(propertyImagesTable.id, result.id))
      .execute();

    expect(images).toHaveLength(1);
    expect(images[0].property_id).toEqual(testPropertyId);
    expect(images[0].image_url).toEqual('https://example.com/test-image.jpg');
    expect(images[0].is_cover).toEqual(true);
    expect(images[0].sort_order).toEqual(2);
    expect(images[0].created_at).toBeInstanceOf(Date);
  });

  it('should auto-increment sort_order when not provided', async () => {
    // Add first image
    const firstInput: AddPropertyImageInput = {
      property_id: testPropertyId,
      image_url: 'https://example.com/image1.jpg',
      sort_order: 0
    };
    await addPropertyImage(firstInput);

    // Add second image
    const secondInput: AddPropertyImageInput = {
      property_id: testPropertyId,
      image_url: 'https://example.com/image2.jpg',
      sort_order: 5
    };
    await addPropertyImage(secondInput);

    // Add third image without sort_order (should auto-increment)
    const thirdInput: AddPropertyImageInput = {
      property_id: testPropertyId,
      image_url: 'https://example.com/image3.jpg'
    };
    const result = await addPropertyImage(thirdInput);

    // Should be max(0, 5) + 1 = 6
    expect(result.sort_order).toEqual(6);
  });

  it('should handle first image with no existing images', async () => {
    const testInput: AddPropertyImageInput = {
      property_id: testPropertyId,
      image_url: 'https://example.com/first-image.jpg'
    };

    const result = await addPropertyImage(testInput);

    // First image should get sort_order 0
    expect(result.sort_order).toEqual(0);
  });

  it('should throw error for non-existent property', async () => {
    const nonExistentPropertyId = randomUUID();
    const testInput: AddPropertyImageInput = {
      property_id: nonExistentPropertyId,
      image_url: 'https://example.com/image.jpg'
    };

    await expect(addPropertyImage(testInput)).rejects.toThrow(/Property with id .* not found/i);
  });

  it('should allow multiple images for the same property', async () => {
    // Add multiple images
    const inputs: AddPropertyImageInput[] = [
      {
        property_id: testPropertyId,
        image_url: 'https://example.com/image1.jpg',
        is_cover: true,
        sort_order: 0
      },
      {
        property_id: testPropertyId,
        image_url: 'https://example.com/image2.jpg',
        is_cover: false,
        sort_order: 1
      },
      {
        property_id: testPropertyId,
        image_url: 'https://example.com/image3.jpg',
        is_cover: false,
        sort_order: 2
      }
    ];

    const results = await Promise.all(inputs.map(input => addPropertyImage(input)));

    expect(results).toHaveLength(3);

    // Verify all images are saved to database
    const allImages = await db.select()
      .from(propertyImagesTable)
      .where(eq(propertyImagesTable.property_id, testPropertyId))
      .execute();

    expect(allImages).toHaveLength(3);
    expect(allImages.filter(img => img.is_cover)).toHaveLength(1); // Only one cover image
    expect(allImages.map(img => img.sort_order).sort()).toEqual([0, 1, 2]);
  });
});