import { 
  pgTable, 
  text, 
  timestamp, 
  boolean, 
  numeric, 
  integer, 
  jsonb, 
  serial,
  pgEnum
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const propertyTypeEnum = pgEnum('property_type', ['apartment', 'house', 'condo', 'townhouse', 'villa', 'studio']);
export const authProviderEnum = pgEnum('auth_provider', ['google', 'facebook', 'email']);
export const inquiryStatusEnum = pgEnum('inquiry_status', ['pending', 'responded', 'closed']);
export const interactionActionEnum = pgEnum('interaction_action', ['liked', 'skipped']);

// Users table
export const usersTable = pgTable('users', {
  id: text('id').primaryKey(), // UUID
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  profile_picture_url: text('profile_picture_url'),
  auth_provider: authProviderEnum('auth_provider').notNull(),
  auth_provider_id: text('auth_provider_id').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// User preferences table
export const userPreferencesTable = pgTable('user_preferences', {
  id: serial('id').primaryKey(),
  user_id: text('user_id').references(() => usersTable.id, { onDelete: 'cascade' }).notNull(),
  min_price: numeric('min_price', { precision: 10, scale: 2 }),
  max_price: numeric('max_price', { precision: 10, scale: 2 }),
  preferred_locations: jsonb('preferred_locations'), // Array of strings
  property_types: jsonb('property_types'), // Array of property types
  min_bedrooms: integer('min_bedrooms'),
  max_bedrooms: integer('max_bedrooms'),
  preferred_amenities: jsonb('preferred_amenities'), // Array of strings
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Properties table
export const propertiesTable = pgTable('properties', {
  id: text('id').primaryKey(), // UUID
  title: text('title').notNull(),
  description: text('description').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  location: text('location').notNull(),
  city: text('city').notNull(),
  country: text('country').notNull(),
  latitude: numeric('latitude', { precision: 10, scale: 8 }),
  longitude: numeric('longitude', { precision: 11, scale: 8 }),
  property_type: propertyTypeEnum('property_type').notNull(),
  bedrooms: integer('bedrooms').notNull(),
  bathrooms: integer('bathrooms').notNull(),
  area_sqft: numeric('area_sqft', { precision: 10, scale: 2 }),
  amenities: jsonb('amenities').notNull(), // Array of strings
  owner_name: text('owner_name').notNull(),
  owner_email: text('owner_email').notNull(),
  owner_phone: text('owner_phone'),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Property images table
export const propertyImagesTable = pgTable('property_images', {
  id: text('id').primaryKey(), // UUID
  property_id: text('property_id').references(() => propertiesTable.id, { onDelete: 'cascade' }).notNull(),
  image_url: text('image_url').notNull(),
  is_cover: boolean('is_cover').default(false).notNull(),
  sort_order: integer('sort_order').default(0).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// User property interactions table (swipes)
export const userPropertyInteractionsTable = pgTable('user_property_interactions', {
  id: text('id').primaryKey(), // UUID
  user_id: text('user_id').references(() => usersTable.id, { onDelete: 'cascade' }).notNull(),
  property_id: text('property_id').references(() => propertiesTable.id, { onDelete: 'cascade' }).notNull(),
  action: interactionActionEnum('action').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// User favorites table
export const userFavoritesTable = pgTable('user_favorites', {
  id: text('id').primaryKey(), // UUID
  user_id: text('user_id').references(() => usersTable.id, { onDelete: 'cascade' }).notNull(),
  property_id: text('property_id').references(() => propertiesTable.id, { onDelete: 'cascade' }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Property inquiries table
export const propertyInquiriesTable = pgTable('property_inquiries', {
  id: text('id').primaryKey(), // UUID
  property_id: text('property_id').references(() => propertiesTable.id, { onDelete: 'cascade' }).notNull(),
  user_id: text('user_id').references(() => usersTable.id, { onDelete: 'cascade' }).notNull(),
  user_name: text('user_name').notNull(),
  user_email: text('user_email').notNull(),
  user_phone: text('user_phone'),
  message: text('message').notNull(),
  status: inquiryStatusEnum('status').default('pending').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Relations
export const usersRelations = relations(usersTable, ({ one, many }) => ({
  preferences: one(userPreferencesTable),
  interactions: many(userPropertyInteractionsTable),
  favorites: many(userFavoritesTable),
  inquiries: many(propertyInquiriesTable)
}));

export const userPreferencesRelations = relations(userPreferencesTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [userPreferencesTable.user_id],
    references: [usersTable.id]
  })
}));

export const propertiesRelations = relations(propertiesTable, ({ many }) => ({
  images: many(propertyImagesTable),
  interactions: many(userPropertyInteractionsTable),
  favorites: many(userFavoritesTable),
  inquiries: many(propertyInquiriesTable)
}));

export const propertyImagesRelations = relations(propertyImagesTable, ({ one }) => ({
  property: one(propertiesTable, {
    fields: [propertyImagesTable.property_id],
    references: [propertiesTable.id]
  })
}));

export const userPropertyInteractionsRelations = relations(userPropertyInteractionsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [userPropertyInteractionsTable.user_id],
    references: [usersTable.id]
  }),
  property: one(propertiesTable, {
    fields: [userPropertyInteractionsTable.property_id],
    references: [propertiesTable.id]
  })
}));

export const userFavoritesRelations = relations(userFavoritesTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [userFavoritesTable.user_id],
    references: [usersTable.id]
  }),
  property: one(propertiesTable, {
    fields: [userFavoritesTable.property_id],
    references: [propertiesTable.id]
  })
}));

export const propertyInquiriesRelations = relations(propertyInquiriesTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [propertyInquiriesTable.user_id],
    references: [usersTable.id]
  }),
  property: one(propertiesTable, {
    fields: [propertyInquiriesTable.property_id],
    references: [propertiesTable.id]
  })
}));

// Export all tables for relation queries
export const tables = {
  users: usersTable,
  userPreferences: userPreferencesTable,
  properties: propertiesTable,
  propertyImages: propertyImagesTable,
  userPropertyInteractions: userPropertyInteractionsTable,
  userFavorites: userFavoritesTable,
  propertyInquiries: propertyInquiriesTable
};

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
export type UserPreferences = typeof userPreferencesTable.$inferSelect;
export type NewUserPreferences = typeof userPreferencesTable.$inferInsert;
export type Property = typeof propertiesTable.$inferSelect;
export type NewProperty = typeof propertiesTable.$inferInsert;
export type PropertyImage = typeof propertyImagesTable.$inferSelect;
export type NewPropertyImage = typeof propertyImagesTable.$inferInsert;
export type UserPropertyInteraction = typeof userPropertyInteractionsTable.$inferSelect;
export type NewUserPropertyInteraction = typeof userPropertyInteractionsTable.$inferInsert;
export type UserFavorite = typeof userFavoritesTable.$inferSelect;
export type NewUserFavorite = typeof userFavoritesTable.$inferInsert;
export type PropertyInquiry = typeof propertyInquiriesTable.$inferSelect;
export type NewPropertyInquiry = typeof propertyInquiriesTable.$inferInsert;