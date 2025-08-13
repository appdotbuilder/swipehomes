import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, propertiesTable, userPropertyInteractionsTable } from '../db/schema';
import { type ResetUserInteractionsInput } from '../schema';
import { resetUserInteractions } from '../handlers/reset_user_interactions';
import { eq } from 'drizzle-orm';

// Test data
const testUser = {
  id: 'user-123',
  email: 'test@example.com',
  name: 'Test User',
  auth_provider: 'email' as const,
  auth_provider_id: 'auth-123'
};

const testUser2 = {
  id: 'user-456',
  email: 'test2@example.com',
  name: 'Test User 2',
  auth_provider: 'email' as const,
  auth_provider_id: 'auth-456'
};

const testProperty1 = {
  id: 'prop-1',
  title: 'Test Property 1',
  description: 'A test property',
  price: '1000.00',
  location: 'Test Location',
  city: 'Test City',
  country: 'Test Country',
  property_type: 'apartment' as const,
  bedrooms: 2,
  bathrooms: 1,
  amenities: ['wifi', 'parking'],
  owner_name: 'Owner Name',
  owner_email: 'owner@example.com'
};

const testProperty2 = {
  id: 'prop-2',
  title: 'Test Property 2',
  description: 'Another test property',
  price: '2000.00',
  location: 'Test Location 2',
  city: 'Test City 2',
  country: 'Test Country',
  property_type: 'house' as const,
  bedrooms: 3,
  bathrooms: 2,
  amenities: ['wifi', 'pool'],
  owner_name: 'Owner Name 2',
  owner_email: 'owner2@example.com'
};

const testInput: ResetUserInteractionsInput = {
  user_id: 'user-123'
};

describe('resetUserInteractions', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should successfully reset user interactions', async () => {
    // Create prerequisite data
    await db.insert(usersTable).values([testUser, testUser2]).execute();
    await db.insert(propertiesTable).values([testProperty1, testProperty2]).execute();

    // Create interactions for both users
    await db.insert(userPropertyInteractionsTable).values([
      {
        id: 'interaction-1',
        user_id: 'user-123',
        property_id: 'prop-1',
        action: 'liked'
      },
      {
        id: 'interaction-2',
        user_id: 'user-123',
        property_id: 'prop-2',
        action: 'skipped'
      },
      {
        id: 'interaction-3',
        user_id: 'user-456',
        property_id: 'prop-1',
        action: 'liked'
      }
    ]).execute();

    // Verify interactions exist before reset
    const interactionsBefore = await db
      .select()
      .from(userPropertyInteractionsTable)
      .execute();
    expect(interactionsBefore).toHaveLength(3);

    // Reset user interactions
    const result = await resetUserInteractions(testInput);

    // Should return true
    expect(result).toBe(true);

    // Verify user's interactions are deleted
    const userInteractionsAfter = await db
      .select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, 'user-123'))
      .execute();
    expect(userInteractionsAfter).toHaveLength(0);

    // Verify other user's interactions remain
    const otherUserInteractions = await db
      .select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, 'user-456'))
      .execute();
    expect(otherUserInteractions).toHaveLength(1);
    expect(otherUserInteractions[0].user_id).toBe('user-456');
  });

  it('should return true when user has no interactions', async () => {
    // Create user but no interactions
    await db.insert(usersTable).values(testUser).execute();

    const result = await resetUserInteractions(testInput);

    expect(result).toBe(true);

    // Verify no interactions exist
    const interactions = await db
      .select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, 'user-123'))
      .execute();
    expect(interactions).toHaveLength(0);
  });

  it('should return true for non-existent user', async () => {
    const nonExistentUserInput: ResetUserInteractionsInput = {
      user_id: 'non-existent-user'
    };

    const result = await resetUserInteractions(nonExistentUserInput);

    expect(result).toBe(true);

    // Verify no interactions were affected
    const allInteractions = await db
      .select()
      .from(userPropertyInteractionsTable)
      .execute();
    expect(allInteractions).toHaveLength(0);
  });

  it('should only delete interactions for the specified user', async () => {
    // Create users and properties
    await db.insert(usersTable).values([testUser, testUser2]).execute();
    await db.insert(propertiesTable).values([testProperty1, testProperty2]).execute();

    // Create interactions for multiple users
    await db.insert(userPropertyInteractionsTable).values([
      {
        id: 'interaction-1',
        user_id: 'user-123',
        property_id: 'prop-1',
        action: 'liked'
      },
      {
        id: 'interaction-2',
        user_id: 'user-123',
        property_id: 'prop-2',
        action: 'skipped'
      },
      {
        id: 'interaction-3',
        user_id: 'user-456',
        property_id: 'prop-1',
        action: 'liked'
      },
      {
        id: 'interaction-4',
        user_id: 'user-456',
        property_id: 'prop-2',
        action: 'skipped'
      }
    ]).execute();

    // Reset interactions for user-123
    const result = await resetUserInteractions(testInput);

    expect(result).toBe(true);

    // Verify user-123's interactions are gone
    const user123Interactions = await db
      .select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, 'user-123'))
      .execute();
    expect(user123Interactions).toHaveLength(0);

    // Verify user-456's interactions remain intact
    const user456Interactions = await db
      .select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, 'user-456'))
      .execute();
    expect(user456Interactions).toHaveLength(2);
  });

  it('should handle large number of interactions', async () => {
    // Create user and properties
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values([testProperty1, testProperty2]).execute();

    // Create many interactions
    const interactions = [];
    for (let i = 0; i < 100; i++) {
      interactions.push({
        id: `interaction-${i}`,
        user_id: 'user-123',
        property_id: i % 2 === 0 ? 'prop-1' : 'prop-2',
        action: i % 2 === 0 ? 'liked' as const : 'skipped' as const
      });
    }

    await db.insert(userPropertyInteractionsTable).values(interactions).execute();

    // Verify interactions exist
    const interactionsBefore = await db
      .select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, 'user-123'))
      .execute();
    expect(interactionsBefore).toHaveLength(100);

    // Reset interactions
    const result = await resetUserInteractions(testInput);

    expect(result).toBe(true);

    // Verify all interactions are deleted
    const interactionsAfter = await db
      .select()
      .from(userPropertyInteractionsTable)
      .where(eq(userPropertyInteractionsTable.user_id, 'user-123'))
      .execute();
    expect(interactionsAfter).toHaveLength(0);
  });
});