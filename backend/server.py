from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'car-rental-secret-key-2024')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="Velocity Car Rental API")

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["Authentication"])
cars_router = APIRouter(prefix="/cars", tags=["Cars"])
bookings_router = APIRouter(prefix="/bookings", tags=["Bookings"])
users_router = APIRouter(prefix="/users", tags=["Users"])
admin_router = APIRouter(prefix="/admin", tags=["Admin"])

security = HTTPBearer()

# ============== MODELS ==============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    phone: Optional[str] = None
    role: str = "user"
    license_image: Optional[str] = None
    created_at: str

class CarCreate(BaseModel):
    name: str
    brand: str
    model: str
    year: int
    car_type: str  # SUV, Sedan, Hatchback, Luxury, Sports
    fuel_type: str  # Petrol, Diesel, Electric, Hybrid
    transmission: str  # Manual, Automatic
    seats: int
    price_per_day: float
    location: str
    image_url: str
    features: List[str] = []
    available: bool = True

class CarResponse(BaseModel):
    id: str
    name: str
    brand: str
    model: str
    year: int
    car_type: str
    fuel_type: str
    transmission: str
    seats: int
    price_per_day: float
    location: str
    image_url: str
    features: List[str]
    available: bool
    created_at: str

class BookingCreate(BaseModel):
    car_id: str
    start_date: str
    end_date: str
    pickup_location: str
    dropoff_location: str
    payment_method: str = "cash"  # cash, card, upi

class BookingResponse(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_email: str
    car_id: str
    car_name: str
    car_image: str
    start_date: str
    end_date: str
    pickup_location: str
    dropoff_location: str
    total_days: int
    total_amount: float
    payment_method: str
    payment_status: str  # pending, paid, refunded
    booking_status: str  # pending, approved, rejected, completed, cancelled
    created_at: str

class UpdateBookingStatus(BaseModel):
    status: str  # approved, rejected, completed, cancelled

class UpdatePaymentStatus(BaseModel):
    status: str  # paid, refunded

# ============== AUTH HELPERS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    user = await get_current_user(credentials)
    if user.get('role') != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ============== AUTH ROUTES ==============

@auth_router.post("/register")
async def register(user: UserCreate):
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_doc = {
        "id": str(uuid.uuid4()),
        "email": user.email,
        "password": hash_password(user.password),
        "name": user.name,
        "phone": user.phone,
        "role": "user",
        "license_image": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_doc['id'], user_doc['role'])
    return {
        "token": token,
        "user": {
            "id": user_doc['id'],
            "email": user_doc['email'],
            "name": user_doc['name'],
            "phone": user_doc['phone'],
            "role": user_doc['role']
        }
    }

@auth_router.post("/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'], user['role'])
    return {
        "token": token,
        "user": {
            "id": user['id'],
            "email": user['email'],
            "name": user['name'],
            "phone": user.get('phone'),
            "role": user['role']
        }
    }

@auth_router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "id": user['id'],
        "email": user['email'],
        "name": user['name'],
        "phone": user.get('phone'),
        "role": user['role'],
        "license_image": user.get('license_image')
    }

@auth_router.post("/upload-license")
async def upload_license(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    contents = await file.read()
    base64_image = base64.b64encode(contents).decode('utf-8')
    license_data = f"data:{file.content_type};base64,{base64_image}"
    
    await db.users.update_one(
        {"id": user['id']},
        {"$set": {"license_image": license_data}}
    )
    return {"message": "License uploaded successfully", "license_image": license_data}

# ============== CARS ROUTES ==============

@cars_router.get("", response_model=List[CarResponse])
async def get_cars(
    car_type: Optional[str] = None,
    fuel_type: Optional[str] = None,
    location: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    available: Optional[bool] = None,
    search: Optional[str] = None
):
    query = {}
    
    if car_type:
        query['car_type'] = car_type
    if fuel_type:
        query['fuel_type'] = fuel_type
    if location:
        query['location'] = {"$regex": location, "$options": "i"}
    if min_price is not None:
        query['price_per_day'] = {"$gte": min_price}
    if max_price is not None:
        query.setdefault('price_per_day', {})['$lte'] = max_price
    if available is not None:
        query['available'] = available
    if search:
        query['$or'] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"brand": {"$regex": search, "$options": "i"}},
            {"model": {"$regex": search, "$options": "i"}}
        ]
    
    cars = await db.cars.find(query, {"_id": 0}).to_list(100)
    return cars

@cars_router.get("/{car_id}", response_model=CarResponse)
async def get_car(car_id: str):
    car = await db.cars.find_one({"id": car_id}, {"_id": 0})
    if not car:
        raise HTTPException(status_code=404, detail="Car not found")
    return car

@cars_router.post("", response_model=CarResponse)
async def create_car(car: CarCreate, admin: dict = Depends(get_admin_user)):
    car_doc = {
        "id": str(uuid.uuid4()),
        **car.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.cars.insert_one(car_doc)
    del car_doc['_id']
    return car_doc

@cars_router.put("/{car_id}", response_model=CarResponse)
async def update_car(car_id: str, car: CarCreate, admin: dict = Depends(get_admin_user)):
    result = await db.cars.update_one(
        {"id": car_id},
        {"$set": car.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Car not found")
    
    updated_car = await db.cars.find_one({"id": car_id}, {"_id": 0})
    return updated_car

@cars_router.delete("/{car_id}")
async def delete_car(car_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.cars.delete_one({"id": car_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Car not found")
    return {"message": "Car deleted successfully"}

# ============== BOOKINGS ROUTES ==============

@bookings_router.post("", response_model=BookingResponse)
async def create_booking(booking: BookingCreate, user: dict = Depends(get_current_user)):
    car = await db.cars.find_one({"id": booking.car_id}, {"_id": 0})
    if not car:
        raise HTTPException(status_code=404, detail="Car not found")
    
    if not car.get('available', True):
        raise HTTPException(status_code=400, detail="Car is not available")
    
    # Calculate days and total
    start = datetime.fromisoformat(booking.start_date.replace('Z', '+00:00'))
    end = datetime.fromisoformat(booking.end_date.replace('Z', '+00:00'))
    total_days = max(1, (end - start).days)
    total_amount = total_days * car['price_per_day']
    
    booking_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user['id'],
        "user_name": user['name'],
        "user_email": user['email'],
        "car_id": car['id'],
        "car_name": f"{car['brand']} {car['model']}",
        "car_image": car['image_url'],
        "start_date": booking.start_date,
        "end_date": booking.end_date,
        "pickup_location": booking.pickup_location,
        "dropoff_location": booking.dropoff_location,
        "total_days": total_days,
        "total_amount": total_amount,
        "payment_method": booking.payment_method,
        "payment_status": "pending",
        "booking_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.bookings.insert_one(booking_doc)
    del booking_doc['_id']
    return booking_doc

@bookings_router.get("", response_model=List[BookingResponse])
async def get_my_bookings(user: dict = Depends(get_current_user)):
    bookings = await db.bookings.find(
        {"user_id": user['id']},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return bookings

@bookings_router.get("/{booking_id}", response_model=BookingResponse)
async def get_booking(booking_id: str, user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking['user_id'] != user['id'] and user.get('role') != 'admin':
        raise HTTPException(status_code=403, detail="Access denied")
    
    return booking

@bookings_router.patch("/{booking_id}/cancel")
async def cancel_booking(booking_id: str, user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking['user_id'] != user['id']:
        raise HTTPException(status_code=403, detail="Access denied")
    
    if booking['booking_status'] not in ['pending', 'approved']:
        raise HTTPException(status_code=400, detail="Cannot cancel this booking")
    
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"booking_status": "cancelled"}}
    )
    return {"message": "Booking cancelled successfully"}

# ============== ADMIN ROUTES ==============

@admin_router.get("/bookings", response_model=List[BookingResponse])
async def get_all_bookings(
    status: Optional[str] = None,
    admin: dict = Depends(get_admin_user)
):
    query = {}
    if status:
        query['booking_status'] = status
    
    bookings = await db.bookings.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return bookings

@admin_router.patch("/bookings/{booking_id}/status")
async def update_booking_status(
    booking_id: str,
    update: UpdateBookingStatus,
    admin: dict = Depends(get_admin_user)
):
    result = await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"booking_status": update.status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    return {"message": f"Booking status updated to {update.status}"}

@admin_router.patch("/bookings/{booking_id}/payment")
async def update_payment_status(
    booking_id: str,
    update: UpdatePaymentStatus,
    admin: dict = Depends(get_admin_user)
):
    result = await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"payment_status": update.status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    return {"message": f"Payment status updated to {update.status}"}

@admin_router.get("/users")
async def get_all_users(admin: dict = Depends(get_admin_user)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

@admin_router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(get_admin_user)):
    if user_id == admin['id']:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}

@admin_router.get("/stats")
async def get_dashboard_stats(admin: dict = Depends(get_admin_user)):
    total_cars = await db.cars.count_documents({})
    available_cars = await db.cars.count_documents({"available": True})
    total_bookings = await db.bookings.count_documents({})
    pending_bookings = await db.bookings.count_documents({"booking_status": "pending"})
    approved_bookings = await db.bookings.count_documents({"booking_status": "approved"})
    completed_bookings = await db.bookings.count_documents({"booking_status": "completed"})
    total_users = await db.users.count_documents({"role": "user"})
    
    # Revenue calculation
    pipeline = [
        {"$match": {"payment_status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$total_amount"}}}
    ]
    revenue_result = await db.bookings.aggregate(pipeline).to_list(1)
    total_revenue = revenue_result[0]['total'] if revenue_result else 0
    
    return {
        "total_cars": total_cars,
        "available_cars": available_cars,
        "total_bookings": total_bookings,
        "pending_bookings": pending_bookings,
        "approved_bookings": approved_bookings,
        "completed_bookings": completed_bookings,
        "total_users": total_users,
        "total_revenue": total_revenue
    }

@admin_router.get("/reports")
async def get_reports(
    period: str = "month",
    admin: dict = Depends(get_admin_user)
):
    now = datetime.now(timezone.utc)
    
    if period == "day":
        start_date = now - timedelta(days=1)
    elif period == "week":
        start_date = now - timedelta(weeks=1)
    elif period == "month":
        start_date = now - timedelta(days=30)
    else:
        start_date = now - timedelta(days=365)
    
    # Get bookings in period
    bookings = await db.bookings.find({
        "created_at": {"$gte": start_date.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    total_bookings = len(bookings)
    total_revenue = sum(b['total_amount'] for b in bookings if b.get('payment_status') == 'paid')
    
    # Group by car type
    car_type_stats = {}
    for booking in bookings:
        car = await db.cars.find_one({"id": booking['car_id']}, {"_id": 0})
        if car:
            car_type = car.get('car_type', 'Unknown')
            car_type_stats[car_type] = car_type_stats.get(car_type, 0) + 1
    
    return {
        "period": period,
        "total_bookings": total_bookings,
        "total_revenue": total_revenue,
        "car_type_breakdown": car_type_stats,
        "bookings": bookings[:10]
    }

# ============== SEED DATA ==============

@api_router.post("/seed")
async def seed_database():
    # Check if already seeded
    car_count = await db.cars.count_documents({})
    if car_count > 0:
        return {"message": "Database already seeded"}
    
    # Create admin user
    admin_exists = await db.users.find_one({"email": "admin@velocity.com"})
    if not admin_exists:
        admin_doc = {
            "id": str(uuid.uuid4()),
            "email": "admin@velocity.com",
            "password": hash_password("admin123"),
            "name": "Admin User",
            "phone": "+1234567890",
            "role": "admin",
            "license_image": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_doc)
    
    # Seed cars
    cars = [
        {
            "id": str(uuid.uuid4()),
            "name": "BMW X5",
            "brand": "BMW",
            "model": "X5 xDrive40i",
            "year": 2024,
            "car_type": "SUV",
            "fuel_type": "Petrol",
            "transmission": "Automatic",
            "seats": 5,
            "price_per_day": 150,
            "location": "New York",
            "image_url": "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800",
            "features": ["GPS Navigation", "Leather Seats", "Sunroof", "Bluetooth"],
            "available": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Mercedes C-Class",
            "brand": "Mercedes-Benz",
            "model": "C300",
            "year": 2024,
            "car_type": "Sedan",
            "fuel_type": "Petrol",
            "transmission": "Automatic",
            "seats": 5,
            "price_per_day": 120,
            "location": "Los Angeles",
            "image_url": "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800",
            "features": ["GPS Navigation", "Leather Seats", "Premium Audio", "Heated Seats"],
            "available": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Tesla Model 3",
            "brand": "Tesla",
            "model": "Model 3 Long Range",
            "year": 2024,
            "car_type": "Sedan",
            "fuel_type": "Electric",
            "transmission": "Automatic",
            "seats": 5,
            "price_per_day": 130,
            "location": "San Francisco",
            "image_url": "https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800",
            "features": ["Autopilot", "Premium Audio", "Glass Roof", "Fast Charging"],
            "available": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Audi Q7",
            "brand": "Audi",
            "model": "Q7 Premium Plus",
            "year": 2023,
            "car_type": "SUV",
            "fuel_type": "Diesel",
            "transmission": "Automatic",
            "seats": 7,
            "price_per_day": 180,
            "location": "Chicago",
            "image_url": "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800",
            "features": ["Virtual Cockpit", "Matrix LED", "Air Suspension", "Panoramic Roof"],
            "available": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Toyota Camry",
            "brand": "Toyota",
            "model": "Camry XLE",
            "year": 2024,
            "car_type": "Sedan",
            "fuel_type": "Hybrid",
            "transmission": "Automatic",
            "seats": 5,
            "price_per_day": 75,
            "location": "Miami",
            "image_url": "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800",
            "features": ["Toyota Safety Sense", "Apple CarPlay", "Wireless Charging", "JBL Audio"],
            "available": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Porsche 911",
            "brand": "Porsche",
            "model": "911 Carrera",
            "year": 2024,
            "car_type": "Sports",
            "fuel_type": "Petrol",
            "transmission": "Automatic",
            "seats": 4,
            "price_per_day": 350,
            "location": "Las Vegas",
            "image_url": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800",
            "features": ["Sport Chrono", "PASM", "Bose Surround", "Sport Exhaust"],
            "available": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Honda Civic",
            "brand": "Honda",
            "model": "Civic Touring",
            "year": 2024,
            "car_type": "Hatchback",
            "fuel_type": "Petrol",
            "transmission": "Automatic",
            "seats": 5,
            "price_per_day": 55,
            "location": "Seattle",
            "image_url": "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800",
            "features": ["Honda Sensing", "Wireless CarPlay", "Bose Audio", "Moonroof"],
            "available": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Range Rover Sport",
            "brand": "Land Rover",
            "model": "Sport P400",
            "year": 2024,
            "car_type": "Luxury",
            "fuel_type": "Petrol",
            "transmission": "Automatic",
            "seats": 5,
            "price_per_day": 280,
            "location": "Boston",
            "image_url": "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=800",
            "features": ["Terrain Response", "Meridian Audio", "Pixel LED", "Air Suspension"],
            "available": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.cars.insert_many(cars)
    return {"message": "Database seeded successfully", "cars_added": len(cars)}

# Include routers
api_router.include_router(auth_router)
api_router.include_router(cars_router)
api_router.include_router(bookings_router)
api_router.include_router(users_router)
api_router.include_router(admin_router)

@api_router.get("/")
async def root():
    return {"message": "Velocity Car Rental API", "version": "1.0.0"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
