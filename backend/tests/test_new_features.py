#!/usr/bin/env python3
"""
Backend API Tests for Nexus Fund CRM - New Features
Tests: Deals CRUD, Weekly Digest, News Scanning endpoints
"""

import pytest
import requests
import os
from datetime import datetime

# Get BASE_URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    BASE_URL = "https://nexus-fund-crm.preview.emergentagent.com"

API_URL = f"{BASE_URL}/api"


class TestRootEndpoint:
    """Test root API endpoint"""
    
    def test_root_endpoint_returns_200(self):
        """Root endpoint should return 200 with API info"""
        response = requests.get(f"{API_URL}/", timeout=30)
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "Nexus Fund CRM API" in data["message"]
        print(f"✅ Root endpoint: {data}")


class TestDealsEndpoints:
    """Test Deals CRUD endpoints - all should return 401 without auth"""
    
    def test_get_deals_requires_auth(self):
        """GET /api/deals should return 401 without authentication"""
        response = requests.get(f"{API_URL}/deals", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/deals returns 401 without auth")
    
    def test_post_deals_requires_auth(self):
        """POST /api/deals should return 401 without authentication"""
        deal_data = {
            "name": "Test Deal",
            "fund_id": "test_fund_123",
            "startup_id": "test_startup_123",
            "deal_type": "investment",
            "stage": "seed",
            "amount": 500000,
            "currency": "NZD",
            "status": "active"
        }
        response = requests.post(
            f"{API_URL}/deals",
            json=deal_data,
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        assert response.status_code == 401
        print("✅ POST /api/deals returns 401 without auth")
    
    def test_get_deal_by_id_requires_auth(self):
        """GET /api/deals/{deal_id} should return 401 without authentication"""
        response = requests.get(f"{API_URL}/deals/test_deal_123", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/deals/{deal_id} returns 401 without auth")
    
    def test_patch_deal_requires_auth(self):
        """PATCH /api/deals/{deal_id} should return 401 without authentication"""
        update_data = {"status": "closed", "notes": "Updated notes"}
        response = requests.patch(
            f"{API_URL}/deals/test_deal_123",
            json=update_data,
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        assert response.status_code == 401
        print("✅ PATCH /api/deals/{deal_id} returns 401 without auth")
    
    def test_delete_deal_requires_auth(self):
        """DELETE /api/deals/{deal_id} should return 401 without authentication"""
        response = requests.delete(f"{API_URL}/deals/test_deal_123", timeout=30)
        assert response.status_code == 401
        print("✅ DELETE /api/deals/{deal_id} returns 401 without auth")


class TestDigestEndpoints:
    """Test Weekly Digest endpoints - all should return 401 without auth"""
    
    def test_subscribe_digest_requires_auth(self):
        """POST /api/digest/subscribe should return 401 without authentication"""
        response = requests.post(
            f"{API_URL}/digest/subscribe",
            json={"email": "test@example.com"},
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        assert response.status_code == 401
        print("✅ POST /api/digest/subscribe returns 401 without auth")
    
    def test_unsubscribe_digest_requires_auth(self):
        """DELETE /api/digest/unsubscribe should return 401 without authentication"""
        response = requests.delete(f"{API_URL}/digest/unsubscribe", timeout=30)
        assert response.status_code == 401
        print("✅ DELETE /api/digest/unsubscribe returns 401 without auth")
    
    def test_send_digest_now_requires_auth(self):
        """POST /api/digest/send-now should return 401 without authentication"""
        response = requests.post(f"{API_URL}/digest/send-now", timeout=30)
        assert response.status_code == 401
        print("✅ POST /api/digest/send-now returns 401 without auth")


class TestNewsEndpoints:
    """Test News Scanning endpoints - all should return 401 without auth"""
    
    def test_scan_news_requires_auth(self):
        """POST /api/news/scan should return 401 without authentication"""
        response = requests.post(f"{API_URL}/news/scan", timeout=30)
        assert response.status_code == 401
        print("✅ POST /api/news/scan returns 401 without auth")
    
    def test_get_news_alerts_requires_auth(self):
        """GET /api/news/alerts should return 401 without authentication"""
        response = requests.get(f"{API_URL}/news/alerts", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/news/alerts returns 401 without auth")
    
    def test_mark_alert_read_requires_auth(self):
        """PATCH /api/news/alerts/{alert_id}/read should return 401 without authentication"""
        response = requests.patch(
            f"{API_URL}/news/alerts/test_alert_123/read",
            timeout=30
        )
        assert response.status_code == 401
        print("✅ PATCH /api/news/alerts/{alert_id}/read returns 401 without auth")


class TestExistingProtectedEndpoints:
    """Test that existing endpoints are still properly protected"""
    
    def test_auth_me_requires_auth(self):
        """GET /api/auth/me should return 401 without authentication"""
        response = requests.get(f"{API_URL}/auth/me", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/auth/me returns 401 without auth")
    
    def test_entities_requires_auth(self):
        """GET /api/entities should return 401 without authentication"""
        response = requests.get(f"{API_URL}/entities", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/entities returns 401 without auth")
    
    def test_dashboard_stats_requires_auth(self):
        """GET /api/dashboard/stats should return 401 without authentication"""
        response = requests.get(f"{API_URL}/dashboard/stats", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/dashboard/stats returns 401 without auth")
    
    def test_reminders_requires_auth(self):
        """GET /api/reminders should return 401 without authentication"""
        response = requests.get(f"{API_URL}/reminders", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/reminders returns 401 without auth")
    
    def test_meetings_requires_auth(self):
        """GET /api/meetings should return 401 without authentication"""
        response = requests.get(f"{API_URL}/meetings", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/meetings returns 401 without auth")
    
    def test_tags_requires_auth(self):
        """GET /api/tags should return 401 without authentication"""
        response = requests.get(f"{API_URL}/tags", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/tags returns 401 without auth")


class TestAuthSessionEndpoint:
    """Test auth session exchange endpoint"""
    
    def test_session_exchange_requires_session_id(self):
        """POST /api/auth/session should return 400 without session_id"""
        response = requests.post(
            f"{API_URL}/auth/session",
            json={},
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        assert response.status_code == 400
        print("✅ POST /api/auth/session returns 400 without session_id")
    
    def test_session_exchange_invalid_session(self):
        """POST /api/auth/session should return 401 with invalid session_id"""
        response = requests.post(
            f"{API_URL}/auth/session",
            json={"session_id": "invalid_session_123"},
            headers={"Content-Type": "application/json"},
            timeout=30
        )
        # Should return 401 for invalid session
        assert response.status_code == 401
        print("✅ POST /api/auth/session returns 401 with invalid session_id")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
