import NextAuth from 'next-auth'

declare module 'next-auth' {
  interface Session {
    accessToken: string
    user: {
      id: string
      name: string
      email: string
      image: string
      twitchId: string | null
      steamId: string | null
      isSubscriber: boolean
      subscriptionTier: string | null
      isAdmin: boolean
    }
  }

  interface User {
    id: string
    name: string | null
    email: string | null
    image: string | null
    twitchId: string | null
    steamId: string | null
    isSubscriber: boolean
    subscriptionTier: string | null
    isAdmin: boolean
  }

  interface JWT {
    accessToken: string
    twitchId: string
  }
}