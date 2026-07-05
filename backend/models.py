from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class SalesRepresentative(Base):
    __tablename__ = 'sales_representatives'
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=False, index=True)
    region = Column(String(50), nullable=False)
    
    orders = relationship("Order", back_populates="sales_representative", cascade="all, delete-orphan")

class Customer(Base):
    __tablename__ = 'customers'
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=False, index=True)
    segment = Column(String(50), nullable=False)  # Corporate, Consumer, Home Office
    
    orders = relationship("Order", back_populates="customer", cascade="all, delete-orphan")

class Product(Base):
    __tablename__ = 'products'
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(50), nullable=False, index=True)
    price = Column(Numeric(10, 2), nullable=False)
    
    orders = relationship("Order", back_populates="product", cascade="all, delete-orphan")

class Order(Base):
    __tablename__ = 'orders'
    
    id = Column(Integer, primary_key=True, index=True)
    order_date = Column(DateTime, nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey('customers.id', ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey('products.id', ondelete="CASCADE"), nullable=False)
    sales_rep_id = Column(Integer, ForeignKey('sales_representatives.id', ondelete="CASCADE"), nullable=False)
    quantity = Column(Integer, nullable=False)
    sales_amount = Column(Numeric(10, 2), nullable=False)
    profit = Column(Numeric(10, 2), nullable=False)
    
    customer = relationship("Customer", back_populates="orders")
    product = relationship("Product", back_populates="orders")
    sales_representative = relationship("SalesRepresentative", back_populates="orders")
