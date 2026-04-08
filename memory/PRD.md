# Collisions by NZGCP - Product Requirements Document

## Brand Identity
- **Platform Name**: Collisions
- **Organization**: NZGCP (New Zealand Growth Capital Partners)
- **Primary Color**: #00A651 (NZGCP Green)
- **Background**: #0A1628 (Deep Navy)
- **Tagline**: "Achieving Greatness Through Collaboration"
- **Visual Elements**: Triangle motifs inspired by NZGCP branding

## Original Problem Statement
Build a CRM system for NZGCP, a government-backed startup fund investing directly from proof of concept through to Series A, and running a fund of funds for VC funds. The app should help users collate quick updates via voice, email, or typed entry. Find commonalities across startups and suggest network connections. Make it very user-friendly like talking to a friend.

## User Personas
1. **Fund Manager (Admin)** - Full access, can adjust settings like auto-delete periods
2. **Team Member** - Manage portfolio, add updates, use chatbot, manage meetings

## Core Requirements (Static)
- Voice updates with AI transcription (OpenAI Whisper)
- AI-powered update summarization (GPT-5.2)
- Entity management (Startups, Funds, Projects, People)
- Network mapping and connection suggestions
- Google SSO authentication
- Meeting transcription with review workflow
- Chatbot for natural language portfolio exploration
- Contact tiering for prioritization

## What's Been Implemented (09 Apr 2026)

### Backend (FastAPI + MongoDB)
- User authentication via Emergent Google OAuth
- Entity CRUD with tiering (1-5), status, roles, tags
- Updates with AI summarization
- Connections between entities
- Voice transcription (Whisper)
- **Chatbot** - AI-powered Q&A about portfolio
- **Meetings** - Create, record, transcribe, summarize, approve workflow
- **Reminders** - Follow-up reminders with priority levels
- **Tags** - Full tag management with categories and colors
- **Settings** - Admin settings for auto-delete (configurable days)
- AI matching suggestions
- Portfolio scan for insights
- **Deals/Investments** - Full CRUD for tracking investment deals between funds and startups
- **Weekly Digest** - Email digest subscription and sending via Resend API
- **News Scanning** - AI-powered news alerts for portfolio companies
- **Deal Pipeline (Kanban)** - Drag-drop deals through 9 stages with move endpoint
- **Deal Analytics** - Pipeline distribution, monthly trends, fund performance metrics
- **AI Global Search** - Natural language search across all CRM data (POST /api/search/ai)
- **Tear Sheet** - Comprehensive entity view with key metrics, relationships, and AI strategy review
- **Deal Scoring** - Rate deals on 6 dimensions (Founders, Product, Traction, Moat, ESG, Market) with history
- **Document Management** - Add notes, transcripts, emails, links to entities
- **Market Deals** - Track deals in the market for competitive intelligence and investor activity analysis
- **Competitive Benchmarking** - Deal velocity and conversion rates vs industry benchmarks (GET /api/benchmarking/performance)
- **Graduation Rates** - Portfolio company stage progression tracking (GET /api/graduation/rates, POST /api/graduation/record)
- **Scheduled Reports** - GPT-powered report generation with 6 templates and Resend email delivery (GET/POST /api/reports/*)
- **Audit Log** - Comprehensive tracking of all CRM changes (GET /api/audit-logs, /stats, /export) for moderator review
- **Investment Rounds** - Manual input of funding round details (amounts, valuations, equity %, board seats)
- **Company Metrics** - Track revenue, ARR, MRR, burn rate, runway, team size, valuations over time

### Frontend (React + Tailwind + Shadcn)
- Landing page with hero section
- Login page with Google SSO
- Dashboard with stats, activity, suggestions, reminders
- Entity pages (Startups, Funds, Projects, People)
- **Chatbot modal** - Voice/text interface to explore CRM
- **Meetings page** - Record, upload, transcribe, review, approve
- **Tag Manager** - Create/edit/delete tags with colors
- **Reminders sidebar** - Quick access to follow-ups
- Network map visualization
- AI Insights page with smart matching and portfolio scanner
- Tier indicators on entity cards
- Bulk tagging functionality
- Filtering and sorting on all entity lists
- **Deals Page** - Track investments with fund/startup connections, amounts, and stages
- **Deal Pipeline Board** - Kanban-style drag-drop between 9 stages
- **Deal Analytics Dashboard** - Charts showing pipeline, trends, fund performance
- **Global Search** - ⌘K shortcut to search anything with AI-powered results
- **Tear Sheet Tab** - Key metrics, relationship strength, investment thesis, AI strategy review
- **Deal Scoring Page** - Score sliders (1-10), history chart, assessment notes
- **Market Deals Page** - Track market deals, top investors chart, filter by stage
- **Benchmarking Page** - /benchmarking with velocity charts, conversion rate comparisons vs industry benchmarks
- **Scheduled Reports Page** - /reports with report templates, scheduled reports list, create modal with GPT generation
- **Audit Log Page** - /audit-log with filtering (type, action, date), stats cards, JSON export for compliance
- **Entity Edit Modal** - Edit entity details, add investment rounds, track company metrics (accessible from entity detail dropdown)

### Integrations
- OpenAI GPT-5.2 for text analysis and chatbot
- OpenAI Whisper for voice transcription
- Emergent Google OAuth for authentication
- **Resend** - For sending weekly digest emails

## Key Features

### 1. Chatbot
- Natural language interface to explore portfolio
- Voice or text input
- Returns relevant entities and suggested actions
- Accessible via floating button

### 2. Meeting Transcription Workflow
1. Create meeting record (with optional recording)
2. Upload audio or record directly
3. Transcribe via Whisper
4. Generate AI summary
5. Review and edit summary
6. Approve - transcription is deleted, summary retained
7. Auto-delete transcriptions after configurable days (default 7)

### 3. Contact Tiering
- Tier 1-5 (1 = Critical, 5 = Minimal)
- Visual indicators on cards
- Sortable/filterable by tier

### 4. Tag Management
- Categories: stage, sector, location, status, priority, role, expertise, relationship
- Custom colors
- Bulk tagging across multiple entities

## Prioritized Backlog

### P0 - Critical (Complete)
- [x] Authentication flow
- [x] Entity CRUD with tiering
- [x] Voice transcription
- [x] AI summarization
- [x] Network visualization
- [x] Chatbot
- [x] Meeting transcription workflow
- [x] Tag management
- [x] Reminders
- [x] Deals/Investments tracking
- [x] Weekly Digest emails (Resend)
- [x] News Scanning for portfolio
- [x] **Deal Pipeline Kanban Board** - Drag-drop deals through 9 stages
- [x] **Deal Analytics Dashboard** - Investment trends, pipeline distribution, fund performance
- [x] **AI Global Search** - ⌘K to search anything with natural language
- [x] **Tear Sheets** - Key metrics, relationship owner/strength, current value, AI strategy review
- [x] **Deal Scoring** - 6 dimensions (Founders, Product, Traction, Moat, ESG, Market) with history tracking
- [x] **Company-Deal Linking** - View all deals on entity pages
- [x] **Market Deals Tracking** - Track deals in the market, analyze investor activity
- [x] **Competitive Benchmarking** - Deal velocity metrics (days per stage) and conversion rates vs industry benchmarks
- [x] **Graduation Rates Tracking** - Track portfolio company progression (seed→series_a→series_b) with avg time to graduate
- [x] **Scheduled GPT Reports** - 6 report templates (top_movers, new_deals, slow_deals, portfolio_summary, graduation_report, team_activity) with email delivery via Resend
- [x] **Audit Log** - Track all CRM changes with filtering, stats, and JSON export for compliance
- [x] **Investment Rounds** - Manual input of funding rounds (amount, valuations, equity %, board seats)
- [x] **Company Metrics** - Track revenue, ARR, MRR, burn rate, runway, team size over time
- [x] **Entity Edit Modal** - Edit entities with tabs for details, investment rounds, and company metrics

### P1 - High Priority (Next Phase)
- [ ] Microsoft Azure AD SSO
- [ ] Email integration (Outlook) for auto-importing updates
- [ ] Companies Office NZ API integration
- [ ] Push notifications for reminders
- [ ] File uploads for documents (beyond notes/links)

### P2 - Medium Priority
- [ ] Advanced network graph (force-directed)
- [ ] Reporting and analytics dashboard
- [ ] Custom fields for entities
- [ ] Bulk import/export

### P3 - Lower Priority
- [ ] LinkedIn integration
- [ ] Calendar integration
- [ ] Document attachments
- [ ] Real-time collaboration

### 5. Deal Pipeline (Kanban)
- 9 Pipeline Stages: Watchlist → Screening → Ready for Screening → In DD → Ready for IC → IC Approved → In Completion → Post Completion → Lost
- Drag-and-drop deals between stages
- Priority indicators (low, medium, high, urgent)
- Filter by stage
- Team member avatars on deal cards

### 6. Deal Analytics Dashboard
- Overview stats: Total deals, active pipeline, completed, lost
- Pipeline value and total invested metrics
- Charts: Pipeline distribution, monthly trend, investment stages
- Pie chart: Deal types breakdown
- Fund performance table

## Admin Settings
- `auto_delete_days`: Number of days before transcription auto-delete (default: 7)
- `auto_delete_enabled`: Toggle auto-delete on/off

## Next Tasks
1. Add entity edit functionality
2. Implement Microsoft SSO
3. Add Outlook email integration
4. Integrate Companies Office NZ API
5. Add push/email notifications for reminders
