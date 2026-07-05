import os
import random
from datetime import datetime, timedelta
from dotenv import load_dotenv
import mysql.connector
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Load environment variables
load_dotenv()

DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = os.getenv("DB_PORT", "3306")
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "sales_dashboard")

# Connect to MySQL and create database if it doesn't exist
try:
    print(f"Checking/Creating database '{DB_NAME}' via root connection...")
    conn = mysql.connector.connect(
        host=DB_HOST,
        port=DB_PORT,
        user=DB_USER,
        password=DB_PASSWORD
    )
    cursor = conn.cursor()
    cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}`")
    cursor.close()
    conn.close()
    print(f"Database '{DB_NAME}' verified successfully.")
except Exception as e:
    print(f"Error checking/creating database: {e}")
    print("Please verify the credentials in backend/.env are correct and MySQL is running.")
    exit(1)

# Now import SQLAlchemy setup
from database import engine, Base, SessionLocal
from models import SalesRepresentative, Customer, Product, Order

# Re-create tables
print("Creating tables in database...")
Base.metadata.create_all(bind=engine)
print("Database schema verified.")

# Start Seeding Session
db = SessionLocal()
try:
    print("Cleaning existing database records...")
    # Delete orders first to respect foreign key constraints
    db.query(Order).delete()
    db.query(Product).delete()
    db.query(Customer).delete()
    db.query(SalesRepresentative).delete()
    db.commit()
    print("Existing records cleared.")

    # 1. Seed Sales Representatives
    print("Seeding Sales Representatives...")
    reps_data = [
        {"name": "Alice Smith", "email": "alice@company.com", "region": "North America"},
        {"name": "Bob Jones", "email": "bob@company.com", "region": "Europe"},
        {"name": "Charlie Brown", "email": "charlie@company.com", "region": "Asia-Pacific"},
        {"name": "Diana Prince", "email": "diana@company.com", "region": "Latin America"},
        {"name": "Ethan Hunt", "email": "ethan@company.com", "region": "North America"}
    ]
    reps = [SalesRepresentative(**r) for r in reps_data]
    db.add_all(reps)
    db.flush()  # Flush to populate IDs

    # 2. Seed Customers
    print("Seeding Customers...")
    segments = ['Corporate', 'Consumer', 'Home Office']
    first_names = ['John', 'Jane', 'Michael', 'Emily', 'David', 'Sarah', 'James', 'Jessica', 'Robert', 'Karen', 'Thomas', 'Nancy']
    last_names = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Garcia', 'Rodriguez', 'Wilson']
    
    customers = []
    for i in range(50):
        fn = random.choice(first_names)
        ln = random.choice(last_names)
        name = f"{fn} {ln}"
        email = f"{fn.lower()}.{ln.lower()}{i}@client.com"
        segment = random.choice(segments)
        cust = Customer(name=name, email=email, segment=segment)
        customers.append(cust)
    db.add_all(customers)
    db.flush()

    # 3. Seed Products
    print("Seeding Products...")
    products_data = [
        # Electronics
        {"name": "Pro Laptop 15\"", "category": "Electronics", "price": 1299.99},
        {"name": "Wireless Noise Headphones", "category": "Electronics", "price": 299.99},
        {"name": "Ultra-Wide Monitor 34\"", "category": "Electronics", "price": 499.99},
        {"name": "Mechanical Keyboard", "category": "Electronics", "price": 129.99},
        {"name": "Ergonomic Wireless Mouse", "category": "Electronics", "price": 79.99},
        
        # Apparel
        {"name": "Premium Cotton Hoodie", "category": "Apparel", "price": 89.99},
        {"name": "Slim Fit Denim Jeans", "category": "Apparel", "price": 69.99},
        {"name": "All-Weather Running Shoes", "category": "Apparel", "price": 120.00},
        {"name": "Classic Leather Belt", "category": "Apparel", "price": 45.00},
        {"name": "Activewear T-Shirt", "category": "Apparel", "price": 29.99},
        
        # Home & Kitchen
        {"name": "Smart Coffee Maker", "category": "Home & Kitchen", "price": 189.99},
        {"name": "Air Fryer XL", "category": "Home & Kitchen", "price": 149.99},
        {"name": "Robotic Vacuum Cleaner", "category": "Home & Kitchen", "price": 349.99},
        {"name": "Stainless Steel Cook Set", "category": "Home & Kitchen", "price": 249.99},
        {"name": "Electric Gooseneck Kettle", "category": "Home & Kitchen", "price": 89.99},
        
        # Office Supplies
        {"name": "Ergonomic Office Chair", "category": "Office Supplies", "price": 249.99},
        {"name": "Standing Desk Converter", "category": "Office Supplies", "price": 179.99},
        {"name": "Hardcover Bullet Journal", "category": "Office Supplies", "price": 19.99},
        {"name": "Gel Ink Pens (12-pack)", "category": "Office Supplies", "price": 14.99},
        {"name": "Dual-Sided Desk Mat", "category": "Office Supplies", "price": 24.99}
    ]
    products = [Product(**p) for p in products_data]
    db.add_all(products)
    db.flush()

    # 4. Seed 1,000 Orders over last 12 months
    print("Generating and seeding 1,000 relational orders...")
    orders = []
    now = datetime.now()
    one_year_ago = now - timedelta(days=365)
    
    for _ in range(1000):
        # Random date within last 365 days
        random_days = random.randint(0, 365)
        random_hours = random.randint(0, 23)
        random_minutes = random.randint(0, 59)
        order_date = one_year_ago + timedelta(days=random_days, hours=random_hours, minutes=random_minutes)
        
        customer = random.choice(customers)
        product = random.choice(products)
        rep = random.choice(reps)
        quantity = random.randint(1, 8)
        
        sales_amount = float(product.price) * quantity
        # Random profit margin (15% to 55%)
        profit_margin = random.uniform(0.15, 0.55)
        profit = round(sales_amount * profit_margin, 2)
        
        order = Order(
            order_date=order_date,
            customer_id=customer.id,
            product_id=product.id,
            sales_rep_id=rep.id,
            quantity=quantity,
            sales_amount=sales_amount,
            profit=profit
        )
        orders.append(order)
        
    db.add_all(orders)
    db.commit()
    print("Database seeding completed successfully!")
except Exception as e:
    db.rollback()
    print(f"Error seeding database: {e}")
finally:
    db.close()
