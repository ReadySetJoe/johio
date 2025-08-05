import { signIn, getSession } from 'next-auth/react'
import { GetServerSideProps } from 'next'
import Head from 'next/head'

export default function Login() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
      <Head>
        <title>Login - JoePowers Subscriber Hub</title>
      </Head>
      
      <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 max-w-md w-full mx-4 border border-white/20">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            JoePowers Subscriber Hub
          </h1>
          <p className="text-gray-300">
            Exclusive rewards and utilities for subscribers
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => signIn('twitch', { callbackUrl: '/rewards' })}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
          >
            <TwitchIcon />
            <span>Sign in with Twitch</span>
          </button>
        </div>

        <div className="mt-6 text-center">
          <p className="text-gray-400 text-sm">
            Only subscribers to joepowers can access rewards
          </p>
        </div>
      </div>
    </div>
  )
}

function TwitchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"/>
    </svg>
  )
}

// Steam icon component - currently unused but kept for future use
// function SteamIcon() {
//   return (
//     <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
//       <path d="M12 2a10 10 0 0 0-10 10v.5a.5.5 0 0 0 .5.5H3a1 1 0 0 0 1-1v-.5a8 8 0 1 1 16 0v.5a1 1 0 0 0 1 1h.5a.5.5 0 0 0 .5-.5V12A10 10 0 0 0 12 2zm-4 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0zm3-1.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z" />
//     </svg>
//   )
// }

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getSession(context)
  
  if (session) {
    return {
      redirect: {
        destination: '/rewards',
        permanent: false,
      },
    }
  }

  return {
    props: {},
  }
}