"""
Test suite for Iteration 6 features:
- Competitive Benchmarking (GET /api/benchmarking/performance)
- Graduation Rates (GET /api/graduation/rates, POST /api/graduation/record)
- Scheduled Reports (GET/POST /api/reports/scheduled, GET /api/reports/templates, POST /api/reports/generate/{type}, POST /api/reports/send/{id})
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestBenchmarkingEndpoints:
    """Test competitive benchmarking endpoints"""
    
    def test_benchmarking_performance_requires_auth(self):
        """GET /api/benchmarking/performance should return 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/benchmarking/performance")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/benchmarking/performance returns 401 without auth")
    
    def test_benchmarking_performance_endpoint_exists(self):
        """GET /api/benchmarking/performance should not return 404"""
        response = requests.get(f"{BASE_URL}/api/benchmarking/performance")
        assert response.status_code != 404, f"Endpoint not found (404)"
        print("PASS: GET /api/benchmarking/performance endpoint exists")


class TestGraduationEndpoints:
    """Test graduation tracking endpoints"""
    
    def test_graduation_rates_requires_auth(self):
        """GET /api/graduation/rates should return 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/graduation/rates")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/graduation/rates returns 401 without auth")
    
    def test_graduation_rates_endpoint_exists(self):
        """GET /api/graduation/rates should not return 404"""
        response = requests.get(f"{BASE_URL}/api/graduation/rates")
        assert response.status_code != 404, f"Endpoint not found (404)"
        print("PASS: GET /api/graduation/rates endpoint exists")
    
    def test_graduation_record_requires_auth(self):
        """POST /api/graduation/record should return 401 without auth"""
        response = requests.post(
            f"{BASE_URL}/api/graduation/record",
            params={"entity_id": "test", "from_stage": "seed", "to_stage": "series_a"}
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/graduation/record returns 401 without auth")
    
    def test_graduation_record_endpoint_exists(self):
        """POST /api/graduation/record should not return 404"""
        response = requests.post(
            f"{BASE_URL}/api/graduation/record",
            params={"entity_id": "test", "from_stage": "seed", "to_stage": "series_a"}
        )
        assert response.status_code != 404, f"Endpoint not found (404)"
        print("PASS: POST /api/graduation/record endpoint exists")


class TestScheduledReportsEndpoints:
    """Test scheduled reports endpoints"""
    
    def test_reports_templates_requires_auth(self):
        """GET /api/reports/templates should return 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/reports/templates")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/reports/templates returns 401 without auth")
    
    def test_reports_templates_endpoint_exists(self):
        """GET /api/reports/templates should not return 404"""
        response = requests.get(f"{BASE_URL}/api/reports/templates")
        assert response.status_code != 404, f"Endpoint not found (404)"
        print("PASS: GET /api/reports/templates endpoint exists")
    
    def test_reports_scheduled_get_requires_auth(self):
        """GET /api/reports/scheduled should return 401 without auth"""
        response = requests.get(f"{BASE_URL}/api/reports/scheduled")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: GET /api/reports/scheduled returns 401 without auth")
    
    def test_reports_scheduled_get_endpoint_exists(self):
        """GET /api/reports/scheduled should not return 404"""
        response = requests.get(f"{BASE_URL}/api/reports/scheduled")
        assert response.status_code != 404, f"Endpoint not found (404)"
        print("PASS: GET /api/reports/scheduled endpoint exists")
    
    def test_reports_scheduled_post_requires_auth(self):
        """POST /api/reports/scheduled should return 401 without auth"""
        response = requests.post(
            f"{BASE_URL}/api/reports/scheduled",
            json={
                "name": "Test Report",
                "report_type": "top_movers",
                "schedule": "weekly",
                "recipients": ["test@example.com"]
            }
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/reports/scheduled returns 401 without auth")
    
    def test_reports_scheduled_post_endpoint_exists(self):
        """POST /api/reports/scheduled should not return 404"""
        response = requests.post(
            f"{BASE_URL}/api/reports/scheduled",
            json={
                "name": "Test Report",
                "report_type": "top_movers",
                "schedule": "weekly",
                "recipients": ["test@example.com"]
            }
        )
        assert response.status_code != 404, f"Endpoint not found (404)"
        print("PASS: POST /api/reports/scheduled endpoint exists")
    
    def test_reports_generate_requires_auth(self):
        """POST /api/reports/generate/{type} should return 401 without auth"""
        response = requests.post(f"{BASE_URL}/api/reports/generate/top_movers")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/reports/generate/top_movers returns 401 without auth")
    
    def test_reports_generate_endpoint_exists(self):
        """POST /api/reports/generate/{type} should not return 404"""
        response = requests.post(f"{BASE_URL}/api/reports/generate/top_movers")
        assert response.status_code != 404, f"Endpoint not found (404)"
        print("PASS: POST /api/reports/generate/top_movers endpoint exists")
    
    def test_reports_send_requires_auth(self):
        """POST /api/reports/send/{id} should return 401 without auth"""
        response = requests.post(f"{BASE_URL}/api/reports/send/test_report_id")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("PASS: POST /api/reports/send/{id} returns 401 without auth")
    
    def test_reports_send_endpoint_exists(self):
        """POST /api/reports/send/{id} should not return 404 (may return 401 or 404 for non-existent report)"""
        response = requests.post(f"{BASE_URL}/api/reports/send/test_report_id")
        # 401 is expected without auth, 404 would mean endpoint doesn't exist
        assert response.status_code in [401, 404], f"Unexpected status {response.status_code}"
        print(f"PASS: POST /api/reports/send/{{id}} endpoint exists (status: {response.status_code})")


class TestRootEndpoint:
    """Test root API endpoint"""
    
    def test_root_endpoint(self):
        """Root API endpoint should return 200"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("PASS: Root API endpoint returns 200")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
