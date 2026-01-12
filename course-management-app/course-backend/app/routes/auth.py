from fastapi import APIRouter, HTTPException, Depends
from uuid import uuid4
from ..database import get_db
from ..models import UserRegister, UserLogin, UserResponse, TokenResponse
from ..auth import hash_password, verify_password, create_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM users WHERE email = ?", (user_data.email,))
        if cursor.fetchone():
            raise HTTPException(status_code=400, detail="Email already registered")
        
        user_id = str(uuid4())
        hashed_password = hash_password(user_data.password)
        
        cursor.execute(
            "INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)",
            (user_id, user_data.email, hashed_password, user_data.name, user_data.role)
        )
        conn.commit()
        
        token = create_token(user_id, user_data.role)
        
        return TokenResponse(
            token=token,
            user=UserResponse(
                id=user_id,
                email=user_data.email,
                name=user_data.name,
                role=user_data.role
            )
        )

@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM users WHERE email = ?", (credentials.email,))
        row = cursor.fetchone()
        
        if not row:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        user = dict(row)
        
        if not verify_password(credentials.password, user["password"]):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        token = create_token(user["id"], user["role"])
        
        return TokenResponse(
            token=token,
            user=UserResponse(
                id=user["id"],
                email=user["email"],
                name=user["name"],
                role=user["role"],
                created_at=user.get("created_at")
            )
        )

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM users WHERE id = ?", (current_user["userId"],))
        row = cursor.fetchone()
        
        if not row:
            raise HTTPException(status_code=404, detail="User not found")
        
        user = dict(row)
        
        return UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            role=user["role"],
            created_at=user.get("created_at")
        )
