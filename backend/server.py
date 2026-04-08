from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Request, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import httpx
import aiofiles
import tempfile
import asyncio
import resend

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend setup
resend.api_key = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============== MODELS ==============

class UserBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    email: str
    name: str
    picture: Optional[str] = None
    role: str = "team_member"  # admin, team_member

class User(UserBase):
    user_id: str
    created_at: datetime

class EntityBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    entity_type: str  # startup, fund, investor, expert, director, adviser, stakeholder, individual, project
    description: Optional[str] = None
    tags: List[str] = []
    roles: List[str] = []  # For people: can be founder, director, investor, adviser, etc.
    tier: int = 3  # Priority tier: 1 (highest) to 5 (lowest)
    status: str = "active"  # active, inactive, archived, pipeline, idea
    metadata: Dict[str, Any] = {}
    connections: List[str] = []  # List of entity_ids this entity is connected to
    # Tear Sheet fields
    relationship_owner_id: Optional[str] = None  # entity_id of person who owns this relationship
    relationship_strength: int = 3  # 1-5 scale
    current_value: Optional[float] = None  # Current valuation/value
    total_invested: Optional[float] = None  # Total we've invested
    last_contact_date: Optional[datetime] = None
    investment_thesis: Optional[str] = None
    key_risks: Optional[str] = None
    next_steps: Optional[str] = None
    strategy_review: Optional[str] = None  # AI-generated review
    strategy_review_date: Optional[datetime] = None

class Entity(EntityBase):
    entity_id: str
    created_by: str
    created_at: datetime
    updated_at: datetime

class EntityCreate(EntityBase):
    pass

class EntityUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    roles: Optional[List[str]] = None
    tier: Optional[int] = None
    status: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None
    connections: Optional[List[str]] = None
    # Tear Sheet fields
    relationship_owner_id: Optional[str] = None
    relationship_strength: Optional[int] = None
    current_value: Optional[float] = None
    total_invested: Optional[float] = None
    investment_thesis: Optional[str] = None
    key_risks: Optional[str] = None
    next_steps: Optional[str] = None

# Tag management models
class TagBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    color: str = "#14B8A6"  # Default teal
    category: str = "general"  # stage, sector, location, status, priority, role, expertise, relationship

class Tag(TagBase):
    tag_id: str
    created_by: str
    created_at: datetime

class TagCreate(TagBase):
    pass

class TagUpdate(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None
    category: Optional[str] = None

class BulkTagRequest(BaseModel):
    entity_ids: List[str]
    tags_to_add: List[str] = []
    tags_to_remove: List[str] = []

# Reminder models
class ReminderBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    entity_id: str
    title: str
    description: Optional[str] = None
    due_date: datetime
    reminder_type: str = "follow_up"  # follow_up, meeting, deadline, check_in, review
    priority: str = "medium"  # low, medium, high, urgent
    is_completed: bool = False

class Reminder(ReminderBase):
    reminder_id: str
    created_by: str
    created_at: datetime
    completed_at: Optional[datetime] = None

class ReminderCreate(ReminderBase):
    pass

class ReminderUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    reminder_type: Optional[str] = None
    priority: Optional[str] = None
    is_completed: Optional[bool] = None

# AI Matching models
class MatchSuggestion(BaseModel):
    entity_a: Dict[str, Any]
    entity_b: Dict[str, Any]
    match_type: str  # person_to_project, person_to_startup, expertise_match, investor_fit
    reason: str
    confidence: float
    action_items: List[str] = []

# Meeting/Transcription models
class MeetingBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    description: Optional[str] = None
    entity_ids: List[str] = []  # Related entities
    meeting_type: str = "meeting"  # meeting, voice_memo, call
    
class Meeting(MeetingBase):
    meeting_id: str
    transcription: Optional[str] = None
    ai_summary: Optional[str] = None
    edited_summary: Optional[str] = None
    status: str = "draft"  # draft, reviewing, approved, archived
    auto_delete_date: Optional[datetime] = None
    created_by: str
    created_at: datetime
    updated_at: datetime

class MeetingCreate(MeetingBase):
    pass

class MeetingUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    entity_ids: Optional[List[str]] = None
    transcription: Optional[str] = None
    ai_summary: Optional[str] = None
    edited_summary: Optional[str] = None
    status: Optional[str] = None

# Chatbot models
class ChatMessage(BaseModel):
    message: str
    use_voice: bool = False

class ChatResponse(BaseModel):
    response: str
    entities_mentioned: List[Dict[str, Any]] = []
    suggested_actions: List[str] = []

# Admin Settings model
class AdminSettings(BaseModel):
    setting_id: str = "global_settings"
    auto_delete_days: int = 7  # Default 7 days for transcription deletion
    auto_delete_enabled: bool = True
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None

class AdminSettingsUpdate(BaseModel):
    auto_delete_days: Optional[int] = None
    auto_delete_enabled: Optional[bool] = None

# Deal/Investment models
# Pipeline stages for deal workflow
PIPELINE_STAGES = [
    "watchlist",        # Pre-screening / Watchlist
    "screening",        # Currently being screened
    "ready_for_screening",  # Ready for screening committee
    "in_dd",            # In Due Diligence
    "ready_for_ic",     # Ready for Investment Committee
    "ic_approved",      # IC Approved
    "in_completion",    # Deal in completion process
    "post_completion",  # Deal completed and in portfolio
    "lost"              # Lost / Declined
]

# Origination sources for deals
ORIGINATION_SOURCES = [
    "inbound",          # Came to us directly
    "referral_portfolio", # Referred by portfolio company
    "referral_investor",  # Referred by co-investor
    "referral_network",   # Personal network referral
    "event",             # Met at event/conference
    "accelerator",       # From accelerator program
    "cold_outreach",     # We reached out
    "fund_of_funds",     # Via fund of funds
    "other"
]

class DealBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    fund_id: str  # The fund making the investment
    startup_id: str  # The startup receiving investment
    deal_type: str = "investment"  # investment, follow_on, exit, write_off, potential
    stage: str = "seed"  # Investment stage: pre_seed, seed, series_a, series_b, etc.
    pipeline_stage: str = "watchlist"  # Pipeline workflow stage
    amount: Optional[float] = None
    currency: str = "NZD"
    equity_percentage: Optional[float] = None
    deal_date: Optional[datetime] = None
    status: str = "active"  # pipeline, active, closed, exited
    notes: Optional[str] = None
    team_members: List[str] = []  # entity_ids of people involved in the deal
    deal_lead_id: Optional[str] = None  # Primary person responsible for this deal
    origination_source: str = "inbound"  # Where did this deal come from
    referrer_name: Optional[str] = None  # Who referred (if referral)
    priority: str = "medium"  # low, medium, high, urgent
    # Deal Scoring fields (latest scores)
    founders_score: Optional[int] = None
    product_score: Optional[int] = None
    traction_score: Optional[int] = None
    moat_score: Optional[int] = None
    esg_score: Optional[int] = None
    market_score: Optional[int] = None
    total_score: Optional[float] = None

class Deal(DealBase):
    deal_id: str
    startup_name: Optional[str] = None
    fund_name: Optional[str] = None
    deal_lead_name: Optional[str] = None
    created_by: str
    created_at: datetime
    updated_at: datetime
    stage_history: List[Dict[str, Any]] = []  # Track stage transitions for velocity

class DealCreate(DealBase):
    pass

class DealUpdate(BaseModel):
    name: Optional[str] = None
    deal_type: Optional[str] = None
    stage: Optional[str] = None
    pipeline_stage: Optional[str] = None
    amount: Optional[float] = None
    equity_percentage: Optional[float] = None
    deal_date: Optional[datetime] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    team_members: Optional[List[str]] = None
    deal_lead_id: Optional[str] = None
    origination_source: Optional[str] = None
    referrer_name: Optional[str] = None
    priority: Optional[str] = None
    founders_score: Optional[int] = None
    product_score: Optional[int] = None
    traction_score: Optional[int] = None
    moat_score: Optional[int] = None
    esg_score: Optional[int] = None
    market_score: Optional[int] = None

# Weekly Digest models
class DigestSubscription(BaseModel):
    user_id: str
    email: str
    is_active: bool = True
    frequency: str = "weekly"  # daily, weekly
    last_sent: Optional[datetime] = None

class DigestRequest(BaseModel):
    email: EmailStr

# News Alert models
class NewsAlert(BaseModel):
    alert_id: str
    entity_id: str
    entity_name: str
    headline: str
    summary: str
    source: str
    url: Optional[str] = None
    relevance_score: float
    created_at: datetime
    is_read: bool = False

# ============== TEAR SHEET / DOCUMENT MODELS ==============

class DocumentBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    entity_id: str
    document_type: str  # file, note, transcript, email, link
    title: str
    content: Optional[str] = None  # For notes/transcripts/email content
    file_url: Optional[str] = None  # For uploaded files
    external_url: Optional[str] = None  # For external links

class Document(DocumentBase):
    document_id: str
    created_by: str
    created_at: datetime

class DocumentCreate(DocumentBase):
    pass

class TearSheetUpdate(BaseModel):
    """Update tear sheet fields on an entity"""
    relationship_owner_id: Optional[str] = None
    relationship_strength: Optional[int] = None  # 1-5
    current_value: Optional[float] = None
    investment_thesis: Optional[str] = None
    key_risks: Optional[str] = None
    next_steps: Optional[str] = None

# ============== DEAL SCORING MODELS ==============

class DealScoreBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    founders_score: int = 5  # 1-10
    product_score: int = 5
    traction_score: int = 5
    moat_score: int = 5
    esg_score: int = 5
    market_score: int = 5
    notes: Optional[str] = None

class DealScore(DealScoreBase):
    score_id: str
    deal_id: str
    total_score: float  # Calculated average
    created_by: str
    created_at: datetime

class DealScoreCreate(DealScoreBase):
    deal_id: str

# ============== BENCHMARKING & GRADUATION MODELS ==============

# Industry benchmarks (based on typical VC fund metrics)
INDUSTRY_BENCHMARKS = {
    "deal_velocity": {
        "watchlist_to_screening": 14,  # days
        "screening_to_dd": 21,
        "dd_to_ic": 45,
        "ic_to_completion": 30,
        "total_average": 90
    },
    "conversion_rates": {
        "watchlist_to_screening": 0.40,  # 40%
        "screening_to_dd": 0.30,
        "dd_to_ic": 0.50,
        "ic_to_completion": 0.80,
        "overall": 0.05  # 5% of initial deals close
    },
    "graduation_rates": {
        "seed_to_series_a": 0.20,  # 20% graduate
        "series_a_to_series_b": 0.35,
        "avg_time_to_graduation_months": 24
    }
}

class GraduationEvent(BaseModel):
    """Track when a company graduates to a new stage"""
    event_id: str
    entity_id: str
    entity_name: str
    from_stage: str
    to_stage: str
    event_date: datetime
    deal_id: Optional[str] = None
    notes: Optional[str] = None

class ScheduledReportBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    report_type: str  # top_movers, new_deals, slow_deals, portfolio_summary, custom
    schedule: str  # daily, weekly, monthly
    recipients: List[str] = []  # email addresses
    custom_prompt: Optional[str] = None  # Custom GPT prompt for report generation
    is_active: bool = True
    last_sent: Optional[datetime] = None
    next_send: Optional[datetime] = None

class ScheduledReport(ScheduledReportBase):
    report_id: str
    created_by: str
    created_at: datetime

class ScheduledReportCreate(ScheduledReportBase):
    pass

class ScheduledReportUpdate(BaseModel):
    name: Optional[str] = None
    report_type: Optional[str] = None
    schedule: Optional[str] = None
    recipients: Optional[List[str]] = None
    custom_prompt: Optional[str] = None
    is_active: Optional[bool] = None

# Report type templates
REPORT_TEMPLATES = {
    "top_movers": {
        "name": "Top Movers",
        "description": "Companies showing the most progress this week",
        "prompt": "Analyze the portfolio and identify the top performing companies this week. Look at: new updates, score changes, pipeline progression, and any notable achievements. Provide a brief summary for each top mover."
    },
    "new_deals": {
        "name": "New Deals",
        "description": "Deals entered in the pipeline recently",
        "prompt": "Summarize all new deals that entered the pipeline this week. Include: company name, stage, amount, deal lead, and key highlights from the investment thesis."
    },
    "slow_deals": {
        "name": "Slow Deals Alert",
        "description": "Deals that have been stalled in a stage",
        "prompt": "Identify deals that have been in the same pipeline stage for longer than the benchmark. Flag any deals that need attention and suggest next steps to move them forward."
    },
    "portfolio_summary": {
        "name": "Portfolio Summary",
        "description": "Weekly overview of portfolio performance",
        "prompt": "Provide a comprehensive weekly summary of the portfolio including: total value, MOIC, new investments, graduations, key updates from portfolio companies, and any concerns that need attention."
    },
    "graduation_report": {
        "name": "Graduation Report",
        "description": "Companies that have raised follow-on rounds",
        "prompt": "Report on companies that have graduated to new funding stages. Include comparison to industry benchmarks and highlight success stories."
    },
    "team_activity": {
        "name": "Team Activity",
        "description": "Summary of team member activities",
        "prompt": "Summarize team activity including: deals sourced, deals closed, updates logged, and meetings held. Highlight top performers and areas needing attention."
    }
}

# ============== MARKET DEALS MODELS ==============

class MarketDealBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    company_name: str
    investor_names: List[str] = []  # Can have multiple investors
    lead_investor: Optional[str] = None
    amount: Optional[float] = None
    currency: str = "NZD"
    stage: str = "seed"  # pre_seed, seed, series_a, series_b, series_c, etc.
    sector: Optional[str] = None
    location: Optional[str] = None
    deal_date: Optional[datetime] = None
    source: Optional[str] = None  # Where we learned about this deal
    notes: Optional[str] = None
    is_portfolio: bool = False  # Is this our deal or just market intel?

class MarketDeal(MarketDealBase):
    market_deal_id: str
    created_by: str
    created_at: datetime
    updated_at: datetime

class MarketDealCreate(MarketDealBase):
    pass

class MarketDealUpdate(BaseModel):
    company_name: Optional[str] = None
    investor_names: Optional[List[str]] = None
    lead_investor: Optional[str] = None
    amount: Optional[float] = None
    currency: Optional[str] = None
    stage: Optional[str] = None
    sector: Optional[str] = None
    location: Optional[str] = None
    deal_date: Optional[datetime] = None
    source: Optional[str] = None
    notes: Optional[str] = None
    is_portfolio: Optional[bool] = None

# ============== AUDIT LOG MODELS ==============

class AuditLogEntry(BaseModel):
    """Audit log entry for tracking all CRM changes"""
    log_id: str
    action: str  # create, update, delete, bulk_update, import, export
    resource_type: str  # entity, deal, connection, tag, reminder, meeting, document, update
    resource_id: str
    resource_name: Optional[str] = None
    user_id: str
    user_name: str
    user_email: str
    changes: Dict[str, Any] = {}  # {field: {old: value, new: value}}
    metadata: Dict[str, Any] = {}  # Additional context (IP, user agent, etc.)
    created_at: datetime

class AuditLogFilter(BaseModel):
    user_id: Optional[str] = None
    resource_type: Optional[str] = None
    action: Optional[str] = None
    resource_id: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    limit: int = 100
    skip: int = 0

# ============== INVESTMENT DETAILS MODELS ==============

class InvestmentRound(BaseModel):
    """Investment round details for a startup"""
    round_id: str
    entity_id: str  # startup entity id
    round_name: str  # Seed, Series A, Series B, etc.
    round_date: Optional[datetime] = None
    amount_raised: Optional[float] = None
    pre_money_valuation: Optional[float] = None
    post_money_valuation: Optional[float] = None
    lead_investors: List[str] = []
    our_investment: Optional[float] = None
    our_equity_percentage: Optional[float] = None
    board_seat: bool = False
    notes: Optional[str] = None
    created_by: str
    created_at: datetime

class InvestmentRoundCreate(BaseModel):
    entity_id: str
    round_name: str
    round_date: Optional[datetime] = None
    amount_raised: Optional[float] = None
    pre_money_valuation: Optional[float] = None
    post_money_valuation: Optional[float] = None
    lead_investors: List[str] = []
    our_investment: Optional[float] = None
    our_equity_percentage: Optional[float] = None
    board_seat: bool = False
    notes: Optional[str] = None

class InvestmentRoundUpdate(BaseModel):
    round_name: Optional[str] = None
    round_date: Optional[datetime] = None
    amount_raised: Optional[float] = None
    pre_money_valuation: Optional[float] = None
    post_money_valuation: Optional[float] = None
    lead_investors: Optional[List[str]] = None
    our_investment: Optional[float] = None
    our_equity_percentage: Optional[float] = None
    board_seat: Optional[bool] = None
    notes: Optional[str] = None

class CompanyMetrics(BaseModel):
    """Current metrics for a startup/fund"""
    metrics_id: str
    entity_id: str
    as_of_date: datetime
    revenue: Optional[float] = None
    arr: Optional[float] = None  # Annual Recurring Revenue
    mrr: Optional[float] = None  # Monthly Recurring Revenue
    burn_rate: Optional[float] = None
    runway_months: Optional[int] = None
    team_size: Optional[int] = None
    current_valuation: Optional[float] = None
    total_raised: Optional[float] = None
    key_metrics: Dict[str, Any] = {}  # Custom metrics
    notes: Optional[str] = None
    created_by: str
    created_at: datetime

class CompanyMetricsCreate(BaseModel):
    entity_id: str
    as_of_date: Optional[datetime] = None
    revenue: Optional[float] = None
    arr: Optional[float] = None
    mrr: Optional[float] = None
    burn_rate: Optional[float] = None
    runway_months: Optional[int] = None
    team_size: Optional[int] = None
    current_valuation: Optional[float] = None
    total_raised: Optional[float] = None
    key_metrics: Dict[str, Any] = {}
    notes: Optional[str] = None

class CompanyMetricsUpdate(BaseModel):
    as_of_date: Optional[datetime] = None
    revenue: Optional[float] = None
    arr: Optional[float] = None
    mrr: Optional[float] = None
    burn_rate: Optional[float] = None
    runway_months: Optional[int] = None
    team_size: Optional[int] = None
    current_valuation: Optional[float] = None
    total_raised: Optional[float] = None
    key_metrics: Optional[Dict[str, Any]] = None
    notes: Optional[str] = None

# ============== GLOBAL SEARCH MODELS ==============

class SearchQuery(BaseModel):
    query: str
    filters: Optional[Dict[str, Any]] = None  # Optional filters like entity_type, date_range

class SearchResult(BaseModel):
    result_type: str  # entity, deal, update, connection, market_deal
    item: Dict[str, Any]
    relevance: str
    context: Optional[str] = None

class SearchResponse(BaseModel):
    query: str
    answer: str  # AI-generated answer to the query
    results: List[SearchResult] = []
    suggested_actions: List[str] = []

class UpdateBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    entity_id: str
    update_type: str  # call, email, meeting, shareholder_comm, voice_note, manual
    content: str
    summary: Optional[str] = None
    ai_insights: Optional[Dict[str, Any]] = None
    source: Optional[str] = None  # email address, phone number, etc.

class Update(UpdateBase):
    update_id: str
    created_by: str
    created_at: datetime

class UpdateCreate(BaseModel):
    entity_id: str
    update_type: str
    content: str
    source: Optional[str] = None

class ConnectionBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    from_entity_id: str
    to_entity_id: str
    relationship_type: str  # investor_in, advisor_to, founder_of, works_at, knows, portfolio_investment, deal_team, etc.
    deal_id: Optional[str] = None  # Link to specific deal if applicable
    strength: int = 1  # 1-5 scale
    notes: Optional[str] = None
    is_private: bool = False

class Connection(ConnectionBase):
    connection_id: str
    created_by: str
    created_at: datetime

class ConnectionCreate(ConnectionBase):
    pass

class AIAnalysisRequest(BaseModel):
    text: str
    analysis_type: str = "summarize"  # summarize, insights, patterns, connections

class NetworkSuggestion(BaseModel):
    from_entity: Dict[str, Any]
    to_entity: Dict[str, Any]
    reason: str
    confidence: float

# ============== AUTH HELPERS ==============

async def get_current_user(request: Request) -> User:
    """Get current user from session token (cookie or header)"""
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session_doc.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_doc)

# ============== AUDIT LOG HELPER ==============

async def create_audit_log(
    user: User,
    action: str,
    resource_type: str,
    resource_id: str,
    resource_name: str = None,
    changes: Dict[str, Any] = None,
    metadata: Dict[str, Any] = None
):
    """Create an audit log entry for any CRM change"""
    log_entry = {
        "log_id": str(uuid.uuid4()),
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "resource_name": resource_name or "",
        "user_id": user.user_id,
        "user_name": user.name,
        "user_email": user.email,
        "changes": changes or {},
        "metadata": metadata or {},
        "created_at": datetime.now(timezone.utc)
    }
    await db.audit_logs.insert_one(log_entry)
    return log_entry

def compute_changes(old_doc: Dict, new_doc: Dict, fields_to_track: List[str] = None) -> Dict[str, Any]:
    """Compute what changed between old and new document"""
    changes = {}
    if not old_doc:
        return {"created": new_doc}
    
    # Default to all keys if not specified
    if fields_to_track is None:
        fields_to_track = list(set(list(old_doc.keys()) + list(new_doc.keys())))
    
    for field in fields_to_track:
        if field in ['_id', 'created_at', 'updated_at', 'created_by']:
            continue
        old_val = old_doc.get(field)
        new_val = new_doc.get(field)
        if old_val != new_val:
            changes[field] = {"old": old_val, "new": new_val}
    return changes

# ============== AUTH ENDPOINTS ==============

@api_router.post("/auth/session")
async def exchange_session(request: Request, response: Response):
    """Exchange session_id from Emergent Auth for session_token"""
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id is required")
    
    # Call Emergent Auth to get user data
    async with httpx.AsyncClient() as client:
        try:
            auth_response = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            auth_response.raise_for_status()
            user_data = auth_response.json()
        except Exception as e:
            logger.error(f"Auth error: {e}")
            raise HTTPException(status_code=401, detail="Authentication failed")
    
    email = user_data.get("email")
    name = user_data.get("name")
    picture = user_data.get("picture")
    session_token = user_data.get("session_token")
    
    # Check if user exists, create if not
    existing_user = await db.users.find_one({"email": email}, {"_id": 0})
    if existing_user:
        user_id = existing_user["user_id"]
        # Update user info
        await db.users.update_one(
            {"email": email},
            {"$set": {"name": name, "picture": picture}}
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        new_user = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "role": "team_member",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(new_user)
    
    # Store session
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.user_sessions.delete_many({"user_id": user_id})
    await db.user_sessions.insert_one(session_doc)
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return user_doc

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    """Get current authenticated user"""
    return user.model_dump()

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout user"""
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_many({"session_token": session_token})
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"message": "Logged out"}

# ============== ENTITY ENDPOINTS ==============

@api_router.post("/entities", response_model=Entity)
async def create_entity(entity: EntityCreate, user: User = Depends(get_current_user)):
    """Create a new entity"""
    entity_id = f"ent_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    entity_doc = {
        "entity_id": entity_id,
        "name": entity.name,
        "entity_type": entity.entity_type,
        "description": entity.description,
        "tags": entity.tags,
        "roles": entity.roles,
        "tier": entity.tier,
        "status": entity.status,
        "metadata": entity.metadata,
        "connections": entity.connections,
        "created_by": user.user_id,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    await db.entities.insert_one(entity_doc)
    entity_doc.pop("_id", None)
    
    # Create audit log
    await create_audit_log(
        user=user,
        action="create",
        resource_type="entity",
        resource_id=entity_id,
        resource_name=entity.name,
        changes={"created": {"name": entity.name, "entity_type": entity.entity_type}}
    )
    
    return Entity(**entity_doc)

@api_router.get("/entities", response_model=List[Entity])
async def get_entities(
    entity_type: Optional[str] = None,
    search: Optional[str] = None,
    tags: Optional[str] = None,
    roles: Optional[str] = None,
    tier: Optional[int] = None,
    status: Optional[str] = None,
    sort_by: Optional[str] = "created_at",
    sort_order: Optional[str] = "desc",
    user: User = Depends(get_current_user)
):
    """Get all entities with filtering and sorting"""
    query = {}
    
    # Handle entity_type filter (can be comma-separated for people types)
    if entity_type:
        if "," in entity_type:
            type_list = [t.strip() for t in entity_type.split(",")]
            query["entity_type"] = {"$in": type_list}
        else:
            query["entity_type"] = entity_type
    
    # Search in name and description
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    # Filter by tags (comma-separated, matches ANY)
    if tags:
        tag_list = [t.strip() for t in tags.split(",")]
        query["tags"] = {"$in": tag_list}
    
    # Filter by roles (comma-separated, matches ANY)
    if roles:
        role_list = [r.strip() for r in roles.split(",")]
        query["roles"] = {"$in": role_list}
    
    # Filter by tier
    if tier is not None:
        query["tier"] = tier
    
    # Filter by status
    if status:
        query["status"] = status
    
    # Sorting
    sort_direction = -1 if sort_order == "desc" else 1
    sort_field = sort_by if sort_by in ["created_at", "updated_at", "name", "tier"] else "created_at"
    
    entities = await db.entities.find(query, {"_id": 0}).sort(sort_field, sort_direction).to_list(1000)
    return [Entity(**e) for e in entities]

@api_router.get("/entities/{entity_id}", response_model=Entity)
async def get_entity(entity_id: str, user: User = Depends(get_current_user)):
    """Get a specific entity"""
    entity = await db.entities.find_one({"entity_id": entity_id}, {"_id": 0})
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    return Entity(**entity)

@api_router.patch("/entities/{entity_id}", response_model=Entity)
async def update_entity(entity_id: str, entity_update: EntityUpdate, user: User = Depends(get_current_user)):
    """Update an entity"""
    # Get existing entity for audit log
    existing = await db.entities.find_one({"entity_id": entity_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    update_data = {k: v for k, v in entity_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.entities.update_one(
        {"entity_id": entity_id},
        {"$set": update_data}
    )
    
    # Create audit log with changes
    changes = compute_changes(existing, {**existing, **update_data})
    if changes:
        await create_audit_log(
            user=user,
            action="update",
            resource_type="entity",
            resource_id=entity_id,
            resource_name=existing.get("name", ""),
            changes=changes
        )
    
    entity = await db.entities.find_one({"entity_id": entity_id}, {"_id": 0})
    return Entity(**entity)

@api_router.delete("/entities/{entity_id}")
async def delete_entity(entity_id: str, user: User = Depends(get_current_user)):
    """Delete an entity"""
    # Get existing entity for audit log
    existing = await db.entities.find_one({"entity_id": entity_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    result = await db.entities.delete_one({"entity_id": entity_id})
    
    # Also delete related updates and connections
    await db.updates.delete_many({"entity_id": entity_id})
    await db.connections.delete_many({"$or": [{"from_entity_id": entity_id}, {"to_entity_id": entity_id}]})
    
    # Create audit log
    await create_audit_log(
        user=user,
        action="delete",
        resource_type="entity",
        resource_id=entity_id,
        resource_name=existing.get("name", ""),
        changes={"deleted": {"name": existing.get("name"), "entity_type": existing.get("entity_type")}}
    )
    
    return {"message": "Entity deleted"}

# ============== BULK OPERATIONS ==============

@api_router.post("/entities/bulk-tag")
async def bulk_tag_entities(request: BulkTagRequest, user: User = Depends(get_current_user)):
    """Add or remove tags from multiple entities at once"""
    if not request.entity_ids:
        raise HTTPException(status_code=400, detail="No entity IDs provided")
    
    updated_count = 0
    for entity_id in request.entity_ids:
        update_ops = {}
        if request.tags_to_add:
            update_ops["$addToSet"] = {"tags": {"$each": request.tags_to_add}}
        if request.tags_to_remove:
            update_ops["$pull"] = {"tags": {"$in": request.tags_to_remove}}
        
        if update_ops:
            update_ops["$set"] = {"updated_at": datetime.now(timezone.utc).isoformat()}
            result = await db.entities.update_one({"entity_id": entity_id}, update_ops)
            if result.modified_count > 0:
                updated_count += 1
    
    return {"message": f"Updated {updated_count} entities", "updated_count": updated_count}

# ============== TAG MANAGEMENT ==============

@api_router.post("/tags", response_model=Tag)
async def create_tag(tag: TagCreate, user: User = Depends(get_current_user)):
    """Create a new tag"""
    # Check if tag with same name exists
    existing = await db.tags.find_one({"name": tag.name.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Tag with this name already exists")
    
    tag_id = f"tag_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    tag_doc = {
        "tag_id": tag_id,
        "name": tag.name.lower(),
        "color": tag.color,
        "category": tag.category,
        "created_by": user.user_id,
        "created_at": now.isoformat()
    }
    await db.tags.insert_one(tag_doc)
    tag_doc.pop("_id", None)
    return Tag(**tag_doc)

@api_router.get("/tags", response_model=List[Tag])
async def get_tags(category: Optional[str] = None, user: User = Depends(get_current_user)):
    """Get all tags, optionally filtered by category"""
    query = {}
    if category:
        query["category"] = category
    
    tags = await db.tags.find(query, {"_id": 0}).sort("name", 1).to_list(500)
    return [Tag(**t) for t in tags]

@api_router.patch("/tags/{tag_id}", response_model=Tag)
async def update_tag(tag_id: str, tag_update: TagUpdate, user: User = Depends(get_current_user)):
    """Update a tag"""
    update_data = {k: v for k, v in tag_update.model_dump().items() if v is not None}
    if "name" in update_data:
        update_data["name"] = update_data["name"].lower()
    
    result = await db.tags.update_one({"tag_id": tag_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Tag not found")
    
    tag = await db.tags.find_one({"tag_id": tag_id}, {"_id": 0})
    return Tag(**tag)

@api_router.delete("/tags/{tag_id}")
async def delete_tag(tag_id: str, user: User = Depends(get_current_user)):
    """Delete a tag and remove it from all entities"""
    tag = await db.tags.find_one({"tag_id": tag_id})
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    
    # Remove tag from all entities
    await db.entities.update_many(
        {"tags": tag["name"]},
        {"$pull": {"tags": tag["name"]}}
    )
    
    await db.tags.delete_one({"tag_id": tag_id})
    return {"message": "Tag deleted"}

# ============== UPDATE ENDPOINTS ==============

@api_router.post("/updates", response_model=Update)
async def create_update(update: UpdateCreate, user: User = Depends(get_current_user)):
    """Create a new update with AI summarization"""
    update_id = f"upd_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    # Generate AI summary
    summary = None
    ai_insights = None
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if api_key:
            chat = LlmChat(
                api_key=api_key,
                session_id=f"summary_{update_id}",
                system_message="You are a helpful assistant that summarizes business updates concisely. Extract key insights, action items, and notable information. Be brief but comprehensive."
            ).with_model("openai", "gpt-5.2")
            
            response = await chat.send_message(UserMessage(
                text=f"Summarize this {update.update_type} update and extract key insights:\n\n{update.content}"
            ))
            
            # Parse response to extract summary and insights
            summary = response[:500] if len(response) > 500 else response
            ai_insights = {"raw_analysis": response}
    except Exception as e:
        logger.error(f"AI summarization error: {e}")
    
    update_doc = {
        "update_id": update_id,
        "entity_id": update.entity_id,
        "update_type": update.update_type,
        "content": update.content,
        "summary": summary,
        "ai_insights": ai_insights,
        "source": update.source,
        "created_by": user.user_id,
        "created_at": now.isoformat()
    }
    await db.updates.insert_one(update_doc)
    update_doc.pop("_id", None)
    return Update(**update_doc)

@api_router.get("/updates", response_model=List[Update])
async def get_updates(
    entity_id: Optional[str] = None,
    update_type: Optional[str] = None,
    limit: int = 50,
    user: User = Depends(get_current_user)
):
    """Get updates with optional filtering"""
    query = {}
    if entity_id:
        query["entity_id"] = entity_id
    if update_type:
        query["update_type"] = update_type
    
    updates = await db.updates.find(query, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return [Update(**u) for u in updates]

@api_router.get("/updates/{update_id}", response_model=Update)
async def get_update(update_id: str, user: User = Depends(get_current_user)):
    """Get a specific update"""
    update = await db.updates.find_one({"update_id": update_id}, {"_id": 0})
    if not update:
        raise HTTPException(status_code=404, detail="Update not found")
    return Update(**update)

# ============== VOICE TRANSCRIPTION ==============

@api_router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    """Transcribe audio file using OpenAI Whisper"""
    try:
        from emergentintegrations.llm.openai import OpenAISpeechToText
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=".webm") as tmp:
            content = await file.read()
            tmp.write(content)
            tmp_path = tmp.name
        
        try:
            stt = OpenAISpeechToText(api_key=api_key)
            with open(tmp_path, "rb") as audio_file:
                response = await stt.transcribe(
                    file=audio_file,
                    model="whisper-1",
                    response_format="json",
                    language="en"
                )
            return {"transcription": response.text}
        finally:
            os.unlink(tmp_path)
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

# ============== CONNECTION ENDPOINTS ==============

@api_router.post("/connections", response_model=Connection)
async def create_connection(connection: ConnectionCreate, user: User = Depends(get_current_user)):
    """Create a connection between entities"""
    connection_id = f"conn_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    # Verify both entities exist
    from_entity = await db.entities.find_one({"entity_id": connection.from_entity_id})
    to_entity = await db.entities.find_one({"entity_id": connection.to_entity_id})
    if not from_entity or not to_entity:
        raise HTTPException(status_code=404, detail="One or both entities not found")
    
    connection_doc = {
        "connection_id": connection_id,
        "from_entity_id": connection.from_entity_id,
        "to_entity_id": connection.to_entity_id,
        "relationship_type": connection.relationship_type,
        "strength": connection.strength,
        "notes": connection.notes,
        "is_private": connection.is_private,
        "created_by": user.user_id,
        "created_at": now.isoformat()
    }
    await db.connections.insert_one(connection_doc)
    
    # Update entity connections lists
    await db.entities.update_one(
        {"entity_id": connection.from_entity_id},
        {"$addToSet": {"connections": connection.to_entity_id}}
    )
    await db.entities.update_one(
        {"entity_id": connection.to_entity_id},
        {"$addToSet": {"connections": connection.from_entity_id}}
    )
    
    connection_doc.pop("_id", None)
    return Connection(**connection_doc)

@api_router.get("/connections", response_model=List[Connection])
async def get_connections(
    entity_id: Optional[str] = None,
    relationship_type: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get connections"""
    query = {}
    if entity_id:
        query["$or"] = [{"from_entity_id": entity_id}, {"to_entity_id": entity_id}]
    if relationship_type:
        query["relationship_type"] = relationship_type
    
    # Filter out private connections unless user is admin
    if user.role != "admin":
        query["$or"] = query.get("$or", [])
        query["$and"] = [
            {"$or": [{"is_private": False}, {"created_by": user.user_id}]}
        ]
    
    connections = await db.connections.find(query, {"_id": 0}).to_list(1000)
    return [Connection(**c) for c in connections]

@api_router.delete("/connections/{connection_id}")
async def delete_connection(connection_id: str, user: User = Depends(get_current_user)):
    """Delete a connection"""
    connection = await db.connections.find_one({"connection_id": connection_id})
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    # Remove from entity connection lists
    await db.entities.update_one(
        {"entity_id": connection["from_entity_id"]},
        {"$pull": {"connections": connection["to_entity_id"]}}
    )
    await db.entities.update_one(
        {"entity_id": connection["to_entity_id"]},
        {"$pull": {"connections": connection["from_entity_id"]}}
    )
    
    await db.connections.delete_one({"connection_id": connection_id})
    return {"message": "Connection deleted"}

# ============== AI ANALYSIS ENDPOINTS ==============

@api_router.post("/ai/analyze")
async def analyze_with_ai(request: AIAnalysisRequest, user: User = Depends(get_current_user)):
    """Analyze text using AI"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        prompts = {
            "summarize": "Summarize the following text concisely:\n\n",
            "insights": "Extract key business insights from the following text:\n\n",
            "patterns": "Identify patterns and trends in the following text:\n\n",
            "connections": "Suggest potential connections or collaborations based on:\n\n"
        }
        
        prompt = prompts.get(request.analysis_type, prompts["summarize"])
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"analysis_{uuid.uuid4().hex[:8]}",
            system_message="You are an expert business analyst helping a government startup fund. Be concise, insightful, and actionable."
        ).with_model("openai", "gpt-5.2")
        
        response = await chat.send_message(UserMessage(text=prompt + request.text))
        return {"analysis": response, "type": request.analysis_type}
    except Exception as e:
        logger.error(f"AI analysis error: {e}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@api_router.get("/ai/network-suggestions", response_model=List[NetworkSuggestion])
async def get_network_suggestions(user: User = Depends(get_current_user)):
    """Get AI-powered network connection suggestions"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            return []
        
        # Get all entities
        entities = await db.entities.find({}, {"_id": 0}).to_list(100)
        if len(entities) < 2:
            return []
        
        # Get existing connections
        connections = await db.connections.find({}, {"_id": 0}).to_list(1000)
        connected_pairs = set()
        for c in connections:
            connected_pairs.add((c["from_entity_id"], c["to_entity_id"]))
            connected_pairs.add((c["to_entity_id"], c["from_entity_id"]))
        
        # Build context for AI
        entity_summaries = []
        for e in entities[:50]:  # Limit to avoid token limits
            entity_summaries.append(f"- {e['name']} ({e['entity_type']}): {e.get('description', 'No description')[:100]}")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"network_{uuid.uuid4().hex[:8]}",
            system_message="You are helping identify potential valuable connections in a startup ecosystem. Suggest connections based on complementary skills, potential synergies, or mutual benefits."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Based on these entities in our portfolio, suggest 3-5 potential valuable connections:

{chr(10).join(entity_summaries)}

For each suggestion, provide:
1. The two entities that should connect
2. Why they should connect
3. A confidence score (0-1)

Format as JSON array: [{{"from": "name1", "to": "name2", "reason": "...", "confidence": 0.8}}]"""

        response = await chat.send_message(UserMessage(text=prompt))
        
        # Parse AI response
        import json
        import re
        json_match = re.search(r'\[.*\]', response, re.DOTALL)
        if not json_match:
            return []
        
        suggestions_raw = json.loads(json_match.group())
        
        # Map names back to entities
        entity_map = {e["name"].lower(): e for e in entities}
        suggestions = []
        for s in suggestions_raw[:5]:
            from_entity = entity_map.get(s.get("from", "").lower())
            to_entity = entity_map.get(s.get("to", "").lower())
            if from_entity and to_entity:
                suggestions.append(NetworkSuggestion(
                    from_entity=from_entity,
                    to_entity=to_entity,
                    reason=s.get("reason", "Potential synergy"),
                    confidence=float(s.get("confidence", 0.5))
                ))
        
        return suggestions
    except Exception as e:
        logger.error(f"Network suggestions error: {e}")
        return []

# ============== DASHBOARD STATS ==============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(user: User = Depends(get_current_user)):
    """Get dashboard statistics"""
    stats = {
        "total_startups": await db.entities.count_documents({"entity_type": "startup"}),
        "total_funds": await db.entities.count_documents({"entity_type": "fund"}),
        "total_projects": await db.entities.count_documents({"entity_type": "project"}),
        "total_people": await db.entities.count_documents({"entity_type": {"$in": ["investor", "expert", "director", "adviser", "stakeholder", "individual"]}}),
        "total_updates": await db.updates.count_documents({}),
        "total_connections": await db.connections.count_documents({}),
        "total_reminders": await db.reminders.count_documents({"is_completed": False}),
        "overdue_reminders": await db.reminders.count_documents({
            "is_completed": False,
            "due_date": {"$lt": datetime.now(timezone.utc).isoformat()}
        }),
        "recent_updates": await db.updates.count_documents({
            "created_at": {"$gte": (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()}
        })
    }
    
    # Get entity type breakdown
    pipeline = [
        {"$group": {"_id": "$entity_type", "count": {"$sum": 1}}}
    ]
    type_breakdown = await db.entities.aggregate(pipeline).to_list(20)
    stats["entity_breakdown"] = {item["_id"]: item["count"] for item in type_breakdown}
    
    # Get tier breakdown for prioritization
    tier_pipeline = [
        {"$group": {"_id": "$tier", "count": {"$sum": 1}}}
    ]
    tier_breakdown = await db.entities.aggregate(tier_pipeline).to_list(10)
    stats["tier_breakdown"] = {str(item["_id"]): item["count"] for item in tier_breakdown if item["_id"]}
    
    # Get recent activity
    recent_updates = await db.updates.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)
    stats["recent_activity"] = recent_updates
    
    # Get upcoming reminders
    upcoming_reminders = await db.reminders.find(
        {"is_completed": False},
        {"_id": 0}
    ).sort("due_date", 1).to_list(5)
    stats["upcoming_reminders"] = upcoming_reminders
    
    return stats

# ============== REMINDER ENDPOINTS ==============

@api_router.post("/reminders", response_model=Reminder)
async def create_reminder(reminder: ReminderCreate, user: User = Depends(get_current_user)):
    """Create a new reminder"""
    reminder_id = f"rem_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    # Verify entity exists
    entity = await db.entities.find_one({"entity_id": reminder.entity_id})
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    reminder_doc = {
        "reminder_id": reminder_id,
        "entity_id": reminder.entity_id,
        "entity_name": entity["name"],
        "title": reminder.title,
        "description": reminder.description,
        "due_date": reminder.due_date.isoformat() if isinstance(reminder.due_date, datetime) else reminder.due_date,
        "reminder_type": reminder.reminder_type,
        "priority": reminder.priority,
        "is_completed": False,
        "created_by": user.user_id,
        "created_at": now.isoformat(),
        "completed_at": None
    }
    await db.reminders.insert_one(reminder_doc)
    reminder_doc.pop("_id", None)
    return Reminder(**reminder_doc)

@api_router.get("/reminders", response_model=List[Reminder])
async def get_reminders(
    entity_id: Optional[str] = None,
    is_completed: Optional[bool] = None,
    priority: Optional[str] = None,
    upcoming_days: Optional[int] = None,
    user: User = Depends(get_current_user)
):
    """Get reminders with filtering"""
    query = {}
    
    if entity_id:
        query["entity_id"] = entity_id
    if is_completed is not None:
        query["is_completed"] = is_completed
    if priority:
        query["priority"] = priority
    if upcoming_days:
        future_date = (datetime.now(timezone.utc) + timedelta(days=upcoming_days)).isoformat()
        query["due_date"] = {"$lte": future_date}
        query["is_completed"] = False
    
    reminders = await db.reminders.find(query, {"_id": 0}).sort("due_date", 1).to_list(100)
    return [Reminder(**r) for r in reminders]

@api_router.patch("/reminders/{reminder_id}", response_model=Reminder)
async def update_reminder(reminder_id: str, update: ReminderUpdate, user: User = Depends(get_current_user)):
    """Update a reminder"""
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if "is_completed" in update_data and update_data["is_completed"]:
        update_data["completed_at"] = datetime.now(timezone.utc).isoformat()
    
    if "due_date" in update_data and isinstance(update_data["due_date"], datetime):
        update_data["due_date"] = update_data["due_date"].isoformat()
    
    result = await db.reminders.update_one(
        {"reminder_id": reminder_id},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found")
    
    reminder = await db.reminders.find_one({"reminder_id": reminder_id}, {"_id": 0})
    return Reminder(**reminder)

@api_router.delete("/reminders/{reminder_id}")
async def delete_reminder(reminder_id: str, user: User = Depends(get_current_user)):
    """Delete a reminder"""
    result = await db.reminders.delete_one({"reminder_id": reminder_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return {"message": "Reminder deleted"}

# ============== AI MATCHING AGENT ==============

@api_router.get("/ai/match-suggestions", response_model=List[MatchSuggestion])
async def get_match_suggestions(user: User = Depends(get_current_user)):
    """AI-powered matching of people to projects/ideas/startups"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            return []
        
        # Get all entities
        entities = await db.entities.find({}, {"_id": 0}).to_list(200)
        
        # Separate by type
        people = [e for e in entities if e.get("entity_type") in ["investor", "expert", "director", "adviser", "stakeholder", "individual"]]
        projects = [e for e in entities if e.get("entity_type") == "project"]
        startups = [e for e in entities if e.get("entity_type") == "startup"]
        
        if len(people) < 1 or (len(projects) + len(startups)) < 1:
            return []
        
        # Build context
        people_summaries = []
        for p in people[:30]:
            roles = ", ".join(p.get("roles", [])) or p.get("entity_type", "")
            tags = ", ".join(p.get("tags", []))
            people_summaries.append(f"- {p['name']} (roles: {roles}, tags: {tags}): {p.get('description', 'No description')[:150]}")
        
        opportunity_summaries = []
        for o in (projects + startups)[:30]:
            tags = ", ".join(o.get("tags", []))
            status = o.get("status", "active")
            opportunity_summaries.append(f"- {o['name']} ({o['entity_type']}, status: {status}, tags: {tags}): {o.get('description', 'No description')[:150]}")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"matching_{uuid.uuid4().hex[:8]}",
            system_message="You are an expert at matching people with opportunities in a startup ecosystem. Consider expertise, interests, roles, and potential value-add when suggesting matches."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Analyze these people and opportunities in our portfolio and suggest the best matches:

PEOPLE:
{chr(10).join(people_summaries)}

OPPORTUNITIES (Projects & Startups):
{chr(10).join(opportunity_summaries)}

Suggest 5 high-value matches. For each, explain:
1. The person and opportunity names
2. Match type (advisor_fit, investor_fit, expertise_match, mentor_fit, board_candidate)
3. Why they should be connected
4. Confidence score (0-1)
5. Specific action items (2-3 things to do)

Format as JSON array: [{{"person": "name", "opportunity": "name", "match_type": "...", "reason": "...", "confidence": 0.8, "action_items": ["...", "..."]}}]"""

        response = await chat.send_message(UserMessage(text=prompt))
        
        # Parse AI response
        import json
        import re
        json_match = re.search(r'\[.*\]', response, re.DOTALL)
        if not json_match:
            return []
        
        suggestions_raw = json.loads(json_match.group())
        
        # Map names back to entities
        entity_map = {e["name"].lower(): e for e in entities}
        suggestions = []
        for s in suggestions_raw[:5]:
            person = entity_map.get(s.get("person", "").lower())
            opportunity = entity_map.get(s.get("opportunity", "").lower())
            if person and opportunity:
                suggestions.append(MatchSuggestion(
                    entity_a=person,
                    entity_b=opportunity,
                    match_type=s.get("match_type", "expertise_match"),
                    reason=s.get("reason", "Potential synergy"),
                    confidence=float(s.get("confidence", 0.5)),
                    action_items=s.get("action_items", [])
                ))
        
        return suggestions
    except Exception as e:
        logger.error(f"Match suggestions error: {e}")
        return []

@api_router.post("/ai/scan-changes")
async def scan_for_changes(user: User = Depends(get_current_user)):
    """AI agent to scan for changes and generate insights"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Get recent updates (last 7 days)
        week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
        recent_updates = await db.updates.find(
            {"created_at": {"$gte": week_ago}},
            {"_id": 0}
        ).to_list(50)
        
        if not recent_updates:
            return {
                "summary": "No recent updates to analyze",
                "key_changes": [],
                "action_items": [],
                "alerts": []
            }
        
        # Get entity details for context
        entity_ids = list(set(u["entity_id"] for u in recent_updates))
        entities = await db.entities.find(
            {"entity_id": {"$in": entity_ids}},
            {"_id": 0}
        ).to_list(50)
        entity_map = {e["entity_id"]: e for e in entities}
        
        # Build context
        update_summaries = []
        for u in recent_updates:
            entity = entity_map.get(u["entity_id"], {})
            update_summaries.append(f"- {entity.get('name', 'Unknown')} ({u['update_type']}): {u.get('summary') or u.get('content', '')[:200]}")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"scan_{uuid.uuid4().hex[:8]}",
            system_message="You are a portfolio analyst for a government startup fund. Analyze updates and identify key changes, concerns, opportunities, and required follow-ups."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Analyze these recent portfolio updates from the past week:

{chr(10).join(update_summaries)}

Provide:
1. Executive summary (2-3 sentences)
2. Key changes/developments (bullet points)
3. Recommended action items with priority (high/medium/low)
4. Any alerts or concerns

Format as JSON: {{"summary": "...", "key_changes": ["..."], "action_items": [{{"item": "...", "priority": "high", "entity": "..."}}], "alerts": ["..."]}}"""

        response = await chat.send_message(UserMessage(text=prompt))
        
        # Parse response
        import json
        import re
        json_match = re.search(r'\{.*\}', response, re.DOTALL)
        if json_match:
            return json.loads(json_match.group())
        
        return {
            "summary": response[:500],
            "key_changes": [],
            "action_items": [],
            "alerts": []
        }
    except Exception as e:
        logger.error(f"Scan changes error: {e}")
        raise HTTPException(status_code=500, detail=f"Scan failed: {str(e)}")

# ============== CHATBOT ==============

@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_crm(message: ChatMessage, user: User = Depends(get_current_user)):
    """AI chatbot to explore the CRM via natural conversation"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Get all entities and connections for context
        entities = await db.entities.find({}, {"_id": 0}).to_list(200)
        connections = await db.connections.find({}, {"_id": 0}).to_list(500)
        
        # Build context
        entity_summaries = []
        for e in entities:
            roles = ", ".join(e.get("roles", [])) if e.get("roles") else ""
            tags = ", ".join(e.get("tags", [])) if e.get("tags") else ""
            tier = f"Tier {e.get('tier', 3)}" if e.get("tier") else ""
            entity_summaries.append(
                f"- {e['name']} (type: {e['entity_type']}, {roles}, tags: {tags}, {tier}): {e.get('description', '')[:150]}"
            )
        
        # Build connection context
        entity_map = {e["entity_id"]: e["name"] for e in entities}
        connection_summaries = []
        for c in connections[:100]:
            from_name = entity_map.get(c["from_entity_id"], "Unknown")
            to_name = entity_map.get(c["to_entity_id"], "Unknown")
            connection_summaries.append(f"- {from_name} -> {to_name} ({c['relationship_type']})")
        
        system_prompt = f"""You are a helpful assistant for NZGCP's portfolio CRM called Collisions.
You help users discover people, startups, projects, and connections in their portfolio.
Be conversational and friendly. When users ask about people or entities, provide relevant information and suggest connections.

PORTFOLIO DATA:
Entities ({len(entities)} total):
{chr(10).join(entity_summaries[:50])}

Connections ({len(connections)} total):
{chr(10).join(connection_summaries[:30])}

When responding:
1. Answer the user's question directly
2. Mention specific entities by name when relevant
3. Suggest potential introductions or connections if appropriate
4. Be concise but helpful"""

        chat = LlmChat(
            api_key=api_key,
            session_id=f"chat_{user.user_id}_{uuid.uuid4().hex[:8]}",
            system_message=system_prompt
        ).with_model("openai", "gpt-5.2")
        
        response = await chat.send_message(UserMessage(text=message.message))
        
        # Extract mentioned entities
        mentioned_entities = []
        response_lower = response.lower()
        for e in entities:
            if e["name"].lower() in response_lower:
                mentioned_entities.append(e)
        
        # Generate suggested actions
        suggested_actions = []
        if "introduce" in response_lower or "connect" in response_lower:
            suggested_actions.append("Create a new connection between mentioned entities")
        if "follow up" in response_lower or "check in" in response_lower:
            suggested_actions.append("Set a reminder for follow-up")
        if any(word in response_lower for word in ["meeting", "call", "schedule"]):
            suggested_actions.append("Schedule a meeting")
        
        return ChatResponse(
            response=response,
            entities_mentioned=mentioned_entities[:5],
            suggested_actions=suggested_actions
        )
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")

# ============== MEETING/TRANSCRIPTION ==============

@api_router.post("/meetings", response_model=Meeting)
async def create_meeting(meeting: MeetingCreate, user: User = Depends(get_current_user)):
    """Create a new meeting/recording session"""
    meeting_id = f"mtg_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    # Get auto-delete settings
    settings = await db.settings.find_one({"setting_id": "global_settings"})
    auto_delete_days = settings.get("auto_delete_days", 7) if settings else 7
    auto_delete_enabled = settings.get("auto_delete_enabled", True) if settings else True
    
    auto_delete_date = None
    if auto_delete_enabled:
        auto_delete_date = (now + timedelta(days=auto_delete_days)).isoformat()
    
    meeting_doc = {
        "meeting_id": meeting_id,
        "title": meeting.title,
        "description": meeting.description,
        "entity_ids": meeting.entity_ids,
        "meeting_type": meeting.meeting_type,
        "transcription": None,
        "ai_summary": None,
        "edited_summary": None,
        "status": "draft",
        "auto_delete_date": auto_delete_date,
        "created_by": user.user_id,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    await db.meetings.insert_one(meeting_doc)
    meeting_doc.pop("_id", None)
    return Meeting(**meeting_doc)

@api_router.get("/meetings", response_model=List[Meeting])
async def get_meetings(
    status: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get all meetings"""
    query = {}
    if status:
        query["status"] = status
    
    meetings = await db.meetings.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [Meeting(**m) for m in meetings]

@api_router.get("/meetings/{meeting_id}", response_model=Meeting)
async def get_meeting(meeting_id: str, user: User = Depends(get_current_user)):
    """Get a specific meeting"""
    meeting = await db.meetings.find_one({"meeting_id": meeting_id}, {"_id": 0})
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return Meeting(**meeting)

@api_router.patch("/meetings/{meeting_id}", response_model=Meeting)
async def update_meeting(meeting_id: str, update: MeetingUpdate, user: User = Depends(get_current_user)):
    """Update a meeting"""
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.meetings.update_one(
        {"meeting_id": meeting_id},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    meeting = await db.meetings.find_one({"meeting_id": meeting_id}, {"_id": 0})
    return Meeting(**meeting)

@api_router.post("/meetings/{meeting_id}/transcribe")
async def transcribe_meeting(meeting_id: str, file: UploadFile = File(...), user: User = Depends(get_current_user)):
    """Transcribe audio file for a meeting"""
    meeting = await db.meetings.find_one({"meeting_id": meeting_id})
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    try:
        from emergentintegrations.llm.openai import OpenAISpeechToText
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=".webm") as tmp:
            content = await file.read()
            tmp.write(content)
            tmp_path = tmp.name
        
        try:
            stt = OpenAISpeechToText(api_key=api_key)
            with open(tmp_path, "rb") as audio_file:
                response = await stt.transcribe(
                    file=audio_file,
                    model="whisper-1",
                    response_format="json",
                    language="en"
                )
            transcription = response.text
            
            # Update meeting with transcription
            await db.meetings.update_one(
                {"meeting_id": meeting_id},
                {"$set": {
                    "transcription": transcription,
                    "status": "reviewing",
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            return {"transcription": transcription, "meeting_id": meeting_id}
        finally:
            os.unlink(tmp_path)
    except Exception as e:
        logger.error(f"Meeting transcription error: {e}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

@api_router.post("/meetings/{meeting_id}/summarize")
async def summarize_meeting(meeting_id: str, user: User = Depends(get_current_user)):
    """Generate AI summary for a meeting"""
    meeting = await db.meetings.find_one({"meeting_id": meeting_id})
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    if not meeting.get("transcription"):
        raise HTTPException(status_code=400, detail="No transcription available to summarize")
    
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Get related entities for context
        entity_names = []
        if meeting.get("entity_ids"):
            entities = await db.entities.find(
                {"entity_id": {"$in": meeting["entity_ids"]}},
                {"_id": 0, "name": 1}
            ).to_list(20)
            entity_names = [e["name"] for e in entities]
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"meeting_summary_{meeting_id}",
            system_message="You are an expert at summarizing business meetings. Create clear, actionable summaries with key decisions, action items, and follow-ups."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Summarize this {meeting.get('meeting_type', 'meeting')} titled "{meeting.get('title', 'Meeting')}".
{f"Related entities: {', '.join(entity_names)}" if entity_names else ""}

Transcription:
{meeting['transcription']}

Provide a structured summary with:
1. Overview (2-3 sentences)
2. Key Points Discussed
3. Decisions Made
4. Action Items (with owners if mentioned)
5. Follow-up Items"""

        response = await chat.send_message(UserMessage(text=prompt))
        
        # Update meeting with AI summary
        await db.meetings.update_one(
            {"meeting_id": meeting_id},
            {"$set": {
                "ai_summary": response,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {"ai_summary": response, "meeting_id": meeting_id}
    except Exception as e:
        logger.error(f"Meeting summarization error: {e}")
        raise HTTPException(status_code=500, detail=f"Summarization failed: {str(e)}")

@api_router.post("/meetings/{meeting_id}/approve")
async def approve_meeting(meeting_id: str, edited_summary: Optional[str] = None, user: User = Depends(get_current_user)):
    """Approve meeting summary and optionally delete transcription"""
    meeting = await db.meetings.find_one({"meeting_id": meeting_id})
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    update_data = {
        "status": "approved",
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if edited_summary:
        update_data["edited_summary"] = edited_summary
    
    # Delete transcription upon approval (as per requirement)
    update_data["transcription"] = None
    
    await db.meetings.update_one(
        {"meeting_id": meeting_id},
        {"$set": update_data}
    )
    
    meeting_updated = await db.meetings.find_one({"meeting_id": meeting_id}, {"_id": 0})
    return Meeting(**meeting_updated)

@api_router.delete("/meetings/{meeting_id}")
async def delete_meeting(meeting_id: str, user: User = Depends(get_current_user)):
    """Delete a meeting"""
    result = await db.meetings.delete_one({"meeting_id": meeting_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return {"message": "Meeting deleted"}

# ============== ADMIN SETTINGS ==============

@api_router.get("/settings", response_model=AdminSettings)
async def get_settings(user: User = Depends(get_current_user)):
    """Get admin settings"""
    settings = await db.settings.find_one({"setting_id": "global_settings"}, {"_id": 0})
    if not settings:
        # Create default settings
        default_settings = {
            "setting_id": "global_settings",
            "auto_delete_days": 7,
            "auto_delete_enabled": True,
            "updated_by": None,
            "updated_at": None
        }
        await db.settings.insert_one(default_settings)
        return AdminSettings(**default_settings)
    return AdminSettings(**settings)

@api_router.patch("/settings", response_model=AdminSettings)
async def update_settings(update: AdminSettingsUpdate, user: User = Depends(get_current_user)):
    """Update admin settings (admin only)"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_by"] = user.user_id
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"setting_id": "global_settings"},
        {"$set": update_data},
        upsert=True
    )
    
    settings = await db.settings.find_one({"setting_id": "global_settings"}, {"_id": 0})
    return AdminSettings(**settings)

# ============== AUTO-DELETE CLEANUP ==============

@api_router.post("/admin/cleanup-transcriptions")
async def cleanup_transcriptions(user: User = Depends(get_current_user)):
    """Manually trigger cleanup of expired transcriptions (admin only)"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Find meetings with expired auto_delete_date that still have transcriptions
    result = await db.meetings.update_many(
        {
            "auto_delete_date": {"$lt": now},
            "transcription": {"$ne": None}
        },
        {"$set": {"transcription": None, "updated_at": now}}
    )
    
    return {"cleaned_up": result.modified_count}

# ============== AUDIT LOG ENDPOINTS ==============

@api_router.get("/audit-logs")
async def get_audit_logs(
    user_id: Optional[str] = None,
    resource_type: Optional[str] = None,
    action: Optional[str] = None,
    resource_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    limit: int = 100,
    skip: int = 0,
    user: User = Depends(get_current_user)
):
    """Get audit log entries with optional filters"""
    query = {}
    
    if user_id:
        query["user_id"] = user_id
    if resource_type:
        query["resource_type"] = resource_type
    if action:
        query["action"] = action
    if resource_id:
        query["resource_id"] = resource_id
    if start_date:
        query["created_at"] = {"$gte": datetime.fromisoformat(start_date)}
    if end_date:
        if "created_at" in query:
            query["created_at"]["$lte"] = datetime.fromisoformat(end_date)
        else:
            query["created_at"] = {"$lte": datetime.fromisoformat(end_date)}
    
    cursor = db.audit_logs.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
    logs = await cursor.to_list(length=limit)
    
    # Convert datetime objects to ISO strings
    for log in logs:
        if isinstance(log.get("created_at"), datetime):
            log["created_at"] = log["created_at"].isoformat()
    
    return logs

@api_router.get("/audit-logs/stats")
async def get_audit_stats(user: User = Depends(get_current_user)):
    """Get audit log statistics"""
    # Total count
    total = await db.audit_logs.count_documents({})
    
    # Count by action
    action_pipeline = [
        {"$group": {"_id": "$action", "count": {"$sum": 1}}}
    ]
    action_counts = await db.audit_logs.aggregate(action_pipeline).to_list(20)
    
    # Count by resource type
    resource_pipeline = [
        {"$group": {"_id": "$resource_type", "count": {"$sum": 1}}}
    ]
    resource_counts = await db.audit_logs.aggregate(resource_pipeline).to_list(20)
    
    # Count by user
    user_pipeline = [
        {"$group": {"_id": {"user_id": "$user_id", "user_name": "$user_name"}, "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10}
    ]
    user_counts = await db.audit_logs.aggregate(user_pipeline).to_list(10)
    
    # Recent activity (last 7 days)
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    recent_pipeline = [
        {"$match": {"created_at": {"$gte": week_ago}}},
        {"$group": {
            "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}},
            "count": {"$sum": 1}
        }},
        {"$sort": {"_id": 1}}
    ]
    daily_activity = await db.audit_logs.aggregate(recent_pipeline).to_list(7)
    
    return {
        "total": total,
        "by_action": {item["_id"]: item["count"] for item in action_counts},
        "by_resource_type": {item["_id"]: item["count"] for item in resource_counts},
        "by_user": [{"user_id": item["_id"]["user_id"], "user_name": item["_id"]["user_name"], "count": item["count"]} for item in user_counts],
        "daily_activity": [{"date": item["_id"], "count": item["count"]} for item in daily_activity]
    }

@api_router.get("/audit-logs/export")
async def export_audit_logs(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Export audit logs as JSON for compliance"""
    query = {}
    if start_date:
        query["created_at"] = {"$gte": datetime.fromisoformat(start_date)}
    if end_date:
        if "created_at" in query:
            query["created_at"]["$lte"] = datetime.fromisoformat(end_date)
        else:
            query["created_at"] = {"$lte": datetime.fromisoformat(end_date)}
    
    cursor = db.audit_logs.find(query, {"_id": 0}).sort("created_at", -1)
    logs = await cursor.to_list(length=10000)  # Max 10k for export
    
    for log in logs:
        if isinstance(log.get("created_at"), datetime):
            log["created_at"] = log["created_at"].isoformat()
    
    return {
        "export_date": datetime.now(timezone.utc).isoformat(),
        "total_records": len(logs),
        "logs": logs
    }

# ============== INVESTMENT ROUNDS ENDPOINTS ==============

@api_router.post("/investment-rounds")
async def create_investment_round(round_data: InvestmentRoundCreate, user: User = Depends(get_current_user)):
    """Create a new investment round for a startup"""
    # Verify entity exists
    entity = await db.entities.find_one({"entity_id": round_data.entity_id})
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    round_id = f"round_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    round_doc = {
        "round_id": round_id,
        **round_data.model_dump(),
        "created_by": user.user_id,
        "created_at": now
    }
    
    if round_doc.get("round_date"):
        round_doc["round_date"] = round_doc["round_date"].isoformat() if isinstance(round_doc["round_date"], datetime) else round_doc["round_date"]
    round_doc["created_at"] = round_doc["created_at"].isoformat()
    
    await db.investment_rounds.insert_one(round_doc)
    
    # Create audit log
    await create_audit_log(
        user=user,
        action="create",
        resource_type="investment_round",
        resource_id=round_id,
        resource_name=f"{entity['name']} - {round_data.round_name}",
        changes={"created": round_doc}
    )
    
    round_doc.pop("_id", None)
    return round_doc

@api_router.get("/investment-rounds")
async def get_investment_rounds(entity_id: Optional[str] = None, user: User = Depends(get_current_user)):
    """Get investment rounds, optionally filtered by entity"""
    query = {}
    if entity_id:
        query["entity_id"] = entity_id
    
    cursor = db.investment_rounds.find(query, {"_id": 0}).sort("round_date", -1)
    rounds = await cursor.to_list(length=500)
    return rounds

@api_router.get("/investment-rounds/{round_id}")
async def get_investment_round(round_id: str, user: User = Depends(get_current_user)):
    """Get a specific investment round"""
    round_doc = await db.investment_rounds.find_one({"round_id": round_id}, {"_id": 0})
    if not round_doc:
        raise HTTPException(status_code=404, detail="Investment round not found")
    return round_doc

@api_router.patch("/investment-rounds/{round_id}")
async def update_investment_round(round_id: str, update: InvestmentRoundUpdate, user: User = Depends(get_current_user)):
    """Update an investment round"""
    existing = await db.investment_rounds.find_one({"round_id": round_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Investment round not found")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if "round_date" in update_data and isinstance(update_data["round_date"], datetime):
        update_data["round_date"] = update_data["round_date"].isoformat()
    
    if update_data:
        await db.investment_rounds.update_one({"round_id": round_id}, {"$set": update_data})
        
        # Create audit log
        changes = compute_changes(existing, {**existing, **update_data})
        await create_audit_log(
            user=user,
            action="update",
            resource_type="investment_round",
            resource_id=round_id,
            resource_name=existing.get("round_name", ""),
            changes=changes
        )
    
    updated = await db.investment_rounds.find_one({"round_id": round_id}, {"_id": 0})
    return updated

@api_router.delete("/investment-rounds/{round_id}")
async def delete_investment_round(round_id: str, user: User = Depends(get_current_user)):
    """Delete an investment round"""
    existing = await db.investment_rounds.find_one({"round_id": round_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Investment round not found")
    
    await db.investment_rounds.delete_one({"round_id": round_id})
    
    # Create audit log
    await create_audit_log(
        user=user,
        action="delete",
        resource_type="investment_round",
        resource_id=round_id,
        resource_name=existing.get("round_name", ""),
        changes={"deleted": existing}
    )
    
    return {"message": "Investment round deleted"}

# ============== COMPANY METRICS ENDPOINTS ==============

@api_router.post("/company-metrics")
async def create_company_metrics(metrics: CompanyMetricsCreate, user: User = Depends(get_current_user)):
    """Create a new metrics snapshot for a company"""
    # Verify entity exists
    entity = await db.entities.find_one({"entity_id": metrics.entity_id})
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    metrics_id = f"metrics_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    metrics_doc = {
        "metrics_id": metrics_id,
        **metrics.model_dump(),
        "created_by": user.user_id,
        "created_at": now.isoformat()
    }
    
    if not metrics_doc.get("as_of_date"):
        metrics_doc["as_of_date"] = now.isoformat()
    elif isinstance(metrics_doc["as_of_date"], datetime):
        metrics_doc["as_of_date"] = metrics_doc["as_of_date"].isoformat()
    
    await db.company_metrics.insert_one(metrics_doc)
    
    # Create audit log
    await create_audit_log(
        user=user,
        action="create",
        resource_type="company_metrics",
        resource_id=metrics_id,
        resource_name=entity["name"],
        changes={"created": metrics_doc}
    )
    
    metrics_doc.pop("_id", None)
    return metrics_doc

@api_router.get("/company-metrics")
async def get_company_metrics(entity_id: Optional[str] = None, user: User = Depends(get_current_user)):
    """Get company metrics, optionally filtered by entity"""
    query = {}
    if entity_id:
        query["entity_id"] = entity_id
    
    cursor = db.company_metrics.find(query, {"_id": 0}).sort("as_of_date", -1)
    metrics = await cursor.to_list(length=500)
    return metrics

@api_router.get("/company-metrics/{metrics_id}")
async def get_company_metrics_by_id(metrics_id: str, user: User = Depends(get_current_user)):
    """Get a specific metrics snapshot"""
    metrics_doc = await db.company_metrics.find_one({"metrics_id": metrics_id}, {"_id": 0})
    if not metrics_doc:
        raise HTTPException(status_code=404, detail="Metrics not found")
    return metrics_doc

@api_router.patch("/company-metrics/{metrics_id}")
async def update_company_metrics(metrics_id: str, update: CompanyMetricsUpdate, user: User = Depends(get_current_user)):
    """Update company metrics"""
    existing = await db.company_metrics.find_one({"metrics_id": metrics_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Metrics not found")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if "as_of_date" in update_data and isinstance(update_data["as_of_date"], datetime):
        update_data["as_of_date"] = update_data["as_of_date"].isoformat()
    
    if update_data:
        await db.company_metrics.update_one({"metrics_id": metrics_id}, {"$set": update_data})
        
        # Create audit log
        changes = compute_changes(existing, {**existing, **update_data})
        await create_audit_log(
            user=user,
            action="update",
            resource_type="company_metrics",
            resource_id=metrics_id,
            changes=changes
        )
    
    updated = await db.company_metrics.find_one({"metrics_id": metrics_id}, {"_id": 0})
    return updated

@api_router.delete("/company-metrics/{metrics_id}")
async def delete_company_metrics(metrics_id: str, user: User = Depends(get_current_user)):
    """Delete a metrics snapshot"""
    existing = await db.company_metrics.find_one({"metrics_id": metrics_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Metrics not found")
    
    await db.company_metrics.delete_one({"metrics_id": metrics_id})
    
    # Create audit log
    await create_audit_log(
        user=user,
        action="delete",
        resource_type="company_metrics",
        resource_id=metrics_id,
        changes={"deleted": existing}
    )
    
    return {"message": "Metrics deleted"}

# ============== DEALS/INVESTMENTS ==============

@api_router.post("/deals", response_model=Deal)
async def create_deal(deal: DealCreate, user: User = Depends(get_current_user)):
    """Create a new deal/investment"""
    deal_id = f"deal_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    # Verify fund and startup exist
    fund = await db.entities.find_one({"entity_id": deal.fund_id})
    startup = await db.entities.find_one({"entity_id": deal.startup_id})
    if not fund or not startup:
        raise HTTPException(status_code=404, detail="Fund or startup not found")
    
    # Get deal lead name if provided
    deal_lead_name = None
    if deal.deal_lead_id:
        deal_lead = await db.entities.find_one({"entity_id": deal.deal_lead_id})
        if deal_lead:
            deal_lead_name = deal_lead.get("name")

    deal_doc = {
        "deal_id": deal_id,
        "name": deal.name,
        "fund_id": deal.fund_id,
        "fund_name": fund["name"],
        "startup_id": deal.startup_id,
        "startup_name": startup["name"],
        "deal_type": deal.deal_type,
        "stage": deal.stage,
        "pipeline_stage": deal.pipeline_stage,
        "amount": deal.amount,
        "currency": deal.currency,
        "equity_percentage": deal.equity_percentage,
        "deal_date": deal.deal_date.isoformat() if deal.deal_date else None,
        "status": deal.status,
        "notes": deal.notes,
        "team_members": deal.team_members,
        "deal_lead_id": deal.deal_lead_id,
        "deal_lead_name": deal_lead_name,
        "origination_source": deal.origination_source,
        "referrer_name": deal.referrer_name,
        "priority": deal.priority,
        "created_by": user.user_id,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "stage_history": [
            {"stage": deal.pipeline_stage, "entered_at": now.isoformat(), "by": user.user_id}
        ]
    }
    await db.deals.insert_one(deal_doc)
    
    # Create automatic connections
    # Fund -> Startup (portfolio investment)
    await db.connections.insert_one({
        "connection_id": f"conn_{uuid.uuid4().hex[:12]}",
        "from_entity_id": deal.fund_id,
        "to_entity_id": deal.startup_id,
        "relationship_type": "portfolio_investment",
        "deal_id": deal_id,
        "strength": 5,
        "notes": f"{deal.stage} investment - {deal.name}",
        "is_private": False,
        "created_by": user.user_id,
        "created_at": now.isoformat()
    })
    
    # Team members -> Deal connections
    for member_id in deal.team_members:
        await db.connections.insert_one({
            "connection_id": f"conn_{uuid.uuid4().hex[:12]}",
            "from_entity_id": member_id,
            "to_entity_id": deal.startup_id,
            "relationship_type": "deal_team",
            "deal_id": deal_id,
            "strength": 4,
            "notes": f"Deal team member for {deal.name}",
            "is_private": False,
            "created_by": user.user_id,
            "created_at": now.isoformat()
        })
    
    deal_doc.pop("_id", None)
    
    # Create audit log
    await create_audit_log(
        user=user,
        action="create",
        resource_type="deal",
        resource_id=deal_id,
        resource_name=deal.name,
        changes={"created": {"name": deal.name, "startup": startup["name"], "fund": fund["name"], "amount": deal.amount}}
    )
    
    return Deal(**deal_doc)

@api_router.get("/deals", response_model=List[Deal])
async def get_deals(
    fund_id: Optional[str] = None,
    startup_id: Optional[str] = None,
    status: Optional[str] = None,
    pipeline_stage: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get all deals with optional filtering"""
    query = {}
    if fund_id:
        query["fund_id"] = fund_id
    if startup_id:
        query["startup_id"] = startup_id
    if status:
        query["status"] = status
    if pipeline_stage:
        query["pipeline_stage"] = pipeline_stage
    
    deals = await db.deals.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return [Deal(**d) for d in deals]

@api_router.get("/deals/{deal_id}", response_model=Deal)
async def get_deal(deal_id: str, user: User = Depends(get_current_user)):
    """Get a specific deal"""
    deal = await db.deals.find_one({"deal_id": deal_id}, {"_id": 0})
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    return Deal(**deal)

@api_router.patch("/deals/{deal_id}", response_model=Deal)
async def update_deal(deal_id: str, update: DealUpdate, user: User = Depends(get_current_user)):
    """Update a deal"""
    # Get existing deal for audit log
    existing = await db.deals.find_one({"deal_id": deal_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    if "deal_date" in update_data and isinstance(update_data["deal_date"], datetime):
        update_data["deal_date"] = update_data["deal_date"].isoformat()
    
    await db.deals.update_one({"deal_id": deal_id}, {"$set": update_data})
    
    # Create audit log with changes
    changes = compute_changes(existing, {**existing, **update_data})
    if changes:
        await create_audit_log(
            user=user,
            action="update",
            resource_type="deal",
            resource_id=deal_id,
            resource_name=existing.get("name", ""),
            changes=changes
        )
    
    deal = await db.deals.find_one({"deal_id": deal_id}, {"_id": 0})
    return Deal(**deal)

@api_router.delete("/deals/{deal_id}")
async def delete_deal(deal_id: str, user: User = Depends(get_current_user)):
    """Delete a deal and its connections"""
    # Get existing deal for audit log
    existing = await db.deals.find_one({"deal_id": deal_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    await db.deals.delete_one({"deal_id": deal_id})
    
    # Remove associated connections
    await db.connections.delete_many({"deal_id": deal_id})
    
    # Create audit log
    await create_audit_log(
        user=user,
        action="delete",
        resource_type="deal",
        resource_id=deal_id,
        resource_name=existing.get("name", ""),
        changes={"deleted": {"name": existing.get("name"), "startup": existing.get("startup_name"), "amount": existing.get("amount")}}
    )
    
    return {"message": "Deal deleted"}

@api_router.patch("/deals/{deal_id}/move")
async def move_deal_stage(deal_id: str, pipeline_stage: str, user: User = Depends(get_current_user)):
    """Move a deal to a new pipeline stage (for Kanban drag-drop) - tracks velocity"""
    if pipeline_stage not in PIPELINE_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid pipeline stage. Must be one of: {PIPELINE_STAGES}")
    
    # Get existing deal for audit log
    existing = await db.deals.find_one({"deal_id": deal_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    old_stage = existing.get("pipeline_stage", "watchlist")
    now = datetime.now(timezone.utc).isoformat()
    
    # Add to stage history for velocity tracking
    await db.deals.update_one(
        {"deal_id": deal_id},
        {
            "$set": {"pipeline_stage": pipeline_stage, "updated_at": now},
            "$push": {"stage_history": {"stage": pipeline_stage, "entered_at": now, "by": user.user_id}}
        }
    )
    
    # Create audit log for stage move
    await create_audit_log(
        user=user,
        action="update",
        resource_type="deal",
        resource_id=deal_id,
        resource_name=existing.get("name", ""),
        changes={"pipeline_stage": {"old": old_stage, "new": pipeline_stage}},
        metadata={"action_type": "stage_move"}
    )
    
    deal = await db.deals.find_one({"deal_id": deal_id}, {"_id": 0})
    return Deal(**deal)

@api_router.get("/deals/analytics/summary")
async def get_deals_analytics(user: User = Depends(get_current_user)):
    """Get deal analytics and pipeline summary"""
    
    # Get all deals
    deals = await db.deals.find({}, {"_id": 0}).to_list(500)
    
    # Pipeline stage distribution
    pipeline_distribution = {}
    for stage in PIPELINE_STAGES:
        pipeline_distribution[stage] = {
            "count": 0,
            "total_amount": 0,
            "deals": []
        }
    
    for deal in deals:
        stage = deal.get("pipeline_stage", "watchlist")
        if stage in pipeline_distribution:
            pipeline_distribution[stage]["count"] += 1
            pipeline_distribution[stage]["total_amount"] += deal.get("amount", 0) or 0
            pipeline_distribution[stage]["deals"].append(deal.get("deal_id"))
    
    # Investment stage breakdown
    investment_stages = {}
    for deal in deals:
        stage = deal.get("stage", "unknown")
        if stage not in investment_stages:
            investment_stages[stage] = {"count": 0, "total_amount": 0}
        investment_stages[stage]["count"] += 1
        investment_stages[stage]["total_amount"] += deal.get("amount", 0) or 0
    
    # Fund performance
    fund_stats = {}
    for deal in deals:
        fund_id = deal.get("fund_id")
        fund_name = deal.get("fund_name", "Unknown")
        if fund_id not in fund_stats:
            fund_stats[fund_id] = {
                "name": fund_name,
                "total_deals": 0,
                "total_invested": 0,
                "active_deals": 0,
                "pipeline_deals": 0
            }
        fund_stats[fund_id]["total_deals"] += 1
        fund_stats[fund_id]["total_invested"] += deal.get("amount", 0) or 0
        if deal.get("pipeline_stage") in ["post_completion", "ic_approved"]:
            fund_stats[fund_id]["active_deals"] += 1
        elif deal.get("pipeline_stage") not in ["lost", "post_completion"]:
            fund_stats[fund_id]["pipeline_deals"] += 1
    
    # Deal type breakdown
    deal_types = {}
    for deal in deals:
        dtype = deal.get("deal_type", "investment")
        if dtype not in deal_types:
            deal_types[dtype] = {"count": 0, "total_amount": 0}
        deal_types[dtype]["count"] += 1
        deal_types[dtype]["total_amount"] += deal.get("amount", 0) or 0
    
    # Monthly trend (last 12 months)
    monthly_trend = []
    now = datetime.now(timezone.utc)
    for i in range(11, -1, -1):
        month_start = (now - timedelta(days=30*i)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        month_end = (month_start + timedelta(days=32)).replace(day=1)
        
        month_deals = [d for d in deals if d.get("created_at") and 
                       month_start.isoformat() <= d.get("created_at", "") < month_end.isoformat()]
        
        monthly_trend.append({
            "month": month_start.strftime("%b %Y"),
            "deals": len(month_deals),
            "amount": sum(d.get("amount", 0) or 0 for d in month_deals)
        })
    
    # Overall stats
    total_pipeline_value = sum(d.get("amount", 0) or 0 for d in deals if d.get("pipeline_stage") not in ["lost", "post_completion"])
    total_invested = sum(d.get("amount", 0) or 0 for d in deals if d.get("pipeline_stage") == "post_completion")
    
    return {
        "overview": {
            "total_deals": len(deals),
            "active_pipeline": len([d for d in deals if d.get("pipeline_stage") not in ["lost", "post_completion"]]),
            "completed_deals": len([d for d in deals if d.get("pipeline_stage") == "post_completion"]),
            "lost_deals": len([d for d in deals if d.get("pipeline_stage") == "lost"]),
            "total_pipeline_value": total_pipeline_value,
            "total_invested": total_invested
        },
        "pipeline_distribution": pipeline_distribution,
        "investment_stages": investment_stages,
        "fund_performance": list(fund_stats.values()),
        "deal_types": deal_types,
        "monthly_trend": monthly_trend,
        "pipeline_stages": PIPELINE_STAGES
    }

@api_router.get("/dashboard/analytics")
async def get_dashboard_analytics(user: User = Depends(get_current_user)):
    """Get comprehensive dashboard analytics - portfolio value, team performance, funnel, velocity"""
    
    now = datetime.now(timezone.utc)
    year_start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Get all data
    deals = await db.deals.find({}, {"_id": 0}).to_list(500)
    entities = await db.entities.find({}, {"_id": 0}).to_list(500)
    
    # ========== PORTFOLIO VALUE VS COST ==========
    portfolio_deals = [d for d in deals if d.get("pipeline_stage") == "post_completion"]
    total_invested = sum(d.get("amount", 0) or 0 for d in portfolio_deals)
    total_current_value = sum(
        entities_dict.get(d.get("startup_id"), {}).get("current_value", d.get("amount", 0) or 0)
        for d in portfolio_deals
        for entities_dict in [{ e["entity_id"]: e for e in entities }]
    )
    
    # ========== DEALS THIS YEAR ==========
    deals_this_year = [
        d for d in deals 
        if d.get("created_at") and d.get("created_at") >= year_start.isoformat()
    ]
    
    # ========== FUNNEL / PIPELINE STAGES ==========
    funnel_data = []
    for stage in PIPELINE_STAGES:
        stage_deals = [d for d in deals if d.get("pipeline_stage") == stage]
        funnel_data.append({
            "stage": stage,
            "label": stage.replace("_", " ").title(),
            "count": len(stage_deals),
            "value": sum(d.get("amount", 0) or 0 for d in stage_deals)
        })
    
    # ========== TEAM LEADERBOARD ==========
    team_stats = {}
    for deal in deals:
        # Count by deal lead
        lead_id = deal.get("deal_lead_id")
        if lead_id:
            if lead_id not in team_stats:
                lead_entity = next((e for e in entities if e.get("entity_id") == lead_id), None)
                team_stats[lead_id] = {
                    "entity_id": lead_id,
                    "name": lead_entity.get("name") if lead_entity else "Unknown",
                    "deals_as_lead": 0,
                    "deals_in_team": 0,
                    "total_value": 0,
                    "completed_deals": 0,
                    "deals_this_year": 0
                }
            team_stats[lead_id]["deals_as_lead"] += 1
            team_stats[lead_id]["total_value"] += deal.get("amount", 0) or 0
            if deal.get("pipeline_stage") == "post_completion":
                team_stats[lead_id]["completed_deals"] += 1
            if deal.get("created_at") and deal.get("created_at") >= year_start.isoformat():
                team_stats[lead_id]["deals_this_year"] += 1
        
        # Count team members
        for member_id in deal.get("team_members", []):
            if member_id not in team_stats:
                member_entity = next((e for e in entities if e.get("entity_id") == member_id), None)
                team_stats[member_id] = {
                    "entity_id": member_id,
                    "name": member_entity.get("name") if member_entity else "Unknown",
                    "deals_as_lead": 0,
                    "deals_in_team": 0,
                    "total_value": 0,
                    "completed_deals": 0,
                    "deals_this_year": 0
                }
            team_stats[member_id]["deals_in_team"] += 1
    
    team_leaderboard = sorted(
        list(team_stats.values()),
        key=lambda x: (x["completed_deals"], x["deals_as_lead"], x["total_value"]),
        reverse=True
    )[:10]
    
    # ========== ORIGINATION SOURCE BREAKDOWN ==========
    origination_stats = {}
    for deal in deals:
        source = deal.get("origination_source", "other")
        if source not in origination_stats:
            origination_stats[source] = {"count": 0, "value": 0, "converted": 0}
        origination_stats[source]["count"] += 1
        origination_stats[source]["value"] += deal.get("amount", 0) or 0
        if deal.get("pipeline_stage") == "post_completion":
            origination_stats[source]["converted"] += 1
    
    origination_data = [
        {"source": k.replace("_", " ").title(), "source_id": k, **v}
        for k, v in origination_stats.items()
    ]
    
    # ========== DEAL VELOCITY (avg days in each stage) ==========
    velocity_data = {stage: [] for stage in PIPELINE_STAGES}
    
    for deal in deals:
        stage_history = deal.get("stage_history", [])
        for i, entry in enumerate(stage_history):
            stage = entry.get("stage")
            entered_at = entry.get("entered_at")
            if not stage or not entered_at:
                continue
            
            # Calculate time spent in this stage
            if i + 1 < len(stage_history):
                # Moved to next stage
                exited_at = stage_history[i + 1].get("entered_at")
                if exited_at:
                    try:
                        entered = datetime.fromisoformat(entered_at.replace("Z", "+00:00"))
                        exited = datetime.fromisoformat(exited_at.replace("Z", "+00:00"))
                        days_in_stage = (exited - entered).days
                        if stage in velocity_data and days_in_stage >= 0:
                            velocity_data[stage].append(days_in_stage)
                    except:
                        pass
    
    velocity_summary = []
    for stage in PIPELINE_STAGES:
        times = velocity_data.get(stage, [])
        avg_days = sum(times) / len(times) if times else 0
        velocity_summary.append({
            "stage": stage,
            "label": stage.replace("_", " ").title(),
            "avg_days": round(avg_days, 1),
            "sample_size": len(times)
        })
    
    # ========== MONTHLY DEAL ACTIVITY ==========
    monthly_data = []
    for i in range(11, -1, -1):
        month_start = (now - timedelta(days=30*i)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        month_end = (month_start + timedelta(days=32)).replace(day=1)
        
        month_deals = [
            d for d in deals 
            if d.get("created_at") and month_start.isoformat() <= d.get("created_at", "") < month_end.isoformat()
        ]
        
        monthly_data.append({
            "month": month_start.strftime("%b"),
            "year": month_start.strftime("%Y"),
            "deals_entered": len(month_deals),
            "value": sum(d.get("amount", 0) or 0 for d in month_deals)
        })
    
    return {
        "portfolio_summary": {
            "total_invested": total_invested,
            "current_value": total_current_value,
            "portfolio_companies": len(portfolio_deals),
            "unrealized_gain": total_current_value - total_invested,
            "moic": round(total_current_value / total_invested, 2) if total_invested > 0 else 0
        },
        "this_year": {
            "deals_entered": len(deals_this_year),
            "total_value": sum(d.get("amount", 0) or 0 for d in deals_this_year),
            "year": now.year
        },
        "funnel": funnel_data,
        "team_leaderboard": team_leaderboard,
        "origination_sources": origination_data,
        "velocity": velocity_summary,
        "monthly_activity": monthly_data,
        "total_deals": len(deals),
        "active_pipeline": len([d for d in deals if d.get("pipeline_stage") not in ["lost", "post_completion"]])
    }

# ============== BENCHMARKING & PERFORMANCE ==============

@api_router.get("/benchmarking/performance")
async def get_benchmarking_performance(user: User = Depends(get_current_user)):
    """Get performance metrics compared to industry benchmarks"""
    
    deals = await db.deals.find({}, {"_id": 0}).to_list(500)
    entities = await db.entities.find({"entity_type": "startup"}, {"_id": 0}).to_list(500)
    
    # Calculate your velocity metrics
    velocity_data = {}
    stage_transitions = [
        ("watchlist", "screening", "watchlist_to_screening"),
        ("screening", "in_dd", "screening_to_dd"),
        ("in_dd", "ic_approved", "dd_to_ic"),
        ("ic_approved", "post_completion", "ic_to_completion")
    ]
    
    for from_stage, to_stage, key in stage_transitions:
        times = []
        for deal in deals:
            history = deal.get("stage_history", [])
            from_time = None
            to_time = None
            for entry in history:
                if entry.get("stage") == from_stage:
                    from_time = entry.get("entered_at")
                elif entry.get("stage") == to_stage and from_time:
                    to_time = entry.get("entered_at")
                    break
            if from_time and to_time:
                try:
                    start = datetime.fromisoformat(from_time.replace("Z", "+00:00"))
                    end = datetime.fromisoformat(to_time.replace("Z", "+00:00"))
                    times.append((end - start).days)
                except:
                    pass
        velocity_data[key] = {
            "your_avg": round(sum(times) / len(times), 1) if times else 0,
            "benchmark": INDUSTRY_BENCHMARKS["deal_velocity"].get(key, 30),
            "sample_size": len(times),
            "vs_benchmark": "faster" if times and (sum(times)/len(times)) < INDUSTRY_BENCHMARKS["deal_velocity"].get(key, 30) else "slower"
        }
    
    # Calculate conversion rates
    conversion_data = {}
    stage_pairs = [
        ("watchlist", "screening", "watchlist_to_screening"),
        ("screening", "in_dd", "screening_to_dd"),
        ("in_dd", "ic_approved", "dd_to_ic"),
        ("ic_approved", "post_completion", "ic_to_completion")
    ]
    
    for from_stage, to_stage, key in stage_pairs:
        in_from = len([d for d in deals if d.get("stage_history") and any(h.get("stage") == from_stage for h in d.get("stage_history", []))])
        reached_to = len([d for d in deals if d.get("stage_history") and any(h.get("stage") == to_stage for h in d.get("stage_history", []))])
        your_rate = (reached_to / in_from) if in_from > 0 else 0
        benchmark_rate = INDUSTRY_BENCHMARKS["conversion_rates"].get(key, 0.3)
        conversion_data[key] = {
            "your_rate": round(your_rate * 100, 1),
            "benchmark_rate": round(benchmark_rate * 100, 1),
            "deals_entered": in_from,
            "deals_converted": reached_to,
            "vs_benchmark": "above" if your_rate > benchmark_rate else "below"
        }
    
    # Overall funnel conversion
    total_deals = len(deals)
    completed_deals = len([d for d in deals if d.get("pipeline_stage") == "post_completion"])
    overall_conversion = (completed_deals / total_deals) if total_deals > 0 else 0
    
    return {
        "velocity": velocity_data,
        "conversion_rates": conversion_data,
        "overall": {
            "total_deals": total_deals,
            "completed_deals": completed_deals,
            "conversion_rate": round(overall_conversion * 100, 1),
            "benchmark_rate": round(INDUSTRY_BENCHMARKS["conversion_rates"]["overall"] * 100, 1),
            "vs_benchmark": "above" if overall_conversion > INDUSTRY_BENCHMARKS["conversion_rates"]["overall"] else "below"
        },
        "benchmarks": INDUSTRY_BENCHMARKS
    }

# ============== GRADUATION TRACKING ==============

@api_router.get("/graduation/rates")
async def get_graduation_rates(user: User = Depends(get_current_user)):
    """Get company graduation rates (stage progression)"""
    
    entities = await db.entities.find({"entity_type": "startup"}, {"_id": 0}).to_list(500)
    deals = await db.deals.find({}, {"_id": 0}).to_list(500)
    graduations = await db.graduations.find({}, {"_id": 0}).to_list(500)
    
    # Calculate graduation metrics from deals
    stage_progression = {
        "pre_seed_to_seed": {"graduated": 0, "total": 0},
        "seed_to_series_a": {"graduated": 0, "total": 0},
        "series_a_to_series_b": {"graduated": 0, "total": 0}
    }
    
    # Group deals by startup
    startup_deals = {}
    for deal in deals:
        startup_id = deal.get("startup_id")
        if startup_id not in startup_deals:
            startup_deals[startup_id] = []
        startup_deals[startup_id].append(deal)
    
    # Check for graduations (multiple rounds)
    for startup_id, startup_deal_list in startup_deals.items():
        stages = [d.get("stage") for d in startup_deal_list]
        
        if "pre_seed" in stages:
            stage_progression["pre_seed_to_seed"]["total"] += 1
            if "seed" in stages:
                stage_progression["pre_seed_to_seed"]["graduated"] += 1
        
        if "seed" in stages:
            stage_progression["seed_to_series_a"]["total"] += 1
            if "series_a" in stages:
                stage_progression["seed_to_series_a"]["graduated"] += 1
        
        if "series_a" in stages:
            stage_progression["series_a_to_series_b"]["total"] += 1
            if "series_b" in stages:
                stage_progression["series_a_to_series_b"]["graduated"] += 1
    
    # Calculate rates
    graduation_rates = {}
    for key, data in stage_progression.items():
        rate = (data["graduated"] / data["total"]) if data["total"] > 0 else 0
        benchmark_key = key.replace("pre_seed_to_seed", "seed_to_series_a")  # Map to available benchmarks
        benchmark = INDUSTRY_BENCHMARKS["graduation_rates"].get(benchmark_key, 0.25)
        graduation_rates[key] = {
            "graduated": data["graduated"],
            "total": data["total"],
            "rate": round(rate * 100, 1),
            "benchmark_rate": round(benchmark * 100, 1),
            "vs_benchmark": "above" if rate > benchmark else "below"
        }
    
    # Recent graduations
    recent_graduations = sorted(graduations, key=lambda x: x.get("event_date", ""), reverse=True)[:10]
    
    # Calculate time to graduation
    graduation_times = []
    for startup_id, startup_deal_list in startup_deals.items():
        sorted_deals = sorted(startup_deal_list, key=lambda x: x.get("created_at", ""))
        if len(sorted_deals) >= 2:
            try:
                first_date = datetime.fromisoformat(sorted_deals[0].get("created_at", "").replace("Z", "+00:00"))
                last_date = datetime.fromisoformat(sorted_deals[-1].get("created_at", "").replace("Z", "+00:00"))
                months = (last_date - first_date).days / 30
                if months > 0:
                    graduation_times.append(months)
            except:
                pass
    
    avg_graduation_time = sum(graduation_times) / len(graduation_times) if graduation_times else 0
    
    return {
        "graduation_rates": graduation_rates,
        "recent_graduations": recent_graduations,
        "avg_time_to_graduation_months": round(avg_graduation_time, 1),
        "benchmark_time_months": INDUSTRY_BENCHMARKS["graduation_rates"]["avg_time_to_graduation_months"],
        "total_portfolio_companies": len(startup_deals),
        "companies_with_follow_on": len([s for s, deals in startup_deals.items() if len(deals) > 1])
    }

@api_router.post("/graduation/record")
async def record_graduation(
    entity_id: str,
    from_stage: str,
    to_stage: str,
    notes: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Record a company graduation event"""
    
    entity = await db.entities.find_one({"entity_id": entity_id}, {"_id": 0})
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    now = datetime.now(timezone.utc)
    graduation = {
        "event_id": f"grad_{uuid.uuid4().hex[:12]}",
        "entity_id": entity_id,
        "entity_name": entity.get("name"),
        "from_stage": from_stage,
        "to_stage": to_stage,
        "event_date": now.isoformat(),
        "notes": notes,
        "recorded_by": user.user_id
    }
    
    await db.graduations.insert_one(graduation)
    graduation.pop("_id", None)
    
    return graduation

# ============== SCHEDULED REPORTS ==============

@api_router.post("/reports/scheduled")
async def create_scheduled_report(report: ScheduledReportCreate, user: User = Depends(get_current_user)):
    """Create a new scheduled report"""
    
    now = datetime.now(timezone.utc)
    
    # Calculate next send time based on schedule
    if report.schedule == "daily":
        next_send = now + timedelta(days=1)
    elif report.schedule == "weekly":
        next_send = now + timedelta(weeks=1)
    else:  # monthly
        next_send = now + timedelta(days=30)
    
    report_doc = {
        "report_id": f"rpt_{uuid.uuid4().hex[:12]}",
        "name": report.name,
        "report_type": report.report_type,
        "schedule": report.schedule,
        "recipients": report.recipients,
        "custom_prompt": report.custom_prompt,
        "is_active": report.is_active,
        "last_sent": None,
        "next_send": next_send.isoformat(),
        "created_by": user.user_id,
        "created_at": now.isoformat()
    }
    
    await db.scheduled_reports.insert_one(report_doc)
    report_doc.pop("_id", None)
    
    return report_doc

@api_router.get("/reports/scheduled")
async def get_scheduled_reports(user: User = Depends(get_current_user)):
    """Get all scheduled reports"""
    reports = await db.scheduled_reports.find({}, {"_id": 0}).to_list(100)
    return reports

@api_router.get("/reports/templates")
async def get_report_templates(user: User = Depends(get_current_user)):
    """Get available report templates"""
    return REPORT_TEMPLATES

@api_router.patch("/reports/scheduled/{report_id}")
async def update_scheduled_report(report_id: str, update: ScheduledReportUpdate, user: User = Depends(get_current_user)):
    """Update a scheduled report"""
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    result = await db.scheduled_reports.update_one(
        {"report_id": report_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Report not found")
    
    report = await db.scheduled_reports.find_one({"report_id": report_id}, {"_id": 0})
    return report

@api_router.delete("/reports/scheduled/{report_id}")
async def delete_scheduled_report(report_id: str, user: User = Depends(get_current_user)):
    """Delete a scheduled report"""
    result = await db.scheduled_reports.delete_one({"report_id": report_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"message": "Report deleted"}

@api_router.post("/reports/generate/{report_type}")
async def generate_report(report_type: str, custom_prompt: Optional[str] = None, user: User = Depends(get_current_user)):
    """Generate a report using GPT"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Get template or use custom prompt
        template = REPORT_TEMPLATES.get(report_type, {})
        prompt = custom_prompt or template.get("prompt", "Generate a portfolio summary report.")
        
        # Gather data
        deals = await db.deals.find({}, {"_id": 0}).to_list(200)
        entities = await db.entities.find({}, {"_id": 0}).to_list(200)
        updates = await db.updates.find({}, {"_id": 0}).sort("created_at", -1).to_list(50)
        
        now = datetime.now(timezone.utc)
        week_ago = now - timedelta(days=7)
        
        # Filter recent data
        recent_deals = [d for d in deals if d.get("created_at", "") >= week_ago.isoformat()]
        recent_updates = [u for u in updates if u.get("created_at", "") >= week_ago.isoformat()]
        
        # Build context
        context = f"""
PORTFOLIO DATA (as of {now.strftime('%Y-%m-%d')}):

DEALS SUMMARY:
- Total deals: {len(deals)}
- New this week: {len(recent_deals)}
- In pipeline: {len([d for d in deals if d.get('pipeline_stage') not in ['lost', 'post_completion']])}
- Completed: {len([d for d in deals if d.get('pipeline_stage') == 'post_completion'])}
- Lost: {len([d for d in deals if d.get('pipeline_stage') == 'lost'])}

RECENT DEALS:
{[{'name': d.get('name'), 'startup': d.get('startup_name'), 'stage': d.get('pipeline_stage'), 'amount': d.get('amount'), 'lead': d.get('deal_lead_name')} for d in recent_deals[:10]]}

PIPELINE DISTRIBUTION:
{dict((stage, len([d for d in deals if d.get('pipeline_stage') == stage])) for stage in ['watchlist', 'screening', 'in_dd', 'ready_for_ic', 'ic_approved', 'post_completion', 'lost'])}

RECENT UPDATES ({len(recent_updates)} this week):
{[{'type': u.get('update_type'), 'summary': u.get('summary', u.get('content', '')[:100])} for u in recent_updates[:15]]}

PORTFOLIO COMPANIES: {len([e for e in entities if e.get('entity_type') == 'startup'])}
FUNDS: {len([e for e in entities if e.get('entity_type') == 'fund'])}

SLOW DEALS (in same stage > 30 days):
"""
        # Identify slow deals
        slow_deals = []
        for deal in deals:
            history = deal.get("stage_history", [])
            if history:
                last_entry = history[-1]
                entered_at = last_entry.get("entered_at", "")
                if entered_at:
                    try:
                        entered = datetime.fromisoformat(entered_at.replace("Z", "+00:00"))
                        days_in_stage = (now - entered).days
                        if days_in_stage > 30 and deal.get("pipeline_stage") not in ["lost", "post_completion"]:
                            slow_deals.append({
                                "name": deal.get("name"),
                                "stage": deal.get("pipeline_stage"),
                                "days": days_in_stage
                            })
                    except:
                        pass
        
        context += str(slow_deals[:10])
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"report_{uuid.uuid4().hex[:8]}",
            model="gpt-5.2",
            system_message=f"You are a portfolio analyst for NZGCP. Generate clear, actionable reports. {prompt}"
        )
        
        report_content = await asyncio.to_thread(lambda: chat.send_message(
            UserMessage(text=f"{context}\n\nGenerate the report based on the above data.")
        ))
        
        return {
            "report_type": report_type,
            "template_name": template.get("name", "Custom Report"),
            "generated_at": now.isoformat(),
            "content": report_content,
            "data_summary": {
                "total_deals": len(deals),
                "recent_deals": len(recent_deals),
                "slow_deals": len(slow_deals),
                "recent_updates": len(recent_updates)
            }
        }
        
    except Exception as e:
        logger.error(f"Report generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/reports/send/{report_id}")
async def send_report_now(report_id: str, user: User = Depends(get_current_user)):
    """Manually send a scheduled report now"""
    report = await db.scheduled_reports.find_one({"report_id": report_id}, {"_id": 0})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Generate the report
    generated = await generate_report(report.get("report_type"), report.get("custom_prompt"), user)
    
    # Send via email using Resend
    try:
        resend.api_key = os.environ.get("RESEND_API_KEY")
        sender_email = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
        
        if report.get("recipients"):
            for recipient in report["recipients"]:
                resend.Emails.send({
                    "from": sender_email,
                    "to": recipient,
                    "subject": f"Collisions Report: {report.get('name')}",
                    "html": f"""
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <div style="background: #0A1628; padding: 20px; text-align: center;">
                            <h1 style="color: #00A651; margin: 0;">Collisions by NZGCP</h1>
                            <p style="color: #94A3B8; margin: 5px 0 0 0;">{report.get('name')}</p>
                        </div>
                        <div style="padding: 20px; background: #f8fafc;">
                            <div style="white-space: pre-wrap; font-size: 14px; line-height: 1.6;">{generated['content']}</div>
                        </div>
                        <div style="background: #e2e8f0; padding: 15px; text-align: center; font-size: 12px; color: #64748b;">
                            Generated by Collisions • NZGCP Portfolio CRM
                        </div>
                    </div>
                    """
                })
        
        # Update last sent
        now = datetime.now(timezone.utc)
        await db.scheduled_reports.update_one(
            {"report_id": report_id},
            {"$set": {"last_sent": now.isoformat()}}
        )
        
        return {"message": "Report sent", "recipients": report.get("recipients"), "content": generated["content"]}
        
    except Exception as e:
        logger.error(f"Email send error: {e}")
        return {"message": "Report generated but email failed", "content": generated["content"], "error": str(e)}

# ============== WEEKLY DIGEST ==============

@api_router.post("/digest/subscribe")
async def subscribe_to_digest(request: DigestRequest, user: User = Depends(get_current_user)):
    """Subscribe to weekly digest emails"""
    subscription = {
        "user_id": user.user_id,
        "email": request.email,
        "is_active": True,
        "frequency": "weekly",
        "last_sent": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.digest_subscriptions.update_one(
        {"user_id": user.user_id},
        {"$set": subscription},
        upsert=True
    )
    
    return {"message": f"Subscribed {request.email} to weekly digest"}

@api_router.delete("/digest/unsubscribe")
async def unsubscribe_from_digest(user: User = Depends(get_current_user)):
    """Unsubscribe from digest emails"""
    await db.digest_subscriptions.update_one(
        {"user_id": user.user_id},
        {"$set": {"is_active": False}}
    )
    return {"message": "Unsubscribed from digest"}

@api_router.post("/digest/send-now")
async def send_digest_now(user: User = Depends(get_current_user)):
    """Manually trigger sending a digest email"""
    subscription = await db.digest_subscriptions.find_one(
        {"user_id": user.user_id, "is_active": True}
    )
    
    if not subscription:
        raise HTTPException(status_code=400, detail="Not subscribed to digest")
    
    # Generate digest content
    digest_content = await generate_digest_content()
    
    # Send email via Resend
    try:
        params = {
            "from": SENDER_EMAIL,
            "to": [subscription["email"]],
            "subject": f"Nexus Fund Weekly Digest - {datetime.now().strftime('%d %b %Y')}",
            "html": digest_content
        }
        
        email_result = await asyncio.to_thread(resend.Emails.send, params)
        
        # Update last_sent
        await db.digest_subscriptions.update_one(
            {"user_id": user.user_id},
            {"$set": {"last_sent": datetime.now(timezone.utc).isoformat()}}
        )
        
        return {
            "message": "Digest sent successfully",
            "email_id": email_result.get("id")
        }
    except Exception as e:
        logger.error(f"Failed to send digest: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")

async def generate_digest_content():
    """Generate HTML content for weekly digest"""
    week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
    
    # Get stats
    total_startups = await db.entities.count_documents({"entity_type": "startup"})
    total_funds = await db.entities.count_documents({"entity_type": "fund"})
    total_projects = await db.entities.count_documents({"entity_type": "project"})
    
    # Get recent updates
    recent_updates = await db.updates.find(
        {"created_at": {"$gte": week_ago}},
        {"_id": 0}
    ).sort("created_at", -1).to_list(10)
    
    # Get recent deals
    recent_deals = await db.deals.find(
        {"created_at": {"$gte": week_ago}},
        {"_id": 0}
    ).to_list(5)
    
    # Get upcoming reminders
    upcoming = await db.reminders.find(
        {"is_completed": False},
        {"_id": 0}
    ).sort("due_date", 1).to_list(5)
    
    # Get news alerts
    news_alerts = await db.news_alerts.find(
        {"created_at": {"$gte": week_ago}, "is_read": False},
        {"_id": 0}
    ).to_list(5)
    
    # Generate AI summary
    ai_summary = ""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if api_key and recent_updates:
            update_texts = [u.get("summary") or u.get("content", "")[:200] for u in recent_updates[:5]]
            chat = LlmChat(
                api_key=api_key,
                session_id=f"digest_{uuid.uuid4().hex[:8]}",
                system_message="You are a helpful assistant summarizing portfolio activity. Be concise and insightful."
            ).with_model("openai", "gpt-5.2")
            
            response = await chat.send_message(UserMessage(
                text=f"Summarize this week's portfolio activity in 2-3 sentences:\n\n{chr(10).join(update_texts)}"
            ))
            ai_summary = response
    except Exception as e:
        logger.error(f"AI summary error: {e}")
    
    # Build HTML
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0F172A; color: #F8FAFC; margin: 0; padding: 20px; }}
            .container {{ max-width: 600px; margin: 0 auto; background: #1E293B; border-radius: 16px; padding: 32px; }}
            .header {{ text-align: center; margin-bottom: 32px; }}
            .logo {{ width: 48px; height: 48px; background: linear-gradient(135deg, #14B8A6, #6366F1); border-radius: 12px; margin: 0 auto 16px; }}
            h1 {{ color: #F8FAFC; font-size: 24px; margin: 0; }}
            h2 {{ color: #14B8A6; font-size: 18px; margin: 24px 0 12px; border-bottom: 1px solid #334155; padding-bottom: 8px; }}
            .stats {{ display: flex; justify-content: space-around; margin: 24px 0; }}
            .stat {{ text-align: center; }}
            .stat-value {{ font-size: 32px; font-weight: bold; color: #14B8A6; }}
            .stat-label {{ font-size: 12px; color: #94A3B8; text-transform: uppercase; }}
            .item {{ background: #0F172A; border-radius: 8px; padding: 12px 16px; margin-bottom: 8px; }}
            .item-title {{ color: #F8FAFC; font-weight: 500; }}
            .item-meta {{ font-size: 12px; color: #64748B; margin-top: 4px; }}
            .ai-summary {{ background: linear-gradient(135deg, rgba(20,184,166,0.1), rgba(99,102,241,0.1)); border: 1px solid rgba(20,184,166,0.3); border-radius: 8px; padding: 16px; margin: 24px 0; }}
            .footer {{ text-align: center; color: #64748B; font-size: 12px; margin-top: 32px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo"></div>
                <h1>Nexus Fund Weekly Digest</h1>
                <p style="color: #94A3B8;">Week of {datetime.now().strftime('%d %B %Y')}</p>
            </div>
            
            <div class="stats">
                <div class="stat">
                    <div class="stat-value">{total_startups}</div>
                    <div class="stat-label">Startups</div>
                </div>
                <div class="stat">
                    <div class="stat-value">{total_funds}</div>
                    <div class="stat-label">Funds</div>
                </div>
                <div class="stat">
                    <div class="stat-value">{total_projects}</div>
                    <div class="stat-label">Projects</div>
                </div>
            </div>
            
            {f'<div class="ai-summary"><strong>AI Summary:</strong><br/>{ai_summary}</div>' if ai_summary else ''}
            
            <h2>Recent Updates ({len(recent_updates)})</h2>
            {''.join([f'<div class="item"><div class="item-title">{u.get("summary", u.get("content", "")[:100])}</div><div class="item-meta">{u.get("update_type", "")} • {u.get("created_at", "")[:10]}</div></div>' for u in recent_updates[:5]]) or '<p style="color: #64748B;">No recent updates</p>'}
            
            <h2>New Deals ({len(recent_deals)})</h2>
            {''.join([f'<div class="item"><div class="item-title">{d.get("name", "")}</div><div class="item-meta">{d.get("startup_name", "")} • {d.get("stage", "")} • ${d.get("amount", 0):,.0f}</div></div>' for d in recent_deals]) or '<p style="color: #64748B;">No new deals</p>'}
            
            <h2>Upcoming Reminders</h2>
            {''.join([f'<div class="item"><div class="item-title">{r.get("title", "")}</div><div class="item-meta">Due: {r.get("due_date", "")[:10]} • {r.get("priority", "")}</div></div>' for r in upcoming]) or '<p style="color: #64748B;">No upcoming reminders</p>'}
            
            {f'<h2>News Alerts ({len(news_alerts)})</h2>' + ''.join([f'<div class="item"><div class="item-title">{n.get("headline", "")}</div><div class="item-meta">{n.get("entity_name", "")} • {n.get("source", "")}</div></div>' for n in news_alerts]) if news_alerts else ''}
            
            <div class="footer">
                <p>This digest was generated by Nexus Fund CRM</p>
                <p>Manage your subscription in the app settings</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    return html

# ============== NEWS SCANNING ==============

@api_router.post("/news/scan")
async def scan_news_for_portfolio(user: User = Depends(get_current_user)):
    """Scan news for mentions of portfolio companies"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Get all entities to scan for
        entities = await db.entities.find(
            {"entity_type": {"$in": ["startup", "fund"]}},
            {"_id": 0, "entity_id": 1, "name": 1, "description": 1, "tags": 1}
        ).to_list(50)
        
        if not entities:
            return {"message": "No entities to scan", "alerts": []}
        
        # Build search context
        entity_names = [e["name"] for e in entities]
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"news_scan_{uuid.uuid4().hex[:8]}",
            system_message="""You are a news analyst for a startup investment fund. 
When given company names, imagine and generate realistic but fictional recent news items that would be relevant for an investment fund to know about. 
Focus on: funding rounds, product launches, key hires, partnerships, market developments, regulatory changes, and competitive landscape.
This is for simulation/demo purposes."""
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Generate 3-5 realistic fictional news alerts for these portfolio companies that an investment fund manager would want to know about:

Companies: {', '.join(entity_names[:20])}

For each alert provide:
- company_name: the company this relates to
- headline: news headline
- summary: 1-2 sentence summary
- source: fictional but realistic news source
- relevance_score: 0.5-1.0 based on importance

Format as JSON array: [{{"company_name": "...", "headline": "...", "summary": "...", "source": "...", "relevance_score": 0.8}}]"""

        response = await chat.send_message(UserMessage(text=prompt))
        
        # Parse response
        import json
        import re
        json_match = re.search(r'\[.*\]', response, re.DOTALL)
        if not json_match:
            return {"message": "No news found", "alerts": []}
        
        alerts_raw = json.loads(json_match.group())
        
        # Save alerts to database
        entity_map = {e["name"].lower(): e for e in entities}
        saved_alerts = []
        now = datetime.now(timezone.utc)
        
        for alert in alerts_raw[:5]:
            entity = entity_map.get(alert.get("company_name", "").lower())
            if not entity:
                # Try partial match
                for name, ent in entity_map.items():
                    if alert.get("company_name", "").lower() in name or name in alert.get("company_name", "").lower():
                        entity = ent
                        break
            
            if entity:
                alert_doc = {
                    "alert_id": f"news_{uuid.uuid4().hex[:12]}",
                    "entity_id": entity["entity_id"],
                    "entity_name": entity["name"],
                    "headline": alert.get("headline", ""),
                    "summary": alert.get("summary", ""),
                    "source": alert.get("source", "News Source"),
                    "url": None,
                    "relevance_score": float(alert.get("relevance_score", 0.5)),
                    "is_read": False,
                    "created_at": now.isoformat()
                }
                await db.news_alerts.insert_one(alert_doc)
                alert_doc.pop("_id", None)
                saved_alerts.append(alert_doc)
        
        return {
            "message": f"Found {len(saved_alerts)} news alerts",
            "alerts": saved_alerts
        }
    except Exception as e:
        logger.error(f"News scan error: {e}")
        raise HTTPException(status_code=500, detail=f"News scan failed: {str(e)}")

@api_router.get("/news/alerts")
async def get_news_alerts(
    entity_id: Optional[str] = None,
    unread_only: bool = False,
    user: User = Depends(get_current_user)
):
    """Get news alerts"""
    query = {}
    if entity_id:
        query["entity_id"] = entity_id
    if unread_only:
        query["is_read"] = False
    
    alerts = await db.news_alerts.find(query, {"_id": 0}).sort("created_at", -1).to_list(50)
    return alerts

@api_router.patch("/news/alerts/{alert_id}/read")
async def mark_alert_read(alert_id: str, user: User = Depends(get_current_user)):
    """Mark a news alert as read"""
    result = await db.news_alerts.update_one(
        {"alert_id": alert_id},
        {"$set": {"is_read": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert marked as read"}

# ============== GLOBAL AI SEARCH ==============

@api_router.post("/search/ai")
async def ai_search(query: SearchQuery, user: User = Depends(get_current_user)):
    """AI-powered global search that understands natural language queries"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Gather all data for context
        entities = await db.entities.find({}, {"_id": 0}).to_list(200)
        deals = await db.deals.find({}, {"_id": 0}).to_list(100)
        connections = await db.connections.find({}, {"_id": 0}).to_list(200)
        updates = await db.updates.find({}, {"_id": 0}).sort("created_at", -1).to_list(50)
        market_deals = await db.market_deals.find({}, {"_id": 0}).to_list(100)
        
        # Build context
        context = f"""
You are a helpful CRM assistant for NZGCP (New Zealand Growth Capital Partners). Their portfolio CRM is called "Collisions".
Answer the user's question based on this database information:

ENTITIES ({len(entities)} total):
{[{'name': e.get('name'), 'type': e.get('entity_type'), 'tier': e.get('tier'), 'status': e.get('status'), 'tags': e.get('tags', []), 'description': e.get('description', '')[:200]} for e in entities[:50]]}

DEALS ({len(deals)} total):
{[{'name': d.get('name'), 'startup': d.get('startup_name'), 'fund': d.get('fund_name'), 'stage': d.get('stage'), 'pipeline': d.get('pipeline_stage'), 'amount': d.get('amount')} for d in deals[:30]]}

CONNECTIONS ({len(connections)} total):
{[{'from': c.get('from_entity_id'), 'to': c.get('to_entity_id'), 'type': c.get('relationship_type'), 'strength': c.get('strength')} for c in connections[:30]]}

MARKET DEALS ({len(market_deals)} total):
{[{'company': m.get('company_name'), 'investors': m.get('investor_names'), 'stage': m.get('stage'), 'amount': m.get('amount')} for m in market_deals[:30]]}

RECENT UPDATES:
{[{'entity': u.get('entity_id'), 'type': u.get('update_type'), 'summary': u.get('summary', u.get('content', '')[:100])} for u in updates[:20]]}

Provide a helpful, detailed answer. If you find relevant entities, list them. Suggest follow-up actions if appropriate.
"""
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"search_{uuid.uuid4().hex[:8]}",
            model="gpt-5.2",
            system_message=context
        )
        
        response = await asyncio.to_thread(lambda: chat.send_message(
            UserMessage(text=query.query)
        ))
        
        # Also do a text search for results
        search_results = []
        
        # Search entities
        for e in entities:
            if query.query.lower() in str(e).lower():
                search_results.append({
                    "result_type": "entity",
                    "item": e,
                    "relevance": "high" if query.query.lower() in e.get("name", "").lower() else "medium"
                })
        
        # Search deals
        for d in deals:
            if query.query.lower() in str(d).lower():
                search_results.append({
                    "result_type": "deal",
                    "item": d,
                    "relevance": "high" if query.query.lower() in d.get("name", "").lower() else "medium"
                })
        
        return {
            "query": query.query,
            "answer": response,
            "results": search_results[:20],
            "suggested_actions": []
        }
        
    except Exception as e:
        logger.error(f"AI search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============== TEAR SHEET & DOCUMENTS ==============

@api_router.get("/entities/{entity_id}/tearsheet")
async def get_entity_tearsheet(entity_id: str, user: User = Depends(get_current_user)):
    """Get comprehensive tear sheet for an entity"""
    entity = await db.entities.find_one({"entity_id": entity_id}, {"_id": 0})
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    # Get related deals
    deals = await db.deals.find(
        {"$or": [{"startup_id": entity_id}, {"fund_id": entity_id}]},
        {"_id": 0}
    ).to_list(50)
    
    # Get documents
    documents = await db.documents.find({"entity_id": entity_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    
    # Get updates
    updates = await db.updates.find({"entity_id": entity_id}, {"_id": 0}).sort("created_at", -1).to_list(20)
    
    # Get connections
    connections = await db.connections.find(
        {"$or": [{"from_entity_id": entity_id}, {"to_entity_id": entity_id}]},
        {"_id": 0}
    ).to_list(50)
    
    # Get relationship owner details
    owner = None
    if entity.get("relationship_owner_id"):
        owner = await db.entities.find_one(
            {"entity_id": entity.get("relationship_owner_id")},
            {"_id": 0, "entity_id": 1, "name": 1}
        )
    
    # Calculate total invested from deals
    total_invested = sum(d.get("amount", 0) or 0 for d in deals if d.get("pipeline_stage") == "post_completion")
    
    return {
        "entity": entity,
        "relationship_owner": owner,
        "total_invested": total_invested,
        "deals": deals,
        "documents": documents,
        "recent_updates": updates,
        "connections": connections,
        "connection_count": len(connections),
        "deal_count": len(deals)
    }

@api_router.post("/entities/{entity_id}/strategy-review")
async def generate_strategy_review(entity_id: str, user: User = Depends(get_current_user)):
    """Generate AI strategy review for an entity"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        entity = await db.entities.find_one({"entity_id": entity_id}, {"_id": 0})
        if not entity:
            raise HTTPException(status_code=404, detail="Entity not found")
        
        # Get all related data
        deals = await db.deals.find(
            {"$or": [{"startup_id": entity_id}, {"fund_id": entity_id}]},
            {"_id": 0}
        ).to_list(20)
        
        updates = await db.updates.find({"entity_id": entity_id}, {"_id": 0}).sort("created_at", -1).to_list(20)
        
        context = f"""
Analyze this portfolio company and provide a strategic investment review:

COMPANY: {entity.get('name')}
TYPE: {entity.get('entity_type')}
DESCRIPTION: {entity.get('description')}
TIER: {entity.get('tier')} (1=highest priority, 5=lowest)
STATUS: {entity.get('status')}
TAGS: {entity.get('tags')}
INVESTMENT THESIS: {entity.get('investment_thesis', 'Not documented')}
KEY RISKS: {entity.get('key_risks', 'Not documented')}

DEALS ({len(deals)}):
{[{'name': d.get('name'), 'stage': d.get('stage'), 'amount': d.get('amount'), 'status': d.get('pipeline_stage')} for d in deals]}

RECENT UPDATES ({len(updates)}):
{[{'type': u.get('update_type'), 'summary': u.get('summary', u.get('content', '')[:200]), 'date': u.get('created_at')} for u in updates[:10]]}

Provide:
1. Overall assessment of progress against investment thesis
2. Key achievements and milestones
3. Areas of concern or risk
4. Recommended next steps
5. Relationship health assessment
"""
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"strategy_{uuid.uuid4().hex[:8]}",
            model="gpt-5.2",
            system_message="You are an experienced venture capital analyst. Provide concise, actionable investment reviews."
        )
        
        review = await asyncio.to_thread(lambda: chat.send_message(
            UserMessage(text=context)
        ))
        
        # Save the review
        now = datetime.now(timezone.utc).isoformat()
        await db.entities.update_one(
            {"entity_id": entity_id},
            {"$set": {"strategy_review": review, "strategy_review_date": now, "updated_at": now}}
        )
        
        return {"review": review, "generated_at": now}
        
    except Exception as e:
        logger.error(f"Strategy review error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/entities/{entity_id}/documents")
async def add_document(entity_id: str, document: DocumentCreate, user: User = Depends(get_current_user)):
    """Add a document to an entity"""
    entity = await db.entities.find_one({"entity_id": entity_id})
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    now = datetime.now(timezone.utc)
    doc = {
        "document_id": f"doc_{uuid.uuid4().hex[:12]}",
        "entity_id": entity_id,
        "document_type": document.document_type,
        "title": document.title,
        "content": document.content,
        "file_url": document.file_url,
        "external_url": document.external_url,
        "created_by": user.user_id,
        "created_at": now.isoformat()
    }
    await db.documents.insert_one(doc)
    
    # Update last contact date
    await db.entities.update_one(
        {"entity_id": entity_id},
        {"$set": {"last_contact_date": now.isoformat(), "updated_at": now.isoformat()}}
    )
    
    doc.pop("_id", None)
    return doc

@api_router.get("/entities/{entity_id}/documents")
async def get_entity_documents(entity_id: str, user: User = Depends(get_current_user)):
    """Get all documents for an entity"""
    documents = await db.documents.find({"entity_id": entity_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return documents

@api_router.delete("/documents/{document_id}")
async def delete_document(document_id: str, user: User = Depends(get_current_user)):
    """Delete a document"""
    result = await db.documents.delete_one({"document_id": document_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"message": "Document deleted"}

# ============== DEAL SCORING ==============

@api_router.post("/deals/{deal_id}/score")
async def score_deal(deal_id: str, score: DealScoreCreate, user: User = Depends(get_current_user)):
    """Add a score assessment to a deal"""
    deal = await db.deals.find_one({"deal_id": deal_id})
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    # Calculate total score (average)
    scores = [score.founders_score, score.product_score, score.traction_score, 
              score.moat_score, score.esg_score, score.market_score]
    total_score = sum(scores) / len(scores)
    
    now = datetime.now(timezone.utc)
    
    # Save to score history
    score_entry = {
        "score_id": f"score_{uuid.uuid4().hex[:12]}",
        "deal_id": deal_id,
        "founders_score": score.founders_score,
        "product_score": score.product_score,
        "traction_score": score.traction_score,
        "moat_score": score.moat_score,
        "esg_score": score.esg_score,
        "market_score": score.market_score,
        "total_score": total_score,
        "notes": score.notes,
        "created_by": user.user_id,
        "created_at": now.isoformat()
    }
    await db.deal_scores.insert_one(score_entry)
    
    # Update deal with latest scores
    await db.deals.update_one(
        {"deal_id": deal_id},
        {"$set": {
            "founders_score": score.founders_score,
            "product_score": score.product_score,
            "traction_score": score.traction_score,
            "moat_score": score.moat_score,
            "esg_score": score.esg_score,
            "market_score": score.market_score,
            "total_score": total_score,
            "updated_at": now.isoformat()
        }}
    )
    
    score_entry.pop("_id", None)
    return score_entry

@api_router.get("/deals/{deal_id}/score-history")
async def get_deal_score_history(deal_id: str, user: User = Depends(get_current_user)):
    """Get score history for a deal to track changes over time"""
    scores = await db.deal_scores.find(
        {"deal_id": deal_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return scores

# ============== COMPANY-DEAL LINKING ==============

@api_router.get("/entities/{entity_id}/deals")
async def get_entity_deals(entity_id: str, include_potential: bool = True, user: User = Depends(get_current_user)):
    """Get all deals linked to an entity (as startup or fund)"""
    query = {"$or": [{"startup_id": entity_id}, {"fund_id": entity_id}]}
    if not include_potential:
        query["deal_type"] = {"$ne": "potential"}
    
    deals = await db.deals.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return deals

# ============== MARKET DEALS ==============

@api_router.post("/market-deals")
async def create_market_deal(deal: MarketDealCreate, user: User = Depends(get_current_user)):
    """Create a market deal record"""
    now = datetime.now(timezone.utc)
    deal_doc = {
        "market_deal_id": f"mkt_{uuid.uuid4().hex[:12]}",
        **deal.model_dump(),
        "deal_date": deal.deal_date.isoformat() if deal.deal_date else None,
        "created_by": user.user_id,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    await db.market_deals.insert_one(deal_doc)
    deal_doc.pop("_id", None)
    return deal_doc

@api_router.get("/market-deals")
async def get_market_deals(
    stage: Optional[str] = None,
    sector: Optional[str] = None,
    investor: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get market deals with optional filtering"""
    query = {}
    if stage:
        query["stage"] = stage
    if sector:
        query["sector"] = {"$regex": sector, "$options": "i"}
    if investor:
        query["$or"] = [
            {"investor_names": {"$regex": investor, "$options": "i"}},
            {"lead_investor": {"$regex": investor, "$options": "i"}}
        ]
    
    deals = await db.market_deals.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return deals

@api_router.get("/market-deals/{deal_id}")
async def get_market_deal(deal_id: str, user: User = Depends(get_current_user)):
    """Get a specific market deal"""
    deal = await db.market_deals.find_one({"market_deal_id": deal_id}, {"_id": 0})
    if not deal:
        raise HTTPException(status_code=404, detail="Market deal not found")
    return deal

@api_router.patch("/market-deals/{deal_id}")
async def update_market_deal(deal_id: str, update: MarketDealUpdate, user: User = Depends(get_current_user)):
    """Update a market deal"""
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    if "deal_date" in update_data and isinstance(update_data["deal_date"], datetime):
        update_data["deal_date"] = update_data["deal_date"].isoformat()
    
    result = await db.market_deals.update_one({"market_deal_id": deal_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Market deal not found")
    
    deal = await db.market_deals.find_one({"market_deal_id": deal_id}, {"_id": 0})
    return deal

@api_router.delete("/market-deals/{deal_id}")
async def delete_market_deal(deal_id: str, user: User = Depends(get_current_user)):
    """Delete a market deal"""
    result = await db.market_deals.delete_one({"market_deal_id": deal_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Market deal not found")
    return {"message": "Market deal deleted"}

@api_router.get("/market-deals/analytics/summary")
async def get_market_analytics(user: User = Depends(get_current_user)):
    """Get analytics on market deals - who's doing the most deals"""
    deals = await db.market_deals.find({}, {"_id": 0}).to_list(500)
    
    # Investor activity
    investor_stats = {}
    for deal in deals:
        for investor in deal.get("investor_names", []):
            if investor not in investor_stats:
                investor_stats[investor] = {"total_deals": 0, "by_stage": {}, "total_amount": 0}
            investor_stats[investor]["total_deals"] += 1
            stage = deal.get("stage", "unknown")
            investor_stats[investor]["by_stage"][stage] = investor_stats[investor]["by_stage"].get(stage, 0) + 1
            investor_stats[investor]["total_amount"] += deal.get("amount", 0) or 0
    
    # Sort by total deals
    top_investors = sorted(
        [{"name": k, **v} for k, v in investor_stats.items()],
        key=lambda x: x["total_deals"],
        reverse=True
    )[:20]
    
    # Stage distribution
    stage_distribution = {}
    for deal in deals:
        stage = deal.get("stage", "unknown")
        if stage not in stage_distribution:
            stage_distribution[stage] = {"count": 0, "total_amount": 0}
        stage_distribution[stage]["count"] += 1
        stage_distribution[stage]["total_amount"] += deal.get("amount", 0) or 0
    
    # Sector distribution
    sector_distribution = {}
    for deal in deals:
        sector = deal.get("sector", "Unknown")
        if sector:
            if sector not in sector_distribution:
                sector_distribution[sector] = {"count": 0, "total_amount": 0}
            sector_distribution[sector]["count"] += 1
            sector_distribution[sector]["total_amount"] += deal.get("amount", 0) or 0
    
    # Monthly trend
    monthly_trend = {}
    for deal in deals:
        if deal.get("deal_date"):
            month = deal["deal_date"][:7]  # YYYY-MM
            if month not in monthly_trend:
                monthly_trend[month] = {"count": 0, "total_amount": 0}
            monthly_trend[month]["count"] += 1
            monthly_trend[month]["total_amount"] += deal.get("amount", 0) or 0
    
    return {
        "total_deals": len(deals),
        "total_amount": sum(d.get("amount", 0) or 0 for d in deals),
        "top_investors": top_investors,
        "stage_distribution": stage_distribution,
        "sector_distribution": sector_distribution,
        "monthly_trend": dict(sorted(monthly_trend.items()))
    }

# ============== SIMPLE SEARCH ==============

@api_router.get("/search")
async def search_all(q: str, user: User = Depends(get_current_user)):
    """Global search across entities and updates"""
    results = {"entities": [], "updates": []}
    
    # Search entities
    entities = await db.entities.find(
        {"$or": [
            {"name": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
            {"tags": {"$regex": q, "$options": "i"}}
        ]},
        {"_id": 0}
    ).to_list(20)
    results["entities"] = entities
    
    # Search updates
    updates = await db.updates.find(
        {"$or": [
            {"content": {"$regex": q, "$options": "i"}},
            {"summary": {"$regex": q, "$options": "i"}}
        ]},
        {"_id": 0}
    ).to_list(20)
    results["updates"] = updates
    
    return results

# ============== ROOT ENDPOINT ==============

@api_router.get("/")
async def root():
    return {"message": "Collisions by NZGCP - Portfolio CRM API", "version": "1.0.0"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
