from fastapi import FastAPI, Depends, Query, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, extract, text
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
from pydantic import BaseModel
import os
import re
from dotenv import load_dotenv
import numpy as np
from sklearn.linear_model import LinearRegression

from database import get_db, engine
from models import Order, Customer, Product, SalesRepresentative

# Load environment variables
load_dotenv()

app = FastAPI(title="Sales Dashboard API", version="1.1.0")

# Setup Gemini API client
GEMINI_KEY = os.getenv("GEMINI_API_KEY")
gemini_available = False

if GEMINI_KEY:
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_KEY)
        gemini_available = True
        print("Gemini API configured successfully for Text-to-SQL Chat Agent.")
    except Exception as e:
        print(f"Error configuring Gemini client: {e}")

# Configure CORS for Frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    question: str

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy", 
        "timestamp": datetime.now().isoformat(),
        "ai_chat_enabled": gemini_available
    }

# Helper to apply row-level filters based on RBAC headers
def get_rbac_filters(role: Optional[str], email: Optional[str], db: Session):
    filters = []
    if role == "sales_rep" and email:
        # Find the Sales Representative
        rep = db.query(SalesRepresentative).filter(SalesRepresentative.email == email).first()
        if rep:
            filters.append(Order.sales_rep_id == rep.id)
            print(f"RBAC Activated: Restricting queries to Representative ID {rep.id} ({rep.name})")
        else:
            # If rep is not found in database but has role sales_rep, restrict to empty query by default
            filters.append(Order.sales_rep_id == -1)
    return filters

@app.get("/api/dashboard")
def get_dashboard_data(
    startDate: Optional[str] = Query(None),
    endDate: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    x_user_role: Optional[str] = Header(None, alias="X-User-Role"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
    db: Session = Depends(get_db)
):
    # --- Parse Dates ---
    start_dt = None
    end_dt = None
    if startDate:
        try:
            start_dt = datetime.fromisoformat(startDate.replace("Z", ""))
        except ValueError:
            pass
    if endDate:
        try:
            end_dt = datetime.fromisoformat(endDate.replace("Z", ""))
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
        except ValueError:
            pass

    # --- Build Filter Conditions ---
    filters = []
    if start_dt:
        filters.append(Order.order_date >= start_dt)
    if end_dt:
        filters.append(Order.order_date <= end_dt)
    if region:
        filters.append(SalesRepresentative.region == region)
    if category:
        filters.append(Product.category == category)

    # Inject RBAC limits if user is a Sales Rep
    rbac_filters = get_rbac_filters(x_user_role, x_user_email, db)
    filters.extend(rbac_filters)

    # Base query with Joins
    base_query = db.query(Order).join(Customer).join(Product).join(SalesRepresentative)
    if filters:
        base_query = base_query.filter(and_(*filters))

    # --- Calculate KPI metrics ---
    kpi_result = base_query.with_entities(
        func.sum(Order.sales_amount).label("total_revenue"),
        func.sum(Order.profit).label("total_profit"),
        func.count(func.distinct(Order.customer_id)).label("active_customers")
    ).first()

    total_revenue = float(kpi_result.total_revenue or 0)
    total_profit = float(kpi_result.total_profit or 0)
    active_customers = int(kpi_result.active_customers or 0)
    
    profit_margin = (total_profit / total_revenue * 100) if total_revenue > 0 else 0.0

    # --- Calculate Month-over-Month (MoM) Growth ---
    max_date_row = base_query.with_entities(func.max(Order.order_date)).scalar()
    mom_growth = 0.0

    if max_date_row:
        current_month_start = datetime(max_date_row.year, max_date_row.month, 1)
        if max_date_row.month == 1:
            prev_month_start = datetime(max_date_row.year - 1, 12, 1)
        else:
            prev_month_start = datetime(max_date_row.year, max_date_row.month - 1, 1)
            
        next_month_start = (current_month_start + timedelta(days=32)).replace(day=1)
        
        curr_filters = [
            Order.order_date >= current_month_start,
            Order.order_date < next_month_start
        ]
        curr_filters.extend(rbac_filters)
        if region:
            curr_filters.append(SalesRepresentative.region == region)
        if category:
            curr_filters.append(Product.category == category)
            
        curr_rev = db.query(func.sum(Order.sales_amount))\
            .join(Product).join(SalesRepresentative)\
            .filter(and_(*curr_filters)).scalar() or 0.0
            
        prev_filters = [
            Order.order_date >= prev_month_start,
            Order.order_date < current_month_start
        ]
        prev_filters.extend(rbac_filters)
        if region:
            prev_filters.append(SalesRepresentative.region == region)
        if category:
            prev_filters.append(Product.category == category)
            
        prev_rev = db.query(func.sum(Order.sales_amount))\
            .join(Product).join(SalesRepresentative)\
            .filter(and_(*prev_filters)).scalar() or 0.0

        curr_rev = float(curr_rev)
        prev_rev = float(prev_rev)

        if prev_rev > 0:
            mom_growth = ((curr_rev - prev_rev) / prev_rev) * 100

    # --- Time-Series Data & Predictive Forecasting ---
    days_diff = 365
    if start_dt and end_dt:
        days_diff = (end_dt - start_dt).days

    if days_diff > 60:
        # Group by Month
        time_series_query = base_query.with_entities(
            func.date_format(Order.order_date, "%Y-%m").label("period"),
            func.sum(Order.sales_amount).label("revenue"),
            func.sum(Order.profit).label("profit")
        ).group_by("period").order_by("period")
    else:
        # Group by Day
        time_series_query = base_query.with_entities(
            func.date_format(Order.order_date, "%Y-%m-%d").label("period"),
            func.sum(Order.sales_amount).label("revenue"),
            func.sum(Order.profit).label("profit")
        ).group_by("period").order_by("period")

    time_series = [
        {
            "date": row.period,
            "revenue": float(row.revenue or 0),
            "profit": float(row.profit or 0),
            "isForecast": False
        }
        for row in time_series_query.all()
    ]

    # --- Machine Learning Forecasting (Predictive Analytics) ---
    forecast_item = None
    if len(time_series) >= 2:
        try:
            # Construct indices (0, 1, 2, ...) and Target (Revenue / Profit)
            X = np.array([[i] for i in range(len(time_series))])
            y_revenue = np.array([item["revenue"] for item in time_series])
            y_profit = np.array([item["profit"] for item in time_series])
            
            # Fit Linear Regression for Revenue
            model_rev = LinearRegression().fit(X, y_revenue)
            forecast_rev = float(model_rev.predict([[len(time_series)]])[0])
            forecast_rev = max(0.0, round(forecast_rev, 2))
            
            # Fit Linear Regression for Profit
            model_prof = LinearRegression().fit(X, y_profit)
            forecast_prof = float(model_prof.predict([[len(time_series)]])[0])
            forecast_prof = max(0.0, round(forecast_prof, 2))
            
            # Generate next month date string
            last_date_str = time_series[-1]["date"]
            if days_diff > 60:
                # "YYYY-MM" format. Increment month
                y_part, m_part = map(int, last_date_str.split("-"))
                if m_part == 12:
                    next_date_str = f"{y_part + 1}-01"
                else:
                    next_date_str = f"{y_part}-{str(m_part + 1).zfill(2)}"
            else:
                # "YYYY-MM-DD" format. Increment day
                last_dt = datetime.strptime(last_date_str, "%Y-%m-%d")
                next_dt = last_dt + timedelta(days=1)
                next_date_str = next_dt.strftime("%Y-%m-%d")
                
            forecast_item = {
                "date": next_date_str,
                "revenue": forecast_rev,
                "profit": forecast_prof,
                "isForecast": True
            }
            
            # Append forecast data point to timeSeries list
            time_series.append(forecast_item)
        except Exception as ex:
            print(f"Error compiling machine learning forecast: {ex}")

    # --- Sales Rep Performance (Bar Chart) ---
    sales_rep_query = base_query.with_entities(
        SalesRepresentative.name.label("rep_name"),
        func.sum(Order.sales_amount).label("revenue"),
        func.sum(Order.profit).label("profit")
    ).group_by(SalesRepresentative.name).order_by(func.sum(Order.sales_amount).desc())

    sales_reps = [
        {
            "name": row.rep_name,
            "revenue": float(row.revenue or 0),
            "profit": float(row.profit or 0)
        }
        for row in sales_rep_query.all()
    ]

    # --- Peak Sales Heatmap ---
    heatmap_query = base_query.with_entities(
        func.dayofweek(Order.order_date).label("day_of_week"),
        func.hour(Order.order_date).label("hour"),
        func.sum(Order.sales_amount).label("revenue"),
        func.count(Order.id).label("count")
    ).group_by("day_of_week", "hour")

    day_mapping = {2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 1: 6}
    days_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    
    grid = []
    for d_idx, d_name in enumerate(days_names):
        for h in range(24):
            grid.append({
                "dayIndex": d_idx,
                "dayName": d_name,
                "hour": h,
                "revenue": 0.0,
                "count": 0
            })

    for row in heatmap_query.all():
        db_day = row.day_of_week
        db_hour = row.hour
        if db_day in day_mapping:
            target_day_idx = day_mapping[db_day]
            grid_idx = target_day_idx * 24 + db_hour
            if grid_idx < len(grid):
                grid[grid_idx]["revenue"] = float(row.revenue or 0)
                grid[grid_idx]["count"] = int(row.count or 0)

    # --- Filter Options ---
    # Respecting RBAC so that Sales Reps only see their available regions/categories
    categories_query = db.query(Product.category).distinct().join(Order).join(SalesRepresentative)
    regions_query = db.query(SalesRepresentative.region).distinct().join(Order)
    
    if rbac_filters:
        categories_query = categories_query.filter(and_(*rbac_filters))
        regions_query = regions_query.filter(and_(*rbac_filters))
        
    categories_list = [row[0] for row in categories_query.all() if row[0]]
    regions_list = [row[0] for row in regions_query.all() if row[0]]

    return {
        "kpis": {
            "totalRevenue": total_revenue,
            "profitMargin": round(profit_margin, 2),
            "activeCustomers": active_customers,
            "momGrowth": round(mom_growth, 2)
        },
        "timeSeries": time_series,
        "salesReps": sales_reps,
        "heatmap": grid,
        "filterOptions": {
            "categories": categories_list,
            "regions": regions_list
        }
    }

@app.post("/api/chat")
def chat_with_data(
    req: ChatRequest,
    x_user_role: Optional[str] = Header(None, alias="X-User-Role"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
    db: Session = Depends(get_db)
):
    question = req.question.strip()
    
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    # --- Local Fallback Parser (Guarantees responsiveness if Gemini is offline/unconfigured) ---
    fallback_response = None
    question_lower = question.lower()
    
    # We restrict scope if the user is a Sales Rep (RBAC enforcement in fallback)
    rep_clause_sql = ""
    rep_val = None
    if x_user_role == "sales_rep" and x_user_email:
        rep = db.query(SalesRepresentative).filter(SalesRepresentative.email == x_user_email).first()
        if rep:
            rep_clause_sql = f"AND o.sales_rep_id = {rep.id}"
            rep_val = rep.name

    if "best-selling" in question_lower or "best selling" in question_lower or "top product" in question_lower:
        sql = f"""
            SELECT p.name, SUM(o.quantity) as total_qty 
            FROM orders o 
            JOIN products p ON o.product_id = p.id 
            WHERE 1=1 {rep_clause_sql}
            GROUP BY p.id 
            ORDER BY total_qty DESC 
            LIMIT 1
        """
        fallback_response = {
            "sql": sql.strip().replace("\n", " ").replace("            ", " "),
            "query_type": "best_selling"
        }
    elif "top rep" in question_lower or "best representative" in question_lower or "top sales rep" in question_lower:
        if x_user_role == "sales_rep":
            sql = f"SELECT '{rep_val}' as name, SUM(sales_amount) FROM orders WHERE sales_rep_id = {rep.id if rep else -1}"
        else:
            sql = """
                SELECT sr.name, SUM(o.sales_amount) as total_sales 
                FROM orders o 
                JOIN sales_representatives sr ON o.sales_rep_id = sr.id 
                GROUP BY sr.id 
                ORDER BY total_sales DESC 
                LIMIT 1
            """
        fallback_response = {
            "sql": sql.strip().replace("\n", " ").replace("            ", " "),
            "query_type": "top_rep"
        }
    elif "total sales" in question_lower or "total revenue" in question_lower:
        sql = f"""
            SELECT SUM(sales_amount) as total_sales 
            FROM orders o 
            WHERE 1=1 {rep_clause_sql}
        """
        fallback_response = {
            "sql": sql.strip().replace("\n", " ").replace("            ", " "),
            "query_type": "total_sales"
        }
    elif "profit margin" in question_lower:
        sql = f"""
            SELECT (SUM(o.profit)/SUM(o.sales_amount))*100 as margin 
            FROM orders o 
            WHERE 1=1 {rep_clause_sql}
        """
        fallback_response = {
            "sql": sql.strip().replace("\n", " ").replace("            ", " "),
            "query_type": "profit_margin"
        }

    # --- Execution Logic (Using Gemini or Local Parser) ---
    sql_to_execute = ""
    
    if gemini_available:
        try:
            # Construct a Text-to-SQL instructions prompt
            schema_description = """
            You are a translation assistant that converts natural language into a MySQL query.
            Schema Details:
            - Table: `sales_representatives` (id INT PK, name VARCHAR, email VARCHAR, region VARCHAR)
            - Table: `customers` (id INT PK, name VARCHAR, email VARCHAR, segment VARCHAR)
            - Table: `products` (id INT PK, name VARCHAR, category VARCHAR, price DECIMAL)
            - Table: `orders` (id INT PK, order_date DATETIME, customer_id INT FK, product_id INT FK, sales_rep_id INT FK, quantity INT, sales_amount DECIMAL, profit DECIMAL)
            
            Rules:
            1. Output ONLY the raw SQL query. Do not wrap in markdown or backticks (e.g. do not use ```sql).
            2. It must be a read-only SELECT statement. No insert, update, delete, or schema alterations.
            3. Aliases should be clear.
            """
            
            if x_user_role == "sales_rep" and x_user_email:
                schema_description += f"\n4. CRITICAL: The user is a Sales Representative ({x_user_email}). You MUST filter all queries to only show orders belonging to this representative by adding a JOIN to sales_representatives and filtering by sr.email = '{x_user_email}'."

            ai_model = genai.GenerativeModel('gemini-2.5-flash')
            prompt = f"{schema_description}\n\nUser Question: {question}\nMySQL Query:"
            
            response = ai_model.generate_content(prompt)
            gpt_sql = response.text.strip()
            
            # Strip potential Markdown wrap
            gpt_sql = re.sub(r"^```sql\s*", "", gpt_sql, flags=re.IGNORECASE)
            gpt_sql = re.sub(r"\s*```$", "", gpt_sql, flags=re.IGNORECASE)
            sql_to_execute = gpt_sql.strip()
        except Exception as e:
            print(f"Gemini generation error, shifting to local fallback: {e}")

    # If Gemini is offline/unavailable or failed, use local keywords
    if not sql_to_execute and fallback_response:
        sql_to_execute = fallback_response["sql"]

    # Security Verification: Ensure the SQL statement is read-only
    if sql_to_execute:
        clean_sql = sql_to_execute.lower().strip()
        # Regex to check it starts with select
        if not clean_sql.startswith("select") or any(keyword in clean_sql for keyword in ["insert ", "update ", "delete ", "drop ", "alter ", "truncate ", "create table"]):
            raise HTTPException(
                status_code=400,
                detail=f"Security check failed. Generated query was rejected as it does not appear to be a safe SELECT query: {sql_to_execute}"
            )
            
        try:
            # Execute SQL directly
            with engine.connect() as conn:
                result = conn.execute(text(sql_to_execute))
                rows = [dict(row._mapping) for row in result.all()]
                
            # If Gemini is active, let it synthesize a clean natural language answer
            if gemini_available:
                synthesis_prompt = f"""
                You are a Business Intelligence chatbot. Translate the following database query result into a concise, direct, human-friendly answer.
                User Question: "{question}"
                Executed SQL: "{sql_to_execute}"
                Database Query Results: {rows}
                
                Answer:
                """
                ai_model = genai.GenerativeModel('gemini-2.5-flash')
                synthesis_response = ai_model.generate_content(synthesis_prompt)
                natural_answer = synthesis_response.text.strip()
            else:
                # Local synthesis fallback
                if not rows:
                    natural_answer = "No records were found in the database to answer that question."
                else:
                    first_row = rows[0]
                    keys = list(first_row.keys())
                    if len(rows) == 1:
                        val = first_row[keys[0]]
                        if isinstance(val, (int, float, Decimal)):
                            if "margin" in clean_sql:
                                natural_answer = f"The current calculated profit margin is {round(float(val), 2)}%."
                            else:
                                natural_answer = f"The query calculated total is ${float(val):,.2f}."
                        else:
                            natural_answer = f"The answer is {val}."
                    else:
                        natural_answer = f"I found the following database details: {rows}"

            return {
                "answer": natural_answer,
                "sql": sql_to_execute
            }
        except Exception as db_err:
            print(f"Database execution error: {db_err}")
            raise HTTPException(
                status_code=500,
                detail=f"Error executing SQL query generated by assistant: {db_err}. Query: {sql_to_execute}"
            )
            
    # Default fallback answer if no match and Gemini is offline
    offline_msg = (
        "I am currently in offline simulation mode because the `GEMINI_API_KEY` is not set in `backend/.env`. "
        "Try asking me one of these supported queries:\n"
        "- 'What was our best-selling product?'\n"
        "- 'Who is our top sales rep?'\n"
        "- 'What is our total sales revenue?'\n"
        "- 'What is our profit margin?'"
    )
    return {
        "answer": offline_msg,
        "sql": "-- Offline Fallback Enabled. Configure GEMINI_API_KEY in .env for custom Text-to-SQL query generation."
    }
