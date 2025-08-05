import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import axios from 'axios'

interface SteamFriend {
  steamid: string
  relationship: string
  friend_since: number
}

interface SteamPersona {
  steamid: string
  personaname: string
  profileurl: string
  avatar: string
  avatarmedium: string
  avatarfull: string
  personastate: number
  lastlogoff?: number
  realname?: string
}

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

  const { steamid } = req.query

  if (!steamid) {
    return res.status(400).json({ message: 'Steam ID is required' })
  }

  try {
    // Fetch user's friends list from Steam API
    const friendsResponse = await axios.get(
      'https://api.steampowered.com/ISteamUser/GetFriendList/v0001/',
      {
        params: {
          key: process.env.STEAM_API_KEY,
          steamid: steamid,
          relationship: 'friend',
          format: 'json',
        },
      }
    )

    const friendsList = friendsResponse.data.friendslist?.friends || []
    
    if (friendsList.length === 0) {
      return res.status(200).json({ friends: [] })
    }

    // Get detailed info for all friends
    const steamIds = friendsList.map((f: SteamFriend) => f.steamid).join(',')
    
    const personasResponse = await axios.get(
      'https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/',
      {
        params: {
          key: process.env.STEAM_API_KEY,
          steamids: steamIds,
          format: 'json',
        },
      }
    )

    const personas = personasResponse.data.response.players || []
    
    // Combine friend data with persona data
    const friendsWithDetails = personas.map((persona: SteamPersona) => {
      const friendData = friendsList.find((f: SteamFriend) => f.steamid === persona.steamid)
      return {
        steamid: persona.steamid,
        personaname: persona.personaname,
        profileurl: persona.profileurl,
        avatar: persona.avatar,
        avatarmedium: persona.avatarmedium,
        avatarfull: persona.avatarfull,
        personastate: persona.personastate,
        lastlogoff: persona.lastlogoff,
        realname: persona.realname,
        friend_since: friendData?.friend_since,
      }
    })
    
    // Sort by online status and then by name
    friendsWithDetails.sort((a: any, b: any) => {
      if (a.personastate === 1 && b.personastate !== 1) return -1
      if (a.personastate !== 1 && b.personastate === 1) return 1
      return a.personaname.localeCompare(b.personaname)
    })
    
    res.status(200).json({ friends: friendsWithDetails })
  } catch (error: any) {
    console.error('Error fetching Steam friends:', error)
    
    if (error.response?.status === 403 || error.response?.status === 401) {
      return res.status(403).json({ 
        message: 'Friends list is private. Please make your friends list public to use this feature.' 
      })
    }
    
    res.status(500).json({ 
      message: 'Failed to load friends list. Please ensure your Steam profile is public.' 
    })
  }
}