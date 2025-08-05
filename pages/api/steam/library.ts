import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import axios from 'axios'

interface SteamGame {
  appid: number
  name: string
  playtime_forever: number
  img_icon_url: string
  playtime_2weeks?: number
  has_community_visible_stats: boolean
}

interface SteamLibraryResponse {
  response: {
    game_count: number
    games: SteamGame[]
  }
}

interface LibraryStats {
  totalGames: number
  totalPlaytime: number
  averagePlaytime: number
  mostPlayedGame: SteamGame | null
  recentlyPlayed: SteamGame[]
  neverPlayed: number
  games: SteamGame[]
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
    // Fetch user's game library from Steam API
    const libraryResponse = await axios.get<SteamLibraryResponse>(
      'https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/',
      {
        params: {
          key: process.env.STEAM_API_KEY,
          steamid: steamid,
          format: 'json',
          include_appinfo: true,
          include_played_free_games: true,
        },
      }
    )

    const games = libraryResponse.data.response.games || []
    
    // Calculate statistics
    const stats: LibraryStats = calculateLibraryStats(games)
    
    res.status(200).json(stats)
  } catch (error: any) {
    console.error('Error fetching Steam library:', error)
    
    if (error.response?.status === 403) {
      return res.status(403).json({ 
        message: 'Steam profile is private. Please make your game details public to view library stats.' 
      })
    }
    
    if (error.response?.status === 401) {
      return res.status(500).json({ 
        message: 'Steam API authentication failed. Please try again later.' 
      })
    }
    
    res.status(500).json({ 
      message: 'Failed to load Steam library. Please ensure your Steam profile is public.' 
    })
  }
}

function calculateLibraryStats(games: SteamGame[]): LibraryStats {
  const totalGames = games.length
  const totalPlaytime = games.reduce((sum, game) => sum + game.playtime_forever, 0)
  const averagePlaytime = totalGames > 0 ? Math.round(totalPlaytime / totalGames) : 0
  
  // Find most played game
  const mostPlayedGame = games.reduce((max, game) => 
    game.playtime_forever > (max?.playtime_forever || 0) ? game : max, 
    null as SteamGame | null
  )
  
  // Recently played games (games with playtime in last 2 weeks)
  const recentlyPlayed = games
    .filter(game => game.playtime_2weeks && game.playtime_2weeks > 0)
    .sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0))
  
  // Never played games
  const neverPlayed = games.filter(game => game.playtime_forever === 0).length
  
  return {
    totalGames,
    totalPlaytime,
    averagePlaytime,
    mostPlayedGame,
    recentlyPlayed,
    neverPlayed,
    games: games.sort((a, b) => b.playtime_forever - a.playtime_forever), // Sort by playtime descending
  }
}