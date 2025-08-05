import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../api/auth/[...nextauth]";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";

interface Game {
  appid: number;
  name: string;
  playtime_forever: number;
  img_icon_url: string;
  playtime_2weeks?: number;
  has_community_visible_stats: boolean;
}

interface LibraryStats {
  collection: {
    totalGames: number;
    freeGames: number;
    paidGames: number;
    gamesWithAchievements: number;
    multiplayerGames: number;
    recentAcquisitions: Game[];
  };
  diversity: {
    genreDistribution: Record<string, number>;
    playtimeSpread: {
      untouched: number;
      explored: number;
      experienced: number;
      mastered: number;
    };
  };
  technical: {
    averageFileSize: string;
    platformDistribution: {
      windows: number;
      mac: number;
      linux: number;
    };
    vrSupported: number;
  };
  games: Game[];
}

export default function GameCollection() {
  const router = useRouter();
  const { steamid } = router.query;
  const [stats, setStats] = useState<LibraryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAllGames, setShowAllGames] = useState(false);

  useEffect(() => {
    if (steamid) {
      loadLibraryStats(steamid as string);
    }
  }, [steamid]);

  const loadLibraryStats = async (steamId: string) => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(`/api/steam/library?steamid=${steamId}`);
      setStats(response.data);
    } catch (error: unknown) {
      setError(
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Failed to load library stats"
      );
    } finally {
      setLoading(false);
    }
  };

  const getGameIcon = (game: Game): string => {
    return game.img_icon_url
      ? `https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`
      : `data:image/svg+xml,${encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="#374151"><rect width="32" height="32" rx="4"/><text x="16" y="20" text-anchor="middle" fill="white" font-size="16">🎮</text></svg>'
        )}`;
  };

  const getGenreColor = (
    genre: string,
    count: number,
    total: number
  ): string => {
    const percentage = (count / total) * 100;
    if (percentage > 20) return "bg-red-500";
    if (percentage > 15) return "bg-orange-500";
    if (percentage > 10) return "bg-yellow-500";
    if (percentage > 5) return "bg-green-500";
    return "bg-blue-500";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Analyzing your game collection...</p>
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
              Collection Analysis Failed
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
        <title>Game Collection - JoePowers Subscriber Hub</title>
      </Head>

      <div className="container mx-auto px-4 py-8">
        <header className="flex justify-between items-center mb-8">
          <Link
            href="/steam"
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
          >
            ← Back to Steam Utilities
          </Link>
          <h1 className="text-4xl font-bold text-white">📚 Game Collection</h1>
          <div></div>
        </header>

        <div className="space-y-8">
          {/* Collection Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Games"
              value={stats.collection.totalGames.toLocaleString()}
              icon="🎮"
              color="bg-blue-500/20 border-blue-500/30"
            />
            <StatCard
              title="Achievement-Ready"
              value={stats.collection.gamesWithAchievements.toLocaleString()}
              icon="🏆"
              color="bg-yellow-500/20 border-yellow-500/30"
            />
            <StatCard
              title="VR Supported"
              value={stats.technical.vrSupported.toLocaleString()}
              icon="🥽"
              color="bg-purple-500/20 border-purple-500/30"
            />
            <StatCard
              title="Avg File Size"
              value={stats.technical.averageFileSize}
              icon="💾"
              color="bg-green-500/20 border-green-500/30"
            />
          </div>

          {/* Collection Engagement */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-4">
              📊 Collection Engagement
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="bg-gray-500 rounded-lg p-4 mb-2">
                  <div className="text-2xl font-bold text-white">
                    {stats.diversity.playtimeSpread.untouched}
                  </div>
                </div>
                <div className="text-sm text-gray-300">Untouched</div>
                <div className="text-xs text-gray-400">Never played</div>
              </div>
              <div className="text-center">
                <div className="bg-blue-500 rounded-lg p-4 mb-2">
                  <div className="text-2xl font-bold text-white">
                    {stats.diversity.playtimeSpread.explored}
                  </div>
                </div>
                <div className="text-sm text-gray-300">Explored</div>
                <div className="text-xs text-gray-400">0-1 hour</div>
              </div>
              <div className="text-center">
                <div className="bg-green-500 rounded-lg p-4 mb-2">
                  <div className="text-2xl font-bold text-white">
                    {stats.diversity.playtimeSpread.experienced}
                  </div>
                </div>
                <div className="text-sm text-gray-300">Experienced</div>
                <div className="text-xs text-gray-400">1-10 hours</div>
              </div>
              <div className="text-center">
                <div className="bg-orange-500 rounded-lg p-4 mb-2">
                  <div className="text-2xl font-bold text-white">
                    {stats.diversity.playtimeSpread.mastered}
                  </div>
                </div>
                <div className="text-sm text-gray-300">Mastered</div>
                <div className="text-xs text-gray-400">10+ hours</div>
              </div>
            </div>
          </div>

          {/* Genre Distribution */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-4">
              🎯 Genre Distribution
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(stats.diversity.genreDistribution)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 8)
                .map(([genre, count]) => (
                  <div key={genre} className="text-center">
                    <div
                      className={`${getGenreColor(
                        genre,
                        count,
                        stats.collection.totalGames
                      )} rounded-lg p-4 mb-2`}
                    >
                      <div className="text-xl font-bold text-white">
                        {count}
                      </div>
                    </div>
                    <div className="text-sm text-gray-300">{genre}</div>
                    <div className="text-xs text-gray-400">
                      {Math.round((count / stats.collection.totalGames) * 100)}%
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Platform Compatibility */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-4">
              💻 Platform Compatibility
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl mb-2">🪟</div>
                <div className="text-2xl font-bold text-white">
                  {stats.technical.platformDistribution.windows}
                </div>
                <div className="text-sm text-gray-300">Windows Games</div>
                <div className="text-xs text-gray-400">
                  {Math.round(
                    (stats.technical.platformDistribution.windows /
                      stats.collection.totalGames) *
                      100
                  )}
                  % of library
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl mb-2">🍎</div>
                <div className="text-2xl font-bold text-white">
                  {stats.technical.platformDistribution.mac}
                </div>
                <div className="text-sm text-gray-300">Mac Games</div>
                <div className="text-xs text-gray-400">
                  {Math.round(
                    (stats.technical.platformDistribution.mac /
                      stats.collection.totalGames) *
                      100
                  )}
                  % of library
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl mb-2">🐧</div>
                <div className="text-2xl font-bold text-white">
                  {stats.technical.platformDistribution.linux}
                </div>
                <div className="text-sm text-gray-300">Linux Games</div>
                <div className="text-xs text-gray-400">
                  {Math.round(
                    (stats.technical.platformDistribution.linux /
                      stats.collection.totalGames) *
                      100
                  )}
                  % of library
                </div>
              </div>
            </div>
          </div>

          {/* Recent Acquisitions */}
          {stats.collection.recentAcquisitions.length > 0 && (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                🆕 Recent Acquisitions
              </h2>
              <p className="text-gray-300 mb-4">
                Games you haven&apos;t played yet
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stats.collection.recentAcquisitions.slice(0, 6).map(game => (
                  <div
                    key={game.appid}
                    className="flex items-center space-x-3 bg-white/5 rounded-lg p-3"
                  >
                    <img
                      src={getGameIcon(game)}
                      alt={game.name}
                      className="w-12 h-12 rounded"
                    />
                    <div className="flex-1">
                      <p className="text-white font-medium">{game.name}</p>
                      <p className="text-sm text-gray-400">Ready to play</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Browse Collection */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-white">
                🔍 Browse Collection
              </h2>
              <button
                onClick={() => setShowAllGames(!showAllGames)}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
              >
                {showAllGames ? "Show Less" : "Show All Games"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
              {(showAllGames ? stats.games : stats.games.slice(0, 12)).map(
                game => (
                  <div
                    key={game.appid}
                    className="flex items-center space-x-3 bg-white/5 rounded-lg p-3"
                  >
                    <img
                      src={getGameIcon(game)}
                      alt={game.name}
                      className="w-10 h-10 rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">
                        {game.name}
                      </p>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-gray-400">
                          {game.playtime_forever === 0
                            ? "Unplayed"
                            : `${Math.round(game.playtime_forever / 60)}h`}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              )}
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
