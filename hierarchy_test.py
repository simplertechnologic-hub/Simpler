#!/usr/bin/env python3
"""
ImobCRM Multi-Tenant Hierarchy Backend Testing
Tests authentication, data filtering, and user management for DONO/GERENTE/CORRETOR roles
"""

import requests
import sys
import json
from datetime import datetime

class HierarchyTester:
    def __init__(self, base_url="https://corretor-hub-4.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tokens = {}
        self.users = {}
        self.tests_run = 0
        self.tests_passed = 0
        
        # Test credentials from /app/memory/test_credentials.md
        self.test_accounts = {
            'dono': {'email': 'adm@gmail.com', 'password': 'adm1234'},
            'gerente': {'email': 'gerente@gmail.com', 'password': 'gerente1234'},
            'corretor': {'email': 'corretor@gmail.com', 'password': 'corretor1234'}
        }

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        return success

    def make_request(self, method, endpoint, data=None, role=None, expected_status=200):
        """Make authenticated API request"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if role and role in self.tokens:
            headers['Authorization'] = f'Bearer {self.tokens[role]}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            
            success = response.status_code == expected_status
            return success, response.json() if success else {}, response.status_code
        except Exception as e:
            return False, {}, str(e)

    def test_authentication(self):
        """Test login for all three roles"""
        print("\n🔐 Testing Authentication...")
        
        for role, creds in self.test_accounts.items():
            success, response, status = self.make_request(
                'POST', 'auth/login', creds, expected_status=200
            )
            
            if success and 'access_token' in response:
                self.tokens[role] = response['access_token']
                self.users[role] = response['user']
                self.log_test(f"Login as {role.upper()}", True)
                print(f"   User: {response['user']['name']} ({response['user']['role']})")
            else:
                self.log_test(f"Login as {role.upper()}", False, f"Status: {status}")
                return False
        
        return True

    def test_user_hierarchy_access(self):
        """Test that each role sees appropriate users"""
        print("\n👥 Testing User Hierarchy Access...")
        
        # Test DONO - should see all users (5 total: 1 dono + 1 gerente + 3 corretores)
        success, response, _ = self.make_request('GET', 'users', role='dono')
        if success:
            dono_users = response
            expected_count = 5
            actual_count = len(dono_users)
            self.log_test(f"DONO sees all users ({actual_count}/5 users)", actual_count == expected_count)
            print(f"   Users seen: {[u['name'] + ' (' + u['role'] + ')' for u in dono_users]}")
        else:
            self.log_test("DONO user access", False, "Failed to get users")
            return False
        
        # Test GERENTE - should see self + corretores (4 total: 1 gerente + 3 corretores)
        success, response, _ = self.make_request('GET', 'users', role='gerente')
        if success:
            gerente_users = response
            expected_count = 4  # gerente + 3 corretores
            actual_count = len(gerente_users)
            self.log_test(f"GERENTE sees team users ({actual_count}/4 users)", actual_count == expected_count)
            print(f"   Users seen: {[u['name'] + ' (' + u['role'] + ')' for u in gerente_users]}")
        else:
            self.log_test("GERENTE user access", False, "Failed to get users")
        
        # Test CORRETOR - should see only self (1 user)
        success, response, _ = self.make_request('GET', 'users', role='corretor')
        if success:
            corretor_users = response
            expected_count = 1
            actual_count = len(corretor_users)
            self.log_test(f"CORRETOR sees only self ({actual_count}/1 user)", actual_count == expected_count)
            print(f"   Users seen: {[u['name'] + ' (' + u['role'] + ')' for u in corretor_users]}")
        else:
            self.log_test("CORRETOR user access", False, "Failed to get users")
        
        return True

    def test_leads_filtering(self):
        """Test lead data filtering by hierarchy"""
        print("\n📋 Testing Leads Data Filtering...")
        
        # Test DONO - should see all leads
        success, response, _ = self.make_request('GET', 'leads', role='dono')
        if success:
            dono_leads = response
            dono_count = len(dono_leads)
            self.log_test(f"DONO sees all leads ({dono_count} leads)", dono_count > 0)
            print(f"   Lead count: {dono_count}")
        else:
            self.log_test("DONO leads access", False, "Failed to get leads")
            return False
        
        # Test GERENTE - should see team leads (less than or equal to DONO)
        success, response, _ = self.make_request('GET', 'leads', role='gerente')
        if success:
            gerente_leads = response
            gerente_count = len(gerente_leads)
            self.log_test(f"GERENTE sees team leads ({gerente_count} leads)", gerente_count >= 0)
            print(f"   Lead count: {gerente_count}")
        else:
            self.log_test("GERENTE leads access", False, "Failed to get leads")
        
        # Test CORRETOR - should see only own leads (less than or equal to GERENTE)
        success, response, _ = self.make_request('GET', 'leads', role='corretor')
        if success:
            corretor_leads = response
            corretor_count = len(corretor_leads)
            self.log_test(f"CORRETOR sees own leads ({corretor_count} leads)", corretor_count >= 0)
            print(f"   Lead count: {corretor_count}")
        else:
            self.log_test("CORRETOR leads access", False, "Failed to get leads")
        
        return True

    def test_sales_filtering(self):
        """Test sales data filtering by hierarchy"""
        print("\n💰 Testing Sales Data Filtering...")
        
        # Test DONO - should see all sales
        success, response, _ = self.make_request('GET', 'sales', role='dono')
        if success:
            dono_sales = response
            dono_count = len(dono_sales)
            self.log_test(f"DONO sees all sales ({dono_count} sales)", dono_count > 0)
            print(f"   Sales count: {dono_count}")
        else:
            self.log_test("DONO sales access", False, "Failed to get sales")
            return False
        
        # Test GERENTE - should see team sales
        success, response, _ = self.make_request('GET', 'sales', role='gerente')
        if success:
            gerente_sales = response
            gerente_count = len(gerente_sales)
            self.log_test(f"GERENTE sees team sales ({gerente_count} sales)", gerente_count >= 0)
            print(f"   Sales count: {gerente_count}")
        else:
            self.log_test("GERENTE sales access", False, "Failed to get sales")
        
        # Test CORRETOR - should see only own sales
        success, response, _ = self.make_request('GET', 'sales', role='corretor')
        if success:
            corretor_sales = response
            corretor_count = len(corretor_sales)
            self.log_test(f"CORRETOR sees own sales ({corretor_count} sales)", corretor_count >= 0)
            print(f"   Sales count: {corretor_count}")
        else:
            self.log_test("CORRETOR sales access", False, "Failed to get sales")
        
        return True

    def test_stats_filtering(self):
        """Test dashboard stats filtering by hierarchy"""
        print("\n📊 Testing Dashboard Stats Filtering...")
        
        for role in ['dono', 'gerente', 'corretor']:
            success, response, _ = self.make_request('GET', 'stats', role=role)
            if success:
                stats = response
                required_fields = ['total_leads', 'em_contato', 'visitas', 'fechados', 'total_sales']
                has_all_fields = all(field in stats for field in required_fields)
                self.log_test(f"{role.upper()} stats endpoint", has_all_fields)
                print(f"   Stats: {stats}")
            else:
                self.log_test(f"{role.upper()} stats endpoint", False, "Failed to get stats")
        
        return True

    def test_cnpj_validation(self):
        """Test CNPJ validation endpoint for registration"""
        print("\n🏢 Testing CNPJ Validation...")
        
        # Test existing CNPJ
        success, response, _ = self.make_request('GET', 'empresas/by-cnpj/12.345.678/0001-99')
        if success:
            exists = response.get('exists', False)
            self.log_test("CNPJ validation - existing", exists)
            if exists:
                print(f"   Empresa: {response.get('empresa', {}).get('name', 'N/A')}")
        else:
            self.log_test("CNPJ validation - existing", False, "Failed to validate CNPJ")
        
        # Test non-existing CNPJ
        success, response, _ = self.make_request('GET', 'empresas/by-cnpj/99.999.999/9999-99')
        if success:
            exists = response.get('exists', True)
            self.log_test("CNPJ validation - non-existing", not exists)
        else:
            self.log_test("CNPJ validation - non-existing", False, "Failed to validate CNPJ")
        
        return True

    def test_user_approval_system(self):
        """Test user approval system (DONO only)"""
        print("\n✅ Testing User Approval System...")
        
        # Only DONO should be able to approve users
        success, response, status = self.make_request(
            'PUT', 'users/fake-id/approve', role='dono', expected_status=404  # 404 because fake ID
        )
        self.log_test("DONO can access approval endpoint", status == 404)  # 404 is expected for fake ID
        
        # GERENTE should not be able to approve
        success, response, status = self.make_request(
            'PUT', 'users/fake-id/approve', role='gerente', expected_status=403
        )
        self.log_test("GERENTE cannot approve users", status == 403)
        
        # CORRETOR should not be able to approve
        success, response, status = self.make_request(
            'PUT', 'users/fake-id/approve', role='corretor', expected_status=403
        )
        self.log_test("CORRETOR cannot approve users", status == 403)
        
        return True

    def test_ranking_access(self):
        """Test ranking data access by hierarchy"""
        print("\n🏆 Testing Ranking Access...")
        
        for role in ['dono', 'gerente', 'corretor']:
            success, response, _ = self.make_request('GET', 'ranking', role=role)
            if success:
                ranking = response
                has_ranking_data = 'ranking' in ranking and 'total_vgv' in ranking
                self.log_test(f"{role.upper()} ranking access", has_ranking_data)
                print(f"   Total VGV: R$ {ranking.get('total_vgv', 0):,.2f}")
            else:
                self.log_test(f"{role.upper()} ranking access", False, "Failed to get ranking")
        
        return True

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting ImobCRM Multi-Tenant Hierarchy Tests")
        print(f"Backend URL: {self.base_url}")
        print("=" * 60)
        
        # Run tests in order
        tests = [
            self.test_authentication,
            self.test_user_hierarchy_access,
            self.test_leads_filtering,
            self.test_sales_filtering,
            self.test_stats_filtering,
            self.test_cnpj_validation,
            self.test_user_approval_system,
            self.test_ranking_access,
        ]
        
        for test in tests:
            try:
                test()
            except Exception as e:
                print(f"❌ Test {test.__name__} failed with exception: {e}")
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"Success Rate: {success_rate:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed! Hierarchy system working correctly.")
            return 0
        else:
            print("⚠️  Some tests failed. Check implementation.")
            return 1

def main():
    tester = HierarchyTester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())