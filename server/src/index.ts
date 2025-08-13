import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import {
  createUserInputSchema,
  getUserInputSchema,
  updateUserPreferencesInputSchema,
  createPropertyInputSchema,
  updatePropertyInputSchema,
  getPropertyInputSchema,
  addPropertyImageInputSchema,
  userPropertyInteractionInputSchema,
  createPropertyInquiryInputSchema,
  propertySearchFiltersSchema,
  resetUserInteractionsInputSchema
} from './schema';

// Import handlers
import { createUser } from './handlers/create_user';
import { getUser } from './handlers/get_user';
import { updateUserPreferences } from './handlers/update_user_preferences';
import { getUserPreferences } from './handlers/get_user_preferences';
import { createProperty } from './handlers/create_property';
import { updateProperty } from './handlers/update_property';
import { getProperty } from './handlers/get_property';
import { getPropertiesForSwipe } from './handlers/get_properties_for_swipe';
import { getAllProperties } from './handlers/get_all_properties';
import { addPropertyImage } from './handlers/add_property_image';
import { getPropertyImages } from './handlers/get_property_images';
import { recordPropertyInteraction } from './handlers/record_property_interaction';
import { addToFavorites } from './handlers/add_to_favorites';
import { removeFromFavorites } from './handlers/remove_from_favorites';
import { getUserFavorites } from './handlers/get_user_favorites';
import { createPropertyInquiry } from './handlers/create_property_inquiry';
import { getPropertyInquiries } from './handlers/get_property_inquiries';
import { getAllInquiries } from './handlers/get_all_inquiries';
import { resetUserInteractions } from './handlers/reset_user_interactions';
import { deleteProperty } from './handlers/delete_property';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User management
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),

  getUser: publicProcedure
    .input(getUserInputSchema)
    .query(({ input }) => getUser(input)),

  // User preferences
  updateUserPreferences: publicProcedure
    .input(updateUserPreferencesInputSchema)
    .mutation(({ input }) => updateUserPreferences(input)),

  getUserPreferences: publicProcedure
    .input(getUserInputSchema)
    .query(({ input }) => getUserPreferences(input)),

  // Property management
  createProperty: publicProcedure
    .input(createPropertyInputSchema)
    .mutation(({ input }) => createProperty(input)),

  updateProperty: publicProcedure
    .input(updatePropertyInputSchema)
    .mutation(({ input }) => updateProperty(input)),

  getProperty: publicProcedure
    .input(getPropertyInputSchema)
    .query(({ input }) => getProperty(input)),

  getAllProperties: publicProcedure
    .query(() => getAllProperties()),

  deleteProperty: publicProcedure
    .input(getPropertyInputSchema)
    .mutation(({ input }) => deleteProperty(input)),

  // Property images
  addPropertyImage: publicProcedure
    .input(addPropertyImageInputSchema)
    .mutation(({ input }) => addPropertyImage(input)),

  getPropertyImages: publicProcedure
    .input(getPropertyInputSchema)
    .query(({ input }) => getPropertyImages(input)),

  // Swipe functionality
  getPropertiesForSwipe: publicProcedure
    .input(propertySearchFiltersSchema)
    .query(({ input }) => getPropertiesForSwipe(input)),

  recordPropertyInteraction: publicProcedure
    .input(userPropertyInteractionInputSchema)
    .mutation(({ input }) => recordPropertyInteraction(input)),

  // Favorites management
  addToFavorites: publicProcedure
    .input(userPropertyInteractionInputSchema)
    .mutation(({ input }) => addToFavorites(input)),

  removeFromFavorites: publicProcedure
    .input(userPropertyInteractionInputSchema)
    .mutation(({ input }) => removeFromFavorites(input)),

  getUserFavorites: publicProcedure
    .input(getUserInputSchema)
    .query(({ input }) => getUserFavorites(input)),

  // Property inquiries
  createPropertyInquiry: publicProcedure
    .input(createPropertyInquiryInputSchema)
    .mutation(({ input }) => createPropertyInquiry(input)),

  getPropertyInquiries: publicProcedure
    .input(getPropertyInputSchema)
    .query(({ input }) => getPropertyInquiries(input)),

  getAllInquiries: publicProcedure
    .query(() => getAllInquiries()),

  // Reset functionality
  resetUserInteractions: publicProcedure
    .input(resetUserInteractionsInputSchema)
    .mutation(({ input }) => resetUserInteractions(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`SwipeHomes TRPC server listening at port: ${port}`);
}

start();