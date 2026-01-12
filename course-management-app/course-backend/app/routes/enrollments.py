from fastapi import APIRouter, HTTPException, Depends
from uuid import uuid4
from ..database import get_db
from ..models import EnrollmentResponse, AdminEnrollmentResponse, EnrolledCourseResponse, StatusUpdate
from ..auth import get_current_user, require_admin

router = APIRouter(prefix="/api/enrollments", tags=["enrollments"])

@router.get("/my-courses", response_model=dict)
async def get_my_courses(current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT e.id, e.course_id, e.payment_status, e.purchased_at,
                   c.title, c.description, c.image_url, c.price, c.category
            FROM enrollments e
            JOIN courses c ON e.course_id = c.id
            WHERE e.user_id = ?
            ORDER BY e.purchased_at DESC
        """, (current_user["userId"],))
        
        rows = cursor.fetchall()
        courses = [dict(row) for row in rows]
        
        return {"courses": courses}

@router.get("/check/{course_id}", response_model=dict)
async def check_enrollment(course_id: str, current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute(
            "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?",
            (current_user["userId"], course_id)
        )
        row = cursor.fetchone()
        
        return {"enrolled": row is not None, "enrollment": dict(row) if row else None}

@router.post("/purchase/{course_id}", response_model=dict)
async def purchase_course(course_id: str, current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM courses WHERE id = ?", (course_id,))
        course = cursor.fetchone()
        
        if not course:
            raise HTTPException(status_code=404, detail="Course not found")
        
        cursor.execute(
            "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?",
            (current_user["userId"], course_id)
        )
        if cursor.fetchone():
            raise HTTPException(status_code=400, detail="Already enrolled in this course")
        
        enrollment_id = str(uuid4())
        
        cursor.execute(
            """INSERT INTO enrollments (id, user_id, course_id, payment_status) 
               VALUES (?, ?, ?, ?)""",
            (enrollment_id, current_user["userId"], course_id, "paid")
        )
        conn.commit()
        
        cursor.execute("SELECT * FROM enrollments WHERE id = ?", (enrollment_id,))
        row = cursor.fetchone()
        
        return {"enrollment": dict(row), "message": "Course purchased successfully"}

@router.get("/admin/all", response_model=dict)
async def get_all_enrollments(admin: dict = Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT e.id, e.user_id, e.course_id, e.payment_status, e.purchased_at,
                   u.name as student_name, u.email as student_email,
                   c.title as course_title, c.price as course_price
            FROM enrollments e
            JOIN users u ON e.user_id = u.id
            JOIN courses c ON e.course_id = c.id
            ORDER BY e.purchased_at DESC
        """)
        
        rows = cursor.fetchall()
        enrollments = [dict(row) for row in rows]
        
        return {"enrollments": enrollments}

@router.put("/admin/{enrollment_id}/status", response_model=dict)
async def update_enrollment_status(
    enrollment_id: str, 
    status_data: StatusUpdate,
    admin: dict = Depends(require_admin)
):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM enrollments WHERE id = ?", (enrollment_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Enrollment not found")
        
        cursor.execute(
            "UPDATE enrollments SET payment_status = ? WHERE id = ?",
            (status_data.status, enrollment_id)
        )
        conn.commit()
        
        cursor.execute("SELECT * FROM enrollments WHERE id = ?", (enrollment_id,))
        row = cursor.fetchone()
        
        return {"enrollment": dict(row), "message": "Status updated successfully"}
