from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class UserRegister(BaseModel):
    email: str
    password: str
    name: str
    role: str = "student"

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    created_at: Optional[str] = None

class TokenResponse(BaseModel):
    token: str
    user: UserResponse

class CourseCreate(BaseModel):
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    price: float
    category: Optional[str] = None

class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None

class CourseResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    price: float
    category: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class EnrollmentResponse(BaseModel):
    id: str
    user_id: str
    course_id: str
    payment_status: str
    purchased_at: Optional[str] = None

class AdminEnrollmentResponse(BaseModel):
    id: str
    user_id: str
    course_id: str
    payment_status: str
    purchased_at: Optional[str] = None
    student_name: str
    student_email: str
    course_title: str
    course_price: float

class EnrolledCourseResponse(BaseModel):
    id: str
    course_id: str
    payment_status: str
    purchased_at: Optional[str] = None
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    price: float
    category: Optional[str] = None

class PaymentSettingsResponse(BaseModel):
    id: str
    content: str
    updated_at: Optional[str] = None

class PaymentSettingsUpdate(BaseModel):
    content: str

class StatusUpdate(BaseModel):
    status: str
