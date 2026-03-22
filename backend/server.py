from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Request, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import httpx
import aiofiles
import tempfile

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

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
    entity_type: str  # startup, fund, investor, expert, director, adviser, stakeholder, individual
    description: Optional[str] = None
    tags: List[str] = []
    metadata: Dict[str, Any] = {}
    connections: List[str] = []  # List of entity_ids this entity is connected to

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
    metadata: Optional[Dict[str, Any]] = None
    connections: Optional[List[str]] = None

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
    relationship_type: str  # investor_in, advisor_to, founder_of, works_at, knows, etc.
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
        "metadata": entity.metadata,
        "connections": entity.connections,
        "created_by": user.user_id,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    await db.entities.insert_one(entity_doc)
    entity_doc.pop("_id", None)
    return Entity(**entity_doc)

@api_router.get("/entities", response_model=List[Entity])
async def get_entities(
    entity_type: Optional[str] = None,
    search: Optional[str] = None,
    tags: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Get all entities with optional filtering"""
    query = {}
    if entity_type:
        query["entity_type"] = entity_type
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    if tags:
        tag_list = tags.split(",")
        query["tags"] = {"$in": tag_list}
    
    entities = await db.entities.find(query, {"_id": 0}).to_list(1000)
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
    update_data = {k: v for k, v in entity_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.entities.update_one(
        {"entity_id": entity_id},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Entity not found")
    
    entity = await db.entities.find_one({"entity_id": entity_id}, {"_id": 0})
    return Entity(**entity)

@api_router.delete("/entities/{entity_id}")
async def delete_entity(entity_id: str, user: User = Depends(get_current_user)):
    """Delete an entity"""
    result = await db.entities.delete_one({"entity_id": entity_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Entity not found")
    # Also delete related updates and connections
    await db.updates.delete_many({"entity_id": entity_id})
    await db.connections.delete_many({"$or": [{"from_entity_id": entity_id}, {"to_entity_id": entity_id}]})
    return {"message": "Entity deleted"}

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
        "total_people": await db.entities.count_documents({"entity_type": {"$in": ["investor", "expert", "director", "adviser", "stakeholder", "individual"]}}),
        "total_updates": await db.updates.count_documents({}),
        "total_connections": await db.connections.count_documents({}),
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
    
    # Get recent activity
    recent_updates = await db.updates.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)
    stats["recent_activity"] = recent_updates
    
    return stats

# ============== SEARCH ==============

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
    return {"message": "Nexus Fund CRM API", "version": "1.0.0"}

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
