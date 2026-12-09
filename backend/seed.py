import hashlib
import hmac
import json
import os
import uuid
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

from backend.models import (
    Cluster,
    Complaint,
    Forward,
    ForwardAudit,
    GeneratedReport,
    SystemSetting,
    User,
    VolunteerEvent,
    VolunteerProgressReport,
    VolunteerTask,
)


def hash_password(password: str) -> str:
    salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return f"{salt}${dk}"


def verify_password(password: str, stored_hash: str) -> bool:
    if "$" not in stored_hash:
        return hmac.compare_digest(password, stored_hash)
    salt, dk = stored_hash.split("$", 1)
    check = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return hmac.compare_digest(dk, check)


def seed_database(db: Session) -> None:
    """Populate initial realistic records when the database is empty."""
    if db.query(SystemSetting).first() is None:
        db.add(SystemSetting(id="default"))

    if db.query(User).first() is not None:
        db.commit()
        return

    now = datetime.utcnow()

    admin_user = User(
        user_id="user-admin-1",
        username="admin",
        password_hash=hash_password("admin123"),
        full_name="Admin Officer",
        email="admin@smartcomplaint.gov",
        phone="+1-800-555-0100",
        role="admin",
        token="token-admin-demo",
        impact_score=100,
    )
    citizen_user = User(
        user_id="user-citizen-1",
        username="citizen",
        password_hash=hash_password("user123"),
        full_name="Aarav Sharma",
        email="aarav.sharma@example.com",
        phone="+1-555-0142",
        role="user",
        token="token-citizen-demo",
        impact_score=85,
    )
    volunteer_user = User(
        user_id="user-volunteer-1",
        username="volunteer",
        password_hash=hash_password("vol123"),
        full_name="Priya Nair",
        email="priya.nair@example.com",
        phone="+1-555-0188",
        role="volunteer",
        token="token-volunteer-demo",
        impact_score=92,
    )
    top_vol_1 = User(
        user_id="user-volunteer-2",
        username="john_smith",
        password_hash=hash_password("vol123"),
        full_name="John Smith",
        email="john.smith@example.com",
        phone="+1-555-0123",
        role="volunteer",
        token="token-vol-2",
        impact_score=148,
    )
    top_vol_2 = User(
        user_id="user-volunteer-3",
        username="sarah_johnson",
        password_hash=hash_password("vol123"),
        full_name="Sarah Johnson",
        email="sarah.j@example.com",
        phone="+1-555-0124",
        role="volunteer",
        token="token-vol-3",
        impact_score=132,
    )
    db.add_all([admin_user, citizen_user, volunteer_user, top_vol_1, top_vol_2])

    clusters = [
        Cluster(
            cluster_id="CL-001",
            title="Recurring Water Pipeline & Drainage Overflow",
            location_name="Sector 7 Main Road",
            category="Utilities",
            latitude=12.9716,
            longitude=77.5946,
            complaint_count=24,
            severity="High",
            pattern_summary="24 complaints clustered within a 400m radius along Sector 7 Main Road regarding recurring water main leaks and drain overflow.",
            recommended_actions=json.dumps([
                "Replace corroded 6-inch main distribution valve in Sector 7",
                "Schedule weekly preventive storm-drain clearing",
                "Assign rapid-response engineering unit",
            ]),
            last_seen=now - timedelta(hours=2),
        ),
        Cluster(
            cluster_id="CL-002",
            title="Repeated Garbage Pickup Delays",
            location_name="Park Avenue",
            category="Sanitation",
            latitude=12.9784,
            longitude=77.6408,
            complaint_count=18,
            severity="Medium",
            pattern_summary="18 sanitation delay reports concentrated around Park Avenue residential blocks on Monday/Thursday collection windows.",
            recommended_actions=json.dumps([
                "Add secondary collection truck to Park Avenue route",
                "Install smart bin fill sensors at 4 collection points",
            ]),
            last_seen=now - timedelta(days=1),
        ),
        Cluster(
            cluster_id="CL-003",
            title="Street Lighting Outages",
            location_name="Riverside Colony",
            category="Infrastructure",
            latitude=12.9352,
            longitude=77.6245,
            complaint_count=9,
            severity="Low",
            pattern_summary="9 intermittent street light failures reported near Riverside Colony pedestrian crossings.",
            recommended_actions=json.dumps([
                "Inspect feeder relay box #RC-14",
                "Upgrade remaining halogen fixtures to LED",
            ]),
            last_seen=now - timedelta(days=3),
        ),
    ]
    db.add_all(clusters)

    complaints = [
        Complaint(
            complaint_id="CMP-001",
            user_id=citizen_user.user_id,
            citizen_name="Aarav Sharma",
            contact="+1-555-0142",
            title="Broken Street Light on Main Street",
            description="Street light near Main Street intersection has been out for a week causing safety risks at night.",
            category="Infrastructure",
            predicted_class="Infrastructure",
            ml_confidence_score=0.92,
            spam_score=0.04,
            spam_status="Accepted",
            status="Resolved",
            priority_level="High",
            latitude=12.9352,
            longitude=77.6245,
            address="Main Street, Zone A",
            cluster_id="CL-003",
            recurrence_flag=True,
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(days=2),
        ),
        Complaint(
            complaint_id="CMP-002",
            user_id=citizen_user.user_id,
            citizen_name="Aarav Sharma",
            contact="+1-555-0142",
            title="Garbage Collection Delay in Residential Area",
            description="Garbage has not been collected for 3 days along Park Avenue causing foul smell and overflowing bins.",
            category="Sanitation",
            predicted_class="Sanitation",
            ml_confidence_score=0.89,
            spam_score=0.06,
            spam_status="Accepted",
            status="In Progress",
            priority_level="High",
            latitude=12.9784,
            longitude=77.6408,
            address="Park Avenue, Zone B",
            cluster_id="CL-002",
            recurrence_flag=True,
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(hours=12),
        ),
        Complaint(
            complaint_id="CMP-003",
            user_id=citizen_user.user_id,
            citizen_name="Aarav Sharma",
            contact="+1-555-0142",
            title="Road Pothole Causing Traffic Bottleneck",
            description="Large pothole on Highway Road near Sector 7 junction causing traffic congestion and vehicle damage.",
            category="Infrastructure",
            predicted_class="Infrastructure",
            ml_confidence_score=0.88,
            spam_score=0.05,
            spam_status="Pending",
            status="Escalated",
            priority_level="Urgent",
            latitude=12.9716,
            longitude=77.5946,
            address="Sector 7 Main Road, Zone C",
            cluster_id="CL-001",
            recurrence_flag=True,
            created_at=now - timedelta(days=1),
            updated_at=now - timedelta(hours=4),
        ),
        Complaint(
            complaint_id="CMP-004",
            user_id=citizen_user.user_id,
            citizen_name="Guest User",
            contact="spam@example.com",
            title="Congratulations! Claim Free Money Prize Now!!!",
            description="Click here to claim your $1000000 lottery reward immediately! Free iPhone limited time offer!",
            category="Other",
            predicted_class="Public Safety",
            ml_confidence_score=0.61,
            spam_score=0.94,
            spam_status="Pending",
            status="Pending",
            priority_level="Normal",
            address="Unknown",
            recurrence_flag=False,
            created_at=now - timedelta(hours=10),
            updated_at=now - timedelta(hours=10),
        ),
        Complaint(
            complaint_id="CMP-005",
            user_id=citizen_user.user_id,
            citizen_name="Aarav Sharma",
            contact="+1-555-0142",
            title="Water Pipeline Leakage on Sector 7",
            description="Continuous clean water leakage from underground main valve flooding the street since yesterday.",
            category="Utilities",
            predicted_class="Utilities",
            ml_confidence_score=0.91,
            spam_score=0.03,
            spam_status="Accepted",
            status="Pending",
            priority_level="Urgent",
            latitude=12.9720,
            longitude=77.5950,
            address="Sector 7 Main Road",
            cluster_id="CL-001",
            recurrence_flag=True,
            created_at=now - timedelta(hours=6),
            updated_at=now - timedelta(hours=6),
        ),
        Complaint(
            complaint_id="CMP-006",
            user_id=citizen_user.user_id,
            citizen_name="Aarav Sharma",
            contact="+1-555-0142",
            title="Traffic Signal Malfunctioning at Central Square",
            description="Red and green lights are stuck simultaneously causing dangerous traffic congestion during peak hours.",
            category="Traffic",
            predicted_class="Traffic",
            ml_confidence_score=0.94,
            spam_score=0.04,
            spam_status="Pending",
            status="Assigned",
            priority_level="High",
            latitude=12.9611,
            longitude=77.6387,
            address="Central Square, Zone A",
            recurrence_flag=False,
            created_at=now - timedelta(days=2),
            updated_at=now - timedelta(hours=18),
        ),
    ]
    db.add_all(complaints)

    forwards = [
        Forward(
            forward_id="FWD-001",
            complaint_id="CMP-003",
            recipient_department="Public Works",
            recipient_officer_id="OFF-101",
            recipient_officer_name="Rajesh Kumar",
            remarks="Urgent pothole repair required near Sector 7",
            follow_up_date=now + timedelta(hours=12),
            priority_level="Urgent",
            status="Escalated",
            sla_deadline=now + timedelta(hours=4),
            sla_status="At-Risk",
            recurrence_flag=True,
            previous_occurrences_count=5,
            cluster_id="CL-001",
            duplicate_similarity_score=0.84,
            ml_confidence_score=0.88,
            forwarded_by=admin_user.user_id,
            undo_token=str(uuid.uuid4()),
            undo_expires_at=now + timedelta(minutes=30),
            created_at=now - timedelta(hours=20),
        ),
        Forward(
            forward_id="FWD-002",
            complaint_id="CMP-002",
            recipient_department="Sanitation",
            recipient_officer_name="Meera Patel",
            recipient_officer_id="OFF-102",
            remarks="Dispatch secondary waste truck to Park Avenue",
            follow_up_date=now + timedelta(days=2),
            priority_level="High",
            status="In Progress",
            sla_deadline=now + timedelta(days=2),
            sla_status="On-Track",
            recurrence_flag=True,
            previous_occurrences_count=3,
            cluster_id="CL-002",
            duplicate_similarity_score=0.76,
            ml_confidence_score=0.89,
            forwarded_by=admin_user.user_id,
            undo_token=str(uuid.uuid4()),
            undo_expires_at=now + timedelta(minutes=5),
            created_at=now - timedelta(days=1),
        ),
        Forward(
            forward_id="FWD-003",
            complaint_id="CMP-006",
            recipient_department="Traffic Engineering",
            recipient_officer_id="OFF-103",
            recipient_officer_name="Vikram Rao",
            remarks="Inspect signal controller box at Central Square",
            follow_up_date=now + timedelta(days=3),
            priority_level="High",
            status="Assigned",
            sla_deadline=now + timedelta(days=5),
            sla_status="On-Track",
            recurrence_flag=False,
            previous_occurrences_count=0,
            duplicate_similarity_score=0.12,
            ml_confidence_score=0.94,
            forwarded_by=admin_user.user_id,
            undo_token=str(uuid.uuid4()),
            undo_expires_at=now + timedelta(minutes=5),
            created_at=now - timedelta(hours=18),
        ),
    ]
    db.add_all(forwards)

    audits = [
        ForwardAudit(
            id="AUD-001",
            forward_id="FWD-001",
            complaint_id="CMP-003",
            actor=admin_user.user_id,
            action="Forward",
            meta=json.dumps({"department": "Public Works", "priority": "Urgent"}),
            action_time=now - timedelta(hours=20),
        ),
        ForwardAudit(
            id="AUD-002",
            forward_id="FWD-001",
            complaint_id="CMP-003",
            actor=admin_user.user_id,
            action="Escalate",
            meta=json.dumps({"reason": "SLA At-Risk threshold reached"}),
            action_time=now - timedelta(hours=4),
        ),
    ]
    db.add_all(audits)

    tasks = [
        VolunteerTask(
            task_id="task1",
            complaint_id="CMP-002",
            title="Help Clean Up Park Area",
            description="Assist residents and sanitation crew in clearing litter and sorting recyclables along Park Avenue.",
            category="Sanitation",
            priority="Urgent",
            status="In Progress",
            location_name="Central Park, Zone A",
            distance_km=1.2,
            scheduled_date="Tomorrow, 9:00 AM",
            volunteers_needed=5,
            assigned_user_id=volunteer_user.user_id,
            hours_logged=2.5,
            notes=json.dumps([
                {"author": "Priya Nair", "note": "Coordinated gloves and waste bags with zone supervisor.", "created_at": (now - timedelta(hours=5)).isoformat()}
            ]),
        ),
        VolunteerTask(
            task_id="task2",
            complaint_id="CMP-001",
            title="Verify Street Light Repair",
            description="Walk Main Street corridor after dusk to verify repaired LED fixtures and mark remaining dark spots.",
            category="Infrastructure",
            priority="Medium",
            status="New",
            location_name="Main Street, Zone B",
            distance_km=2.4,
            scheduled_date="This Weekend",
            volunteers_needed=2,
            assigned_user_id=volunteer_user.user_id,
            hours_logged=0.0,
            notes=json.dumps([]),
        ),
        VolunteerTask(
            task_id="task3",
            title="Distribute Awareness Flyers",
            description="Distribute waste-segregation and complaint portal QR flyers to households in Zone C.",
            category="Environment",
            priority="Low",
            status="Completed",
            location_name="Residential Area, Zone C",
            distance_km=3.1,
            scheduled_date="Last Week",
            volunteers_needed=4,
            assigned_user_id=volunteer_user.user_id,
            hours_logged=4.0,
            notes=json.dumps([
                {"author": "Priya Nair", "note": "Covered 120 households in Zone C.", "created_at": (now - timedelta(days=3)).isoformat()}
            ]),
        ),
        VolunteerTask(
            task_id="ISS001",
            complaint_id="CMP-005",
            title="Document Sector 7 Water Leakage",
            description="Capture geo-tagged photos and assist residents affected by the Sector 7 water main leak.",
            category="Utilities",
            priority="Urgent",
            status="New",
            location_name="Sector 7 Main Road",
            distance_km=1.5,
            scheduled_date="Flexible (Today)",
            volunteers_needed=3,
            assigned_user_id=None,
            hours_logged=0.0,
        ),
        VolunteerTask(
            task_id="ISS002",
            title="Clear Blocked Storm Drain Grates",
            description="Remove dry leaves and plastic debris clogging roadside drain inlets before evening rain.",
            category="Sanitation",
            priority="High",
            status="New",
            location_name="Riverside Colony",
            distance_km=4.2,
            scheduled_date="This Saturday, 8:00 AM",
            volunteers_needed=6,
            assigned_user_id=None,
            hours_logged=0.0,
        ),
        VolunteerTask(
            task_id="ISS003",
            title="Tree Plantation & Guard Installation",
            description="Plant 30 native saplings along the community green belt and install protective bamboo guards.",
            category="Environment",
            priority="Normal",
            status="New",
            location_name="Green Belt, Zone B",
            distance_km=6.8,
            scheduled_date="Next Sunday, 7:30 AM",
            volunteers_needed=10,
            assigned_user_id=None,
            hours_logged=0.0,
        ),
    ]
    db.add_all(tasks)

    progress_reports = [
        VolunteerProgressReport(
            id="PR-001",
            task_id="task3",
            user_id=volunteer_user.user_id,
            progress_status="completed",
            hours_spent=4.0,
            notes="Distributed 250 flyers and demonstrated QR code reporting to community members.",
            created_at=now - timedelta(days=3),
        ),
        VolunteerProgressReport(
            id="PR-002",
            task_id="task1",
            user_id=volunteer_user.user_id,
            progress_status="in-progress",
            hours_spent=2.5,
            notes="Cleared northern perimeter of Central Park; remaining south walkway scheduled tomorrow.",
            created_at=now - timedelta(hours=5),
        ),
    ]
    db.add_all(progress_reports)

    events = [
        VolunteerEvent(
            event_id="event1",
            title="Park Cleanup Drive",
            description="Join neighbors for a morning park restoration, waste sorting, and bench painting drive.",
            event_date="Dec 14, 2026",
            time_range="8:00 AM - 12:00 PM",
            location_name="Central Park, Zone A",
            category="Sanitation",
            capacity=40,
            registered_count=24,
        ),
        VolunteerEvent(
            event_id="event2",
            title="River Cleaning Campaign",
            description="Volunteer water-edge cleanup and plastic recovery along the Riverside Canal.",
            event_date="Dec 18, 2026",
            time_range="7:30 AM - 11:30 AM",
            location_name="Riverside Canal, Zone C",
            category="Environment",
            capacity=35,
            registered_count=19,
        ),
        VolunteerEvent(
            event_id="event3",
            title="Tree Plantation Drive",
            description="Plant 200 saplings across school perimeters and neighborhood parks.",
            event_date="Dec 22, 2026",
            time_range="7:00 AM - 11:00 AM",
            location_name="Green Belt, Zone B",
            category="Environment",
            capacity=50,
            registered_count=31,
        ),
        VolunteerEvent(
            event_id="event4",
            title="Community Awareness Workshop",
            description="Interactive workshop on civic reporting, AI triage transparency, and emergency escalation.",
            event_date="Dec 27, 2026",
            time_range="10:00 AM - 1:00 PM",
            location_name="Civic Center Hall",
            category="Community",
            capacity=60,
            registered_count=28,
        ),
    ]
    db.add_all(events)

    reports = [
        GeneratedReport(
            report_id="RPT-001",
            title="Monthly Complaint Summary",
            report_type="Summary",
            date_range="30d",
            status="Generated",
            summary_json=json.dumps({"total": 6, "resolved": 1, "pending": 2}),
            created_at=now - timedelta(days=1),
        ),
        GeneratedReport(
            report_id="RPT-002",
            title="Spam Detection Analysis",
            report_type="ML Spam Audit",
            date_range="30d",
            status="Generated",
            summary_json=json.dumps({"flagged": 1, "accuracy": "96.2%"}),
            created_at=now - timedelta(days=2),
        ),
        GeneratedReport(
            report_id="RPT-003",
            title="Recurrence Pattern Report",
            report_type="Clustering",
            date_range="90d",
            status="Generated",
            summary_json=json.dumps({"clusters": 3, "high_severity": 1}),
            created_at=now - timedelta(days=4),
        ),
    ]
    db.add_all(reports)

    db.commit()
