import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { prisma } from '../../../lib/prisma'
import axios from 'axios'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  try {
    // Get user's Steam ID from the database
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { steamId: true }
    })
    
    if (!user?.steamId) {
      return res.status(200).json({ profile: null })
    }

    // Get Steam profile data from Steam API
    const response = await axios.get(
      `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/`,
      {
        params: {
          key: process.env.STEAM_API_KEY,
          steamids: user.steamId,
        }
      }
    )

    const players = response.data.response?.players
    const profile = players && players.length > 0 ? players[0] : null

    res.status(200).json({ profile })

  } catch (error) {
    console.error('Error fetching Steam profile:', error)
    res.status(500).json({ message: 'Error fetching Steam profile' })
  }
}