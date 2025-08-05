import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { GetServerSideProps } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './api/auth/[...nextauth]'
import Head from 'next/head'
import Link from 'next/link'
import axios from 'axios'

interface Submission {
  id: string
  type: string
  title: string
  content: string
  mediaUrl: string | null
  status: string
  priority: number
  createdAt: string
  user: {
    name: string
    image: string
  }
}

export default function Admin() {
  const { data: session } = useSession()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  useEffect(() => {
    fetchSubmissions()
  }, [])

  const fetchSubmissions = async () => {
    try {
      const response = await axios.get('/api/submissions?limit=100')
      setSubmissions(response.data.submissions)
    } catch (error) {
      console.error('Error fetching submissions:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateSubmissionStatus = async (id: string, status: string) => {
    setUpdatingId(id)
    try {
      await axios.put(`/api/submissions/${id}`, { status })
      await fetchSubmissions()
    } catch (error) {
      console.error('Error updating submission:', error)
    } finally {
      setUpdatingId(null)
    }
  }

  const updateSubmissionPriority = async (id: string, priority: number) => {
    setUpdatingId(id)
    try {
      await axios.put(`/api/submissions/${id}`, { priority })
      await fetchSubmissions()
    } catch (error) {
      console.error('Error updating submission:', error)
    } finally {
      setUpdatingId(null)
    }
  }

  const deleteSubmission = async (id: string) => {
    if (!confirm('Are you sure you want to delete this submission?')) return
    
    setUpdatingId(id)
    try {
      await axios.delete(`/api/submissions/${id}`)
      await fetchSubmissions()
    } catch (error) {
      console.error('Error deleting submission:', error)
    } finally {
      setUpdatingId(null)
    }
  }

  const filteredSubmissions = submissions.filter(submission => {
    if (filter === 'all') return true
    return submission.status.toLowerCase() === filter.toLowerCase()
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'text-yellow-400 bg-yellow-400/20'
      case 'APPROVED': return 'text-green-400 bg-green-400/20'
      case 'REJECTED': return 'text-red-400 bg-red-400/20'
      case 'USED': return 'text-blue-400 bg-blue-400/20'
      default: return 'text-gray-400 bg-gray-400/20'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'QUESTION': return '❓'
      case 'TOPIC': return '💬'
      case 'MEDIA': return '🎬'
      case 'SUGGESTION': return '💡'
      default: return '📝'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading submissions...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>Admin Dashboard - JoePowers Subscriber Hub</title>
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
            <h1 className="text-4xl font-bold text-white">
              Admin Dashboard
            </h1>
            <div className="text-white text-sm">
              {submissions.length} total submissions
            </div>
          </div>
          
          <div className="flex justify-center space-x-4 mb-8">
            {['all', 'pending', 'approved', 'rejected', 'used'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg transition-colors duration-200 capitalize ${
                  filter === status
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                {status} ({submissions.filter(s => status === 'all' || s.status.toLowerCase() === status).length})
              </button>
            ))}
          </div>
        </header>

        <div className="max-w-6xl mx-auto">
          {filteredSubmissions.length === 0 ? (
            <div className="text-center text-white">
              <p>No submissions found for the selected filter.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredSubmissions.map((submission) => (
                <div
                  key={submission.id}
                  className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getTypeIcon(submission.type)}</span>
                      <div>
                        <h3 className="text-xl font-semibold text-white">
                          {submission.title}
                        </h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-400">
                          <span>by {submission.user.name}</span>
                          <span>{new Date(submission.createdAt).toLocaleDateString()}</span>
                          <span className="capitalize">{submission.type.toLowerCase()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(submission.status)}`}>
                        {submission.status}
                      </span>
                      <span className="text-purple-400 text-sm">
                        Priority: {submission.priority}
                      </span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-gray-300 whitespace-pre-wrap">{submission.content}</p>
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

                  <div className="flex items-center justify-between">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => updateSubmissionStatus(submission.id, 'APPROVED')}
                        disabled={updatingId === submission.id || submission.status === 'APPROVED'}
                        className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:bg-green-800 text-white text-sm rounded transition-colors duration-200"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => updateSubmissionStatus(submission.id, 'REJECTED')}
                        disabled={updatingId === submission.id || submission.status === 'REJECTED'}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white text-sm rounded transition-colors duration-200"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => updateSubmissionStatus(submission.id, 'USED')}
                        disabled={updatingId === submission.id || submission.status === 'USED'}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white text-sm rounded transition-colors duration-200"
                      >
                        Mark Used
                      </button>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateSubmissionPriority(submission.id, submission.priority + 1)}
                        disabled={updatingId === submission.id}
                        className="px-2 py-1 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white text-sm rounded transition-colors duration-200"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => updateSubmissionPriority(submission.id, Math.max(0, submission.priority - 1))}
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
      </div>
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

  if (!session.user.isAdmin) {
    return {
      redirect: {
        destination: '/rewards',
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