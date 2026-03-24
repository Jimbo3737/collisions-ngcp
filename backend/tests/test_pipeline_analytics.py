#!/usr/bin/env python3
"""
Backend API Tests for Nexus Fund CRM - Pipeline & Analytics Features
Tests: Deal Analytics, Pipeline Move, Pipeline Stage Filter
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

# Pipeline stages as defined in backend
PIPELINE_STAGES = [
    "watchlist", "screening", "ready_for_screening", "in_dd", 
    "ready_for_ic", "ic_approved", "in_completion", "post_completion", "lost"
]


class TestDealAnalyticsEndpoint:
    """Test GET /api/deals/analytics/summary endpoint"""
    
    def test_analytics_requires_auth(self):
        """GET /api/deals/analytics/summary should return 401 without authentication"""
        response = requests.get(f"{API_URL}/deals/analytics/summary", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/deals/analytics/summary returns 401 without auth")


class TestDealMoveEndpoint:
    """Test PATCH /api/deals/{deal_id}/move endpoint"""
    
    def test_move_deal_requires_auth(self):
        """PATCH /api/deals/{deal_id}/move should return 401 without authentication"""
        response = requests.patch(
            f"{API_URL}/deals/test_deal_123/move?pipeline_stage=screening",
            timeout=30
        )
        assert response.status_code == 401
        print("✅ PATCH /api/deals/{deal_id}/move returns 401 without auth")
    
    def test_move_deal_with_valid_stage_requires_auth(self):
        """PATCH /api/deals/{deal_id}/move with valid stage should return 401 without auth"""
        for stage in PIPELINE_STAGES[:3]:  # Test first 3 stages
            response = requests.patch(
                f"{API_URL}/deals/test_deal_123/move?pipeline_stage={stage}",
                timeout=30
            )
            assert response.status_code == 401
            print(f"✅ PATCH /api/deals/{{deal_id}}/move?pipeline_stage={stage} returns 401 without auth")


class TestDealsFilterByPipelineStage:
    """Test GET /api/deals with pipeline_stage filter parameter"""
    
    def test_deals_filter_by_pipeline_stage_requires_auth(self):
        """GET /api/deals?pipeline_stage=watchlist should return 401 without authentication"""
        response = requests.get(f"{API_URL}/deals?pipeline_stage=watchlist", timeout=30)
        assert response.status_code == 401
        print("✅ GET /api/deals?pipeline_stage=watchlist returns 401 without auth")
    
    def test_deals_filter_by_various_stages_requires_auth(self):
        """GET /api/deals with various pipeline_stage filters should return 401 without auth"""
        for stage in PIPELINE_STAGES:
            response = requests.get(f"{API_URL}/deals?pipeline_stage={stage}", timeout=30)
            assert response.status_code == 401
            print(f"✅ GET /api/deals?pipeline_stage={stage} returns 401 without auth")


class TestAPIEndpointStructure:
    """Test that API endpoints exist and respond correctly"""
    
    def test_root_endpoint_returns_200(self):
        """Root endpoint should return 200 with API info"""
        response = requests.get(f"{API_URL}/", timeout=30)
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "Nexus Fund CRM API" in data["message"]
        print(f"✅ Root endpoint: {data}")
    
    def test_analytics_endpoint_exists(self):
        """Analytics endpoint should exist (return 401, not 404)"""
        response = requests.get(f"{API_URL}/deals/analytics/summary", timeout=30)
        # Should return 401 (auth required), not 404 (not found)
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✅ Analytics endpoint exists (returns 401, not 404)")
    
    def test_move_endpoint_exists(self):
        """Move endpoint should exist (return 401, not 404)"""
        response = requests.patch(
            f"{API_URL}/deals/test_deal_123/move?pipeline_stage=screening",
            timeout=30
        )
        # Should return 401 (auth required), not 404 (not found)
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✅ Move endpoint exists (returns 401, not 404)")


class TestExistingDealsEndpoints:
    """Verify existing deals endpoints still work"""
    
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
            "pipeline_stage": "watchlist",
            "priority": "medium",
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
        print("✅ POST /api/deals with pipeline_stage and priority returns 401 without auth")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
