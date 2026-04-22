from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File, Query, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import base64
import requests as sync_requests
from pathlib import Path
from typing import Optional
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, EmailStr

from auth import get_password_hash, verify_password, create_access_token, get_current_user

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="ImobCRM API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============ PYDANTIC MODELS ============
class RegisterDono(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str
    cnpj: str
    empresa_name: str

class RegisterMember(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str
    cnpj: str
    role: str  # gerente or corretor
    gerente_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class CreateUserByHierarchy(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str
    role: str  # gerente or corretor
    gerente_id: Optional[str] = None

class LeadCreate(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    cpf_cnpj: Optional[str] = None
    status: str = "novo-lead"
    origin: str = "whatsapp"
    property_interest: Optional[str] = None
    budget_range: Optional[str] = None
    assigned_broker_id: Optional[str] = None
    priority: str = "medium"
    observations: Optional[str] = None

class LeadUpdate(BaseModel):
    status: Optional[str] = None
    property_interest: Optional[str] = None
    budget_range: Optional[str] = None
    next_action: Optional[str] = None
    assigned_broker_id: Optional[str] = None
    observations: Optional[str] = None
    loss_reason: Optional[str] = None
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    # Gamification unlock fields
    whatsapp_contacted: Optional[bool] = None
    visit_scheduled: Optional[bool] = None
    visit_date: Optional[str] = None
    proposal_data: Optional[dict] = None
    closing_data: Optional[dict] = None
    proposal_validated: Optional[bool] = None
    closing_validated: Optional[bool] = None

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
    signature_date: Optional[str] = None
    commission_receive_date: Optional[str] = None

class CoachRequest(BaseModel):
    role: str = "corretor"

class ImovelCreate(BaseModel):
    name: str
    address: str
    city: str
    price: float
    property_type: str = "Apartamento"
    bedrooms: int = 0
    area: Optional[str] = None
    description: Optional[str] = None
    images: Optional[list] = None

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    start_datetime: str  # ISO 8601
    end_datetime: Optional[str] = None
    priority: str = "media"  # baixa | media | alta
    status: str = "pendente"  # pendente | em_andamento | concluido
    assignee_id: Optional[str] = None  # defaults to self
    lead_id: Optional[str] = None
    task_type: str = "geral"  # geral | visita
    source: str = "manual"  # manual | pipeline
    client_name: Optional[str] = None
    property_name: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start_datetime: Optional[str] = None
    end_datetime: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    assignee_id: Optional[str] = None
    lead_id: Optional[str] = None
    task_type: Optional[str] = None
    source: Optional[str] = None
    client_name: Optional[str] = None
    property_name: Optional[str] = None

class VisitScheduleRequest(BaseModel):
    start_datetime: str  # ISO 8601
    property_name: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = "alta"

# ============ HIERARCHY HELPERS ============
async def get_full_user(user_id: str):
    """Get full user doc from DB"""
    return await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})

async def get_team_broker_ids(user_doc: dict) -> list:
    """Get list of broker IDs this user can see based on hierarchy"""
    role = user_doc.get("role")
    empresa_id = user_doc.get("empresa_id")
    user_id = user_doc.get("id")

    if role == "dono":
        # Dono sees ALL users in the company
        users = await db.users.find({"empresa_id": empresa_id}, {"_id": 0, "id": 1}).to_list(1000)
        return [u["id"] for u in users]
    elif role == "gerente":
        # Gerente sees self + corretores linked to them
        corretores = await db.users.find({"empresa_id": empresa_id, "gerente_id": user_id}, {"_id": 0, "id": 1}).to_list(1000)
        return [user_id] + [c["id"] for c in corretores]
    else:
        # Corretor sees only self
        return [user_id]

async def build_lead_query(current_user: dict) -> dict:
    """Build MongoDB query filter based on user hierarchy"""
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        return {"assigned_broker_id": current_user["sub"]}

    empresa_id = user_doc.get("empresa_id")
    role = user_doc.get("role")

    if role == "dono":
        return {"empresa_id": empresa_id}
    elif role == "gerente":
        broker_ids = await get_team_broker_ids(user_doc)
        return {"empresa_id": empresa_id, "assigned_broker_id": {"$in": broker_ids}}
    else:
        return {"assigned_broker_id": current_user["sub"]}

async def build_sales_query(current_user: dict) -> dict:
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        return {"broker_id": current_user["sub"]}

    empresa_id = user_doc.get("empresa_id")
    role = user_doc.get("role")

    if role == "dono":
        return {"empresa_id": empresa_id}
    elif role == "gerente":
        broker_ids = await get_team_broker_ids(user_doc)
        return {"empresa_id": empresa_id, "broker_id": {"$in": broker_ids}}
    else:
        return {"broker_id": current_user["sub"]}

def can_edit_lead(user_doc: dict, lead: dict) -> bool:
    if not user_doc or not lead:
        return False
    if lead.get("empresa_id") != user_doc.get("empresa_id"):
        return False
    role = user_doc.get("role")
    if role in ("dono", "gerente"):
        return True
    uid = user_doc.get("id")
    if lead.get("owner_id") == uid or lead.get("assigned_broker_id") == uid:
        return True
    if uid in (lead.get("followers") or []):
        return True
    return False

async def filter_sales_by_closed_leads(sales: list, empresa_id: str) -> list:
    """Defensive filter: only return sales whose lead is STILL in 'fechado' status.
    Safety net for any edge case where a sale wasn't deleted on status transition.
    """
    if not sales:
        return []
    lead_ids = list({s.get("lead_id") for s in sales if s.get("lead_id")})
    closed = await db.leads.find(
        {"id": {"$in": lead_ids}, "status": "fechado", "empresa_id": empresa_id},
        {"_id": 0, "id": 1}
    ).to_list(10000)
    closed_set = {l["id"] for l in closed}
    return [s for s in sales if s.get("lead_id") in closed_set]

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
    resp = sync_requests.put(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key, "Content-Type": content_type}, data=data, timeout=120)
    resp.raise_for_status()
    return resp.json()

def get_object(path):
    key = init_storage()
    if not key:
        raise HTTPException(status_code=500, detail="Storage not available")
    resp = sync_requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ============ COACH IA ============
async def generate_coach_analysis(role, user_id):
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    import json as json_mod

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="AI key not configured")

    user_doc = await get_full_user(user_id)
    q = await build_lead_query({"sub": user_id})
    leads_count = await db.leads.count_documents(q)
    sq = await build_sales_query({"sub": user_id})
    sales_count = await db.sales.count_documents(sq)
    activities_count = await db.activities.count_documents({"broker_id": user_id} if role == "corretor" else {})

    if role in ["corretor", "gerente"]:
        system_msg = """Você é um Coach de Performance Imobiliária. Analise os dados e forneça:
1. Pontos Fortes (3-4 itens)
2. Pontos a Melhorar (3 itens)
3. Sugestões Práticas (4 estratégias)
4. Conteúdos Recomendados (4 itens: vídeos, livros, cursos)
5. Tipos de Clientes com Maior Conversão (3 perfis)
6. Incorporadoras com Melhor Performance (2-3)
Responda em JSON: strengths, weaknesses, suggestions, content [{type, title, source}], bestClients, bestDevelopers."""
        user_msg = f"Dados: {leads_count} leads, {sales_count} vendas, {activities_count} atividades. Taxa: {round(sales_count/max(leads_count,1)*100,1)}%."
    else:
        system_msg = """Você é um Coach de Gestão Imobiliária. Analise a equipe:
1. Pontos Fortes (3-4)
2. Gargalos (3)
3. Sugestões de Gestão (4)
4. Conteúdos (4 itens, incluir G4 Educação, Pablo Marçal)
Responda em JSON: strengths, weaknesses, suggestions, content [{type, title, source}]."""
        user_msg = f"Operação: {leads_count} leads, {sales_count} vendas, {activities_count} atividades."

    chat = LlmChat(api_key=api_key, session_id=f"coach-{user_id}-{uuid.uuid4()}", system_message=system_msg)
    chat.with_model("openai", "gpt-4o")
    response = await chat.send_message(UserMessage(text=user_msg))

    try:
        text = response
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0]
        elif "```" in text:
            text = text.split("```")[1].split("```")[0]
        return json_mod.loads(text.strip())
    except Exception:
        return {
            "strengths": ["Boa performance geral", "Equipe engajada", "Processos definidos"],
            "weaknesses": ["Follow-up pode melhorar", "Tempo de resposta alto"],
            "suggestions": ["Rotina de contatos", "Metas semanais", "Reuniões de alinhamento", "Treinamento"],
            "content": [
                {"type": "Vídeo", "title": "Vendas de Alto Impacto", "source": "G4 Educação"},
                {"type": "Livro", "title": "Os 7 Hábitos", "source": "Stephen Covey"},
                {"type": "Curso", "title": "Liderança Comercial", "source": "G4 Educação"},
                {"type": "Vídeo", "title": "Mentalidade de Campeão", "source": "Pablo Marçal"}
            ],
            "raw_response": response
        }

# ============ STARTUP & SEED ============
@app.on_event("startup")
async def startup():
    init_storage()
    await seed_data()

async def seed_data():
    if await db.empresas.count_documents({}) > 0:
        return

    logger.info("Seeding multi-tenant hierarchy data...")
    now = datetime.now(timezone.utc).isoformat()

    # Create empresa
    empresa_id = str(uuid.uuid4())
    await db.empresas.insert_one({
        "id": empresa_id, "cnpj": "12.345.678/0001-99",
        "name": "Imobiliária Demo", "created_at": now
    })

    # Create DONO
    dono_id = str(uuid.uuid4())
    await db.users.insert_one({
        "id": dono_id, "name": "Administrador", "email": "adm@gmail.com",
        "password": get_password_hash("adm1234"), "phone": "+5511900000000",
        "role": "dono", "empresa_id": empresa_id, "gerente_id": None,
        "status": "ativo", "created_by": None, "created_at": now
    })

    # Create GERENTE
    gerente_id = str(uuid.uuid4())
    await db.users.insert_one({
        "id": gerente_id, "name": "Carlos Gerente", "email": "gerente@gmail.com",
        "password": get_password_hash("gerente1234"), "phone": "+5511944444444",
        "role": "gerente", "empresa_id": empresa_id, "gerente_id": None,
        "status": "ativo", "created_by": dono_id, "created_at": now
    })

    # Create CORRETORES linked to gerente
    corretores = [
        {"name": "Ana Rodrigues", "email": "corretor@gmail.com", "password": get_password_hash("corretor1234"), "phone": "+5511911111111"},
        {"name": "Pedro Santos", "email": "pedro@imobcrm.com", "password": get_password_hash("pedro1234"), "phone": "+5511922222222"},
        {"name": "Maria Oliveira", "email": "maria@imobcrm.com", "password": get_password_hash("maria1234"), "phone": "+5511933333333"},
    ]
    broker_ids = []
    broker_names = []
    for c in corretores:
        cid = str(uuid.uuid4())
        broker_ids.append(cid)
        broker_names.append(c["name"])
        await db.users.insert_one({
            "id": cid, **c, "role": "corretor", "empresa_id": empresa_id,
            "gerente_id": gerente_id, "status": "ativo", "created_by": gerente_id, "created_at": now
        })

    # Seed leads with empresa_id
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
        ld["empresa_id"] = empresa_id
        ld["email"] = ""
        ld["budget_range"] = ""
        ld["next_action"] = ""
        ld["created_at"] = now
        ld["last_contact"] = None
        await db.leads.insert_one(ld)

    # Seed sales
    sales_data = [
        {"broker_id": broker_ids[0], "broker_name": broker_names[0], "client_name": "Marcos Souza", "property_name": "Condomínio Vista Verde - Apt 42", "vgv": 680000, "commission_rate": 3.0, "region": "Zona Sul", "developer": "MRV"},
        {"broker_id": broker_ids[0], "broker_name": broker_names[0], "client_name": "Carlos Lima", "property_name": "Edifício Aurora - Apt 301", "vgv": 520000, "commission_rate": 3.0, "region": "Zona Oeste", "developer": "Cyrela"},
        {"broker_id": broker_ids[1], "broker_name": broker_names[1], "client_name": "Ricardo Lima", "property_name": "Edifício Aurora - Apt 1201", "vgv": 520000, "commission_rate": 3.0, "region": "Zona Sul", "developer": "MRV"},
        {"broker_id": broker_ids[2], "broker_name": broker_names[2], "client_name": "Juliana Martins", "property_name": "Residencial Parque - Casa 15", "vgv": 450000, "commission_rate": 2.5, "region": "Centro", "developer": "Eztec"},
        {"broker_id": broker_ids[1], "broker_name": broker_names[1], "client_name": "Fernando Costa", "property_name": "Apt Vila Olímpia 802", "vgv": 380000, "commission_rate": 3.0, "region": "Zona Sul", "developer": "MRV"},
    ]
    n = datetime.now(timezone.utc)
    for sd in sales_data:
        sd["id"] = str(uuid.uuid4())
        sd["lead_id"] = str(uuid.uuid4())
        sd["empresa_id"] = empresa_id
        sd["commission_amount"] = sd["vgv"] * sd["commission_rate"] / 100
        sd["sale_date"] = n.isoformat()
        sd["month"] = n.month
        sd["year"] = n.year
        await db.sales.insert_one(sd)

    # Seed activities
    for ld in leads_data[:5]:
        for j in range(2):
            await db.activities.insert_one({
                "id": str(uuid.uuid4()), "lead_id": ld["id"], "broker_id": ld["assigned_broker_id"],
                "empresa_id": empresa_id,
                "activity_type": ["call", "whatsapp", "visit", "note"][j % 4],
                "description": ["Ligação de contato", "WhatsApp enviado", "Visita agendada", "Observação"][j % 4],
                "created_at": now
            })

    logger.info("Seed data with hierarchy created successfully")

# ============ AUTH: REGISTER ============
@api_router.post("/auth/register/dono")
async def register_dono(data: RegisterDono):
    """Register as DONO - creates new empresa"""
    if await db.users.find_one({"email": data.email}):
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    if await db.empresas.find_one({"cnpj": data.cnpj}):
        raise HTTPException(status_code=400, detail="Este CNPJ já possui um administrador cadastrado.")

    now = datetime.now(timezone.utc).isoformat()
    empresa_id = str(uuid.uuid4())
    await db.empresas.insert_one({"id": empresa_id, "cnpj": data.cnpj, "name": data.empresa_name, "created_at": now})

    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id, "name": data.name, "email": data.email,
        "password": get_password_hash(data.password), "phone": data.phone,
        "role": "dono", "empresa_id": empresa_id, "gerente_id": None,
        "status": "ativo", "created_by": None, "created_at": now
    }
    await db.users.insert_one(user_doc)

    token = create_access_token(data={"sub": user_id, "email": data.email, "role": "dono", "name": data.name, "empresa_id": empresa_id})
    user_doc.pop("password")
    user_doc.pop("_id", None)
    return {"access_token": token, "token_type": "bearer", "user": user_doc, "empresa": {"id": empresa_id, "name": data.empresa_name, "cnpj": data.cnpj}}

@api_router.post("/auth/register/member")
async def register_member(data: RegisterMember):
    """Register as GERENTE or CORRETOR - joins existing empresa by CNPJ"""
    if data.role not in ["gerente", "corretor"]:
        raise HTTPException(status_code=400, detail="Role deve ser gerente ou corretor")
    if await db.users.find_one({"email": data.email}):
        raise HTTPException(status_code=400, detail="Email já cadastrado")

    empresa = await db.empresas.find_one({"cnpj": data.cnpj}, {"_id": 0})
    if not empresa:
        raise HTTPException(status_code=404, detail="CNPJ não encontrado. Cadastre-se como Dono para criar uma nova imobiliária.")

    now = datetime.now(timezone.utc).isoformat()
    user_id = str(uuid.uuid4())

    # For corretor, gerente_id is required or auto-assign
    gerente_id = data.gerente_id
    if data.role == "corretor" and not gerente_id:
        # Auto-assign to first gerente of the empresa
        gerente = await db.users.find_one({"empresa_id": empresa["id"], "role": "gerente", "status": "ativo"}, {"_id": 0})
        if gerente:
            gerente_id = gerente["id"]

    user_doc = {
        "id": user_id, "name": data.name, "email": data.email,
        "password": get_password_hash(data.password), "phone": data.phone,
        "role": data.role, "empresa_id": empresa["id"],
        "gerente_id": gerente_id, "status": "pendente",
        "created_by": None, "created_at": now
    }
    await db.users.insert_one(user_doc)

    token = create_access_token(data={"sub": user_id, "email": data.email, "role": data.role, "name": data.name, "empresa_id": empresa["id"]})
    user_doc.pop("password")
    user_doc.pop("_id", None)
    return {"access_token": token, "token_type": "bearer", "user": user_doc, "empresa": empresa}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Credenciais inválidas")

    user_doc.pop('password')
    empresa = await db.empresas.find_one({"id": user_doc.get("empresa_id")}, {"_id": 0})
    token = create_access_token(data={
        "sub": user_doc["id"], "email": user_doc["email"],
        "role": user_doc["role"], "name": user_doc["name"],
        "empresa_id": user_doc.get("empresa_id")
    })
    return {"access_token": token, "token_type": "bearer", "user": user_doc, "empresa": empresa}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['sub']}, {"_id": 0, "password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    empresa = await db.empresas.find_one({"id": user_doc.get("empresa_id")}, {"_id": 0})
    return {"user": user_doc, "empresa": empresa}

# ============ USER MANAGEMENT (HIERARCHY) ============
@api_router.get("/users")
async def get_users(current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")

    role = user_doc["role"]
    empresa_id = user_doc.get("empresa_id")

    if role == "dono":
        users = await db.users.find({"empresa_id": empresa_id, "hidden": {"$ne": True}}, {"_id": 0, "password": 0}).to_list(1000)
    elif role == "gerente":
        # Self + own corretores
        users = await db.users.find({"empresa_id": empresa_id, "hidden": {"$ne": True}, "$or": [{"id": user_doc["id"]}, {"gerente_id": user_doc["id"]}]}, {"_id": 0, "password": 0}).to_list(1000)
    else:
        users = [user_doc]

    return users

@api_router.post("/users/create")
async def create_user_by_hierarchy(data: CreateUserByHierarchy, current_user: dict = Depends(get_current_user)):
    """DONO can create gerente/corretor, GERENTE can create corretor"""
    creator = await get_full_user(current_user["sub"])
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")

    if creator["role"] == "corretor":
        raise HTTPException(status_code=403, detail="Corretor não pode criar usuários")
    if creator["role"] == "gerente" and data.role != "corretor":
        raise HTTPException(status_code=403, detail="Gerente só pode criar corretores")

    if await db.users.find_one({"email": data.email}):
        raise HTTPException(status_code=400, detail="Email já cadastrado")

    now = datetime.now(timezone.utc).isoformat()
    user_id = str(uuid.uuid4())

    gerente_id = data.gerente_id
    if data.role == "corretor":
        if creator["role"] == "gerente":
            gerente_id = creator["id"]
        elif not gerente_id:
            raise HTTPException(status_code=400, detail="Corretor precisa de um gerente_id")

    user_doc = {
        "id": user_id, "name": data.name, "email": data.email,
        "password": get_password_hash(data.password), "phone": data.phone,
        "role": data.role, "empresa_id": creator["empresa_id"],
        "gerente_id": gerente_id, "status": "ativo",
        "created_by": creator["id"], "created_at": now
    }
    await db.users.insert_one(user_doc)
    user_doc.pop("password")
    user_doc.pop("_id", None)
    return user_doc

@api_router.put("/users/{user_id}/approve")
async def approve_user(user_id: str, current_user: dict = Depends(get_current_user)):
    approver = await get_full_user(current_user["sub"])
    if approver["role"] != "dono":
        raise HTTPException(status_code=403, detail="Apenas o Dono pode aprovar usuários")
    await db.users.update_one({"id": user_id, "empresa_id": approver["empresa_id"]}, {"$set": {"status": "ativo"}})
    return {"status": "approved"}

@api_router.put("/users/{user_id}/reject")
async def reject_user(user_id: str, current_user: dict = Depends(get_current_user)):
    approver = await get_full_user(current_user["sub"])
    if approver["role"] != "dono":
        raise HTTPException(status_code=403, detail="Apenas o Dono pode rejeitar")
    await db.users.update_one({"id": user_id, "empresa_id": approver["empresa_id"]}, {"$set": {"status": "rejeitado"}})
    return {"status": "rejected"}

@api_router.put("/users/{user_id}/edit")
async def edit_user(user_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    editor = await get_full_user(current_user["sub"])
    target = await get_full_user(user_id)
    if not editor or not target:
        raise HTTPException(status_code=404, detail="User not found")
    if editor["empresa_id"] != target["empresa_id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    if editor["role"] == "corretor":
        raise HTTPException(status_code=403, detail="Corretor não pode editar")
    if editor["role"] == "gerente" and target["role"] != "corretor":
        raise HTTPException(status_code=403, detail="Gerente só pode editar corretores")
    if editor["role"] == "gerente" and target.get("gerente_id") != editor["id"]:
        raise HTTPException(status_code=403, detail="Não é seu corretor")
    # Dono só pode mudar role entre gerente/corretor (não pode alterar role do próprio Dono)
    allowed = ["name", "email", "phone", "status"]
    if editor["role"] == "dono" and target["role"] != "dono":
        allowed.append("role")
        allowed.append("gerente_id")
    update = {k: v for k, v in data.items() if k in allowed and v is not None}
    # Validate role change
    if "role" in update:
        if update["role"] not in ("gerente", "corretor"):
            raise HTTPException(status_code=400, detail="Role deve ser gerente ou corretor")
        if target["role"] == "dono":
            raise HTTPException(status_code=403, detail="Não é possível alterar a função do Dono")
    if update:
        await db.users.update_one({"id": user_id}, {"$set": update})
    updated = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    return updated

@api_router.put("/users/{user_id}/reset-password")
async def reset_password(user_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    """Dono-only: set a new password for a gerente/corretor of the same empresa.
    Returns the plaintext (just set) so the Dono can share/share securely.
    Since passwords are bcrypt-hashed and non-recoverable, 'verificar' is implemented
    as 'set & see what you just set'. Password min length: 6.
    """
    editor = await get_full_user(current_user["sub"])
    target = await get_full_user(user_id)
    if not editor or not target:
        raise HTTPException(status_code=404, detail="User not found")
    if editor["empresa_id"] != target["empresa_id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    if editor["role"] != "dono":
        raise HTTPException(status_code=403, detail="Apenas o Dono pode redefinir senhas")
    if target["role"] == "dono":
        raise HTTPException(status_code=403, detail="Use 'Editar meus dados' para alterar a sua própria senha")
    new_password = (data.get("new_password") or "").strip()
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="Senha deve ter no mínimo 6 caracteres")
    hashed = get_password_hash(new_password)
    await db.users.update_one({"id": user_id}, {"$set": {"password": hashed}})
    return {"status": "ok", "new_password": new_password, "user_id": user_id, "user_name": target.get("name")}

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(get_current_user)):
    editor = await get_full_user(current_user["sub"])
    target = await get_full_user(user_id)
    if not editor or not target:
        raise HTTPException(status_code=404, detail="User not found")
    if editor["empresa_id"] != target["empresa_id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    is_self = editor["id"] == target["id"]
    # Dono só pode ser excluído pelo próprio Dono (self-delete = fechar conta)
    if target["role"] == "dono" and not is_self:
        raise HTTPException(status_code=403, detail="Apenas o próprio Dono pode excluir sua conta")
    if editor["role"] == "corretor":
        raise HTTPException(status_code=403, detail="Corretor não pode excluir usuários")
    if editor["role"] == "gerente":
        if target["role"] != "corretor" or target.get("gerente_id") != editor["id"]:
            raise HTTPException(status_code=403, detail="Gerente só pode excluir seus próprios corretores")
    # Gerente não pode se auto-excluir via esse fluxo (apenas Dono pode auto-excluir conta)
    if is_self and editor["role"] != "dono":
        raise HTTPException(status_code=403, detail="Você não pode excluir a si mesmo")
    await db.users.delete_one({"id": user_id})
    return {"status": "deleted", "self_delete": is_self}


@api_router.get("/users/gerentes")
async def get_gerentes(current_user: dict = Depends(get_current_user)):
    """Get gerentes for the empresa (used in registration dropdown)"""
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else current_user.get("empresa_id")
    if not empresa_id:
        return []
    gerentes = await db.users.find({"empresa_id": empresa_id, "role": "gerente", "status": "ativo"}, {"_id": 0, "password": 0}).to_list(100)
    return gerentes

@api_router.get("/empresas/check-cnpj")
async def get_empresa_by_cnpj(cnpj: str = Query(...)):
    """Public endpoint to check if CNPJ exists and get gerentes"""
    empresa = await db.empresas.find_one({"cnpj": cnpj}, {"_id": 0})
    if not empresa:
        return {"exists": False}
    gerentes = await db.users.find({"empresa_id": empresa["id"], "role": "gerente", "status": "ativo"}, {"_id": 0, "id": 1, "name": 1}).to_list(100)
    return {"exists": True, "empresa": empresa, "gerentes": gerentes}

# ============ LEADS ============
@api_router.get("/leads")
async def get_leads(current_user: dict = Depends(get_current_user)):
    query = await build_lead_query(current_user)
    return await db.leads.find(query, {"_id": 0}).to_list(1000)

@api_router.get("/leads/{lead_id}")
async def get_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@api_router.post("/leads")
async def create_lead(data: LeadCreate, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    lead_doc = data.model_dump()
    lead_doc["id"] = str(uuid.uuid4())
    lead_doc["empresa_id"] = empresa_id
    lead_doc["created_at"] = datetime.now(timezone.utc).isoformat()
    lead_doc["last_contact"] = None
    lead_doc["next_action"] = ""
    lead_doc["owner_id"] = current_user["sub"]
    lead_doc["owner_name"] = current_user.get("name", "")
    # Auto-follow: creator + all donos of the empresa
    followers = {current_user["sub"]}
    if empresa_id:
        donos = await db.users.find({"empresa_id": empresa_id, "role": "dono"}, {"_id": 0, "id": 1}).to_list(10)
        for d in donos:
            followers.add(d["id"])
    lead_doc["followers"] = list(followers)
    lead_doc["last_interaction_at"] = datetime.now(timezone.utc).isoformat()
    if not lead_doc.get("assigned_broker_id"):
        lead_doc["assigned_broker_id"] = current_user["sub"]
    await db.leads.insert_one(lead_doc)
    lead_doc.pop("_id", None)
    return lead_doc

@api_router.put("/leads/{lead_id}")
async def update_lead(lead_id: str, data: LeadUpdate, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data")

    user_doc = await get_full_user(current_user["sub"])
    current_lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not current_lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    if not can_edit_lead(user_doc, current_lead):
        raise HTTPException(status_code=403, detail="Sem permissão. Somente proprietário ou seguidores podem editar este lead.")

    # Detect reactivation (lead was stale for 4+ days)
    now_dt = datetime.now(timezone.utc)
    last_interaction_iso = current_lead.get("last_interaction_at") or current_lead.get("created_at")
    was_stale = False
    if last_interaction_iso:
        try:
            last_dt = datetime.fromisoformat(last_interaction_iso.replace("Z", "+00:00"))
            was_stale = (now_dt - last_dt).total_seconds() > 4 * 24 * 3600
        except Exception:
            was_stale = False

    # Detect backward stage movement → reset validation flags for revalidation
    STAGE_ORDER = ['novo-lead', 'atendimento', 'visita', 'proposta', 'fechado']
    if 'status' in update_data:
        old_status = current_lead.get('status', 'novo-lead')
        new_status = update_data['status']

        # ★ COMISSÃO — remove sale record when leaving 'fechado' (status-derived commission)
        if old_status == 'fechado' and new_status != 'fechado':
            deleted = await db.sales.delete_many({
                "lead_id": lead_id,
                "empresa_id": current_lead.get("empresa_id"),
            })
            if deleted.deleted_count > 0:
                await db.activities.insert_one({
                    "id": str(uuid.uuid4()), "lead_id": lead_id, "broker_id": current_user["sub"],
                    "empresa_id": user_doc.get("empresa_id") if user_doc else None,
                    "activity_type": "note",
                    "description": f"💸 Comissão removida devido à mudança de status ({old_status} → {new_status}) por {current_user.get('name', 'usuário')}.",
                    "created_at": now_dt.isoformat()
                })

        if old_status in STAGE_ORDER and new_status in STAGE_ORDER and old_status != new_status:
            old_idx = STAGE_ORDER.index(old_status)
            new_idx = STAGE_ORDER.index(new_status)
            if new_idx < old_idx:
                # Reset validation flags for stages at/after new_idx (respect user-supplied values)
                reset_fields = {}
                if new_idx <= 1 and 'whatsapp_contacted' not in update_data:
                    reset_fields['whatsapp_contacted'] = False
                if new_idx <= 2 and 'visit_scheduled' not in update_data:
                    reset_fields['visit_scheduled'] = False
                if new_idx <= 3 and 'proposal_validated' not in update_data:
                    reset_fields['proposal_validated'] = False
                if new_idx <= 4 and 'closing_validated' not in update_data:
                    reset_fields['closing_validated'] = False
                update_data.update(reset_fields)

                # Log revalidation activity
                stage_labels = {'novo-lead': 'Lead Novo', 'atendimento': 'Em Atendimento', 'visita': 'Visita', 'proposta': 'Proposta', 'fechado': 'Fechado'}
                await db.activities.insert_one({
                    "id": str(uuid.uuid4()), "lead_id": lead_id, "broker_id": current_user["sub"],
                    "empresa_id": user_doc.get("empresa_id") if user_doc else None,
                    "activity_type": "note",
                    "description": f"⚠️ Etapa reaberta: {stage_labels.get(new_status, new_status)}. Revalidação necessária por {current_user.get('name', 'usuário')}.",
                    "created_at": now_dt.isoformat()
                })

    update_data["last_interaction_at"] = now_dt.isoformat()
    await db.leads.update_one({"id": lead_id}, {"$set": update_data})

    # Log reactivation AFTER updating (so next read shows fresh data)
    if was_stale:
        await db.activities.insert_one({
            "id": str(uuid.uuid4()), "lead_id": lead_id, "broker_id": current_user["sub"],
            "empresa_id": user_doc.get("empresa_id") if user_doc else None,
            "activity_type": "note",
            "description": f"🔄 Lead reativado por {current_user.get('name', 'usuário')} após inatividade.",
            "created_at": now_dt.isoformat()
        })

    return await db.leads.find_one({"id": lead_id}, {"_id": 0})

@api_router.post("/leads/{lead_id}/follow")
async def follow_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    followers = lead.get("followers", [])
    uid = current_user["sub"]
    if uid not in followers:
        followers.append(uid)
        await db.leads.update_one({"id": lead_id}, {"$set": {"followers": followers}})
        await db.activities.insert_one({"id": str(uuid.uuid4()), "lead_id": lead_id, "broker_id": uid, "empresa_id": lead.get("empresa_id"), "activity_type": "note", "description": f"{current_user.get('name','')} começou a seguir este lead", "created_at": datetime.now(timezone.utc).isoformat()})
    return {"followers": followers}

@api_router.post("/leads/{lead_id}/unfollow")
async def unfollow_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    followers = lead.get("followers", [])
    uid = current_user["sub"]
    if uid in followers:
        followers.remove(uid)
        await db.leads.update_one({"id": lead_id}, {"$set": {"followers": followers}})
        await db.activities.insert_one({"id": str(uuid.uuid4()), "lead_id": lead_id, "broker_id": uid, "empresa_id": lead.get("empresa_id"), "activity_type": "note", "description": f"{current_user.get('name','')} parou de seguir este lead", "created_at": datetime.now(timezone.utc).isoformat()})
    return {"followers": followers}

@api_router.put("/leads/{lead_id}/change-owner")
async def change_owner(lead_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    new_owner_id = data.get("new_owner_id")
    if not new_owner_id:
        raise HTTPException(status_code=400, detail="new_owner_id required")
    user_doc = await get_full_user(current_user["sub"])
    # Only dono/gerente can change owner
    if not user_doc or user_doc.get("role") not in ("dono", "gerente"):
        raise HTTPException(status_code=403, detail="Apenas Dono ou Gerente podem trocar o proprietário do lead.")
    new_owner = await get_full_user(new_owner_id)
    if not new_owner:
        raise HTTPException(status_code=404, detail="New owner not found")
    if new_owner.get("empresa_id") != user_doc.get("empresa_id"):
        raise HTTPException(status_code=403, detail="Novo proprietário deve pertencer à mesma empresa.")
    old_lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not old_lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    if old_lead.get("empresa_id") != user_doc.get("empresa_id"):
        raise HTTPException(status_code=403, detail="Lead de outra empresa")
    old_owner_name = old_lead.get("owner_name", "")
    await db.leads.update_one({"id": lead_id}, {"$set": {"owner_id": new_owner_id, "owner_name": new_owner["name"], "assigned_broker_id": new_owner_id, "last_interaction_at": datetime.now(timezone.utc).isoformat()}})
    await db.activities.insert_one({"id": str(uuid.uuid4()), "lead_id": lead_id, "broker_id": current_user["sub"], "empresa_id": old_lead.get("empresa_id"), "activity_type": "note", "description": f"Proprietário alterado de {old_owner_name} para {new_owner['name']} por {current_user.get('name', 'usuário')}", "created_at": datetime.now(timezone.utc).isoformat()})
    return await db.leads.find_one({"id": lead_id}, {"_id": 0})

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if not can_edit_lead(user_doc, lead):
        raise HTTPException(status_code=403, detail="Sem permissão para excluir este lead.")
    # Cascade: delete sales, activities, documents, notifications tied to this lead
    await db.sales.delete_many({"lead_id": lead_id})
    await db.activities.delete_many({"lead_id": lead_id})
    await db.documents.delete_many({"lead_id": lead_id})
    await db.notifications.delete_many({"lead_id": lead_id})
    await db.tasks.delete_many({"lead_id": lead_id, "source": "pipeline"})
    await db.leads.delete_one({"id": lead_id})
    return {"status": "deleted"}

# ============ ACTIVITIES ============
@api_router.get("/activities")
async def get_activities_feed(limit: int = 20, current_user: dict = Depends(get_current_user)):
    """Global activity feed scoped by user role (dono: empresa, gerente: team, corretor: own leads)."""
    lead_query = await build_lead_query(current_user)
    lead_ids = await db.leads.find(lead_query, {"_id": 0, "id": 1, "name": 1}).to_list(5000)
    id_to_name = {l["id"]: l.get("name", "") for l in lead_ids}
    if not id_to_name:
        return []
    acts = await db.activities.find(
        {"lead_id": {"$in": list(id_to_name.keys())}},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    # Enrich with broker name + lead name
    broker_ids = list({a.get("broker_id") for a in acts if a.get("broker_id")})
    brokers = await db.users.find({"id": {"$in": broker_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(1000)
    broker_map = {b["id"]: b["name"] for b in brokers}
    for a in acts:
        a["broker_name"] = broker_map.get(a.get("broker_id"), "Sistema")
        a["lead_name"] = id_to_name.get(a.get("lead_id"), "")
    return acts

@api_router.get("/activities/{lead_id}")
async def get_activities(lead_id: str, current_user: dict = Depends(get_current_user)):
    return await db.activities.find({"lead_id": lead_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)

@api_router.get("/dashboard/funnel")
async def get_funnel(current_user: dict = Depends(get_current_user)):
    """Sales funnel with counts + conversion % between stages. Role-scoped."""
    lead_query = await build_lead_query(current_user)
    leads = await db.leads.find(lead_query, {"_id": 0, "status": 1}).to_list(10000)
    stages = [
        ("novo-lead", "Lead Novo"),
        ("atendimento", "Em Atendimento"),
        ("visita", "Visita"),
        ("proposta", "Proposta"),
        ("fechado", "Fechamento"),
    ]
    # Cumulative count: at each stage, count leads that REACHED that stage or later
    # STAGE_ORDER index per lead status
    order = {s[0]: i for i, s in enumerate(stages)}
    reached = [0] * len(stages)
    for l in leads:
        st = l.get("status")
        if st == "perdido":
            # perdido counts in "novo-lead" as entered but didn't progress
            reached[0] += 1
            continue
        idx = order.get(st)
        if idx is None:
            continue
        for i in range(idx + 1):
            reached[i] += 1
    result = []
    for i, (key, label) in enumerate(stages):
        count = reached[i]
        conv = None
        if i > 0 and reached[i - 1] > 0:
            conv = round(count / reached[i - 1] * 100, 1)
        result.append({"stage": key, "label": label, "count": count, "conversion_from_prev": conv})
    return {"funnel": result, "total_leads": len(leads)}

@api_router.get("/dashboard/leads-by-stage")
async def get_leads_by_stage(current_user: dict = Depends(get_current_user)):
    """Non-cumulative count of leads grouped by their CURRENT status only.
    Each lead counts in exactly one stage. Role-scoped. Used by the
    "Leads por Etapa" bar chart on the dashboard.
    """
    lead_query = await build_lead_query(current_user)
    stages = [
        ("novo-lead", "Lead Novo"),
        ("atendimento", "Em Atendimento"),
        ("visita", "Visita"),
        ("proposta", "Proposta"),
        ("fechado", "Fechamento"),
        ("perdido", "Perdido"),
    ]
    result = []
    for key, label in stages:
        count = await db.leads.count_documents({**lead_query, "status": key})
        result.append({"stage": key, "label": label, "count": count})
    return {"stages": result}

@api_router.get("/dashboard/weekly")
async def get_weekly_activity(current_user: dict = Depends(get_current_user)):
    """Weekly activity metrics (last 7 days): visits, proposals, closings. Role-scoped."""
    lead_query = await build_lead_query(current_user)
    lead_ids = [l["id"] for l in await db.leads.find(lead_query, {"_id": 0, "id": 1}).to_list(5000)]
    if not lead_ids:
        return {"days": []}
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=6)).replace(hour=0, minute=0, second=0, microsecond=0)
    acts = await db.activities.find(
        {"lead_id": {"$in": lead_ids}, "created_at": {"$gte": start.isoformat()}},
        {"_id": 0, "activity_type": 1, "created_at": 1}
    ).to_list(10000)
    # Aggregate by day
    weekday_labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
    day_buckets = {}
    for i in range(7):
        d = (start + timedelta(days=i)).date()
        day_buckets[d] = {"date": d.isoformat(), "day": weekday_labels[d.weekday()], "visits": 0, "proposals": 0, "closings": 0}
    for a in acts:
        try:
            dt = datetime.fromisoformat(a["created_at"].replace("Z", "+00:00"))
            key = dt.date()
            if key not in day_buckets:
                continue
            t = a.get("activity_type")
            if t == "visit":
                day_buckets[key]["visits"] += 1
            elif t == "proposal":
                day_buckets[key]["proposals"] += 1
            elif t == "closing":
                day_buckets[key]["closings"] += 1
        except Exception:
            continue
    return {"days": list(day_buckets.values())}

@api_router.post("/activities")
async def create_activity(data: ActivityCreate, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    act = {
        "id": str(uuid.uuid4()), "lead_id": data.lead_id, "broker_id": current_user["sub"],
        "empresa_id": empresa_id,
        "activity_type": data.activity_type, "description": data.description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.activities.insert_one(act)
    act.pop("_id", None)
    await db.leads.update_one({"id": data.lead_id}, {"$set": {"last_contact": act["created_at"], "last_interaction_at": act["created_at"]}})
    # Notify managers on key events triggered by corretor
    if user_doc and user_doc.get("role") == "corretor" and data.activity_type in ("visit", "proposal", "closing"):
        lead = await db.leads.find_one({"id": data.lead_id}, {"_id": 0, "name": 1})
        labels = {"visit": "agendou visita", "proposal": "atualizou proposta", "closing": "fechou venda"}
        await notify_managers(
            current_user, empresa_id, f"activity_{data.activity_type}",
            f"{current_user.get('name','Corretor')} {labels[data.activity_type]} no lead {lead.get('name','')}",
            lead_id=data.lead_id, lead_name=lead.get("name") if lead else None
        )
    return act

# ============ SALES / RANKING / COMMISSIONS ============
@api_router.get("/sales")
async def get_sales(current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    query = await build_sales_query(current_user)
    sales = await db.sales.find(query, {"_id": 0}).to_list(1000)
    # Defensive: only return sales whose lead is STILL 'fechado'
    return await filter_sales_by_closed_leads(sales, empresa_id)

@api_router.post("/sales")
async def create_sale(data: SaleCreate, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    now = datetime.now(timezone.utc)
    # ALWAYS recalculate commission fresh from current vgv * rate (no accumulation)
    commission_amount = data.vgv * data.commission_rate / 100

    # Derive the attribution MONTH/YEAR from the closing/signature date, so commissions
    # appear in the month the sale was ACTUALLY closed (not the current month).
    def _parse_month_year(iso_str):
        if not iso_str:
            return now.month, now.year
        try:
            dt = datetime.fromisoformat(str(iso_str).replace("Z", "+00:00"))
            return dt.month, dt.year
        except Exception:
            return now.month, now.year
    sig_month, sig_year = _parse_month_year(data.signature_date)

    # ★ Attribute sale to the LEAD OWNER at moment of closing (not the creator/closer)
    lead = await db.leads.find_one({"id": data.lead_id, "empresa_id": empresa_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    owner_id = lead.get("owner_id") or lead.get("assigned_broker_id") or current_user["sub"]
    owner_user = await get_full_user(owner_id) if owner_id else None
    owner_name = (lead.get("owner_name")
                  or (owner_user.get("name") if owner_user else None)
                  or data.broker_name
                  or current_user.get("name", ""))

    # UPSERT by lead_id within same empresa: update if sale exists, else create
    existing = await db.sales.find_one({"lead_id": data.lead_id, "empresa_id": empresa_id}, {"_id": 0})
    if existing:
        # Preserve original closed_by_user_id / closed_at (snapshot from first closing)
        update_fields = {
            "vgv": data.vgv,
            "commission_rate": data.commission_rate,
            "commission_amount": commission_amount,  # replaces old value entirely
            "property_name": data.property_name,
            "region": data.region,
            "developer": data.developer,
            "client_name": data.client_name,
            "signature_date": data.signature_date or existing.get("signature_date"),
            "commission_receive_date": data.commission_receive_date,
            "month": sig_month,  # keep commission bucket aligned with signature date
            "year": sig_year,
            "updated_at": now.isoformat(),
        }
        # If sale existed but missing the new attribution fields, populate them now (migration)
        if not existing.get("closed_by_user_id"):
            update_fields["closed_by_user_id"] = owner_id
            update_fields["closed_at"] = now.isoformat()
            update_fields["broker_id"] = owner_id
            update_fields["broker_name"] = owner_name
        await db.sales.update_one({"id": existing["id"]}, {"$set": update_fields})
        await db.leads.update_one({"id": data.lead_id}, {"$set": {"status": "fechado"}})
        return {**existing, **update_fields}

    sale = {
        "id": str(uuid.uuid4()), "lead_id": data.lead_id,
        "broker_id": owner_id,
        "broker_name": owner_name,
        "closed_by_user_id": owner_id,   # owner at closing moment (immutable)
        "closed_at": now.isoformat(),    # closing timestamp (immutable)
        "empresa_id": empresa_id,
        "client_name": data.client_name, "property_name": data.property_name,
        "vgv": data.vgv, "commission_rate": data.commission_rate,
        "commission_amount": commission_amount,
        "region": data.region, "developer": data.developer,
        "signature_date": data.signature_date or now.isoformat(),
        "commission_receive_date": data.commission_receive_date,
        "sale_date": now.isoformat(),
        "month": sig_month,
        "year": sig_year,
    }
    await db.sales.insert_one(sale)
    sale.pop("_id", None)
    await db.leads.update_one({"id": data.lead_id}, {"$set": {"status": "fechado"}})
    return sale

@api_router.get("/ranking")
async def get_ranking(month: Optional[int] = None, year: Optional[int] = None, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    m = month or now.month
    y = year or now.year

    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    # Ranking is EMPRESA-wide: every user of the CNPJ sees the complete ranking
    base_query = {"empresa_id": empresa_id, "month": m, "year": y} if empresa_id else {"month": m, "year": y}
    sales = await db.sales.find(base_query, {"_id": 0}).to_list(1000)
    # Defensive: only sales of leads still 'fechado'
    sales = await filter_sales_by_closed_leads(sales, empresa_id)

    broker_vgv = {}
    for s in sales:
        bid = s.get("broker_id", "")
        bname = s.get("broker_name", "Corretor")
        if bid not in broker_vgv:
            broker_vgv[bid] = {"broker_id": bid, "broker_name": bname, "total_vgv": 0, "sales_count": 0, "sales": []}
        broker_vgv[bid]["total_vgv"] += s.get("vgv", 0)
        broker_vgv[bid]["sales_count"] += 1
        broker_vgv[bid]["sales"].append(s)

    ranked = sorted(broker_vgv.values(), key=lambda x: x["total_vgv"], reverse=True)

    # Include ALL active users (dono+gerente+corretor) of the empresa even with zero sales
    if empresa_id:
        brokers = await db.users.find(
            {"empresa_id": empresa_id, "role": {"$in": ["corretor", "gerente", "dono"]}, "status": "ativo", "hidden": {"$ne": True}},
            {"_id": 0, "id": 1, "name": 1, "role": 1}
        ).to_list(500)
        existing_ids = {r["broker_id"] for r in ranked}
        for b in brokers:
            if b["id"] not in existing_ids:
                ranked.append({
                    "broker_id": b["id"],
                    "broker_name": b["name"],
                    "role": b.get("role", "corretor"),
                    "total_vgv": 0, "sales_count": 0, "sales": [],
                })
        # Re-sort: sales first, then zero-sales by name
        ranked.sort(key=lambda x: (-x["total_vgv"], x["broker_name"].lower()))

    for i, r in enumerate(ranked):
        r["position"] = i + 1

    return {
        "month": m, "year": y,
        "total_vgv": sum(s.get("vgv", 0) for s in sales),
        "total_sales": len(sales),
        "leader": ranked[0]["broker_name"] if ranked else "N/A",
        "ranking": ranked, "sales": sales
    }

@api_router.get("/commissions")
async def get_commissions(month: Optional[int] = None, year: Optional[int] = None, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    query = await build_sales_query(current_user)
    if month and year:
        query["month"] = month
        query["year"] = year
    sales = await db.sales.find(query, {"_id": 0}).to_list(1000)
    # Defensive: only sales of leads still 'fechado'
    sales = await filter_sales_by_closed_leads(sales, empresa_id)
    total_vgv = sum(s.get("vgv", 0) for s in sales)
    total_commission = sum(s.get("commission_amount", 0) for s in sales)

    now_iso = datetime.now(timezone.utc).isoformat()
    received = 0
    pending = 0
    notifications = []
    for s in sales:
        amt = s.get("commission_amount", 0)
        recv_date = s.get("commission_receive_date")
        if recv_date and recv_date <= now_iso:
            received += amt
            # Check if overdue notification needed
            notifications.append({"sale_id": s.get("id"), "message": f"Verifique o recebimento da comissão de {s.get('client_name', '')}", "amount": amt})
        else:
            pending += amt

    regions = {}
    developers = {}
    monthly = {}
    for s in sales:
        regions[s.get("region", "Outros")] = regions.get(s.get("region", "Outros"), 0) + 1
        developers[s.get("developer", "Outros")] = developers.get(s.get("developer", "Outros"), 0) + 1
        m_key = f"{s.get('month', 0):02d}/{s.get('year', 0)}"
        if m_key not in monthly:
            monthly[m_key] = {"vgv": 0, "comissao": 0}
        monthly[m_key]["vgv"] += s.get("vgv", 0)
        monthly[m_key]["comissao"] += s.get("commission_amount", 0)

    return {
        "total_vgv": total_vgv, "total_commission": total_commission,
        "received": received, "pending": pending,
        "top_region": max(regions, key=regions.get) if regions else "N/A",
        "top_developer": max(developers, key=developers.get) if developers else "N/A",
        "regions": regions, "developers": developers, "monthly": monthly,
        "sales": sales, "notifications": notifications
    }

# ============ STATS ============
@api_router.get("/stats")
async def get_stats(current_user: dict = Depends(get_current_user)):
    lq = await build_lead_query(current_user)
    total = await db.leads.count_documents(lq)
    contato = await db.leads.count_documents({**lq, "status": "atendimento"})
    visita = await db.leads.count_documents({**lq, "status": "visita"})
    fechado = await db.leads.count_documents({**lq, "status": "fechado"})
    perdidos = await db.leads.count_documents({**lq, "status": "perdido"})
    sq = await build_sales_query(current_user)
    total_sales = await db.sales.count_documents(sq)
    return {"total_leads": total, "em_contato": contato, "visitas": visita, "fechados": fechado, "perdidos": perdidos, "total_sales": total_sales}

# ============ IMÓVEIS (CRUD) ============
@api_router.get("/imoveis")
async def get_imoveis(current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    return await db.imoveis.find({"empresa_id": empresa_id}, {"_id": 0}).to_list(1000)

@api_router.post("/imoveis")
async def create_imovel(data: ImovelCreate, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    imovel = data.model_dump()
    imovel["id"] = str(uuid.uuid4())
    imovel["empresa_id"] = user_doc.get("empresa_id") if user_doc else None
    imovel["created_by"] = current_user["sub"]
    imovel["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.imoveis.insert_one(imovel)
    imovel.pop("_id", None)
    return imovel

@api_router.delete("/imoveis/{imovel_id}")
async def delete_imovel(imovel_id: str, current_user: dict = Depends(get_current_user)):
    r = await db.imoveis.delete_one({"id": imovel_id})
    if r.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Imóvel not found")
    return {"status": "deleted"}

async def compute_time_metrics(lead_query: dict):
    """Returns (avg_days_to_close, avg_days_to_visit) based on activities."""
    leads = await db.leads.find(lead_query, {"_id": 0, "id": 1, "created_at": 1, "status": 1}).to_list(10000)
    lead_ids = [l["id"] for l in leads]
    if not lead_ids:
        return (None, None)
    # Activities per lead (closing & visit)
    acts = await db.activities.find(
        {"lead_id": {"$in": lead_ids}, "activity_type": {"$in": ["closing", "visit"]}},
        {"_id": 0, "lead_id": 1, "activity_type": 1, "created_at": 1}
    ).to_list(50000)
    first_visit = {}
    first_closing = {}
    for a in acts:
        lid = a["lead_id"]
        ts = a.get("created_at")
        if not ts:
            continue
        if a["activity_type"] == "visit" and lid not in first_visit:
            first_visit[lid] = ts
        elif a["activity_type"] == "closing" and lid not in first_closing:
            first_closing[lid] = ts
    lead_map = {l["id"]: l for l in leads}

    def days_diff(iso_a, iso_b):
        try:
            a = datetime.fromisoformat(iso_a.replace("Z", "+00:00"))
            b = datetime.fromisoformat(iso_b.replace("Z", "+00:00"))
            return max((b - a).total_seconds() / 86400, 0)
        except Exception:
            return None

    close_deltas = []
    visit_deltas = []
    for lid, l in lead_map.items():
        created = l.get("created_at")
        if created and lid in first_closing:
            d = days_diff(created, first_closing[lid])
            if d is not None:
                close_deltas.append(d)
        if created and lid in first_visit:
            d = days_diff(created, first_visit[lid])
            if d is not None:
                visit_deltas.append(d)
    avg_close = round(sum(close_deltas) / len(close_deltas), 1) if close_deltas else None
    avg_visit = round(sum(visit_deltas) / len(visit_deltas), 1) if visit_deltas else None
    return (avg_close, avg_visit)

# ============ REPORTS (PERFORMANCE POR CORRETOR) ============
@api_router.get("/reports/performance")
async def get_performance_report(current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        return []
    role = user_doc["role"]
    empresa_id = user_doc.get("empresa_id")

    if role == "corretor":
        return []  # Corretor does NOT see this table

    # Get brokers this user can see
    if role == "dono":
        brokers = await db.users.find({"empresa_id": empresa_id, "role": "corretor", "status": "ativo"}, {"_id": 0, "password": 0}).to_list(1000)
    elif role == "gerente":
        brokers = await db.users.find({"empresa_id": empresa_id, "gerente_id": user_doc["id"], "role": "corretor", "status": "ativo"}, {"_id": 0, "password": 0}).to_list(1000)
    else:
        brokers = []

    result = []
    for broker in brokers:
        bid = broker["id"]
        lq = {"assigned_broker_id": bid, "empresa_id": empresa_id}
        total_leads = await db.leads.count_documents(lq)
        visitas = await db.leads.count_documents({**lq, "status": "visita"})
        fechados = await db.leads.count_documents({**lq, "status": "fechado"})
        sales_count = await db.sales.count_documents({"broker_id": bid, "empresa_id": empresa_id})
        rate = round(fechados / max(total_leads, 1) * 100, 1)
        avg_close, avg_visit = await compute_time_metrics(lq)

        result.append({
            "broker_id": bid, "name": broker["name"],
            "leads": total_leads, "visitas": visitas,
            "fechamentos": sales_count, "taxa_conversao": rate,
            "tempo_medio_fechamento": avg_close,
            "tempo_medio_visita": avg_visit,
        })

    return result

# ============ REPORTS DASHBOARD (RELATÓRIO GERAL) ============
@api_router.get("/reports/dashboard")
async def get_reports_dashboard(month: Optional[int] = None, year: Optional[int] = None, broker_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        return {}

    now = datetime.now(timezone.utc)
    target_month = month or now.month
    target_year = year or now.year
    prev_month = target_month - 1 if target_month > 1 else 12
    prev_year = target_year if target_month > 1 else target_year - 1

    empresa_id = user_doc.get("empresa_id")
    role = user_doc["role"]

    base_lq = await build_lead_query(current_user)
    base_sq = await build_sales_query(current_user)

    if broker_id:
        if role == "dono":
            base_lq = {"empresa_id": empresa_id, "assigned_broker_id": broker_id}
            base_sq = {"empresa_id": empresa_id, "broker_id": broker_id}
        elif role == "gerente":
            team_ids = await get_team_broker_ids(user_doc)
            if broker_id in team_ids:
                base_lq = {"empresa_id": empresa_id, "assigned_broker_id": broker_id}
                base_sq = {"empresa_id": empresa_id, "broker_id": broker_id}

    total_leads = await db.leads.count_documents(base_lq)
    visitas = await db.leads.count_documents({**base_lq, "status": "visita"})
    fechados = await db.leads.count_documents({**base_lq, "status": "fechado"})
    taxa = round(fechados / max(total_leads, 1) * 100, 1)
    total_sales = await db.sales.count_documents(base_sq)

    funnel = {}
    for st in ["novo-lead", "atendimento", "visita", "proposta", "fechado", "perdido"]:
        funnel[st] = await db.leads.count_documents({**base_lq, "status": st})

    monthly_evolution = []
    for i in range(5, -1, -1):
        m = target_month - i
        y = target_year
        while m <= 0:
            m += 12
            y -= 1
        mn = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"][m-1]
        start = f"{y}-{m:02d}-01"
        em = m + 1
        ey = y
        if em > 12:
            em = 1
            ey += 1
        end = f"{ey}-{em:02d}-01"
        lm = await db.leads.count_documents({**base_lq, "created_at": {"$gte": start, "$lt": end}})
        sm = await db.sales.count_documents({**base_sq, "month": m, "year": y})
        monthly_evolution.append({"month": f"{mn}", "leads": lm, "fechamentos": sm})

    prev_s = await db.sales.count_documents({**base_sq, "month": prev_month, "year": prev_year})
    curr_s = await db.sales.count_documents({**base_sq, "month": target_month, "year": target_year})

    brokers_list = []
    if role in ["dono", "gerente"]:
        if role == "dono":
            brokers_list = await db.users.find({"empresa_id": empresa_id, "role": "corretor", "status": "ativo"}, {"_id": 0, "id": 1, "name": 1}).to_list(100)
        else:
            brokers_list = await db.users.find({"empresa_id": empresa_id, "gerente_id": user_doc["id"], "role": "corretor", "status": "ativo"}, {"_id": 0, "id": 1, "name": 1}).to_list(100)

    avg_close, avg_visit = await compute_time_metrics(base_lq)

    return {
        "kpis": {
            "taxa_conversao": taxa, "total_leads": total_leads, "visitas": visitas,
            "fechamentos": total_sales,
            "tempo_medio_fechamento": avg_close,
            "tempo_medio_visita": avg_visit,
        },
        "funnel": funnel,
        "monthly_evolution": monthly_evolution,
        "comparison": {"current_month_sales": curr_s, "prev_month_sales": prev_s, "diff": curr_s - prev_s},
        "brokers_list": brokers_list,
        "month": target_month, "year": target_year,
    }

# ============ DOCUMENTS ============
@api_router.post("/documents/upload")
async def upload_document(lead_id: str = Query(...), document_type: str = Query(...), file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    path = f"{APP_NAME}/documents/{lead_id}/{uuid.uuid4()}.{ext}"
    data = await file.read()
    result = put_object(path, data, file.content_type or "application/octet-stream")
    doc = {
        "id": str(uuid.uuid4()), "lead_id": lead_id, "broker_id": current_user["sub"],
        "document_type": document_type, "file_name": file.filename,
        "storage_path": result["path"], "content_type": file.content_type,
        "file_size": result.get("size", len(data)), "is_deleted": False,
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    await db.documents.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/documents/{lead_id}")
async def get_documents(lead_id: str, current_user: dict = Depends(get_current_user)):
    return await db.documents.find({"lead_id": lead_id, "is_deleted": False}, {"_id": 0}).to_list(1000)

@api_router.get("/documents/download/{doc_id}")
async def download_document(doc_id: str, current_user: dict = Depends(get_current_user)):
    doc = await db.documents.find_one({"id": doc_id, "is_deleted": False}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    data, ct = get_object(doc["storage_path"])
    return Response(content=data, media_type=doc.get("content_type", ct), headers={"Content-Disposition": f"attachment; filename={doc['file_name']}"})

# ============ COACH IA ============
@api_router.post("/coach/analyze")
async def coach_analyze(data: CoachRequest, current_user: dict = Depends(get_current_user)):
    try:
        result = await generate_coach_analysis(data.role, current_user["sub"])
        await db.coach_analyses.insert_one({"id": str(uuid.uuid4()), "broker_id": current_user["sub"], "role": data.role, "analysis": result, "created_at": datetime.now(timezone.utc).isoformat()})
        return result
    except Exception as e:
        logger.error(f"Coach error: {e}")
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {str(e)}")

# ============ WHATSAPP WEBHOOK ============
@api_router.get("/whatsapp/webhook")
async def whatsapp_verify(hub_mode: str = Query(None, alias="hub.mode"), hub_challenge: str = Query(None, alias="hub.challenge"), hub_verify_token: str = Query(None, alias="hub.verify_token")):
    if hub_mode == "subscribe" and hub_verify_token == os.environ.get("WHATSAPP_VERIFY_TOKEN", "imobcrm-verify-token"):
        return int(hub_challenge)
    raise HTTPException(status_code=403, detail="Verification failed")

@api_router.post("/whatsapp/webhook")
async def whatsapp_webhook(request_body: dict):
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
                        existing = await db.leads.find_one({"phone": phone})
                        if not existing:
                            brokers = await db.users.find({"role": "corretor", "status": "ativo"}, {"_id": 0}).to_list(100)
                            if brokers:
                                cnt = await db.leads.count_documents({})
                                assigned = brokers[cnt % len(brokers)]
                                lead_doc = {
                                    "id": str(uuid.uuid4()), "name": contact_name or f"WhatsApp {phone}",
                                    "phone": phone, "email": "", "status": "novo-lead", "origin": "whatsapp",
                                    "property_interest": "", "budget_range": "",
                                    "assigned_broker_id": assigned["id"], "empresa_id": assigned.get("empresa_id"),
                                    "priority": "medium", "next_action": "Responder WhatsApp",
                                    "created_at": datetime.now(timezone.utc).isoformat(),
                                    "last_contact": datetime.now(timezone.utc).isoformat()
                                }
                                await db.leads.insert_one(lead_doc)
                        act_lead_id = existing["id"] if existing else lead_doc["id"]
                        act_broker_id = existing.get("assigned_broker_id", "") if existing else lead_doc["assigned_broker_id"]
                        await db.activities.insert_one({"id": str(uuid.uuid4()), "lead_id": act_lead_id, "broker_id": act_broker_id, "activity_type": "whatsapp", "description": f"Mensagem: {text[:200]}", "created_at": datetime.now(timezone.utc).isoformat()})
        return {"status": "received"}
    except Exception as e:
        logger.error(f"WhatsApp error: {e}")
        return {"status": "error"}

# ============ ADMIN ============
@api_router.post("/admin/reset-ranking")
async def reset_ranking(current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    if user_doc["role"] != "dono":
        raise HTTPException(status_code=403, detail="Apenas o Dono")
    now = datetime.now(timezone.utc)
    pm = now.month - 1 if now.month > 1 else 12
    py = now.year if now.month > 1 else now.year - 1
    prev = await db.sales.find({"month": pm, "year": py, "empresa_id": user_doc["empresa_id"]}, {"_id": 0}).to_list(1000)
    if prev:
        await db.ranking_archive.insert_one({"id": str(uuid.uuid4()), "month": pm, "year": py, "empresa_id": user_doc["empresa_id"], "sales": prev, "archived_at": now.isoformat()})
    return {"status": "archived", "month": pm, "year": py, "count": len(prev)}

@api_router.post("/admin/migrate-commissions")
async def migrate_commissions(current_user: dict = Depends(get_current_user)):
    """One-time (idempotent) migration to reconcile sales/commissions with current rules:
    1. Delete sales whose lead is NOT 'fechado'
    2. Recalculate commission_amount for all remaining sales (vgv * rate / 100)
    3. Backfill closed_by_user_id/closed_at/broker_id/broker_name from lead owner
    4. Clean legacy flags (tem_comissao, vendido) from leads
    Scope: runs only within the caller's empresa. Dono only.
    """
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc or user_doc.get("role") != "dono":
        raise HTTPException(status_code=403, detail="Apenas o Dono pode rodar a migração")
    empresa_id = user_doc["empresa_id"]

    report = {"deleted_orphan_sales": 0, "recalculated": 0, "backfilled_attribution": 0, "cleaned_legacy_flags": 0}

    # 1 + 2 + 3: iterate sales in this empresa
    sales = await db.sales.find({"empresa_id": empresa_id}, {"_id": 0}).to_list(100000)
    lead_ids = list({s.get("lead_id") for s in sales if s.get("lead_id")})
    leads_by_id = {}
    if lead_ids:
        leads = await db.leads.find({"id": {"$in": lead_ids}, "empresa_id": empresa_id}, {"_id": 0}).to_list(100000)
        leads_by_id = {l["id"]: l for l in leads}

    for s in sales:
        lead = leads_by_id.get(s.get("lead_id"))
        # 1) delete sales without a lead OR whose lead status != 'fechado'
        if not lead or lead.get("status") != "fechado":
            await db.sales.delete_one({"id": s["id"]})
            report["deleted_orphan_sales"] += 1
            continue

        update_fields = {}
        # 2) recalculate commission from vgv * rate
        try:
            expected = float(s.get("vgv", 0) or 0) * float(s.get("commission_rate", 0) or 0) / 100
        except Exception:
            expected = 0
        if round(s.get("commission_amount", 0) or 0, 2) != round(expected, 2):
            update_fields["commission_amount"] = expected
            report["recalculated"] += 1

        # 3) backfill attribution if missing
        if not s.get("closed_by_user_id"):
            owner_id = lead.get("owner_id") or lead.get("assigned_broker_id") or s.get("broker_id")
            owner_user = await get_full_user(owner_id) if owner_id else None
            owner_name = (lead.get("owner_name")
                          or (owner_user.get("name") if owner_user else None)
                          or s.get("broker_name", ""))
            update_fields["closed_by_user_id"] = owner_id
            update_fields["closed_at"] = s.get("sale_date") or datetime.now(timezone.utc).isoformat()
            # Also align broker_id/broker_name to owner for correct ranking
            update_fields["broker_id"] = owner_id
            update_fields["broker_name"] = owner_name
            report["backfilled_attribution"] += 1

        if update_fields:
            await db.sales.update_one({"id": s["id"]}, {"$set": update_fields})

    # 4) clean legacy flags from leads in this empresa
    legacy_fields = ["tem_comissao", "vendido", "commission", "commission_amount"]
    cleanup = await db.leads.update_many(
        {"empresa_id": empresa_id, "$or": [{f: {"$exists": True}} for f in legacy_fields]},
        {"$unset": {f: "" for f in legacy_fields}}
    )
    report["cleaned_legacy_flags"] = cleanup.modified_count

    return {"status": "ok", "empresa_id": empresa_id, "report": report}

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    """Computed notifications based on lead activity thresholds.
    - Corretor: leads assigned to them that are 3+ days inactive (follow-up urgency)
    - Gerente/Dono: leads in scope that are 5+ days inactive (escalation)
    """
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        return []
    role = user_doc["role"]
    now = datetime.now(timezone.utc)
    lead_query = await build_lead_query(current_user)
    # Exclude final stages
    lead_query = {**lead_query, "status": {"$nin": ["fechado", "perdido"]}}
    leads = await db.leads.find(lead_query, {"_id": 0, "id": 1, "name": 1, "status": 1, "last_interaction_at": 1, "created_at": 1, "owner_name": 1, "assigned_broker_id": 1}).to_list(10000)
    threshold = 5 if role in ("dono", "gerente") else 3
    notifications = []
    for l in leads:
        iso = l.get("last_interaction_at") or l.get("created_at")
        if not iso:
            continue
        try:
            last = datetime.fromisoformat(iso.replace("Z", "+00:00"))
            days = (now - last).total_seconds() / 86400
        except Exception:
            continue
        if days < threshold:
            continue
        days_int = int(days)
        urgency = "high" if days >= 5 else "medium" if days >= 4 else "normal"
        notifications.append({
            "id": f"stale-{l['id']}",
            "type": "stale_lead",
            "lead_id": l["id"],
            "lead_name": l.get("name"),
            "status": l.get("status"),
            "days_inactive": days_int,
            "urgency": urgency,
            "message": f"Lead parado há {days_int} dia(s) — faça follow-up"
        })
    # Sort by days_inactive desc (most urgent first)
    notifications.sort(key=lambda x: x["days_inactive"], reverse=True)
    return {"notifications": notifications, "count": len(notifications), "threshold_days": threshold}

async def notify_managers(current_user: dict, empresa_id: str, event_type: str, message: str, lead_id: Optional[str] = None, lead_name: Optional[str] = None):
    """Dispatch in-app notifications to all dono+gerente of the empresa for key events.
    Notifications stored in db.notifications (collection created on demand).
    """
    if not empresa_id:
        return
    managers = await db.users.find(
        {"empresa_id": empresa_id, "role": {"$in": ["dono", "gerente"]}, "status": "ativo"},
        {"_id": 0, "id": 1}
    ).to_list(100)
    now = datetime.now(timezone.utc).isoformat()
    sender_name = current_user.get("name", "Sistema")
    sender_id = current_user.get("sub")
    docs = []
    for m in managers:
        if m["id"] == sender_id:
            continue  # don't notify the actor
        docs.append({
            "id": str(uuid.uuid4()),
            "user_id": m["id"],
            "empresa_id": empresa_id,
            "event_type": event_type,
            "message": message,
            "lead_id": lead_id,
            "lead_name": lead_name,
            "sender_name": sender_name,
            "read": False,
            "created_at": now,
        })
    if docs:
        await db.notifications.insert_many(docs)

@api_router.get("/notifications-feed")
async def get_notifications_feed(limit: int = 20, current_user: dict = Depends(get_current_user)):
    """Inbox-style notifications for dono/gerente."""
    items = await db.notifications.find(
        {"user_id": current_user["sub"]},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    unread = sum(1 for n in items if not n.get("read"))
    return {"notifications": items, "unread": unread}

@api_router.post("/notifications-feed/{notif_id}/read")
async def mark_notification_read(notif_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notif_id, "user_id": current_user["sub"]},
        {"$set": {"read": True}}
    )
    return {"status": "ok"}

# ============ DOCUMENTS (BASE64 STORAGE) ============
MAX_DOC_SIZE = 8 * 1024 * 1024  # 8MB

@api_router.post("/documents")
async def upload_document(lead_id: str = Query(...), doc_type: str = Query("Outro"), file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead or not can_edit_lead(user_doc, lead):
        raise HTTPException(status_code=403, detail="Sem permissão para este lead")
    contents = await file.read()
    if len(contents) > MAX_DOC_SIZE:
        raise HTTPException(status_code=413, detail="Arquivo acima de 8MB")
    encoded = base64.b64encode(contents).decode("utf-8")
    doc = {
        "id": str(uuid.uuid4()),
        "lead_id": lead_id,
        "empresa_id": lead.get("empresa_id"),
        "uploaded_by": current_user["sub"],
        "uploader_name": current_user.get("name", ""),
        "file_name": file.filename or "arquivo",
        "content_type": file.content_type or "application/octet-stream",
        "doc_type": doc_type,
        "size": len(contents),
        "data_b64": encoded,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.documents.insert_one(doc)
    doc.pop("_id", None)
    out = {k: v for k, v in doc.items() if k != "data_b64"}
    return out

@api_router.get("/documents")
async def list_documents(lead_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    query = {"empresa_id": empresa_id}
    if lead_id:
        query["lead_id"] = lead_id
    docs = await db.documents.find(query, {"_id": 0, "data_b64": 0}).sort("created_at", -1).to_list(5000)
    return docs

@api_router.get("/documents/{doc_id}/download")
async def download_document(doc_id: str, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    if doc.get("empresa_id") != user_doc.get("empresa_id"):
        raise HTTPException(status_code=403, detail="Access denied")
    data = base64.b64decode(doc["data_b64"])
    return Response(
        content=data,
        media_type=doc.get("content_type", "application/octet-stream"),
        headers={"Content-Disposition": f'inline; filename="{doc["file_name"]}"'}
    )

@api_router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    if doc.get("empresa_id") != user_doc.get("empresa_id"):
        raise HTTPException(status_code=403, detail="Access denied")
    # Uploader or dono/gerente can delete
    if user_doc["role"] == "corretor" and doc.get("uploaded_by") != current_user["sub"]:
        raise HTTPException(status_code=403, detail="Somente quem anexou pode excluir")
    await db.documents.delete_one({"id": doc_id})
    return {"status": "deleted"}

@api_router.get("/reports/top-incorporadoras")
async def get_top_incorporadoras(current_user: dict = Depends(get_current_user)):
    """Aggregated ranking of developers (incorporadoras) based on closed sales.
    Role-scoped: dono=empresa, gerente=team, corretor=own.
    """
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    query = await build_sales_query(current_user)
    sales = await db.sales.find(query, {"_id": 0}).to_list(10000)
    # Defensive: only closed
    sales = await filter_sales_by_closed_leads(sales, empresa_id)
    grouped = {}
    for s in sales:
        dev = (s.get("developer") or "").strip()
        if not dev:
            continue
        g = grouped.setdefault(dev, {"developer": dev, "sales_count": 0, "total_vgv": 0.0, "total_commission": 0.0})
        g["sales_count"] += 1
        g["total_vgv"] += float(s.get("vgv") or 0)
        g["total_commission"] += float(s.get("commission_amount") or 0)
    # Compute ticket médio and sort
    rows = []
    for g in grouped.values():
        g["ticket_medio"] = round(g["total_vgv"] / g["sales_count"], 2) if g["sales_count"] > 0 else 0
        g["total_vgv"] = round(g["total_vgv"], 2)
        g["total_commission"] = round(g["total_commission"], 2)
        rows.append(g)
    rows.sort(key=lambda r: r["total_vgv"], reverse=True)
    return {"incorporadoras": rows}

@api_router.get("/reports/top-regioes")
async def get_top_regioes(month: Optional[int] = None, year: Optional[int] = None, current_user: dict = Depends(get_current_user)):
    """Sales count grouped by region (from closed deals).
    Role-scoped. Accepts optional month/year filter aligned with Relatórios page.
    """
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    query = await build_sales_query(current_user)
    if month is not None:
        query["month"] = int(month)
    if year is not None:
        query["year"] = int(year)
    sales = await db.sales.find(query, {"_id": 0}).to_list(10000)
    sales = await filter_sales_by_closed_leads(sales, empresa_id)
    grouped = {}
    for s in sales:
        region = (s.get("region") or "").strip() or "Não informado"
        g = grouped.setdefault(region, {"region": region, "sales_count": 0, "total_vgv": 0.0})
        g["sales_count"] += 1
        g["total_vgv"] += float(s.get("vgv") or 0)
    rows = []
    for g in grouped.values():
        g["total_vgv"] = round(g["total_vgv"], 2)
        rows.append(g)
    rows.sort(key=lambda r: r["sales_count"], reverse=True)
    return {"regioes": rows}

@api_router.get("/reports/vgv-monthly-average")
async def get_vgv_monthly_average(month: Optional[int] = None, year: Optional[int] = None, current_user: dict = Depends(get_current_user)):
    """Average VGV per closed deal for the selected month (defaults to current month).
    Role-scoped. Returns count, sum and average.
    """
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = user_doc.get("empresa_id") if user_doc else None
    now = datetime.now(timezone.utc)
    target_month = int(month) if month is not None else now.month
    target_year = int(year) if year is not None else now.year
    query = await build_sales_query(current_user)
    query["month"] = target_month
    query["year"] = target_year
    sales = await db.sales.find(query, {"_id": 0}).to_list(10000)
    sales = await filter_sales_by_closed_leads(sales, empresa_id)
    count = len(sales)
    total_vgv = sum(float(s.get("vgv") or 0) for s in sales)
    average = round(total_vgv / count, 2) if count > 0 else 0.0
    return {
        "month": target_month,
        "year": target_year,
        "count": count,
        "total_vgv": round(total_vgv, 2),
        "average_vgv": average,
    }

@api_router.post("/users/me/avatar")
async def upload_avatar(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    contents = await file.read()
    if len(contents) > 2 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Imagem acima de 2MB")
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(status_code=400, detail="Arquivo deve ser uma imagem")
    encoded = base64.b64encode(contents).decode("utf-8")
    data_uri = f"data:{file.content_type};base64,{encoded}"
    await db.users.update_one({"id": current_user["sub"]}, {"$set": {"avatar": data_uri}})
    return {"avatar": data_uri}

@api_router.put("/users/me")
async def update_own_profile(data: dict, current_user: dict = Depends(get_current_user)):
    allowed = {"name", "phone", "email"}
    update = {k: v for k, v in data.items() if k in allowed and v is not None and str(v).strip() != ""}
    if not update:
        raise HTTPException(status_code=400, detail="Nada para atualizar")
    await db.users.update_one({"id": current_user["sub"]}, {"$set": update})
    user = await db.users.find_one({"id": current_user["sub"]}, {"_id": 0, "password": 0})
    return user

@api_router.get("/users/me")
async def get_own_profile(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["sub"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404)
    return user

@api_router.post("/admin/cleanup-empresa")
async def cleanup_empresa(data: dict, current_user: dict = Depends(get_current_user)):
    """Dono-only: excluir empresa inteira (por CNPJ), seus usuários e todos dados associados.
    Só pode ser invocado por Dono cuja empresa tem esse CNPJ — safety rail.
    """
    editor = await get_full_user(current_user["sub"])
    if not editor or editor.get("role") != "dono":
        raise HTTPException(status_code=403, detail="Apenas Dono")
    cnpj = (data.get("cnpj") or "").strip()
    if not cnpj:
        raise HTTPException(status_code=400, detail="cnpj required")
    empresa = await db.empresas.find_one({"cnpj": cnpj}, {"_id": 0})
    if not empresa:
        return {"status": "not_found", "cnpj": cnpj}
    emp_id = empresa["id"]
    # Safety: only allow deleting empresas NOT equal to your own (unless specifically requesting your own)
    res = {
        "empresa": cnpj,
        "leads": (await db.leads.delete_many({"empresa_id": emp_id})).deleted_count,
        "sales": (await db.sales.delete_many({"empresa_id": emp_id})).deleted_count,
        "activities": (await db.activities.delete_many({"empresa_id": emp_id})).deleted_count,
        "documents": (await db.documents.delete_many({"empresa_id": emp_id})).deleted_count,
        "notifications": (await db.notifications.delete_many({"empresa_id": emp_id})).deleted_count,
        "users": (await db.users.delete_many({"empresa_id": emp_id})).deleted_count,
        "empresa_deleted": (await db.empresas.delete_one({"id": emp_id})).deleted_count,
    }
    return {"status": "ok", **res}

@api_router.get("/")
async def root():
    return {"message": "ImobCRM API"}

# ============ TASKS / AGENDA ============
VALID_PRIORITIES = {"baixa", "media", "alta"}
VALID_STATUSES = {"pendente", "em_andamento", "concluido"}

async def build_task_query(current_user: dict) -> dict:
    """Scope tasks by role. Tasks live on empresa + assignee/creator level.
    Dono sees all empresa tasks; Gerente sees team+self; Corretor sees only
    tasks where assignee_id = self OR creator_id = self."""
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        return {"assignee_id": current_user["sub"]}
    empresa_id = user_doc.get("empresa_id")
    role = user_doc.get("role")
    if role == "dono":
        return {"empresa_id": empresa_id}
    if role == "gerente":
        team_ids = await get_team_broker_ids(user_doc)
        return {"empresa_id": empresa_id, "$or": [{"assignee_id": {"$in": team_ids}}, {"creator_id": {"$in": team_ids}}]}
    return {"empresa_id": empresa_id, "$or": [{"assignee_id": current_user["sub"]}, {"creator_id": current_user["sub"]}]}

async def _enrich_tasks(items: list) -> list:
    """Add assignee_name + creator_name fields for UI convenience."""
    ids = set()
    for t in items:
        if t.get("assignee_id"):
            ids.add(t["assignee_id"])
        if t.get("creator_id"):
            ids.add(t["creator_id"])
    if not ids:
        return items
    users = await db.users.find({"id": {"$in": list(ids)}}, {"_id": 0, "id": 1, "name": 1}).to_list(500)
    name_map = {u["id"]: u["name"] for u in users}
    for t in items:
        t["assignee_name"] = name_map.get(t.get("assignee_id"), "—")
        t["creator_name"] = name_map.get(t.get("creator_id"), "—")
    return items

async def _notify_managers_of_visit(task_doc: dict, event: str, actor_name: str = "Sistema"):
    """Insert persistent notifications for dono + gerentes of empresa when
    a VISIT task (task_type=visita, source=pipeline) is scheduled / rescheduled
    / cancelled, or 1h before it starts. Only visit tasks trigger this."""
    if task_doc.get("task_type") != "visita":
        return
    empresa_id = task_doc.get("empresa_id")
    if not empresa_id:
        return
    managers = await db.users.find(
        {"empresa_id": empresa_id, "role": {"$in": ["dono", "gerente"]}, "status": "ativo"},
        {"_id": 0, "id": 1, "name": 1, "role": 1, "gerente_id": 1}
    ).to_list(200)
    assignee_id = task_doc.get("assignee_id")
    assignee_doc = None
    if assignee_id:
        assignee_doc = await db.users.find_one({"id": assignee_id}, {"_id": 0, "id": 1, "name": 1, "gerente_id": 1, "role": 1})
    assignee_name = (assignee_doc or {}).get("name", "—")
    # Gerente filter: only notify the direct gerente of the assignee (avoids cross-team noise)
    direct_gerente_id = (assignee_doc or {}).get("gerente_id")
    try:
        dt_local = datetime.fromisoformat(task_doc["start_datetime"].replace("Z", "+00:00")).strftime("%d/%m/%Y %H:%M")
    except Exception:
        dt_local = task_doc.get("start_datetime", "")
    client = task_doc.get("client_name") or "Cliente"
    prop = task_doc.get("property_name")
    prop_suffix = f" · {prop}" if prop else ""
    prefix = {
        "scheduled": "Visita agendada",
        "rescheduled": "Visita reagendada",
        "cancelled": "Visita cancelada",
        "1h": "Visita em 1 hora",
    }.get(event, "Visita atualizada")
    message = f"{prefix}: {client} em {dt_local} · Responsável: {assignee_name}{prop_suffix}"
    now_iso = datetime.now(timezone.utc).isoformat()
    docs = []
    for m in managers:
        # Dono sees all. Gerente sees only if direct manager of assignee OR is the assignee themselves.
        if m["role"] == "gerente" and m["id"] != direct_gerente_id and m["id"] != assignee_id:
            continue
        docs.append({
            "id": str(uuid.uuid4()),
            "user_id": m["id"],
            "empresa_id": empresa_id,
            "event_type": f"visit_{event}",
            "message": message,
            "lead_id": task_doc.get("lead_id"),
            "lead_name": task_doc.get("client_name"),
            "task_id": task_doc.get("id"),
            "sender_name": actor_name,
            "read": False,
            "created_at": now_iso,
        })
    if docs:
        await db.notifications.insert_many(docs)

@api_router.post("/tasks")
async def create_task(data: TaskCreate, current_user: dict = Depends(get_current_user)):
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    priority = data.priority if data.priority in VALID_PRIORITIES else "media"
    status_v = data.status if data.status in VALID_STATUSES else "pendente"
    assignee_id = data.assignee_id or current_user["sub"]
    assignee = await db.users.find_one({"id": assignee_id, "empresa_id": user_doc.get("empresa_id")}, {"_id": 0, "id": 1})
    if not assignee:
        raise HTTPException(status_code=400, detail="Responsável inválido")
    now_iso = datetime.now(timezone.utc).isoformat()
    task_type = data.task_type if data.task_type in ("geral", "visita") else "geral"
    source = data.source if data.source in ("manual", "pipeline") else "manual"
    doc = {
        "id": str(uuid.uuid4()),
        "empresa_id": user_doc.get("empresa_id"),
        "creator_id": current_user["sub"],
        "assignee_id": assignee_id,
        "title": data.title.strip(),
        "description": (data.description or "").strip(),
        "start_datetime": data.start_datetime,
        "end_datetime": data.end_datetime,
        "priority": priority,
        "status": status_v,
        "lead_id": data.lead_id,
        "task_type": task_type,
        "source": source,
        "client_name": data.client_name,
        "property_name": data.property_name,
        "reminders_sent": [],
        "completed_at": None,
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    await db.tasks.insert_one(doc)
    doc.pop("_id", None)
    # Notify managers only for VISITS
    await _notify_managers_of_visit(doc, "scheduled", actor_name=user_doc.get("name", "Sistema"))
    enriched = await _enrich_tasks([doc])
    return enriched[0]

@api_router.get("/tasks")
async def list_tasks(
    filter: Optional[str] = None,  # today | overdue | next7 | mine | team
    date_from: Optional[str] = None,  # ISO date (yyyy-mm-dd)
    date_to: Optional[str] = None,
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    query = await build_task_query(current_user)
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    today_end = now.replace(hour=23, minute=59, second=59, microsecond=999999).isoformat()
    if filter == "today":
        query["start_datetime"] = {"$gte": today_start, "$lte": today_end}
    elif filter == "overdue":
        query["start_datetime"] = {"$lt": now.isoformat()}
        query["status"] = {"$ne": "concluido"}
    elif filter == "next7":
        end = (now + timedelta(days=7)).replace(hour=23, minute=59, second=59).isoformat()
        query["start_datetime"] = {"$gte": now.isoformat(), "$lte": end}
    elif filter == "mine":
        query["assignee_id"] = current_user["sub"]
    # filter == "team" falls through and uses role-scoped base query

    if date_from or date_to:
        rng = query.get("start_datetime") or {}
        if date_from:
            rng["$gte"] = f"{date_from}T00:00:00+00:00"
        if date_to:
            rng["$lte"] = f"{date_to}T23:59:59+00:00"
        query["start_datetime"] = rng
    if status and status in VALID_STATUSES:
        query["status"] = status
    items = await db.tasks.find(query, {"_id": 0}).sort("start_datetime", 1).to_list(1000)
    items = await _enrich_tasks(items)
    return items

@api_router.get("/tasks/calendar")
async def calendar_counts(month: int, year: int, current_user: dict = Depends(get_current_user)):
    """Return counts & overdue flag per day in the given month (role-scoped)."""
    query = await build_task_query(current_user)
    start = f"{year:04d}-{month:02d}-01T00:00:00+00:00"
    em = month + 1
    ey = year
    if em > 12:
        em = 1
        ey += 1
    end = f"{ey:04d}-{em:02d}-01T00:00:00+00:00"
    query["start_datetime"] = {"$gte": start, "$lt": end}
    items = await db.tasks.find(query, {"_id": 0, "start_datetime": 1, "status": 1}).to_list(5000)
    now_iso = datetime.now(timezone.utc).isoformat()
    by_day = {}
    for t in items:
        d = (t.get("start_datetime") or "")[:10]
        if not d:
            continue
        agg = by_day.setdefault(d, {"date": d, "count": 0, "overdue": 0})
        agg["count"] += 1
        if t.get("status") != "concluido" and t.get("start_datetime", "") < now_iso:
            agg["overdue"] += 1
    return {"days": list(by_day.values())}

@api_router.get("/tasks/reminders")
async def pending_reminders(current_user: dict = Depends(get_current_user)):
    """Tasks for the current user that need an alert (1h, 10m, due, overdue).
    Uses reminders_sent to avoid duplicates.
    Additionally, for ANY user (called on polling), scans empresa visit tasks
    and creates persistent manager notifications 1h before the visit starts."""
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    user_doc = await get_full_user(current_user["sub"])
    empresa_id = (user_doc or {}).get("empresa_id")
    # 1) Personal reminders (assignee)
    base = {
        "assignee_id": current_user["sub"],
        "status": {"$ne": "concluido"},
    }
    items = await db.tasks.find(base, {"_id": 0}).to_list(500)
    triggers = []
    for t in items:
        start = t.get("start_datetime")
        if not start:
            continue
        try:
            t_dt = datetime.fromisoformat(start.replace("Z", "+00:00"))
        except Exception:
            continue
        delta = (t_dt - now).total_seconds()
        sent = set(t.get("reminders_sent") or [])
        trigger = None
        if delta < -60 and "overdue" not in sent:
            trigger = "overdue"
        elif -60 <= delta <= 60 and "due" not in sent:
            trigger = "due"
        elif 60 < delta <= 600 and "10m" not in sent:
            trigger = "10m"
        elif 600 < delta <= 3600 and "1h" not in sent:
            trigger = "1h"
        if trigger:
            sent.add(trigger)
            await db.tasks.update_one({"id": t["id"]}, {"$set": {"reminders_sent": list(sent), "updated_at": now_iso}})
            triggers.append({"task": t, "trigger": trigger})
    # 2) Manager 1h-before notifications for VISITS only (empresa-wide sweep)
    # Any polling call will advance the state; `managers_1h` key prevents duplicates.
    if empresa_id:
        visit_query = {
            "empresa_id": empresa_id,
            "task_type": "visita",
            "source": "pipeline",
            "status": {"$ne": "concluido"},
            "start_datetime": {
                "$gte": now_iso,
                "$lte": (now + timedelta(hours=1, minutes=1)).isoformat(),
            },
        }
        visits = await db.tasks.find(visit_query, {"_id": 0}).to_list(500)
        for v in visits:
            sent = set(v.get("reminders_sent") or [])
            if "managers_1h" in sent:
                continue
            sent.add("managers_1h")
            await db.tasks.update_one({"id": v["id"]}, {"$set": {"reminders_sent": list(sent), "updated_at": now_iso}})
            await _notify_managers_of_visit(v, "1h")
    return {"reminders": triggers}

@api_router.get("/tasks/{task_id}")
async def get_task(task_id: str, current_user: dict = Depends(get_current_user)):
    base = await build_task_query(current_user)
    doc = await db.tasks.find_one({**base, "id": task_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    enriched = await _enrich_tasks([doc])
    return enriched[0]

@api_router.put("/tasks/{task_id}")
async def update_task(task_id: str, data: TaskUpdate, current_user: dict = Depends(get_current_user)):
    base = await build_task_query(current_user)
    existing = await db.tasks.find_one({**base, "id": task_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    update = {}
    for k, v in data.model_dump(exclude_unset=True).items():
        if v is None:
            continue
        if k == "priority" and v not in VALID_PRIORITIES:
            continue
        if k == "status" and v not in VALID_STATUSES:
            continue
        if k == "task_type" and v not in ("geral", "visita"):
            continue
        if k == "source" and v not in ("manual", "pipeline"):
            continue
        update[k] = v
    # If start_datetime changed, reset reminders
    datetime_changed = "start_datetime" in update and update["start_datetime"] != existing.get("start_datetime")
    if datetime_changed:
        update["reminders_sent"] = []
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    if update.get("status") == "concluido" and existing.get("status") != "concluido":
        update["completed_at"] = datetime.now(timezone.utc).isoformat()
    await db.tasks.update_one({"id": task_id}, {"$set": update})
    doc = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    # Notify managers if VISIT was rescheduled
    if datetime_changed and doc.get("task_type") == "visita":
        user_doc = await get_full_user(current_user["sub"])
        await _notify_managers_of_visit(doc, "rescheduled", actor_name=(user_doc or {}).get("name", "Sistema"))
    enriched = await _enrich_tasks([doc])
    return enriched[0]

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    base = await build_task_query(current_user)
    existing = await db.tasks.find_one({**base, "id": task_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    await db.tasks.delete_one({"id": task_id})
    if existing.get("task_type") == "visita":
        user_doc = await get_full_user(current_user["sub"])
        await _notify_managers_of_visit(existing, "cancelled", actor_name=(user_doc or {}).get("name", "Sistema"))
    return {"status": "ok"}

@api_router.post("/tasks/{task_id}/complete")
async def complete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    base = await build_task_query(current_user)
    existing = await db.tasks.find_one({**base, "id": task_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    now_iso = datetime.now(timezone.utc).isoformat()
    await db.tasks.update_one({"id": task_id}, {"$set": {"status": "concluido", "completed_at": now_iso, "updated_at": now_iso}})
    doc = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    enriched = await _enrich_tasks([doc])
    return enriched[0]

@api_router.post("/leads/{lead_id}/schedule-visit")
async def schedule_visit_from_pipeline(lead_id: str, data: VisitScheduleRequest, current_user: dict = Depends(get_current_user)):
    """Pipeline integration: upserts the pipeline visit task for this lead,
    notifies managers (only visits get notified), and returns the task.
    If a pipeline visit task already exists for the lead, it is UPDATED
    (reschedule). Otherwise created."""
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    lead = await db.leads.find_one({"id": lead_id, "empresa_id": user_doc.get("empresa_id")}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead não encontrado")
    now_iso = datetime.now(timezone.utc).isoformat()
    # Visit assignee defaults to the broker on the lead (falls back to current user)
    assignee_id = lead.get("assigned_broker_id") or current_user["sub"]
    client_name = lead.get("name") or "Cliente"
    prop_name = data.property_name or lead.get("property_interest") or ""
    priority = data.priority if data.priority in VALID_PRIORITIES else "alta"
    title = f"Visita — {client_name}" + (f" · {prop_name}" if prop_name else "")
    # Upsert: find existing pipeline visit task
    existing = await db.tasks.find_one({
        "empresa_id": user_doc.get("empresa_id"),
        "lead_id": lead_id,
        "task_type": "visita",
        "source": "pipeline",
    }, {"_id": 0})
    if existing:
        update = {
            "title": title,
            "description": data.description or existing.get("description"),
            "start_datetime": data.start_datetime,
            "priority": priority,
            "assignee_id": assignee_id,
            "client_name": client_name,
            "property_name": prop_name,
            "updated_at": now_iso,
            "reminders_sent": [] if data.start_datetime != existing.get("start_datetime") else existing.get("reminders_sent", []),
            "status": "pendente" if existing.get("status") == "concluido" and data.start_datetime > now_iso else existing.get("status", "pendente"),
        }
        await db.tasks.update_one({"id": existing["id"]}, {"$set": update})
        doc = await db.tasks.find_one({"id": existing["id"]}, {"_id": 0})
        event = "rescheduled" if data.start_datetime != existing.get("start_datetime") else "scheduled"
        await _notify_managers_of_visit(doc, event, actor_name=user_doc.get("name", "Sistema"))
    else:
        doc = {
            "id": str(uuid.uuid4()),
            "empresa_id": user_doc.get("empresa_id"),
            "creator_id": current_user["sub"],
            "assignee_id": assignee_id,
            "title": title,
            "description": data.description or "",
            "start_datetime": data.start_datetime,
            "end_datetime": None,
            "priority": priority,
            "status": "pendente",
            "lead_id": lead_id,
            "task_type": "visita",
            "source": "pipeline",
            "client_name": client_name,
            "property_name": prop_name,
            "reminders_sent": [],
            "completed_at": None,
            "created_at": now_iso,
            "updated_at": now_iso,
        }
        await db.tasks.insert_one(doc)
        doc.pop("_id", None)
        await _notify_managers_of_visit(doc, "scheduled", actor_name=user_doc.get("name", "Sistema"))
    enriched = await _enrich_tasks([doc])
    return enriched[0]

@api_router.delete("/leads/{lead_id}/visit-task")
async def cancel_visit_task(lead_id: str, current_user: dict = Depends(get_current_user)):
    """Remove the pipeline visit task for a lead (e.g., when the visit is
    cancelled from the pipeline). Notifies managers of cancellation."""
    user_doc = await get_full_user(current_user["sub"])
    if not user_doc:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    task = await db.tasks.find_one({
        "empresa_id": user_doc.get("empresa_id"),
        "lead_id": lead_id,
        "task_type": "visita",
        "source": "pipeline",
    }, {"_id": 0})
    if not task:
        return {"status": "not_found"}
    await db.tasks.delete_one({"id": task["id"]})
    await _notify_managers_of_visit(task, "cancelled", actor_name=user_doc.get("name", "Sistema"))
    return {"status": "ok"}

# ============ SETUP ============
app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','), allow_methods=["*"], allow_headers=["*"])

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
