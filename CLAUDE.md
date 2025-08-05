# CLAUDE.md - AI Assistant Context

This document provides context and guidelines for AI assistants working on the JoePowers Subscriber Hub codebase.

## 🎯 Project Overview

This is a full-stack Next.js application that serves as a subscriber rewards platform for Twitch streamers. It combines content management, community engagement, and gaming analytics features with deep integrations into Twitch and Steam APIs.

## 🏗️ Architecture Decisions

### Technology Choices
- **Next.js 15 with App Router**: Using pages directory (not app directory) for stability
- **TypeScript**: Full type safety across the codebase
- **Tailwind CSS 4**: Utility-first styling with custom gradient themes
- **Prisma ORM**: Type-safe database access with PostgreSQL
- **NextAuth.js**: Flexible authentication with custom Twitch provider
- **Docker**: Containerized PostgreSQL for consistent development

### Key Design Patterns
1. **API Route Pattern**: All backend logic in `/pages/api/`
2. **Session-based Auth**: Database sessions for persistent login state
3. **Component Composition**: Reusable UI components with Tailwind
4. **Error Boundary Pattern**: Graceful error handling throughout
5. **Optimistic UI Updates**: Better UX for submissions and interactions

## 🔧 Development Guidelines

### Code Style
- Use functional components with TypeScript
- Prefer named exports for components
- Keep API routes focused and single-purpose
- Use Prisma for all database operations
- Handle errors gracefully with user-friendly messages

### File Organization
```
pages/
├── api/          # Backend logic only
├── steam/        # Steam-related pages
└── *.tsx         # Main application pages

components/       # Reusable UI components (if created)
lib/             # Utilities and helpers
prisma/          # Database schema and migrations
```

### Common Tasks

#### Adding a New Feature
1. Start with the database schema if needed
2. Create API routes for backend logic
3. Build the UI components
4. Add proper TypeScript types
5. Test error cases and edge conditions

#### Working with Steam API
- Always check profile visibility before fetching
- Cache responses when possible to avoid rate limits
- Handle private profiles gracefully
- Use batch requests for multiple users

#### Database Changes
1. Modify `prisma/schema.prisma`
2. Run `npm run db:migrate` to create migration
3. Update seed data if needed
4. Test rollback scenarios

## 🚨 Important Patterns

### Authentication Flow
```typescript
// Always check session in API routes
const session = await getServerSession(req, res, authOptions)
if (!session) {
  return res.status(401).json({ message: 'Unauthorized' })
}
```

### Error Handling
```typescript
try {
  // Operation
} catch (error: any) {
  console.error('Descriptive error:', error)
  res.status(500).json({ 
    message: 'User-friendly error message' 
  })
}
```

### Prisma Best Practices
```typescript
// Use the singleton instance
import { prisma } from '@/lib/prisma'

// Always use try-catch with Prisma
try {
  const result = await prisma.model.create({
    data: { /* ... */ }
  })
} catch (error) {
  // Handle Prisma errors specifically
}
```

## 🎮 Steam Integration Notes

### Key Features
1. **Library Analytics**: Complex statistics calculation
2. **Friend Comparison**: Sorting by owners, then average playtime
3. **Game Recommendations**: Filter multiplayer games with low playtime
4. **Profile Integration**: Handle various privacy settings

### API Endpoints
- `/api/steam/profile`: Fetches and caches Steam profile data
- `/api/steam/library`: Analyzes game library with statistics
- `/api/steam/friends`: Gets friend list for comparison
- `/api/steam/compare`: Complex multi-user library comparison

### Performance Considerations
- Steam API has 100k daily call limit
- Cache game metadata to reduce API calls
- Use parallel requests when fetching multiple profiles
- Consider implementing Redis for production caching

## 🔐 Security Considerations

1. **Environment Variables**: Never commit secrets
2. **API Protection**: All routes require authentication
3. **Input Validation**: Sanitize all user inputs
4. **Rate Limiting**: Consider implementing for production
5. **CORS**: Currently allowing same-origin only

## 📝 Testing Approach

### Manual Testing Checklist
- [ ] Login flow with Twitch
- [ ] Subscription verification
- [ ] Content submission workflow
- [ ] Admin moderation features
- [ ] Steam account linking
- [ ] Friend comparison with edge cases
- [ ] Error states and loading states

### Common Edge Cases
- User with no Steam games
- Private Steam profiles
- Expired Twitch subscriptions
- Large friend lists (>100)
- Network timeouts
- Invalid Steam IDs

## 🚀 Deployment Considerations

### Environment Setup
- Set all required environment variables
- Configure PostgreSQL with proper credentials
- Set up SSL for production
- Configure proper NEXTAUTH_URL
- Set up backup strategy for database

### Performance Optimization
- Enable Next.js production optimizations
- Implement caching strategy for Steam API
- Consider CDN for static assets
- Database indexing for large datasets
- Monitor API rate limits

## 🐛 Known Issues & Workarounds

1. **Steam API Timeout**: Implement retry logic with exponential backoff
2. **Large Game Libraries**: Paginate results for users with >1000 games
3. **Session Expiry**: Implement refresh logic for long-running sessions
4. **Database Connections**: Use connection pooling in production

## 💡 Future Enhancement Ideas

1. **WebSocket Integration**: Real-time updates for submissions
2. **Discord Bot**: Automated notifications for new content
3. **Analytics Dashboard**: Stream performance metrics
4. **Mobile App**: React Native companion app
5. **Webhook System**: Third-party integrations

## 🔍 Debugging Tips

### Common Issues
```bash
# Check database connection
npm run db:studio

# Verify environment variables
node -e "console.log(process.env.TWITCH_CLIENT_ID)"

# Test API endpoints
curl http://localhost:3000/api/check-subscription

# Check Docker logs
docker-compose logs -f postgres
```

### Useful Queries
```sql
-- Find admin users
SELECT * FROM "User" WHERE "isAdmin" = true;

-- Check recent submissions
SELECT * FROM "Submission" ORDER BY "createdAt" DESC LIMIT 10;

-- Debug session issues
SELECT * FROM "Session" WHERE "userId" = 'user-id';
```

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Twitch API Reference](https://dev.twitch.tv/docs/api)
- [Steam Web API](https://steamcommunity.com/dev)
- [NextAuth.js Guide](https://next-auth.js.org)

## ⚡ Quick Commands

```bash
# Development
npm run dev           # Start dev server
npm run db:studio     # Open database GUI
npm run lint          # Check code quality

# Database
npm run db:migrate    # Run migrations
npm run db:reset      # Full reset
npm run db:seed       # Add test data

# Production
npm run build         # Create production build
npm start            # Run production server
```

Remember: This is a living document. Update it as the codebase evolves!