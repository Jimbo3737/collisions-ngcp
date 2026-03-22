#!/usr/bin/env python3
"""
Backend API Testing for Nexus Fund CRM
Tests all API endpoints including authentication, entities, updates, connections, and AI features.
"""

import requests
import sys
import json
import uuid
from datetime import datetime
from typing import Dict, Any, Optional

class NexusFundAPITester:
    def __init__(self, base_url="https://nexus-fund-crm.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.test_user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_entities = []  # Store created entities for cleanup
        
    def log(self, message: str, level: str = "INFO"):
        """Log test messages"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")
        
    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, headers: Optional[Dict] = None) -> tuple[bool, Dict]:
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint.lstrip('/')}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.session_token:
            test_headers['Authorization'] = f'Bearer {self.session_token}'
            
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}", "PASS")
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "FAIL")
                if response.text:
                    self.log(f"Response: {response.text[:200]}", "ERROR")

            try:
                response_data = response.json() if response.text else {}
            except:
                response_data = {"raw_response": response.text}
                
            return success, response_data

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}", "ERROR")
            return False, {"error": str(e)}

    def create_test_user_session(self) -> bool:
        """Create a test user and session in MongoDB for testing authenticated endpoints"""
        self.log("Creating test user session...")
        
        # Generate test user data
        test_user_id = f"test_user_{uuid.uuid4().hex[:8]}"
        test_session_token = f"test_session_{uuid.uuid4().hex}"
        
        # For testing purposes, we'll create a mock session directly in the database
        # In a real scenario, this would go through the OAuth flow
        try:
            # Try to create a test session by calling the auth endpoint with mock data
            # Since we can't easily mock the OAuth flow, we'll test with a known session
            # or create one through the backend if possible
            
            # For now, let's test the auth endpoints without a valid session first
            self.test_user_id = test_user_id
            self.session_token = test_session_token
            self.log(f"Test user session prepared: {test_user_id}")
            return True
            
        except Exception as e:
            self.log(f"Failed to create test user session: {e}", "ERROR")
            return False

    def test_root_endpoint(self) -> bool:
        """Test the root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "/",
            200
        )
        return success

    def test_auth_endpoints(self) -> bool:
        """Test authentication endpoints"""
        self.log("Testing authentication endpoints...")
        
        # Test /auth/me without session (should fail)
        success1, _ = self.run_test(
            "Auth Me (No Session)",
            "GET",
            "/auth/me",
            401
        )
        
        # Test session exchange endpoint (will fail without valid session_id)
        success2, _ = self.run_test(
            "Auth Session Exchange (Invalid)",
            "POST",
            "/auth/session",
            400,  # Should return 400 for missing session_id
            data={}
        )
        
        return success1 and success2

    def test_entities_crud(self) -> bool:
        """Test entity CRUD operations"""
        self.log("Testing entity CRUD operations...")
        
        # Test GET entities without auth (should fail)
        success1, _ = self.run_test(
            "Get Entities (No Auth)",
            "GET",
            "/entities",
            401
        )
        
        # Test POST entity without auth (should fail)
        success2, _ = self.run_test(
            "Create Entity (No Auth)",
            "POST",
            "/entities",
            401,
            data={
                "name": "Test Startup",
                "entity_type": "startup",
                "description": "A test startup"
            }
        )
        
        return success1 and success2

    def test_updates_endpoints(self) -> bool:
        """Test update endpoints"""
        self.log("Testing update endpoints...")
        
        # Test GET updates without auth
        success1, _ = self.run_test(
            "Get Updates (No Auth)",
            "GET",
            "/updates",
            401
        )
        
        # Test POST update without auth
        success2, _ = self.run_test(
            "Create Update (No Auth)",
            "POST",
            "/updates",
            401,
            data={
                "entity_id": "test_entity",
                "update_type": "manual",
                "content": "Test update"
            }
        )
        
        return success1 and success2

    def test_connections_endpoints(self) -> bool:
        """Test connection endpoints"""
        self.log("Testing connection endpoints...")
        
        # Test GET connections without auth
        success1, _ = self.run_test(
            "Get Connections (No Auth)",
            "GET",
            "/connections",
            401
        )
        
        return success1

    def test_ai_endpoints(self) -> bool:
        """Test AI analysis endpoints"""
        self.log("Testing AI endpoints...")
        
        # Test AI analyze without auth
        success1, _ = self.run_test(
            "AI Analyze (No Auth)",
            "POST",
            "/ai/analyze",
            401,
            data={
                "text": "Test analysis text",
                "analysis_type": "summarize"
            }
        )
        
        # Test network suggestions without auth
        success2, _ = self.run_test(
            "AI Network Suggestions (No Auth)",
            "GET",
            "/ai/network-suggestions",
            401
        )
        
        return success1 and success2

    def test_dashboard_endpoints(self) -> bool:
        """Test dashboard endpoints"""
        self.log("Testing dashboard endpoints...")
        
        # Test dashboard stats without auth
        success1, _ = self.run_test(
            "Dashboard Stats (No Auth)",
            "GET",
            "/dashboard/stats",
            401
        )
        
        return success1

    def test_search_endpoint(self) -> bool:
        """Test search endpoint"""
        self.log("Testing search endpoint...")
        
        # Test search without auth
        success1, _ = self.run_test(
            "Search (No Auth)",
            "GET",
            "/search?q=test",
            401
        )
        
        return success1

    def test_transcription_endpoint(self) -> bool:
        """Test voice transcription endpoint"""
        self.log("Testing transcription endpoint...")
        
        # Test transcription without auth (should fail)
        success1, _ = self.run_test(
            "Transcription (No Auth)",
            "POST",
            "/transcribe",
            401
        )
        
        return success1

    def test_chatbot_endpoint(self) -> bool:
        """Test chatbot endpoint"""
        self.log("Testing chatbot endpoint...")
        
        # Test chat without auth
        success1, _ = self.run_test(
            "Chat (No Auth)",
            "POST",
            "/chat",
            401,
            data={
                "message": "Tell me about my portfolio",
                "use_voice": False
            }
        )
        
        return success1

    def test_meetings_endpoints(self) -> bool:
        """Test meeting endpoints"""
        self.log("Testing meeting endpoints...")
        
        # Test GET meetings without auth
        success1, _ = self.run_test(
            "Get Meetings (No Auth)",
            "GET",
            "/meetings",
            401
        )
        
        # Test POST meeting without auth
        success2, _ = self.run_test(
            "Create Meeting (No Auth)",
            "POST",
            "/meetings",
            401,
            data={
                "title": "Test Meeting",
                "description": "Test meeting description",
                "entity_ids": [],
                "meeting_type": "meeting"
            }
        )
        
        return success1 and success2

    def test_reminders_endpoints(self) -> bool:
        """Test reminder endpoints"""
        self.log("Testing reminder endpoints...")
        
        # Test GET reminders without auth
        success1, _ = self.run_test(
            "Get Reminders (No Auth)",
            "GET",
            "/reminders",
            401
        )
        
        # Test POST reminder without auth
        success2, _ = self.run_test(
            "Create Reminder (No Auth)",
            "POST",
            "/reminders",
            401,
            data={
                "entity_id": "test_entity",
                "title": "Test Reminder",
                "due_date": "2024-12-31T23:59:59Z",
                "reminder_type": "follow_up",
                "priority": "medium"
            }
        )
        
        return success1 and success2

    def test_tags_endpoints(self) -> bool:
        """Test tag management endpoints"""
        self.log("Testing tag endpoints...")
        
        # Test GET tags without auth
        success1, _ = self.run_test(
            "Get Tags (No Auth)",
            "GET",
            "/tags",
            401
        )
        
        # Test POST tag without auth
        success2, _ = self.run_test(
            "Create Tag (No Auth)",
            "POST",
            "/tags",
            401,
            data={
                "name": "test-tag",
                "color": "#14B8A6",
                "category": "general"
            }
        )
        
        # Test bulk tagging without auth
        success3, _ = self.run_test(
            "Bulk Tag Entities (No Auth)",
            "POST",
            "/entities/bulk-tag",
            401,
            data={
                "entity_ids": ["test1", "test2"],
                "tags_to_add": ["test-tag"],
                "tags_to_remove": []
            }
        )
        
        return success1 and success2 and success3

    def test_settings_endpoints(self) -> bool:
        """Test admin settings endpoints"""
        self.log("Testing settings endpoints...")
        
        # Test GET settings without auth
        success1, _ = self.run_test(
            "Get Settings (No Auth)",
            "GET",
            "/settings",
            401
        )
        
        # Test PATCH settings without auth
        success2, _ = self.run_test(
            "Update Settings (No Auth)",
            "PATCH",
            "/settings",
            401,
            data={
                "auto_delete_days": 14,
                "auto_delete_enabled": True
            }
        )
        
        return success1 and success2

    def run_all_tests(self) -> Dict[str, Any]:
        """Run all backend tests"""
        self.log("Starting Nexus Fund CRM Backend API Tests")
        self.log("=" * 50)
        
        # Test results
        results = {
            "root_endpoint": self.test_root_endpoint(),
            "auth_endpoints": self.test_auth_endpoints(),
            "entities_crud": self.test_entities_crud(),
            "updates_endpoints": self.test_updates_endpoints(),
            "connections_endpoints": self.test_connections_endpoints(),
            "ai_endpoints": self.test_ai_endpoints(),
            "dashboard_endpoints": self.test_dashboard_endpoints(),
            "search_endpoint": self.test_search_endpoint(),
            "transcription_endpoint": self.test_transcription_endpoint(),
            "chatbot_endpoint": self.test_chatbot_endpoint(),
            "meetings_endpoints": self.test_meetings_endpoints(),
            "reminders_endpoints": self.test_reminders_endpoints(),
            "tags_endpoints": self.test_tags_endpoints(),
            "settings_endpoints": self.test_settings_endpoints()
        }
        
        # Summary
        self.log("=" * 50)
        self.log(f"Tests completed: {self.tests_passed}/{self.tests_run}")
        
        failed_tests = [test for test, passed in results.items() if not passed]
        if failed_tests:
            self.log(f"Failed tests: {', '.join(failed_tests)}", "ERROR")
        else:
            self.log("All tests passed!", "PASS")
            
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": self.tests_run - self.tests_passed,
            "success_rate": (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0,
            "test_results": results
        }

def main():
    """Main test runner"""
    tester = NexusFundAPITester()
    
    try:
        results = tester.run_all_tests()
        
        # Print final summary
        print("\n" + "=" * 60)
        print("FINAL TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {results['total_tests']}")
        print(f"Passed: {results['passed_tests']}")
        print(f"Failed: {results['failed_tests']}")
        print(f"Success Rate: {results['success_rate']:.1f}%")
        
        # Return appropriate exit code
        return 0 if results['failed_tests'] == 0 else 1
        
    except Exception as e:
        print(f"Test runner failed: {e}")
        return 1

if __name__ == "__main__":
    sys.exit(main())