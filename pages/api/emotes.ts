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
    const emoteResponse = await axios.get(
      `https://api.twitch.tv/helix/chat/emotes`,
      {
        headers: {
          'Authorization': `Bearer ${session.accessToken}`,
          'Client-Id': process.env.TWITCH_CLIENT_ID!,
        },
        params: {
          broadcaster_id: '103902342', // joepowers twitch ID
        }
      }
    )

    const emotes = emoteResponse.data.data.map((emote: { id: string; name: string; images: Record<string, string>; tier: string; emote_type: string; emote_set_id: string; format: string[] }) => ({
      id: emote.id,
      name: emote.name,
      images: emote.images,
      tier: emote.tier,
      emote_type: emote.emote_type,
      emote_set_id: emote.emote_set_id
    }))
    
    res.status(200).json({ emotes })
  } catch (error) {
    console.error('Error fetching emotes:', error)
    res.status(500).json({ message: 'Error fetching emotes' })
  }
}