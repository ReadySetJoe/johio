import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../../auth/[...nextauth]'
import { prisma } from '../../../../lib/prisma'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session || !session.user.isAdmin) {
    return res.status(403).json({ message: 'Forbidden' })
  }

  const { id } = req.query

  if (typeof id !== 'string') {
    return res.status(400).json({ message: 'Invalid user ID' })
  }

  if (req.method === 'PUT') {
    try {
      const { isAdmin } = req.body

      // Prevent admin from removing their own admin status
      if (id === session.user.id && !isAdmin) {
        return res.status(400).json({ 
          message: 'You cannot remove your own admin privileges' 
        })
      }

      const updatedUser = await prisma.user.update({
        where: { id },
        data: { isAdmin },
        select: {
          id: true,
          name: true,
          email: true,
          isAdmin: true,
        },
      })

      res.status(200).json({ user: updatedUser })
    } catch (error) {
      console.error('Error updating user:', error)
      res.status(500).json({ message: 'Failed to update user' })
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' })
  }
}