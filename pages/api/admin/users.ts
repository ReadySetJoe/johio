import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { prisma } from '../../../lib/prisma'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session || !session.user.isAdmin) {
    return res.status(403).json({ message: 'Forbidden' })
  }

  if (req.method === 'GET') {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          twitchId: true,
          steamId: true,
          isSubscriber: true,
          subscriptionTier: true,
          isAdmin: true,
          createdAt: true,
          _count: {
            select: {
              submissions: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      })

      res.status(200).json({ users })
    } catch (error) {
      console.error('Error fetching users:', error)
      res.status(500).json({ message: 'Failed to fetch users' })
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' })
  }
}