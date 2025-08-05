import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create a test admin user (you'll need to update this with your actual Twitch ID)
  const testAdmin = await prisma.user.upsert({
    where: { twitchId: '103902342' }, // Your Twitch ID
    update: {},
    create: {
      name: 'JoePowers',
      twitchId: '103902342',
      isSubscriber: true,
      subscriptionTier: '1000',
      isAdmin: true,
    },
  })

  console.log('Created admin user:', testAdmin)

  // Create some example submissions
  const submissions = await Promise.all([
    prisma.submission.create({
      data: {
        type: 'QUESTION',
        title: 'What is your favorite programming language?',
        content: 'I am curious about what programming languages you enjoy working with and why. Also, what makes a language good for streaming content?',
        status: 'PENDING',
        priority: 1,
        userId: testAdmin.id,
      },
    }),
    prisma.submission.create({
      data: {
        type: 'TOPIC',
        title: 'Discussion: Best practices for code reviews',
        content: 'Could we discuss best practices for conducting code reviews? What should reviewers look for, and how can we make reviews more effective?',
        status: 'APPROVED',
        priority: 2,
        userId: testAdmin.id,
      },
    }),
    prisma.submission.create({
      data: {
        type: 'MEDIA',
        title: 'Cool React Animation Library',
        content: 'Found this interesting animation library for React that might be worth checking out on stream.',
        mediaUrl: 'https://github.com/framer/motion',
        status: 'PENDING',
        priority: 0,
        userId: testAdmin.id,
      },
    }),
  ])

  console.log('Created example submissions:', submissions.length)

  console.log('Seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })