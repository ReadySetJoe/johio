import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./api/auth/[...nextauth]";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";

interface SteamProfile {
  steamid: string;
  personaname: string;
  profileurl: string;
  avatar: string;
  avatarfull: string;
  personastate: number;
  realname?: string;
  loccountrycode?: string;
}

export default function Steam() {
  const { data: session } = useSession();
  const [steamProfile, setSteamProfile] = useState<SteamProfile | null>(null);
  const [steamId, setSteamId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const connectSteam = async () => {
    if (!steamId.trim()) {
      setError("Please enter a Steam ID or profile URL");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await axios.post("/api/steam/connect", {
        steamId: steamId.trim(),
      });
      setSteamProfile(response.data.profile);
      setSteamId("");
    } catch (error: any) {
      setError(
        error.response?.data?.message || "Failed to connect Steam account"
      );
    } finally {
      setLoading(false);
    }
  };

  const connectSteamAuth = async () => {
    try {
      const response = await axios.get("/api/steam/auth");
      window.location.href = response.data.url;
    } catch (error) {
      setError("Failed to initiate Steam login");
    }
  };

  const disconnectSteam = async () => {
    try {
      await axios.post("/api/steam/disconnect");
      setSteamProfile(null);
    } catch (error) {
      setError("Failed to disconnect Steam account");
    }
  };

  const loadSteamProfile = async () => {
    try {
      const response = await axios.get("/api/steam/profile");
      if (response.data.profile) {
        setSteamProfile(response.data.profile);
      }
    } catch (error) {
      // User doesn't have Steam connected, that's fine
    }
  };

  useEffect(() => {
    // Check for auth callback parameters
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("connected") === "true") {
      // Steam connection successful, reload profile
      window.history.replaceState({}, document.title, "/steam");
      loadSteamProfile();
      return;
    }
    if (urlParams.get("error") === "auth_failed") {
      setError("Steam authentication failed. Please try again.");
      window.history.replaceState({}, document.title, "/steam");
      return;
    }

    // If user has steamId from session, use that automatically
    if (session?.user?.steamId) {
      loadSteamProfileFromSession();
    } else {
      loadSteamProfile();
    }
  }, [session]);

  const loadSteamProfileFromSession = async () => {
    if (!session?.user?.steamId) return;

    try {
      const response = await axios.get("/api/steam/profile");
      if (response.data.profile) {
        setSteamProfile(response.data.profile);
      }
    } catch (error) {
      console.error("Error loading Steam profile from session:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>Steam Utilities - JoePowers Subscriber Hub</title>
      </Head>

      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <div className="flex justify-between items-center mb-6">
            <Link
              href="/rewards"
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              ← Back to Rewards
            </Link>
            <h1 className="text-4xl font-bold text-white">Steam Utilities</h1>
            <div></div>
          </div>
          <p className="text-gray-300">
            Connect your Steam account to unlock exclusive utilities and
            features
          </p>
        </header>

        <div className="max-w-4xl mx-auto">
          {!steamProfile ? (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 mb-8">
              <div className="text-center mb-8">
                <SteamIcon />
                <h2 className="text-2xl font-bold text-white mb-4">
                  Connect Your Steam Account
                </h2>
                <p className="text-gray-300 mb-6">
                  Enter your Steam ID, profile URL, or vanity URL to connect
                  your account
                </p>
              </div>

              <div className="max-w-md mx-auto">
                <div className="space-y-4">
                  <div>
                    <input
                      type="text"
                      value={steamId}
                      onChange={e => setSteamId(e.target.value)}
                      placeholder="Steam ID, profile URL, or vanity name"
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      onKeyPress={e => e.key === "Enter" && connectSteam()}
                    />
                  </div>

                  {error && (
                    <div className="text-red-400 text-sm text-center">
                      {error}
                    </div>
                  )}

                  <button
                    onClick={connectSteam}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
                  >
                    {loading ? "Connecting..." : "Connect Steam Account"}
                  </button>

                  <div className="text-center text-gray-400 text-sm">or</div>

                  <button
                    onClick={connectSteamAuth}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
                  >
                    <SteamIcon size={20} />
                    <span>Sign in with Steam</span>
                  </button>
                </div>

                <div className="mt-6 text-center">
                  <p className="text-gray-400 text-sm mb-2">Examples:</p>
                  <div className="text-gray-500 text-xs space-y-1">
                    <div>Steam ID: 76561198123456789</div>
                    <div>
                      Profile URL: https://steamcommunity.com/id/username
                    </div>
                    <div>Vanity name: username</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 mb-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <img
                    src={steamProfile.avatarfull}
                    alt={steamProfile.personaname}
                    className="w-16 h-16 rounded-full"
                  />
                  <div>
                    <h2 className="text-2xl font-bold text-white">
                      {steamProfile.personaname}
                    </h2>
                    {steamProfile.realname && (
                      <p className="text-gray-300">{steamProfile.realname}</p>
                    )}
                    <p className="text-gray-400 text-sm">
                      Status: {getPersonaState(steamProfile.personastate)}
                    </p>
                    {session?.user?.steamId === steamProfile.steamid && (
                      <p className="text-green-400 text-xs mt-1">
                        ✓ Connected via Steam login
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={disconnectSteam}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                >
                  Disconnect
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <UtilityCard
              title="Game Library Stats"
              description="View detailed statistics about your Steam game library"
              icon="📊"
              available={!!steamProfile}
              onClick={() =>
                steamProfile &&
                (window.location.href = `/steam/library?steamid=${steamProfile.steamid}`)
              }
            />

            <UtilityCard
              title="Achievement Hunter"
              description="Find games with easy achievements to complete"
              icon="🏆"
              available={!!steamProfile}
              onClick={() =>
                steamProfile &&
                (window.location.href = `/steam/achievements?steamid=${steamProfile.steamid}`)
              }
            />

            <UtilityCard
              title="Price History"
              description="Track price history and get alerts for wishlisted games"
              icon="💰"
              available={!!steamProfile}
              onClick={() =>
                steamProfile &&
                (window.location.href = `/steam/prices?steamid=${steamProfile.steamid}`)
              }
            />

            <UtilityCard
              title="Random Game Picker"
              description="Can't decide what to play? Let us pick for you!"
              icon="🎲"
              available={!!steamProfile}
              onClick={() =>
                steamProfile &&
                (window.location.href = `/steam/random?steamid=${steamProfile.steamid}`)
              }
            />

            <UtilityCard
              title="Playtime Analytics"
              description="Analyze your gaming habits and playtime patterns"
              icon="⏱️"
              available={!!steamProfile}
              onClick={() =>
                steamProfile &&
                (window.location.href = `/steam/playtime?steamid=${steamProfile.steamid}`)
              }
            />

            <UtilityCard
              title="Friend Comparisons"
              description="Compare your library and achievements with friends"
              icon="👥"
              available={!!steamProfile}
              onClick={() =>
                steamProfile &&
                (window.location.href = `/steam/friends?steamid=${steamProfile.steamid}`)
              }
            />
          </div>

          {!steamProfile && (
            <div className="mt-8 bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10">
              <h3 className="text-lg font-semibold text-white mb-3">
                About Steam Utilities
              </h3>
              <ul className="text-gray-300 text-sm space-y-2">
                <li>
                  • Connect your Steam account to unlock powerful gaming
                  utilities
                </li>
                <li>
                  • All data is fetched from Steam&apos;s public API - no
                  account access required
                </li>
                <li>
                  • Your Steam profile must be set to public for utilities to
                  work
                </li>
                <li>• Data is cached temporarily to improve performance</li>
                <li>• Subscriber-exclusive features with regular updates</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface UtilityCardProps {
  title: string;
  description: string;
  icon: string;
  available: boolean;
  onClick: () => void;
}

function UtilityCard({
  title,
  description,
  icon,
  available,
  onClick,
}: UtilityCardProps) {
  return (
    <div
      className={`bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 transition-all duration-200 ${
        available
          ? "hover:bg-white/15 cursor-pointer"
          : "opacity-50 cursor-not-allowed"
      }`}
    >
      <div className="flex items-center mb-4">
        <span className="text-2xl mr-3">{icon}</span>
        <h3 className="text-xl font-semibold text-white">{title}</h3>
      </div>
      <p className="text-gray-300 mb-6">{description}</p>
      <button
        onClick={onClick}
        disabled={!available}
        className={`w-full font-semibold py-3 px-6 rounded-lg transition-colors duration-200 ${
          available
            ? "bg-blue-600 hover:bg-blue-700 text-white"
            : "bg-gray-600 text-gray-400 cursor-not-allowed"
        }`}
      >
        {available ? "Open Tool" : "Connect Steam First"}
      </button>
    </div>
  );
}

function SteamIcon({ size = 64 }: { size?: number }) {
  if (size === 20) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2a10 10 0 0 0-10 10v.5a.5.5 0 0 0 .5.5H3a1 1 0 0 0 1-1v-.5a8 8 0 1 1 16 0v.5a1 1 0 0 0 1 1h.5a.5.5 0 0 0 .5-.5V12A10 10 0 0 0 12 2zm-4 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0zm3-1.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z" />
      </svg>
    );
  }

  return (
    <div className="flex justify-center mb-4">
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="#1e40af"
        className="text-blue-600"
      >
        <path d="M12 2a10 10 0 0 0-10 10v.5a.5.5 0 0 0 .5.5H3a1 1 0 0 0 1-1v-.5a8 8 0 1 1 16 0v.5a1 1 0 0 0 1 1h.5a.5.5 0 0 0 .5-.5V12A10 10 0 0 0 12 2zm-4 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0zm3-1.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z" />
      </svg>
    </div>
  );
}

function getPersonaState(state: number): string {
  const states = {
    0: "Offline",
    1: "Online",
    2: "Busy",
    3: "Away",
    4: "Snooze",
    5: "Looking to trade",
    6: "Looking to play",
  };
  return states[state as keyof typeof states] || "Unknown";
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
