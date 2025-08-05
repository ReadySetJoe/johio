import type { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { prisma } from '../../../lib/prisma'
import axios from 'axios'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.redirect('/login')
  }

  const { query } = req

  // Verify Steam OpenID response
  if (query['openid.mode'] === 'id_res') {
    try {
      // Verify the response with Steam
      const verificationParams = new URLSearchParams()
      Object.entries(query).forEach(([key, value]) => {
        verificationParams.append(key, value as string)
      })
      verificationParams.set('openid.mode', 'check_authentication')

      const verificationResponse = await axios.post(
        'https://steamcommunity.com/openid/login',
        verificationParams.toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      )

      if (verificationResponse.data.includes('is_valid:true')) {
        // Extract Steam ID from the claimed_id
        const claimedId = query['openid.claimed_id'] as string
        const steamIdMatch = claimedId.match(/https:\/\/steamcommunity\.com\/openid\/id\/(\d+)/)
        
        if (steamIdMatch) {
          const steamId = steamIdMatch[1]
          
          // Store Steam ID in the user's account
          await prisma.user.update({
            where: { id: session.user.id },
            data: {
              steamId: steamId,
            }
          })

          // Redirect back to Steam utilities page
          return res.redirect('/steam?connected=true')
        }
      }
    } catch (error) {
      console.error('Error verifying Steam login:', error)
    }
  }

  // If we get here, something went wrong
  res.redirect('/steam?error=auth_failed')
}