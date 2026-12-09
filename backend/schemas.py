from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AuthRequest(BaseModel):
    username: str
    password: str
    role: str = "user"  # user, volunteer, admin (citizen mapped to user)


class RegisterRequest(BaseModel):
    username: str
    password: str
    role: str = "user"
    full_name: Optional[str] = ""
    email: Optional[str] = ""
    phone: Optional[str] = ""


class AuthResponse(BaseModel):
    token: str
    user_id: str
    role: str
    username: str = ""
    full_name: str = ""


class MLPredictRequest(BaseModel):
    title: str = ""
    description: str


class MLPredictResponse(BaseModel):
    predicted_class: str
    confidence: float
    spam_score: float
    is_likely_spam: bool


class ComplaintCreate(BaseModel):
    title: str
    description: str
    category: str
    location: Dict[str, Any] = Field(default_factory=dict)  # {lat, lon, address}
    attachments: List[str] = Field(default_factory=list)
    language_tag: str = "en"
    citizen_name: Optional[str] = None
    contact: Optional[str] = None
    priority_level: Optional[str] = None


class ComplaintResponse(BaseModel):
    complaint_id: str
    user_id: Optional[str] = None
    username: Optional[str] = None
    citizen_name: Optional[str] = None
    contact: Optional[str] = None
    title: str
    description: str
    category: str
    location: Dict[str, Any]
    attachments: List[str]
    language_tag: str
    spam_score: float
    spam_status: str = "Pending"
    status: str = "Pending"
    priority_level: str = "Normal"
    predicted_class: str
    ml_confidence_score: float
    recurrence_flag: bool
    cluster_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SpamActionRequest(BaseModel):
    action: str  # accept or reject


class ClassificationUpdateRequest(BaseModel):
    category: str


class StatusUpdateRequest(BaseModel):
    status: str


class ForwardRequest(BaseModel):
    complaint_id: str
    recipient_department: str
    recipient_officer_id: str
    recipient_officer_name: str
    remarks: str = ""
    follow_up_date: datetime
    priority_level: str = "Normal"  # Normal, High, Urgent
    status: str = "Pending"
    notify_channels: List[str] = Field(default_factory=list)
    forward_template_id: Optional[str] = None


class ForwardResponse(BaseModel):
    forward_id: str
    complaint_id: str
    complaint_title: Optional[str] = None
    recipient_department: str
    recipient_officer_id: str
    recipient_officer_name: str
    remarks: str
    follow_up_date: datetime
    priority_level: str
    status: str
    sla_deadline: datetime
    sla_status: str
    undo_token: str
    undo_expires_at: datetime
    is_undone: bool = False
    recurrence_flag: bool
    previous_occurrences_count: int
    cluster_id: Optional[str] = None
    duplicate_similarity_score: float
    ml_confidence_score: float
    forwarded_by: str
    created_at: datetime
    updated_at: datetime


class FeedbackRequest(BaseModel):
    citizen_rating: int  # 1-5
    comments: str = ""


class SystemSettingUpdate(BaseModel):
    portal_name: str
    portal_tagline: str
    support_email: str
    support_phone: str
    dark_mode: bool
    email_notifications: bool
    auto_assign_complaints: bool
    normal_sla_hours: int
    high_sla_hours: int
    urgent_sla_hours: int


class VolunteerApplicationCreate(BaseModel):
    full_name: str
    email: str
    phone: str
    age: Optional[int] = None
    address: str
    interests: List[str] = Field(default_factory=list)
    availability: str
    experience: str = ""
    motivation: str


class VolunteerTaskStatusUpdate(BaseModel):
    status: str  # New, In Progress, Completed


class VolunteerTaskNoteCreate(BaseModel):
    note: str


class VolunteerProgressCreate(BaseModel):
    task_id: str
    progress_status: str
    hours_spent: float
    notes: str = ""
    attachments: List[str] = Field(default_factory=list)


class ReportGenerateRequest(BaseModel):
    title: Optional[str] = None
    report_type: str = "Summary"
    date_range: str = "30d"
