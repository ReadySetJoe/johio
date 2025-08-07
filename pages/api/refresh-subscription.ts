import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import { prisma } from '../../lib/prisma'
import axios from 'axios'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  const session = await getServerSession(req, res, authOptions)
  
  if (!session?.user?.id) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  try {
    // Get the user's Twitch account
    const twitchAccount = await prisma.account.findFirst({
      where: {
        userId: session.user.id,
        provider: 'twitch'
      }
    })

    if (!twitchAccount?.access_token) {
      return res.status(400).json({ message: 'No Twitch account connected' })
    }

    const twitchId = session.user.twitchId || twitchAccount.providerAccountId
    if (!twitchId) {
      return res.status(400).json({ message: 'No Twitch ID found' })
    }

    // Check subscription status
    const response = await axios.get(
      'https://api.twitch.tv/helix/subscriptions/user',
      {
        headers: {
          'Authorization': `Bearer ${twitchAccount.access_token}`,
          'Client-Id': process.env.TWITCH_CLIENT_ID!,
        },
        params: {
          broadcaster_id: process.env.TWITCH_CHANNEL_ID,
          user_id: twitchId,
        },
        validateStatus: (status) => status < 500
      }
    )

    if (response.status === 401) {
      return res.status(401).json({ 
        message: 'Twitch authentication expired. Please log in again.' 
      })
    }

    if (response.status !== 200) {
      return res.status(response.status).json({ 
        message: 'Failed to check subscription status' 
      })
    }

    const isSubscriber = response.data.data && response.data.data.length > 0
    const tier = isSubscriber ? response.data.data[0].tier : null

    // Update user in database
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        isSubscriber,
        subscriptionTier: tier,
      }
    })

    return res.status(200).json({ 
      isSubscriber,
      subscriptionTier: tier,
      message: 'Subscription status updated'
    })
  } catch (error) {
    console.error('Error refreshing subscription status:', error)
    return res.status(500).json({ 
      message: 'Failed to refresh subscription status' 
    })
  }
}