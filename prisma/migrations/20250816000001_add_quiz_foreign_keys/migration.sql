-- Add foreign key constraints for quiz tables
-- This migration runs after all tables are created

-- AddForeignKey
ALTER TABLE "QuizResult" ADD CONSTRAINT "QuizResult_magnetId_fkey" FOREIGN KEY ("magnetId") REFERENCES "Magnet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizQuestion" ADD CONSTRAINT "QuizQuestion_magnetId_fkey" FOREIGN KEY ("magnetId") REFERENCES "Magnet"("id") ON DELETE CASCADE ON UPDATE CASCADE; 