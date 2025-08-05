import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { prisma } from '../../../lib/prisma'
import axios from 'axios'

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

  const { steamId } = req.body

  if (!steamId) {
    return res.status(400).json({ message: 'Steam ID is required' })
  }

  try {
    // Try to resolve Steam ID from various formats
    const resolvedSteamId = await resolveSteamId(steamId)
    
    if (!resolvedSteamId) {
      return res.status(400).json({ message: 'Invalid Steam ID or profile not found' })
    }

    // Get Steam profile data
    const steamProfile = await getSteamProfile(resolvedSteamId)
    
    if (!steamProfile) {
      return res.status(400).json({ message: 'Steam profile not found or private' })
    }

    // Update user with Steam ID
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        steamId: resolvedSteamId,
      }
    })

    res.status(200).json({ 
      message: 'Steam account connected successfully',
      profile: steamProfile
    })
  } catch (error) {
    console.error('Error connecting Steam account:', error)
    res.status(500).json({ message: 'Error connecting Steam account' })
  }
}

async function resolveSteamId(input: string): Promise<string | null> {
  // If it's already a 64-bit Steam ID
  if (/^\d{17}$/.test(input)) {
    return input
  }

  // If it's a profile URL, extract the ID
  const urlMatch = input.match(/steamcommunity\.com\/(?:id|profiles)\/([^\/]+)/)
  if (urlMatch) {
    const identifier = urlMatch[1]
    
    // If it's a numeric ID in the URL
    if (/^\d{17}$/.test(identifier)) {
      return identifier
    }
    
    // If it's a vanity URL, resolve it
    return await resolveVanityUrl(identifier)
  }

  // Assume it's a vanity name
  return await resolveVanityUrl(input)
}

async function resolveVanityUrl(vanityName: string): Promise<string | null> {
  try {
    const response = await axios.get(
      `https://api.steampowered.com/ISteamUser/ResolveVanityURL/v0001/`,
      {
        params: {
          key: process.env.STEAM_API_KEY,
          vanityurl: vanityName,
        }
      }
    )

    if (response.data.response.success === 1) {
      return response.data.response.steamid
    }
    
    return null
  } catch (error) {
    return null
  }
}

async function getSteamProfile(steamId: string) {
  try {
    const response = await axios.get(
      `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/`,
      {
        params: {
          key: process.env.STEAM_API_KEY,
          steamids: steamId,
        }
      }
    )

    const players = response.data.response.players
    if (players && players.length > 0) {
      return players[0]
    }
    
    return null
  } catch (error) {
    return null
  }
}