import os
import django
import sys

# 將路徑加入 sys.path
sys.path.append(os.getcwd())

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
try:
    django.setup()
    from django.db import connection

    print("Checking and creating missing tables...")
    with connection.cursor() as cursor:
        # Create products
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS products (
                product_id BIGSERIAL PRIMARY KEY,
                product_name TEXT NOT NULL,
                target_quantity INTEGER DEFAULT 0,
                product_image_url TEXT,
                product_description TEXT,
                notes TEXT,
                price DECIMAL(19,2) DEFAULT 0,
                estimated_cycle_days INTEGER,
                end_time TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        print("Table 'products' checked/created.")

        # Create system_error_logs
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS system_error_logs (
                error_id BIGSERIAL PRIMARY KEY,
                error_type VARCHAR(100),
                error_message TEXT,
                chinese_description TEXT,
                path VARCHAR(255),
                user_id BIGINT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        print("Table 'system_error_logs' checked/created.")

        # Create buy_record
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS buy_record (
                buy_record_id BIGSERIAL PRIMARY KEY,
                total_price DECIMAL(19,2) DEFAULT 0,
                amount INTEGER DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        print("Table 'buy_record' checked/created.")
        
    print("Database sync completed successfully.")
except Exception as e:
    print(f"Error occurred: {e}")
    sys.exit(1)
