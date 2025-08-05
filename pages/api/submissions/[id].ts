import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { prisma } from '../../../lib/prisma'
import { SubmissionStatus } from '@prisma/client'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const { id } = req.query

  if (typeof id !== 'string') {
    return res.status(400).json({ message: 'Invalid submission ID' })
  }

  if (req.method === 'PUT') {
    // Only admins can update submission status
    if (!session.user.isAdmin) {
      return res.status(403).json({ message: 'Admin access required' })
    }

    const { status, priority } = req.body

    try {
      const updateData: Record<string, unknown> = {}
      
      if (status && Object.values(SubmissionStatus).includes(status)) {
        updateData.status = status
      }
      
      if (priority !== undefined) {
        updateData.priority = parseInt(priority)
      }

      const submission = await prisma.submission.update({
        where: { id },
        data: updateData,
        include: {
          user: {
            select: {
              name: true,
              image: true,
            }
          }
        }
      })

      res.status(200).json(submission)
    } catch (error) {
      console.error('Error updating submission:', error)
      res.status(500).json({ message: 'Error updating submission' })
    }
  } else if (req.method === 'DELETE') {
    try {
      // Users can delete their own submissions, admins can delete any
      const submission = await prisma.submission.findUnique({
        where: { id },
        select: { userId: true }
      })

      if (!submission) {
        return res.status(404).json({ message: 'Submission not found' })
      }

      if (submission.userId !== session.user.id && !session.user.isAdmin) {
        return res.status(403).json({ message: 'Not authorized to delete this submission' })
      }

      await prisma.submission.delete({
        where: { id }
      })

      res.status(200).json({ message: 'Submission deleted' })
    } catch (error) {
      console.error('Error deleting submission:', error)
      res.status(500).json({ message: 'Error deleting submission' })
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' })
  }
}