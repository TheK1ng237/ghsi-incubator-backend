import { z } from 'zod';
import { schemas } from '@/middleware/validation';

type ValidationSchema = keyof typeof schemas;

interface RouteDocumentation {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  path: string;
  tag: string;
  summary: string;
  auth?: boolean;
  roles?: string;
  body?: ValidationSchema;
  pagination?: boolean;
  paginatedResponse?: boolean;
}

const routes: RouteDocumentation[] = [
  { method: 'get', path: '/health', tag: 'System', summary: 'Vérifier l’état de l’API' },

  { method: 'post', path: '/auth/register', tag: 'Authentication', summary: 'Créer un compte utilisateur', body: 'register' },
  { method: 'post', path: '/auth/login', tag: 'Authentication', summary: 'Se connecter et obtenir des tokens', body: 'login' },
  { method: 'post', path: '/auth/refresh', tag: 'Authentication', summary: 'Renouveler les tokens', body: 'refreshToken' },
  { method: 'post', path: '/auth/forgot-password', tag: 'Authentication', summary: 'Demander un lien de réinitialisation du mot de passe', body: 'forgotPassword' },
  { method: 'post', path: '/auth/reset-password', tag: 'Authentication', summary: 'Réinitialiser le mot de passe', body: 'resetPassword' },
  { method: 'post', path: '/auth/logout', tag: 'Authentication', summary: 'Se déconnecter', auth: true },
  { method: 'post', path: '/auth/change-password', tag: 'Authentication', summary: 'Changer le mot de passe', auth: true, body: 'userPasswordUpdate' },
  { method: 'get', path: '/auth/me', tag: 'Authentication', summary: 'Obtenir le profil connecté', auth: true },

  { method: 'get', path: '/users', tag: 'Users', summary: 'Lister les utilisateurs', auth: true, roles: 'ADMIN ou MANAGER', pagination: true, paginatedResponse: true },
  { method: 'get', path: '/users/stats/overview', tag: 'Users', summary: 'Obtenir les statistiques utilisateurs', auth: true, roles: 'ADMIN ou MANAGER' },
  { method: 'get', path: '/users/:id', tag: 'Users', summary: 'Obtenir un utilisateur', auth: true, roles: 'ADMIN ou MANAGER' },
  { method: 'put', path: '/users/:id', tag: 'Users', summary: 'Modifier un utilisateur', auth: true, roles: 'ADMIN ou MANAGER', body: 'userUpdate' },
  { method: 'delete', path: '/users/:id', tag: 'Users', summary: 'Supprimer un utilisateur', auth: true, roles: 'ADMIN' },

  { method: 'get', path: '/startups', tag: 'Startups', summary: 'Lister les startups', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/startups/stats/overview', tag: 'Startups', summary: 'Obtenir les statistiques des startups', auth: true },
  { method: 'get', path: '/startups/slug/:slug', tag: 'Startups', summary: 'Obtenir une startup par son slug', auth: true },
  { method: 'get', path: '/startups/:id', tag: 'Startups', summary: 'Obtenir une startup par son identifiant', auth: true },
  { method: 'post', path: '/startups', tag: 'Startups', summary: 'Créer une startup', auth: true, body: 'startupCreate' },
  { method: 'put', path: '/startups/:id', tag: 'Startups', summary: 'Modifier une startup', auth: true, body: 'startupUpdate' },
  { method: 'post', path: '/startups/:id/submit', tag: 'Startups', summary: 'Soumettre une startup', auth: true },
  { method: 'delete', path: '/startups/:id', tag: 'Startups', summary: 'Supprimer une startup', auth: true, roles: 'ADMIN' },

  { method: 'get', path: '/sectors/active', tag: 'Sectors', summary: 'Lister les secteurs actifs' },
  { method: 'get', path: '/sectors', tag: 'Sectors', summary: 'Lister les secteurs', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/sectors/:id', tag: 'Sectors', summary: 'Obtenir un secteur', auth: true },
  { method: 'post', path: '/sectors', tag: 'Sectors', summary: 'Créer un secteur', auth: true, roles: 'ADMIN', body: 'sectorCreate' },
  { method: 'put', path: '/sectors/:id', tag: 'Sectors', summary: 'Modifier un secteur', auth: true, roles: 'ADMIN', body: 'sectorUpdate' },
  { method: 'delete', path: '/sectors/:id', tag: 'Sectors', summary: 'Supprimer un secteur', auth: true, roles: 'ADMIN' },

  { method: 'get', path: '/partners/active', tag: 'Partners', summary: 'Lister les partenaires actifs' },
  { method: 'get', path: '/partners', tag: 'Partners', summary: 'Lister les partenaires', auth: true, roles: 'ADMIN', pagination: true, paginatedResponse: true },
  { method: 'get', path: '/partners/:id', tag: 'Partners', summary: 'Obtenir un partenaire', auth: true, roles: 'ADMIN' },
  { method: 'post', path: '/partners', tag: 'Partners', summary: 'Créer un partenaire', auth: true, roles: 'ADMIN', body: 'partnerCreate' },
  { method: 'put', path: '/partners/:id', tag: 'Partners', summary: 'Modifier un partenaire', auth: true, roles: 'ADMIN', body: 'partnerUpdate' },
  { method: 'delete', path: '/partners/:id', tag: 'Partners', summary: 'Supprimer un partenaire', auth: true, roles: 'ADMIN' },

  { method: 'get', path: '/programs/open', tag: 'Programs', summary: 'Lister les programmes ouverts aux candidatures' },
  { method: 'get', path: '/programs', tag: 'Programs', summary: 'Lister les programmes', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/programs/:id', tag: 'Programs', summary: 'Obtenir un programme', auth: true },
  { method: 'post', path: '/programs', tag: 'Programs', summary: 'Créer un programme', auth: true, roles: 'ADMIN ou MANAGER', body: 'programCreate' },
  { method: 'put', path: '/programs/:id', tag: 'Programs', summary: 'Modifier un programme', auth: true, roles: 'ADMIN ou MANAGER', body: 'programUpdate' },
  { method: 'delete', path: '/programs/:id', tag: 'Programs', summary: 'Supprimer un programme', auth: true, roles: 'ADMIN' },
  { method: 'post', path: '/programs/:id/open', tag: 'Programs', summary: 'Ouvrir les candidatures d’un programme', auth: true, roles: 'ADMIN ou MANAGER' },
  { method: 'post', path: '/programs/:id/close', tag: 'Programs', summary: 'Fermer les candidatures d’un programme', auth: true, roles: 'ADMIN ou MANAGER' },

  { method: 'get', path: '/applications', tag: 'Applications', summary: 'Lister les candidatures', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/applications/my', tag: 'Applications', summary: 'Lister mes candidatures', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/applications/stats/overview', tag: 'Applications', summary: 'Obtenir les statistiques des candidatures', auth: true },
  { method: 'get', path: '/applications/:id', tag: 'Applications', summary: 'Obtenir une candidature', auth: true },
  { method: 'post', path: '/applications', tag: 'Applications', summary: 'Créer une candidature', auth: true, body: 'applicationCreate' },
  { method: 'put', path: '/applications/:id', tag: 'Applications', summary: 'Modifier une candidature', auth: true, body: 'applicationUpdate' },
  { method: 'post', path: '/applications/:id/submit', tag: 'Applications', summary: 'Soumettre une candidature', auth: true },
  { method: 'delete', path: '/applications/:id', tag: 'Applications', summary: 'Supprimer une candidature', auth: true },

  { method: 'get', path: '/mentorships/mentors', tag: 'Mentorship', summary: 'Lister les profils de mentors', pagination: true, paginatedResponse: true },
  { method: 'get', path: '/mentorships/mentors/:id', tag: 'Mentorship', summary: 'Obtenir un profil de mentor' },
  { method: 'post', path: '/mentorships/profile', tag: 'Mentorship', summary: 'Créer son profil de mentor', auth: true, roles: 'MENTOR', body: 'mentorProfileCreate' },
  { method: 'put', path: '/mentorships/profile', tag: 'Mentorship', summary: 'Modifier son profil de mentor', auth: true, roles: 'MENTOR', body: 'mentorProfileUpdate' },
  { method: 'get', path: '/mentorships', tag: 'Mentorship', summary: 'Lister les mentorats', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/mentorships/:id', tag: 'Mentorship', summary: 'Obtenir un mentorat', auth: true },
  { method: 'post', path: '/mentorships', tag: 'Mentorship', summary: 'Créer une demande de mentorat', auth: true, body: 'mentorshipCreate' },
  { method: 'put', path: '/mentorships/:id', tag: 'Mentorship', summary: 'Modifier un mentorat', auth: true, body: 'mentorshipUpdate' },
  { method: 'delete', path: '/mentorships/:id', tag: 'Mentorship', summary: 'Supprimer un mentorat', auth: true },

  { method: 'get', path: '/events/upcoming', tag: 'Events', summary: 'Lister les événements à venir' },
  { method: 'get', path: '/events/slug/:slug', tag: 'Events', summary: 'Obtenir un événement par son slug' },
  { method: 'get', path: '/events', tag: 'Events', summary: 'Lister les événements', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/events/:id', tag: 'Events', summary: 'Obtenir un événement', auth: true },
  { method: 'post', path: '/events', tag: 'Events', summary: 'Créer un événement', auth: true, roles: 'ADMIN ou MANAGER', body: 'eventCreate' },
  { method: 'put', path: '/events/:id', tag: 'Events', summary: 'Modifier un événement', auth: true, roles: 'ADMIN ou MANAGER', body: 'eventUpdate' },
  { method: 'delete', path: '/events/:id', tag: 'Events', summary: 'Supprimer un événement', auth: true, roles: 'ADMIN' },
  { method: 'post', path: '/events/:id/register', tag: 'Events', summary: 'S’inscrire à un événement', auth: true },
  { method: 'delete', path: '/events/:id/register', tag: 'Events', summary: 'Annuler son inscription à un événement', auth: true },
  { method: 'get', path: '/events/:id/registrations', tag: 'Events', summary: 'Lister les inscriptions à un événement', auth: true, pagination: true, paginatedResponse: true },

  { method: 'get', path: '/news/published', tag: 'News', summary: 'Lister les actualités publiées', pagination: true, paginatedResponse: true },
  { method: 'get', path: '/news/slug/:slug', tag: 'News', summary: 'Obtenir une actualité par son slug' },
  { method: 'get', path: '/news/types/list', tag: 'News', summary: 'Lister les types d’actualité' },
  { method: 'get', path: '/news', tag: 'News', summary: 'Lister les actualités', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/news/:id', tag: 'News', summary: 'Obtenir une actualité', auth: true },
  { method: 'post', path: '/news', tag: 'News', summary: 'Créer une actualité', auth: true, roles: 'ADMIN ou MANAGER', body: 'newsCreate' },
  { method: 'put', path: '/news/:id', tag: 'News', summary: 'Modifier une actualité', auth: true, body: 'newsUpdate' },
  { method: 'delete', path: '/news/:id', tag: 'News', summary: 'Supprimer une actualité', auth: true },

  { method: 'get', path: '/resources/public', tag: 'Resources', summary: 'Lister les ressources publiques', pagination: true, paginatedResponse: true },
  { method: 'get', path: '/resources/types/list', tag: 'Resources', summary: 'Lister les types de ressource' },
  { method: 'get', path: '/resources', tag: 'Resources', summary: 'Lister les ressources', auth: true, pagination: true, paginatedResponse: true },
  { method: 'get', path: '/resources/:id', tag: 'Resources', summary: 'Obtenir une ressource', auth: true },
  { method: 'post', path: '/resources/:id/download', tag: 'Resources', summary: 'Enregistrer le téléchargement d’une ressource', auth: true },
  { method: 'post', path: '/resources', tag: 'Resources', summary: 'Créer une ressource', auth: true, roles: 'ADMIN ou MANAGER', body: 'resourceCreate' },
  { method: 'put', path: '/resources/:id', tag: 'Resources', summary: 'Modifier une ressource', auth: true, body: 'resourceUpdate' },
  { method: 'delete', path: '/resources/:id', tag: 'Resources', summary: 'Supprimer une ressource', auth: true },

  { method: 'post', path: '/contacts', tag: 'Contacts', summary: 'Envoyer un message de contact', body: 'contactCreate' },
  { method: 'get', path: '/contacts', tag: 'Contacts', summary: 'Lister les messages de contact', auth: true, roles: 'ADMIN ou MANAGER', pagination: true, paginatedResponse: true },
  { method: 'get', path: '/contacts/stats/overview', tag: 'Contacts', summary: 'Obtenir les statistiques des messages', auth: true, roles: 'ADMIN ou MANAGER' },
  { method: 'get', path: '/contacts/:id', tag: 'Contacts', summary: 'Obtenir un message de contact', auth: true, roles: 'ADMIN ou MANAGER' },
  { method: 'put', path: '/contacts/:id', tag: 'Contacts', summary: 'Modifier un message de contact', auth: true, roles: 'ADMIN ou MANAGER', body: 'contactUpdate' },
  { method: 'delete', path: '/contacts/:id', tag: 'Contacts', summary: 'Supprimer un message de contact', auth: true, roles: 'ADMIN ou MANAGER' },

  { method: 'get', path: '/dashboard/overview', tag: 'Dashboard', summary: 'Obtenir les indicateurs du tableau de bord', auth: true },
  { method: 'get', path: '/dashboard/startups/metrics', tag: 'Dashboard', summary: 'Obtenir les métriques des startups', auth: true },
  { method: 'get', path: '/dashboard/programs/stats', tag: 'Dashboard', summary: 'Obtenir les statistiques des programmes', auth: true, roles: 'ADMIN ou MANAGER' },
  { method: 'get', path: '/dashboard/events/stats', tag: 'Dashboard', summary: 'Obtenir les statistiques des événements', auth: true, roles: 'ADMIN ou MANAGER' },
];

function toOpenApiSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodDefault) return toOpenApiSchema(schema._def.innerType);
  if (schema instanceof z.ZodNullable) {
    return { ...toOpenApiSchema(schema.unwrap()), nullable: true };
  }
  if (schema instanceof z.ZodEffects) {
    return toOpenApiSchema(schema.innerType());
  }
  if (schema instanceof z.ZodUnion) return { oneOf: schema.options.map(toOpenApiSchema) };
  if (schema instanceof z.ZodLiteral) return { type: typeof schema.value, enum: [schema.value] };
  if (schema instanceof z.ZodString) {
    const output: Record<string, unknown> = { type: 'string' };
    for (const check of schema._def.checks) {
      if (check.kind === 'min') output.minLength = check.value;
      if (check.kind === 'max') output.maxLength = check.value;
      if (check.kind === 'email') output.format = 'email';
      if (check.kind === 'url') output.format = 'uri';
      if (check.kind === 'datetime') output.format = 'date-time';
    }
    return output;
  }
  if (schema instanceof z.ZodNumber) {
    const output: Record<string, unknown> = { type: 'number' };
    for (const check of schema._def.checks) {
      if (check.kind === 'int') output.type = 'integer';
      if (check.kind === 'min') output.minimum = check.value;
      if (check.kind === 'max') output.maximum = check.value;
    }
    return output;
  }
  if (schema instanceof z.ZodBoolean) return { type: 'boolean' };
  if (schema instanceof z.ZodArray) return { type: 'array', items: toOpenApiSchema(schema.element) };
  if (schema instanceof z.ZodEnum) return { type: 'string', enum: schema.options };
  if (schema instanceof z.ZodObject) {
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [key, value] of Object.entries(schema.shape) as [string, z.ZodTypeAny][]) {
      properties[key] = toOpenApiSchema(value);
      if (!isOptionalSchema(value)) required.push(key);
    }
    return { type: 'object', properties, ...(required.length ? { required } : {}) };
  }
  if (schema instanceof z.ZodRecord) return { type: 'object', additionalProperties: toOpenApiSchema(schema._def.valueType) };
  if (schema instanceof z.ZodAny || schema instanceof z.ZodUnknown) return {};
  return {};
}

function isOptionalSchema(schema: z.ZodTypeAny): boolean {
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodDefault) return true;
  if (schema instanceof z.ZodEffects) return isOptionalSchema(schema.innerType());
  if (schema instanceof z.ZodUnion) return schema.options.some(isOptionalSchema);
  return false;
}

function getRequestBody(name: ValidationSchema) {
  const validationSchema = schemas[name];
  if (!(validationSchema instanceof z.ZodObject)) return undefined;
  const bodySchema = (validationSchema.shape as z.ZodRawShape).body;
  if (!bodySchema) return undefined;

  return {
    required: true,
    content: {
      'application/json': {
        schema: toOpenApiSchema(bodySchema),
      },
    },
  };
}

const paths: Record<string, Record<string, unknown>> = {};
const responseSchemasByTag: Record<string, string> = {
  Users: 'User',
  Startups: 'Startup',
  Sectors: 'Sector',
  Partners: 'Partner',
  Programs: 'Program',
  Applications: 'Application',
  Events: 'Event',
  News: 'News',
  Resources: 'Resource',
  Contacts: 'Contact',
};

for (const route of routes) {
  const path = route.path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
  const parameters: Record<string, unknown>[] = [...route.path.matchAll(/:([A-Za-z0-9_]+)/g)].map(([, name]) => ({
    name,
    in: 'path',
    required: true,
    schema: { type: 'string', ...(name === 'id' ? { format: 'cuid' } : {}) },
  }));

  if (route.pagination) {
    parameters.push(
      { name: 'page', in: 'query', required: false, schema: { type: 'integer', minimum: 1, default: 1 } },
      { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
      { name: 'sortBy', in: 'query', required: false, schema: { type: 'string' } },
      { name: 'sortOrder', in: 'query', required: false, schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
    );
  }

  const isEntityResponse = Boolean(route.body)
    || (route.method === 'get' && /:[A-Za-z0-9_]+/.test(route.path));
  const entitySchema = isEntityResponse ? responseSchemasByTag[route.tag] : undefined;
  const successSchema = route.paginatedResponse
    ? { $ref: '#/components/schemas/PaginatedResponse' }
    : route.tag === 'Authentication' && ['/auth/register', '/auth/login', '/auth/refresh'].includes(route.path)
      ? { $ref: '#/components/schemas/AuthResponse' }
      : entitySchema
        ? {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { $ref: `#/components/schemas/${entitySchema}` },
          },
        }
        : { $ref: '#/components/schemas/Success' };

  const responses: Record<string, unknown> = {
    '2XX': {
      description: 'Opération réussie',
      content: {
        'application/json': {
          schema: successSchema,
        },
      },
    },
    '400': {
      description: 'Données invalides',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
    '500': {
      description: 'Erreur interne du serveur',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
  };
  if (route.auth) {
    responses['401'] = {
      description: 'Authentification requise ou token invalide',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    };
  }
  if (parameters.some(parameter => parameter.in === 'path')) {
    responses['404'] = {
      description: 'Ressource introuvable',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    };
  }

  const operation: Record<string, unknown> = {
    tags: [route.tag],
    summary: route.summary,
    operationId: `${route.method}_${route.path.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
    ...(route.roles ? { description: `Rôles autorisés : ${route.roles}.` } : {}),
    ...(route.auth ? { security: [{ bearerAuth: [] }] } : {}),
    ...(parameters.length ? { parameters } : {}),
    ...(route.body ? { requestBody: getRequestBody(route.body) } : {}),
    responses,
  };

  paths[path] ??= {};
  paths[path][route.method] = operation;
}

export default paths;
