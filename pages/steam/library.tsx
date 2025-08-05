import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useSession } from 'next-auth/react'
import { GetServerSideProps } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../api/auth/[...nextauth]'
import Head from 'next/head'
import Link from 'next/link'
import axios from 'axios'

interface Game {
  appid: number
  name: string
  playtime_forever: number
  img_icon_url: string
  playtime_2weeks?: number
  has_community_visible_stats: boolean
}

interface LibraryStats {
  totalGames: number
  totalPlaytime: number
  averagePlaytime: number
  mostPlayedGame: Game | null
  recentlyPlayed: Game[]
  neverPlayed: number
  games: Game[]
}

export default function SteamLibrary() {
  const { data: session } = useSession()
  const router = useRouter()
  const { steamid } = router.query
  const [stats, setStats] = useState<LibraryStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (steamid) {
      loadLibraryStats(steamid as string)
    }
  }, [steamid])

  const loadLibraryStats = async (steamId: string) => {
    try {
      setLoading(true)
      setError('')
      const response = await axios.get(`/api/steam/library?steamid=${steamId}`)
      setStats(response.data)
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to load library stats')
    } finally {
      setLoading(false)
    }
  }

  const formatPlaytime = (minutes: number): string => {
    if (minutes === 0) return 'Never played'
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    if (hours < 100) {
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`
    }
    return `${hours.toLocaleString()}h`
  }

  const getGameIcon = (game: Game): string => {
    return game.img_icon_url 
      ? `https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`
      : `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="#374151"><rect width="32" height="32" rx="4"/><text x="16" y="20" text-anchor="middle" fill="white" font-size="16">🎮</text></svg>')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Loading your Steam library...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>Steam Library Stats - JoePowers Subscriber Hub</title>
      </Head>
      
      <div className="container mx-auto px-4 py-8">
        <header className="flex justify-between items-center mb-8">
          <Link
            href="/steam"
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
          >
            ← Back to Steam Utilities
          </Link>
          <h1 className="text-4xl font-bold text-white">Game Library Stats</h1>
          <div></div>
        </header>

        {error ? (
          <div className="bg-red-500/20 backdrop-blur-md rounded-2xl p-8 border border-red-500/30 text-center">
            <h2 className="text-2xl font-bold text-red-400 mb-4">Error Loading Library</h2>
            <p className="text-red-300 mb-6">{error}</p>
            <button
              onClick={() => loadLibraryStats(steamid as string)}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors duration-200"
            >
              Try Again
            </button>
          </div>
        ) : stats ? (
          <div className="space-y-8">
            {/* Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Total Games"
                value={stats.totalGames.toLocaleString()}
                icon="🎮"
                color="bg-blue-500/20 border-blue-500/30"
              />
              <StatCard
                title="Total Playtime"
                value={formatPlaytime(stats.totalPlaytime)}
                icon="⏱️"
                color="bg-green-500/20 border-green-500/30"
              />
              <StatCard
                title="Average per Game"
                value={formatPlaytime(stats.averagePlaytime)}
                icon="📊"
                color="bg-purple-500/20 border-purple-500/30"
              />
              <StatCard
                title="Never Played"
                value={`${stats.neverPlayed} games`}
                icon="😴"
                color="bg-gray-500/20 border-gray-500/30"
              />
            </div>

            {/* Most Played Game */}
            {stats.mostPlayedGame && (
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <h2 className="text-2xl font-bold text-white mb-4">Most Played Game</h2>
                <div className="flex items-center space-x-4">
                  <img
                    src={getGameIcon(stats.mostPlayedGame)}
                    alt={stats.mostPlayedGame.name}
                    className="w-16 h-16 rounded-lg"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="#374151"><rect width="64" height="64" rx="8"/><text x="32" y="40" text-anchor="middle" fill="white" font-size="24">🎮</text></svg>')}`
                    }}
                  />
                  <div>
                    <h3 className="text-xl font-semibold text-white">{stats.mostPlayedGame.name}</h3>
                    <p className="text-blue-300 text-lg">{formatPlaytime(stats.mostPlayedGame.playtime_forever)}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Recently Played */}
            {stats.recentlyPlayed.length > 0 && (
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <h2 className="text-2xl font-bold text-white mb-4">Recently Played (Last 2 Weeks)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {stats.recentlyPlayed.slice(0, 6).map((game) => (
                    <div key={game.appid} className="flex items-center space-x-3 bg-white/5 rounded-lg p-3">
                      <img
                        src={getGameIcon(game)}
                        alt={game.name}
                        className="w-12 h-12 rounded"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="#374151"><rect width="48" height="48" rx="6"/><text x="24" y="30" text-anchor="middle" fill="white" font-size="20">🎮</text></svg>')}`
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium truncate">{game.name}</p>
                        <p className="text-blue-300 text-sm">{formatPlaytime(game.playtime_2weeks || 0)} recent</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Playtime Distribution */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">Playtime Distribution</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <PlaytimeCategory
                  title="0-1 hours"
                  count={stats.games.filter(g => g.playtime_forever >= 0 && g.playtime_forever <= 60).length}
                  color="bg-red-500"
                />
                <PlaytimeCategory
                  title="1-10 hours"
                  count={stats.games.filter(g => g.playtime_forever > 60 && g.playtime_forever <= 600).length}
                  color="bg-orange-500"
                />
                <PlaytimeCategory
                  title="10-100 hours"
                  count={stats.games.filter(g => g.playtime_forever > 600 && g.playtime_forever <= 6000).length}
                  color="bg-yellow-500"
                />
                <PlaytimeCategory
                  title="100+ hours"
                  count={stats.games.filter(g => g.playtime_forever > 6000).length}
                  color="bg-green-500"
                />
              </div>
            </div>

            {/* Top Games by Playtime */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">Top Games by Playtime</h2>
              <div className="space-y-3">
                {stats.games
                  .filter(game => game.playtime_forever > 0)
                  .sort((a, b) => b.playtime_forever - a.playtime_forever)
                  .slice(0, 10)
                  .map((game, index) => (
                    <div key={game.appid} className="flex items-center space-x-4 bg-white/5 rounded-lg p-3">
                      <span className="text-gray-400 font-bold w-6">{index + 1}</span>
                      <img
                        src={getGameIcon(game)}
                        alt={game.name}
                        className="w-10 h-10 rounded"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="#374151"><rect width="48" height="48" rx="6"/><text x="24" y="30" text-anchor="middle" fill="white" font-size="20">🎮</text></svg>')}`
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium truncate">{game.name}</p>
                      </div>
                      <p className="text-blue-300 font-semibold">{formatPlaytime(game.playtime_forever)}</p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

interface StatCardProps {
  title: string
  value: string
  icon: string
  color: string
}

function StatCard({ title, value, icon, color }: StatCardProps) {
  return (
    <div className={`backdrop-blur-md rounded-2xl p-6 border ${color}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
      </div>
      <h3 className="text-gray-300 text-sm font-medium">{title}</h3>
      <p className="text-white text-2xl font-bold">{value}</p>
    </div>
  )
}

interface PlaytimeCategoryProps {
  title: string
  count: number
  color: string
}

function PlaytimeCategory({ title, count, color }: PlaytimeCategoryProps) {
  return (
    <div className="bg-white/5 rounded-lg p-4 text-center">
      <div className={`w-full h-2 rounded-full mb-3 ${color}`}></div>
      <h4 className="text-white font-semibold">{count}</h4>
      <p className="text-gray-300 text-sm">{title}</p>
    </div>
  )
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getServerSession(context.req, context.res, authOptions)
  
  if (!session) {
    return {
      redirect: {
        destination: '/login',
        permanent: false,
      },
    }
  }

  return {
    props: {
      session,
    },
  }
}