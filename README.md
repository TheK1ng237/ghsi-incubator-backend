# GSHI Incubator Backend

> **Green Startups Hive Incubator** - Backend API pour l'incubateur d'agritech basé à Foumbot, Cameroun

[![Node.js](https://img.shields.io/badge/Node.js-20+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6+-blue.svg)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-4.21+-black.svg)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22+-2D3748.svg)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16+-336791.svg)](https://www.postgresql.org/)
[![Swagger](https://img.shields.io/badge/Swagger-OpenAPI_3-85EA2D.svg)](https://swagger.io/)

---

## 📋 Table des matières

- [Vue d'ensemble](#-vue-densemble)
- [Architecture](#-architecture-mvc)
- [Stack Technique](#-stack-technique)
- [Démarrage Rapide](#-démarrage-rapide)
- [Configuration](#-configuration)
- [Base de Données](#-base-de-données)
- [API Documentation](#-api-documentation-swagger)
- [Authentification](#-authentification)
- [Endpoints Principaux](#-endpoints-principaux)
- [Rôles & Permissions](#-rôles--permissions)
- [Développement](#-développement)
- [Déploiement](#-déploiement)
- [Tests](#-tests)
- [Contribution](#-contribution)

---

## 🎯 Vue d'ensemble

Ce backend alimente la plateforme **GSHI (Green Startups Hive Incubator)**, un incubateur spécialisé dans l'agritech au Cameroun. Il fournit une API REST complète pour gérer :

- 👥 **Utilisateurs** : Fondateurs, mentors, investisseurs, partenaires, admins
- 🚀 **Startups** : Profils, équipe, métriques, documents, pitches
- 📚 **Programmes** : Incubation, accélération, pré-incubation, mentorat
- 📝 **Candidatures** : Soumission, revue, notation, affectation cohorte
- 🤝 **Mentorat** : Profils mentors, demandes, suivi sessions, objectifs
- 📅 **Événements** : Workshops, pitch days, networking, inscriptions
- 📰 **Actualités** : Annonces, success stories, ressources, guides
- 📊 **Dashboard** : Analytics, KPIs, métriques temps réel

---

## 🏗️ Architecture MVC

Le projet suit une architecture **Modèle-Vue-Contrôleur** adaptée pour une API REST :

```
src/
├── config/              # Configuration centralisée
│   ├── index.ts         # Variables d'environnement validées
│   ├── prisma.ts        # Client Prisma singleton
│   └── swagger.ts       # Configuration OpenAPI/Swagger
├── controllers/         # Contrôleurs (logique métier)
│   ├── baseController.ts    # Classe de base avec helpers
│   ├── authController.ts    # Auth: login, register, tokens
│   ├── userController.ts    # Gestion utilisateurs (admin)
│   ├── startupController.ts # CRUD startups + soumission
│   ├── sectorController.ts  # Secteurs d'activité
│   ├── programController.ts # Programmes incubation/accélération
│   ├── applicationController.ts # Candidatures programmes
│   ├── mentorshipController.ts  # Mentorat & profils mentors
│   ├── eventController.ts   # Événements & inscriptions
│   ├── newsController.ts    # Actualités & articles
│   ├── resourceController.ts # Ressources (guides, templates)
│   ├── contactController.ts # Formulaire contact
│   └── dashboardController.ts # Analytics & KPIs
├── middleware/          # Middlewares Express
│   ├── auth.ts          # JWT, RBAC, ownership
│   ├── errorHandler.ts  # Gestion erreurs centralisée
│   ├── requestLogger.ts # Logging requêtes
│   └── validation.ts    # Validation Zod schemas
├── routes/              # Définition routes API
│   ├── auth.ts
│   ├── users.ts
│   ├── startups.ts
│   ├── sectors.ts
│   ├── programs.ts
│   ├── applications.ts
│   ├── mentorships.ts
│   ├── events.ts
│   ├── news.ts
│   ├── resources.ts
│   ├── contacts.ts
│   ├── dashboard.ts
│   └── index.ts         # Routeur principal
├── types/               # Types TypeScript personnalisés
├── utils/               # Fonctions utilitaires
└── index.ts             # Point d'entrée application
```

### Flux de requête

```
Request → Middleware (CORS, Rate Limit, Helmet, Body Parser)
    → Authentication Middleware (JWT verify)
    → Authorization Middleware (Role check)
    → Validation Middleware (Zod schema)
    → Controller (Business Logic)
    → Service/Prisma (Data Access)
    → Response (JSON standardisé)
    → Error Handler (si erreur)
```

---

## 🛠️ Stack Technique

| Composant | Version | Usage |
|-----------|---------|-------|
| **Runtime** | Node.js 20+ | JavaScript runtime |
| **Language** | TypeScript 5.6+ | Typage statique |
| **Framework** | Express 4.21+ | Web framework minimaliste |
| **ORM** | Prisma 5.22+ | Type-safe database access |
| **Database** | PostgreSQL 16+ | Base de données relationnelle |
| **Auth** | JWT (jsonwebtoken 9+) | Tokens d'accès & refresh |
| **Validation** | Zod 3.23+ | Schema validation runtime |
| **Documentation** | Swagger/OpenAPI 3 | Auto-générée depuis code |
| **Security** | Helmet, CORS, Rate-limit | Protection basique |
| **Logging** | Morgan + custom | Logs structurés |
| **Container** | Docker + Compose | Déploiement reproductible |
| **Dev Tools** | tsx, Prisma Studio | DX optimisée |

---

## 🚀 Démarrage Rapide

### Prérequis

- **Node.js** ≥ 20.9.0
- **PostgreSQL** ≥ 16 (ou Docker)
- **pnpm** recommandé (`npm install -g pnpm`)

### Installation locale

```bash
# 1. Cloner et entrer dans le dossier
cd backend

# 2. Installer les dépendances
pnpm install

# 3. Configurer l'environnement
cp .env.example .env
# Éditer .env avec vos valeurs (DATABASE_URL, JWT_SECRET, etc.)

# 4. Générer le client Prisma
pnpm prisma:generate

# 5. Lancer les migrations
pnpm prisma:migrate

# 6. (Optionnel) Peupler la base avec des données de test
pnpm prisma:seed

# 7. Démarrer en mode développement
pnpm dev
```

Le serveur démarre sur **http://localhost:3001**
- API: `http://localhost:3001/api/v1`
- Swagger: `http://localhost:3001/api/docs`
- Health: `http://localhost:3001/health`

### Avec Docker (Recommandé)

```bash
# Démarrer tous les services (PostgreSQL, Redis, Backend, Prisma Studio)
docker-compose up -d

# Voir les logs
docker-compose logs -f backend

# Arrêter
docker-compose down

# Arrêter + supprimer volumes (reset DB)
docker-compose down -v
```

Services disponibles :
- **Backend API** : http://localhost:3001
- **PostgreSQL** : localhost:5432 (user: postgres, pass: postgres, db: gshi_incubator)
- **Redis** : localhost:6379
- **Prisma Studio** : http://localhost:5555

---

## ⚙️ Configuration

### Variables d'environnement (.env)

```env
# Application
NODE_ENV=development
PORT=3001
API_PREFIX=/api/v1
APP_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000

# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/gshi_incubator?schema=public"

# JWT (IMPORTANT: changer en production !)
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars
JWT_REFRESH_EXPIRES_IN=7d

# Email (Nodemailer + Resend SMTP)
SMTP_HOST=smtp.resend.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=resend
SMTP_PASS=re_your_resend_api_key
EMAIL_FROM="GSHI Incubator <onboarding@resend.dev>"
CONTACT_NOTIFICATION_EMAIL=your-resend-account-email@example.com

# Supabase Storage
MAX_FILE_SIZE=10485760
ALLOWED_MIME_TYPES=image/jpeg,image/png,image/webp,application/pdf,video/mp4
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SECRET_KEY=your-supabase-secret-key
SUPABASE_STORAGE_BUCKET=gshi-uploads
SUPABASE_KEEP_ALIVE_INTERVAL_MS=86400000

# CORS
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Swagger
SWAGGER_ENABLED=true
SWAGGER_PATH=/api/docs

# Logging
LOG_LEVEL=info
```

### Configuration Resend SMTP

1. Créez un compte gratuit sur [Resend](https://resend.com).
2. Créez une clé API dans Resend.
3. Configurez les variables :

```env
SMTP_HOST=smtp.resend.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=resend
SMTP_PASS=re_votre_cle_api
EMAIL_FROM="GSHI Incubator <onboarding@resend.dev>"
CONTACT_NOTIFICATION_EMAIL=adresse_email_du_compte_resend
```

Pendant les tests, Resend utilise le domaine `resend.dev` et ne peut envoyer qu’à l’adresse e-mail du propriétaire du compte Resend. `CONTACT_NOTIFICATION_EMAIL` doit donc être cette adresse.

Après l’achat ou la configuration du domaine `gshi.cm` :

1. Ajoutez le domaine dans Resend.
2. Configurez les enregistrements DNS DKIM/SPF/DMARC fournis par Resend.
3. Attendez la vérification du domaine.
4. Remplacez les variables :

```env
EMAIL_FROM="GSHI Incubator <noreply@gshi.cm>"
CONTACT_NOTIFICATION_EMAIL=contact@gshi.cm
```

Le formulaire public crée d’abord le message dans la table `contacts`, puis envoie une notification SMTP à `CONTACT_NOTIFICATION_EMAIL`. Si l’envoi échoue, l’API retourne une erreur explicite afin que l’incident soit visible.

Dans Vercel, ajoutez les mêmes variables dans **Settings → Environment Variables** pour Production, Preview et Development. Après une modification, redeployez le projet.

### Configuration Supabase

1. Créer un bucket **public** nommé `gshi-uploads` dans Supabase Storage.
2. Ajouter `SUPABASE_URL` et `SUPABASE_SECRET_KEY` dans `.env`.
3. Ne jamais exposer la clé secrète au frontend.
4. Pour éviter la mise en pause d'un projet Free Plan, lancer périodiquement :

```bash
pnpm supabase:keepalive
```

Le script exécute `SELECT 1` toutes les 24 heures par défaut. La fréquence peut être modifiée avec `SUPABASE_KEEP_ALIVE_INTERVAL_MS`. Pour une production containerisée, lancer `node dist/jobs/keepSupabaseAlive.js` dans un processus séparé.

La documentation officielle Supabase indique qu'un projet Free Plan peut être mis en pause après 7 jours de faible activité. Un ping PostgreSQL périodique maintient l'activité, mais le passage au plan Pro est la seule garantie contre la mise en pause.

### Génération secrets JWT

```bash
# Générer des secrets sécurisés (32+ caractères)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 🗄️ Base de Données

### Schéma Prisma (prisma/schema.prisma)

Le modèle de données couvre tous les besoins de l'incubateur :

#### Entités Principales

| Modèle | Description |
|--------|-------------|
| **User** | Utilisateurs (fondateurs, mentors, admins, investisseurs...) |
| **Startup** | Startups incubées avec détails complets |
| **Sector** | Secteurs d'activité (Agrotech, Agri-fintech, etc.) |
| **Program** | Programmes d'incubation/accélération |
| **Cohort** | Promotions au sein d'un programme |
| **Application** | Candidatures aux programmes |
| **MentorProfile** | Profil étendu des mentors |
| **Mentorship** | Relations mentoré-mentor |
| **Event** | Événements (workshops, pitch days...) |
| **EventRegistration** | Inscriptions aux événements |
| **News** | Articles, annonces, success stories |
| **Resource** | Guides, templates, vidéos, études de cas |
| **Contact** | Messages formulaire contact |
| **Notification** | Notifications utilisateur |
| **Setting** | Configuration système |
| **AuditLog** | Traçabilité actions importantes |
| **RefreshToken** | Tokens de rafraîchissement JWT |

#### Enums Principaux

```typescript
UserRole: ADMIN | MANAGER | MENTOR | STARTUP_FOUNDER | INVESTOR | PARTNER
UserStatus: ACTIVE | INACTIVE | PENDING_VERIFICATION | SUSPENDED
StartupStage: IDEATION | VALIDATION | MVP | GROWTH | SCALE
StartupStatus: DRAFT | SUBMITTED | UNDER_REVIEW | ACCEPTED | REJECTED | GRADUATED | ACTIVE | INACTIVE
ProgramType: INCUBATION | ACCELERATION | PRE_INCUBATION | MENTORSHIP | TRAINING
ApplicationStatus: DRAFT | SUBMITTED | UNDER_REVIEW | INTERVIEW_SCHEDULED | ACCEPTED | REJECTED | WAITLISTED | WITHDRAWN
```

### Commandes Prisma Utiles

```bash
# Générer le client après modification du schema
pnpm prisma:generate

# Créer et appliquer une migration
pnpm prisma:migrate

# Ouvrir Prisma Studio (GUI)
pnpm prisma:studio

# Reset DB + migrations + seed (dev uniquement)
pnpm prisma:migrate reset --force && pnpm prisma:seed

# Voir le status des migrations
pnpm prisma migrate status

# Formater le schema
pnpm prisma format
```

---

## 📖 API Documentation (Swagger)

L'API est entièrement documentée avec **OpenAPI 3.0** via Swagger.

### Accès

- **Interface Swagger UI** : `http://localhost:3001/api/docs`
- **Spec JSON** : `http://localhost:3001/api/docs.json`

### Fonctionnalités Swagger

- ✅ **Try it out** : Tester les endpoints directement
- ✅ **Auth JWT** : Bouton "Authorize" pour tester avec token
- ✅ **Schemas complets** : Tous les modèles de requête/réponse
- ✅ **Exemples** : Données d'exemple pour chaque endpoint
- ✅ **Groupement par tags** : Auth, Users, Startups, Programs, etc.

### Authentification dans Swagger

1. Cliquer sur **"Authorize"** (🔒 en haut à droite)
2. Entrer : `Bearer <votre_access_token>`
3. Cliquer **"Authorize"** → **"Close"**
4. Tous les endpoints protégés utiliseront ce token

---

## 🔐 Authentification

### Système JWT Double Token

| Token | Durée | Usage | Stockage |
|-------|-------|-------|----------|
| **Access Token** | 15 min | Authentification requêtes API | Mémoire (JS) |
| **Refresh Token** | 7 jours | Obtenir nouveau access token | DB + HttpOnly Cookie |

### Flux d'authentification

```
1. POST /auth/register     → Créer compte (status: PENDING_VERIFICATION)
2. Vérification email      → (TODO: lien email) → status: ACTIVE
3. POST /auth/login        → { accessToken, refreshToken, user }
4. Requêtes API            → Header: Authorization: Bearer <accessToken>
5. POST /auth/refresh      → { accessToken, refreshToken } (rotate)
6. POST /auth/logout       → Révoquer refresh token
```

### Endpoints Auth

| Méthode | Endpoint | Description | Auth |
|---------|----------|-------------|------|
| POST | `/auth/register` | Inscription | ❌ |
| POST | `/auth/login` | Connexion | ❌ |
| POST | `/auth/refresh` | Rafraîchir token | ❌ |
| POST | `/auth/logout` | Déconnexion | ✅ |
| POST | `/auth/change-password` | Changer mot de passe | ✅ |
| POST | `/auth/forgot-password` | Demander reset | ❌ |
| POST | `/auth/reset-password` | Reset avec token | ❌ |
| GET | `/auth/me` | Profil utilisateur | ✅ |

### Exemple Connexion

```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "founder1@startup.cm", "password": "password123"}'
```

Réponse :
```json
{
  "success": true,
  "message": "Connexion réussie",
  "data": {
    "user": { "id": "...", "email": "...", "role": "STARTUP_FOUNDER", ... },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900
  }
}
```

---

## 📡 Endpoints Principaux

### Base URL : `http://localhost:3001/api/v1`

### 📁 Startups

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| GET | `/startups` | Lister (pagination, filtres) | Tous |
| GET | `/startups/stats/overview` | Statistiques | Tous |
| GET | `/startups/slug/:slug` | Par slug (public) | Tous |
| GET | `/startups/:id` | Par ID | Tous* |
| POST | `/startups` | Créer sa startup | FOUNDER |
| PUT | `/startups/:id` | Modifier sa startup | FOUNDER* |
| POST | `/startups/:id/submit` | Soumettre pour revue | FOUNDER |
| DELETE | `/startups/:id` | Supprimer | ADMIN |

*Accès : Propriétaire ou ADMIN/MANAGER/INVESTOR (selon status)

### 📁 Programmes

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| GET | `/programs/open` | Programmes ouverts (public) | Tous |
| GET | `/programs` | Lister | Tous |
| GET | `/programs/:id` | Détail | Tous |
| POST | `/programs` | Créer | ADMIN, MANAGER |
| PUT | `/programs/:id` | Modifier | ADMIN, MANAGER |
| DELETE | `/programs/:id` | Supprimer | ADMIN |
| POST | `/programs/:id/open` | Ouvrir candidatures | ADMIN, MANAGER |
| POST | `/programs/:id/close` | Fermer candidatures | ADMIN, MANAGER |

### 📁 Candidatures

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| GET | `/applications` | Lister (admin: toutes, user: siennes) | Tous |
| GET | `/applications/my` | Mes candidatures | FOUNDER |
| GET | `/applications/stats/overview` | Stats | Tous |
| GET | `/applications/:id` | Détail | Propriétaire/Admin |
| POST | `/applications` | Postuler | FOUNDER |
| PUT | `/applications/:id` | Modifier (brouillon) / Revue (admin) | Propriétaire/Admin |
| POST | `/applications/:id/submit` | Soumettre brouillon | FOUNDER |
| DELETE | `/applications/:id` | Supprimer (brouillon) | Propriétaire/Admin |

### 📁 Mentorat

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| GET | `/mentorships/mentors` | Mentors publics | Tous |
| GET | `/mentorships/mentors/:id` | Profil mentor | Tous |
| POST | `/mentorships/profile` | Créer profil mentor | MENTOR |
| PUT | `/mentorships/profile` | Modifier profil | MENTOR |
| GET | `/mentorships` | Mes mentorats | MENTOR/FOUNDER |
| GET | `/mentorships/:id` | Détail mentorat | Participants |
| POST | `/mentorships` | Demander mentorat | FOUNDER |
| PUT | `/mentorships/:id` | Accepter/Refuser/Notes | Mentor/Mentoré |
| DELETE | `/mentorships/:id` | Annuler | Participants/Admin |

### 📁 Événements

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| GET | `/events/upcoming` | Événements à venir (public) | Tous |
| GET | `/events/slug/:slug` | Par slug | Tous |
| GET | `/events` | Lister | Tous |
| GET | `/events/:id` | Détail + mon inscription | Tous |
| POST | `/events` | Créer | ADMIN, MANAGER |
| PUT | `/events/:id` | Modifier | ADMIN, MANAGER |
| DELETE | `/events/:id` | Supprimer | ADMIN |
| POST | `/events/:id/register` | S'inscrire | Tous |
| DELETE | `/events/:id/register` | Annuler inscription | Participant |
| GET | `/events/:id/registrations` | Inscriptions (orga) | ADMIN, MANAGER, Créateur |

### 📁 Actualités

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| GET | `/news/published` | Articles publiés (public) | Tous |
| GET | `/news/slug/:slug` | Par slug | Tous |
| GET | `/news/types/list` | Types disponibles | Tous |
| GET | `/news` | Lister (admin: toutes) | Tous |
| GET | `/news/:id` | Détail | Tous* |
| POST | `/news` | Créer | ADMIN, MANAGER |
| PUT | `/news/:id` | Modifier | Auteur/Admin |
| DELETE | `/news/:id` | Supprimer | Auteur/Admin |

### 📁 Ressources

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| GET | `/resources/public` | Ressources publiques | Tous |
| GET | `/resources/types/list` | Types disponibles | Tous |
| GET | `/resources` | Lister | Tous |
| GET | `/resources/:id` | Détail | Tous* |
| POST | `/resources/:id/download` | Tracker téléchargement | Tous* |
| POST | `/resources` | Créer | ADMIN, MANAGER |
| PUT | `/resources/:id` | Modifier | Auteur/Admin |
| DELETE | `/resources/:id` | Supprimer | Auteur/Admin |

### 📁 Contact

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| POST | `/contacts` | Envoyer message | Public |
| GET | `/contacts` | Lister messages | ADMIN, MANAGER |
| GET | `/contacts/stats/overview` | Stats | ADMIN, MANAGER |
| GET | `/contacts/:id` | Détail | ADMIN, MANAGER |
| PUT | `/contacts/:id` | Modifier statut | ADMIN, MANAGER |
| DELETE | `/contacts/:id` | Supprimer | ADMIN |

### 📁 Dashboard

| Méthode | Endpoint | Description | Rôles |
|---------|----------|-------------|-------|
| GET | `/dashboard/overview` | Vue d'ensemble (adaptée au rôle) | Tous |
| GET | `/dashboard/startups/metrics` | Métriques startups (graphiques) | Tous |
| GET | `/dashboard/programs/stats` | Stats programmes | ADMIN, MANAGER |
| GET | `/dashboard/events/stats` | Stats événements | ADMIN, MANAGER |

---

## 👮 Rôles & Permissions

### Matrice des permissions

| Ressource | ADMIN | MANAGER | MENTOR | FOUNDER | INVESTOR | PARTNER |
|-----------|-------|---------|--------|---------|----------|---------|
| **Users** (CRUD) | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Startups** (own) | ✅ | ✅ | ❌ | ✅ | 👁️ | 👁️ |
| **Startups** (all) | ✅ | ✅ | ❌ | ❌ | 👁️* | 👁️* |
| **Programs** | ✅ | ✅ | ❌ | 👁️ | 👁️ | 👁️ |
| **Applications** (own) | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Applications** (all) | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Mentor Profile** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Mentorships** (own) | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Events** | ✅ | ✅ | ❌ | 👁️ | 👁️ | 👁️ |
| **Event Registration** | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ |
| **News** | ✅ | ✅ | ❌ | 👁️* | 👁️* | 👁️* |
| **Resources** | ✅ | ✅ | ❌ | 👁️* | 👁️* | 👁️* |
| **Contacts** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Dashboard (admin)** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |

* = Accès lecture seule aux éléments publics/publiés

### Vérification des permissions

```typescript
// Dans les contrôleurs
import { authorize } from '@/middleware/auth';

// Route accessible par ADMIN et MANAGER
router.put('/:id', authorize('ADMIN', 'MANAGER'), controller.update);

// Vérification propriétaire (ex: startup)
const authorizeOwner = (getResourceUserId) => async (req, res, next) => {
  if (['ADMIN', 'MANAGER'].includes(req.user!.role)) return next();
  const resourceUserId = await getResourceUserId(req);
  if (resourceUserId !== req.user!.id) return next(ApiError.forbidden());
  next();
};
```

---

## 💻 Développement

### Structure des commits (Conventional Commits)

```bash
feat: nouvelle fonctionnalité
fix: correction de bug
docs: documentation
style: formatage (prettier)
refactor: refactoring sans changement fonctionnel
test: ajout/modification tests
chore: maintenance (deps, config)
```

### Commandes utiles

```bash
# Développement avec hot reload
pnpm dev

# Build TypeScript
pnpm build

# Linter
pnpm lint

# Type check
pnpm typecheck

# Tests
pnpm test
pnpm test:watch

# Prisma Studio
pnpm prisma:studio

# Seed DB
pnpm prisma:seed
```

### Ajouter un nouvel endpoint

1. **Schema de validation** dans `src/middleware/validation.ts`
2. **Contrôleur** dans `src/controllers/`
3. **Route** dans `src/routes/`
4. **Enregistrer la route** dans `src/routes/index.ts`
5. **Tester via Swagger** ou `curl`

### Exemple : Nouvel endpoint "GET /startups/:id/team"

```typescript
// 1. Validation (dans schemas)
startupTeamParams: z.object({
  params: z.object({ id: z.string().cuid() }),
}),

// 2. Contrôleur (dans startupController.ts)
getTeam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const team = await this.prisma.teamMember.findMany({
    where: { startupId: id },
    orderBy: { isFounder: 'desc' },
  });
  this.success(res, team);
});

// 3. Route (dans startups.ts)
router.get('/:id/team', validate(schemas.idParam), asyncHandler(startupController.getTeam));
```

---

## 🚀 Déploiement

### Production avec Docker

```bash
# Build image production
docker build --target production -t gshi-backend:prod .

# Run container
docker run -d \
  --name gshi-backend \
  -p 3001:3001 \
  -e NODE_ENV=production \
  -e DATABASE_URL="postgresql://..." \
  -e JWT_SECRET="..." \
  -e JWT_REFRESH_SECRET="..." \
  gshi-backend:prod
```

### Variables critiques production

```env
NODE_ENV=production
JWT_SECRET=<64+ chars random>
JWT_REFRESH_SECRET=<64+ chars random>
DATABASE_URL=<managed postgres url>
CORS_ORIGIN=https://votre-domaine.com
FRONTEND_URL=https://votre-domaine.com
LOG_LEVEL=warn
```

### Checklist déploiement

- [ ] Secrets JWT générés (64+ caractères)
- [ ] Base de données managée (supabase, railway, aws rds...)
- [ ] Migrations appliquées (`prisma migrate deploy`)
- [ ] HTTPS configuré (reverse proxy nginx/traefik)
- [ ] Rate limiting ajusté pour production
- [ ] Logs centralisés (datadog, sentry, etc.)
- [ ] Health check configuré pour orchestrateur
- [ ] Backup DB automatisé
- [ ] Monitoring / Alerting

---

## 🧪 Tests

```bash
# Tous les tests
pnpm test

# Watch mode
pnpm test:watch

# Coverage
pnpm test -- --coverage
```

### Structure tests

```
tests/
├── unit/           # Tests unitaires (contrôleurs, utils)
├── integration/    # Tests d'intégration (API endpoints)
├── fixtures/       # Données de test
└── setup.ts        # Configuration Jest
```

### Exemple test contrôleur

```typescript
// tests/unit/authController.test.ts
import { authController } from '@/controllers/authController';
import { prisma } from '@/config/prisma';

describe('AuthController', () => {
  beforeAll(async () => {
    await prisma.user.deleteMany();
  });

  it('should register a new user', async () => {
    const mockReq = { body: { email: 'test@test.com', password: 'password123', firstName: 'Test', lastName: 'User' } };
    const mockRes = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    
    await authController.register(mockReq as any, mockRes as any);
    
    expect(mockRes.status).toHaveBeenCalledWith(201);
    expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({ user: expect.any(Object) })
    }));
  });
});
```

---

## 📁 Structure Complète du Projet

```
backend/
├── prisma/
│   ├── schema.prisma      # Schéma base de données
│   └── seed.ts            # Données initiales
├── src/
│   ├── config/            # Configuration
│   ├── controllers/       # Contrôleurs MVC
│   ├── jobs/              # Tâches périodiques
│   ├── middleware/        # Middlewares Express
│   ├── routes/            # Routes API
│   ├── types/             # Types TypeScript
│   ├── utils/             # Utilitaires
│   └── index.ts           # Entry point
├── tests/                 # Tests (à créer)
├── dist/                  # Build output (gitignored)
├── node_modules/          # Dépendances (gitignored)
├── .env                   # Variables locales (gitignored)
├── .env.example           # Template variables
├── package.json
├── tsconfig.json
├── docker-compose.yml
├── Dockerfile
└── README.md
```

---

## 🤝 Contribution

1. Fork le projet
2. Créer une branche (`git checkout -b feature/amazing-feature`)
3. Commit (`git commit -m 'feat: add amazing feature'`)
4. Push (`git push origin feature/amazing-feature`)
5. Ouvrir une Pull Request

### Standards de code

- **TypeScript strict** : `strict: true` dans tsconfig
- **ESLint + Prettier** : Formatage automatique
- **Conventional Commits** : Messages standardisés
- **Tests** : Couverture > 80% pour nouvelle logique

---

## 📄 Licence

MIT License - voir [LICENSE](LICENSE) pour plus de détails.

---

## 📞 Support

- **Email** : support@gshi.cm
- **Documentation API** : http://localhost:3001/api/docs
- **Issues** : GitHub Issues

---

## 🙏 Remerciements

Développé pour **Green Startups Hive Incubator (GSHI)** - Foumbot, Cameroun 🇨🇲

*Soutenir l'innovation agricole en Afrique !*