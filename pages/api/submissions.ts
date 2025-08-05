import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { prisma } from '../../lib/prisma'
import { SubmissionType } from '@prisma/client'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  if (req.method === 'POST') {
    const { type, title, content, mediaUrl } = req.body

    if (!type || !title || !content) {
      return res.status(400).json({ message: 'Missing required fields' })
    }

    if (!Object.values(SubmissionType).includes(type)) {
      return res.status(400).json({ message: 'Invalid submission type' })
    }

    try {
      const submission = await prisma.submission.create({
        data: {
          type: type as SubmissionType,
          title,
          content,
          mediaUrl: mediaUrl || null,
          userId: session.user.id,
        },
        include: {
          user: {
            select: {
              name: true,
              image: true,
            }
          }
        }
      })

      res.status(201).json(submission)
    } catch (error) {
      console.error('Error creating submission:', error)
      res.status(500).json({ message: 'Error creating submission' })
    }
  } else if (req.method === 'GET') {
    const { userId, limit = '20', offset = '0' } = req.query

    try {
      const where = userId ? { userId: userId as string } : {}
      
      const submissions = await prisma.submission.findMany({
        where,
        include: {
          user: {
            select: {
              name: true,
              image: true,
            }
          }
        },
        orderBy: [
          { priority: 'desc' },
          { createdAt: 'desc' }
        ],
        take: parseInt(limit as string),
        skip: parseInt(offset as string),
      })

      const total = await prisma.submission.count({ where })

      res.status(200).json({ submissions, total })
    } catch (error) {
      console.error('Error fetching submissions:', error)
      res.status(500).json({ message: 'Error fetching submissions' })
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' })
  }
}