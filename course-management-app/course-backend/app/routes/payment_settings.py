from fastapi import APIRouter, HTTPException, Depends
from ..database import get_db
from ..models import PaymentSettingsResponse, PaymentSettingsUpdate
from ..auth import require_admin

router = APIRouter(prefix="/api/payment-settings", tags=["payment-settings"])

@router.get("", response_model=dict)
async def get_payment_settings():
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM payment_settings WHERE id = 'default'")
        row = cursor.fetchone()
        
        if not row:
            return {"settings": {"id": "default", "content": "", "updated_at": None}}
        
        return {"settings": dict(row)}

@router.put("", response_model=dict)
async def update_payment_settings(
    settings_data: PaymentSettingsUpdate,
    admin: dict = Depends(require_admin)
):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute(
            """INSERT INTO payment_settings (id, content, updated_at) 
               VALUES ('default', ?, CURRENT_TIMESTAMP)
               ON CONFLICT(id) DO UPDATE SET content = ?, updated_at = CURRENT_TIMESTAMP""",
            (settings_data.content, settings_data.content)
        )
        conn.commit()
        
        cursor.execute("SELECT * FROM payment_settings WHERE id = 'default'")
        row = cursor.fetchone()
        
        return {"settings": dict(row), "message": "Payment settings updated successfully"}
