# Nexus Fund CRM - Product Requirements Document

## Original Problem Statement
Build a CRM system for a government-backed startup fund investing directly from proof of concept through to Series A, and running a fund of funds for VC funds. They also build investor capability. The app should help users collate quick updates via voice, email, or typed entry. Find commonalities across startups and suggest network connections. Make it very user-friendly like talking to a friend.

## User Personas
1. **Fund Manager (Admin)** - Full access to all entities, updates, and analytics
2. **Team Member** - Manage portfolio, add updates, view network
3. **External Partner** (Future) - Limited access to assigned entities

## Core Requirements (Static)
- Voice updates with AI transcription (OpenAI Whisper)
- AI-powered update summarization (GPT-5.2)
- Entity management (Startups, Funds, People)
- Network mapping and connection suggestions
- Google SSO authentication
- Dark mode UI with teal/indigo accent colors

## What's Been Implemented (22 Mar 2026)

### Backend (FastAPI + MongoDB)
- User authentication via Emergent Google OAuth
- Session management with secure httpOnly cookies
- Entity CRUD operations (create, read, update, delete)
- Update management with AI summarization
- Connection management between entities
- Voice transcription endpoint (Whisper)
- AI analysis endpoints (summarize, insights, patterns)
- Network suggestion algorithm
- Dashboard statistics API
- Global search functionality

### Frontend (React + Tailwind + Shadcn)
- Landing page with hero section
- Login page with Google SSO
- Dashboard with stats, activity feed, and AI suggestions
- Entity list pages (Startups, Funds, People)
- Entity detail pages with updates timeline
- Voice update modal with recording
- Network map visualization
- Responsive sidebar navigation
- Dark theme with glassmorphism effects

### Integrations
- OpenAI GPT-5.2 for text analysis (via Emergent LLM Key)
- OpenAI Whisper for voice transcription (via Emergent LLM Key)
- Emergent Google OAuth for authentication

## Prioritized Backlog

### P0 - Critical (MVP Complete)
- [x] Authentication flow
- [x] Entity CRUD
- [x] Voice transcription
- [x] AI summarization
- [x] Network visualization

### P1 - High Priority (Next Phase)
- [ ] Microsoft Azure AD SSO
- [ ] Email integration (Outlook) for auto-importing updates
- [ ] Companies Office NZ API integration
- [ ] Bulk import/export of entities
- [ ] Advanced search with AI-powered filtering
- [ ] Email notifications for updates

### P2 - Medium Priority
- [ ] Mobile-responsive improvements
- [ ] More sophisticated network graph (force-directed)
- [ ] Reporting and analytics dashboard
- [ ] Custom fields for entities
- [ ] Tags management UI
- [ ] Activity timeline across all entities

### P3 - Lower Priority
- [ ] LinkedIn integration for contact matching
- [ ] Calendar integration
- [ ] Document attachment to entities
- [ ] Multi-tenant support
- [ ] API rate limiting and caching

## Next Tasks
1. Add Microsoft SSO support
2. Implement Outlook email integration
3. Add Companies Office NZ company lookup
4. Enhance search with AI-powered semantic search
5. Add edit functionality for entities
