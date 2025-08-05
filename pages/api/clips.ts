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
    const clipsResponse = await axios.get(
      `https://api.twitch.tv/helix/clips`,
      {
        headers: {
          'Authorization': `Bearer ${session.accessToken}`,
          'Client-Id': process.env.TWITCH_CLIENT_ID!,
        },
        params: {
          broadcaster_id: '103902342', // joepowers twitch ID
          first: 20,
          is_featured: false
        }
      }
    )

    const clips = clipsResponse.data.data.map((clip: { id: string; url: string; embed_url: string; title: string; view_count: number; created_at: string; thumbnail_url: string; duration: number; creator_name: string }) => ({
      id: clip.id,
      url: clip.url,
      embed_url: clip.embed_url,
      broadcaster_id: clip.broadcaster_id,
      broadcaster_name: clip.broadcaster_name,
      creator_id: clip.creator_id,
      creator_name: clip.creator_name,
      video_id: clip.video_id,
      game_id: clip.game_id,
      language: clip.language,
      title: clip.title,
      view_count: clip.view_count,
      created_at: clip.created_at,
      thumbnail_url: clip.thumbnail_url,
      duration: clip.duration,
      vod_offset: clip.vod_offset
    }))
    
    res.status(200).json({ clips })
  } catch (error) {
    console.error('Error fetching clips:', error)
    res.status(500).json({ message: 'Error fetching clips' })
  }
}