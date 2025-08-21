const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

async function fixDatabase() {
  try {
    console.log('🔍 Checking database schema...');
    
    // Check if UserMagnet table has updatedAt column
    const columns = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'UserMagnet'
      ORDER BY ordinal_position
    `;
    
    console.log('Current UserMagnet columns:', columns);
    
    const hasUpdatedAt = columns.some(col => col.column_name === 'updatedAt');
    
    if (hasUpdatedAt) {
      console.log('❌ UserMagnet table has updatedAt column but schema doesn\'t match');
      console.log('🔄 Dropping updatedAt column...');
      
      await prisma.$executeRaw`ALTER TABLE "UserMagnet" DROP COLUMN "updatedAt"`;
      console.log('✅ Dropped updatedAt column');
    } else {
      console.log('✅ UserMagnet table structure matches schema');
    }
    
    // Check for other potential issues
    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('User', 'Template', 'Magnet', 'UserMagnet')
      ORDER BY table_name
    `;
    
    console.log('Available tables:', tables);
    
  } catch (error) {
    console.error('❌ Error fixing database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixDatabase(); 