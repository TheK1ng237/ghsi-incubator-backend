# Tutoriel Complet : GSHI Incubator Backend

> Guide pas à pas pour comprendre, installer, développer et déployer le backend GSHI

---

## 📚 Table des matières

1. [Introduction](#1-introduction)
2. [Installation Détaillée](#2-installation-détaillée)
3. [Architecture MVC Expliquée](#3-architecture-mvc-expliquée)
4. [Créer son Premier Endpoint](#4-créer-son-premier-endpoint)
5. [Authentification & Autorisation](#5-authentification--autorisation)
6. [Base de Données avec Prisma](#6-base-de-données-avec-prisma)
7. [Validation des Données](#7-validation-des-données)
8. [Gestion d'Erreurs](#8-gestion-derreurs)
9. [Tests & Qualité](#9-tests--qualité)
10. [Déploiement Production](#10-déploiement-production)
11. [FAQ & Dépannage](#11-faq--dépannage)

---

## 1. Introduction

### 1.1 Ce que vous allez apprendre

Ce tutoriel vous guidera à travers :
- ✅ La mise en place complète de l'environnement de développement
- ✅ La compréhension de l'architecture MVC du projet
- ✅ La création d'endpoints REST complets (CRUD)
- ✅ L'authentification JWT avec refresh tokens
- ✅ La gestion des permissions par rôles (RBAC)
- ✅ L'utilisation de Prisma ORM avec PostgreSQL
- ✅ La documentation automatique avec Swagger
- ✅ Le déploiement en production avec Docker

### 1.2 Prérequis Connaissances

- **JavaScript/TypeScript** : Niveau intermédiaire
- **Node.js/Express** : Notions de base (routes, middleware)
- **Bases de données** : SQL, relations, migrations
- **REST API** : Verbes HTTP, codes de statut, JSON
- **Git** : Commandes de base

### 1.3 Architecture Globale

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Frontend)                        │
│                    React/Next.js, Mobile, etc.                  │
└─────────────────────────────┬───────────────────────────────────┘
                              │ HTTPS/REST + JWT
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     EXPRESS SERVER (Port 3001)                  │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │
│  │   Auth      │ │  Rate Limit │ │   CORS      │ │  Helmet   │ │
│  │ Middleware  │ │ Middleware  │ │ Middleware  │ │ Security  │ │
│  └─────────────┘ └─────────────┘ └─────────────┘ └───────────┘ │
│                              │                                  │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    ROUTER PRINCIPAL                         │ │
│  │  /auth  /users  /startups  /programs  /applications  ...   │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                              │                                  │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │
│  │ Controllers │ │  Services   │ │  Prisma ORM │ │PostgreSQL │ │
│  │ (Business   │ │  (Logic)    │ │  (Data      │ │  (DB)     │ │
│  │  Logic)     │ │             │ │   Access)   │ │           │ │
│  └─────────────┘ └─────────────┘ └─────────────┘ └───────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Installation Détaillée

### 2.1 Installation des outils

```bash
# 1. Node.js 20+ (via nvm recommandé)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# 2. pnpm (gestionnaire de paquets rapide)
npm install -g pnpm

# 3. PostgreSQL 16 (ou Docker)
# Option A: Installation locale
# Ubuntu/Debian: sudo apt install postgresql-16 postgresql-client-16
# macOS: brew install postgresql@16
# Windows: Télécharger depuis postgresql.org

# Option B: Docker (plus simple)
docker run -d \
  --name gshi-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=gshi_incubator \
  -p 5432:5432 \
  -v postgres_data:/var/lib/postgresql/data \
  postgres:16-alpine

# 4. Redis (optionnel, pour sessions/cache)
docker run -d --name gshi-redis -p 6379:6379 redis:7-alpine
```

### 2.2 Configuration du projet

```bash
# 1. Aller dans le dossier backend
cd /chemin/vers/gshi-incubator/backend

# 2. Installer les dépendances
pnpm install

# 3. Copier et configurer l'environnement
cp .env.example .env
```

### 2.3 Configuration .env (Étape critique)

Ouvrez `.env` et modifiez **au minimum** ces valeurs :

```env
# === OBLIGATOIRE ===
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/gshi_incubator?schema=public"

# Générer ces secrets (IMPORTANT !)
JWT_SECRET="votre-secret-jwt-super-long-de-plus-de-32-caracteres-ici"
JWT_REFRESH_SECRET="votre-secret-refresh-different-aussi-long-ici"

# === RECOMMANDÉ ===
SMTP_USER="votre-email@gmail.com"
SMTP_PASS="votre-mot-de-passe-application-gmail"
# Pour Gmail: activer 2FA puis créer un "Mot de passe d'application"

# === OPTIONNEL (valeurs par défaut OK pour dev) ===
NODE_ENV=development
PORT=3001
CORS_ORIGIN=http://localhost:3000
FRONTEND_URL=http://localhost:3000
```

### 2.4 Générer des secrets sécurisés

```bash
# Méthode 1: Node.js
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(64).toString('hex'))"
node -e "console.log('JWT_REFRESH_SECRET=' + require('crypto').randomBytes(64).toString('hex'))"

# Méthode 2: OpenSSL
openssl rand -hex 64
```

### 2.5 Initialiser la base de données

```bash
# 1. Générer le client Prisma (après chaque modif schema.prisma)
pnpm prisma:generate

# 2. Créer les tables (migrations)
pnpm prisma:migrate
# Entrez un nom pour la migration, ex: "init_schema"

# 3. (Optionnel) Peupler avec des données de démo
pnpm prisma:seed
```

### 2.6 Vérifier l'installation

```bash
# Démarrer le serveur de dev
pnpm dev

# Dans un autre terminal, tester
curl http://localhost:3001/health
# Doit retourner: {"success":true,"message":"GSHI Incubator API is running",...}

# Ouvrir Swagger UI
open http://localhost:3001/api/docs
```

---

## 3. Architecture MVC Expliquée

### 3.1 Pourquoi MVC pour une API ?

MVC (Model-View-Controller) adapté pour API REST :
- **Model** → Prisma Models + Database (Données)
- **View** → JSON Response Serialization (Réponses HTTP)
- **Controller** → Business Logic + Request/Response Handling

### 3.2 Structure des dossiers

```
src/
├── controllers/     # 🎮 CONTROLLERS - Logique métier
│   ├── baseController.ts      # Classe mère avec helpers
│   ├── authController.ts      # Auth: login, register, tokens
│   ├── startupController.ts   # Startups CRUD
│   └── ...                    # Un par domaine métier
├── routes/          # 🛣️ ROUTES - Définition endpoints
│   ├── auth.ts                # Routes /auth/*
│   ├── startups.ts            # Routes /startups/*
│   └── index.ts               # Routeur principal
├── middleware/      # 🔧 MIDDLEWARE - Transversaux
│   ├── auth.ts                # JWT, RBAC
│   ├── validation.ts          # Zod schemas
│   └── errorHandler.ts        # Gestion erreurs
├── config/          # ⚙️ CONFIG - Centralisée
│   ├── index.ts               # Variables env validées
│   ├── prisma.ts              # Client Prisma singleton
│   └── swagger.ts             # OpenAPI config
└── index.ts         # 🚀 ENTRY POINT - Bootstrap app
```

### 3.3 Flux d'une requête

```
GET /api/v1/startups/abc123

1. express.json()          → Parse body JSON
2. cors()                  → Vérifie origine
3. helmet()                → Headers sécurité
4. rateLimit()             → Limite requêtes/IP
5. authenticate()          → Vérifie JWT, attache req.user
6. authorize('FOUNDER')    → Vérifie rôle (si présent)
7. validate(schemas.idParam) → Valide params (Zod)
8. startupController.getById → Logique métier
   ├─ prisma.startup.findUnique()
   ├─ Vérifie permissions
   └─ Retourne données
9. baseController.success() → Format réponse standard
10. JSON envoyé au client
```

### 3.4 BaseController - Les helpers communs

```typescript
// src/controllers/baseController.ts
export class BaseController {
  protected prisma = prisma;  // Accès DB

  // Réponse succès standardisée
  protected success<T>(res, data, message = 'Opération réussie', status = 200) {
    return res.status(status).json({ success: true, message, data });
  }

  // Réponse créée (201)
  protected created<T>(res, data, message = 'Créé avec succès') {
    return this.success(res, data, message, 201);
  }

  // Réponse paginée
  protected paginated<T>(res, { data, meta }) {
    return res.json({ success: true, data, meta });
  }

  // Pagination depuis query params
  protected getPaginationParams(query) {
    return {
      page: Math.max(1, parseInt(query.page) || 1),
      limit: Math.min(100, Math.max(1, parseInt(query.limit) || 10)),
      sortBy: query.sortBy,
      sortOrder: query.sortOrder || 'desc',
    };
  }

  // Query Prisma paginée
  protected async paginate(model, params, where, include) {
    const { page, limit, sortBy, sortOrder } = params;
    const skip = (page - 1) * limit;
    const orderBy = sortBy ? { [sortBy]: sortOrder } : undefined;

    const [data, total] = await Promise.all([
      model.findMany({ where, include, orderBy, skip, take: limit }),
      model.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total/limit), hasNext: page < Math.ceil(total/limit), hasPrev: page > 1 } };
  }

  // Audit log automatique
  protected async createAuditLog(data) { ... }
}
```

---

## 4. Créer son Premier Endpoint

### 4.1 Exemple complet : GET /sectors/active

Nous allons créer un endpoint public qui liste les secteurs actifs.

#### Étape 1 : Ajouter la route

```typescript
// src/routes/sectors.ts
import { Router } from 'express';
import { sectorController } from '@/controllers/sectorController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// ✅ ROUTE PUBLIQUE (pas d'authentification)
router.get('/active', asyncHandler(sectorController.getActive));

// Routes protégées (nécessitent login)
router.use(authenticate);
router.get('/', validate(schemas.pagination), asyncHandler(sectorController.list));
// ...
```

#### Étape 2 : Implémenter le contrôleur

```typescript
// src/controllers/sectorController.ts
export class SectorController extends BaseController {
  // GET /sectors/active - Public
  getActive = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const sectors = await this.prisma.sector.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: { 
        id: true, 
        name: true, 
        slug: true, 
        description: true, 
        icon: true, 
        color: true 
      },
    });

    this.success(res, sectors);
  });
  // ...
}
```

#### Étape 3 : Tester

```bash
curl http://localhost:3001/api/v1/sectors/active
```

**Résultat :**
```json
{
  "success": true,
  "message": "Opération réussie",
  "data": [
    { "id": "...", "name": "Agrotech", "slug": "agrotech", "description": "...", "icon": "tractor", "color": "#174b35" },
    { "id": "...", "name": "Agri-fintech", "slug": "agri-fintech", "description": "...", "icon": "credit-card", "color": "#2d7d46" }
  ]
}
```

### 4.2 Exemple complet : CRUD Startup (Protégé)

#### Schéma de validation (Zod)

```typescript
// src/middleware/validation.ts - Déjà inclus dans schemas
startupCreate: z.object({
  body: z.object({
    name: z.string().min(2).max(100),
    tagline: z.string().max(160).optional(),
    description: z.string().min(50),
    problem: z.string().min(50),
    solution: z.string().min(50),
    targetMarket: z.string().min(50),
    businessModel: z.string().min(50),
    traction: z.string().optional(),
    stage: z.enum(['IDEATION', 'VALIDATION', 'MVP', 'GROWTH', 'SCALE']).optional(),
    foundedAt: z.string().date().optional(),
    website: z.string().url().optional().or(z.literal('')),
    linkedinUrl: z.string().url().optional().or(z.literal('')),
    twitterUrl: z.string().url().optional().or(z.literal('')),
    facebookUrl: z.string().url().optional().or(z.literal('')),
    location: z.string().optional(),
    employeeCount: z.coerce.number().int().positive().optional(),
    revenue: z.coerce.number().nonnegative().optional(),
    fundingRaised: z.coerce.number().nonnegative().optional(),
    lookingForFunding: z.boolean().optional(),
    fundingAmount: z.coerce.number().nonnegative().optional(),
    equityOffered: z.coerce.number().min(0).max(100).optional(),
    sectorId: z.string().cuid('Secteur invalide'),
  }),
}),
```

#### Route avec validation

```typescript
// src/routes/startups.ts
router.post('/', 
  authenticate,                              // 1. Doit être connecté
  validate(schemas.startupCreate),           // 2. Valide body
  asyncHandler(startupController.create)     // 3. Contrôleur
);
```

#### Contrôleur avec logique métier

```typescript
// src/controllers/startupController.ts
create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = req.body;

  // 1. Vérifier qu'on n'a pas déjà une startup
  const existing = await this.prisma.startup.findUnique({
    where: { founderId: req.user!.id },
  });
  if (existing) {
    throw ApiError.conflict('Vous avez déjà une startup');
  }

  // 2. Générer slug unique
  const slug = await this.ensureUniqueSlug(this.generateSlug(data.name));

  // 3. Vérifier que le secteur existe
  const sector = await this.prisma.sector.findUnique({ where: { id: data.sectorId } });
  if (!sector) throw ApiError.badRequest('Secteur invalide');

  // 4. Créer la startup
  const startup = await this.prisma.startup.create({
    data: {
      ...data,
      slug,
      founderId: req.user!.id,  // Lié à l'utilisateur connecté
      status: 'DRAFT',
    },
    include: { sector: true },
  });

  // 5. Audit log
  await this.createAuditLog({
    userId: req.user!.id,
    action: 'STARTUP_CREATED',
    entity: 'Startup',
    entityId: startup.id,
    newData: { name: startup.name, sectorId: startup.sectorId },
    ipAddress: req.ip,
  });

  // 6. Réponse
  this.created(res, startup, 'Startup créée avec succès');
});
```

### 4.3 Bonnes pratiques pour nouveaux endpoints

| Pratique | Pourquoi |
|----------|----------|
| **Hériter de BaseController** | Helpers `success()`, `paginated()`, `createAuditLog()` |
| **Utiliser `asyncHandler`** | Capture erreurs async automatiquement |
| **Valider avec Zod** | Sécurité + documentation Swagger auto |
| **Vérifier permissions** | `authorize()` ou check manuel propriétaire |
| **Audit log** | Traçabilité actions sensibles |
| **Sélectionner champs (select/include)** | Performance, ne pas exposer passwordHash |
| **Gérer erreurs Prisma** | `P2002` (unique), `P2025` (not found) |

---

## 5. Authentification & Autorisation

### 5.1 Système JWT Double Token

```
┌────────────────────────────────────────────────────────────────┐
│                    LOGIN / REGISTER                            │
└────────────────────────────┬───────────────────────────────────┘
                             │
                    ┌────────▼────────┐
                    │ Génère 2 tokens │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              ▼                             ▼
    ┌─────────────────────┐       ┌─────────────────────┐
    │ ACCESS TOKEN (15m)  │       │ REFRESH TOKEN (7j)  │
    │ - id, email, role   │       │ - id, type:refresh  │
    │ - Signé JWT_SECRET  │       │ - Signé JWT_REFRESH │
    │ - Envoyé au client  │       │ - Stocké en DB      │
    └─────────────────────┘       └─────────────────────┘
              │                             │
              │ Header: Authorization       │ Body: {refreshToken}
              │ Bearer <token>              │
              ▼                             ▼
    ┌─────────────────────┐       ┌─────────────────────┐
    │ Vérifié à CHAQUE    │       │ Vérifié SEULEMENT   │
    │ requête protégée    │       │ sur /auth/refresh   │
    └─────────────────────┘       └─────────────────────┘
```

### 5.2 Middleware d'authentification

```typescript
// src/middleware/auth.ts
export const authenticate = async (req, res, next) => {
  // 1. Extraire token du header
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Token d\'accès requis');
  }
  const token = authHeader.split(' ')[1];

  // 2. Vérifier signature et expiration
  const decoded = jwt.verify(token, config.jwtSecret) as { id, email, role };

  // 3. Vérifier utilisateur en DB (actif, email vérifié)
  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: { id: true, email: true, role: true, status: true, emailVerified: true },
  });

  if (!user || user.status !== 'ACTIVE' || !user.emailVerified) {
    throw ApiError.forbidden('Compte non autorisé');
  }

  // 4. Attacher à la requête
  req.user = { id: user.id, email: user.email, role: user.role, status: user.status };
  next();
};
```

### 5.3 Autorisation par rôles (RBAC)

```typescript
// Autoriser certains rôles seulement
export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!allowedRoles.includes(req.user.role)) {
    return next(ApiError.forbidden('Permissions insuffisantes'));
  }
  next();
};

// Utilisation dans les routes
router.delete('/:id', authorize('ADMIN'), controller.delete);  // ADMIN seulement
router.put('/:id', authorize('ADMIN', 'MANAGER'), controller.update);  // ADMIN ou MANAGER
```

### 5.4 Vérification propriétaire (Resource Ownership)

```typescript
// Pour les ressources appartenant à l'utilisateur (ex: sa startup)
export const authorizeOwner = (getResourceUserId) => async (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  
  // Admin/Manager ont accès à tout
  if (['ADMIN', 'MANAGER'].includes(req.user.role)) return next();
  
  const resourceUserId = await getResourceUserId(req);
  if (resourceUserId !== req.user.id) {
    return next(ApiError.forbidden('Pas propriétaire'));
  }
  next();
};

// Utilisation
router.put('/:id', 
  authorizeOwner(async (req) => {
    const startup = await prisma.startup.findUnique({ where: { id: req.params.id } });
    return startup?.founderId;
  }), 
  controller.update
);
```

### 5.5 Utilisation côté client (Frontend)

```javascript
// 1. Login
const login = async (email, password) => {
  const res = await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const { data } = await res.json();
  
  // Stocker tokens (memory pour access, httpOnly cookie pour refresh)
  localStorage.setItem('accessToken', data.accessToken);
  // refreshToken dans cookie HttpOnly (géré par backend)
  
  return data.user;
};

// 2. Requêtes authentifiées
const apiCall = async (endpoint, options = {}) => {
  const token = localStorage.getItem('accessToken');
  const res = await fetch(`/api/v1${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers
    }
  });
  
  // Si 401, essayer refresh
  if (res.status === 401) {
    const refreshed = await refreshToken();
    if (refreshed) return apiCall(endpoint, options); // Retry
    throw new Error('Session expirée');
  }
  return res.json();
};

// 3. Refresh token
const refreshToken = async () => {
  const res = await fetch('/api/v1/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: getRefreshTokenFromCookie() })
  });
  if (res.ok) {
    const { data } = await res.json();
    localStorage.setItem('accessToken', data.accessToken);
    return true;
  }
  return false;
};
```

---

## 6. Base de Données avec Prisma

### 6.1 Schema Prisma (prisma/schema.prisma)

```prisma
// Modèle User
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  passwordHash  String    @map("password_hash")
  firstName     String    @map("first_name")
  lastName      String    @map("last_name")
  role          UserRole  @default(STARTUP_FOUNDER)
  status        UserStatus @default(PENDING_VERIFICATION)
  emailVerified Boolean   @default(false) @map("email_verified")
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")

  // Relations
  startup       Startup?
  mentorProfile MentorProfile?
  applications  Application[]
  
  @@index([email])
  @@map("users")
}

// Modèle Startup
model Startup {
  id          String        @id @default(cuid())
  name        String
  slug        String        @unique
  description String        @db.Text
  stage       StartupStage  @default(IDEATION)
  status      StartupStatus @default(DRAFT)
  founderId   String        @unique @map("founder_id")
  sectorId    String        @map("sector_id")
  
  // Relations
  founder     User          @relation(fields: [founderId], references: [id], onDelete: Cascade)
  sector      Sector        @relation(fields: [sectorId], references: [id])
  teamMembers TeamMember[]
  applications Application[]
  
  @@index([founderId])
  @@index([sectorId])
  @@map("startups")
}
```

### 6.2 Commandes Prisma Essentielles

```bash
# Après modification de schema.prisma
pnpm prisma:generate        # Régénère client TypeScript
pnpm prisma:migrate dev     # Crée + applique migration (dev)
pnpm prisma:migrate deploy  # Applique migrations (prod)
pnpm prisma:studio          # Interface graphique DB
pnpm prisma:seed            # Exécute seed.ts
pnpm prisma db pull         # Introspection DB existante
pnpm prisma validate        # Valide syntaxe schema
pnpm prisma format          # Formate schema.prisma
```

### 6.3 Requêtes Prisma Courantes

```typescript
// Dans les contrôleurs (this.prisma)

// Find unique
const user = await this.prisma.user.findUnique({ where: { id } });
const userByEmail = await this.prisma.user.findUnique({ where: { email } });

// Find first (avec conditions)
const app = await this.prisma.application.findFirst({
  where: { userId, programId, status: 'SUBMITTED' }
});

// Find many avec pagination
const [startups, total] = await Promise.all([
  this.prisma.startup.findMany({
    where: { status: 'ACTIVE' },
    include: { sector: true, founder: { select: { firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' },
    skip: 0,
    take: 10,
  }),
  this.prisma.startup.count({ where: { status: 'ACTIVE' } })
]);

// Create
const startup = await this.prisma.startup.create({
  data: { name: 'Ma Startup', founderId: userId, sectorId },
  include: { sector: true }
});

// Update
const updated = await this.prisma.startup.update({
  where: { id },
  data: { status: 'SUBMITTED' }
});

// Delete
await this.prisma.startup.delete({ where: { id } });

// Upsert (create or update)
await this.prisma.setting.upsert({
  where: { key: 'site_name' },
  update: { value: 'Nouveau nom' },
  create: { key: 'site_name', value: 'Nouveau nom', type: 'string' }
});

// Transactions
await this.prisma.$transaction(async (tx) => {
  const user = await tx.user.create({ data: { ... } });
  await tx.startup.create({ data: { founderId: user.id, ... } });
  await tx.auditLog.create({ data: { userId: user.id, action: 'USER_CREATED' } });
});

// GroupBy (stats)
const byStatus = await this.prisma.startup.groupBy({
  by: ['status'],
  where: { founderId: userId },
  _count: true
});
// Résultat: [{ status: 'ACTIVE', _count: 3 }, { status: 'DRAFT', _count: 1 }]
```

### 6.4 Relations et Include

```typescript
// Charger relations (eager loading)
const startup = await this.prisma.startup.findUnique({
  where: { id },
  include: {
    founder: { select: { id: true, firstName: true, lastName: true, email: true } },
    sector: true,
    teamMembers: true,
    applications: {
      include: { program: { select: { name: true } } },
      orderBy: { createdAt: 'desc' }
    },
    _count: { select: { teamMembers: true, documents: true } }
  }
});

// Filtrer sur relations
const startups = await this.prisma.startup.findMany({
  where: {
    applications: { some: { programId: 'xxx', status: 'ACCEPTED' } }
  }
});
```

### 6.5 Migrations - Bonnes Pratiques

```bash
# 1. Modifier schema.prisma
# 2. Créer migration
pnpm prisma:migrate dev --name "add_startup_logo_field"
# 3. Vérifier le fichier généré dans prisma/migrations/
# 4. Commit le dossier migrations/
# 5. En prod: pnpm prisma:migrate deploy
```

**Nommer les migrations clairement :**
- `add_user_avatar_field`
- `create_mentorship_table`
- `add_index_on_startup_status`
- `rename_column_foundedAt_to_founded_at`

---

## 7. Validation des Données

### 7.1 Zod - Schema Validation

```typescript
// src/middleware/validation.ts
import { z } from 'zod';

// Schéma de base pour un utilisateur
export const userSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(8, 'Min 8 caractères'),
  firstName: z.string().min(1, 'Prénom requis'),
  lastName: z.string().min(1, 'Nom requis'),
  role: z.enum(['ADMIN', 'MANAGER', 'MENTOR', 'STARTUP_FOUNDER']).optional(),
});

// Schéma avec refinement (validation croisée)
export const passwordUpdateSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(1),
  }).refine(data => data.newPassword === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  }),
});
```

### 7.2 Middleware de Validation

```typescript
// Validation générique
export const validate = (schema: AnyZodObject) => 
  async (req, res, next) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map(e => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return next(ApiError.badRequest('Erreur de validation', errors));
      }
      next(error);
    }
  };
```

### 7.3 Utilisation dans les Routes

```typescript
// Validation body seulement
router.post('/', validate(schemas.startupCreate), controller.create);

// Validation params + body
router.put('/:id', validate(schemas.idParam, schemas.startupUpdate), controller.update);

// Validation query (pagination, filtres)
router.get('/', validate(schemas.pagination), controller.list);
```

### 7.4 Messages d'Erreur Uniformes

```json
// Erreur validation (400)
{
  "success": false,
  "message": "Erreur de validation",
  "errors": [
    { "field": "email", "message": "Email invalide" },
    { "field": "password", "message": "Min 8 caractères" }
  ]
}

// Erreur authentification (401)
{
  "success": false,
  "message": "Token expiré"
}

// Erreur autorisation (403)
{
  "success": false,
  "message": "Accès refusé : permissions insuffisantes"
}

// Erreur non trouvé (404)
{
  "success": false,
  "message": "Startup non trouvée"
}

// Erreur serveur (500)
{
  "success": false,
  "message": "Une erreur inattendue s'est produite"
}
```

---

## 8. Gestion d'Erreurs

### 8.1 Classe ApiError

```typescript
// src/middleware/errorHandler.ts
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly status: string;        // 'fail' | 'error'
  public readonly isOperational: boolean;
  public readonly errors?: Array<{ field: string; message: string }>;

  constructor(message: string, statusCode = 500, errors?) {
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
    this.isOperational = true;
    this.errors = errors;
  }

  // Factory methods
  static badRequest(msg, errors?) { return new ApiError(msg, 400, errors); }
  static unauthorized(msg = 'Non authentifié') { return new ApiError(msg, 401); }
  static forbidden(msg = 'Accès refusé') { return new ApiError(msg, 403); }
  static notFound(msg = 'Non trouvé') { return new ApiError(msg, 404); }
  static conflict(msg = 'Conflit') { return new ApiError(msg, 409); }
  static tooManyRequests(msg = 'Trop de requêtes') { return new ApiError(msg, 429); }
  static internal(msg = 'Erreur serveur') { return new ApiError(msg, 500); }
}
```

### 8.2 Utilisation dans les Contrôleurs

```typescript
// Lever des erreurs opérationnelles (attendues)
if (!startup) throw ApiError.notFound('Startup non trouvée');
if (startup.founderId !== req.user.id) throw ApiError.forbidden('Pas autorisé');
if (existingEmail) throw ApiError.conflict('Email déjà utilisé');

// Les erreurs non gérées (bugs) sont catchées par errorHandler
// et retournent 500 sans détails en production
```

### 8.3 Gestionnaire Global d'Erreurs

```typescript
// src/middleware/errorHandler.ts
export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log
  console.error('Error:', { message: err.message, stack: err.stack, url: req.url });

  // Convertir erreurs connues
  if (err instanceof ZodError) error = handleZodError(err);
  if (err instanceof Prisma.PrismaClientKnownRequestError) error = handlePrismaError(err);
  if (err.name === 'JsonWebTokenError') error = handleJwtError();

  // Réponse selon environnement
  if (config.nodeEnv === 'development') {
    return res.status(error.statusCode).json({
      success: false, message: error.message, errors: error.errors, stack: err.stack
    });
  }
  
  // Production: ne pas fuiter détails
  if (error.isOperational) {
    return res.status(error.statusCode).json({ success: false, message: error.message, errors: error.errors });
  }
  
  return res.status(500).json({ success: false, message: 'Erreur inattendue' });
};
```

### 8.4 Erreurs Prisma Communes

| Code | Signification | HTTP | Message |
|------|---------------|------|---------|
| P2002 | Unique constraint violation | 409 | "Ce email est déjà utilisé" |
| P2025 | Record not found | 404 | "Enregistrement non trouvé" |
| P2003 | Foreign key violation | 400 | "Référence invalide" |
| P2004 | Constraint violation | 400 | "Données invalides" |

---

## 9. Tests & Qualité

### 9.1 Configuration Jest

```javascript
// jest.config.js
export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/index.ts',
    '!src/**/*.d.ts',
  ],
  coverageThreshold: {
    global: { branches: 80, functions: 80, lines: 80, statements: 80 },
  },
};
```

### 9.2 Test Setup

```typescript
// tests/setup.ts
import { prisma } from '@/config/prisma';

beforeAll(async () => {
  // Nettoyer DB de test
  await prisma.$executeRaw`TRUNCATE TABLE "User" CASCADE`;
});

afterAll(async () => {
  await prisma.$disconnect();
});
```

### 9.3 Exemples de Tests

```typescript
// tests/unit/authController.test.ts
import { authController } from '@/controllers/authController';
import { prisma } from '@/config/prisma';
import bcrypt from 'bcryptjs';

describe('AuthController', () => {
  const mockRes = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  };

  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const req = {
        body: {
          email: 'test@test.com',
          password: 'password123',
          firstName: 'Test',
          lastName: 'User',
        },
        ip: '127.0.0.1',
        get: () => 'test-agent',
      };
      const res = mockRes();

      await authController.register(req as any, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          user: expect.objectContaining({ email: 'test@test.com' }),
          accessToken: expect.any(String),
          refreshToken: expect.any(String),
        }),
      }));
    });

    it('should reject duplicate email', async () => {
      await prisma.user.create({
        data: { email: 'dup@test.com', passwordHash: await bcrypt.hash('pass', 12), firstName: 'A', lastName: 'B' }
      });

      const req = { body: { email: 'dup@test.com', password: 'pass123', firstName: 'A', lastName: 'B' }, ip: '127.0.0.1', get: () => '' };
      const res = mockRes();

      await authController.register(req as any, res);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Cet email est déjà utilisé',
      }));
    });
  });
});
```

```typescript
// tests/integration/startups.test.ts
import request from 'supertest';
import { app } from '@/index'; // Adapter pour exporter app
import { prisma } from '@/config/prisma';
import { generateTokens } from '@/middleware/auth';

describe('Startups API', () => {
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    // Créer user de test + tokens
    const user = await prisma.user.create({
      data: { email: 'founder@test.com', passwordHash: await bcrypt.hash('pass', 12), firstName: 'F', lastName: 'U', role: 'STARTUP_FOUNDER', status: 'ACTIVE', emailVerified: true }
    });
    userId = user.id;
    const tokens = generateTokens({ id: user.id, email: user.email, role: user.role });
    authToken = tokens.accessToken;
  });

  afterAll(async () => {
    await prisma.startup.deleteMany({ where: { founderId: userId } });
    await prisma.user.delete({ where: { id: userId } });
  });

  it('should create startup', async () => {
    const sector = await prisma.sector.findFirst({ where: { isActive: true } });
    
    const res = await request(app)
      .post('/api/v1/startups')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Test Startup',
        description: 'Description de test pour startup',
        problem: 'Problème identifié dans le marché',
        solution: 'Notre solution innovante',
        targetMarket: 'Marché cible détaillé',
        businessModel: 'Modèle économique viable',
        sectorId: sector!.id,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Test Startup');
    expect(res.body.data.founderId).toBe(userId);
  });

  it('should reject unauthenticated', async () => {
    const res = await request(app)
      .post('/api/v1/startups')
      .send({ name: 'Test' });
    expect(res.status).toBe(401);
  });
});
```

### 9.4 Lancer les Tests

```bash
# Tous les tests
pnpm test

# Watch mode (redev)
pnpm test:watch

# Avec couverture
pnpm test -- --coverage

# Test spécifique
pnpm test -- authController.test.ts
```

---

## 10. Déploiement Production

### 10.1 Checklist Pré-Déploiement

- [ ] **Secrets générés** : JWT_SECRET, JWT_REFRESH_SECRET (64+ chars)
- [ ] **Database URL** : PostgreSQL managé (Supabase, Railway, Neon, AWS RDS)
- [ ] **CORS_ORIGIN** : Votre domaine frontend (ex: https://gshi.cm)
- [ ] **HTTPS** : Certificat SSL valide
- [ ] **Variables d'env** : Toutes définies (pas de .env en prod)
- [ ] **Migrations** : `prisma migrate deploy` exécuté
- [ ] **Build** : `pnpm build` réussi
- [ ] **Health check** : `/health` répond 200

### 10.2 Docker Production

```dockerfile
# Dockerfile (multi-stage - voir fichier complet)
FROM node:20-alpine AS production
# ... optimisé pour taille et sécurité
USER nodejs
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

```bash
# Build
docker build --target production -t gshi-backend:latest .

# Run
docker run -d \
  --name gshi-backend \
  --restart unless-stopped \
  -p 3001:3001 \
  -e NODE_ENV=production \
  -e DATABASE_URL="postgresql://..." \
  -e JWT_SECRET="..." \
  -e JWT_REFRESH_SECRET="..." \
  -e CORS_ORIGIN="https://gshi.cm" \
  gshi-backend:latest
```

### 10.3 Reverse Proxy (Nginx)

```nginx
# /etc/nginx/sites-available/gshi-api
server {
    listen 80;
    server_name api.gshi.cm;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.gshi.cm;

    ssl_certificate /etc/letsencrypt/live/api.gshi.cm/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.gshi.cm/privkey.pem;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Rate limiting additionnel
    limit_req_zone $binary_remote_addr zone=api:10m rate=100r/m;
    limit_req zone=api burst=20 nodelay;
}
```

### 10.4 Process Manager (PM2) - Alternative à Docker

```bash
# Installer PM2
npm install -g pm2

# Ecosystem file
# ecosystem.config.js
module.exports = {
  apps: [{
    name: 'gshi-backend',
    script: 'dist/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3001,
    },
    error_file: '/var/log/gshi/error.log',
    out_file: '/var/log/gshi/out.log',
    log_file: '/var/log/gshi/combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024',
  }],
};

# Démarrer
pm2 start ecosystem.config.js

# Sauvegarder pour redémarrage auto
pm2 save
pm2 startup
```

### 10.5 Monitoring & Logs

```typescript
// Ajouter dans index.ts pour production
import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// Remplacer console.log par logger
logger.info({ msg: 'Server started', port: config.port });
logger.error({ err: error, req: { url: req.url, method: req.method } });
```

**Outils recommandés :**
- **Logs** : Loki + Grafana, Datadog, Elastic APM
- **Métriques** : Prometheus + Grafana
- **Alerting** : PagerDuty, Opsgenie
- **Uptime** : UptimeRobot, Better Uptime

---

## 11. FAQ & Dépannage

### 11.1 Problèmes Courants

#### ❌ "Cannot find module '@prisma/client'"
```bash
pnpm prisma:generate
# Si persiste: rm -rf node_modules pnpm-lock.yaml && pnpm install
```

#### ❌ "P1001: Can't reach database server"
- Vérifier `DATABASE_URL` dans `.env`
- PostgreSQL tourne ? `docker ps` ou `systemctl status postgresql`
- Pare-feu / Security Groups (AWS) autorisent port 5432 ?

#### ❌ "JWT_SECRET must be at least 32 characters"
```bash
# Générer secret valide
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

#### ❌ "CORS error" sur frontend
```env
# .env - Doit correspondre EXACTEMENT à l'origine frontend
CORS_ORIGIN=http://localhost:3000
# ou
CORS_ORIGIN=https://gshi.cm
```

#### ❌ Migration échoue en prod
```bash
# Vérifier migrations en attente
pnpm prisma migrate status

# Si migration bloquée (déjà appliquée manuellement)
pnpm prisma migrate resolve --applied "20240101000000_migration_name"

# Puis redéployer
pnpm prisma migrate deploy
```

#### ❌ "Token expired" fréquent
- Vérifier `JWT_EXPIRES_IN=15m` (pas trop court)
- Vérifier horloge serveur (NTP sync)
- Refresh token doit être envoyé avant expiration access token

### 11.2 Debugging

```bash
# Logs Prisma (dans .env ou code)
# prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
# Ajouter temporairement pour debug:
# log = ["query", "info", "warn", "error"]

# Ou dans config/prisma.ts
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});
```

### 11.3 Performance

| Problème | Solution |
|----------|----------|
| Requêtes lentes | Ajouter index (`@@index([field])` dans schema) |
| N+1 queries | Utiliser `include` / `select` au lieu de boucles |
| Payload trop gros | Pagination obligatoire, `select` champs nécessaires |
| Trop de connexions DB | PgBouncer (pooling) en prod |
| Mémoire | `node --max-old-space-size=1024` |

### 11.4 Commandes Utiles au Quotidien

```bash
# Développement
pnpm dev                    # Hot reload
pnpm prisma:studio         # GUI DB (port 5555)
pnpm prisma:generate       # Après modif schema
pnpm prisma:migrate dev    # Nouvelle migration

# Debug
pnpm prisma:db pull        # Sync schema depuis DB existante
pnpm prisma:validate       # Vérifier schema
pnpm prisma:format         # Formater schema.prisma

# Production
pnpm build                 # Compile TypeScript
pnpm start                 # Lance dist/index.js
docker-compose up -d       # Stack complète
docker-compose logs -f     # Logs temps réel
```

---

## 🎓 Conclusion

Félicitations ! Vous avez maintenant une compréhension complète du backend GSHI Incubator.

### Prochaines étapes suggérées :

1. **Explorer l'API** via Swagger UI : `http://localhost:3001/api/docs`
2. **Créer un endpoint** suivant le tutoriel section 4
3. **Écrire des tests** pour vos nouveaux endpoints
4. **Configurer CI/CD** (GitHub Actions, GitLab CI)
5. **Déployer en staging** pour tests d'intégration

### Ressources Utiles

- 📖 [Documentation Express](https://expressjs.com/)
- 📖 [Documentation Prisma](https://www.prisma.io/docs)
- 📖 [Zod Validation](https://zod.dev/)
- 📖 [JWT Best Practices](https://auth0.com/blog/a-look-at-the-latest-draft-for-jwt-bcp/)
- 📖 [OpenAPI/Swagger](https://swagger.io/specification/)

### Support

- 🐛 **Bugs** : GitHub Issues
- 💬 **Questions** : Discussions GitHub
- 📧 **Email** : support@gshi.cm

---

*Tutoriel maintenu par l'équipe GSHI - Green Startups Hive Incubator, Foumbot, Cameroun 🇨🇲*