import NextAuth from "next-auth";
import type { NextAuthOptions } from "next-auth";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "../../../lib/prisma";
import axios from "axios";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    {
      id: "twitch",
      name: "Twitch",
      type: "oauth",
      clientId: process.env.TWITCH_CLIENT_ID!,
      clientSecret: process.env.TWITCH_CLIENT_SECRET!,
      authorization: {
        url: "https://id.twitch.tv/oauth2/authorize",
        params: {
          scope: "user:read:email user:read:subscriptions",
          response_type: "code",
        },
      },
      token: {
        url: "https://id.twitch.tv/oauth2/token",
        async request(context) {
          const { provider, params } = context;
          const redirectUri = `${process.env.NEXTAUTH_URL}/api/auth/callback/${provider.id}`;

          const response = await fetch("https://id.twitch.tv/oauth2/token", {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              client_id: provider.clientId!,
              client_secret: provider.clientSecret!,
              code: params.code!,
              grant_type: "authorization_code",
              redirect_uri: redirectUri,
            }),
          });

          const tokens = await response.json();

          if (!response.ok) {
            throw new Error(
              `Token request failed: ${response.status} ${
                tokens.message || tokens.error
              }`
            );
          }

          return { tokens };
        },
      },
      userinfo: {
        url: "https://api.twitch.tv/helix/users",
        async request({ tokens, provider }) {
          const response = await fetch("https://api.twitch.tv/helix/users", {
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
              "Client-Id": provider.clientId!,
            },
          });
          return await response.json();
        },
      },
      profile(profile: {
        data: Array<{
          id: string;
          display_name: string;
          email: string;
          profile_image_url: string;
        }>;
      }) {
        return {
          id: profile.data[0].id,
          name: profile.data[0].display_name,
          email: profile.data[0].email,
          image: profile.data[0].profile_image_url,
          twitchId: profile.data[0].id,
          steamId: null,
          isSubscriber: false,
          subscriptionTier: null,
          isAdmin: false,
        };
      },
    },
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        token.accessToken = account.access_token as string;
        const twitchProfile = profile as { data?: Array<{ id: string }> };
        token.twitchId = twitchProfile.data?.[0]?.id as string;
      }
      return token;
    },
    async session({ session, user }) {
      if (session.user && user) {
        const extendedUser = user as typeof user & {
          twitchId?: string | null;
          steamId?: string | null;
          isSubscriber?: boolean;
          isAdmin?: boolean;
        };

        const extendedSession = session as typeof session & {
          user: typeof session.user & {
            id: string;
            twitchId: string | null;
            steamId: string | null;
            isSubscriber: boolean;
            isAdmin: boolean;
            subscriptionTier: string | null;
          };
          accessToken?: string;
        };

        extendedSession.user.id = user.id;
        extendedSession.user.twitchId = extendedUser.twitchId || null;
        extendedSession.user.steamId = extendedUser.steamId || null;
        extendedSession.user.isSubscriber = extendedUser.isSubscriber || false;
        extendedSession.user.isAdmin = extendedUser.isAdmin || false;

        // Get Twitch account to access tokens and update user data
        try {
          const twitchAccount = await prisma.account.findFirst({
            where: {
              userId: user.id,
              provider: "twitch",
            },
          });

          if (twitchAccount?.access_token) {
            extendedSession.accessToken = twitchAccount.access_token;

            // Update user with Twitch ID if not set
            if (twitchAccount.providerAccountId && !extendedUser.twitchId) {
              await prisma.user.update({
                where: { id: user.id },
                data: {
                  twitchId: twitchAccount.providerAccountId,
                },
              });
              extendedSession.user.twitchId = twitchAccount.providerAccountId;
            }

            // Skip subscription check if we already have the status from the database
            const shouldCheckSubscription =
              extendedUser.isSubscriber === undefined ||
              extendedUser.isSubscriber === null;

            // Only check subscription status if needed and we have a valid token
            const twitchId =
              extendedSession.user.twitchId || twitchAccount.providerAccountId;
            if (
              twitchId &&
              shouldCheckSubscription &&
              twitchAccount.access_token
            ) {
              try {
                const response = await axios.get(
                  `https://api.twitch.tv/helix/subscriptions/user`,
                  {
                    headers: {
                      Authorization: `Bearer ${twitchAccount.access_token}`,
                      "Client-Id": process.env.TWITCH_CLIENT_ID!,
                    },
                    params: {
                      broadcaster_id: process.env.TWITCH_CHANNEL_ID,
                      user_id: twitchId,
                    },
                    validateStatus: status => status < 500, // Don't throw for 4xx errors
                  }
                );

                // Only update if we got a valid response
                if (response.status === 200) {
                  const isSubscriber =
                    response.data.data && response.data.data.length > 0;
                  const tier = isSubscriber ? response.data.data[0].tier : null;

                  // Update user in database
                  await prisma.user.update({
                    where: { id: user.id },
                    data: {
                      isSubscriber,
                      subscriptionTier: tier,
                    },
                  });

                  extendedSession.user.isSubscriber = isSubscriber;
                  extendedSession.user.subscriptionTier = tier;
                } else if (response.status === 401) {
                  // Token expired or invalid - don't update subscription status
                  console.log(
                    "Twitch token expired or invalid, skipping subscription check"
                  );
                }
              } catch (error) {
                // Log error but don't fail the session
                console.error("Error checking subscription status:", error);
              }
            }
          }
        } catch (error) {
          console.error("Error in session callback:", error);
        }
      }
      return session as typeof session;
    },
  },
  pages: {
    signIn: "/login",
  },
};

export default NextAuth(authOptions);
