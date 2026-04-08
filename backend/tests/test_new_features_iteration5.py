"""
Test suite for new CRM features (Iteration 5):
- AI-powered global search (POST /api/search/ai)
- Tear sheets (GET /api/entities/{id}/tearsheet)
- AI strategy review (POST /api/entities/{id}/strategy-review)
- Document management (POST/GET /api/entities/{id}/documents)
- Deal scoring (POST /api/deals/{id}/score, GET /api/deals/{id}/score-history)
- Market deals tracking (GET/POST /api/market-deals, GET /api/market-deals/analytics/summary)
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAIGlobalSearch:
    """Test AI-powered global search endpoint"""
    
    def test_search_ai_returns_401_without_auth(self):
        """POST /api/search/ai should return 401 without authentication"""
        response = requests.post(f"{BASE_URL}/api/search/ai", json={"query": "test search"})
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/search/ai returns 401 without auth")
    
    def test_search_ai_endpoint_exists(self):
        """Verify search/ai endpoint exists (not 404)"""
        response = requests.post(f"{BASE_URL}/api/search/ai", json={"query": "test"})
        assert response.status_code != 404, "Endpoint should exist (not 404)"
        print("PASS: POST /api/search/ai endpoint exists")


class TestTearSheet:
    """Test Tear Sheet endpoints"""
    
    def test_tearsheet_returns_401_without_auth(self):
        """GET /api/entities/{id}/tearsheet should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/entities/test_entity_id/tearsheet")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/entities/{id}/tearsheet returns 401 without auth")
    
    def test_tearsheet_endpoint_exists(self):
        """Verify tearsheet endpoint exists (not 404 for auth error)"""
        response = requests.get(f"{BASE_URL}/api/entities/test_entity_id/tearsheet")
        # Should be 401 (auth required) not 404 (endpoint not found)
        assert response.status_code == 401, f"Expected 401 (auth required), got {response.status_code}"
        print("PASS: GET /api/entities/{id}/tearsheet endpoint exists")


class TestAIStrategyReview:
    """Test AI strategy review generation endpoint"""
    
    def test_strategy_review_returns_401_without_auth(self):
        """POST /api/entities/{id}/strategy-review should return 401 without authentication"""
        response = requests.post(f"{BASE_URL}/api/entities/test_entity_id/strategy-review")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/entities/{id}/strategy-review returns 401 without auth")
    
    def test_strategy_review_endpoint_exists(self):
        """Verify strategy-review endpoint exists"""
        response = requests.post(f"{BASE_URL}/api/entities/test_entity_id/strategy-review")
        assert response.status_code == 401, f"Expected 401 (auth required), got {response.status_code}"
        print("PASS: POST /api/entities/{id}/strategy-review endpoint exists")


class TestDocuments:
    """Test document management endpoints"""
    
    def test_create_document_returns_401_without_auth(self):
        """POST /api/entities/{id}/documents should return 401 without authentication"""
        response = requests.post(
            f"{BASE_URL}/api/entities/test_entity_id/documents",
            json={
                "entity_id": "test_entity_id",
                "document_type": "note",
                "title": "Test Document"
            }
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/entities/{id}/documents returns 401 without auth")
    
    def test_get_documents_returns_401_without_auth(self):
        """GET /api/entities/{id}/documents should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/entities/test_entity_id/documents")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/entities/{id}/documents returns 401 without auth")
    
    def test_delete_document_returns_401_without_auth(self):
        """DELETE /api/documents/{id} should return 401 without authentication"""
        response = requests.delete(f"{BASE_URL}/api/documents/test_doc_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: DELETE /api/documents/{id} returns 401 without auth")


class TestDealScoring:
    """Test deal scoring endpoints"""
    
    def test_create_score_returns_401_without_auth(self):
        """POST /api/deals/{id}/score should return 401 without authentication"""
        response = requests.post(
            f"{BASE_URL}/api/deals/test_deal_id/score",
            json={
                "deal_id": "test_deal_id",
                "founders_score": 7,
                "product_score": 8,
                "traction_score": 6,
                "moat_score": 5,
                "esg_score": 7,
                "market_score": 8
            }
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/deals/{id}/score returns 401 without auth")
    
    def test_score_history_returns_401_without_auth(self):
        """GET /api/deals/{id}/score-history should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/deals/test_deal_id/score-history")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/deals/{id}/score-history returns 401 without auth")
    
    def test_score_endpoint_exists(self):
        """Verify score endpoint exists"""
        response = requests.post(f"{BASE_URL}/api/deals/test_deal_id/score", json={})
        assert response.status_code == 401, f"Expected 401 (auth required), got {response.status_code}"
        print("PASS: POST /api/deals/{id}/score endpoint exists")
    
    def test_score_history_endpoint_exists(self):
        """Verify score-history endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/deals/test_deal_id/score-history")
        assert response.status_code == 401, f"Expected 401 (auth required), got {response.status_code}"
        print("PASS: GET /api/deals/{id}/score-history endpoint exists")


class TestMarketDeals:
    """Test market deals tracking endpoints"""
    
    def test_get_market_deals_returns_401_without_auth(self):
        """GET /api/market-deals should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/market-deals")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/market-deals returns 401 without auth")
    
    def test_create_market_deal_returns_401_without_auth(self):
        """POST /api/market-deals should return 401 without authentication"""
        response = requests.post(
            f"{BASE_URL}/api/market-deals",
            json={
                "company_name": "Test Company",
                "investor_names": ["Investor A"],
                "stage": "seed",
                "amount": 1000000
            }
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/market-deals returns 401 without auth")
    
    def test_get_market_deal_by_id_returns_401_without_auth(self):
        """GET /api/market-deals/{id} should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/market-deals/test_market_deal_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/market-deals/{id} returns 401 without auth")
    
    def test_update_market_deal_returns_401_without_auth(self):
        """PATCH /api/market-deals/{id} should return 401 without authentication"""
        response = requests.patch(
            f"{BASE_URL}/api/market-deals/test_market_deal_id",
            json={"company_name": "Updated Company"}
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: PATCH /api/market-deals/{id} returns 401 without auth")
    
    def test_delete_market_deal_returns_401_without_auth(self):
        """DELETE /api/market-deals/{id} should return 401 without authentication"""
        response = requests.delete(f"{BASE_URL}/api/market-deals/test_market_deal_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: DELETE /api/market-deals/{id} returns 401 without auth")
    
    def test_market_deals_analytics_returns_401_without_auth(self):
        """GET /api/market-deals/analytics/summary should return 401 without authentication"""
        response = requests.get(f"{BASE_URL}/api/market-deals/analytics/summary")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/market-deals/analytics/summary returns 401 without auth")


class TestRootEndpoint:
    """Test root API endpoint"""
    
    def test_root_endpoint_returns_200(self):
        """Root endpoint should return 200 with API info"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "message" in data or "status" in data, "Response should contain message or status"
        print("PASS: Root API endpoint returns 200")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
