from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
from enum import Enum

class UserRole(str, Enum):
    CORRETOR = "corretor"
    ADMIN = "admin"

class LeadStatus(str, Enum):
    NOVO_LEAD = "novo-lead"
    CONTATO = "contato"
    VISITA = "visita"
    PROPOSTA = "proposta"
    FECHADO = "fechado"

class LeadOrigin(str, Enum):
    WHATSAPP = "whatsapp"
    FACEBOOK = "facebook"
    INSTAGRAM = "instagram"
    INDICACAO = "indicacao"
    SITE = "site"
    OUTROS = "outros"

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    name: str
    email: EmailStr
    phone: str
    role: UserRole
    whatsapp_notifications: bool = True
    email_notifications: bool = True
    google_calendar_sync: bool = False
    avatar: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str
    role: UserRole = UserRole.CORRETOR
    whatsapp_notifications: bool = True
    email_notifications: bool = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    name: str
    phone: str
    email: Optional[str] = None
    status: LeadStatus = LeadStatus.NOVO_LEAD
    origin: LeadOrigin
    property_interest: Optional[str] = None
    budget_range: Optional[str] = None
    assigned_broker_id: str
    priority: str = "medium"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_contact: Optional[datetime] = None
    next_action: Optional[str] = None

class Activity(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    lead_id: str
    broker_id: str
    activity_type: str
    description: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Document(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    lead_id: str
    broker_id: str
    document_type: str
    file_name: str
    file_url: str
    file_size: str
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Sale(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    lead_id: str
    broker_id: str
    property_name: str
    vgv: float
    commission_rate: float
    commission_amount: float
    region: str
    developer: str
    sale_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    month: int
    year: int

class CoachAnalysis(BaseModel):
    broker_id: str
    strengths: List[str]
    weaknesses: List[str]
    suggestions: List[str]
    recommended_content: List[dict]
    best_client_types: List[str]
    best_developers: List[str]
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))