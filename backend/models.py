from datetime import datetime
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from backend.database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(String(36), primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(150), default="")
    email = Column(String(150), default="")
    phone = Column(String(40), default="")
    role = Column(String(20), default="user", nullable=False)  # user, volunteer, admin
    token = Column(String(128), nullable=False)
    impact_score = Column(Integer, default=50)
    created_at = Column(DateTime, default=datetime.utcnow)

    complaints = relationship("Complaint", back_populates="owner")


class Cluster(Base):
    __tablename__ = "clusters"

    cluster_id = Column(String(36), primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    location_name = Column(String(200), default="Unknown Location")
    category = Column(String(50), default="Infrastructure")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    complaint_count = Column(Integer, default=1)
    severity = Column(String(20), default="Low")  # Low, Medium, High
    pattern_summary = Column(Text, default="")
    recommended_actions = Column(Text, default="[]")  # JSON list
    last_seen = Column(DateTime, default=datetime.utcnow)

    complaints = relationship("Complaint", back_populates="cluster")


class Complaint(Base):
    __tablename__ = "complaints"

    complaint_id = Column(String(36), primary_key=True, index=True)
    user_id = Column(String(36), ForeignKey("users.user_id"), nullable=True, index=True)
    citizen_name = Column(String(150), default="Anonymous")
    contact = Column(String(100), default="")
    title = Column(Text, nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False, index=True)
    predicted_class = Column(String(50), nullable=False)
    ml_confidence_score = Column(Float, default=0.85)
    spam_score = Column(Float, default=0.05, index=True)
    spam_status = Column(String(20), default="Pending")  # Pending, Accepted, Rejected
    status = Column(String(20), default="Pending")  # Pending, In Progress, Assigned, Resolved, Escalated, Rejected
    priority_level = Column(String(20), default="Normal")  # Normal, High, Urgent
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    address = Column(String(255), default="")
    attachments = Column(Text, default="[]")  # JSON list
    language_tag = Column(String(16), default="en")
    recurrence_flag = Column(Boolean, default=False, index=True)
    cluster_id = Column(String(36), ForeignKey("clusters.cluster_id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    soft_delete = Column(Boolean, default=False)

    owner = relationship("User", back_populates="complaints")
    cluster = relationship("Cluster", back_populates="complaints")
    forwards = relationship("Forward", back_populates="complaint")


class Forward(Base):
    __tablename__ = "forwards"

    forward_id = Column(String(36), primary_key=True, index=True)
    complaint_id = Column(String(36), ForeignKey("complaints.complaint_id"), nullable=False, index=True)
    recipient_department = Column(String(100), nullable=False)
    recipient_officer_id = Column(String(36), nullable=False)
    recipient_officer_name = Column(String(100), nullable=False)
    remarks = Column(Text, default="")
    follow_up_date = Column(DateTime, nullable=False)
    priority_level = Column(String(20), nullable=False, index=True)
    status = Column(String(20), default="Pending")
    sla_deadline = Column(DateTime, nullable=False, index=True)
    sla_status = Column(String(20), default="On-Track", index=True)
    recurrence_flag = Column(Boolean, default=False)
    previous_occurrences_count = Column(Integer, default=0)
    cluster_id = Column(String(36), nullable=True)
    duplicate_similarity_score = Column(Float, default=0.0)
    ml_confidence_score = Column(Float, default=0.85)
    forwarded_by = Column(String(36), nullable=False)
    undo_token = Column(String(36), nullable=True)
    undo_expires_at = Column(DateTime, nullable=True)
    is_undone = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    complaint = relationship("Complaint", back_populates="forwards")
    audits = relationship("ForwardAudit", back_populates="forward")


class ForwardAudit(Base):
    __tablename__ = "forward_audit"

    id = Column(String(36), primary_key=True)
    forward_id = Column(String(36), ForeignKey("forwards.forward_id"), nullable=True, index=True)
    complaint_id = Column(String(36), nullable=False, index=True)
    action_time = Column(DateTime, default=datetime.utcnow)
    actor = Column(String(64), nullable=False)
    action = Column(String(50), nullable=False)
    meta = Column(Text, default="{}")  # JSON string

    forward = relationship("Forward", back_populates="audits")


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(String(36), primary_key=True)
    complaint_id = Column(String(36), ForeignKey("complaints.complaint_id"), nullable=False, index=True)
    user_id = Column(String(36), nullable=True)
    citizen_rating = Column(Integer, nullable=False)
    comments = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class VolunteerApplication(Base):
    __tablename__ = "volunteer_applications"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), nullable=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(150), nullable=False)
    phone = Column(String(40), nullable=False)
    age = Column(Integer, nullable=True)
    address = Column(Text, nullable=False)
    interests = Column(Text, default="[]")  # JSON list
    availability = Column(String(50), nullable=False)
    experience = Column(Text, default="")
    motivation = Column(Text, nullable=False)
    status = Column(String(20), default="Approved")
    created_at = Column(DateTime, default=datetime.utcnow)


class VolunteerTask(Base):
    __tablename__ = "volunteer_tasks"

    task_id = Column(String(36), primary_key=True, index=True)
    complaint_id = Column(String(36), ForeignKey("complaints.complaint_id"), nullable=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)
    priority = Column(String(20), default="Normal")  # Urgent, High, Medium, Normal, Low
    status = Column(String(20), default="New")  # New, In Progress, Completed
    location_name = Column(String(200), default="")
    distance_km = Column(Float, default=2.0)
    scheduled_date = Column(String(80), default="")
    volunteers_needed = Column(Integer, default=2)
    assigned_user_id = Column(String(36), ForeignKey("users.user_id"), nullable=True)
    hours_logged = Column(Float, default=0.0)
    notes = Column(Text, default="[]")  # JSON list of {author, note, created_at}
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class VolunteerProgressReport(Base):
    __tablename__ = "volunteer_progress_reports"

    id = Column(String(36), primary_key=True)
    task_id = Column(String(36), ForeignKey("volunteer_tasks.task_id"), nullable=False)
    user_id = Column(String(36), nullable=True)
    progress_status = Column(String(30), nullable=False)
    hours_spent = Column(Float, nullable=False)
    notes = Column(Text, default="")
    attachments = Column(Text, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)


class VolunteerEvent(Base):
    __tablename__ = "volunteer_events"

    event_id = Column(String(36), primary_key=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    event_date = Column(String(40), nullable=False)
    time_range = Column(String(80), nullable=False)
    location_name = Column(String(200), nullable=False)
    category = Column(String(50), default="Community")
    capacity = Column(Integer, default=30)
    registered_count = Column(Integer, default=0)


class VolunteerEventRegistration(Base):
    __tablename__ = "volunteer_event_registrations"

    id = Column(String(36), primary_key=True)
    event_id = Column(String(36), ForeignKey("volunteer_events.event_id"), nullable=False)
    user_id = Column(String(36), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class SystemSetting(Base):
    __tablename__ = "system_settings"

    id = Column(String(36), primary_key=True, default="default")
    portal_name = Column(String(150), default="Smart Complaint Portal")
    portal_tagline = Column(String(255), default="AI-Powered Complaints & Prevention System")
    support_email = Column(String(150), default="support@smartcomplaint.gov")
    support_phone = Column(String(50), default="+1-800-555-0199")
    dark_mode = Column(Boolean, default=False)
    email_notifications = Column(Boolean, default=True)
    auto_assign_complaints = Column(Boolean, default=True)
    normal_sla_hours = Column(Integer, default=168)
    high_sla_hours = Column(Integer, default=72)
    urgent_sla_hours = Column(Integer, default=24)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class GeneratedReport(Base):
    __tablename__ = "generated_reports"

    report_id = Column(String(36), primary_key=True)
    title = Column(String(200), nullable=False)
    report_type = Column(String(80), nullable=False)
    date_range = Column(String(40), default="30d")
    status = Column(String(30), default="Generated")
    summary_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)
