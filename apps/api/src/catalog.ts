import type { Express } from 'express';
import { CATALOG_RESOURCES } from '@clearcampus/types';
import { catalogQueries, onboardingQuery, emptyQuerySchema } from '@clearcampus/validation';
import { CatalogCursorError, type CatalogRepository } from '@clearcampus/database';
import { HttpError } from './errors.js';
export function registerCatalog(app: Express, catalog?: CatalogRepository) {
  const repository = () => {
    if (!catalog) throw new HttpError(503, 'CATALOG_UNAVAILABLE', 'Catalog not configured');
    return catalog;
  };
  for (const resource of CATALOG_RESOURCES) {
    app.get('/api/v1/catalog/' + resource, async (req, res) => {
      const result = catalogQueries[resource].safeParse(req.query);
      if (!result.success) throw new HttpError(400, 'INVALID_QUERY', 'Invalid catalog filters');
      try {
        res.json(await repository().list(resource, result.data));
      } catch (error) {
        if (error instanceof CatalogCursorError)
          throw new HttpError(400, 'INVALID_CURSOR', error.message);
        throw error;
      }
    });
  }
  app.get('/api/v1/catalog/releases', async (req, res) => {
    if (!emptyQuerySchema.safeParse(req.query).success)
      throw new HttpError(400, 'INVALID_QUERY', 'Unexpected query parameters');
    res.json({ items: await repository().releases() });
  });
  app.get('/api/v1/catalog/onboarding-eligibility', async (req, res) => {
    const parsed = onboardingQuery.safeParse(req.query);
    if (!parsed.success)
      throw new HttpError(400, 'INVALID_QUERY', 'College and qualifying authority required');
    const { collegeId, authorityId, programId } = parsed.data;
    res.json(await repository().onboarding(collegeId, authorityId, programId));
  });
}
