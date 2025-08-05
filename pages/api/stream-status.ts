import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from './auth/[...nextauth]'
import axios from 'axios'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  const session = await getServerSession(req, res, authOptions)
  
  if (!session || !session.accessToken) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  try {
    const streamResponse = await axios.get(
      `https://api.twitch.tv/helix/streams`,
      {
        headers: {
          'Authorization': `Bearer ${session.accessToken}`,
          'Client-Id': process.env.TWITCH_CLIENT_ID!,
        },
        params: {
          user_id: '103902342', // joepowers twitch ID
        }
      }
    )

    const isLive = streamResponse.data.data && streamResponse.data.data.length > 0
    const streamData = isLive ? streamResponse.data.data[0] : null
    
    res.status(200).json({ 
      isLive,
      streamData: streamData ? {
        title: streamData.title,
        game_name: streamData.game_name,
        viewer_count: streamData.viewer_count,
        started_at: streamData.started_at,
        thumbnail_url: streamData.thumbnail_url
      } : null
    })
  } catch (error) {
    console.error('Error checking stream status:', error)
    res.status(500).json({ message: 'Error checking stream status' })
  }
}