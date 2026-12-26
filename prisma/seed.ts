/**
 * Prisma Seed Script
 * Populates the database with initial data for development
 */

import { PrismaClient, UserRole, UserStatus, StartupStage, StartupStatus, ProgramType, ProgramStatus, ApplicationStatus, EventType, EventStatus, MentorshipStatus, NewsType, ResourceType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // ============================================
  // CLEAN UP (development only)
  // ============================================
  if (process.env.NODE_ENV === 'development') {
    console.log('🧹 Cleaning existing data...');
    await prisma.auditLog.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.eventRegistration.deleteMany();
    await prisma.eventSpeaker.deleteMany();
    await prisma.event.deleteMany();
    await prisma.programMentor.deleteMany();
    await prisma.mentorship.deleteMany();
    await prisma.mentorProfile.deleteMany();
    await prisma.application.deleteMany();
    await prisma.cohort.deleteMany();
    await prisma.program.deleteMany();
    await prisma.metric.deleteMany();
    await prisma.document.deleteMany();
    await prisma.teamMember.deleteMany();
    await prisma.pitch.deleteMany();
    await prisma.startup.deleteMany();
    await prisma.sector.deleteMany();
    await prisma.resource.deleteMany();
    await prisma.news.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.setting.deleteMany();
    await prisma.user.deleteMany();
  }

  // ============================================
  // CREATE USERS
  // ============================================
  console.log('👥 Creating users...');

  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@gshi.cm',
      passwordHash,
      firstName: 'Admin',
      lastName: 'GSHI',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: 'manager@gshi.cm',
      passwordHash,
      firstName: 'Marie',
      lastName: 'Kamga',
      phone: '+237 6xx xx xx xx',
      role: UserRole.MANAGER,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });

  const mentor1 = await prisma.user.create({
    data: {
      email: 'mentor1@gshi.cm',
      passwordHash,
      firstName: 'Jean',
      lastName: 'Nkoum',
      phone: '+237 6xx xx xx xx',
      role: UserRole.MENTOR,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });

  const mentor2 = await prisma.user.create({
    data: {
      email: 'mentor2@gshi.cm',
      passwordHash,
      firstName: 'Aïcha',
      lastName: 'Bello',
      phone: '+237 6xx xx xx xx',
      role: UserRole.MENTOR,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });

  const founder1 = await prisma.user.create({
    data: {
      email: 'founder1@startup.cm',
      passwordHash,
      firstName: 'Paul',
      lastName: 'Tchoua',
      phone: '+237 6xx xx xx xx',
      role: UserRole.STARTUP_FOUNDER,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });

  const founder2 = await prisma.user.create({
    data: {
      email: 'founder2@startup.cm',
      passwordHash,
      firstName: 'Fatou',
      lastName: 'Mbarga',
      phone: '+237 6xx xx xx xx',
      role: UserRole.STARTUP_FOUNDER,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });

  const investor = await prisma.user.create({
    data: {
      email: 'investor@gshi.cm',
      passwordHash,
      firstName: 'Pierre',
      lastName: 'Fouda',
      phone: '+237 6xx xx xx xx',
      role: UserRole.INVESTOR,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });

  console.log('✅ Users created');

  // ============================================
  // CREATE SECTORS
  // ============================================
  console.log('🌾 Creating sectors...');

  const sectors = await Promise.all([
    prisma.sector.create({
      data: {
        name: 'Agrotech',
        slug: 'agrotech',
        description: 'Technologies agricoles : IoT, drones, capteurs, agriculture de précision',
        icon: 'tractor',
        color: '#174b35',
        sortOrder: 1,
      },
    }),
    prisma.sector.create({
      data: {
        name: 'Agri-fintech',
        slug: 'agri-fintech',
        description: 'Services financiers pour l\'agriculture : microcrédit, assurance, paiements',
        icon: 'credit-card',
        color: '#2d7d46',
        sortOrder: 2,
      },
    }),
    prisma.sector.create({
      data: {
        name: 'E-commerce agricole',
        slug: 'ecommerce-agricole',
        description: 'Plateformes de vente directe, marketplaces, circuits courts',
        icon: 'shopping-cart',
        color: '#4a9b5f',
        sortOrder: 3,
      },
    }),
    prisma.sector.create({
      data: {
        name: 'Transformation alimentaire',
        slug: 'transformation-alimentaire',
        description: 'Valorisation des produits agricoles, conservation, emballage',
        icon: 'factory',
        color: '#6bbf7a',
        sortOrder: 4,
      },
    }),
    prisma.sector.create({
      data: {
        name: 'Élevage & Aquaculture',
        slug: 'elevage-aquaculture',
        description: 'Technologies pour l\'élevage moderne et l\'aquaculture durable',
        icon: 'fish',
        color: '#8de395',
        sortOrder: 5,
      },
    }),
    prisma.sector.create({
      data: {
        name: 'Énergies renouvelables rurales',
        slug: 'energies-renouvelables',
        description: 'Solaire, biogaz, éolien pour zones rurales agricoles',
        icon: 'solar-panel',
        color: '#b0f7b0',
        sortOrder: 6,
      },
    }),
  ]);

  console.log('✅ Sectors created');

  // ============================================
  // CREATE MENTOR PROFILES
  // ============================================
  console.log('🎓 Creating mentor profiles...');

  const mentorProfile1 = await prisma.mentorProfile.create({
    data: {
      userId: mentor1.id,
      title: 'Expert Agrotech & IoT',
      company: 'AgriTech Solutions Cameroun',
      expertise: ['IoT Agriculture', 'Capteurs', 'Agriculture de précision', 'Analyse de données'],
      industries: ['Agrotech', 'Transformation alimentaire'],
      bio: 'Ingénieur agronome avec 15 ans d\'expérience dans les technologies agricoles. Spécialiste des systèmes IoT pour le monitoring des cultures et l\'optimisation des rendements. A accompagné plus de 30 startups en Afrique.',
      linkedinUrl: 'https://linkedin.com/in/jeannkoum',
      yearsExperience: 15,
      hourlyRate: 50000,
      currency: 'XAF',
      availability: 'Lundi-Vendredi 9h-17h, Samedi 9h-12h',
      languages: ['fr', 'en'],
      isActive: true,
    },
  });

  const mentorProfile2 = await prisma.mentorProfile.create({
    data: {
      userId: mentor2.id,
      title: 'Spécialiste Agri-Fintech & Inclusion Financière',
      company: 'Banque Populaire du Cameroun',
      expertise: ['Microfinance', 'Assurance agricole', 'Paiements mobiles', 'Levée de fonds'],
      industries: ['Agri-fintech', 'E-commerce agricole'],
      bio: 'Experte en inclusion financière rurale avec 12 ans d\'expérience dans la banque et la fintech. A structuré des produits financiers pour plus de 50000 agriculteurs. Passionnée par l\'accès au financement pour les PME agricoles.',
      linkedinUrl: 'https://linkedin.com/in/aichabello',
      yearsExperience: 12,
      hourlyRate: 45000,
      currency: 'XAF',
      availability: 'Mardi-Samedi 8h-16h',
      languages: ['fr', 'en', 'fulfulde'],
      isActive: true,
    },
  });

  console.log('✅ Mentor profiles created');

  // ============================================
  // CREATE STARTUPS
  // ============================================
  console.log('🚀 Creating startups...');

  const startup1 = await prisma.startup.create({
    data: {
      name: 'AgriConnect',
      slug: 'agriconnect',
      tagline: 'Connecter les agriculteurs aux marchés',
      description: 'Plateforme digitale qui met en relation directe les producteurs agricoles avec les acheteurs (grossistes, transformateurs, particuliers) pour réduire les intermédiaires et augmenter les revenus des agriculteurs.',
      problem: 'Les agriculteurs camerounais perdent 30-40% de leur revenu à cause des intermédiaires. Ils n\'ont pas accès aux informations de prix en temps réel et vendent souvent à perte.',
      solution: 'Application mobile et web permettant aux agriculteurs de publier leurs récoltes, de consulter les prix du marché en temps réel, et de vendre directement aux acheteurs. Intègre un système de paiement mobile sécurisé.',
      targetMarket: '500 000 agriculteurs au Cameroun, marché adressable de 2M en Afrique Centrale. Focus initial sur les régions du Centre, Ouest et Adamaoua.',
      businessModel: 'Commission de 5% sur chaque transaction + abonnement premium pour fonctionnalités avancées (analytics, prévisions de prix, assurance récolte).',
      traction: '800 agriculteurs inscrits en bêta, 150 transactions/mois, GMV mensuel de 15M XAF. Partenariats avec 3 coopératives.',
      stage: StartupStage.MVP,
      status: StartupStatus.ACTIVE,
      foundedAt: new Date('2023-03-15'),
      website: 'https://agriconnect.cm',
      linkedinUrl: 'https://linkedin.com/company/agriconnect-cm',
      location: 'Yaoundé, Cameroun',
      employeeCount: 4,
      revenue: 2500000,
      fundingRaised: 15000000,
      lookingForFunding: true,
      fundingAmount: 50000000,
      equityOffered: 15,
      sectorId: sectors[0].id, // Agrotech
      founderId: founder1.id,
    },
  });

  const startup2 = await prisma.startup.create({
    data: {
      name: 'FarmFinance',
      slug: 'farmfinance',
      tagline: 'Financement accessible pour chaque agriculteur',
      description: 'Plateforme de scoring de crédit alternative utilisant les données agricoles (rendements historiques, météo, pratiques) pour permettre aux institutions financières d\'octroyer des prêts aux agriculteurs sans historique bancaire.',
      problem: '90% des agriculteurs camerounais n\'ont pas accès au crédit formel. Les banques exigent des garanties foncières impossibles à fournir.',
      solution: 'Algorithme de scoring basé sur données satellite, météo, pratiques culturales et historique de production. API pour banques et MFIs. Assurance récolte intégrée.',
      targetMarket: '2M petits exploitants au Cameroun, 50M en Afrique subsaharienne. Partenariats visés avec 10 banques et 20 MFIs.',
      businessModel: 'Frais de scoring par dossier (2000 XAF) + commission sur prêts octroyés (1%) + prime d\'assurance partagée.',
      traction: 'Pilote avec 2 MFIs, 500 dossiers scorés, taux de défaut < 3%. 120M XAF de prêts facilités.',
      stage: StartupStage.VALIDATION,
      status: StartupStatus.ACTIVE,
      foundedAt: new Date('2023-07-01'),
      website: 'https://farmfinance.cm',
      location: 'Douala, Cameroun',
      employeeCount: 6,
      revenue: 800000,
      fundingRaised: 25000000,
      lookingForFunding: true,
      fundingAmount: 100000000,
      equityOffered: 20,
      sectorId: sectors[1].id, // Agri-fintech
      founderId: founder2.id,
    },
  });

  // Add team members
  await prisma.teamMember.createMany({
    data: [
      {
        startupId: startup1.id,
        firstName: 'Marie',
        lastName: 'Ndong',
        email: 'marie@agriconnect.cm',
        role: 'CTO',
        bio: 'Développeuse full-stack, 8 ans exp. React/Node.js, spécialiste mobile.',
        linkedin: 'https://linkedin.com/in/marierendong',
        isFounder: false,
      },
      {
        startupId: startup1.id,
        firstName: 'Jean',
        lastName: 'Bassama',
        email: 'jean@agriconnect.cm',
        role: 'Directeur Opérations',
        bio: 'Agronome, 10 ans terrain, gestion coopératives, relations agriculteurs.',
        linkedin: 'https://linkedin.com/in/jeanbassama',
        isFounder: false,
      },
      {
        startupId: startup2.id,
        firstName: 'Pierre',
        lastName: 'Mballa',
        email: 'pierre@farmfinance.cm',
        role: 'Data Scientist',
        bio: 'PhD Machine Learning, spécialiste scoring crédit, données alternatives.',
        linkedin: 'https://linkedin.com/in/pierremballa',
        isFounder: false,
      },
    ],
  });

  console.log('✅ Startups created');

  // ============================================
  // CREATE PROGRAMS
  // ============================================
  console.log('📚 Creating programs...');

  const program1 = await prisma.program.create({
    data: {
      name: 'Incubation Agrotech 2024',
      slug: 'incubation-agrotech-2024',
      type: ProgramType.INCUBATION,
      status: ProgramStatus.IN_PROGRESS,
      description: 'Programme d\'incubation de 6 mois pour startups agrotech en phase d\'idéation et validation. Accompagnement technique, business, levée de fonds et mise en marché.',
      objectives: 'Valider le product-market fit, structurer le business model, préparer la levée de fonds pre-seed, lancer le MVP.',
      curriculum: 'Mois 1: Validation problème/solution. Mois 2: Business model & pricing. Mois 3: MVP development. Mois 4: Go-to-market. Mois 5: Fundraising. Mois 6: Demo Day.',
      benefits: 'Espace de coworking, mentors dédiés, accès investisseurs, crédits cloud (AWS/Azure), formations juridiques/comptables, réseau alumni.',
      requirements: 'Équipe de 2+ personnes, projet agrotech, disponibilité temps plein, basé au Cameroun.',
      durationWeeks: 24,
      maxParticipants: 15,
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-07-15'),
      applicationOpen: new Date('2023-10-01'),
      applicationClose: new Date('2023-12-15'),
      location: 'Foumbot, Cameroun',
      isHybrid: true,
      onlinePlatform: 'Zoom + Slack',
      coverImage: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854',
    },
  });

  const program2 = await prisma.program.create({
    data: {
      name: 'Accélération Scale-Up 2024',
      slug: 'acceleration-scaleup-2024',
      type: ProgramType.ACCELERATION,
      status: ProgramStatus.OPEN_FOR_APPLICATIONS,
      description: 'Programme d\'accélération intensif de 3 mois pour startups avec traction prouvée, prêtes à scaler. Focus croissance, internationalisation, série A.',
      objectives: 'Accélérer la croissance (3x en 3 mois), préparer série A, expansion régionale, structuration organisationnelle.',
      curriculum: 'Mois 1: Growth hacking & metrics. Mois 2: Expansion & partnerships. Mois 3: Fundraising série A & Demo Day international.',
      benefits: 'Investissement 50M XAF (SAFE), mentors serial entrepreneurs, bureau à Station F (Paris), réseau investisseurs internationaux, support juridique international.',
      requirements: 'Startup avec 10M+ XAF MRR, équipe 5+, traction 6+ mois, ambition panafricaine.',
      durationWeeks: 12,
      maxParticipants: 8,
      startDate: new Date('2024-04-01'),
      endDate: new Date('2024-06-30'),
      applicationOpen: new Date('2024-01-15'),
      applicationClose: new Date('2024-03-01'),
      location: 'Foumbot, Cameroun / Paris, France',
      isHybrid: true,
      onlinePlatform: 'Zoom + Notion + Slack',
      coverImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978',
    },
  });

  const program3 = await prisma.program.create({
    data: {
      name: 'Pre-Incubation Agripreneurs',
      slug: 'pre-incubation-agripreneurs',
      type: ProgramType.PRE_INCUBATION,
      status: ProgramStatus.DRAFT,
      description: 'Programme de 8 semaines pour porteurs de projets agricoles innovants. Validation d\'idée, prototypage, premiers utilisateurs.',
      objectives: 'Transformer une idée en prototype testable, valider la demande, constituer une équipe.',
      curriculum: 'Semaines 1-2: Idéation & recherche. Semaines 3-4: Prototypage. Semaines 5-6: Tests utilisateurs. Semaines 7-8: Pitch & prochaine étape.',
      benefits: 'Ateliers hebdomadaires, mentorat léger, accès espace coworking, petit budget prototypage (100k XAF), certificat GSHI.',
      requirements: 'Idée projet agricole/agritech, motivation, disponibilité 10h/semaine, pas d\'équipe requise.',
      durationWeeks: 8,
      maxParticipants: 25,
      applicationOpen: new Date('2024-03-01'),
      applicationClose: new Date('2024-04-15'),
      location: 'Foumbot, Cameroun',
      isHybrid: false,
    },
  });

  // Create cohorts
  await prisma.cohort.createMany({
    data: [
      { name: 'Cohorte 1 - Janvier 2024', number: 1, startDate: new Date('2024-01-15'), endDate: new Date('2024-07-15'), programId: program1.id },
      { name: 'Cohorte 1 - Avril 2024', number: 1, startDate: new Date('2024-04-01'), endDate: new Date('2024-06-30'), programId: program2.id },
    ],
  });

  // Link mentors to programs
  await prisma.programMentor.createMany({
    data: [
      { programId: program1.id, mentorId: mentorProfile1.id, role: 'lead_mentor', hoursPerWeek: 4 },
      { programId: program1.id, mentorId: mentorProfile2.id, role: 'subject_expert', hoursPerWeek: 2 },
      { programId: program2.id, mentorId: mentorProfile1.id, role: 'subject_expert', hoursPerWeek: 2 },
      { programId: program2.id, mentorId: mentorProfile2.id, role: 'lead_mentor', hoursPerWeek: 4 },
    ],
  });

  console.log('✅ Programs created');

  // ============================================
  // CREATE APPLICATIONS
  // ============================================
  console.log('📝 Creating applications...');

  const cohort1 = await prisma.cohort.findFirst({ where: { programId: program1.id } });

  await prisma.application.createMany({
    data: [
      {
        userId: founder1.id,
        startupId: startup1.id,
        programId: program1.id,
        cohortId: cohort1?.id,
        status: ApplicationStatus.ACCEPTED,
        motivation: 'AgriConnect a besoin de structuration pour passer au niveau supérieur. Le programme GSHI correspond exactement à nos besoins : mentoring technique, préparation levée de fonds, et réseau.',
        whyThisProgram: 'Focus agrotech, mentors experts IoT, accès investisseurs agritech, localisation Cameroun.',
        answers: { teamSize: 4, monthlyRevenue: 2500000, biggestChallenge: 'Acquisition clients à grande échelle' },
        submittedAt: new Date('2023-11-15'),
        reviewedAt: new Date('2023-12-20'),
        reviewedBy: manager.id,
        score: 85,
      },
      {
        userId: founder2.id,
        startupId: startup2.id,
        programId: program2.id,
        status: ApplicationStatus.UNDER_REVIEW,
        motivation: 'FarmFinance est prêt à scaler. Nous avons validé le produit, le marché, et le modèle. Il nous faut maintenant l\'expertise pour la série A et l\'expansion panafricaine.',
        whyThisProgram: 'Programme accélération avec investissement, réseau international, mentors serial entrepreneurs.',
        answers: { teamSize: 6, monthlyRevenue: 800000, mrr: 800000, biggestChallenge: 'Expansion multi-pays et conformité réglementaire' },
        submittedAt: new Date('2024-02-10'),
      },
    ],
  });

  console.log('✅ Applications created');

  // ============================================
  // CREATE EVENTS
  // ============================================
  console.log('📅 Creating events...');

  const event1 = await prisma.event.create({
    data: {
      title: 'Workshop IoT pour l\'Agriculture de Précision',
      slug: 'workshop-iot-agriculture-precision',
      type: EventType.WORKSHOP,
      status: EventStatus.COMPLETED,
      description: 'Atelier pratique de 2 jours sur l\'utilisation des capteurs IoT, drones et analyse de données pour optimiser les rendements agricoles. Sessions théoriques et pratiques sur terrain.',
      shortDescription: 'Maîtrisez les technologies IoT pour l\'agriculture de précision',
      startDate: new Date('2024-02-10T09:00:00'),
      endDate: new Date('2024-02-11T17:00:00'),
      location: 'GSHI Incubator, Foumbot',
      isOnline: false,
      maxAttendees: 30,
      coverImage: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854',
      requiresRegistration: true,
      registrationDeadline: new Date('2024-02-05'),
      programId: program1.id,
      createdBy: manager.id,
    },
  });

  const event2 = await prisma.event.create({
    data: {
      title: 'Pitch Day - Cohorte Incubation Agrotech',
      slug: 'pitch-day-cohorte-incubation-agrotech',
      type: EventType.PITCH_DAY,
      status: EventStatus.REGISTRATION_OPEN,
      description: 'Journée de pitch des startups de la cohorte d\'incubation agrotech devant un jury d\'investisseurs et partenaires. Chaque startup a 10 minutes pour pitcher + 5 min Q&A.',
      shortDescription: 'Découvrez les pépites agrotech de demain',
      startDate: new Date('2024-07-15T09:00:00'),
      endDate: new Date('2024-07-15T17:00:00'),
      location: 'Hôtel de Ville, Foumbot',
      isOnline: true,
      meetingUrl: 'https://zoom.us/j/xxx',
      maxAttendees: 100,
      coverImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978',
      requiresRegistration: true,
      registrationDeadline: new Date('2024-07-10'),
      programId: program1.id,
      createdBy: manager.id,
    },
  });

  const event3 = await prisma.event.create({
    data: {
      title: 'Networking Investisseurs & Startups Agri',
      slug: 'networking-investisseurs-startups-agri',
      type: EventType.NETWORKING,
      status: EventStatus.PUBLISHED,
      description: 'Soirée networking informelle pour connecter investisseurs, partenaires et startups du secteur agricole. Format speed-dating + cocktail.',
      shortDescription: 'Rencontrez vos futurs partenaires et investisseurs',
      startDate: new Date('2024-03-20T18:00:00'),
      endDate: new Date('2024-03-20T21:00:00'),
      location: 'La Résidence, Yaoundé',
      isOnline: false,
      maxAttendees: 50,
      requiresRegistration: true,
      registrationDeadline: new Date('2024-03-18'),
      createdBy: admin.id,
    },
  });

  // Event speakers
  await prisma.eventSpeaker.createMany({
    data: [
      { eventId: event1.id, name: 'Jean Nkoum', title: 'Expert Agrotech & IoT', company: 'AgriTech Solutions', bio: '15 ans exp. IoT agriculture', sortOrder: 1 },
      { eventId: event1.id, name: 'Dr. Marie Tchinda', title: 'Chercheuse IRAD', company: 'Institut de Recherche Agricole', bio: 'Spécialiste capteurs sol', sortOrder: 2 },
      { eventId: event2.id, name: 'Pierre Fouda', title: 'Investisseur', company: 'GSHI Ventures', bio: 'Directeur investissement', sortOrder: 1 },
      { eventId: event2.id, name: 'Aïcha Bello', title: 'Experte Agri-Fintech', company: 'Banque Populaire', bio: '12 ans inclusion financière', sortOrder: 2 },
    ],
  });

  // Registrations
  await prisma.eventRegistration.createMany({
    data: [
      { eventId: event1.id, userId: founder1.id, status: 'attended', attendedAt: new Date('2024-02-11T17:00:00'), rating: 5, feedback: 'Excellent atelier, très pratique' },
      { eventId: event1.id, userId: founder2.id, status: 'attended', attendedAt: new Date('2024-02-11T17:00:00'), rating: 4, feedback: 'Bon contenu, plus de temps pratique serait bien' },
      { eventId: event2.id, userId: investor.id, status: 'confirmed' },
      { eventId: event3.id, userId: founder1.id, status: 'confirmed' },
      { eventId: event3.id, userId: founder2.id, status: 'confirmed' },
    ],
  });

  console.log('✅ Events created');

  // ============================================
  // CREATE MENTORSHIPS
  // ============================================
  console.log('🤝 Creating mentorships...');

  await prisma.mentorship.createMany({
    data: [
      {
        menteeId: founder1.id,
        mentorId: mentor1.id,
        mentorProfileId: mentorProfile1.id,
        status: MentorshipStatus.ACTIVE,
        title: 'Développement MVP AgriConnect',
        description: 'Accompagnement technique pour le développement de l\'application mobile et l\'architecture IoT.',
        goals: 'Lancer MVP v1, mettre en place architecture scalable, recruter CTO',
        frequency: 'biweekly',
        durationWeeks: 12,
        startDate: new Date('2024-01-20'),
        meetingNotes: 'Session 1: Revue architecture. Session 2: Choix stack technique. Session 3: Plan recrutement.',
      },
      {
        menteeId: founder2.id,
        mentorId: mentor2.id,
        mentorProfileId: mentorProfile2.id,
        status: MentorshipStatus.ACTIVE,
        title: 'Préparation Série A FarmFinance',
        description: 'Structuration financière, data room, approche investisseurs pour levée de 100M XAF.',
        goals: 'Finaliser data room, identifier 20 investisseurs cibles, clôturer Série A d\'ici Q3 2024',
        frequency: 'weekly',
        durationWeeks: 16,
        startDate: new Date('2024-02-01'),
        meetingNotes: 'Session 1: Audit financials. Session 2: Construction data room. Session 3: Liste investisseurs.',
      },
    ],
  });

  console.log('✅ Mentorships created');

  // ============================================
  // CREATE NEWS
  // ============================================
  console.log('📰 Creating news...');

  await prisma.news.createMany({
    data: [
      {
        title: 'Lancement de la 2ème cohorte d\'incubation Agrotech',
        slug: 'lancement-2eme-cohorte-incubation-agrotech',
        type: NewsType.ANNOUNCEMENT,
        excerpt: 'Les candidatures sont ouvertes pour notre programme phare d\'incubation dédié aux startups agrotech camerounaises.',
        content: 'Green Startups Hive Incubator (GSHI) a le plaisir d\'annoncer l\'ouverture des candidatures pour la 2ème cohorte de son programme d\'incubation Agrotech. Ce programme de 6 mois, basé à Foumbot, accompagnera 15 startups innovantes dans le secteur agricole...',
        coverImage: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854',
        authorId: admin.id,
        isPublished: true,
        publishedAt: new Date('2024-01-15'),
      },
      {
        title: 'AgriConnect lève 15M XAF en pre-seed',
        slug: 'agriconnect-leve-15m-xaf-pre-seed',
        type: NewsType.SUCCESS_STORY,
        excerpt: 'La startup incubée chez GSHI finalise son tour pre-seed auprès d\'investisseurs locaux et de la diaspora.',
        content: 'AgriConnect, startup de la première cohorte d\'incubation GSHI, annonce une levée de 15 millions FCFA en pre-seed. Cette levée permettra d\'accélérer le développement de la plateforme et l\'acquisition de 5000 nouveaux agriculteurs...',
        coverImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978',
        authorId: manager.id,
        isPublished: true,
        publishedAt: new Date('2024-02-20'),
      },
      {
        title: 'Atelier IoT : retour sur 2 jours intenses à Foumbot',
        slug: 'atelier-iot-retour-2-jours-foumbot',
        type: NewsType.EVENT_RECAP,
        excerpt: '30 participants, 5 prototypes construits, des échanges passionnants autour de l\'agriculture de précision.',
        content: 'Notre workshop IoT pour l\'agriculture de précision s\'est tenu les 10 et 11 février à l\'incubateur. 30 entrepreneurs, agriculteurs et développeurs ont participé à cette formation intensive...',
        coverImage: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854',
        authorId: manager.id,
        isPublished: true,
        publishedAt: new Date('2024-02-12'),
      },
    ],
  });

  console.log('✅ News created');

  // ============================================
  // CREATE RESOURCES
  // ============================================
  console.log('📚 Creating resources...');

  await prisma.resource.createMany({
    data: [
      {
        title: 'Guide du Business Model pour Startups Agrotech',
        slug: 'guide-business-model-startups-agrotech',
        type: ResourceType.GUIDE,
        description: 'Guide complet pour structurer votre modèle économique : segmentation, pricing, canaux d\'acquisition, unit economics. Inclut templates Excel.',
        url: 'https://resources.gshi.cm/guides/business-model-agrotech.pdf',
        fileSize: 2500000,
        mimeType: 'application/pdf',
        tags: ['business-model', 'strategie', 'financement'],
        isPublic: true,
        authorId: manager.id,
      },
      {
        title: 'Template Pitch Deck Investisseurs (Version Agri)',
        slug: 'template-pitch-deck-investisseurs-agri',
        type: ResourceType.TEMPLATE,
        description: 'Modèle PowerPoint/Google Slides de 15 slides optimisé pour les startups agricoles. Sections : problème, solution, marché, traction, team, financials, ask.',
        url: 'https://resources.gshi.cm/templates/pitch-deck-agri.pptx',
        fileSize: 800000,
        mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        tags: ['pitch', 'levée-de-fonds', 'investisseurs'],
        isPublic: true,
        authorId: admin.id,
      },
      {
        title: 'Étude de cas : Expansion FarmFinance au Nigeria',
        slug: 'etude-cas-expansion-farmfinance-nigeria',
        type: ResourceType.CASE_STUDY,
        description: 'Analyse détaillée de l\'expansion de FarmFinance du Cameroun vers le Nigeria : stratégie, défis réglementaires, adaptation produit, résultats à 12 mois.',
        url: 'https://resources.gshi.cm/case-studies/farmfinance-nigeria.pdf',
        fileSize: 1800000,
        mimeType: 'application/pdf',
        tags: ['expansion', 'internationalisation', 'reglementation', 'fintech'],
        isPublic: true,
        authorId: mentor2.id,
      },
      {
        title: 'Vidéo : Comment pitcher votre startup agri en 3 minutes',
        slug: 'video-comment-pitcher-startup-agri-3-minutes',
        type: ResourceType.VIDEO,
        description: 'Masterclass vidéo de 45 min par Pierre Fouda (GSHI Ventures) sur la structure du pitch parfait pour investisseurs agritech.',
        url: 'https://www.youtube.com/watch?v=xxx',
        mimeType: 'video/mp4',
        tags: ['pitch', 'communication', 'investisseurs', 'masterclass'],
        isPublic: true,
        authorId: admin.id,
      },
    ],
  });

  console.log('✅ Resources created');

  // ============================================
  // CREATE SETTINGS
  // ============================================
  console.log('⚙️ Creating settings...');

  await prisma.setting.createMany({
    data: [
      { key: 'site_name', value: 'Green Startups Hive Incubator', type: 'string', category: 'general', isPublic: true, description: 'Nom du site' },
      { key: 'site_tagline', value: 'L\'incubateur des startups agritech au Cameroun', type: 'string', category: 'general', isPublic: true, description: 'Slogan du site' },
      { key: 'contact_email', value: 'contact@gshi.cm', type: 'string', category: 'contact', isPublic: true, description: 'Email de contact principal' },
      { key: 'contact_phone', value: '+237 6xx xx xx xx', type: 'string', category: 'contact', isPublic: true, description: 'Téléphone de contact' },
      { key: 'address', value: 'Foumbot, Région de l\'Ouest, Cameroun', type: 'string', category: 'contact', isPublic: true, description: 'Adresse physique' },
      { key: 'max_file_upload_mb', value: '10', type: 'number', category: 'upload', isPublic: false, description: 'Taille max upload en MB' },
      { key: 'allowed_file_types', value: '["image/jpeg","image/png","image/webp","application/pdf","video/mp4"]', type: 'json', category: 'upload', isPublic: false, description: 'Types de fichiers autorisés' },
      { key: 'application_auto_approve', value: 'false', type: 'boolean', category: 'program', isPublic: false, description: 'Approuver automatiquement les candidatures' },
      { key: 'default_program_duration_weeks', value: '24', type: 'number', category: 'program', isPublic: false, description: 'Durée défaut programme en semaines' },
    ],
  });

  console.log('✅ Settings created');

  // ============================================
  // CREATE NOTIFICATIONS
  // ============================================
  console.log('🔔 Creating notifications...');

  await prisma.notification.createMany({
    data: [
      {
        userId: founder1.id,
        type: 'APPLICATION_ACCEPTED',
        title: 'Candidature acceptée !',
        message: 'Félicitations ! Votre candidature pour le programme Incubation Agrotech 2024 a été acceptée.',
        data: { programId: program1.id, applicationId: (await prisma.application.findFirst({ where: { userId: founder1.id, programId: program1.id } }))?.id },
        isRead: false,
      },
      {
        userId: founder1.id,
        type: 'MENTORSHIP_REQUEST_ACCEPTED',
        title: 'Demande de mentorat acceptée',
        message: 'Jean Nkoum a accepté votre demande de mentorat pour "Développement MVP AgriConnect".',
        data: { mentorshipId: (await prisma.mentorship.findFirst({ where: { menteeId: founder1.id, mentorId: mentor1.id } }))?.id },
        isRead: false,
      },
      {
        userId: mentor1.id,
        type: 'NEW_MENTORSHIP_REQUEST',
        title: 'Nouvelle demande de mentorat',
        message: 'Paul Tchoua souhaite être mentoré par vous pour le développement de son MVP.',
        data: { mentorshipId: (await prisma.mentorship.findFirst({ where: { menteeId: founder1.id, mentorId: mentor1.id } }))?.id },
        isRead: true,
        readAt: new Date(),
      },
      {
        userId: founder2.id,
        type: 'EVENT_REMINDER',
        title: 'Rappel : Pitch Day dans 3 jours',
        message: 'Le Pitch Day de la cohorte Incubation Agrotech aura lieu le 15 juillet. N\'oubliez pas de finaliser votre deck !',
        data: { eventId: event2.id },
        isRead: false,
      },
    ],
  });

  console.log('✅ Notifications created');

  // ============================================
  // SUMMARY
  // ============================================
  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`   Users: ${await prisma.user.count()}`);
  console.log(`   Sectors: ${await prisma.sector.count()}`);
  console.log(`   Startups: ${await prisma.startup.count()}`);
  console.log(`   Programs: ${await prisma.program.count()}`);
  console.log(`   Applications: ${await prisma.application.count()}`);
  console.log(`   Events: ${await prisma.event.count()}`);
  console.log(`   Mentorships: ${await prisma.mentorship.count()}`);
  console.log(`   News: ${await prisma.news.count()}`);
  console.log(`   Resources: ${await prisma.resource.count()}`);
  console.log(`   Settings: ${await prisma.setting.count()}`);
  console.log(`   Notifications: ${await prisma.notification.count()}`);

  console.log('\n🔐 Test Accounts (password: password123):');
  console.log('   Admin: admin@gshi.cm');
  console.log('   Manager: manager@gshi.cm');
  console.log('   Mentor 1: mentor1@gshi.cm');
  console.log('   Mentor 2: mentor2@gshi.cm');
  console.log('   Founder 1: founder1@startup.cm');
  console.log('   Founder 2: founder2@startup.cm');
  console.log('   Investor: investor@gshi.cm');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });