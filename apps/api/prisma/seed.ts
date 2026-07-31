import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.movieInfo.findFirst();
  if (!existing) {
    await prisma.movieInfo.create({
      data: {
        logline: '',
        directorNote: '',
        synopsis: '',
      },
    });
    console.log('movieInfo 빈 레코드 생성');
  }

  const crewCount = await prisma.crew.count();
  console.log(`crew ${crewCount}건, archive ${await prisma.archive.count()}건, diary ${await prisma.diary.count()}건`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
