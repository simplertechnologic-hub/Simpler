from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File, Query, Response
from fastapi.security import HTTPBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import requests as sync_requests
from pathlib import Path
from typing import List, Optional
from datetime import datetime, timezone
from pydantic import BaseModel, EmailStr, Field, ConfigDict

from auth import (
    get_password_hash, verify_password, create_access_token, get_current_user
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="ImobCRM API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============ MODELS ============
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str
    role: str = "corretor"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class LeadCreate(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    status: str = "novo-lead"
    origin: str = "whatsapp"
    property_interest: Optional[str] = None
    budget_range: Optional[str] = None
    assigned_broker_id: Optional[str] = None
    priority: str = "medium"

class LeadUpdate(BaseModel):
    status: Optional[str] = None
    property_interest: Optional[str] = None
    budget_range: Optional[str] = None
    next_action: Optional[str] = None
    assigned_broker_id: Optional[str] = None

class ActivityCreate(BaseModel):
    lead_id: str
    activity_type: str
    description: str

class SaleCreate(BaseModel):
    lead_id: str
    property_name: str
    vgv: float
    commission_rate: float
    region: str
    developer: str
    client_name: str
    broker_name: Optional[str] = None

class CoachRequest(BaseModel):
    role: str = "corretor"

# ============ OBJECT STORAGE ============
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "imobcrm"
storage_key = None

def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    try:
        resp = sync_requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
        resp.raise_for_status()
        storage_key = resp.json()["storage_key"]
        logger.info("Object storage initialized")
        return storage_key
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
        return None

def put_object(path, data, content_type):
    key = init_storage()
    if not key:
        raise HTTPException(status_code=500, detail="Storage not available")
    resp = sync_requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path):
    key = init_storage()
    if not key:
        raise HTTPException(status_code=500, detail="Storage not available")
    resp = sync_requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ============ COACH IA ============
async def generate_coach_analysis(role, user_id):
    from emergentintegrations.llm.chat import LlmChat, UserMessage

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="AI key not configured")

    # Gather real data for context
    leads_count = await db.leads.count_documents({"assigned_broker_id": user_id} if role == "corretor" else {})
    sales_count = await db.sales.count_documents({"broker_id": user_id} if role == "corretor" else {})
    activities_count = await db.activities.count_documents({"broker_id": user_id} if role == "corretor" else {})

    if role == "corretor":
        system_msg = """Você é um Coach de Performance Imobiliária especializado. Analise os dados do corretor e forneça:
1. Pontos Fortes (3-4 itens sobre: atendimento, follow-up, fechamento, conversão, agendamento)
2. Pontos a Melhorar (3 itens específicos)
3. Sugestões Práticas (4 estratégias acionáveis)
4. Conteúdos Recomendados (4 itens: vídeos, livros, cursos relevantes para corretores imobiliários)
5. Tipos de Clientes com Maior Conversão (3 perfis)
6. Incorporadoras com Melhor Performance (2-3 nomes)

Responda em JSON com as chaves: strengths, weaknesses, suggestions, content (array de {type, title, source}), bestClients, bestDevelopers.
Seja específico e prático. Use referências brasileiras."""

        user_msg = f"Dados do corretor: {leads_count} leads, {sales_count} vendas, {activities_count} atividades registradas. Taxa de conversão estimada: {round(sales_count/max(leads_count,1)*100, 1)}%."
    else:
        system_msg = """Você é um Coach de Gestão e Liderança Imobiliária. Analise os dados da equipe e forneça:
1. Pontos Fortes da Equipe (3-4 itens)
2. Gargalos Identificados (3 itens)
3. Sugestões de Gestão (4 estratégias para melhorar performance da equipe)
4. Conteúdos Recomendados (4 itens: incluir referências como G4 Educação, Pablo Marçal, livros de liderança)

Responda em JSON com as chaves: strengths, weaknesses, suggestions, content (array de {type, title, source}).
Seja específico e prático. Foco em gestão de equipe comercial imobiliária."""

        user_msg = f"Dados da operação: {leads_count} leads totais, {sales_count} vendas totais, {activities_count} atividades registradas. Equipe com múltiplos corretores."

    chat = LlmChat(api_key=api_key, session_id=f"coach-{user_id}-{uuid.uuid4()}", system_message=system_msg)
    chat.with_model("openai", "gpt-4o")

    response = await chat.send_message(UserMessage(text=user_msg))

    # Try to parse JSON from response
    import json
    try:
        # Extract JSON from response
        text = response
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0]
        elif "```" in text:
            text = text.split("```")[1].split("```")[0]
        return json.loads(text.strip())
    except Exception:
        # Return structured fallback
        return {
            "strengths": ["Boa performance geral", "Equipe engajada", "Processos bem definidos"],
            "weaknesses": ["Follow-up pode melhorar", "Tempo de resposta precisa diminuir"],
            "suggestions": ["Implementar rotina diária de contatos", "Criar metas semanais", "Fazer reuniões rápidas de alinhamento", "Investir em treinamento contínuo"],
            "content": [
                {"type": "Vídeo", "title": "Vendas de Alto Impacto", "source": "G4 Educação"},
                {"type": "Livro", "title": "Os 7 Hábitos das Pessoas Eficazes", "source": "Stephen Covey"},
                {"type": "Curso", "title": "Liderança Comercial", "source": "G4 Educação"},
                {"type": "Vídeo", "title": "Mentalidade de Campeão", "source": "Pablo Marçal"}
            ],
            "raw_response": response
        }

# ============ STARTUP ============
@app.on_event("startup")
async def startup():
    init_storage()
    await seed_data()

async def seed_data():
    """Seed initial data if database is empty"""
    user_count = await db.users.count_documents({})
    if user_count > 0:
        return

    logger.info("Seeding initial data...")

    # Create admin user
    admin_id = str(uuid.uuid4())
    admin = {
        "id": admin_id, "name": "Administrador", "email": "adm@gmail.com",
        "password": get_password_hash("adm1234"), "phone": "+5511900000000",
        "role": "admin", "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(admin)

    # Create broker users
    brokers = [
        {"id": str(uuid.uuid4()), "name": "Ana Rodrigues", "email": "corretor@gmail.com", "password": get_password_hash("corretor1234"), "phone": "+5511911111111", "role": "corretor"},
        {"id": str(uuid.uuid4()), "name": "Pedro Santos", "email": "pedro@imobcrm.com", "password": get_password_hash("pedro1234"), "phone": "+5511922222222", "role": "corretor"},
        {"id": str(uuid.uuid4()), "name": "Maria Oliveira", "email": "maria@imobcrm.com", "password": get_password_hash("maria1234"), "phone": "+5511933333333", "role": "corretor"},
    ]
    for b in brokers:
        b["created_at"] = datetime.now(timezone.utc).isoformat()
        await db.users.insert_one(b)

    broker_ids = [b["id"] for b in brokers]
    broker_names = [b["name"] for b in brokers]

    # Create leads
    leads_data = [
        {"name": "João Pereira", "phone": "(11) 98765-4321", "origin": "whatsapp", "status": "novo-lead", "property_interest": "Residencial Parque das Flores", "assigned_broker_id": broker_ids[0], "priority": "high"},
        {"name": "Fernanda Costa", "phone": "(11) 91234-5678", "origin": "site", "status": "novo-lead", "property_interest": "Edifício Aurora", "assigned_broker_id": broker_ids[1], "priority": "medium"},
        {"name": "André Barbosa", "phone": "(11) 98765-6543", "origin": "whatsapp", "status": "novo-lead", "property_interest": "", "assigned_broker_id": broker_ids[0], "priority": "low"},
        {"name": "Roberto Lima", "phone": "(21) 99876-5432", "origin": "indicacao", "status": "contato", "property_interest": "", "assigned_broker_id": broker_ids[0], "priority": "medium"},
        {"name": "Patrícia Almeida", "phone": "(11) 97654-3210", "origin": "whatsapp", "status": "contato", "property_interest": "", "assigned_broker_id": broker_ids[2], "priority": "high"},
        {"name": "Marcos Souza", "phone": "(11) 93456-7890", "origin": "portal", "status": "visita", "property_interest": "Condomínio Vista Verde", "assigned_broker_id": broker_ids[1], "priority": "high"},
        {"name": "Luciana Ferreira", "phone": "(21) 98765-1234", "origin": "whatsapp", "status": "visita", "property_interest": "", "assigned_broker_id": broker_ids[0], "priority": "medium"},
        {"name": "Ricardo Mendes", "phone": "(11) 92345-6789", "origin": "site", "status": "proposta", "property_interest": "Edifício Aurora", "assigned_broker_id": broker_ids[2], "priority": "high"},
        {"name": "Juliana Martins", "phone": "(21) 93456-1234", "origin": "portal", "status": "proposta", "property_interest": "", "assigned_broker_id": broker_ids[0], "priority": "medium"},
    ]
    for ld in leads_data:
        ld["id"] = str(uuid.uuid4())
        ld["email"] = ""
        ld["budget_range"] = ""
        ld["next_action"] = ""
        ld["created_at"] = datetime.now(timezone.utc).isoformat()
        ld["last_contact"] = None
        await db.leads.insert_one(ld)

    # Create sales for ranking
    now = datetime.now(timezone.utc)
    sales_data = [
        {"broker_id": broker_ids[0], "broker_name": broker_names[0], "client_name": "Marcos Souza", "property_name": "Condomínio Vista Verde - Apt 42", "vgv": 680000, "commission_rate": 3.0, "region": "Zona Sul", "developer": "MRV"},
        {"broker_id": broker_ids[0], "broker_name": broker_names[0], "client_name": "Carlos Lima", "property_name": "Edifício Aurora - Apt 301", "vgv": 520000, "commission_rate": 3.0, "region": "Zona Oeste", "developer": "Cyrela"},
        {"broker_id": broker_ids[1], "broker_name": broker_names[1], "client_name": "Ricardo Lima", "property_name": "Edifício Aurora - Apt 1201", "vgv": 520000, "commission_rate": 3.0, "region": "Zona Sul", "developer": "MRV"},
        {"broker_id": broker_ids[2], "broker_name": broker_names[2], "client_name": "Juliana Martins", "property_name": "Residencial Parque das Flores - Casa 15", "vgv": 450000, "commission_rate": 2.5, "region": "Centro", "developer": "Eztec"},
        {"broker_id": broker_ids[1], "broker_name": broker_names[1], "client_name": "Fernando Costa", "property_name": "Apt Vila Olímpia 802", "vgv": 380000, "commission_rate": 3.0, "region": "Zona Sul", "developer": "MRV"},
    ]
    for sd in sales_data:
        sd["id"] = str(uuid.uuid4())
        sd["lead_id"] = str(uuid.uuid4())
        sd["commission_amount"] = sd["vgv"] * sd["commission_rate"] / 100
        sd["sale_date"] = now.isoformat()
        sd["month"] = now.month
        sd["year"] = now.year
        await db.sales.insert_one(sd)

    # Create activities
    for i, ld in enumerate(leads_data[:5]):
        for j in range(2):
            act = {
                "id": str(uuid.uuid4()),
                "lead_id": ld["id"],
                "broker_id": ld["assigned_broker_id"],
                "activity_type": ["call", "whatsapp", "visit", "note"][j % 4],
                "description": ["Ligação de contato", "Mensagem WhatsApp enviada", "Visita agendada", "Observação registrada"][j % 4],
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.activities.insert_one(act)

    logger.info("Seed data created successfully")

# ============ AUTH ROUTES ============
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id, "name": user_data.name, "email": user_data.email,
        "password": get_password_hash(user_data.password),
        "phone": user_data.phone, "role": user_data.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)

    token = create_access_token(data={"sub": user_id, "email": user_data.email, "role": user_data.role, "name": user_data.name})
    user_doc.pop("password")
    user_doc.pop("_id", None)
    return {"access_token": token, "token_type": "bearer", "user": user_doc}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    user_doc.pop('password')
    token = create_access_token(data={"sub": user_doc["id"], "email": user_doc["email"], "role": user_doc["role"], "name": user_doc["name"]})
    return {"access_token": token, "token_type": "bearer", "user": user_doc}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['sub']}, {"_id": 0, "password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return user_doc

# ============ LEADS ROUTES ============
@api_router.get("/leads")
async def get_leads(current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user['role'] == 'corretor':
        query['assigned_broker_id'] = current_user['sub']
    leads = await db.leads.find(query, {"_id": 0}).to_list(1000)
    return leads

@api_router.get("/leads/{lead_id}")
async def get_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@api_router.post("/leads")
async def create_lead(data: LeadCreate, current_user: dict = Depends(get_current_user)):
    lead_doc = data.model_dump()
    lead_doc["id"] = str(uuid.uuid4())
    lead_doc["created_at"] = datetime.now(timezone.utc).isoformat()
    lead_doc["last_contact"] = None
    lead_doc["next_action"] = ""
    if not lead_doc.get("assigned_broker_id"):
        lead_doc["assigned_broker_id"] = current_user["sub"]
    await db.leads.insert_one(lead_doc)
    lead_doc.pop("_id", None)
    return lead_doc

@api_router.put("/leads/{lead_id}")
async def update_lead(lead_id: str, data: LeadUpdate, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    await db.leads.update_one({"id": lead_id}, {"$set": update_data})
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    return lead

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"status": "deleted"}

# ============ ACTIVITIES ROUTES ============
@api_router.get("/activities/{lead_id}")
async def get_activities(lead_id: str, current_user: dict = Depends(get_current_user)):
    activities = await db.activities.find({"lead_id": lead_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return activities

@api_router.post("/activities")
async def create_activity(data: ActivityCreate, current_user: dict = Depends(get_current_user)):
    act_doc = {
        "id": str(uuid.uuid4()),
        "lead_id": data.lead_id,
        "broker_id": current_user["sub"],
        "activity_type": data.activity_type,
        "description": data.description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.activities.insert_one(act_doc)
    act_doc.pop("_id", None)
    # Update lead last_contact
    await db.leads.update_one({"id": data.lead_id}, {"$set": {"last_contact": act_doc["created_at"]}})
    return act_doc

# ============ SALES / RANKING / COMMISSIONS ============
@api_router.get("/sales")
async def get_sales(current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user['role'] == 'corretor':
        query['broker_id'] = current_user['sub']
    sales = await db.sales.find(query, {"_id": 0}).to_list(1000)
    return sales

@api_router.post("/sales")
async def create_sale(data: SaleCreate, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    sale_doc = {
        "id": str(uuid.uuid4()),
        "lead_id": data.lead_id,
        "broker_id": current_user["sub"],
        "broker_name": data.broker_name or current_user.get("name", ""),
        "client_name": data.client_name,
        "property_name": data.property_name,
        "vgv": data.vgv,
        "commission_rate": data.commission_rate,
        "commission_amount": data.vgv * data.commission_rate / 100,
        "region": data.region,
        "developer": data.developer,
        "sale_date": now.isoformat(),
        "month": now.month,
        "year": now.year
    }
    await db.sales.insert_one(sale_doc)
    sale_doc.pop("_id", None)
    # Update lead status to fechado
    await db.leads.update_one({"id": data.lead_id}, {"$set": {"status": "fechado"}})
    return sale_doc

@api_router.get("/ranking")
async def get_ranking(current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    sales = await db.sales.find({"month": now.month, "year": now.year}, {"_id": 0}).to_list(1000)
    return {"month": now.month, "year": now.year, "sales": sales}

@api_router.get("/commissions")
async def get_commissions(current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user['role'] == 'corretor':
        query['broker_id'] = current_user['sub']
    sales = await db.sales.find(query, {"_id": 0}).to_list(1000)

    total_vgv = sum(s.get("vgv", 0) for s in sales)
    total_commission = sum(s.get("commission_amount", 0) for s in sales)

    # Region stats
    regions = {}
    developers = {}
    for s in sales:
        r = s.get("region", "Outros")
        regions[r] = regions.get(r, 0) + 1
        d = s.get("developer", "Outros")
        developers[d] = developers.get(d, 0) + 1

    top_region = max(regions, key=regions.get) if regions else "N/A"
    top_developer = max(developers, key=developers.get) if developers else "N/A"

    return {
        "total_vgv": total_vgv,
        "total_commission": total_commission,
        "top_region": top_region,
        "top_developer": top_developer,
        "regions": regions,
        "developers": developers,
        "sales": sales
    }

# ============ DOCUMENTS / FILE UPLOAD ============
@api_router.post("/documents/upload")
async def upload_document(
    lead_id: str = Query(...),
    document_type: str = Query(...),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    storage_path = f"{APP_NAME}/documents/{lead_id}/{uuid.uuid4()}.{ext}"
    data = await file.read()

    result = put_object(storage_path, data, file.content_type or "application/octet-stream")

    doc = {
        "id": str(uuid.uuid4()),
        "lead_id": lead_id,
        "broker_id": current_user["sub"],
        "document_type": document_type,
        "file_name": file.filename,
        "storage_path": result["path"],
        "content_type": file.content_type,
        "file_size": result.get("size", len(data)),
        "is_deleted": False,
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    await db.documents.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/documents/{lead_id}")
async def get_documents(lead_id: str, current_user: dict = Depends(get_current_user)):
    docs = await db.documents.find({"lead_id": lead_id, "is_deleted": False}, {"_id": 0}).to_list(1000)
    return docs

@api_router.get("/documents/download/{doc_id}")
async def download_document(doc_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.documents.find_one({"id": doc_id, "is_deleted": False}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    data, content_type = get_object(doc["storage_path"])
    return Response(content=data, media_type=doc.get("content_type", content_type),
                    headers={"Content-Disposition": f"attachment; filename={doc['file_name']}"})

# ============ COACH IA ============
@api_router.post("/coach/analyze")
async def coach_analyze(data: CoachRequest, current_user: dict = Depends(get_current_user)):
    try:
        result = await generate_coach_analysis(data.role, current_user["sub"])
        # Store analysis
        analysis_doc = {
            "id": str(uuid.uuid4()),
            "broker_id": current_user["sub"],
            "role": data.role,
            "analysis": result,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.coach_analyses.insert_one(analysis_doc)
        return result
    except Exception as e:
        logger.error(f"Coach analysis error: {e}")
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {str(e)}")

# ============ USERS (ADMIN) ============
@api_router.get("/users")
async def get_users(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

# ============ STATS ============
@api_router.get("/stats")
async def get_stats(current_user: dict = Depends(get_current_user)):
    query = {}
    if current_user['role'] == 'corretor':
        query['assigned_broker_id'] = current_user['sub']

    total_leads = await db.leads.count_documents(query)
    contato = await db.leads.count_documents({**query, "status": "contato"})
    visita = await db.leads.count_documents({**query, "status": "visita"})
    fechado = await db.leads.count_documents({**query, "status": "fechado"})

    sales_query = {"broker_id": current_user["sub"]} if current_user['role'] == 'corretor' else {}
    total_sales = await db.sales.count_documents(sales_query)

    return {
        "total_leads": total_leads,
        "em_contato": contato,
        "visitas": visita,
        "fechados": fechado,
        "total_sales": total_sales
    }

# ============ WHATSAPP WEBHOOK (STRUCTURE) ============
@api_router.get("/whatsapp/webhook")
async def whatsapp_verify(hub_mode: str = Query(None, alias="hub.mode"),
                          hub_challenge: str = Query(None, alias="hub.challenge"),
                          hub_verify_token: str = Query(None, alias="hub.verify_token")):
    """WhatsApp webhook verification endpoint"""
    verify_token = os.environ.get("WHATSAPP_VERIFY_TOKEN", "imobcrm-verify-token")
    if hub_mode == "subscribe" and hub_verify_token == verify_token:
        return int(hub_challenge)
    raise HTTPException(status_code=403, detail="Verification failed")

@api_router.post("/whatsapp/webhook")
async def whatsapp_webhook(request_body: dict):
    """Receive WhatsApp messages and auto-create leads"""
    try:
        for entry in request_body.get("entry", []):
            for change in entry.get("changes", []):
                value = change.get("value", {})
                if "messages" in value:
                    for msg in value["messages"]:
                        phone = msg.get("from", "")
                        text = msg.get("text", {}).get("body", "")
                        contact_name = ""
                        for c in value.get("contacts", []):
                            if c.get("wa_id") == phone:
                                contact_name = c.get("profile", {}).get("name", "")

                        # Auto-create lead from WhatsApp message
                        existing = await db.leads.find_one({"phone": phone})
                        if not existing:
                            # Round-robin assign to brokers
                            brokers = await db.users.find({"role": "corretor"}, {"_id": 0}).to_list(100)
                            if brokers:
                                # Simple round-robin
                                lead_count = await db.leads.count_documents({})
                                assigned = brokers[lead_count % len(brokers)]
                                lead_doc = {
                                    "id": str(uuid.uuid4()),
                                    "name": contact_name or f"WhatsApp {phone}",
                                    "phone": phone,
                                    "email": "",
                                    "status": "novo-lead",
                                    "origin": "whatsapp",
                                    "property_interest": "",
                                    "budget_range": "",
                                    "assigned_broker_id": assigned["id"],
                                    "priority": "medium",
                                    "next_action": "Responder mensagem WhatsApp",
                                    "created_at": datetime.now(timezone.utc).isoformat(),
                                    "last_contact": datetime.now(timezone.utc).isoformat()
                                }
                                await db.leads.insert_one(lead_doc)
                                logger.info(f"Auto-created lead from WhatsApp: {contact_name} ({phone})")

                        # Log activity
                        await db.activities.insert_one({
                            "id": str(uuid.uuid4()),
                            "lead_id": existing["id"] if existing else lead_doc["id"],
                            "broker_id": existing.get("assigned_broker_id", "") if existing else lead_doc["assigned_broker_id"],
                            "activity_type": "whatsapp",
                            "description": f"Mensagem recebida: {text[:200]}",
                            "created_at": datetime.now(timezone.utc).isoformat()
                        })

        return {"status": "received"}
    except Exception as e:
        logger.error(f"WhatsApp webhook error: {e}")
        return {"status": "error"}

# ============ MONTHLY RANKING RESET ============
@api_router.post("/admin/reset-ranking")
async def reset_ranking(current_user: dict = Depends(get_current_user)):
    """Archive current month's ranking and prepare for new month"""
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")

    now = datetime.now(timezone.utc)
    prev_month = now.month - 1 if now.month > 1 else 12
    prev_year = now.year if now.month > 1 else now.year - 1

    # Archive previous month data
    prev_sales = await db.sales.find({"month": prev_month, "year": prev_year}, {"_id": 0}).to_list(1000)
    if prev_sales:
        archive = {
            "id": str(uuid.uuid4()),
            "month": prev_month,
            "year": prev_year,
            "sales": prev_sales,
            "archived_at": now.isoformat()
        }
        await db.ranking_archive.insert_one(archive)

    return {"status": "archived", "month": prev_month, "year": prev_year, "sales_archived": len(prev_sales)}

@api_router.get("/admin/ranking-history")
async def ranking_history(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    archives = await db.ranking_archive.find({}, {"_id": 0}).sort("archived_at", -1).to_list(12)
    return archives

# ============ INCLUDE ROUTER & MIDDLEWARE ============
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
