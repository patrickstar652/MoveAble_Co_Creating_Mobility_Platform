import logging
from django.http import JsonResponse
from .utils import log_system_error

logger = logging.getLogger(__name__)

class ErrorLoggingMiddleware:
    """
    Middleware to catch unhandled exceptions and log them to the SystemErrorLog.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        try:
            response = self.get_response(request)
            return response
        except Exception as e:
            # 只在 API 路徑發生時紀錄，避免干擾靜態資源或其他
            if request.path.startswith('/api/'):
                user = getattr(request, 'user', None)
                if user and not user.is_authenticated:
                    user = None
                
                log_system_error(e, request.path, user)
                
            # 將例外再次拋出供 Django 處理（如顯示 500 頁面或 JSON 錯誤）
            raise e

    def process_exception(self, request, exception):
        """
        這個方法在 view 丟出例外時會被呼叫。
        """
        # 如果是 API 請求，我們也可以選擇回傳 JSON 格式的錯誤
        if request.path.startswith('/api/'):
            user = getattr(request, 'user', None)
            if user and not user.is_authenticated:
                user = None
                
            log_system_error(exception, request.path, user)
            
            # 這裡可以選回傳統一的 JSON 錯誤格式，或者不回傳讓 Django DRF handle
            return None # 讓 DRF 自己的 exception handle 處理
