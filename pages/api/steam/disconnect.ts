import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { prisma } from '../../../lib/prisma'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  try {
    // Remove Steam ID from user
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        steamId: null,
      }
    })

    res.status(200).json({ message: 'Steam account disconnected successfully' })
  } catch (error) {
    console.error('Error disconnecting Steam account:', error)
    res.status(500).json({ message: 'Error disconnecting Steam account' })
  }
}