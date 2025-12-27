import requests
import sys
import json
from datetime import datetime, timedelta

class CarRentalAPITester:
    def __init__(self, base_url="https://carrentalpro-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None
        self.admin_id = None
        self.car_id = None
        self.booking_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_seed_database(self):
        """Test database seeding"""
        success, response = self.run_test(
            "Seed Database",
            "POST",
            "seed",
            200
        )
        return success

    def test_user_registration(self):
        """Test user registration"""
        test_user_data = {
            "name": "Test User",
            "email": f"testuser_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "testpass123",
            "phone": "+1234567890"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_admin_login(self):
        """Test admin login"""
        admin_credentials = {
            "email": "admin@velocity.com",
            "password": "admin123"
        }
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=admin_credentials
        )
        
        if success and 'token' in response:
            self.admin_token = response['token']
            self.admin_id = response['user']['id']
            return True
        return False

    def test_get_user_profile(self):
        """Test getting user profile"""
        if not self.token:
            return False
            
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "auth/me",
            200,
            headers={'Authorization': f'Bearer {self.token}'}
        )
        return success

    def test_get_cars(self):
        """Test getting cars list"""
        success, response = self.run_test(
            "Get Cars List",
            "GET",
            "cars",
            200
        )
        
        if success and len(response) > 0:
            self.car_id = response[0]['id']
            print(f"   Found {len(response)} cars")
            return True
        return False

    def test_get_car_details(self):
        """Test getting specific car details"""
        if not self.car_id:
            return False
            
        success, response = self.run_test(
            "Get Car Details",
            "GET",
            f"cars/{self.car_id}",
            200
        )
        return success

    def test_search_cars(self):
        """Test car search with filters"""
        success, response = self.run_test(
            "Search Cars with Filters",
            "GET",
            "cars?car_type=SUV&location=New York",
            200
        )
        return success

    def test_create_booking(self):
        """Test creating a booking"""
        if not self.token or not self.car_id:
            return False
            
        booking_data = {
            "car_id": self.car_id,
            "start_date": (datetime.now() + timedelta(days=1)).isoformat(),
            "end_date": (datetime.now() + timedelta(days=3)).isoformat(),
            "pickup_location": "New York",
            "dropoff_location": "New York",
            "payment_method": "cash"
        }
        
        success, response = self.run_test(
            "Create Booking",
            "POST",
            "bookings",
            200,
            data=booking_data,
            headers={'Authorization': f'Bearer {self.token}'}
        )
        
        if success and 'id' in response:
            self.booking_id = response['id']
            return True
        return False

    def test_get_user_bookings(self):
        """Test getting user's bookings"""
        if not self.token:
            return False
            
        success, response = self.run_test(
            "Get User Bookings",
            "GET",
            "bookings",
            200,
            headers={'Authorization': f'Bearer {self.token}'}
        )
        return success

    def test_admin_get_stats(self):
        """Test admin dashboard stats"""
        if not self.admin_token:
            return False
            
        success, response = self.run_test(
            "Admin Get Stats",
            "GET",
            "admin/stats",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def test_admin_get_all_bookings(self):
        """Test admin getting all bookings"""
        if not self.admin_token:
            return False
            
        success, response = self.run_test(
            "Admin Get All Bookings",
            "GET",
            "admin/bookings",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def test_admin_update_booking_status(self):
        """Test admin updating booking status"""
        if not self.admin_token or not self.booking_id:
            return False
            
        success, response = self.run_test(
            "Admin Update Booking Status",
            "PATCH",
            f"admin/bookings/{self.booking_id}/status",
            200,
            data={"status": "approved"},
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def test_admin_get_users(self):
        """Test admin getting all users"""
        if not self.admin_token:
            return False
            
        success, response = self.run_test(
            "Admin Get All Users",
            "GET",
            "admin/users",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def test_admin_get_reports(self):
        """Test admin getting reports"""
        if not self.admin_token:
            return False
            
        success, response = self.run_test(
            "Admin Get Reports",
            "GET",
            "admin/reports?period=month",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def test_cancel_booking(self):
        """Test canceling a booking"""
        if not self.token or not self.booking_id:
            return False
            
        success, response = self.run_test(
            "Cancel Booking",
            "PATCH",
            f"bookings/{self.booking_id}/cancel",
            200,
            headers={'Authorization': f'Bearer {self.token}'}
        )
        return success

    def test_admin_create_car(self):
        """Test admin creating a new car"""
        if not self.admin_token:
            return False
            
        car_data = {
            "name": "Test Car",
            "brand": "Test Brand",
            "model": "Test Model",
            "year": 2024,
            "car_type": "Sedan",
            "fuel_type": "Petrol",
            "transmission": "Automatic",
            "seats": 5,
            "price_per_day": 100.0,
            "location": "New York",
            "image_url": "https://example.com/test-car.jpg",
            "features": ["Test Feature"],
            "available": True
        }
        
        success, response = self.run_test(
            "Admin Create Car",
            "POST",
            "cars",
            200,
            data=car_data,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

def main():
    print("🚗 Starting Car Rental API Tests...")
    tester = CarRentalAPITester()
    
    # Test sequence
    tests = [
        ("Seed Database", tester.test_seed_database),
        ("User Registration", tester.test_user_registration),
        ("Admin Login", tester.test_admin_login),
        ("Get User Profile", tester.test_get_user_profile),
        ("Get Cars List", tester.test_get_cars),
        ("Get Car Details", tester.test_get_car_details),
        ("Search Cars", tester.test_search_cars),
        ("Create Booking", tester.test_create_booking),
        ("Get User Bookings", tester.test_get_user_bookings),
        ("Admin Get Stats", tester.test_admin_get_stats),
        ("Admin Get All Bookings", tester.test_admin_get_all_bookings),
        ("Admin Update Booking Status", tester.test_admin_update_booking_status),
        ("Admin Get Users", tester.test_admin_get_users),
        ("Admin Get Reports", tester.test_admin_get_reports),
        ("Cancel Booking", tester.test_cancel_booking),
        ("Admin Create Car", tester.test_admin_create_car),
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print results
    print(f"\n📊 Test Results:")
    print(f"   Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"   Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed tests:")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print(f"\n✅ All tests passed!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())