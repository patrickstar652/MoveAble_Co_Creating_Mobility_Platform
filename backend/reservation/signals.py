from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from .models import BuyRecord, Products, OrderStatusEnum, ProductStatus
from django.db.models import Sum

@receiver(post_save, sender=BuyRecord)
@receiver(post_delete, sender=BuyRecord)
def update_product_quantity(sender, instance, **kwargs):
    """
    當購買紀錄有變動（新增、修改數量、取消）時，重新計算產品的累積數量
    """
    product = instance.product
    if not product:
        return

    # 重新計算該產品的所有「有效」訂單總量
    # 有效狀態：待確認 (confirmed), 待出貨 (shipped), 已出貨 (completed)
    valid_statuses = [
        OrderStatusEnum.CONFIRMED,
        OrderStatusEnum.SHIPPED,
        OrderStatusEnum.COMPLETED
    ]
    
    total_qty = BuyRecord.objects.filter(
        product=product,
        order_status__in=valid_statuses
    ).aggregate(total=Sum('amount'))['total'] or 0

    # 更新產品累積數量
    product.current_quantity = total_qty
    
    # 自動更新產品狀態 (選用邏輯：若達到目標，標記為已成團)
    if product.target_quantity > 0 and product.current_quantity >= product.target_quantity:
        if product.product_status != ProductStatus.REACHED:
            product.product_status = ProductStatus.REACHED
            # --- 新增：自動對所有參與者發送成團通知 ---
            from .models import Notifications
            participants = BuyRecord.objects.filter(product=product).values_list('passenger__user_id', flat=True).distinct()
            for user_id in participants:
                if user_id:
                    Notifications.objects.create(
                        user_id=user_id,
                        type='group_buy_success',
                        title='團購成團成功！',
                        message=f'您參與的「{product.product_name}」已達到目標數量，即將安排取貨！',
                        is_read=False
                    )
    elif product.product_status == ProductStatus.REACHED and product.current_quantity < product.target_quantity:
        product.product_status = ProductStatus.ACTIVE
        
    product.save()
