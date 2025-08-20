const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function initDatabase() {
  try {
    console.log('🔧 Initializing database...');
    
    // Test connection
    await prisma.$queryRaw`SELECT 1`;
    console.log('✅ Database connection successful');
    
    // Check what tables exist
    const allTables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;
    
    const existingTables = allTables.map(t => t.table_name);
    console.log('📊 All existing tables:', existingTables);
    
    // Create User table if it doesn't exist
    if (!existingTables.includes('User')) {
      console.log('👤 Creating User table...');
      await prisma.$executeRaw`
        CREATE TABLE "User" (
          "id" TEXT NOT NULL,
          "clerkId" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "password" TEXT,
          "name" TEXT,
          "role" TEXT NOT NULL DEFAULT 'user',
          "stripeCustomerId" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "User_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ User table created');
    }
    
    // Create Template table if it doesn't exist
    if (!existingTables.includes('Template')) {
      console.log('📋 Creating Template table...');
      await prisma.$executeRaw`
        CREATE TABLE "Template" (
          "id" TEXT NOT NULL,
          "userId" TEXT,
          "name" TEXT NOT NULL,
          "type" TEXT NOT NULL,
          "description" TEXT,
          "content" JSONB NOT NULL,
          "isPublic" BOOLEAN NOT NULL DEFAULT false,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "Template_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ Template table created');
    }
    
    // Create Magnet table if it doesn't exist
    if (!existingTables.includes('Magnet')) {
      console.log('🧲 Creating Magnet table...');
      await prisma.$executeRaw`
        CREATE TABLE "Magnet" (
          "id" TEXT NOT NULL,
          "userId" TEXT NOT NULL,
          "templateId" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "description" TEXT,
          "config" JSONB NOT NULL,
          "leads" JSONB,
          "published" BOOLEAN NOT NULL DEFAULT false,
          "isPublic" BOOLEAN NOT NULL DEFAULT false,
          "publishedAt" TIMESTAMP(3),
          "publishData" JSONB,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "Magnet_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ Magnet table created');
    }
    
    // Create AssessmentQuestion table if it doesn't exist
    if (!existingTables.includes('AssessmentQuestion')) {
      console.log('📊 Creating AssessmentQuestion table...');
      await prisma.$executeRaw`
        CREATE TABLE "AssessmentQuestion" (
          "id" TEXT NOT NULL,
          "magnetId" TEXT NOT NULL,
          "question" TEXT NOT NULL,
          "order" INTEGER NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "AssessmentQuestion_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ AssessmentQuestion table created');
    }
    
    // Create AssessmentOption table if it doesn't exist
    if (!existingTables.includes('AssessmentOption')) {
      console.log('📊 Creating AssessmentOption table...');
      await prisma.$executeRaw`
        CREATE TABLE "AssessmentOption" (
          "id" TEXT NOT NULL,
          "questionId" TEXT NOT NULL,
          "text" TEXT NOT NULL,
          "isCorrect" BOOLEAN NOT NULL,
          "order" INTEGER NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "AssessmentOption_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ AssessmentOption table created');
    }
    
    // Create QuizResult table if it doesn't exist
    if (!existingTables.includes('QuizResult')) {
      console.log('🎯 Creating QuizResult table...');
      await prisma.$executeRaw`
        CREATE TABLE "QuizResult" (
          "id" TEXT NOT NULL,
          "magnetId" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "description" TEXT NOT NULL,
          "nextSteps" TEXT NOT NULL,
          "color" TEXT,
          "order" INTEGER NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "QuizResult_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ QuizResult table created');
    }
    
    // Create QuizQuestion table if it doesn't exist
    if (!existingTables.includes('QuizQuestion')) {
      console.log('❓ Creating QuizQuestion table...');
      await prisma.$executeRaw`
        CREATE TABLE "QuizQuestion" (
          "id" TEXT NOT NULL,
          "magnetId" TEXT NOT NULL,
          "question" TEXT NOT NULL,
          "order" INTEGER NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "QuizQuestion_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ QuizQuestion table created');
    }
    
    // Create QuizOption table if it doesn't exist
    if (!existingTables.includes('QuizOption')) {
      console.log('❓ Creating QuizOption table...');
      await prisma.$executeRaw`
        CREATE TABLE "QuizOption" (
          "id" TEXT NOT NULL,
          "questionId" TEXT NOT NULL,
          "text" TEXT NOT NULL,
          "scores" JSONB NOT NULL,
          "order" INTEGER NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "QuizOption_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ QuizOption table created');
    }
    
    // Create Lead table if it doesn't exist
    if (!existingTables.includes('Lead')) {
      console.log('📧 Creating Lead table...');
      await prisma.$executeRaw`
        CREATE TABLE "Lead" (
          "id" TEXT NOT NULL,
          "magnetId" TEXT NOT NULL,
          "userId" TEXT,
          "data" JSONB NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
        );
      `;
      console.log('✅ Lead table created');
    }
    
    // Add foreign key constraints if they don't exist
    console.log('🔗 Adding foreign key constraints...');
    
    // Template -> User
    try {
      await prisma.$executeRaw`
        ALTER TABLE "Template" 
        ADD CONSTRAINT "Template_userId_fkey" 
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
      `;
      console.log('✅ Template -> User foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ Template -> User foreign key already exists');
      } else {
        console.log('⚠️ Could not add Template -> User foreign key:', e.message);
      }
    }
    
    // Magnet -> User
    try {
      await prisma.$executeRaw`
        ALTER TABLE "Magnet" 
        ADD CONSTRAINT "Magnet_userId_fkey" 
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      console.log('✅ Magnet -> User foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ Magnet -> User foreign key already exists');
      } else {
        console.log('⚠️ Could not add Magnet -> User foreign key:', e.message);
      }
    }
    
    // Magnet -> Template
    try {
      await prisma.$executeRaw`
        ALTER TABLE "Magnet" 
        ADD CONSTRAINT "Magnet_templateId_fkey" 
        FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      console.log('✅ Magnet -> Template foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ Magnet -> Template foreign key already exists');
      } else {
        console.log('⚠️ Could not add Magnet -> Template foreign key:', e.message);
      }
    }
    
    // AssessmentQuestion -> Magnet
    try {
      await prisma.$executeRaw`
        ALTER TABLE "AssessmentQuestion" 
        ADD CONSTRAINT "AssessmentQuestion_magnetId_fkey" 
        FOREIGN KEY ("magnetId") REFERENCES "Magnet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      console.log('✅ AssessmentQuestion -> Magnet foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ AssessmentQuestion -> Magnet foreign key already exists');
      } else {
        console.log('⚠️ Could not add AssessmentQuestion -> Magnet foreign key:', e.message);
      }
    }
    
    // AssessmentOption -> AssessmentQuestion
    try {
      await prisma.$executeRaw`
        ALTER TABLE "AssessmentOption" 
        ADD CONSTRAINT "AssessmentOption_questionId_fkey" 
        FOREIGN KEY ("questionId") REFERENCES "AssessmentQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      console.log('✅ AssessmentOption -> AssessmentQuestion foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ AssessmentOption -> AssessmentQuestion foreign key already exists');
      } else {
        console.log('⚠️ Could not add AssessmentOption -> AssessmentQuestion foreign key:', e.message);
      }
    }
    
    // QuizResult -> Magnet
    try {
      await prisma.$executeRaw`
        ALTER TABLE "QuizResult" 
        ADD CONSTRAINT "QuizResult_magnetId_fkey" 
        FOREIGN KEY ("magnetId") REFERENCES "Magnet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      console.log('✅ QuizResult -> Magnet foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ QuizResult -> Magnet foreign key already exists');
      } else {
        console.log('⚠️ Could not add QuizResult -> Magnet foreign key:', e.message);
      }
    }
    
    // QuizQuestion -> Magnet
    try {
      await prisma.$executeRaw`
        ALTER TABLE "QuizQuestion" 
        ADD CONSTRAINT "QuizQuestion_magnetId_fkey" 
        FOREIGN KEY ("magnetId") REFERENCES "Magnet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      console.log('✅ QuizQuestion -> Magnet foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ QuizQuestion -> Magnet foreign key already exists');
      } else {
        console.log('⚠️ Could not add QuizQuestion -> Magnet foreign key:', e.message);
      }
    }
    
    // QuizOption -> QuizQuestion
    try {
      await prisma.$executeRaw`
        ALTER TABLE "QuizOption" 
        ADD CONSTRAINT "QuizOption_questionId_fkey" 
        FOREIGN KEY ("questionId") REFERENCES "QuizQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      console.log('✅ QuizOption -> QuizQuestion foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ QuizOption -> QuizQuestion foreign key already exists');
      } else {
        console.log('⚠️ Could not add QuizOption -> QuizQuestion foreign key:', e.message);
      }
    }
    
    // Lead -> Magnet
    try {
      await prisma.$executeRaw`
        ALTER TABLE "Lead" 
        ADD CONSTRAINT "Lead_magnetId_fkey" 
        FOREIGN KEY ("magnetId") REFERENCES "Magnet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      console.log('✅ Lead -> Magnet foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ Lead -> Magnet foreign key already exists');
      } else {
        console.log('⚠️ Could not add Lead -> Magnet foreign key:', e.message);
      }
    }
    
    // Lead -> User
    try {
      await prisma.$executeRaw`
        ALTER TABLE "Lead" 
        ADD CONSTRAINT "Lead_userId_fkey" 
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
      `;
      console.log('✅ Lead -> User foreign key added');
    } catch (e) {
      if (e.message.includes('already exists')) {
        console.log('ℹ️ Lead -> User foreign key already exists');
      } else {
        console.log('⚠️ Could not add Lead -> User foreign key:', e.message);
      }
    }
    
    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

initDatabase(); 