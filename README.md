# JoePowers Subscriber Hub

A comprehensive Next.js application for Twitch subscribers featuring exclusive content access, Steam library integration, and community engagement tools.

## 🚀 Features

### Core Features
- **Twitch OAuth Authentication** - Secure login with automatic subscription verification
- **Multi-tier Subscription Support** - Handles Tier 1, 2, and 3 subscriptions
- **Content Submission System** - Submit questions, topics, media links, and suggestions
- **Admin Dashboard** - Full moderation and priority management capabilities
- **Emote Downloads** - High-quality channel emotes in multiple resolutions
- **Clips Archive** - Browse and view recent stream highlights
- **Discord Integration** - Quick access to subscriber Discord server

### Steam Integration Suite
- **Steam Account Linking** - Connect via Steam ID or Steam OpenID authentication
- **Library Analytics** - Comprehensive game statistics and playtime analysis
- **Friend Comparison** - Compare game libraries with up to 5 friends
- **Shared Games Discovery** - Find multiplayer games owned by multiple users
- **Game Recommendations** - AI-powered suggestions for group gaming sessions
- **Profile Integration** - Display Steam status, avatar, and recent activity

## 🛠️ Tech Stack

- **Frontend**: Next.js 15.4.5, React 19, TypeScript, Tailwind CSS 4
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: PostgreSQL 15 with Docker
- **Authentication**: NextAuth.js with custom Twitch provider
- **External APIs**: Twitch Helix API, Steam Web API
- **DevOps**: Docker Compose, pgAdmin

## 📋 Prerequisites

- Node.js 18+
- Docker and Docker Compose
- Twitch application credentials
- Steam API key

## 🚀 Quick Start

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd johio
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` with your credentials:
   ```env
   # NextAuth Configuration
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your-secret-key-here
   
   # Twitch API
   TWITCH_CHANNEL_ID=your-twitch-channel-id
   TWITCH_CLIENT_ID=your-twitch-client-id
   TWITCH_CLIENT_SECRET=your-twitch-client-secret
   
   # Steam API
   STEAM_API_KEY=your-steam-api-key
   
   # Database
   DATABASE_URL="postgresql://johio_user:johio_password@localhost:5432/johio?schema=public"
   ```

3. **Start the database and run migrations:**
   ```bash
   npm run setup
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Access the application:**
   - App: http://localhost:3000
   - Database Admin: http://localhost:5050
     - Email: admin@johio.local
     - Password: admin

## 🗄️ Database Management

### Essential Commands
```bash
# Start/Stop Database
npm run db:up      # Start PostgreSQL container
npm run db:down    # Stop all containers
npm run db:reset   # Reset database (deletes all data)

# Migrations and Schema
npm run db:migrate   # Run migrations
npm run db:generate  # Generate Prisma client
npm run db:seed      # Seed with example data
npm run db:studio    # Open Prisma Studio GUI
```

## 🔑 Getting API Credentials

### Twitch Setup
1. Visit [Twitch Developer Console](https://dev.twitch.tv/console)
2. Create a new application
3. Add OAuth Redirect URL: `http://localhost:3000/api/auth/callback/twitch`
4. Copy Client ID and generate Client Secret
5. Find your Channel ID at [Twitch ID Lookup](https://www.streamweasels.com/twitch-tools/username-to-user-id-converter/)

### Steam API Key
1. Visit [Steam Web API Key](https://steamcommunity.com/dev/apikey)
2. Register your domain (use localhost for development)
3. Copy your API key

## 👤 Admin Access Setup

1. Log in with your Twitch account
2. Connect to PostgreSQL (via pgAdmin or CLI)
3. Grant admin privileges:
   ```sql
   UPDATE "User" SET "isAdmin" = true WHERE "twitchId" = 'your-twitch-id';
   ```

## 📁 Project Structure

```
johio/
├── pages/
│   ├── api/               # API routes
│   │   ├── auth/          # NextAuth endpoints
│   │   ├── steam/         # Steam integration APIs
│   │   └── submissions/   # Content submission APIs
│   ├── admin.tsx          # Admin dashboard
│   ├── login.tsx          # Login page
│   ├── rewards.tsx        # Main subscriber hub
│   ├── submit.tsx         # Content submission
│   ├── my-submissions.tsx # User submission history
│   └── steam/             # Steam features
│       ├── index.tsx      # Steam utilities hub
│       ├── library.tsx    # Library analytics
│       └── friends.tsx    # Friend comparison
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts            # Database seeding
├── lib/
│   └── prisma.ts          # Prisma client singleton
├── docker/
│   └── init/              # DB initialization scripts
└── docker-compose.yml     # Docker services config
```

## 🔌 API Endpoints

### Submissions
- `POST /api/submissions` - Create submission (requires auth)
- `GET /api/submissions` - List submissions with filtering
- `PUT /api/submissions/[id]` - Update submission (admin only)
- `DELETE /api/submissions/[id]` - Delete submission

### Twitch Integration
- `GET /api/check-subscription` - Verify subscription status
- `GET /api/emotes` - Get channel emotes
- `GET /api/clips` - Get recent clips

### Steam Integration
- `GET /api/steam/profile` - Get Steam profile data
- `GET /api/steam/library` - Get game library stats
- `GET /api/steam/friends` - Get friends list
- `POST /api/steam/compare` - Compare game libraries

## 🧪 Development

```bash
# Development server with hot reload
npm run dev

# Production build
npm run build
npm start

# Code quality
npm run lint
npm run typecheck   # If configured
```

## 🐛 Troubleshooting

### Database Connection Issues
- Ensure Docker is running: `docker ps`
- Check port 5432 availability: `lsof -i :5432`
- Verify DATABASE_URL matches docker-compose.yml credentials

### Twitch Authentication Failures
- Verify OAuth redirect URL matches exactly
- Check NEXTAUTH_SECRET is set and consistent
- Ensure Twitch app is not in test mode if expecting non-test users

### Steam API Issues
- Verify Steam API key is valid and active
- Check if target Steam profiles are public
- Monitor API rate limits (100,000 calls/day)

### Permission Errors
- Confirm admin status in database
- Check subscription verification endpoint
- Verify session is properly maintained

## 📊 Performance Tips

- Use `npm run db:studio` to optimize slow queries
- Enable Steam API response caching for better performance
- Consider implementing Redis for session storage at scale
- Use CDN for static assets in production

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is private and proprietary. All rights reserved.

## 🆘 Support

- Report issues on GitHub
- Join the Discord server for community help
- Check CLAUDE.md for AI assistant context