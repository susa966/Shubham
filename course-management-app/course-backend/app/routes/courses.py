from fastapi import APIRouter, HTTPException, Depends, Query
from uuid import uuid4
from typing import Optional, List
from ..database import get_db
from ..models import CourseCreate, CourseUpdate, CourseResponse
from ..auth import get_current_user, require_admin

router = APIRouter(prefix="/api/courses", tags=["courses"])

@router.get("", response_model=dict)
async def get_courses(
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None)
):
    with get_db() as conn:
        cursor = conn.cursor()
        
        query = "SELECT * FROM courses WHERE 1=1"
        params = []
        
        if category:
            query += " AND category = ?"
            params.append(category)
        
        if search:
            query += " AND (title LIKE ? OR description LIKE ?)"
            search_param = f"%{search}%"
            params.extend([search_param, search_param])
        
        query += " ORDER BY created_at DESC"
        
        cursor.execute(query, params)
        rows = cursor.fetchall()
        
        courses = [dict(row) for row in rows]
        
        return {"courses": courses}

@router.get("/categories", response_model=dict)
async def get_categories():
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT DISTINCT category FROM courses WHERE category IS NOT NULL AND category != ''")
        rows = cursor.fetchall()
        
        categories = [row["category"] for row in rows]
        
        return {"categories": categories}

@router.get("/{course_id}", response_model=dict)
async def get_course(course_id: str):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM courses WHERE id = ?", (course_id,))
        row = cursor.fetchone()
        
        if not row:
            raise HTTPException(status_code=404, detail="Course not found")
        
        return {"course": dict(row)}

@router.post("", response_model=dict)
async def create_course(course_data: CourseCreate, admin: dict = Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        
        course_id = str(uuid4())
        
        cursor.execute(
            """INSERT INTO courses (id, title, description, image_url, price, category) 
               VALUES (?, ?, ?, ?, ?, ?)""",
            (course_id, course_data.title, course_data.description, 
             course_data.image_url, course_data.price, course_data.category)
        )
        conn.commit()
        
        cursor.execute("SELECT * FROM courses WHERE id = ?", (course_id,))
        row = cursor.fetchone()
        
        return {"course": dict(row)}

@router.put("/{course_id}", response_model=dict)
async def update_course(course_id: str, course_data: CourseUpdate, admin: dict = Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM courses WHERE id = ?", (course_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Course not found")
        
        updates = []
        params = []
        
        if course_data.title is not None:
            updates.append("title = ?")
            params.append(course_data.title)
        if course_data.description is not None:
            updates.append("description = ?")
            params.append(course_data.description)
        if course_data.image_url is not None:
            updates.append("image_url = ?")
            params.append(course_data.image_url)
        if course_data.price is not None:
            updates.append("price = ?")
            params.append(course_data.price)
        if course_data.category is not None:
            updates.append("category = ?")
            params.append(course_data.category)
        
        if updates:
            updates.append("updated_at = CURRENT_TIMESTAMP")
            query = f"UPDATE courses SET {', '.join(updates)} WHERE id = ?"
            params.append(course_id)
            cursor.execute(query, params)
            conn.commit()
        
        cursor.execute("SELECT * FROM courses WHERE id = ?", (course_id,))
        row = cursor.fetchone()
        
        return {"course": dict(row)}

@router.delete("/{course_id}", response_model=dict)
async def delete_course(course_id: str, admin: dict = Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM courses WHERE id = ?", (course_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Course not found")
        
        cursor.execute("DELETE FROM enrollments WHERE course_id = ?", (course_id,))
        cursor.execute("DELETE FROM courses WHERE id = ?", (course_id,))
        conn.commit()
        
        return {"message": "Course deleted successfully"}
