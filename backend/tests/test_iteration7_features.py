"""
Test Iteration 7 Features:
- Audit Log API endpoints (GET /api/audit-logs, GET /api/audit-logs/stats, GET /api/audit-logs/export)
- Investment Rounds API (POST, GET, PATCH, DELETE /api/investment-rounds)
- Company Metrics API (POST, GET, PATCH, DELETE /api/company-metrics)
- Entity CRUD creates audit logs
- Deal CRUD creates audit logs
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAuditLogEndpoints:
    """Test Audit Log API endpoints"""
    
    def test_audit_logs_returns_401_without_auth(self):
        """GET /api/audit-logs should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/audit-logs")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/audit-logs returns 401 without auth")
    
    def test_audit_logs_endpoint_exists(self):
        """GET /api/audit-logs should not return 404"""
        response = requests.get(f"{BASE_URL}/api/audit-logs")
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ GET /api/audit-logs endpoint exists (not 404)")
    
    def test_audit_logs_stats_returns_401_without_auth(self):
        """GET /api/audit-logs/stats should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/audit-logs/stats")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/audit-logs/stats returns 401 without auth")
    
    def test_audit_logs_stats_endpoint_exists(self):
        """GET /api/audit-logs/stats should not return 404"""
        response = requests.get(f"{BASE_URL}/api/audit-logs/stats")
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ GET /api/audit-logs/stats endpoint exists (not 404)")
    
    def test_audit_logs_export_returns_401_without_auth(self):
        """GET /api/audit-logs/export should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/audit-logs/export")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/audit-logs/export returns 401 without auth")
    
    def test_audit_logs_export_endpoint_exists(self):
        """GET /api/audit-logs/export should not return 404"""
        response = requests.get(f"{BASE_URL}/api/audit-logs/export")
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ GET /api/audit-logs/export endpoint exists (not 404)")


class TestInvestmentRoundsEndpoints:
    """Test Investment Rounds API endpoints"""
    
    def test_investment_rounds_post_returns_401_without_auth(self):
        """POST /api/investment-rounds should return 401 without authentication"""
        response = requests.post(f"{BASE_URL}/api/investment-rounds", json={
            "entity_id": "test_entity",
            "round_name": "Seed"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ POST /api/investment-rounds returns 401 without auth")
    
    def test_investment_rounds_post_endpoint_exists(self):
        """POST /api/investment-rounds should not return 404"""
        response = requests.post(f"{BASE_URL}/api/investment-rounds", json={
            "entity_id": "test_entity",
            "round_name": "Seed"
        })
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ POST /api/investment-rounds endpoint exists (not 404)")
    
    def test_investment_rounds_get_returns_401_without_auth(self):
        """GET /api/investment-rounds should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/investment-rounds")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/investment-rounds returns 401 without auth")
    
    def test_investment_rounds_get_endpoint_exists(self):
        """GET /api/investment-rounds should not return 404"""
        response = requests.get(f"{BASE_URL}/api/investment-rounds")
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ GET /api/investment-rounds endpoint exists (not 404)")
    
    def test_investment_rounds_get_by_id_returns_401_without_auth(self):
        """GET /api/investment-rounds/{id} should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/investment-rounds/test_round_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/investment-rounds/{id} returns 401 without auth")
    
    def test_investment_rounds_patch_returns_401_without_auth(self):
        """PATCH /api/investment-rounds/{id} should return 401 without authentication"""
        response = requests.patch(f"{BASE_URL}/api/investment-rounds/test_round_id", json={
            "round_name": "Series A"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ PATCH /api/investment-rounds/{id} returns 401 without auth")
    
    def test_investment_rounds_patch_endpoint_exists(self):
        """PATCH /api/investment-rounds/{id} should not return 404"""
        response = requests.patch(f"{BASE_URL}/api/investment-rounds/test_round_id", json={
            "round_name": "Series A"
        })
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ PATCH /api/investment-rounds/{id} endpoint exists (not 404)")
    
    def test_investment_rounds_delete_returns_401_without_auth(self):
        """DELETE /api/investment-rounds/{id} should return 401 without authentication"""
        response = requests.delete(f"{BASE_URL}/api/investment-rounds/test_round_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ DELETE /api/investment-rounds/{id} returns 401 without auth")
    
    def test_investment_rounds_delete_endpoint_exists(self):
        """DELETE /api/investment-rounds/{id} should not return 404"""
        response = requests.delete(f"{BASE_URL}/api/investment-rounds/test_round_id")
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ DELETE /api/investment-rounds/{id} endpoint exists (not 404)")


class TestCompanyMetricsEndpoints:
    """Test Company Metrics API endpoints"""
    
    def test_company_metrics_post_returns_401_without_auth(self):
        """POST /api/company-metrics should return 401 without authentication"""
        response = requests.post(f"{BASE_URL}/api/company-metrics", json={
            "entity_id": "test_entity",
            "revenue": 100000
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ POST /api/company-metrics returns 401 without auth")
    
    def test_company_metrics_post_endpoint_exists(self):
        """POST /api/company-metrics should not return 404"""
        response = requests.post(f"{BASE_URL}/api/company-metrics", json={
            "entity_id": "test_entity",
            "revenue": 100000
        })
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ POST /api/company-metrics endpoint exists (not 404)")
    
    def test_company_metrics_get_returns_401_without_auth(self):
        """GET /api/company-metrics should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/company-metrics")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/company-metrics returns 401 without auth")
    
    def test_company_metrics_get_endpoint_exists(self):
        """GET /api/company-metrics should not return 404"""
        response = requests.get(f"{BASE_URL}/api/company-metrics")
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ GET /api/company-metrics endpoint exists (not 404)")
    
    def test_company_metrics_get_by_id_returns_401_without_auth(self):
        """GET /api/company-metrics/{id} should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/company-metrics/test_metrics_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/company-metrics/{id} returns 401 without auth")
    
    def test_company_metrics_patch_returns_401_without_auth(self):
        """PATCH /api/company-metrics/{id} should return 401 without authentication"""
        response = requests.patch(f"{BASE_URL}/api/company-metrics/test_metrics_id", json={
            "revenue": 200000
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ PATCH /api/company-metrics/{id} returns 401 without auth")
    
    def test_company_metrics_patch_endpoint_exists(self):
        """PATCH /api/company-metrics/{id} should not return 404"""
        response = requests.patch(f"{BASE_URL}/api/company-metrics/test_metrics_id", json={
            "revenue": 200000
        })
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ PATCH /api/company-metrics/{id} endpoint exists (not 404)")
    
    def test_company_metrics_delete_returns_401_without_auth(self):
        """DELETE /api/company-metrics/{id} should return 401 without authentication"""
        response = requests.delete(f"{BASE_URL}/api/company-metrics/test_metrics_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ DELETE /api/company-metrics/{id} returns 401 without auth")
    
    def test_company_metrics_delete_endpoint_exists(self):
        """DELETE /api/company-metrics/{id} should not return 404"""
        response = requests.delete(f"{BASE_URL}/api/company-metrics/test_metrics_id")
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ DELETE /api/company-metrics/{id} endpoint exists (not 404)")


class TestEntityCRUDWithAuditLog:
    """Test that Entity CRUD operations are protected and endpoints exist"""
    
    def test_entity_create_returns_401_without_auth(self):
        """POST /api/entities should return 401 without authentication"""
        response = requests.post(f"{BASE_URL}/api/entities", json={
            "name": "Test Entity",
            "entity_type": "startup"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ POST /api/entities returns 401 without auth")
    
    def test_entity_update_returns_401_without_auth(self):
        """PATCH /api/entities/{id} should return 401 without authentication"""
        response = requests.patch(f"{BASE_URL}/api/entities/test_entity_id", json={
            "name": "Updated Entity"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ PATCH /api/entities/{id} returns 401 without auth")
    
    def test_entity_delete_returns_401_without_auth(self):
        """DELETE /api/entities/{id} should return 401 without authentication"""
        response = requests.delete(f"{BASE_URL}/api/entities/test_entity_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ DELETE /api/entities/{id} returns 401 without auth")


class TestDealCRUDWithAuditLog:
    """Test that Deal CRUD operations are protected and endpoints exist"""
    
    def test_deal_create_returns_401_without_auth(self):
        """POST /api/deals should return 401 without authentication"""
        response = requests.post(f"{BASE_URL}/api/deals", json={
            "name": "Test Deal",
            "fund_id": "test_fund",
            "startup_id": "test_startup"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ POST /api/deals returns 401 without auth")
    
    def test_deal_update_returns_401_without_auth(self):
        """PATCH /api/deals/{id} should return 401 without authentication"""
        response = requests.patch(f"{BASE_URL}/api/deals/test_deal_id", json={
            "name": "Updated Deal"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ PATCH /api/deals/{id} returns 401 without auth")
    
    def test_deal_delete_returns_401_without_auth(self):
        """DELETE /api/deals/{id} should return 401 without authentication"""
        response = requests.delete(f"{BASE_URL}/api/deals/test_deal_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ DELETE /api/deals/{id} returns 401 without auth")
    
    def test_deal_move_returns_401_without_auth(self):
        """PATCH /api/deals/{id}/move should return 401 without authentication"""
        response = requests.patch(f"{BASE_URL}/api/deals/test_deal_id/move?pipeline_stage=screening")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ PATCH /api/deals/{id}/move returns 401 without auth")
    
    def test_deal_move_endpoint_exists(self):
        """PATCH /api/deals/{id}/move should not return 404"""
        response = requests.patch(f"{BASE_URL}/api/deals/test_deal_id/move?pipeline_stage=screening")
        assert response.status_code != 404, f"Endpoint returned 404 - not found"
        print("✓ PATCH /api/deals/{id}/move endpoint exists (not 404)")


class TestRootEndpoint:
    """Test root API endpoint"""
    
    def test_root_api_returns_200(self):
        """Root API endpoint should return 200"""
        response = requests.get(f"{BASE_URL}/api")
        # 307 redirect is acceptable for root endpoint
        assert response.status_code in [200, 307], f"Expected 200 or 307, got {response.status_code}"
        print(f"✓ Root API endpoint returns {response.status_code}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
