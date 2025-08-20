const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixDatabase() {
  try {
    console.log('🔧 Fixing database schema...');
    
    // Check if AssessmentQuestion table exists
    const tableExists = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'AssessmentQuestion'
      );
    `;
    
    if (!tableExists[0].exists) {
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
      
      console.log('🔗 Adding foreign key constraints...');
      await prisma.$executeRaw`
        ALTER TABLE "AssessmentQuestion" 
        ADD CONSTRAINT "AssessmentQuestion_magnetId_fkey" 
        FOREIGN KEY ("magnetId") REFERENCES "Magnet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      
      await prisma.$executeRaw`
        ALTER TABLE "AssessmentOption" 
        ADD CONSTRAINT "AssessmentOption_questionId_fkey" 
        FOREIGN KEY ("questionId") REFERENCES "AssessmentQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
      `;
      
      console.log('✅ Database schema fixed successfully!');
    } else {
      console.log('✅ Assessment tables already exist');
    }
    
  } catch (error) {
    console.error('❌ Error fixing database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixDatabase(); 