import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../api/auth/[...nextauth]";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";
import Image from "next/image";

interface SteamGame {
  appid: number;
  name: string;
  playtime_forever: number;
  playtime_2weeks?: number;
  img_icon_url: string;
  img_logo_url: string;
  has_community_visible_stats?: boolean;
}

interface PlaytimeStats {
  behavioral: {
    totalPlaytime: number;
    averageSessionLength: number;
    estimatedSessions: number;
    playingStreak: number;
    intensityScore: number;
    consistencyScore: number;
  };
  patterns: {
    mostActiveTimeOfDay: string;
    preferredSessionLength: string;
    gamingFrequency: string;
    bingePlaying: {
      longestSession: number;
      bingeGames: SteamGame[];
    };
  };
  progression: {
    masteredGames: SteamGame[];
    abandonedGames: SteamGame[];
    currentFavorites: SteamGame[];
    playtimeEvolution: Array<{
      period: string;
      description: string;
      totalHours: number;
      gamesStarted: number;
      gamesCompleted: number;
    }>;
  };
  efficiency: {
    playtimePerGame: number;
    completionRate: number;
    explorationRate: number;
    focusIndex: number;
  };
}

export default function PlaytimeAnalysis() {
  const router = useRouter();
  const { steamid } = router.query;
  const [stats, setStats] = useState<PlaytimeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination states for different sections
  const [masteredPage, setMasteredPage] = useState(0);
  const [favoritesPage, setFavoritesPage] = useState(0);
  const [bingePage, setBingePage] = useState(0);
  const [abandonedPage, setAbandonedPage] = useState(0);

  useEffect(() => {
    if (steamid) {
      loadPlaytimeStats(steamid as string);
    }
  }, [steamid]);

  const loadPlaytimeStats = async (steamId: string) => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(
        `/api/steam/playtime?steamid=${steamId}`
      );
      console.log("Playtime stats response:", response.data);
      setStats(response.data);
    } catch (error: unknown) {
      setError(
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Failed to load playtime analysis"
      );
    } finally {
      setLoading(false);
    }
  };

  const formatPlaytime = (minutes: number): string => {
    if (minutes === 0) return "0h";
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (hours < 1000) {
      return remainingMinutes > 0
        ? `${hours}h ${remainingMinutes}m`
        : `${hours}h`;
    }
    return `${hours.toLocaleString()}h`;
  };

  const getGameIcon = (game: SteamGame): string => {
    return game.img_icon_url
      ? `https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`
      : `data:image/svg+xml,${encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="#374151"><rect width="32" height="32" rx="4"/><text x="16" y="20" text-anchor="middle" fill="white" font-size="16">🎮</text></svg>'
        )}`;
  };

  const getScoreColor = (score: number): string => {
    if (score >= 80) return "text-green-400";
    if (score >= 60) return "text-yellow-400";
    if (score >= 40) return "text-orange-400";
    return "text-red-400";
  };

  const getScoreBackground = (score: number): string => {
    if (score >= 80) return "bg-green-500/20 border-green-500/30";
    if (score >= 60) return "bg-yellow-500/20 border-yellow-500/30";
    if (score >= 40) return "bg-orange-500/20 border-orange-500/30";
    return "bg-red-500/20 border-red-500/30";
  };

  // Pagination helpers
  const ITEMS_PER_PAGE = 6;
  const MAX_PAGES = 5;

  const paginateArray = <T,>(array: T[], page: number): T[] => {
    const startIndex = page * ITEMS_PER_PAGE;
    return array.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  };

  const getTotalPages = (arrayLength: number): number => {
    return Math.min(Math.ceil(arrayLength / ITEMS_PER_PAGE), MAX_PAGES);
  };

  const renderPaginationControls = (
    currentPage: number,
    totalItems: number,
    onPageChange: (page: number) => void
  ) => {
    const totalPages = getTotalPages(totalItems);
    if (totalPages <= 1) return null;

    return (
      <div className="flex justify-center items-center space-x-2 mt-4">
        <button
          onClick={() => onPageChange(Math.max(0, currentPage - 1))}
          disabled={currentPage === 0}
          className="px-3 py-1 bg-white/10 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/20 transition-colors"
        >
          ←
        </button>
        <span className="text-sm text-gray-300">
          Page {currentPage + 1} of {totalPages}
        </span>
        <button
          onClick={() =>
            onPageChange(Math.min(totalPages - 1, currentPage + 1))
          }
          disabled={currentPage >= totalPages - 1}
          className="px-3 py-1 bg-white/10 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/20 transition-colors"
        >
          →
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Analyzing your gaming behavior...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-500/20 backdrop-blur-md rounded-2xl p-8 border border-red-500/30 max-w-md">
            <h2 className="text-2xl font-bold text-white mb-4">
              Analysis Failed
            </h2>
            <p className="text-red-300 mb-6">{error}</p>
            <Link
              href="/steam"
              className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-colors duration-200"
            >
              Back to Steam Utilities
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>Playtime Analysis - JoePowers Subscriber Hub</title>
      </Head>

      <div className="container mx-auto px-4 py-8">
        <Link
          href="/steam"
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
        >
          ← Back to Steam Utilities
        </Link>
        <header className="flex justify-between items-center my-8">
          <h1 className="text-4xl font-bold text-white">
            ⏱️ Playtime Behavior
          </h1>
          <div></div>
        </header>

        <div className="space-y-8">
          {/* Behavioral Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Total Playtime"
              value={formatPlaytime(stats.behavioral.totalPlaytime)}
              icon="🕐"
              color="bg-blue-500/20 border-blue-500/30"
            />
            <StatCard
              title="Playing Streak"
              value={`${stats.behavioral.playingStreak} days`}
              icon="🔥"
              color="bg-orange-500/20 border-orange-500/30"
            />
            <StatCard
              title="Total Sessions"
              value={stats.behavioral.estimatedSessions.toLocaleString()}
              icon="🎯"
              color="bg-green-500/20 border-green-500/30"
            />
          </div>

          {/* Gaming Personality Scores */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-4">
              🧠 Gaming Personality
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div
                  className={`${getScoreBackground(
                    stats.behavioral.intensityScore
                  )} rounded-lg p-4 mb-2`}
                >
                  <div
                    className={`text-2xl font-bold ${getScoreColor(
                      stats.behavioral.intensityScore
                    )}`}
                  >
                    {stats.behavioral.intensityScore}%
                  </div>
                </div>
                <div className="text-sm text-gray-300">Intensity Score</div>
                <div className="text-xs text-gray-400">
                  How focused your gaming is
                </div>
              </div>
              <div className="text-center">
                <div
                  className={`${getScoreBackground(
                    stats.behavioral.consistencyScore
                  )} rounded-lg p-4 mb-2`}
                >
                  <div
                    className={`text-2xl font-bold ${getScoreColor(
                      stats.behavioral.consistencyScore
                    )}`}
                  >
                    {stats.behavioral.consistencyScore}%
                  </div>
                </div>
                <div className="text-sm text-gray-300">Consistency Score</div>
                <div className="text-xs text-gray-400">
                  How regular your habits are
                </div>
              </div>
              <div className="text-center">
                <div
                  className={`${getScoreBackground(
                    stats.efficiency.focusIndex
                  )} rounded-lg p-4 mb-2`}
                >
                  <div
                    className={`text-2xl font-bold ${getScoreColor(
                      stats.efficiency.focusIndex
                    )}`}
                  >
                    {stats.efficiency.focusIndex}%
                  </div>
                </div>
                <div className="text-sm text-gray-300">Focus Index</div>
                <div className="text-xs text-gray-400">
                  Playtime concentration
                </div>
              </div>
            </div>
          </div>

          {/* Gaming Patterns */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-4">
              📊 Gaming Patterns
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-3">
                  Session Habits
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Avg Session:</span>
                    <span className="text-white">
                      {Math.round(stats.behavioral.averageSessionLength)}{" "}
                      minutes
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Session Type:</span>
                    <span className="text-white">
                      {stats.patterns.preferredSessionLength}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Gaming Style:</span>
                    <span className="text-white">
                      {stats.patterns.gamingFrequency}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Most Active:</span>
                    <span className="text-white">
                      {stats.patterns.mostActiveTimeOfDay}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-3">
                  Efficiency Metrics
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Playtime per Game:</span>
                    <span className="text-white">
                      {formatPlaytime(
                        Math.round(stats.efficiency.playtimePerGame)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Completion Rate:</span>
                    <span className="text-white">
                      {stats.efficiency.completionRate}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Exploration Rate:</span>
                    <span className="text-white">
                      {Math.round(stats.efficiency.explorationRate * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Longest Session:</span>
                    <span className="text-white">
                      {formatPlaytime(
                        stats.patterns.bingePlaying.longestSession
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mastered Games */}
          {stats.progression.masteredGames.length > 0 && (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                🏆 Mastered Games (100+ hours)
                <span className="text-sm font-normal text-gray-400 ml-2">
                  ({stats.progression.masteredGames.length} total)
                </span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paginateArray(
                  stats.progression.masteredGames,
                  masteredPage
                ).map(game => (
                  <div
                    key={game.appid}
                    className="flex items-center space-x-3 bg-white/5 rounded-lg p-3"
                  >
                    <Image
                      src={getGameIcon(game)}
                      alt={game.name}
                      width={48}
                      height={48}
                      priority
                      className="rounded"
                    />
                    <div className="flex-1">
                      <p className="text-white font-medium">{game.name}</p>
                      <p className="text-sm text-yellow-300">
                        {formatPlaytime(game.playtime_forever)} mastered
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {renderPaginationControls(
                masteredPage,
                stats.progression.masteredGames.length,
                setMasteredPage
              )}
            </div>
          )}

          {/* Current Favorites */}
          {stats.progression.currentFavorites.length > 0 && (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                🔥 Current Favorites
                <span className="text-sm font-normal text-gray-400 ml-2">
                  ({stats.progression.currentFavorites.length} active)
                </span>
              </h2>
              <p className="text-gray-300 mb-4">
                Games you&apos;re actively playing
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paginateArray(
                  stats.progression.currentFavorites,
                  favoritesPage
                ).map(game => (
                  <div
                    key={game.appid}
                    className="flex items-center space-x-3 bg-white/5 rounded-lg p-3"
                  >
                    <Image
                      src={getGameIcon(game)}
                      alt={game.name}
                      width={48}
                      height={48}
                      className="rounded"
                    />
                    <div className="flex-1">
                      <p className="text-white font-medium">{game.name}</p>
                      <p className="text-sm text-blue-300">
                        {formatPlaytime(game.playtime_2weeks || 0)} recent
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {renderPaginationControls(
                favoritesPage,
                stats.progression.currentFavorites.length,
                setFavoritesPage
              )}
            </div>
          )}

          {/* Binge Games */}
          {stats.patterns.bingePlaying.bingeGames.length > 0 && (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                ⚡ Binge-Worthy Games
                <span className="text-sm font-normal text-gray-400 ml-2">
                  ({stats.patterns.bingePlaying.bingeGames.length} games)
                </span>
              </h2>
              <p className="text-gray-300 mb-4">
                Games that consumed significant time
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paginateArray(
                  stats.patterns.bingePlaying.bingeGames,
                  bingePage
                ).map(game => (
                  <div
                    key={game.appid}
                    className="flex items-center space-x-3 bg-white/5 rounded-lg p-3"
                  >
                    <Image
                      src={getGameIcon(game)}
                      alt={game.name}
                      width={48}
                      height={48}
                      className="rounded"
                    />
                    <div className="flex-1">
                      <p className="text-white font-medium">{game.name}</p>
                      <p className="text-sm text-red-300">
                        {formatPlaytime(game.playtime_forever)} binged
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {renderPaginationControls(
                bingePage,
                stats.patterns.bingePlaying.bingeGames.length,
                setBingePage
              )}
            </div>
          )}

          {/* Abandoned Games */}
          {stats.progression.abandonedGames.length > 0 && (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                😴 Quick Abandons
                <span className="text-sm font-normal text-gray-400 ml-2">
                  ({stats.progression.abandonedGames.length} games)
                </span>
              </h2>
              <p className="text-gray-300 mb-4">
                Games that didn&apos;t capture your attention
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginateArray(
                  stats.progression.abandonedGames,
                  abandonedPage
                ).map(game => (
                  <div
                    key={game.appid}
                    className="flex items-center space-x-3 bg-white/5 rounded-lg p-3"
                  >
                    <Image
                      src={getGameIcon(game)}
                      alt={game.name}
                      width={40}
                      height={40}
                      className="rounded"
                      priority
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">
                        {game.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatPlaytime(game.playtime_forever)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {renderPaginationControls(
                abandonedPage,
                stats.progression.abandonedGames.length,
                setAbandonedPage
              )}
            </div>
          )}

          {/* Gaming Evolution */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-4">
              📈 Gaming Evolution
            </h2>
            <p className="text-gray-300 mb-6">
              Your journey through different phases of gaming habits and
              preferences
            </p>
            <div className="space-y-6">
              {stats.progression.playtimeEvolution.map((period, index) => (
                <div
                  key={period.period}
                  className="bg-white/5 rounded-lg p-6 border-l-4 border-purple-500"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="text-3xl">
                        {index === 0 && "🌱"}
                        {index === 1 && "📈"}
                        {index === 2 && "🔥"}
                        {index === 3 && "⭐"}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">
                          {period.period}
                        </h3>
                        <div className="flex items-center space-x-4 mt-1">
                          <span className="text-sm text-gray-400">
                            {period.gamesStarted} games started
                          </span>
                          <span className="text-sm text-gray-400">•</span>
                          <span className="text-sm text-gray-400">
                            {period.gamesCompleted} completed
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-white">
                        {period.totalHours}h
                      </div>
                      <div className="text-xs text-gray-400">
                        total playtime
                      </div>
                    </div>
                  </div>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {period.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: string;
  icon: string;
  color: string;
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
  );
}

export const getServerSideProps: GetServerSideProps = async context => {
  const session = await getServerSession(context.req, context.res, authOptions);

  if (!session) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  return {
    props: {
      session,
    },
  };
};
