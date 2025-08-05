import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./api/auth/[...nextauth]";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";

interface Submission {
  id: string;
  type: string;
  title: string;
  content: string;
  mediaUrl: string | null;
  status: string;
  priority: number;
  createdAt: string;
}

export default function MySubmissions() {
  const { data: session } = useSession();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMySubmissions = useCallback(async () => {
    try {
      const response = await axios.get(
        `/api/submissions?userId=${session?.user?.id}`
      );
      setSubmissions(response.data.submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    fetchMySubmissions();
  }, [fetchMySubmissions]);

  const deleteSubmission = async (id: string) => {
    if (!confirm("Are you sure you want to delete this submission?")) return;

    try {
      await axios.delete(`/api/submissions/${id}`);
      await fetchMySubmissions();
    } catch (error) {
      console.error("Error deleting submission:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "text-yellow-400 bg-yellow-400/20";
      case "APPROVED":
        return "text-green-400 bg-green-400/20";
      case "REJECTED":
        return "text-red-400 bg-red-400/20";
      case "USED":
        return "text-blue-400 bg-blue-400/20";
      default:
        return "text-gray-400 bg-gray-400/20";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "QUESTION":
        return "❓";
      case "TOPIC":
        return "💬";
      case "MEDIA":
        return "🎬";
      case "SUGGESTION":
        return "💡";
      default:
        return "📝";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading your submissions...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>My Submissions - JoePowers Subscriber Hub</title>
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
            <h1 className="text-4xl font-bold text-white">My Submissions</h1>
            <Link
              href="/submit"
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              Submit New
            </Link>
          </div>
          <p className="text-gray-300">
            Track the status of your submitted content
          </p>
        </header>

        <div className="max-w-4xl mx-auto">
          {submissions.length === 0 ? (
            <div className="text-center">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20">
                <h3 className="text-xl font-semibold text-white mb-4">
                  No submissions yet
                </h3>
                <p className="text-gray-300 mb-6">
                  You haven&apos;t submitted any content yet. Start by
                  submitting a question, topic, or media link!
                </p>
                <Link
                  href="/submit"
                  className="inline-block bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
                >
                  Submit Content
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {submissions.map(submission => (
                <div
                  key={submission.id}
                  className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">
                        {getTypeIcon(submission.type)}
                      </span>
                      <div>
                        <h3 className="text-xl font-semibold text-white">
                          {submission.title}
                        </h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-400">
                          <span>
                            {new Date(
                              submission.createdAt
                            ).toLocaleDateString()}
                          </span>
                          <span className="capitalize">
                            {submission.type.toLowerCase()}
                          </span>
                          {submission.priority > 0 && (
                            <span className="text-purple-400">
                              Priority: {submission.priority}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          submission.status
                        )}`}
                      >
                        {submission.status}
                      </span>
                      {submission.status === "PENDING" && (
                        <button
                          onClick={() => deleteSubmission(submission.id)}
                          className="text-red-400 hover:text-red-300 text-sm"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-gray-300 whitespace-pre-wrap">
                      {submission.content}
                    </p>
                    {submission.mediaUrl && (
                      <div className="mt-2">
                        <a
                          href={submission.mediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-400 hover:text-purple-300 underline"
                        >
                          {submission.mediaUrl}
                        </a>
                      </div>
                    )}
                  </div>

                  {submission.status === "APPROVED" && (
                    <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-3">
                      <p className="text-green-400 text-sm">
                        ✅ Your submission has been approved and may be featured
                        on stream!
                      </p>
                    </div>
                  )}

                  {submission.status === "USED" && (
                    <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-3">
                      <p className="text-blue-400 text-sm">
                        🎉 Your submission was featured on stream! Thanks for
                        contributing.
                      </p>
                    </div>
                  )}

                  {submission.status === "REJECTED" && (
                    <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
                      <p className="text-red-400 text-sm">
                        ❌ Your submission was not selected for stream content.
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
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
