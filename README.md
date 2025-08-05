# JoePowers Subscriber Hub

A Next.js application for Twitch subscribers to access exclusive content, submit questions/topics for stream, and download channel resources.

## Features

- **Twitch OAuth Authentication** - Secure login with Twitch
- **Subscriber Verification** - Automatic verification of subscription status
- **Content Submission** - Submit questions, topics, media links for stream
- **Admin Dashboard** - Manage and moderate submitted content
- **Emote Downloads** - Download high-quality channel emotes
- **Clips Archive** - Browse recent stream highlights
- **Discord Integration** - Quick access to subscriber Discord

## Prerequisites

- Node.js 18+ 
- Docker and Docker Compose
- A Twitch application (for OAuth)

## Quick Start

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd johio
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your Twitch app credentials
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
   - Database Admin (pgAdmin): http://localhost:5050
     - Email: admin@johio.local
     - Password: admin

## Database Management

### Start/Stop Database
```bash
# Start PostgreSQL container
npm run db:up

# Stop all containers
npm run db:down

# Reset database (deletes all data)
npm run db:reset
```

### Migrations and Schema
```bash
# Run migrations
npm run db:migrate

# Generate Prisma client
npm run db:generate

# Seed database with example data
npm run db:seed

# Open Prisma Studio (database GUI)
npm run db:studio
```

## Environment Variables

Create a `.env.local` file with the following variables:

```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here

TWITCH_CHANNEL_ID=your-twitch-channel-id
TWITCH_CLIENT_ID=your-twitch-client-id
TWITCH_CLIENT_SECRET=your-twitch-client-secret

DATABASE_URL="postgresql://johio_user:johio_password@localhost:5432/johio?schema=public"
```

### Getting Twitch Credentials

1. Go to [Twitch Developer Console](https://dev.twitch.tv/console)
2. Create a new application
3. Set OAuth Redirect URLs to: `http://localhost:3000/api/auth/callback/twitch`
4. Copy the Client ID and generate a Client Secret
5. Your Channel ID can be found at [Twitch ID Lookup](https://www.streamweasels.com/twitch-tools/username-to-user-id-converter/)

## Setting Up Admin Access

1. Log in through the application with your Twitch account
2. Connect to your PostgreSQL database
3. Update your user record:
   ```sql
   UPDATE "User" SET "isAdmin" = true WHERE "twitchId" = 'your-twitch-id';
   ```

## Docker Services

The `docker-compose.yml` includes:

- **PostgreSQL 15** - Main database
- **pgAdmin 4** - Database administration interface

### Docker Commands
```bash
# Start all services
docker-compose up -d

# Start only database
docker-compose up -d postgres

# View logs
docker-compose logs postgres

# Stop all services
docker-compose down

# Remove all data volumes
docker-compose down -v
```

## Project Structure

```
├── pages/
│   ├── api/           # API routes
│   ├── admin.tsx      # Admin dashboard
│   ├── login.tsx      # Login page
│   ├── rewards.tsx    # Main subscriber hub
│   ├── submit.tsx     # Content submission form
│   └── my-submissions.tsx # User's submission history
├── prisma/
│   ├── schema.prisma  # Database schema
│   └── seed.ts        # Database seeding
├── lib/
│   └── prisma.ts      # Prisma client
├── docker/
│   └── init/          # Database initialization scripts
└── docker-compose.yml # Docker services
```

## API Endpoints

- `POST /api/submissions` - Create new submission
- `GET /api/submissions` - List submissions (with filtering)
- `PUT /api/submissions/[id]` - Update submission (admin only)
- `DELETE /api/submissions/[id]` - Delete submission
- `GET /api/check-subscription` - Check user subscription status
- `GET /api/emotes` - Get channel emotes
- `GET /api/clips` - Get recent clips

## Development

```bash
# Start development with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linting
npm run lint
```

## Troubleshooting

### Database Connection Issues
- Ensure Docker is running
- Check if port 5432 is available
- Verify DATABASE_URL in .env.local

### Twitch Authentication Issues
- Verify Twitch app credentials
- Check OAuth redirect URL matches exactly
- Ensure NEXTAUTH_SECRET is set

### Permission Issues
- Make sure your user has admin privileges in the database
- Check if subscription verification is working

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request
