import requests
import sys
from datetime import datetime

class ImobCRMRestructureAPITester:
    def __init__(self, base_url="https://corretor-hub-4.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.corretor_token = None
        self.tests_run = 0
        self.tests_passed = 0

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
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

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

    def login_users(self):
        """Login admin and corretor users"""
        # Admin login
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "adm@gmail.com", "password": "adm1234"}
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"✅ Admin token obtained")
        else:
            return False

        # Corretor login
        success, response = self.run_test(
            "Corretor Login",
            "POST",
            "auth/login",
            200,
            data={"email": "corretor@gmail.com", "password": "corretor1234"}
        )
        if success and 'access_token' in response:
            self.corretor_token = response['access_token']
            print(f"✅ Corretor token obtained")
            return True
        return False

    def test_imoveis_crud(self):
        """Test Imóveis CRUD operations"""
        print("\n🏠 Testing Imóveis CRUD...")
        
        # Get existing imóveis
        success, imoveis = self.run_test(
            "Get Imóveis",
            "GET",
            "imoveis",
            200,
            token=self.admin_token
        )
        
        if not success:
            return False
            
        initial_count = len(imoveis)
        print(f"✅ Found {initial_count} existing imóveis")
        
        # Create new imóvel
        new_imovel = {
            "name": "Apartamento Teste",
            "address": "Rua Teste, 123",
            "city": "São Paulo",
            "price": 650000,
            "property_type": "Apartamento",
            "bedrooms": 3,
            "area": "85m²",
            "description": "Apartamento para teste"
        }
        
        success, created = self.run_test(
            "Create Imóvel",
            "POST",
            "imoveis",
            200,
            data=new_imovel,
            token=self.admin_token
        )
        
        if not success:
            return False
            
        imovel_id = created.get('id')
        print(f"✅ Created imóvel with ID: {imovel_id}")
        
        # Verify imóvel was created
        success, updated_imoveis = self.run_test(
            "Get Imóveis After Create",
            "GET",
            "imoveis",
            200,
            token=self.admin_token
        )
        
        if success and len(updated_imoveis) == initial_count + 1:
            print(f"✅ Imóvel count increased to {len(updated_imoveis)}")
        else:
            print(f"❌ Expected {initial_count + 1} imóveis, got {len(updated_imoveis)}")
            return False
        
        # Delete the test imóvel
        success, _ = self.run_test(
            "Delete Imóvel",
            "DELETE",
            f"imoveis/{imovel_id}",
            200,
            token=self.admin_token
        )
        
        if success:
            print(f"✅ Deleted test imóvel")
        
        return True

    def test_performance_reports(self):
        """Test Performance por Corretor reports"""
        print("\n📊 Testing Performance Reports...")
        
        # Test with admin (should see data)
        success, admin_data = self.run_test(
            "Performance Report (Admin)",
            "GET",
            "reports/performance",
            200,
            token=self.admin_token
        )
        
        if success:
            print(f"✅ Admin sees {len(admin_data)} broker performance records")
            if admin_data:
                first_record = admin_data[0]
                required_fields = ['broker_id', 'name', 'leads', 'visitas', 'fechamentos', 'taxa_conversao', 'tempo_medio']
                missing_fields = [field for field in required_fields if field not in first_record]
                if not missing_fields:
                    print(f"✅ Performance record has all required fields")
                else:
                    print(f"❌ Missing fields in performance record: {missing_fields}")
                    return False
        else:
            return False
        
        # Test with corretor (should see empty or restricted data)
        success, corretor_data = self.run_test(
            "Performance Report (Corretor)",
            "GET",
            "reports/performance",
            200,
            token=self.corretor_token
        )
        
        if success:
            if len(corretor_data) == 0:
                print(f"✅ Corretor correctly sees no performance data (restricted)")
            else:
                print(f"⚠️  Corretor sees {len(corretor_data)} records (may be intended)")
        else:
            return False
            
        return True

    def test_activities_api(self):
        """Test Activities API for NegocioDetalhe page"""
        print("\n📝 Testing Activities API...")
        
        # Get leads first
        success, leads = self.run_test(
            "Get Leads for Activities",
            "GET",
            "leads",
            200,
            token=self.admin_token
        )
        
        if not success or not leads:
            print("❌ No leads found for activities test")
            return False
            
        lead_id = leads[0]['id']
        print(f"✅ Using lead ID: {lead_id}")
        
        # Get activities for lead
        success, activities = self.run_test(
            "Get Activities",
            "GET",
            f"activities/{lead_id}",
            200,
            token=self.admin_token
        )
        
        if success:
            print(f"✅ Found {len(activities)} activities for lead")
        else:
            return False
            
        # Create new activity
        new_activity = {
            "lead_id": lead_id,
            "activity_type": "note",
            "description": "Teste de atividade criada via API"
        }
        
        success, created_activity = self.run_test(
            "Create Activity",
            "POST",
            "activities",
            200,
            data=new_activity,
            token=self.admin_token
        )
        
        if success:
            print(f"✅ Created activity: {created_activity.get('description', '')}")
            return True
        else:
            return False

def main():
    print("🚀 Starting ImobCRM Restructure API Tests...")
    print("=" * 60)
    
    tester = ImobCRMRestructureAPITester()
    
    # Login users
    if not tester.login_users():
        print("❌ Login failed, stopping tests")
        return 1
    
    # Test new/updated endpoints
    imoveis_success = tester.test_imoveis_crud()
    reports_success = tester.test_performance_reports()
    activities_success = tester.test_activities_api()
    
    # Print summary
    print("\n" + "=" * 60)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    print("\n🔍 Feature Validation:")
    print(f"{'✅' if imoveis_success else '❌'} Imóveis CRUD functionality")
    print(f"{'✅' if reports_success else '❌'} Performance Reports")
    print(f"{'✅' if activities_success else '❌'} Activities API")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())