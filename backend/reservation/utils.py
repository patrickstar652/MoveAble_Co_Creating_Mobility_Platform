from .models import SystemErrorLog, Users
import traceback

def log_system_error(exception, path, user=None):
    """
    將系統錯誤記錄到系統中，並提供中文描述。
    """
    error_type = type(exception).__name__
    error_message = str(exception)
    
    # 錯誤翻譯對照表
    error_map = {
        'ValidationError': '資料驗證失敗，請檢查輸入格式。',
        'DoesNotExist': '找不到要求的資料。',
        'IntegrityError': '資料庫衝突或重複鍵值。',
        'PermissionDenied': '權限不足，無法執行此操作。',
        'AuthenticationFailed': '身分驗證失敗，請重新登入。',
        'ValueError': '數值錯誤或格式不正確。',
        'KeyError': '遺漏必要的參數。',
        'AttributeError': '程式存取了不存在的屬性。',
        'NotImplementedError': '此功能尚未實作。',
        'ConnectionError': '系統連線異常（如 Supabase 或 API）。',
        'Timeout': '網路請求逾時。',
    }
    
    # 如果找不到對應的翻譯，則顯示「未知的系統錯誤」並附上類型
    chinese_description = error_map.get(error_type, f'未知的系統錯誤 ({error_type})')
    
    # 如果是 500 類型的錯誤，附上更詳細的訊息（選用）
    if error_type == 'Exception':
        chinese_description = "伺服器內部錯誤，請聯絡開發人員。"

    try:
        SystemErrorLog.objects.create(
            error_type=error_type,
            error_message=error_message,
            chinese_description=chinese_description,
            path=path,
            user_id=user.user_id if hasattr(user, 'user_id') else None
        )
    except Exception as e:
        # 如果儲存日誌本身也失敗，則印出到輸出 (防止死循環)
        print(f"FAILED TO LOG ERROR: {str(e)}")
        print(traceback.format_exc())
