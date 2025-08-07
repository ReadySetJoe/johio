import { useState, useEffect } from "react";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./api/auth/[...nextauth]";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";
import Image from "next/image";

interface Submission {
  id: string;
  type: string;
  title: string;
  content: string;
  mediaUrl: string | null;
  status: string;
  priority: number;
  createdAt: string;
  user: {
    name: string;
    image: string;
  };
}

interface User {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  twitchId: string | null;
  steamId: string | null;
  isSubscriber: boolean;
  subscriptionTier: string | null;
  isAdmin: boolean;
  createdAt: string;
  _count?: {
    submissions: number;
  };
}

interface Stats {
  totalUsers: number;
  totalSubscribers: number;
  totalSubmissions: number;
  pendingSubmissions: number;
  totalAdmins: number;
  recentUsers: number;
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState("overview");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (activeTab === "submissions") {
      fetchSubmissions();
    } else if (activeTab === "users") {
      fetchUsers();
    } else if (activeTab === "overview") {
      fetchStats();
    }
  }, [activeTab]);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const response = await axios.get("/api/submissions?limit=100");
      setSubmissions(response.data.submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await axios.get("/api/admin/users");
      setUsers(response.data.users);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await axios.get("/api/admin/stats");
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateSubmissionStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      await axios.put(`/api/submissions/${id}`, { status });
      await fetchSubmissions();
    } catch (error) {
      console.error("Error updating submission:", error);
    } finally {
      setUpdatingId(null);
    }
  };

  const updateSubmissionPriority = async (id: string, priority: number) => {
    setUpdatingId(id);
    try {
      await axios.put(`/api/submissions/${id}`, { priority });
      await fetchSubmissions();
    } catch (error) {
      console.error("Error updating submission:", error);
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteSubmission = async (id: string) => {
    if (!confirm("Are you sure you want to delete this submission?")) return;

    setUpdatingId(id);
    try {
      await axios.delete(`/api/submissions/${id}`);
      await fetchSubmissions();
    } catch (error) {
      console.error("Error deleting submission:", error);
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleUserAdmin = async (userId: string, isAdmin: boolean) => {
    if (
      !confirm(
        `Are you sure you want to ${
          isAdmin ? "grant" : "revoke"
        } admin privileges?`
      )
    )
      return;

    setUpdatingId(userId);
    try {
      await axios.put(`/api/admin/users/${userId}`, { isAdmin });
      await fetchUsers();
    } catch (error) {
      console.error("Error updating user admin status:", error);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredSubmissions = submissions.filter(submission => {
    if (filter === "all") return true;
    return submission.status.toLowerCase() === filter.toLowerCase();
  });

  const filteredUsers = users.filter(user => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      user.name?.toLowerCase().includes(search) ||
      user.email?.toLowerCase().includes(search) ||
      user.twitchId?.toLowerCase().includes(search)
    );
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>Admin Dashboard - JoePowers Subscriber Hub</title>
      </Head>

      <div className="container mx-auto px-4 py-8">
        <Link
          href="/rewards"
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
        >
          ← Back to Rewards
        </Link>
        <header className="mb-8">
          <div className="flex justify-between items-center my-6">
            <h1 className="text-4xl font-bold text-white">Admin Dashboard</h1>
            <div></div>
          </div>

          {/* Tab Navigation */}
          <div className="flex justify-center space-x-2 mb-8">
            {["overview", "submissions", "users"].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 rounded-lg transition-colors duration-200 capitalize font-semibold ${
                  activeTab === tab
                    ? "bg-purple-600 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </header>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-white text-xl">Loading {activeTab}...</div>
          </div>
        )}

        {/* Overview Tab */}
        {!loading && activeTab === "overview" && stats && (
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <StatCard
                title="Total Users"
                value={stats.totalUsers.toLocaleString()}
                icon="👥"
                color="bg-blue-500/20 border-blue-500/30"
              />
              <StatCard
                title="Active Subscribers"
                value={stats.totalSubscribers.toLocaleString()}
                icon="⭐"
                color="bg-green-500/20 border-green-500/30"
              />
              <StatCard
                title="Total Submissions"
                value={stats.totalSubmissions.toLocaleString()}
                icon="📝"
                color="bg-purple-500/20 border-purple-500/30"
              />
              <StatCard
                title="Pending Review"
                value={stats.pendingSubmissions.toLocaleString()}
                icon="⏳"
                color="bg-yellow-500/20 border-yellow-500/30"
              />
              <StatCard
                title="Total Admins"
                value={stats.totalAdmins.toLocaleString()}
                icon="🛡️"
                color="bg-red-500/20 border-red-500/30"
              />
              <StatCard
                title="New Users (7d)"
                value={stats.recentUsers.toLocaleString()}
                icon="🆕"
                color="bg-indigo-500/20 border-indigo-500/30"
              />
            </div>

            {/* Quick Actions */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => setActiveTab("submissions")}
                  className="bg-purple-600 hover:bg-purple-700 text-white p-4 rounded-lg transition-colors duration-200"
                >
                  <span className="text-2xl mb-2 block">📝</span>
                  <span>Review Submissions</span>
                </button>
                <button
                  onClick={() => setActiveTab("users")}
                  className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-lg transition-colors duration-200"
                >
                  <span className="text-2xl mb-2 block">👥</span>
                  <span>Manage Users</span>
                </button>
                <a
                  href="https://dashboard.twitch.tv/u/joepowers/stream-manager"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-purple-600 hover:bg-purple-700 text-white p-4 rounded-lg transition-colors duration-200 text-center block"
                >
                  <span className="text-2xl mb-2 block">📺</span>
                  <span>Twitch Dashboard</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Submissions Tab */}
        {!loading && activeTab === "submissions" && (
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-center space-x-4 mb-8">
              {["all", "pending", "approved", "rejected", "used"].map(
                status => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-lg transition-colors duration-200 capitalize ${
                      filter === status
                        ? "bg-purple-600 text-white"
                        : "bg-white/10 text-gray-300 hover:bg-white/20"
                    }`}
                  >
                    {status} (
                    {
                      submissions.filter(
                        s =>
                          status === "all" || s.status.toLowerCase() === status
                      ).length
                    }
                    )
                  </button>
                )
              )}
            </div>

            {filteredSubmissions.length === 0 ? (
              <div className="text-center text-white">
                <p>No submissions found for the selected filter.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {filteredSubmissions.map(submission => (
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
                            <span>by {submission.user.name}</span>
                            <span>
                              {new Date(
                                submission.createdAt
                              ).toLocaleDateString()}
                            </span>
                            <span className="capitalize">
                              {submission.type.toLowerCase()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            submission.status
                          )}`}
                        >
                          {submission.status}
                        </span>
                        <span className="text-purple-400 text-sm">
                          Priority: {submission.priority}
                        </span>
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
                            View Media Link
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex space-x-2">
                        <button
                          onClick={() =>
                            updateSubmissionStatus(submission.id, "APPROVED")
                          }
                          disabled={
                            updatingId === submission.id ||
                            submission.status === "APPROVED"
                          }
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:bg-green-800 text-white text-sm rounded transition-colors duration-200"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() =>
                            updateSubmissionStatus(submission.id, "REJECTED")
                          }
                          disabled={
                            updatingId === submission.id ||
                            submission.status === "REJECTED"
                          }
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white text-sm rounded transition-colors duration-200"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() =>
                            updateSubmissionStatus(submission.id, "USED")
                          }
                          disabled={
                            updatingId === submission.id ||
                            submission.status === "USED"
                          }
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white text-sm rounded transition-colors duration-200"
                        >
                          Mark Used
                        </button>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() =>
                            updateSubmissionPriority(
                              submission.id,
                              submission.priority + 1
                            )
                          }
                          disabled={updatingId === submission.id}
                          className="px-2 py-1 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white text-sm rounded transition-colors duration-200"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() =>
                            updateSubmissionPriority(
                              submission.id,
                              Math.max(0, submission.priority - 1)
                            )
                          }
                          disabled={updatingId === submission.id}
                          className="px-2 py-1 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white text-sm rounded transition-colors duration-200"
                        >
                          ↓
                        </button>
                        <button
                          onClick={() => deleteSubmission(submission.id)}
                          disabled={updatingId === submission.id}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white text-sm rounded transition-colors duration-200"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Users Tab */}
        {!loading && activeTab === "users" && (
          <div className="max-w-6xl mx-auto">
            <div className="mb-6">
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search users by name, email, or Twitch ID..."
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {filteredUsers.length === 0 ? (
              <div className="text-center text-white">
                <p>No users found.</p>
              </div>
            ) : (
              <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-6 py-4 text-left text-white font-semibold">
                        User
                      </th>
                      <th className="px-6 py-4 text-left text-white font-semibold">
                        Email
                      </th>
                      <th className="px-6 py-4 text-center text-white font-semibold">
                        Status
                      </th>
                      <th className="px-6 py-4 text-center text-white font-semibold">
                        Submissions
                      </th>
                      <th className="px-6 py-4 text-center text-white font-semibold">
                        Joined
                      </th>
                      <th className="px-6 py-4 text-center text-white font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredUsers.map(user => (
                      <tr
                        key={user.id}
                        className="hover:bg-white/5 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            {user.image && (
                              <Image
                                src={user.image}
                                alt={user.name || "User"}
                                width={40}
                                height={40}
                                className="rounded-full"
                              />
                            )}
                            <div>
                              <div className="text-white font-medium">
                                {user.name || "Unknown"}
                              </div>
                              {user.twitchId && (
                                <div className="text-gray-400 text-sm">
                                  @{user.twitchId}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {user.email || "-"}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex flex-col items-center space-y-1">
                            {user.isAdmin && (
                              <span className="px-2 py-1 bg-red-500/20 text-red-300 text-xs rounded-full">
                                Admin
                              </span>
                            )}
                            {user.isSubscriber && (
                              <span className="px-2 py-1 bg-green-500/20 text-green-300 text-xs rounded-full">
                                Subscriber{" "}
                                {user.subscriptionTier &&
                                  `(T${user.subscriptionTier})`}
                              </span>
                            )}
                            {user.steamId && (
                              <span className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-full">
                                Steam
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center text-gray-300">
                          {user._count?.submissions || 0}
                        </td>
                        <td className="px-6 py-4 text-center text-gray-300 text-sm">
                          {formatDate(user.createdAt)}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() =>
                              toggleUserAdmin(user.id, !user.isAdmin)
                            }
                            disabled={updatingId === user.id}
                            className={`px-3 py-1 text-sm rounded transition-colors duration-200 ${
                              user.isAdmin
                                ? "bg-red-600 hover:bg-red-700 text-white"
                                : "bg-green-600 hover:bg-green-700 text-white"
                            } disabled:opacity-50`}
                          >
                            {updatingId === user.id
                              ? "..."
                              : user.isAdmin
                              ? "Remove Admin"
                              : "Make Admin"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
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
        <span className="text-3xl">{icon}</span>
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

  if (!session.user.isAdmin) {
    return {
      redirect: {
        destination: "/rewards",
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
