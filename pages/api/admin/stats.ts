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
      // Get date 7 days ago
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

      // Run all queries in parallel for better performance
      const [
        totalUsers,
        totalSubscribers,
        totalSubmissions,
        pendingSubmissions,
        totalAdmins,
        recentUsers
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({
          where: { isSubscriber: true }
        }),
        prisma.submission.count(),
        prisma.submission.count({
          where: { status: 'PENDING' }
        }),
        prisma.user.count({
          where: { isAdmin: true }
        }),
        prisma.user.count({
          where: {
            createdAt: {
              gte: sevenDaysAgo
            }
          }
        })
      ])

      res.status(200).json({
        totalUsers,
        totalSubscribers,
        totalSubmissions,
        pendingSubmissions,
        totalAdmins,
        recentUsers
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
      res.status(500).json({ message: 'Failed to fetch statistics' })
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' })
  }
}