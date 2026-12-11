from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from .models import BuyRecord, Products, OrderStatusEnum, ProductStatus, Notifications
from django.db.models import Sum
from django.utils import timezone

@receiver(post_save, sender=BuyRecord)
@receiver(post_delete, sender=BuyRecord)
def update_product_quantity(sender, instance, **kwargs):
    """
    處理產品數量更新、成團通知、以及出貨通知
    """
    product = instance.product
    if not product:
        return

   # --- 1. 通知發送區 (獨立出來，確保每個狀態都能被檢查) ---
    if not kwargs.get('created', False):  # 只有在「更新」狀態時才發送
        target_user_id = instance.passenger.user_id if hasattr(instance.passenger, 'user_id') else None
        
        if target_user_id:
            # 強制轉小寫字串比對最保險
            current_status = str(instance.order_status).strip().lower()
            
            # A. 出貨通知
            if current_status == 'completed':
                Notifications.objects.create(
                    user_id=target_user_id,
                    type='order_shipped',
                    title='您的訂單已出貨！',
                    message=f'您購買的「{product.product_name}」已出貨。',
                    is_read=False,
                    created_at=timezone.now()
                )
            
            # B. 流團通知 (確保這一塊跟上面的 if 是平行的 elif)
            elif current_status == 'failed':
                Notifications.objects.create(
                    user_id=target_user_id,
                    type='order_failed',
                    title='團購流團通知',
                    message=f'很抱歉，您參與的「{product.product_name}」團購因未達標或其他因素無法出貨。',
                    is_read=False,
                    created_at=timezone.now()
                )

    # --- 2. 重新計算數量 ---
    valid_statuses = [
        OrderStatusEnum.CONFIRMED,
        OrderStatusEnum.SHIPPED,
        OrderStatusEnum.COMPLETED
    ]
    
    total_qty = BuyRecord.objects.filter(
        product=product,
        order_status__in=valid_statuses
    ).aggregate(total=Sum('amount'))['total'] or 0

    product.current_quantity = total_qty
    
    # --- 3. 自動更新產品狀態與成團通知 ---
    if product.target_quantity > 0 and product.current_quantity >= product.target_quantity:
        if product.product_status != ProductStatus.REACHED:
            product.product_status = ProductStatus.REACHED
            
            # 💡 修正：移除函式內的 import，直接使用頂部的 Notifications
            participants = BuyRecord.objects.filter(product=product).values_list('passenger__user_id', flat=True).distinct()
            for uid in participants:
                if uid:
                    Notifications.objects.create(
                        user_id=uid,
                        type='group_buy_success',
                        title='團購成團成功！',
                        message=f'您參與的「{product.product_name}」已達到目標數量，即將安排取貨！',
                        is_read=False,
                        created_at=timezone.now()
                    )
    elif product.product_status == ProductStatus.REACHED and product.current_quantity < product.target_quantity:
        product.product_status = ProductStatus.ACTIVE
        
    product.save()