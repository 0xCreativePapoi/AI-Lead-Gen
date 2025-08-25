const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Vercel build process...');

try {
  // Step 1: Generate Prisma client
  console.log('📦 Generating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });
  
  // Step 2: Build Next.js app
  console.log('🔨 Building Next.js application...');
  execSync('npx next build', { stdio: 'inherit' });
  
  // Step 3: Verify build output
  const buildDir = path.join(process.cwd(), '.next');
  if (fs.existsSync(buildDir)) {
    console.log('✅ Build completed successfully!');
    
    // List build contents for debugging
    const buildContents = fs.readdirSync(buildDir);
    console.log('📁 Build contents:', buildContents);
  } else {
    throw new Error('Build directory not found');
  }
  
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
} 