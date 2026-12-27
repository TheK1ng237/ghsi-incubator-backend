/**
 * Swagger/OpenAPI Configuration
 * API Documentation for GSHI Incubator
 */

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUiExpress from 'swagger-ui-express';
import path from 'path';
import { config } from '@/config';
import swaggerPaths from './swaggerRoutes';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'GSHI Incubator API',
      version: '1.0.0',
      description: `
# Green Startups Hive Incubator (GSHI) API Documentation

**GSHI** est un incubateur d'agritech basé à **Foumbot, Cameroun**, dédié à l'accompagnement des startups agricoles innovantes.

## Fonctionnalités principales

- 🔐 **Authentification & Autorisation** - JWT avec refresh tokens, rôles granulaires
- 👥 **Gestion des utilisateurs** - Fondateurs, mentors, investisseurs, partenaires
- 🚀 **Startups & Programmes** - Candidatures, cohortes, suivi de progression
- 🤝 **Mentorat** - Mise en relation, suivi de sessions, objectifs
- 📅 **Événements** - Workshops, pitch days, networking, inscriptions
- 📰 **Actualités & Ressources** - Articles, guides, templates, études de cas
- 📊 **Métriques & Tableaux de bord** - KPIs, tableaux de bord analytiques

## Authentification

L'API utilise des **JWT (JSON Web Tokens)** pour l'authentification.

### Headers requis
\`\`\`
Authorization: Bearer <access_token>
\`\`\`

### Rôles utilisateurs
- \`ADMIN\` - Accès complet à l'administration
- \`MANAGER\` - Gestion des programmes, startups, équipe
- \`MENTOR\` - Mentorat, événements, ressources
- \`STARTUP_FOUNDER\` - Profil startup, candidatures, métriques
- \`INVESTOR\` - Accès aux pitchs, données startups
- \`PARTNER\` - Accès partenaires, événements

## Codes de réponse

| Code | Description |
|------|-------------|
| 200 | Succès |
| 201 | Créé avec succès |
| 400 | Requête invalide |
| 401 | Non authentifié |
| 403 | Accès refusé |
| 404 | Ressource non trouvée |
| 409 | Conflit (ex: email existe déjà) |
| 422 | Erreur de validation |
| 429 | Trop de requêtes |
| 500 | Erreur serveur |

## Pagination

Les endpoints de liste supportent la pagination :
\`\`\`
?page=1&limit=10&sortBy=createdAt&sortOrder=desc
\`\`\`

## Filtrage

Utilisez les paramètres de requête pour filtrer :
\`\`\`
?status=ACTIVE&stage=GROWTH&sectorId=xxx
\`\`\`

## Rate Limiting

- **100 requêtes par 15 minutes** par IP
- Headers de réponse : \`X-RateLimit-Limit\`, \`X-RateLimit-Remaining\`, \`X-RateLimit-Reset\`

## Support

- 📧 Email: support@gshi.cm
- 🌐 Site: https://gshi.cm
- 📍 Adresse: Foumbot, Cameroun
      `,
      contact: {
        name: 'GSHI Incubator Team',
        email: 'support@gshi.cm',
        url: 'https://gshi.cm',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url: `${config.appUrl}${config.apiPrefix}`,
        description: 'Development Server',
      },
      {
        url: 'https://api.gshi.cm/api/v1',
        description: 'Production Server',
      },
    ],
    paths: swaggerPaths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT Access Token obtenu via /auth/login',
        },
        refreshToken: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT Refresh Token pour obtenir un nouveau access token',
        },
      },
      schemas: {
        // Common schemas
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Erreur de validation' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        Success: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Opération réussie' },
            data: { type: 'object' },
          },
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'array', items: { type: 'object' } },
            meta: {
              type: 'object',
              properties: {
                page: { type: 'integer', example: 1 },
                limit: { type: 'integer', example: 10 },
                total: { type: 'integer', example: 100 },
                totalPages: { type: 'integer', example: 10 },
                hasNext: { type: 'boolean', example: true },
                hasPrev: { type: 'boolean', example: false },
              },
            },
          },
        },
        // User schemas
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            email: { type: 'string', format: 'email' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            phone: { type: 'string', nullable: true },
            avatar: { type: 'string', nullable: true },
            role: { type: 'string', enum: ['ADMIN', 'MANAGER', 'MENTOR', 'STARTUP_FOUNDER', 'INVESTOR', 'PARTNER'] },
            status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED'] },
            emailVerified: { type: 'boolean' },
            lastLoginAt: { type: 'string', format: 'date-time', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        UserCreate: {
          type: 'object',
          required: ['email', 'password', 'firstName', 'lastName'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            firstName: { type: 'string', minLength: 1 },
            lastName: { type: 'string', minLength: 1 },
            phone: { type: 'string' },
            role: { type: 'string', enum: ['ADMIN', 'MANAGER', 'MENTOR', 'STARTUP_FOUNDER', 'INVESTOR', 'PARTNER'] },
          },
        },
        UserUpdate: {
          type: 'object',
          properties: {
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            phone: { type: 'string' },
            avatar: { type: 'string' },
            role: { type: 'string', enum: ['ADMIN', 'MANAGER', 'MENTOR', 'STARTUP_FOUNDER', 'INVESTOR', 'PARTNER'] },
            status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED'] },
          },
        },
        // Auth schemas
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' },
            rememberMe: { type: 'boolean', default: false },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['email', 'password', 'firstName', 'lastName'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            firstName: { type: 'string', minLength: 1 },
            lastName: { type: 'string', minLength: 1 },
            phone: { type: 'string' },
            role: { type: 'string', enum: ['STARTUP_FOUNDER', 'MENTOR', 'INVESTOR', 'PARTNER'], default: 'STARTUP_FOUNDER' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Connexion réussie' },
            data: {
              type: 'object',
              properties: {
                user: { $ref: '#/components/schemas/User' },
                accessToken: { type: 'string' },
                refreshToken: { type: 'string' },
                expiresIn: { type: 'integer', example: 900 },
              },
            },
          },
        },
        RefreshTokenRequest: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string' },
          },
        },
        // Startup schemas
        Startup: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            name: { type: 'string' },
            slug: { type: 'string' },
            tagline: { type: 'string', nullable: true },
            description: { type: 'string' },
            problem: { type: 'string' },
            solution: { type: 'string' },
            targetMarket: { type: 'string' },
            businessModel: { type: 'string' },
            traction: { type: 'string' },
            stage: { type: 'string', enum: ['IDEATION', 'VALIDATION', 'MVP', 'GROWTH', 'SCALE'] },
            status: { type: 'string', enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'GRADUATED', 'ACTIVE', 'INACTIVE'] },
            foundedAt: { type: 'string', format: 'date-time', nullable: true },
            website: { type: 'string', nullable: true },
            linkedinUrl: { type: 'string', nullable: true },
            twitterUrl: { type: 'string', nullable: true },
            facebookUrl: { type: 'string', nullable: true },
            logo: { type: 'string', nullable: true },
            coverImage: { type: 'string', nullable: true },
            location: { type: 'string' },
            employeeCount: { type: 'integer' },
            revenue: { type: 'number', nullable: true },
            fundingRaised: { type: 'number' },
            lookingForFunding: { type: 'boolean' },
            fundingAmount: { type: 'number', nullable: true },
            equityOffered: { type: 'number', nullable: true },
            founderId: { type: 'string' },
            sectorId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        StartupCreate: {
          type: 'object',
          required: ['name', 'description', 'problem', 'solution', 'targetMarket', 'businessModel', 'sectorId'],
          properties: {
            name: { type: 'string', minLength: 2 },
            tagline: { type: 'string', maxLength: 160 },
            description: { type: 'string', minLength: 50 },
            problem: { type: 'string', minLength: 50 },
            solution: { type: 'string', minLength: 50 },
            targetMarket: { type: 'string', minLength: 50 },
            businessModel: { type: 'string', minLength: 50 },
            traction: { type: 'string' },
            stage: { type: 'string', enum: ['IDEATION', 'VALIDATION', 'MVP', 'GROWTH', 'SCALE'], default: 'IDEATION' },
            foundedAt: { type: 'string', format: 'date' },
            website: { type: 'string', format: 'uri' },
            linkedinUrl: { type: 'string', format: 'uri' },
            twitterUrl: { type: 'string', format: 'uri' },
            facebookUrl: { type: 'string', format: 'uri' },
            location: { type: 'string', default: 'Foumbot, Cameroon' },
            employeeCount: { type: 'integer', minimum: 1, default: 1 },
            revenue: { type: 'number', minimum: 0 },
            fundingRaised: { type: 'number', minimum: 0, default: 0 },
            lookingForFunding: { type: 'boolean', default: false },
            fundingAmount: { type: 'number', minimum: 0 },
            equityOffered: { type: 'number', minimum: 0, maximum: 100 },
            sectorId: { type: 'string' },
          },
        },
        StartupUpdate: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            tagline: { type: 'string' },
            description: { type: 'string' },
            problem: { type: 'string' },
            solution: { type: 'string' },
            targetMarket: { type: 'string' },
            businessModel: { type: 'string' },
            traction: { type: 'string' },
            stage: { type: 'string', enum: ['IDEATION', 'VALIDATION', 'MVP', 'GROWTH', 'SCALE'] },
            status: { type: 'string', enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'GRADUATED', 'ACTIVE', 'INACTIVE'] },
            foundedAt: { type: 'string', format: 'date' },
            website: { type: 'string' },
            linkedinUrl: { type: 'string' },
            twitterUrl: { type: 'string' },
            facebookUrl: { type: 'string' },
            logo: { type: 'string' },
            coverImage: { type: 'string' },
            location: { type: 'string' },
            employeeCount: { type: 'integer' },
            revenue: { type: 'number' },
            fundingRaised: { type: 'number' },
            lookingForFunding: { type: 'boolean' },
            fundingAmount: { type: 'number' },
            equityOffered: { type: 'number' },
            sectorId: { type: 'string' },
          },
        },
        // Sector schemas
        Sector: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            name: { type: 'string' },
            slug: { type: 'string' },
            description: { type: 'string' },
            icon: { type: 'string', nullable: true },
            color: { type: 'string', nullable: true },
            isActive: { type: 'boolean' },
            sortOrder: { type: 'integer' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        // Partner schemas
        Partner: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            name: { type: 'string' },
            slug: { type: 'string' },
            logoUrl: { type: 'string', format: 'uri' },
            websiteUrl: { type: 'string', format: 'uri', nullable: true },
            description: { type: 'string', nullable: true },
            isActive: { type: 'boolean' },
            sortOrder: { type: 'integer' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        // Program schemas
        Program: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            name: { type: 'string' },
            slug: { type: 'string' },
            type: { type: 'string', enum: ['INCUBATION', 'ACCELERATION', 'PRE_INCUBATION', 'MENTORSHIP', 'TRAINING'] },
            status: { type: 'string', enum: ['DRAFT', 'OPEN_FOR_APPLICATIONS', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] },
            description: { type: 'string' },
            objectives: { type: 'string' },
            curriculum: { type: 'string' },
            benefits: { type: 'string' },
            requirements: { type: 'string' },
            durationWeeks: { type: 'integer' },
            maxParticipants: { type: 'integer' },
            startDate: { type: 'string', format: 'date-time', nullable: true },
            endDate: { type: 'string', format: 'date-time', nullable: true },
            applicationOpen: { type: 'string', format: 'date-time', nullable: true },
            applicationClose: { type: 'string', format: 'date-time', nullable: true },
            location: { type: 'string' },
            isHybrid: { type: 'boolean' },
            onlinePlatform: { type: 'string', nullable: true },
            coverImage: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        // Application schemas
        Application: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            status: { type: 'string', enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'INTERVIEW_SCHEDULED', 'ACCEPTED', 'REJECTED', 'WAITLISTED', 'WITHDRAWN'] },
            answers: { type: 'object' },
            pitchDeckUrl: { type: 'string', nullable: true },
            videoUrl: { type: 'string', nullable: true },
            motivation: { type: 'string' },
            whyThisProgram: { type: 'string' },
            submittedAt: { type: 'string', format: 'date-time', nullable: true },
            reviewedAt: { type: 'string', format: 'date-time', nullable: true },
            reviewedBy: { type: 'string', nullable: true },
            reviewNotes: { type: 'string', nullable: true },
            score: { type: 'number', nullable: true },
            userId: { type: 'string' },
            startupId: { type: 'string' },
            programId: { type: 'string' },
            cohortId: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        // Event schemas
        Event: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            title: { type: 'string' },
            slug: { type: 'string' },
            type: { type: 'string', enum: ['WORKSHOP', 'NETWORKING', 'PITCH_DAY', 'DEMO_DAY', 'TRAINING_SESSION', 'MENTORING_SESSION', 'CONFERENCE', 'HACKATHON'] },
            status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] },
            description: { type: 'string' },
            shortDescription: { type: 'string' },
            startDate: { type: 'string', format: 'date-time' },
            endDate: { type: 'string', format: 'date-time' },
            timezone: { type: 'string' },
            location: { type: 'string', nullable: true },
            isOnline: { type: 'boolean' },
            meetingUrl: { type: 'string', nullable: true },
            maxAttendees: { type: 'integer', nullable: true },
            coverImage: { type: 'string', nullable: true },
            requiresRegistration: { type: 'boolean' },
            registrationDeadline: { type: 'string', format: 'date-time', nullable: true },
            programId: { type: 'string', nullable: true },
            createdBy: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        // News schemas
        News: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            title: { type: 'string' },
            slug: { type: 'string' },
            type: { type: 'string', enum: ['ANNOUNCEMENT', 'SUCCESS_STORY', 'EVENT_RECAP', 'PARTNER_NEWS', 'INDUSTRY_INSIGHT'] },
            excerpt: { type: 'string' },
            content: { type: 'string' },
            coverImage: { type: 'string', nullable: true },
            authorId: { type: 'string' },
            isPublished: { type: 'boolean' },
            publishedAt: { type: 'string', format: 'date-time', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        // Resource schemas
        Resource: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            title: { type: 'string' },
            slug: { type: 'string' },
            type: { type: 'string', enum: ['DOCUMENT', 'TEMPLATE', 'GUIDE', 'VIDEO', 'TOOL', 'CASE_STUDY'] },
            description: { type: 'string' },
            url: { type: 'string' },
            fileSize: { type: 'integer', nullable: true },
            mimeType: { type: 'string', nullable: true },
            tags: { type: 'array', items: { type: 'string' } },
            isPublic: { type: 'boolean' },
            downloadCount: { type: 'integer' },
            authorId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        // Contact schemas
        Contact: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'cuid' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string', nullable: true },
            subject: { type: 'string' },
            message: { type: 'string' },
            status: { type: 'string', enum: ['NEW', 'READ', 'IN_PROGRESS', 'RESOLVED', 'SPAM'] },
            assignedTo: { type: 'string', nullable: true },
            notes: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        ContactCreate: {
          type: 'object',
          required: ['firstName', 'lastName', 'email', 'subject', 'message'],
          properties: {
            firstName: { type: 'string', minLength: 1 },
            lastName: { type: 'string', minLength: 1 },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string' },
            subject: { type: 'string', minLength: 5 },
            message: { type: 'string', minLength: 20 },
          },
        },
      },
    },
    tags: [
      { name: 'System', description: 'Santé et statut de l’API' },
      { name: 'Authentication', description: 'Authentification et autorisation' },
      { name: 'Users', description: 'Gestion des utilisateurs' },
      { name: 'Startups', description: 'Gestion des startups' },
      { name: 'Sectors', description: 'Secteurs d\'activité' },
      { name: 'Partners', description: 'Partenaires de GSHI' },
      { name: 'Programs', description: 'Programmes d\'incubation/accélération' },
      { name: 'Applications', description: 'Candidatures aux programmes' },
      { name: 'Mentorship', description: 'Mentorat et accompagnement' },
      { name: 'Events', description: 'Événements et inscriptions' },
      { name: 'News', description: 'Actualités et articles' },
      { name: 'Resources', description: 'Ressources et documents' },
      { name: 'Contacts', description: 'Formulaire de contact' },
      { name: 'Dashboard', description: 'Tableaux de bord et analytics' },
      { name: 'Admin', description: 'Administration (réservé ADMIN/MANAGER)' },
    ],
  },
  apis: [
    path.resolve(__dirname, '../routes/**/*.ts'),
    path.resolve(__dirname, '../controllers/**/*.ts'),
  ],
};

export const swaggerSpec = swaggerJsdoc(options);
export const swaggerUi = swaggerUiExpress;