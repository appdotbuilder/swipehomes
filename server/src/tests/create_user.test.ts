import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateUserInput = {
  email: 'test@example.com',
  name: 'Test User',
  profile_picture_url: 'https://example.com/avatar.jpg',
  auth_provider: 'google',
  auth_provider_id: 'google-123456'
};

// Test input without optional profile picture
const testInputNoProfilePicture: CreateUserInput = {
  email: 'test2@example.com',
  name: 'Test User 2',
  auth_provider: 'email',
  auth_provider_id: 'email-789'
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user with profile picture', async () => {
    const result = await createUser(testInput);

    // Basic field validation
    expect(result.email).toEqual('test@example.com');
    expect(result.name).toEqual('Test User');
    expect(result.profile_picture_url).toEqual('https://example.com/avatar.jpg');
    expect(result.auth_provider).toEqual('google');
    expect(result.auth_provider_id).toEqual('google-123456');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('string');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a user without profile picture', async () => {
    const result = await createUser(testInputNoProfilePicture);

    // Basic field validation
    expect(result.email).toEqual('test2@example.com');
    expect(result.name).toEqual('Test User 2');
    expect(result.profile_picture_url).toBeNull();
    expect(result.auth_provider).toEqual('email');
    expect(result.auth_provider_id).toEqual('email-789');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('string');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save user to database', async () => {
    const result = await createUser(testInput);

    // Query using proper drizzle syntax
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].email).toEqual('test@example.com');
    expect(users[0].name).toEqual('Test User');
    expect(users[0].profile_picture_url).toEqual('https://example.com/avatar.jpg');
    expect(users[0].auth_provider).toEqual('google');
    expect(users[0].auth_provider_id).toEqual('google-123456');
    expect(users[0].created_at).toBeInstanceOf(Date);
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should generate unique IDs for different users', async () => {
    const user1 = await createUser(testInput);
    const user2 = await createUser(testInputNoProfilePicture);

    expect(user1.id).not.toEqual(user2.id);
    expect(typeof user1.id).toBe('string');
    expect(typeof user2.id).toBe('string');
  });

  it('should handle different auth providers', async () => {
    const facebookUser: CreateUserInput = {
      email: 'facebook@example.com',
      name: 'Facebook User',
      auth_provider: 'facebook',
      auth_provider_id: 'fb-98765'
    };

    const result = await createUser(facebookUser);

    expect(result.auth_provider).toEqual('facebook');
    expect(result.auth_provider_id).toEqual('fb-98765');
    expect(result.email).toEqual('facebook@example.com');
  });

  it('should fail with duplicate email', async () => {
    // Create first user
    await createUser(testInput);

    // Try to create another user with same email
    const duplicateInput: CreateUserInput = {
      email: 'test@example.com', // Same email
      name: 'Different Name',
      auth_provider: 'email',
      auth_provider_id: 'different-id'
    };

    expect(createUser(duplicateInput)).rejects.toThrow(/duplicate key value violates unique constraint|UNIQUE constraint failed/i);
  });

  it('should create users with valid timestamps', async () => {
    const beforeCreation = new Date();
    const result = await createUser(testInput);
    const afterCreation = new Date();

    expect(result.created_at >= beforeCreation).toBe(true);
    expect(result.created_at <= afterCreation).toBe(true);
    expect(result.updated_at >= beforeCreation).toBe(true);
    expect(result.updated_at <= afterCreation).toBe(true);
  });
});