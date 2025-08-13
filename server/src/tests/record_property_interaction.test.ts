import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, propertiesTable, userPropertyInteractionsTable } from '../db/schema';
import { type UserPropertyInteractionInput } from '../schema';
import { recordPropertyInteraction } from '../handlers/record_property_interaction';
import { eq, and } from 'drizzle-orm';
import { randomUUID } from 'crypto';

// Create test user and property
const testUserId = randomUUID();
const testPropertyId = randomUUID();

const createTestUser = async () => {
  await db.insert(usersTable)
    .values({
      id: testUserId,
      email: 'test@example.com',
      name: 'Test User',
      profile_picture_url: null,
      auth_provider: 'email',
      auth_provider_id: 'test-auth-id'
    })
    .execute();
};

const createTestProperty = async () => {
  await db.insert(propertiesTable)
    .values({
      id: testPropertyId,
      title: 'Test Property',
      description: 'A test property for interaction testing',
      price: '100000.00', // Convert to string for numeric column
      location: 'Test Location',
      city: 'Test City',
      country: 'Test Country',
      latitude: null,
      longitude: null,
      property_type: 'apartment',
      bedrooms: 2,
      bathrooms: 1,
      area_sqft: null,
      amenities: ['parking', 'gym'],
      owner_name: 'Test Owner',
      owner_email: 'owner@example.com',
      owner_phone: null,
      is_active: true
    })
    .execute();
};

// Test input for liked interaction
const testLikedInput: UserPropertyInteractionInput = {
  user_id: testUserId,
  property_id: testPropertyId,
  action: 'liked'
};

// Test input for skipped interaction
const testSkippedInput: UserPropertyInteractionInput = {
  user_id: testUserId,
  property_id: testPropertyId,
  action: 'skipped'
};

describe('recordPropertyInteraction', () => {
  beforeEach(async () => {
    await createDB();
    await createTestUser();
    await createTestProperty();
  });
  afterEach(resetDB);

  it('should create a new liked interaction', async () => {
    const result = await recordPropertyInteraction(testLikedInput);

    // Verify returned interaction
    expect(result.user_id).toEqual(testUserId);
    expect(result.property_id).toEqual(testPropertyId);
    expect(result.action).toEqual('liked');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a new skipped interaction', async () => {
    const result = await recordPropertyInteraction(testSkippedInput);

    // Verify returned interaction
    expect(result.user_id).toEqual(testUserId);
    expect(result.property_id).toEqual(testPropertyId);
    expect(result.action).toEqual('skipped');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save interaction to database', async () => {
    const result = await recordPropertyInteraction(testLikedInput);

    // Query database to verify the interaction was saved
    const interactions = await db.select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.id, result.id))
      .execute();

    expect(interactions).toHaveLength(1);
    expect(interactions[0].user_id).toEqual(testUserId);
    expect(interactions[0].property_id).toEqual(testPropertyId);
    expect(interactions[0].action).toEqual('liked');
    expect(interactions[0].created_at).toBeInstanceOf(Date);
  });

  it('should update existing interaction when user interacts again', async () => {
    // First, create a liked interaction
    const firstResult = await recordPropertyInteraction(testLikedInput);

    // Then, change to skipped
    const secondResult = await recordPropertyInteraction(testSkippedInput);

    // Should return the same ID (updated record)
    expect(secondResult.id).toEqual(firstResult.id);
    expect(secondResult.action).toEqual('skipped');

    // Verify only one interaction exists in database
    const interactions = await db.select()
      .from(userPropertyInteractionsTable)
      .where(
        and(
          eq(userPropertyInteractionsTable.user_id, testUserId),
          eq(userPropertyInteractionsTable.property_id, testPropertyId)
        )
      )
      .execute();

    expect(interactions).toHaveLength(1);
    expect(interactions[0].action).toEqual('skipped');
    expect(interactions[0].id).toEqual(firstResult.id);
  });

  it('should allow different users to interact with same property', async () => {
    // Create a second user
    const secondUserId = randomUUID();
    await db.insert(usersTable)
      .values({
        id: secondUserId,
        email: 'test2@example.com',
        name: 'Test User 2',
        profile_picture_url: null,
        auth_provider: 'email',
        auth_provider_id: 'test-auth-id-2'
      })
      .execute();

    const firstUserInput: UserPropertyInteractionInput = {
      user_id: testUserId,
      property_id: testPropertyId,
      action: 'liked'
    };

    const secondUserInput: UserPropertyInteractionInput = {
      user_id: secondUserId,
      property_id: testPropertyId,
      action: 'skipped'
    };

    // Both users interact with same property
    const firstResult = await recordPropertyInteraction(firstUserInput);
    const secondResult = await recordPropertyInteraction(secondUserInput);

    // Should create separate interactions
    expect(firstResult.id).not.toEqual(secondResult.id);
    expect(firstResult.user_id).toEqual(testUserId);
    expect(firstResult.action).toEqual('liked');
    expect(secondResult.user_id).toEqual(secondUserId);
    expect(secondResult.action).toEqual('skipped');

    // Verify both interactions exist in database
    const allInteractions = await db.select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.property_id, testPropertyId))
      .execute();

    expect(allInteractions).toHaveLength(2);
  });

  it('should throw error for non-existent user', async () => {
    const invalidInput: UserPropertyInteractionInput = {
      user_id: 'non-existent-user-id',
      property_id: testPropertyId,
      action: 'liked'
    };

    await expect(recordPropertyInteraction(invalidInput)).rejects.toThrow(/User not found/i);
  });

  it('should throw error for non-existent property', async () => {
    const invalidInput: UserPropertyInteractionInput = {
      user_id: testUserId,
      property_id: 'non-existent-property-id',
      action: 'liked'
    };

    await expect(recordPropertyInteraction(invalidInput)).rejects.toThrow(/Property not found/i);
  });

  it('should handle multiple interactions for same user on different properties', async () => {
    // Create a second property
    const secondPropertyId = randomUUID();
    await db.insert(propertiesTable)
      .values({
        id: secondPropertyId,
        title: 'Second Test Property',
        description: 'Another test property',
        price: '200000.00',
        location: 'Another Location',
        city: 'Another City',
        country: 'Another Country',
        latitude: null,
        longitude: null,
        property_type: 'house',
        bedrooms: 3,
        bathrooms: 2,
        area_sqft: null,
        amenities: ['garden', 'pool'],
        owner_name: 'Another Owner',
        owner_email: 'owner2@example.com',
        owner_phone: null,
        is_active: true
      })
      .execute();

    const firstPropertyInput: UserPropertyInteractionInput = {
      user_id: testUserId,
      property_id: testPropertyId,
      action: 'liked'
    };

    const secondPropertyInput: UserPropertyInteractionInput = {
      user_id: testUserId,
      property_id: secondPropertyId,
      action: 'skipped'
    };

    // User interacts with both properties
    const firstResult = await recordPropertyInteraction(firstPropertyInput);
    const secondResult = await recordPropertyInteraction(secondPropertyInput);

    // Should create separate interactions
    expect(firstResult.id).not.toEqual(secondResult.id);
    expect(firstResult.property_id).toEqual(testPropertyId);
    expect(firstResult.action).toEqual('liked');
    expect(secondResult.property_id).toEqual(secondPropertyId);
    expect(secondResult.action).toEqual('skipped');

    // Verify both interactions exist for the user
    const userInteractions = await db.select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, testUserId))
      .execute();

    expect(userInteractions).toHaveLength(2);
  });
});