import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../api/auth/[...nextauth]";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";
import Image from "next/image";

interface Friend {
  steamid: string;
  personaname: string;
  profileurl: string;
  avatar: string;
  personastate: number;
  lastlogoff?: number;
  selected?: boolean;
}

interface Game {
  appid: number;
  name: string;
  playtime_forever: number;
  img_icon_url: string;
  multiplayer_categories?: string[];
}

interface ComparisonResult {
  sharedGames: {
    game: Game;
    owners: {
      steamid: string;
      playtime: number;
      personaname: string;
    }[];
  }[];
  uniqueGames: {
    steamid: string;
    personaname: string;
    games: Game[];
  }[];
  statistics: {
    totalSharedGames: number;
    totalUniqueGames: number;
    mostPlayedShared: Game | null;
    recommendedGames: Game[];
  };
}

export default function SteamFriends() {
  const router = useRouter();
  const { steamid } = router.query;
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showComparison, setShowComparison] = useState(false);

  useEffect(() => {
    if (steamid) {
      loadFriends(steamid as string);
    }
  }, [steamid]);

  const loadFriends = async (steamId: string) => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(`/api/steam/friends?steamid=${steamId}`);
      setFriends(response.data.friends);
    } catch (error: unknown) {
      setError(
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Failed to load friends list"
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleFriendSelection = (friendId: string) => {
    setSelectedFriends(prev => {
      if (prev.includes(friendId)) {
        return prev.filter(id => id !== friendId);
      }
      if (prev.length >= 5) {
        setError("You can select up to 5 friends at a time");
        return prev;
      }
      return [...prev, friendId];
    });
    setError("");
  };

  const compareLibraries = async () => {
    if (selectedFriends.length === 0) {
      setError("Please select at least one friend to compare");
      return;
    }

    try {
      setComparing(true);
      setError("");
      const response = await axios.post("/api/steam/compare", {
        userSteamId: steamid,
        friendSteamIds: selectedFriends,
      });
      setComparison(response.data);
      setShowComparison(true);
    } catch (error: unknown) {
      setError(
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Failed to compare libraries"
      );
    } finally {
      setComparing(false);
    }
  };

  const filteredFriends = friends.filter(friend =>
    friend.personaname.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getGameIcon = (game: Game): string => {
    return game.img_icon_url
      ? `https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`
      : `data:image/svg+xml,${encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="#374151"><rect width="32" height="32" rx="4"/><text x="16" y="20" text-anchor="middle" fill="white" font-size="16">🎮</text></svg>'
        )}`;
  };

  const formatPlaytime = (minutes: number): string => {
    if (minutes === 0) return "Never played";
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return hours < 100 ? `${hours}h` : `${hours.toLocaleString()}h`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Loading your friends list...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>Friend Library Comparison - JoePowers Subscriber Hub</title>
      </Head>

      <div className="container mx-auto px-4 py-8">
        <Link
          href="/steam"
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
        >
          ← Back to Steam Utilities
        </Link>
        <header className="flex justify-between items-center my-8">
          <h1 className="text-4xl font-bold text-white">Friend Comparison</h1>
          <div></div>
        </header>

        {error && (
          <div className="bg-red-500/20 backdrop-blur-md rounded-2xl p-4 border border-red-500/30 text-center mb-6">
            <p className="text-red-300">{error}</p>
          </div>
        )}

        {!showComparison ? (
          <div className="space-y-6">
            {/* Friend Selection */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-white">
                  Select Friends to Compare
                </h2>
                <div className="text-gray-300">
                  {selectedFriends.length}/5 selected
                </div>
              </div>

              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search friends..."
                className="w-full mb-4 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
                {filteredFriends.map(friend => (
                  <div
                    key={friend.steamid}
                    onClick={() => toggleFriendSelection(friend.steamid)}
                    className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition-all duration-200 ${
                      selectedFriends.includes(friend.steamid)
                        ? "bg-purple-600/30 border-2 border-purple-500"
                        : "bg-white/5 border-2 border-transparent hover:bg-white/10"
                    }`}
                  >
                    <Image
                      src={friend.avatar}
                      alt={friend.personaname}
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-full"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">
                        {friend.personaname}
                      </p>
                      <p
                        className={`text-sm ${
                          friend.personastate === 1
                            ? "text-green-400"
                            : "text-gray-400"
                        }`}
                      >
                        {friend.personastate === 1 ? "Online" : "Offline"}
                      </p>
                    </div>
                    {selectedFriends.includes(friend.steamid) && (
                      <span className="text-purple-300">✓</span>
                    )}
                  </div>
                ))}
              </div>

              <button
                onClick={compareLibraries}
                disabled={selectedFriends.length === 0 || comparing}
                className={`mt-6 w-full font-semibold py-3 px-6 rounded-lg transition-colors duration-200 ${
                  selectedFriends.length > 0 && !comparing
                    ? "bg-purple-600 hover:bg-purple-700 text-white"
                    : "bg-gray-600 text-gray-400 cursor-not-allowed"
                }`}
              >
                {comparing ? "Comparing Libraries..." : "Compare Libraries"}
              </button>
            </div>
          </div>
        ) : (
          comparison && (
            <div className="space-y-6">
              <button
                onClick={() => {
                  setShowComparison(false);
                  setSelectedFriends([]);
                  setComparison(null);
                }}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
              >
                ← New Comparison
              </button>

              {/* Statistics Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <StatCard
                  title="Shared Games"
                  value={comparison.statistics.totalSharedGames.toString()}
                  icon="🤝"
                  color="bg-green-500/20 border-green-500/30"
                />
                <StatCard
                  title="Total Unique Games"
                  value={comparison.statistics.totalUniqueGames.toString()}
                  icon="🎮"
                  color="bg-blue-500/20 border-blue-500/30"
                />
                <StatCard
                  title="Friends Compared"
                  value={(selectedFriends.length + 1).toString()}
                  icon="👥"
                  color="bg-purple-500/20 border-purple-500/30"
                />
              </div>

              {/* Shared Games */}
              {comparison.sharedGames.length > 0 && (
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                  <h2 className="text-2xl font-bold text-white mb-4">
                    Shared Games ({comparison.sharedGames.length})
                  </h2>
                  <div className="space-y-3">
                    {comparison.sharedGames
                      .slice(0, 20)
                      .map(({ game, owners }) => (
                        <div
                          key={game.appid}
                          className="bg-white/5 rounded-lg p-4"
                        >
                          <div className="flex items-center space-x-4 mb-2">
                            <Image
                              src={getGameIcon(game)}
                              alt={game.name}
                              width={48}
                              height={48}
                              className="w-12 h-12 rounded"
                            />
                            <div className="flex-1">
                              <h3 className="text-white font-semibold">
                                {game.name}
                              </h3>
                              {game.multiplayer_categories &&
                                game.multiplayer_categories.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {game.multiplayer_categories.map(
                                      (category, idx) => (
                                        <span
                                          key={idx}
                                          className="text-xs bg-green-600/30 text-green-300 px-2 py-1 rounded"
                                        >
                                          {category}
                                        </span>
                                      )
                                    )}
                                  </div>
                                )}
                            </div>
                            <div className="text-right">
                              <span className="text-gray-400 text-sm">
                                Owned by {owners.length}/
                                {selectedFriends.length + 1}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {owners.map(owner => (
                              <div
                                key={owner.steamid}
                                className="text-xs bg-white/10 rounded px-2 py-1"
                              >
                                <span className="text-gray-300">
                                  {owner.personaname}:{" "}
                                </span>
                                <span className="text-blue-300">
                                  {formatPlaytime(owner.playtime)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Recommended Games */}
              {comparison.statistics.recommendedGames.length > 0 && (
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                  <h2 className="text-2xl font-bold text-white mb-4">
                    Recommended to Play Together
                  </h2>
                  <p className="text-gray-300 mb-4">
                    Multiplayer games that everyone owns but haven&apos;t played
                    much
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {comparison.statistics.recommendedGames
                      .slice(0, 6)
                      .map(game => (
                        <div
                          key={game.appid}
                          className="flex items-center space-x-3 bg-white/5 rounded-lg p-3"
                        >
                          <Image
                            src={getGameIcon(game)}
                            alt={game.name}
                            width={48}
                            height={48}
                            className="w-12 h-12 rounded"
                          />
                          <div className="flex-1">
                            <p className="text-white font-medium">
                              {game.name}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )
        )}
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
