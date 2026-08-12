import os
import sqlite3


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "ticketgo.db")

connection = sqlite3.connect(DB_PATH)
cursor = connection.cursor()

cursor.execute(
    """
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        fullname TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        phone TEXT,
        gender TEXT,
        age INTEGER,
        address TEXT
    )
    """
)

cursor.execute(
    """
    CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_code TEXT UNIQUE,
        user_id INTEGER NOT NULL,
        bus_id INTEGER NOT NULL,
        passenger_name TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        gender TEXT,
        age INTEGER,
        citizenship TEXT,
        special_request TEXT,
        seats TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        total_amount INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'Confirmed',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
    """
)

connection.commit()
print("Database schema created successfully!")
connection.close()
