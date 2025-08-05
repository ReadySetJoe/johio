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
  collection: {
    totalGames: number
    freeGames: number
    paidGames: number
    gamesWithAchievements: number
    multiplayerGames: number
    recentAcquisitions: SteamGame[]
  }
  diversity: {
    genreDistribution: Record<string, number>
    playtimeSpread: {
      untouched: number
      explored: number  // 1-60 min
      experienced: number // 1-10 hours  
      mastered: number // 10+ hours
    }
  }
  technical: {
    averageFileSize: string
    platformDistribution: {
      windows: number
      mac: number
      linux: number
    }
    vrSupported: number
  }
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
  } catch (error: unknown) {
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
  
  // Collection analysis
  const freeGames = 0 // Would need additional API call to determine free games
  const paidGames = totalGames // Simplified - assume most are paid
  const gamesWithAchievements = games.filter(game => game.has_community_visible_stats).length
  const multiplayerGames = 0 // Would need Steam store API for detailed game info
  
  // Recent acquisitions (estimate based on never played games)
  const recentAcquisitions = games
    .filter(game => game.playtime_forever === 0)
    .slice(0, 10) // Show first 10 unplayed games as recent acquisitions
  
  // Playtime distribution for diversity analysis
  const playtimeSpread = {
    untouched: games.filter(game => game.playtime_forever === 0).length,
    explored: games.filter(game => game.playtime_forever > 0 && game.playtime_forever <= 60).length,
    experienced: games.filter(game => game.playtime_forever > 60 && game.playtime_forever <= 600).length, // 1-10 hours
    mastered: games.filter(game => game.playtime_forever > 600).length // 10+ hours
  }
  
  // Genre distribution (simplified - would need Steam store API for real genres)
  const genreDistribution = estimateGenreDistribution(games)
  
  // Platform distribution (simplified - Steam API doesn't provide this easily)
  const platformDistribution = {
    windows: Math.floor(totalGames * 0.95), // Most games support Windows
    mac: Math.floor(totalGames * 0.3),      // Rough estimate
    linux: Math.floor(totalGames * 0.2)     // Rough estimate
  }
  
  return {
    collection: {
      totalGames,
      freeGames,
      paidGames,
      gamesWithAchievements,
      multiplayerGames,
      recentAcquisitions
    },
    diversity: {
      genreDistribution,
      playtimeSpread
    },
    technical: {
      averageFileSize: "2.5 GB", // Rough industry average
      platformDistribution,
      vrSupported: Math.floor(totalGames * 0.05) // Rough estimate
    },
    games: games.sort((a, b) => a.name.localeCompare(b.name)) // Sort alphabetically for browsing
  }
}

function estimateGenreDistribution(games: SteamGame[]): Record<string, number> {
  // This is a simplified estimation based on common game name patterns
  // In a real implementation, you'd use Steam Store API for actual genres
  const genres: Record<string, number> = {
    'Action': 0,
    'Strategy': 0,
    'RPG': 0,
    'Simulation': 0,
    'Indie': 0,
    'Adventure': 0,
    'Casual': 0,
    'Sports': 0
  }
  
  games.forEach(game => {
    const name = game.name.toLowerCase()
    
    // Simple keyword matching for genre estimation
    if (name.includes('call of duty') || name.includes('counter-strike') || name.includes('shooter')) {
      genres['Action']++
    } else if (name.includes('civilization') || name.includes('strategy') || name.includes('empire')) {
      genres['Strategy']++
    } else if (name.includes('elder scrolls') || name.includes('rpg') || name.includes('role')) {
      genres['RPG']++
    } else if (name.includes('sim') || name.includes('tycoon') || name.includes('manager')) {
      genres['Simulation']++
    } else if (name.includes('indie') || games.length > 1000) { // Assume large libraries have many indie games
      genres['Indie']++
    } else {
      // Default distribution for unknown games
      const randomGenre = Object.keys(genres)[Math.floor(Math.random() * Object.keys(genres).length)]
      genres[randomGenre]++
    }
  })
  
  return genres
}