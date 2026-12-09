import asyncio
import os
import sys

import httpx

sys.path.insert(0, os.path.dirname(__file__))

from backend.main import app


class ASGISyncClient:
    """Sync wrapper around httpx.ASGITransport compatible with starlette 0.27 + httpx 0.28."""

    def _request(self, method: str, url: str, **kwargs):
        async def _run():
            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app=app),
                base_url="http://testserver",
            ) as client:
                return await client.request(method, url, **kwargs)

        return asyncio.run(_run())

    def get(self, url: str, **kwargs):
        return self._request("GET", url, **kwargs)

    def post(self, url: str, **kwargs):
        return self._request("POST", url, **kwargs)

    def patch(self, url: str, **kwargs):
        return self._request("PATCH", url, **kwargs)

    def put(self, url: str, **kwargs):
        return self._request("PUT", url, **kwargs)


client = ASGISyncClient()


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_register_and_login():
    reg_res = client.post(
        "/api/auth/register",
        json={
            "username": "pytest_citizen_unique",
            "password": "password123",
            "role": "user",
            "full_name": "Pytest Citizen",
            "email": "pytest@example.com",
            "phone": "555-0199",
        },
    )
    assert reg_res.status_code in (200, 400)

    login_res = client.post(
        "/api/auth/login",
        json={"username": "testuser", "password": "testpass", "role": "user"},
    )
    assert login_res.status_code == 200
    data = login_res.json()
    assert "token" in data
    assert "user_id" in data


def test_ml_predict():
    res = client.post(
        "/api/ml/predict",
        json={
            "title": "Garbage overflowing",
            "description": "Garbage truck missed street collection for 4 days",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["predicted_class"] == "Sanitation"
    assert 0.0 <= data["spam_score"] <= 1.0

    status_res = client.get("/api/ml/pipeline-status")
    assert status_res.status_code == 200
    assert len(status_res.json()["stages"]) == 6

    proc_res = client.post("/api/ml/process-all")
    assert proc_res.status_code == 200
    pdata = proc_res.json()
    assert pdata["total_complaints"] >= 1
    assert len(pdata["processed_items"]) == pdata["total_complaints"]


def test_create_and_get_complaint():
    create_response = client.post(
        "/api/complaints",
        json={
            "title": "Test Complaint Pothole",
            "description": "Large pothole on Main Road causing traffic delay",
            "category": "Infrastructure",
            "location": {"lat": 12.34, "lon": 56.78, "address": "Main Road"},
            "attachments": [],
            "language_tag": "en",
        },
    )
    assert create_response.status_code == 200
    created = create_response.json()
    cid = created["complaint_id"]
    assert created["title"] == "Test Complaint Pothole"
    assert "spam_score" in created
    assert "predicted_class" in created

    get_response = client.get(f"/api/complaints/{cid}")
    assert get_response.status_code == 200
    assert get_response.json()["complaint_id"] == cid


def test_spam_and_classification_updates():
    create_response = client.post(
        "/api/complaints",
        json={
            "title": "Win free lottery prize now",
            "description": "Click here to claim free money lottery offer",
            "category": "Other",
            "location": {"lat": 0.0, "lon": 0.0},
        },
    )
    cid = create_response.json()["complaint_id"]
    assert create_response.json()["spam_score"] >= 0.7

    spam_res = client.patch(
        f"/api/complaints/{cid}/spam",
        json={"action": "reject"},
        headers={"X-User-Id": "user-admin-1"},
    )
    assert spam_res.status_code == 200
    assert spam_res.json()["complaint"]["spam_status"] == "Rejected"

    cls_res = client.patch(
        f"/api/complaints/{cid}/classification",
        json={"category": "Sanitation"},
        headers={"X-User-Id": "user-admin-1"},
    )
    assert cls_res.status_code == 200
    assert cls_res.json()["complaint"]["predicted_class"] == "Sanitation"


def test_forward_undo_escalate_and_history():
    create_response = client.post(
        "/api/complaints",
        json={
            "title": "Water leak in Zone B",
            "description": "Water pipeline burst near school",
            "category": "Utilities",
            "location": {"lat": 12.34, "lon": 56.78, "address": "Zone B"},
        },
    )
    cid = create_response.json()["complaint_id"]

    fwd_res = client.post(
        "/api/complaints/forward",
        json={
            "complaint_id": cid,
            "recipient_department": "Utilities Dept",
            "recipient_officer_id": "OFF-001",
            "recipient_officer_name": "John Doe",
            "remarks": "Urgent attention needed",
            "follow_up_date": "2026-12-31T10:00:00",
            "priority_level": "High",
            "status": "Pending",
            "notify_channels": ["email"],
        },
        headers={"X-User-Id": "USER-001"},
    )
    assert fwd_res.status_code == 200
    fwd_data = fwd_res.json()
    fid = fwd_data["forward_id"]
    assert fwd_data["complaint_id"] == cid

    undo_res = client.post(
        f"/api/complaints/forward/undo/{fid}",
        headers={"X-User-Id": "USER-001"},
    )
    assert undo_res.status_code == 200

    esc_res = client.post(
        f"/api/complaints/{cid}/escalate",
        headers={"X-User-Id": "USER-001"},
    )
    assert esc_res.status_code == 200

    hist_res = client.get(f"/api/complaints/{cid}/history")
    assert hist_res.status_code == 200
    assert len(hist_res.json()["audit_trail"]) >= 3


def test_submit_feedback_and_batch_forward():
    cids = []
    for i in range(3):
        res = client.post(
            "/api/complaints",
            json={
                "title": f"Batch Complaint {i}",
                "description": f"Garbage issue {i}",
                "category": "Sanitation",
                "location": {"lat": 12.34, "lon": 56.78},
            },
        )
        cids.append(res.json()["complaint_id"])

    fb_res = client.post(
        f"/api/complaints/{cids[0]}/feedback",
        json={"citizen_rating": 5, "comments": "Great service!"},
    )
    assert fb_res.status_code == 200

    batch_res = client.post(
        "/api/complaints/forward/batch",
        json=cids,
        headers={"X-User-Id": "USER-001"},
    )
    assert batch_res.status_code == 200
    assert len(batch_res.json()["results"]) == 3


def test_analytics_reports_settings_and_volunteer():
    assert client.get("/api/clusters").status_code == 200
    assert client.get("/api/dashboard/summary").status_code == 200
    assert client.get("/api/analytics").status_code == 200
    assert client.get("/api/reports").status_code == 200
    assert client.get("/api/settings").status_code == 200
    assert client.get("/api/volunteer/dashboard").status_code == 200
    assert client.get("/api/volunteer/tasks").status_code == 200
    assert client.get("/api/volunteer/events").status_code == 200
    assert client.get("/api/volunteer/activity").status_code == 200
