import { useState, useEffect } from "react";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./api/auth/[...nextauth]";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";
import Image from "next/image";

interface Emote {
  id: string;
  name: string;
  images: {
    url_1x: string;
    url_2x: string;
    url_4x: string;
  };
  tier: string;
  emote_type: string;
  emote_set_id: string;
}

export default function Emotes() {
  const [emotes, setEmotes] = useState<Emote[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingEmote, setDownloadingEmote] = useState<string | null>(null);

  useEffect(() => {
    fetchEmotes();
  }, []);

  const fetchEmotes = async () => {
    try {
      const response = await axios.get("/api/emotes");
      setEmotes(response.data.emotes);
    } catch (error) {
      console.error("Error fetching emotes:", error);
    } finally {
      setLoading(false);
    }
  };

  const downloadEmote = async (
    emote: Emote,
    quality: "url_1x" | "url_2x" | "url_4x"
  ) => {
    setDownloadingEmote(emote.id);
    try {
      const response = await fetch(emote.images[quality]);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${emote.name}_${quality}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading emote:", error);
    } finally {
      setDownloadingEmote(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading emotes...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>Emote Downloads - JoePowers Subscriber Hub</title>
      </Head>

      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <Link
            href="/rewards"
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
          >
            ← Back to Rewards
          </Link>
          <div className="flex justify-between items-center my-6">
            <h1 className="text-4xl font-bold text-white">Channel Emotes</h1>
            <div></div>
          </div>
          <p className="text-gray-300">
            Download high-quality versions of joepowers channel emotes
          </p>
        </header>

        {emotes.length === 0 ? (
          <div className="text-center text-white">
            <p>No emotes found for this channel.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 max-w-7xl mx-auto">
            {emotes.map(emote => (
              <div
                key={emote.id}
                className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-200"
              >
                <div className="text-center mb-4">
                  <Image
                    src={emote.images.url_2x}
                    alt={emote.name}
                    width={64}
                    height={64}
                    className="w-16 h-16 mx-auto mb-2"
                  />
                  <h3 className="text-lg font-semibold text-white mb-1">
                    {emote.name}
                  </h3>
                  <p className="text-gray-400 text-sm">
                    {emote.emote_type === "subscriptions"
                      ? `Tier ${emote.tier || "1"}`
                      : "Channel"}
                  </p>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => downloadEmote(emote, "url_1x")}
                    disabled={downloadingEmote === emote.id}
                    className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white text-sm py-2 px-4 rounded-lg transition-colors duration-200"
                  >
                    {downloadingEmote === emote.id
                      ? "Downloading..."
                      : "Download 28px"}
                  </button>
                  <button
                    onClick={() => downloadEmote(emote, "url_2x")}
                    disabled={downloadingEmote === emote.id}
                    className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white text-sm py-2 px-4 rounded-lg transition-colors duration-200"
                  >
                    {downloadingEmote === emote.id
                      ? "Downloading..."
                      : "Download 56px"}
                  </button>
                  <button
                    onClick={() => downloadEmote(emote, "url_4x")}
                    disabled={downloadingEmote === emote.id}
                    className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white text-sm py-2 px-4 rounded-lg transition-colors duration-200"
                  >
                    {downloadingEmote === emote.id
                      ? "Downloading..."
                      : "Download 112px"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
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
