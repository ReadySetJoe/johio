import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import axios from 'axios'

interface SteamGame {
  appid: number
  name: string
  playtime_forever: number
  img_icon_url: string
}

interface GameWithCategories extends SteamGame {
  multiplayer_categories?: string[]
}

interface UserLibrary {
  steamid: string
  personaname: string
  games: SteamGame[]
}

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

  const { userSteamId, friendSteamIds } = req.body

  if (!userSteamId || !friendSteamIds || !Array.isArray(friendSteamIds) || friendSteamIds.length === 0) {
    return res.status(400).json({ message: 'Invalid request parameters' })
  }

  try {
    // Fetch all users' libraries including the main user
    const allSteamIds = [userSteamId, ...friendSteamIds]
    const libraryPromises = allSteamIds.map(steamId => fetchUserLibrary(steamId))
    const libraries = await Promise.all(libraryPromises)
    
    // Filter out any failed library fetches
    const validLibraries = libraries.filter(lib => lib !== null) as UserLibrary[]
    
    if (validLibraries.length < 2) {
      return res.status(400).json({ 
        message: 'Could not fetch enough libraries for comparison. Ensure all profiles are public.' 
      })
    }

    // Create a map of games owned by each user
    const gameOwnership = new Map<number, { game: GameWithCategories, owners: Set<string> }>()
    const userGames = new Map<string, Map<number, number>>() // steamid -> appid -> playtime
    
    validLibraries.forEach(library => {
      const userGameMap = new Map<number, number>()
      
      library.games.forEach(game => {
        // Track ownership
        if (!gameOwnership.has(game.appid)) {
          gameOwnership.set(game.appid, {
            game: { ...game },
            owners: new Set()
          })
        }
        gameOwnership.get(game.appid)!.owners.add(library.steamid)
        
        // Track playtime
        userGameMap.set(game.appid, game.playtime_forever)
      })
      
      userGames.set(library.steamid, userGameMap)
    })

    // Populate game name cache for category detection fallback
    validLibraries.forEach(library => {
      library.games.forEach(game => {
        gameNameCache.set(game.appid, game.name)
      })
    })

    // Categorize games
    const sharedGames: Array<{ game: GameWithCategories; owners: Array<{ steamid: string; personaname: string; playtime: number }> }> = []
    const uniqueGames = new Map<string, SteamGame[]>()
    
    // Process games in parallel for better performance
    const gameEntries = Array.from(gameOwnership.entries())
    await Promise.all(gameEntries.map(async ([appid, data]) => {
      const { game, owners } = data
      
      if (owners.size > 1) {
        // This is a shared game
        const ownerDetails = Array.from(owners).map(steamid => {
          const library = validLibraries.find(lib => lib.steamid === steamid)!
          return {
            steamid,
            personaname: library.personaname,
            playtime: userGames.get(steamid)!.get(appid) || 0
          }
        })
        
        // Check if it's a multiplayer game
        const categories = await getGameCategories(game.appid)
        if (categories.length > 0) {
          game.multiplayer_categories = categories
        }
        
        sharedGames.push({
          game,
          owners: ownerDetails.sort((a, b) => b.playtime - a.playtime)
        })
      } else if (owners.size === 1) {
        // Unique to one user
        const ownerId = Array.from(owners)[0]
        if (!uniqueGames.has(ownerId)) {
          uniqueGames.set(ownerId, [])
        }
        uniqueGames.get(ownerId)!.push(game)
      }
    }))

    // Sort shared games by number of owners first, then by average playtime
    sharedGames.sort((a, b) => {
      // First sort by number of owners (descending)
      const ownerDiff = b.owners.length - a.owners.length
      if (ownerDiff !== 0) {
        return ownerDiff
      }
      
      // If same number of owners, sort by average playtime (descending)
      const avgPlaytimeA = a.owners.reduce((sum: number, owner) => sum + owner.playtime, 0) / a.owners.length
      const avgPlaytimeB = b.owners.reduce((sum: number, owner) => sum + owner.playtime, 0) / b.owners.length
      return avgPlaytimeB - avgPlaytimeA
    })

    // Find recommended games (shared multiplayer games with low total playtime)
    const recommendedGames = sharedGames
      .filter(({ game, owners }) => {
        const totalPlaytime = owners.reduce((sum, owner) => sum + owner.playtime, 0)
        const avgPlaytime = totalPlaytime / owners.length
        return game.multiplayer_categories && avgPlaytime < 120 // Less than 2 hours average
      })
      .slice(0, 10)
      .map(({ game }) => game)

    // Calculate statistics
    const totalSharedGames = sharedGames.length
    const totalUniqueGames = Array.from(uniqueGames.values()).reduce((sum, games) => sum + games.length, 0)
    const mostPlayedShared = sharedGames.length > 0 ? sharedGames[0].game : null

    // Format unique games response
    const uniqueGamesFormatted = Array.from(uniqueGames.entries()).map(([steamid, games]) => {
      const library = validLibraries.find(lib => lib.steamid === steamid)!
      return {
        steamid,
        personaname: library.personaname,
        games: games.sort((a, b) => b.playtime_forever - a.playtime_forever).slice(0, 5)
      }
    })

    res.status(200).json({
      sharedGames,
      uniqueGames: uniqueGamesFormatted,
      statistics: {
        totalSharedGames,
        totalUniqueGames,
        mostPlayedShared,
        recommendedGames
      }
    })
  } catch (error: unknown) {
    console.error('Error comparing libraries:', error)
    res.status(500).json({ 
      message: 'Failed to compare libraries. Please try again.' 
    })
  }
}

async function fetchUserLibrary(steamId: string): Promise<UserLibrary | null> {
  try {
    // Fetch user info
    const userResponse = await axios.get(
      'https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/',
      {
        params: {
          key: process.env.STEAM_API_KEY,
          steamids: steamId,
          format: 'json',
        },
      }
    )
    
    const userData = userResponse.data.response.players?.[0]
    if (!userData) return null
    
    // Fetch user's games
    const gamesResponse = await axios.get(
      'https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/',
      {
        params: {
          key: process.env.STEAM_API_KEY,
          steamid: steamId,
          format: 'json',
          include_appinfo: true,
          include_played_free_games: true,
        },
      }
    )
    
    const games = gamesResponse.data.response.games || []
    
    return {
      steamid: steamId,
      personaname: userData.personaname,
      games
    }
  } catch (error) {
    console.error(`Failed to fetch library for ${steamId}:`, error)
    return null
  }
}

// Cache for game categories to avoid repeated API calls
const gameCategories = new Map<number, string[]>()

async function getGameCategories(appid: number): Promise<string[]> {
  // Check cache first
  if (gameCategories.has(appid)) {
    return gameCategories.get(appid)!
  }

  try {
    const response = await axios.get(
      `https://store.steampowered.com/api/appdetails?appids=${appid}`,
      { timeout: 5000 }
    )
    
    const gameData = response.data[appid]
    if (!gameData?.success || !gameData?.data?.categories) {
      gameCategories.set(appid, [])
      return []
    }
    
    // Extract multiplayer-related categories
    const multiplayerCategories = gameData.data.categories
      .filter((cat: { id: number; description: string }) => {
        const categoryId = cat.id
        // Steam category IDs for multiplayer features
        const multiplayerIds = [
          1,  // Multi-player
          9,  // Co-op
          36, // Online Co-op
          37, // Local Co-op
          38, // Online PvP
          49, // PvP
        ]
        return multiplayerIds.includes(categoryId)
      })
      .map((cat: { description: string }) => cat.description)
    
    gameCategories.set(appid, multiplayerCategories)
    return multiplayerCategories
  } catch {
    // Fallback to name-based detection if store API fails
    const game = await getGameNameFromCache(appid)
    if (game) {
      const multiplayerKeywords = ['multiplayer', 'online', 'co-op', 'versus', 'pvp', 'mmo']
      const isLikelyMultiplayer = multiplayerKeywords.some(keyword => 
        game.toLowerCase().includes(keyword)
      )
      const categories = isLikelyMultiplayer ? ['Multiplayer'] : []
      gameCategories.set(appid, categories)
      return categories
    }
    
    // If all else fails, return empty array
    
    gameCategories.set(appid, [])
    return []
  }
}

// Helper to get game name from our existing data
const gameNameCache = new Map<number, string>()
async function getGameNameFromCache(appid: number): Promise<string | null> {
  return gameNameCache.get(appid) || null
}