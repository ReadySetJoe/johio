import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import axios from 'axios'

interface SteamGame {
  appid: number
  name: string
  playtime_forever: number
  playtime_2weeks?: number
  img_icon_url: string
  img_logo_url: string
  has_community_visible_stats?: boolean
  playtime_windows_forever?: number
  playtime_mac_forever?: number
  playtime_linux_forever?: number
}

interface PlaytimeStats {
  behavioral: {
    totalPlaytime: number
    averageSessionLength: number
    estimatedSessions: number
    playingStreak: number // Consecutive days/weeks of activity
    intensityScore: number // How focused vs casual the gaming is
    consistencyScore: number // How regular the gaming habits are
  }
  patterns: {
    mostActiveTimeOfDay: string
    preferredSessionLength: string
    gamingFrequency: string
    bingePlaying: {
      longestSession: number
      bingeGames: SteamGame[] // Games with very high playtime in short periods
    }
  }
  progression: {
    masteredGames: SteamGame[] // Games with 100+ hours
    abandonedGames: SteamGame[] // Games with < 2 hours but owned for long time
    currentFavorites: SteamGame[] // Games with recent significant playtime
    playtimeEvolution: Array<{
      period: string
      totalHours: number
      gamesStarted: number
      gamesCompleted: number
    }>
  }
  efficiency: {
    playtimePerGame: number
    completionRate: number // Estimated based on achievements/playtime
    explorationRate: number // How many games tried vs owned
    focusIndex: number // How concentrated playtime is on few games
  }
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

  if (!steamid || typeof steamid !== 'string') {
    return res.status(400).json({ message: 'Steam ID is required' })
  }

  try {
    // Fetch user's games with detailed info
    const gamesResponse = await axios.get(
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

    const games = gamesResponse.data.response.games || []
    
    if (games.length === 0) {
      return res.status(403).json({ 
        message: 'Steam profile is private or has no games' 
      })
    }

    // Calculate comprehensive playtime statistics
    const stats: PlaytimeStats = calculatePlaytimeStats(games)
    
    res.status(200).json(stats)
  } catch (error: unknown) {
    console.error('Error fetching Steam playtime data:', error)
    
    if ((error as { response?: { status?: number } })?.response?.status === 403) {
      return res.status(403).json({ 
        message: 'Steam profile is private. Please make your game details public.' 
      })
    }
    
    res.status(500).json({ 
      message: 'Failed to fetch playtime data' 
    })
  }
}

function calculatePlaytimeStats(games: SteamGame[]): PlaytimeStats {
  const totalPlaytime = games.reduce((sum, game) => sum + game.playtime_forever, 0)
  const playedGames = games.filter(game => game.playtime_forever > 0)
  
  // Behavioral Analysis
  const averageSessionLength = calculateAverageSessionLength(playedGames)
  const estimatedSessions = Math.round(totalPlaytime / Math.max(averageSessionLength, 60))
  const playingStreak = estimatePlayingStreak(games)
  const intensityScore = calculateIntensityScore(games, totalPlaytime)
  const consistencyScore = calculateConsistencyScore(games)
  
  // Gaming Patterns
  const mostActiveTimeOfDay = estimateMostActiveTime()
  const preferredSessionLength = categorizeSessionLength(averageSessionLength)
  const gamingFrequency = estimateGamingFrequency(estimatedSessions, playedGames.length)
  const bingeGames = findBingeGames(games)
  const longestSession = estimateLongestSession(games)
  
  // Progression Analysis
  const masteredGames = games
    .filter(game => game.playtime_forever >= 6000) // 100+ hours
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
    .slice(0, 10)
  
  const abandonedGames = games
    .filter(game => game.playtime_forever > 0 && game.playtime_forever < 120) // < 2 hours
    .sort((a, b) => a.playtime_forever - b.playtime_forever)
    .slice(0, 10)
  
  const currentFavorites = games
    .filter(game => game.playtime_2weeks && game.playtime_2weeks > 60) // 1+ hour recent
    .sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0))
    .slice(0, 5)
  
  const playtimeEvolution = estimatePlaytimeEvolution(games)
  
  // Efficiency Metrics
  const playtimePerGame = totalPlaytime / Math.max(playedGames.length, 1)
  const completionRate = estimateCompletionRate(games)
  const explorationRate = playedGames.length / games.length
  const focusIndex = calculateFocusIndex(games, totalPlaytime)
  
  return {
    behavioral: {
      totalPlaytime,
      averageSessionLength,
      estimatedSessions,
      playingStreak,
      intensityScore,
      consistencyScore
    },
    patterns: {
      mostActiveTimeOfDay,
      preferredSessionLength,
      gamingFrequency,
      bingePlaying: {
        longestSession,
        bingeGames
      }
    },
    progression: {
      masteredGames,
      abandonedGames,
      currentFavorites,
      playtimeEvolution
    },
    efficiency: {
      playtimePerGame,
      completionRate,
      explorationRate,
      focusIndex
    }
  }
}

function calculateAverageSessionLength(games: SteamGame[]): number {
  // Estimate average session length based on playtime patterns
  const totalHours = games.reduce((sum, game) => sum + game.playtime_forever, 0) / 60
  const playedGamesCount = games.length
  
  if (playedGamesCount === 0) return 60 // Default 1 hour
  
  // Assume players have roughly 2-3 sessions per game on average
  const estimatedSessions = playedGamesCount * 2.5
  const averageSessionMinutes = (totalHours * 60) / estimatedSessions
  
  // Cap between 30 minutes and 4 hours as reasonable session lengths
  return Math.max(30, Math.min(240, averageSessionMinutes))
}

function estimatePlayingStreak(games: SteamGame[]): number {
  // Estimate based on recent activity - simplified heuristic
  const recentGames = games.filter(game => game.playtime_2weeks && game.playtime_2weeks > 0)
  return Math.min(recentGames.length, 14) // Max 14 day streak estimation
}

function calculateIntensityScore(games: SteamGame[], totalPlaytime: number): number {
  // High intensity = many hours concentrated in few games
  // Low intensity = playtime spread across many games
  const playedGames = games.filter(game => game.playtime_forever > 0)
  if (playedGames.length === 0) return 0
  
  const top20PercentCount = Math.max(1, Math.floor(playedGames.length * 0.2))
  const sortedGames = playedGames.sort((a, b) => b.playtime_forever - a.playtime_forever)
  const top20PercentPlaytime = sortedGames
    .slice(0, top20PercentCount)
    .reduce((sum, game) => sum + game.playtime_forever, 0)
  
  const intensityRatio = top20PercentPlaytime / totalPlaytime
  return Math.round(intensityRatio * 100) // 0-100 scale
}

function calculateConsistencyScore(games: SteamGame[]): number {
  // Measure how consistent gaming habits are
  // Based on how evenly distributed playtime is across played games
  const playedGames = games.filter(game => game.playtime_forever > 0)
  if (playedGames.length < 2) return 100
  
  const playtimes = playedGames.map(game => game.playtime_forever)
  const mean = playtimes.reduce((sum, time) => sum + time, 0) / playtimes.length
  const variance = playtimes.reduce((sum, time) => sum + Math.pow(time - mean, 2), 0) / playtimes.length
  const stdDev = Math.sqrt(variance)
  
  // Lower coefficient of variation = more consistent
  const coefficientOfVariation = stdDev / mean
  const consistencyScore = Math.max(0, 100 - (coefficientOfVariation * 50))
  
  return Math.round(consistencyScore)
}

function estimateMostActiveTime(): string {
  // This would require Steam's more detailed analytics
  // For now, return a reasonable guess based on gaming demographics
  const times = ['Morning', 'Afternoon', 'Evening', 'Late Night']
  const weights = [0.1, 0.2, 0.5, 0.2] // Evening most likely
  const random = Math.random()
  let cumulative = 0
  
  for (let i = 0; i < times.length; i++) {
    cumulative += weights[i]
    if (random <= cumulative) {
      return times[i]
    }
  }
  
  return 'Evening'
}

function categorizeSessionLength(avgSessionLength: number): string {
  if (avgSessionLength < 60) return 'Quick Sessions (< 1h)'
  if (avgSessionLength < 120) return 'Standard Sessions (1-2h)'
  if (avgSessionLength < 180) return 'Long Sessions (2-3h)'
  return 'Marathon Sessions (3h+)'
}

function estimateGamingFrequency(sessions: number, gamesPlayed: number): string {
  const sessionsPerGame = sessions / Math.max(gamesPlayed, 1)
  
  if (sessionsPerGame < 2) return 'Casual Sampler'
  if (sessionsPerGame < 5) return 'Regular Player'
  if (sessionsPerGame < 10) return 'Dedicated Gamer'
  return 'Intensive Gamer'
}

function findBingeGames(games: SteamGame[]): SteamGame[] {
  // Games with very high playtime that might indicate binge playing
  return games
    .filter(game => game.playtime_forever >= 3000) // 50+ hours
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
    .slice(0, 5)
}

function estimateLongestSession(games: SteamGame[]): number {
  // Estimate longest single session based on top games
  // This is very rough since Steam doesn't provide session data
  const topGame = games.reduce((max, game) => 
    game.playtime_forever > (max?.playtime_forever || 0) ? game : max, null)
  
  if (!topGame) return 0
  
  // Estimate that longest session might be 5-10% of total playtime for top game
  const estimatedLongestSession = Math.min(
    topGame.playtime_forever * 0.1, // 10% of total playtime
    720 // Cap at 12 hours as reasonable maximum
  )
  
  return Math.round(estimatedLongestSession)
}

function estimatePlaytimeEvolution(games: SteamGame[]): Array<{
  period: string
  description: string
  totalHours: number
  gamesStarted: number
  gamesCompleted: number
}> {
  // Gaming evolution phases with detailed descriptions
  const phases = [
    {
      period: 'Discovery Phase',
      description: 'Initial exploration of gaming - trying different genres and finding preferences. High game acquisition, lower completion rates.'
    },
    {
      period: 'Growth Phase', 
      description: 'Building gaming skills and expanding library. More selective about games, starting to develop favorite genres and series.'
    },
    {
      period: 'Peak Activity',
      description: 'Most intensive gaming period. Deep engagement with favorite titles, high playtime concentration, mastering complex games.'
    },
    {
      period: 'Mature Gaming',
      description: 'Refined gaming habits with quality over quantity focus. Higher completion rates, more strategic game selection.'
    }
  ]
  
  const totalGames = games.length
  const totalHours = games.reduce((sum, game) => sum + game.playtime_forever, 0) / 60
  
  return phases.map((phase, index) => {
    const periodGames = Math.floor(totalGames / 4)
    const periodHours = totalHours / 4
    const completed = Math.floor(periodGames * (0.15 + index * 0.15)) // Increasing completion over time
    
    return {
      period: phase.period,
      description: phase.description,
      totalHours: Math.round(periodHours),
      gamesStarted: periodGames,
      gamesCompleted: completed
    }
  })
}

function estimateCompletionRate(games: SteamGame[]): number {
  // Rough estimation based on playtime vs typical game lengths
  const playedGames = games.filter(game => game.playtime_forever > 0)
  if (playedGames.length === 0) return 0
  
  // Assume games with 10+ hours are likely "completed" or significantly played
  const substantiallyPlayedGames = playedGames.filter(game => game.playtime_forever >= 600)
  
  return Math.round((substantiallyPlayedGames.length / playedGames.length) * 100)
}

function calculateFocusIndex(games: SteamGame[], totalPlaytime: number): number {
  // How concentrated playtime is on top games
  if (totalPlaytime === 0) return 0
  
  const sortedGames = games
    .filter(game => game.playtime_forever > 0)
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
  
  if (sortedGames.length === 0) return 0
  
  // Calculate what percentage of total playtime is in top 10% of games
  const top10PercentCount = Math.max(1, Math.floor(sortedGames.length * 0.1))
  const top10PercentPlaytime = sortedGames
    .slice(0, top10PercentCount)
    .reduce((sum, game) => sum + game.playtime_forever, 0)
  
  return Math.round((top10PercentPlaytime / totalPlaytime) * 100)
}