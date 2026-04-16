import requests
import sys
from datetime import datetime

class GamificationTester:
    def __init__(self, base_url="https://corretor-hub-4.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.test_lead_id = None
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

    def login_admin(self):
        """Login as admin"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "adm@gmail.com", "password": "adm1234"}
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            return True
        return False

    def create_test_lead(self):
        """Create a test lead for gamification testing"""
        success, response = self.run_test(
            "Create Test Lead",
            "POST",
            "leads",
            200,
            data={
                "name": "Test Gamification Client",
                "phone": "(11) 99999-9999",
                "email": "test@gamification.com",
                "status": "novo-lead",
                "origin": "whatsapp",
                "property_interest": "Test Property",
                "priority": "high"
            },
            token=self.admin_token
        )
        if success and 'id' in response:
            self.test_lead_id = response['id']
            print(f"✅ Test lead created with ID: {self.test_lead_id}")
            return True
        return False

    def test_whatsapp_contact(self):
        """Test WhatsApp contact gamification step"""
        success, response = self.run_test(
            "WhatsApp Contact Update",
            "PUT",
            f"leads/{self.test_lead_id}",
            200,
            data={
                "whatsapp_contacted": True,
                "status": "atendimento"
            },
            token=self.admin_token
        )
        if success:
            print("✅ WhatsApp contact step completed")
            return True
        return False

    def test_visit_scheduling(self):
        """Test visit scheduling gamification step"""
        success, response = self.run_test(
            "Visit Scheduling Update",
            "PUT",
            f"leads/{self.test_lead_id}",
            200,
            data={
                "visit_scheduled": True,
                "visit_date": datetime.now().isoformat(),
                "status": "visita"
            },
            token=self.admin_token
        )
        if success:
            print("✅ Visit scheduling step completed")
            return True
        return False

    def test_proposal_submission(self):
        """Test proposal submission gamification step"""
        success, response = self.run_test(
            "Proposal Submission Update",
            "PUT",
            f"leads/{self.test_lead_id}",
            200,
            data={
                "proposal_data": {
                    "date": "2024-04-15",
                    "payment_date": "2024-05-01",
                    "entry_value": "50000",
                    "type": "financiado"
                },
                "status": "proposta"
            },
            token=self.admin_token
        )
        if success:
            print("✅ Proposal submission step completed")
            return True
        return False

    def test_closing_deal(self):
        """Test closing deal gamification step"""
        success, response = self.run_test(
            "Closing Deal Update",
            "PUT",
            f"leads/{self.test_lead_id}",
            200,
            data={
                "closing_data": {
                    "property_name": "Test Empreendimento",
                    "signature_date": "2024-04-20",
                    "vgv": "500000",
                    "commission_rate": "3.0",
                    "commission_receive_date": "2024-05-20",
                    "region": "Zona Sul",
                    "developer": "Test Developer"
                },
                "status": "fechado"
            },
            token=self.admin_token
        )
        if success:
            print("✅ Closing deal step completed")
            return True
        return False

    def test_create_sale_record(self):
        """Test creating sale record after closing"""
        success, response = self.run_test(
            "Create Sale Record",
            "POST",
            "sales",
            200,
            data={
                "lead_id": self.test_lead_id,
                "property_name": "Test Empreendimento",
                "vgv": 500000,
                "commission_rate": 3.0,
                "region": "Zona Sul",
                "developer": "Test Developer",
                "client_name": "Test Gamification Client",
                "broker_name": "Admin Test",
                "signature_date": "2024-04-20",
                "commission_receive_date": "2024-05-20"
            },
            token=self.admin_token
        )
        if success:
            print("✅ Sale record created successfully")
            return True
        return False

    def test_activity_creation(self):
        """Test activity creation for gamification steps"""
        activities = [
            {"activity_type": "whatsapp", "description": "Contato via WhatsApp realizado"},
            {"activity_type": "visit", "description": "Visita agendada"},
            {"activity_type": "proposal", "description": "Proposta enviada: R$ 50.000 (financiado)"},
            {"activity_type": "closing", "description": "Venda fechada! VGV: R$ 500.000"}
        ]
        
        for activity in activities:
            success, response = self.run_test(
                f"Create Activity - {activity['activity_type']}",
                "POST",
                "activities",
                200,
                data={
                    "lead_id": self.test_lead_id,
                    "activity_type": activity["activity_type"],
                    "description": activity["description"]
                },
                token=self.admin_token
            )
            if not success:
                return False
        
        print("✅ All gamification activities created successfully")
        return True

    def verify_lead_progression(self):
        """Verify the lead has all gamification flags set"""
        success, response = self.run_test(
            "Verify Lead Progression",
            "GET",
            f"leads/{self.test_lead_id}",
            200,
            token=self.admin_token
        )
        if success:
            lead = response
            checks = [
                ("whatsapp_contacted", lead.get("whatsapp_contacted", False)),
                ("visit_scheduled", lead.get("visit_scheduled", False)),
                ("proposal_data", bool(lead.get("proposal_data"))),
                ("closing_data", bool(lead.get("closing_data"))),
                ("status", lead.get("status") == "fechado")
            ]
            
            all_passed = True
            for check_name, check_result in checks:
                if check_result:
                    print(f"✅ {check_name}: {check_result}")
                else:
                    print(f"❌ {check_name}: {check_result}")
                    all_passed = False
            
            return all_passed
        return False

def main():
    print("🎮 Starting Gamification System Tests...")
    print("=" * 50)
    
    tester = GamificationTester()
    
    # Login
    if not tester.login_admin():
        print("❌ Admin login failed, stopping tests")
        return 1
    
    # Create test lead
    if not tester.create_test_lead():
        print("❌ Failed to create test lead, stopping tests")
        return 1
    
    # Test gamification progression
    print("\n🎯 Testing Gamification Progression...")
    
    # Step 1: WhatsApp Contact
    if not tester.test_whatsapp_contact():
        print("❌ WhatsApp contact step failed")
        return 1
    
    # Step 2: Visit Scheduling
    if not tester.test_visit_scheduling():
        print("❌ Visit scheduling step failed")
        return 1
    
    # Step 3: Proposal Submission
    if not tester.test_proposal_submission():
        print("❌ Proposal submission step failed")
        return 1
    
    # Step 4: Closing Deal
    if not tester.test_closing_deal():
        print("❌ Closing deal step failed")
        return 1
    
    # Step 5: Create Sale Record
    if not tester.test_create_sale_record():
        print("❌ Sale record creation failed")
        return 1
    
    # Step 6: Create Activities
    if not tester.test_activity_creation():
        print("❌ Activity creation failed")
        return 1
    
    # Verify progression
    print("\n🔍 Verifying Lead Progression...")
    if not tester.verify_lead_progression():
        print("❌ Lead progression verification failed")
        return 1
    
    # Print summary
    print("\n" + "=" * 50)
    print(f"🎮 Gamification Tests: {tester.tests_passed}/{tester.tests_run} passed")
    print("✅ All gamification features working correctly!")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())