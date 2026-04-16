import requests
import sys
from datetime import datetime

class ImobCRMAPITester:
    def __init__(self, base_url="https://corretor-hub-4.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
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

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"Response: {response.text[:200]}")
                except:
                    pass
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "adm@gmail.com", "password": "adm1234"}
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"✅ Admin token obtained: {self.admin_token[:20]}...")
            return True
        return False

    def test_corretor_login(self):
        """Test corretor login"""
        success, response = self.run_test(
            "Corretor Login",
            "POST",
            "auth/login",
            200,
            data={"email": "corretor@gmail.com", "password": "corretor1234"}
        )
        if success and 'access_token' in response:
            self.corretor_token = response['access_token']
            print(f"✅ Corretor token obtained: {self.corretor_token[:20]}...")
            return True
        return False

    def test_stats_api(self):
        """Test stats API with admin token"""
        success, response = self.run_test(
            "Stats API",
            "GET",
            "stats",
            200,
            token=self.admin_token
        )
        if success:
            print(f"✅ Stats data: {response}")
            return response
        return None

    def test_leads_api(self):
        """Test leads API"""
        success, response = self.run_test(
            "Leads API",
            "GET",
            "leads",
            200,
            token=self.admin_token
        )
        if success:
            print(f"✅ Found {len(response)} leads")
            return response
        return []

    def test_sales_api(self):
        """Test sales API"""
        success, response = self.run_test(
            "Sales API",
            "GET",
            "sales",
            200,
            token=self.admin_token
        )
        if success:
            print(f"✅ Found {len(response)} sales")
            return response
        return []

    def test_ranking_api(self):
        """Test ranking API"""
        success, response = self.run_test(
            "Ranking API",
            "GET",
            "ranking",
            200,
            token=self.admin_token
        )
        if success:
            sales_count = len(response.get('sales', []))
            print(f"✅ Ranking data: {sales_count} sales for month {response.get('month')}")
            return response
        return None

    def test_commissions_api(self):
        """Test commissions API"""
        success, response = self.run_test(
            "Commissions API",
            "GET",
            "commissions",
            200,
            token=self.admin_token
        )
        if success:
            total_vgv = response.get('total_vgv', 0)
            total_commission = response.get('total_commission', 0)
            print(f"✅ Commissions - VGV: R$ {total_vgv:,.2f}, Commission: R$ {total_commission:,.2f}")
            return response
        return None

    def test_coach_ai_api(self):
        """Test Coach IA API"""
        success, response = self.run_test(
            "Coach IA API",
            "POST",
            "coach/analyze",
            200,
            data={"role": "admin"},
            token=self.admin_token
        )
        if success:
            print(f"✅ Coach IA analysis generated successfully")
            return response
        return None

    def test_users_api(self):
        """Test users API (admin only)"""
        success, response = self.run_test(
            "Users API",
            "GET",
            "users",
            200,
            token=self.admin_token
        )
        if success:
            print(f"✅ Found {len(response)} users")
            return response
        return []

def main():
    print("🚀 Starting ImobCRM API Tests...")
    print("=" * 50)
    
    tester = ImobCRMAPITester()
    
    # Test authentication
    if not tester.test_admin_login():
        print("❌ Admin login failed, stopping tests")
        return 1
    
    if not tester.test_corretor_login():
        print("❌ Corretor login failed, stopping tests")
        return 1

    # Test core APIs
    stats = tester.test_stats_api()
    leads = tester.test_leads_api()
    sales = tester.test_sales_api()
    ranking = tester.test_ranking_api()
    commissions = tester.test_commissions_api()
    users = tester.test_users_api()
    
    # Test Coach IA (may take longer)
    print("\n🤖 Testing Coach IA (this may take a few seconds)...")
    coach_result = tester.test_coach_ai_api()

    # Print summary
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    # Validate expected data
    print("\n🔍 Data Validation:")
    if stats:
        total_leads = stats.get('total_leads', 0)
        print(f"✅ Total leads in stats: {total_leads}")
    
    if leads:
        print(f"✅ Leads API returned {len(leads)} leads")
    
    if sales:
        print(f"✅ Sales API returned {len(sales)} sales")
    
    if commissions:
        vgv = commissions.get('total_vgv', 0)
        if vgv >= 2000000:  # Check if VGV is around expected R$ 2.550.000
            print(f"✅ VGV Total looks correct: R$ {vgv:,.2f}")
        else:
            print(f"⚠️  VGV Total seems low: R$ {vgv:,.2f} (expected ~R$ 2.550.000)")
    
    if coach_result:
        print("✅ Coach IA integration working")
    else:
        print("⚠️  Coach IA may have issues")

    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())