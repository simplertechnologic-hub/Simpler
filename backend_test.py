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

    def test_reports_dashboard_api(self):
        """Test reports dashboard API (Relatório Geral)"""
        success, response = self.run_test(
            "Reports Dashboard API",
            "GET",
            "reports/dashboard",
            200,
            token=self.admin_token
        )
        if success:
            print(f"✅ Dashboard data structure:")
            print(f"   - KPIs: {list(response.get('kpis', {}).keys())}")
            print(f"   - Funnel stages: {len(response.get('funnel', {}))}")
            print(f"   - Monthly evolution: {len(response.get('monthly_evolution', []))} months")
            print(f"   - Brokers list: {len(response.get('brokers_list', []))} brokers")
            print(f"   - Comparison: {response.get('comparison', {})}")
            return response
        return None

    def test_reports_dashboard_with_filters(self):
        """Test reports dashboard API with filters"""
        # Test with month/year filter
        success, response = self.run_test(
            "Reports Dashboard with Month Filter",
            "GET",
            "reports/dashboard?month=4&year=2024",
            200,
            token=self.admin_token
        )
        if success:
            print(f"✅ Dashboard with filters - Month: {response.get('month')}, Year: {response.get('year')}")
            return response
        return None

    def test_reports_performance_api(self):
        """Test reports performance API"""
        success, response = self.run_test(
            "Reports Performance API",
            "GET",
            "reports/performance",
            200,
            token=self.admin_token
        )
        if success:
            print(f"✅ Performance data: {len(response)} brokers")
            for broker in response[:3]:  # Show first 3 brokers
                print(f"   - {broker.get('name')}: {broker.get('leads')} leads, {broker.get('fechamentos')} fechamentos, {broker.get('taxa_conversao')}% taxa")
            return response
        return []

    def test_reports_dashboard_corretor_access(self):
        """Test reports dashboard API with corretor token (should have limited access)"""
        success, response = self.run_test(
            "Reports Dashboard API (Corretor)",
            "GET",
            "reports/dashboard",
            200,
            token=self.corretor_token
        )
        if success:
            print(f"✅ Corretor dashboard access:")
            print(f"   - KPIs: {list(response.get('kpis', {}).keys())}")
            print(f"   - Brokers list: {len(response.get('brokers_list', []))} brokers (should be 0 for corretor)")
            return response
        return None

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
    
    # Test NEW Reports Dashboard APIs (Relatório Geral)
    print("\n📊 Testing Relatório Geral APIs...")
    dashboard = tester.test_reports_dashboard_api()
    dashboard_filtered = tester.test_reports_dashboard_with_filters()
    performance = tester.test_reports_performance_api()
    dashboard_corretor = tester.test_reports_dashboard_corretor_access()
    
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

    # Validate NEW Reports Dashboard functionality
    print("\n📊 Relatório Geral Validation:")
    if dashboard:
        kpis = dashboard.get('kpis', {})
        print(f"✅ KPIs structure: Taxa: {kpis.get('taxa_conversao')}%, Leads: {kpis.get('total_leads')}, Visitas: {kpis.get('visitas')}, Tempo: {kpis.get('tempo_medio')} dias")
        
        funnel = dashboard.get('funnel', {})
        print(f"✅ Funnel data: {len(funnel)} stages with counts")
        
        evolution = dashboard.get('monthly_evolution', [])
        print(f"✅ Monthly evolution: {len(evolution)} months of data")
        
        comparison = dashboard.get('comparison', {})
        diff = comparison.get('diff', 0)
        print(f"✅ Comparison: {diff} difference vs previous month")
        
        brokers_list = dashboard.get('brokers_list', [])
        print(f"✅ Brokers list: {len(brokers_list)} brokers available for filter")
    
    if performance:
        print(f"✅ Performance table: {len(performance)} brokers with detailed metrics")
    
    if dashboard_corretor:
        corretor_brokers = dashboard_corretor.get('brokers_list', [])
        print(f"✅ Corretor access control: {len(corretor_brokers)} brokers visible (should be 0)")

    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())