from datetime import datetime
from functools import wraps
from html import escape
import io
import os
import sqlite3
import subprocess
import uuid

from flask import (
    Flask,
    abort,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    send_file,
    send_from_directory,
    session,
    url_for,
)
from werkzeug.utils import secure_filename


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "ticketgo.db")
PROJECT_DIR = os.path.dirname(BASE_DIR)
CLIENT_DIR = os.path.join(PROJECT_DIR, "client")
CLIENT_DIST_DIR = os.path.join(CLIENT_DIR, "dist")
CLIENT_INDEX = os.path.join(CLIENT_DIST_DIR, "index.html")
NPM_COMMAND = "npm.cmd" if os.name == "nt" else "npm"

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "ticketgo-dev-secret")
ADMIN_EMAIL = "admin@gmail.com"
ADMIN_PASSWORD = "password123"


def client_is_built():
    return os.path.exists(CLIENT_INDEX)


def client_build_is_current():
    if not client_is_built():
        return False

    build_time = os.path.getmtime(CLIENT_INDEX)
    watched_paths = [
        os.path.join(CLIENT_DIR, "index.html"),
        os.path.join(CLIENT_DIR, "package.json"),
        os.path.join(CLIENT_DIR, "postcss.config.js"),
        os.path.join(CLIENT_DIR, "tailwind.config.js"),
        os.path.join(CLIENT_DIR, "src"),
    ]

    for path in watched_paths:
        if os.path.isfile(path) and os.path.getmtime(path) > build_time:
            return False
        if os.path.isdir(path):
            for root, _, files in os.walk(path):
                for filename in files:
                    if os.path.getmtime(os.path.join(root, filename)) > build_time:
                        return False
    return True


def ensure_client_build():
    if client_build_is_current() or not os.path.exists(os.path.join(CLIENT_DIR, "package.json")):
        return

    if not os.path.exists(os.path.join(CLIENT_DIR, "node_modules")):
        subprocess.run([NPM_COMMAND, "install"], cwd=CLIENT_DIR, check=True)
    subprocess.run([NPM_COMMAND, "run", "build"], cwd=CLIENT_DIR, check=True)


def serve_client_app():
    if client_is_built():
        return send_from_directory(CLIENT_DIST_DIR, "index.html")
    return "React client build not found. Run npm install && npm run build inside client/.", 503

PICKUP_POINTS = {
    "Kathmandu": ["Kalanki", "Gongabu", "Sorhakhutte", "Baneshwor", "Balaju", "Koteshwor", "Old Bus Park"],
    "Pokhara": ["Tourist Bus Park", "Lakeside", "Prithvi Chowk", "Baglung Bus Park"],
    "Chitwan": ["Bharatpur Bus Park", "Sauraha", "Tandi"],
    "Butwal": ["Butwal Bus Park", "Sukh Nagar", "Golpark"],
    "Dharan": ["Dharan Bus Park", "Dharan Chowk"],
    "Biratnagar": ["Biratnagar Bus Park", "Chowk Bazar"],
    "Nepalgunj": ["Nepalgunj Bus Park", "Kohalpur Bazar"],
    "Janakpur": ["Janakpur Bus Park", "Janaki Mandir"],
    "Lumbini": ["Lumbini Bus Park", "Bhairahawa Bus Park"],
}

DROP_POINTS = {
    "Kathmandu": ["Baneshwor", "Balaju", "Old Bus Park", "Kalanki"],
    "Pokhara": ["Tourist Bus Park", "Lakeside", "Prithvi Chowk"],
    "Chitwan": ["Bharatpur Bus Park", "Sauraha"],
    "Butwal": ["Butwal Bus Park", "Sukh Nagar"],
    "Dharan": ["Dharan Bus Park", "Dharan Chowk"],
    "Biratnagar": ["Biratnagar Bus Park", "Chowk Bazar"],
    "Nepalgunj": ["Nepalgunj Bus Park"],
    "Janakpur": ["Janakpur Bus Park", "Janaki Mandir"],
    "Lumbini": ["Lumbini Bus Park", "Bhairahawa Bus Park"],
}

DEFAULT_POINTS = ["Main Bus Park", "City Center", "Ring Road"]


def points_for_city(city, points_map):
    if city in points_map:
        return points_map[city]
    return DEFAULT_POINTS


BUS_TYPE_RULES = [
    ("VIP", "VIP"),
    ("Luxury", "Luxury"),
    ("Premium", "Premium"),
    ("Safari", "Safari"),
    ("Green Line", "Green Line"),
    ("AC", "AC"),
    ("Night", "Night"),
    ("Express", "Express"),
    ("Tourist", "Tourist"),
    ("Coach", "Coach"),
    ("Deluxe", "Deluxe"),
]

BUS_TYPE_CONFIG = {
    "VIP": {"total_seats": 28, "image": "vip.jpg", "amenities": ["WiFi", "AC", "Charging Port", "TV", "Water Bottle"]},
    "Luxury": {"total_seats": 36, "image": "luxury.jpg", "amenities": ["WiFi", "AC", "Charging Port", "TV", "Water Bottle"]},
    "Premium": {"total_seats": 40, "image": "coach.png", "amenities": ["WiFi", "AC", "Charging Port", "TV", "Water Bottle"]},
    "Safari": {"total_seats": 40, "image": "safari.jpg", "amenities": ["AC", "Charging Port", "Water Bottle"]},
    "Green Line": {"total_seats": 40, "image": "green-line.jpg", "amenities": ["AC", "Charging Port", "Water Bottle"]},
    "AC": {"total_seats": 40, "image": "ac.jpg", "amenities": ["AC", "Charging Port", "Water Bottle", "WiFi"]},
    "Night": {"total_seats": 40, "image": "night.jpg", "amenities": ["WiFi", "AC", "Charging Port", "Water Bottle"]},
    "Express": {"total_seats": 40, "image": "express.jpg", "amenities": ["WiFi", "AC", "Charging Port", "Water Bottle"]},
    "Coach": {"total_seats": 40, "image": "coach.png", "amenities": ["WiFi", "AC", "Charging Port", "Water Bottle"]},
    "Tourist": {"total_seats": 40, "image": "tourist.jpg", "amenities": ["AC", "Charging Port", "Water Bottle"]},
    "Deluxe": {"total_seats": 40, "image": "deluxe.jpg", "amenities": ["WiFi", "AC", "Charging Port", "TV", "Water Bottle"]},
    "Standard": {"total_seats": 40, "image": "default.jpg", "amenities": ["AC", "Charging Port", "Water Bottle"]},
}

AMENITY_ICONS = {
    "WiFi": "bi-wifi",
    "AC": "bi-snow",
    "Charging Port": "bi-usb-plug",
    "TV": "bi-tv",
    "Water Bottle": "bi-droplet",
}


def bus_type_for_name(bus_name):
    lowered = (bus_name or "").lower()
    for keyword, bus_type in BUS_TYPE_RULES:
        if keyword.lower() in lowered:
            return bus_type
    return "Standard"


def bus_fleet_info(bus_name):
    bus_type = bus_type_for_name(bus_name)
    config = BUS_TYPE_CONFIG.get(bus_type, BUS_TYPE_CONFIG["Standard"])
    return {
        "bus_type": bus_type,
        "total_seats": config["total_seats"],
        "amenities": list(config["amenities"]),
        "image_url": url_for("static", filename="images/buses/" + config["image"]),
    }


def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def save_image_upload(file_storage, subfolder):
    if not file_storage or not file_storage.filename:
        return None
    filename = secure_filename(file_storage.filename)
    if not filename:
        return None
    extension = os.path.splitext(filename)[1].lower()
    if extension not in (".jpg", ".jpeg", ".png", ".gif", ".webp"):
        return None
    unique_name = f"{uuid.uuid4().hex[:10]}{extension}"
    folder = os.path.join(BASE_DIR, "Static", "images", subfolder)
    os.makedirs(folder, exist_ok=True)
    file_storage.save(os.path.join(folder, unique_name))
    return unique_name


def ensure_column(connection, table_name, column_name, column_definition):
    columns = [row[1] for row in connection.execute(f"PRAGMA table_info({table_name})")]
    if column_name not in columns:
        connection.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_definition}")


def init_db():
    with get_db() as connection:
        connection.execute(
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
        connection.execute(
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
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (bus_id) REFERENCES buses(id)
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS routes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                from_city TEXT NOT NULL,
                to_city TEXT NOT NULL,
                base_price INTEGER,
                UNIQUE (from_city, to_city)
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS buses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                from_city TEXT NOT NULL,
                to_city TEXT NOT NULL,
                travel_date TEXT NOT NULL,
                bus_name TEXT NOT NULL,
                departure_time TEXT NOT NULL,
                arrival_time TEXT NOT NULL,
                price INTEGER NOT NULL,
                available_seats INTEGER NOT NULL,
                pickup_point TEXT,
                drop_point TEXT,
                image TEXT
            )
            """
        )

        ensure_column(connection, "users", "phone", "TEXT")
        ensure_column(connection, "users", "gender", "TEXT")
        ensure_column(connection, "users", "age", "INTEGER")
        ensure_column(connection, "users", "address", "TEXT")
        ensure_column(connection, "users", "image", "TEXT")
        ensure_column(connection, "buses", "pickup_point", "TEXT")
        ensure_column(connection, "buses", "drop_point", "TEXT")
        ensure_column(connection, "buses", "image", "TEXT")
        ensure_column(connection, "routes", "image", "TEXT")
        ensure_column(connection, "bookings", "pickup_point", "TEXT")
        ensure_column(connection, "bookings", "drop_point", "TEXT")

        for row in connection.execute(
            "SELECT id, from_city, to_city FROM buses WHERE pickup_point IS NULL OR drop_point IS NULL"
        ):
            connection.execute(
                "UPDATE buses SET pickup_point = ?, drop_point = ? WHERE id = ?",
                (
                    points_for_city(row["from_city"], PICKUP_POINTS)[0],
                    points_for_city(row["to_city"], DROP_POINTS)[0],
                    row["id"],
                ),
            )

        for row in connection.execute(
            "SELECT DISTINCT from_city, to_city FROM buses"
        ):
            connection.execute(
                "INSERT OR IGNORE INTO routes (from_city, to_city, base_price) VALUES (?, ?, NULL)",
                (row["from_city"], row["to_city"]),
            )


init_db()


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not session.get("user_id"):
            if request.method == "GET" and request.path == "/profile" and client_is_built():
                return serve_client_app()
            return redirect(url_for("login"))
        return view(*args, **kwargs)

    return wrapped


def admin_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not session.get("admin_authenticated"):
            return redirect(url_for("admin_login"))
        return view(*args, **kwargs)

    return wrapped


def current_user():
    user_id = session.get("user_id")
    if not user_id:
        return None
    with get_db() as connection:
        return connection.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()


def admin_dashboard_data():
    with get_db() as connection:
        metrics = connection.execute(
            """
            SELECT
                (SELECT COUNT(*) FROM users) AS total_users,
                (SELECT COUNT(*) FROM bookings) AS total_bookings,
                (SELECT COUNT(*) FROM buses) AS total_buses,
                COALESCE((SELECT SUM(total_amount) FROM bookings), 0) AS total_revenue,
                COALESCE((SELECT SUM(available_seats) FROM buses), 0) AS available_seats,
                COALESCE((SELECT COUNT(*) FROM bookings WHERE status = 'Confirmed'), 0) AS confirmed_bookings,
                COALESCE((SELECT COUNT(*) FROM bookings WHERE status = 'Completed'), 0) AS completed_bookings,
                COALESCE((SELECT COUNT(*) FROM bookings WHERE status = 'Pending'), 0) AS pending_bookings
            """
        ).fetchone()

        recent_bookings = connection.execute(
            """
            SELECT
                bookings.id,
                bookings.booking_code,
                bookings.passenger_name,
                bookings.seats,
                bookings.total_amount,
                bookings.status,
                bookings.created_at,
                users.fullname AS user_name,
                users.email AS user_email,
                buses.from_city,
                buses.to_city,
                buses.travel_date,
                buses.bus_name
            FROM bookings
            JOIN users ON users.id = bookings.user_id
            JOIN buses ON buses.id = bookings.bus_id
            ORDER BY bookings.id ASC
            LIMIT 8
            """
        ).fetchall()

        recent_users = connection.execute(
            """
            SELECT
                id,
                fullname,
                email,
                phone
            FROM users
            ORDER BY id ASC
            LIMIT 8
            """
        ).fetchall()

        recent_buses = connection.execute(
            """
            SELECT
                id,
                from_city,
                to_city,
                travel_date,
                bus_name,
                departure_time,
                arrival_time,
                price,
                available_seats
            FROM buses
            ORDER BY travel_date ASC, departure_time ASC
            LIMIT 8
            """
        ).fetchall()

        top_routes = connection.execute(
            """
            SELECT
                from_city,
                to_city,
                COUNT(*) AS trip_count,
                COALESCE(SUM(price), 0) AS route_value,
                COALESCE(SUM(available_seats), 0) AS seats_remaining
            FROM buses
            GROUP BY from_city, to_city
            ORDER BY from_city ASC, to_city ASC
            LIMIT 6
            """
        ).fetchall()

        status_rows = connection.execute(
            """
            SELECT status, COUNT(*) AS count
            FROM bookings
            GROUP BY status
            """
        ).fetchall()

        user_gender_rows = connection.execute(
            """
            SELECT
                COALESCE(NULLIF(TRIM(gender), ''), 'Not set') AS gender,
                COUNT(*) AS count
            FROM users
            GROUP BY COALESCE(NULLIF(TRIM(gender), ''), 'Not set')
            """
        ).fetchall()

        yearly_trend = connection.execute(
            """
            SELECT strftime('%Y', created_at) AS label, COUNT(*) AS bookings, COALESCE(SUM(total_amount), 0) AS revenue
            FROM bookings
            GROUP BY strftime('%Y', created_at)
            ORDER BY label ASC
            """
        ).fetchall()

        monthly_trend = connection.execute(
            """
            SELECT strftime('%Y-%m', created_at) AS label, COUNT(*) AS bookings, COALESCE(SUM(total_amount), 0) AS revenue
            FROM bookings
            GROUP BY strftime('%Y-%m', created_at)
            ORDER BY label ASC
            LIMIT 12
            """
        ).fetchall()

        weekly_trend = connection.execute(
            """
            SELECT strftime('%Y-W%W', created_at) AS label, COUNT(*) AS bookings, COALESCE(SUM(total_amount), 0) AS revenue
            FROM bookings
            GROUP BY strftime('%Y-W%W', created_at)
            ORDER BY label ASC
            LIMIT 12
            """
        ).fetchall()

    status_counts = {row["status"]: row["count"] for row in status_rows}
    gender_counts = {row["gender"]: row["count"] for row in user_gender_rows}

    return {
        "metrics": metrics,
        "recent_bookings": recent_bookings,
        "recent_users": recent_users,
        "recent_buses": recent_buses,
        "top_routes": top_routes,
        "status_counts": status_counts,
        "gender_counts": gender_counts,
        "booking_trends": {
            "year": yearly_trend,
            "month": monthly_trend,
            "week": weekly_trend,
        },
    }


def fetch_users():
    with get_db() as connection:
        return connection.execute(
            """
            SELECT id, fullname, email, password, phone, gender, age, address, image
            FROM users
            ORDER BY id ASC
            """
        ).fetchall()


def fetch_user(user_id):
    with get_db() as connection:
        return connection.execute(
            """
            SELECT id, fullname, email, password, phone, gender, age, address, image
            FROM users
            WHERE id = ?
            """,
            (user_id,),
        ).fetchone()


def fetch_buses():
    with get_db() as connection:
        return connection.execute(
            """
            SELECT id, from_city, to_city, travel_date, bus_name, departure_time, arrival_time, price, available_seats, image
            FROM buses
            ORDER BY travel_date ASC, departure_time ASC, id ASC
            """
        ).fetchall()


def bus_booking_count(bus_id):
    with get_db() as connection:
        row = connection.execute(
            "SELECT COUNT(*) AS count FROM bookings WHERE bus_id = ?",
            (bus_id,),
        ).fetchone()
    return row["count"] if row else 0


def fetch_routes():
    with get_db() as connection:
        return connection.execute(
            """
            SELECT
                routes.id,
                routes.from_city,
                routes.to_city,
                routes.base_price,
                routes.image,
                COUNT(buses.id) AS bus_count
            FROM routes
            LEFT JOIN buses ON buses.from_city = routes.from_city AND buses.to_city = routes.to_city
            GROUP BY routes.id
            ORDER BY routes.from_city ASC, routes.to_city ASC
            """
        ).fetchall()


def fetch_route(route_id):
    with get_db() as connection:
        return connection.execute(
            "SELECT id, from_city, to_city, base_price, image FROM routes WHERE id = ?",
            (route_id,),
        ).fetchone()


def fetch_all_bookings():
    with get_db() as connection:
        return connection.execute(
            """
            SELECT
                bookings.*,
                users.fullname AS user_name,
                users.email AS user_email,
                users.phone AS user_phone,
                buses.from_city,
                buses.to_city,
                buses.travel_date,
                buses.bus_name,
                buses.image,
                buses.departure_time,
                buses.arrival_time,
                buses.price AS bus_price,
                buses.available_seats
            FROM bookings
            JOIN users ON users.id = bookings.user_id
            JOIN buses ON buses.id = bookings.bus_id
            ORDER BY bookings.id DESC
            """
        ).fetchall()


def booking_seat_count(booking):
    count = 0
    for seat in (booking["seats"] or "").split(","):
        if seat.strip():
            count += 1
    return count


def reconcile_seats_for_status(connection, booking, new_status):
    old_status = booking["status"]
    seat_count = booking_seat_count(booking)
    if seat_count < 1 or old_status == new_status:
        return
    if old_status == "Confirmed" and new_status != "Confirmed":
        connection.execute(
            "UPDATE buses SET available_seats = available_seats + ? WHERE id = ?",
            (seat_count, booking["bus_id"]),
        )
    elif old_status != "Confirmed" and new_status == "Confirmed":
        connection.execute(
            "UPDATE buses SET available_seats = MAX(0, available_seats - ?) WHERE id = ?",
            (seat_count, booking["bus_id"]),
        )


@app.context_processor
def inject_current_user():
    with get_db() as connection:
        cities = connection.execute(
            """
            SELECT DISTINCT from_city AS city FROM buses
            UNION
            SELECT DISTINCT to_city AS city FROM buses
            ORDER BY city
            """
        ).fetchall()

        popular_routes = connection.execute(
            """
            SELECT DISTINCT from_city, to_city
            FROM buses
            ORDER BY from_city, to_city
            """
        ).fetchall()

    return {
        "user": current_user(),
        "route_cities": [row["city"] for row in cities],
        "popular_routes": popular_routes,
        "pickup_points_by_city": PICKUP_POINTS,
        "drop_points_by_city": DROP_POINTS,
        "pickup_points_json": PICKUP_POINTS,
        "drop_points_json": DROP_POINTS,
        "amenity_icons": AMENITY_ICONS,
    }


def fetch_bus(bus_id):
    with get_db() as connection:
        return connection.execute("SELECT * FROM buses WHERE id = ?", (bus_id,)).fetchone()


def fetch_booking(booking_id, user_id=None):
    query = """
        SELECT
            bookings.*,
            buses.from_city,
            buses.to_city,
            buses.travel_date,
            buses.bus_name,
            buses.departure_time,
            buses.arrival_time,
            buses.price
        FROM bookings
        JOIN buses ON buses.id = bookings.bus_id
        WHERE bookings.id = ?
    """
    params = [booking_id]
    if user_id is not None:
        query += " AND bookings.user_id = ?"
        params.append(user_id)

    with get_db() as connection:
        return connection.execute(query, params).fetchone()


def booking_rows_for_user(user_id):
    with get_db() as connection:
        return connection.execute(
            """
            SELECT
                bookings.*,
                buses.from_city,
                buses.to_city,
                buses.travel_date,
                buses.bus_name,
                buses.departure_time,
                buses.arrival_time,
                buses.price
            FROM bookings
            JOIN buses ON buses.id = bookings.bus_id
            WHERE bookings.user_id = ?
            ORDER BY bookings.id ASC
            """,
            (user_id,),
        ).fetchall()


def selected_seats_list(selected_seats):
    seats = [seat.strip().upper() for seat in selected_seats.split(",")]
    return [seat for seat in seats if seat]


def safe_text(value):
    if value is None:
        return ""
    return str(value).encode("ascii", "replace").decode("ascii")


def pdf_escape(value):
    return safe_text(value).replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def build_ticket_pdf(booking):
    width, height = 595, 420

    lines = [
        "TicketGo Booking Ticket",
        f"Booking ID: {safe_text(booking['booking_code'])}",
        f"Passenger: {safe_text(booking['passenger_name'])}",
        f"Email: {safe_text(booking['email'])}",
        f"Phone: {safe_text(booking['phone'])}",
        f"Route: {safe_text(booking['from_city'])} -> {safe_text(booking['to_city'])}",
        f"Date: {safe_text(booking['travel_date'])}",
        f"Bus: {safe_text(booking['bus_name'])}",
        f"Pickup: {safe_text(booking['pickup_point'])}",
        f"Drop: {safe_text(booking['drop_point'])}",
        f"Departure: {safe_text(booking['departure_time'])}",
        f"Arrival: {safe_text(booking['arrival_time'])}",
        f"Seats: {safe_text(booking['seats'])}",
        f"Payment: {safe_text(booking['payment_method'])}",
        f"Total Paid: NPR {booking['total_amount']}",
        f"Status: {safe_text(booking['status'])}",
        f"Issued At: {datetime.now().strftime('%Y-%m-%d %H:%M')}",
    ]

    stream_lines = [
        "BT /F1 22 Tf 48 365 Td (TicketGo Booking Ticket) Tj ET",
        "50 342 m 545 342 l S",
    ]

    y = 330
    for line in lines[1:]:
        stream_lines.append(f"BT /F1 12 Tf 52 {y} Td ({pdf_escape(line)}) Tj ET")
        y -= 22

    stream = "\n".join(stream_lines).encode("latin-1", "replace")
    content_length = len(stream)

    objects = []
    objects.append("<< /Type /Catalog /Pages 2 0 R >>")
    objects.append("<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
    objects.append(
        f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {width} {height}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>"
    )
    objects.append("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    objects.append(f"<< /Length {content_length} >>\nstream\n{stream.decode('latin-1')}\nendstream")

    pdf = io.BytesIO()
    pdf.write(b"%PDF-1.4\n")
    offsets = [0]

    for index, obj in enumerate(objects, start=1):
        offsets.append(pdf.tell())
        pdf.write(f"{index} 0 obj\n{obj}\nendobj\n".encode("latin-1"))

    xref_position = pdf.tell()
    pdf.write(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    pdf.write(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.write(f"{offset:010d} 00000 n \n".encode("latin-1"))

    pdf.write(
        (
            "trailer\n"
            f"<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_position}\n%%EOF"
        ).encode("latin-1")
    )
    return pdf.getvalue()


@app.route("/")
def home():
    if client_is_built():
        return serve_client_app()

    with get_db() as connection:
        fleet_rows = connection.execute(
            """
            SELECT *
            FROM buses
            GROUP BY bus_name
            ORDER BY travel_date ASC, departure_time ASC
            LIMIT 4
            """
        ).fetchall()

        city_rows = connection.execute(
            """
            SELECT city
            FROM (
                SELECT DISTINCT from_city AS city FROM buses
                UNION
                SELECT DISTINCT to_city AS city FROM buses
            )
            ORDER BY city ASC
            """
        ).fetchall()

        route_stats = connection.execute(
            """
            SELECT
                COUNT(*) AS total_buses,
                COUNT(DISTINCT from_city || '->' || to_city) AS total_routes,
                COUNT(DISTINCT travel_date) AS travel_days
            FROM buses
            """
        ).fetchone()

        popular_routes = connection.execute(
            """
            SELECT
                routes.id,
                routes.from_city,
                routes.to_city,
                routes.image,
                COUNT(buses.id) AS bus_count
            FROM routes
            LEFT JOIN buses ON buses.from_city = routes.from_city AND buses.to_city = routes.to_city
            GROUP BY routes.id
            ORDER BY bus_count DESC, routes.from_city ASC
            LIMIT 6
            """
        ).fetchall()

    featured_departures = []
    for row in fleet_rows:
        fleet_info = bus_fleet_info(row["bus_name"])
        if row["image"]:
            image_url = url_for("static", filename="images/buses/" + row["image"])
        else:
            image_url = fleet_info["image_url"]
        featured_departures.append(
            {
                "id": row["id"],
                "bus_name": row["bus_name"],
                "from_city": row["from_city"],
                "to_city": row["to_city"],
                "travel_date": row["travel_date"],
                "departure_time": row["departure_time"],
                "price": row["price"],
                "bus_type": fleet_info["bus_type"],
                "total_seats": fleet_info["total_seats"],
                "amenities": fleet_info["amenities"],
                "image_url": image_url,
            }
        )

    return render_template(
        "index.html",
        user=current_user(),
        featured_departures=featured_departures,
        popular_routes=popular_routes,
        home_cities=[row["city"] for row in city_rows],
        route_stats=route_stats,
    )


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "GET" and client_is_built():
        return serve_client_app()

    if request.method == "POST":
        fullname = request.form.get("fullname", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        confirm_password = request.form.get("confirm_password", "")

        if password != confirm_password:
            return "Passwords do not match!", 400

        with get_db() as connection:
            try:
                connection.execute(
                    "INSERT INTO users (fullname, email, password) VALUES (?, ?, ?)",
                    (fullname, email, password),
                )
                connection.commit()
            except sqlite3.IntegrityError:
                return "Email already exists!", 400

        return redirect(url_for("login"))

    return render_template("register.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "GET" and client_is_built():
        return serve_client_app()

    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        if email == ADMIN_EMAIL and password == ADMIN_PASSWORD:
            session.clear()
            session["admin_authenticated"] = True
            session["admin_email"] = email
            return redirect(url_for("admin_dashboard"))

        with get_db() as connection:
            user = connection.execute(
                "SELECT * FROM users WHERE email = ? AND password = ?",
                (email, password),
            ).fetchone()

        if not user:
            return render_template("login.html", error="Invalid email or password.")

        session["user_id"] = user["id"]
        session["fullname"] = user["fullname"]
        session["email"] = user["email"]

        return redirect(url_for("dashboard"))

    return render_template("login.html")


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("home"))


@app.route("/dashboard")
@login_required
def dashboard():
    user = current_user()
    bookings = booking_rows_for_user(session["user_id"])
    stats = {
        "total": len(bookings),
        "upcoming": sum(1 for booking in bookings if booking["status"] == "Confirmed"),
        "completed": sum(1 for booking in bookings if booking["status"] == "Completed"),
    }
    return render_template("dashboard.html", user=user, bookings=bookings, stats=stats)


@app.route("/search")
def search():
    return render_template("search.html", user=current_user())


@app.route("/results")
def results():
    from_city = (request.args.get("from") or "").strip()
    to_city = (request.args.get("to") or "").strip()
    travel_date = (request.args.get("date") or "").strip()
    passenger_count = (request.args.get("passengers") or "1").strip() or "1"
    pickup = (request.args.get("pickup") or "").strip()
    drop = (request.args.get("drop") or "").strip()

    try:
        passenger_count = int(passenger_count)
    except ValueError:
        passenger_count = 1
    if passenger_count < 1:
        passenger_count = 1

    with get_db() as connection:
        base_query = """
            SELECT *
            FROM buses
            WHERE LOWER(from_city) = LOWER(?)
              AND LOWER(to_city) = LOWER(?)
        """
        base_params = [from_city, to_city]
        buses = connection.execute(
            base_query + " ORDER BY travel_date ASC, departure_time ASC",
            base_params,
        ).fetchall()

        exact_date_match = buses
        if travel_date:
            exact_date_match = connection.execute(
                base_query + " AND travel_date = ? ORDER BY departure_time ASC",
                [from_city, to_city, travel_date],
            ).fetchall()

        fallback_used = bool(travel_date) and not exact_date_match and bool(buses)
        final_buses = exact_date_match if exact_date_match else buses

    route_groups = []
    for bus in final_buses:
        if route_groups and route_groups[-1]["key"] == (
            bus["from_city"].title(),
            bus["to_city"].title(),
            bus["travel_date"],
        ):
            route_groups[-1]["departures"].append(bus)
        else:
            route_groups.append(
                {
                    "key": (bus["from_city"].title(), bus["to_city"].title(), bus["travel_date"]),
                    "from_city": bus["from_city"].title(),
                    "to_city": bus["to_city"].title(),
                    "travel_date": bus["travel_date"],
                    "departures": [bus],
                }
            )

    return render_template(
        "results.html",
        buses=final_buses,
        route_groups=route_groups,
        user=current_user(),
        fallback_used=fallback_used,
        searched_date=travel_date,
        searched_from=from_city,
        searched_to=to_city,
        passenger_count=passenger_count,
        pickup=pickup,
        drop=drop,
    )


@app.route("/seat")
@login_required
def seat():
    bus_id = request.args.get("bus_id", type=int)
    if not bus_id:
        return redirect(url_for("search"))

    bus = fetch_bus(bus_id)
    if not bus:
        abort(404)

    with get_db() as connection:
        rows = connection.execute(
            """
            SELECT seats
            FROM bookings
            WHERE bus_id = ?
              AND status = 'Confirmed'
            """,
            (bus_id,),
        ).fetchall()

    booked_seats = set()
    for row in rows:
        for seat_name in (row["seats"] or "").split(","):
            seat_name = seat_name.strip().upper()
            if seat_name:
                booked_seats.add(seat_name)

    return render_template(
        "seat.html",
        bus=bus,
        selected_seats=request.args.get("selected_seats", ""),
        booked_seats=booked_seats,
        passenger_count=request.args.get("passengers", "1"),
        pickup=request.args.get("pickup", ""),
        drop=request.args.get("drop", ""),
    )


@app.route("/passenger", methods=["GET"])
@login_required
def passenger():
    bus_id = request.args.get("bus_id", type=int)
    selected_seats = selected_seats_list(request.args.get("selected_seats", ""))

    if not bus_id or not selected_seats:
        return redirect(url_for("search"))

    bus = fetch_bus(bus_id)
    if not bus:
        abort(404)

    user = current_user()
    passenger_data = {
        "fullname": user["fullname"] if user else "",
        "email": user["email"] if user else "",
        "phone": user["phone"] if user and user["phone"] else "",
        "gender": user["gender"] if user and user["gender"] else "",
        "age": user["age"] if user and user["age"] is not None else "",
        "citizenship": "",
        "request": "",
    }

    return render_template(
        "passenger.html",
        bus=bus,
        selected_seats=selected_seats,
        passenger=passenger_data,
        total_amount=bus["price"] * len(selected_seats),
        passenger_count=request.args.get("passengers", str(len(selected_seats))),
        pickup=request.args.get("pickup", ""),
        drop=request.args.get("drop", ""),
    )


@app.route("/payment", methods=["POST"])
@login_required
def payment():
    bus_id = request.form.get("bus_id", type=int)
    selected_seats = selected_seats_list(request.form.get("selected_seats", ""))

    if not bus_id or not selected_seats:
        return redirect(url_for("search"))

    bus = fetch_bus(bus_id)
    if not bus:
        abort(404)

    passenger = {
        "fullname": request.form.get("fullname", "").strip(),
        "phone": request.form.get("phone", "").strip(),
        "email": request.form.get("email", "").strip(),
        "gender": request.form.get("gender", "").strip(),
        "age": request.form.get("age", "").strip(),
        "citizenship": request.form.get("citizenship", "").strip(),
        "request": request.form.get("request", "").strip(),
    }

    total_amount = int(bus["price"]) * len(selected_seats)
    session["booking_draft"] = {
        "bus_id": bus_id,
        "selected_seats": selected_seats,
        "passenger": passenger,
        "total_amount": total_amount,
        "pickup_point": request.form.get("pickup", "").strip(),
        "drop_point": request.form.get("drop", "").strip(),
    }

    return render_template(
        "payment.html",
        bus=bus,
        selected_seats=selected_seats,
        passenger=passenger,
        total_amount=total_amount,
        pickup=request.form.get("pickup", "").strip(),
        drop=request.form.get("drop", "").strip(),
    )


@app.route("/confirmation", methods=["POST"])
@login_required
def create_confirmation():
    draft = session.get("booking_draft")
    if not draft:
        return redirect(url_for("search"))

    bus = fetch_bus(draft["bus_id"])
    if not bus:
        abort(404)

    seat_count = len(draft["selected_seats"])
    if seat_count > int(bus["available_seats"]):
        return "Not enough seats available anymore. Please search again.", 400

    payment_method = request.form.get("payment", "Card").strip() or "Card"
    passenger = draft["passenger"]
    total_amount = draft["total_amount"]

    with get_db() as connection:
        cursor = connection.execute(
            """
            INSERT INTO bookings (
                booking_code,
                user_id,
                bus_id,
                passenger_name,
                phone,
                email,
                gender,
                age,
                citizenship,
                special_request,
                seats,
                payment_method,
                total_amount,
                status,
                pickup_point,
                drop_point
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                None,
                session["user_id"],
                draft["bus_id"],
                passenger["fullname"],
                passenger["phone"],
                passenger["email"],
                passenger["gender"],
                passenger["age"] or None,
                passenger["citizenship"],
                passenger["request"],
                ", ".join(draft["selected_seats"]),
                payment_method,
                total_amount,
                "Confirmed",
                draft.get("pickup_point"),
                draft.get("drop_point"),
            ),
        )
        booking_id = cursor.lastrowid
        booking_code = f"TG{booking_id:06d}"
        connection.execute(
            "UPDATE bookings SET booking_code = ? WHERE id = ?",
            (booking_code, booking_id),
        )
        connection.execute(
            "UPDATE buses SET available_seats = available_seats - ? WHERE id = ?",
            (seat_count, draft["bus_id"]),
        )
        connection.commit()

    session.pop("booking_draft", None)
    return redirect(url_for("confirmation_view", booking_id=booking_id))


@app.route("/confirmation/<int:booking_id>")
@login_required
def confirmation_view(booking_id):
    booking = fetch_booking(booking_id, session["user_id"])
    if not booking:
        abort(404)

    return render_template("confirmation.html", booking=booking)


@app.route("/download-ticket/<int:booking_id>")
@login_required
def download_ticket(booking_id):
    booking = fetch_booking(booking_id, session["user_id"])
    if not booking:
        abort(404)

    pdf_bytes = build_ticket_pdf(booking)
    filename = f"{booking['booking_code'] or f'TG{booking_id:06d}'}_ticket.pdf"
    return send_file(
        io.BytesIO(pdf_bytes),
        as_attachment=True,
        download_name=filename,
        mimetype="application/pdf",
    )


@app.route("/success")
def success():
    return render_template("success.html")


@app.route("/bookings")
@login_required
def bookings():
    return redirect(url_for("my_bookings"))


@app.route("/mybookings")
@app.route("/my_bookings")
@login_required
def my_bookings():
    bookings = booking_rows_for_user(session["user_id"])
    return render_template("mybookings.html", bookings=bookings, user=current_user())


@app.route("/profile", methods=["GET", "POST"])
@login_required
def profile():
    if request.method == "GET" and client_is_built():
        return serve_client_app()

    user = current_user()

    if request.method == "POST":
        fullname = request.form.get("fullname", "").strip()
        email = request.form.get("email", "").strip().lower()
        phone = request.form.get("phone", "").strip()
        gender = request.form.get("gender", "").strip()
        age_value = request.form.get("age", "").strip()
        address = request.form.get("address", "").strip()
        age = int(age_value) if age_value else None

        with get_db() as connection:
            connection.execute(
                """
                UPDATE users
                SET fullname = ?, email = ?, phone = ?, gender = ?, age = ?, address = ?
                WHERE id = ?
                """,
                (fullname, email, phone, gender, age, address, session["user_id"]),
            )
            connection.commit()

        session["fullname"] = fullname
        session["email"] = email
        return redirect(url_for("profile"))

    return render_template("profile.html", user=user, updated=request.args.get("updated") == "1")


@app.route("/routes")
def routes():
    if client_is_built():
        return serve_client_app()

    with get_db() as connection:
        route_rows = connection.execute(
            """
            SELECT
                routes.id,
                routes.from_city,
                routes.to_city,
                routes.image,
                routes.base_price,
                buses.id AS bus_id,
                buses.bus_name,
                buses.departure_time,
                buses.arrival_time,
                buses.price
            FROM routes
            LEFT JOIN buses ON buses.id = (
                SELECT b.id
                FROM buses b
                WHERE b.from_city = routes.from_city AND b.to_city = routes.to_city
                ORDER BY b.travel_date ASC, b.departure_time ASC
                LIMIT 1
            )
            ORDER BY routes.from_city ASC, routes.to_city ASC
            """
        ).fetchall()

    route_cards = []
    for row in route_rows:
        if row["image"]:
            image_url = url_for("static", filename="images/routes/" + row["image"])
        else:
            image_url = url_for("static", filename="images/buses/default.jpg")
        fleet_info = bus_fleet_info(row["bus_name"]) if row["bus_name"] else None
        route_cards.append(
            {
                "id": row["id"],
                "from_city": row["from_city"],
                "to_city": row["to_city"],
                "image_url": image_url,
                "bus_id": row["bus_id"],
                "bus_name": row["bus_name"],
                "bus_type": fleet_info["bus_type"] if fleet_info else None,
                "departure_time": row["departure_time"],
                "arrival_time": row["arrival_time"],
                "price": row["price"] if row["price"] is not None else row["base_price"],
            }
        )

    return render_template("routes.html", user=current_user(), route_cards=route_cards)


@app.route("/about")
def about():
    if client_is_built():
        return serve_client_app()
    return render_template("about.html", user=current_user())


@app.route("/contact")
def contact():
    if client_is_built():
        return serve_client_app()
    return render_template("contact.html", user=current_user())


@app.route("/admin")
def admin():
    if client_is_built():
        return serve_client_app()
    if session.get("admin_authenticated"):
        return redirect(url_for("admin_dashboard"))
    return redirect(url_for("login"))


@app.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    return redirect(url_for("login"))


@app.route("/admin/logout")
def admin_logout():
    session.clear()
    return redirect(url_for("admin_login"))


@app.route("/admin/dashboard")
@admin_required
def admin_dashboard():
    data = admin_dashboard_data()
    return render_template(
        "admin.html",
        user=current_user(),
        admin_email=session.get("admin_email", ADMIN_EMAIL),
        **data,
    )


@app.route("/admin/users", methods=["GET", "POST"])
@admin_required
def admin_users():
    edit_id = request.args.get("edit", type=int)
    edit_user = fetch_user(edit_id) if edit_id else None

    if request.method == "POST":
        action = request.form.get("action", "save").strip().lower()

        if action == "delete":
            user_id = request.form.get("user_id", type=int)
            if not user_id:
                flash("Missing user id.", "danger")
                return redirect(url_for("admin_users"))

            with get_db() as connection:
                booking_count = connection.execute(
                    "SELECT COUNT(*) AS count FROM bookings WHERE user_id = ?",
                    (user_id,),
                ).fetchone()["count"]
                if booking_count:
                    flash("This user has bookings and cannot be deleted.", "danger")
                else:
                    connection.execute("DELETE FROM users WHERE id = ?", (user_id,))
                    connection.commit()
                    flash("User deleted.", "success")
            return redirect(url_for("admin_users"))

        user_id = request.form.get("user_id", type=int)
        fullname = request.form.get("fullname", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "").strip()
        phone = request.form.get("phone", "").strip()
        gender = request.form.get("gender", "").strip()
        age_value = request.form.get("age", "").strip()
        address = request.form.get("address", "").strip()
        age = int(age_value) if age_value else None

        with get_db() as connection:
            try:
                if user_id:
                    existing = connection.execute(
                        "SELECT password FROM users WHERE id = ?",
                        (user_id,),
                    ).fetchone()
                    if not existing:
                        flash("User not found.", "danger")
                        return redirect(url_for("admin_users"))

                    final_password = password or existing["password"]
                    connection.execute(
                        """
                        UPDATE users
                        SET fullname = ?, email = ?, password = ?, phone = ?, gender = ?, age = ?, address = ?
                        WHERE id = ?
                        """,
                        (fullname, email, final_password, phone, gender, age, address, user_id),
                    )
                    flash("User updated.", "success")
                else:
                    if not password:
                        flash("Password is required for a new user.", "danger")
                        return redirect(url_for("admin_users"))
                    connection.execute(
                        """
                        INSERT INTO users (fullname, email, password, phone, gender, age, address)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (fullname, email, password, phone, gender, age, address),
                    )
                    flash("User created.", "success")
                connection.commit()
            except sqlite3.IntegrityError:
                flash("Email already exists.", "danger")

        return redirect(url_for("admin_users"))

    return render_template(
        "admin_manage_users.html",
        user=current_user(),
        admin_email=session.get("admin_email", ADMIN_EMAIL),
        users=fetch_users(),
        edit_user=edit_user,
    )


@app.route("/admin/buses", methods=["GET", "POST"])
@admin_required
def admin_buses():
    edit_id = request.args.get("edit", type=int)
    edit_bus = fetch_bus(edit_id) if edit_id else None

    if request.method == "POST":
        action = request.form.get("action", "save").strip().lower()

        if action == "delete":
            bus_id = request.form.get("bus_id", type=int)
            if not bus_id:
                flash("Missing bus id.", "danger")
                return redirect(url_for("admin_buses"))

            if bus_booking_count(bus_id):
                flash("This bus has bookings and cannot be deleted.", "danger")
                return redirect(url_for("admin_buses"))

            with get_db() as connection:
                connection.execute("DELETE FROM buses WHERE id = ?", (bus_id,))
                connection.commit()
            flash("Bus deleted.", "success")
            return redirect(url_for("admin_buses"))

        bus_id = request.form.get("bus_id", type=int)
        from_city = request.form.get("from_city", "").strip()
        to_city = request.form.get("to_city", "").strip()
        travel_date = request.form.get("travel_date", "").strip()
        bus_name = request.form.get("bus_name", "").strip()
        departure_time = request.form.get("departure_time", "").strip()
        arrival_time = request.form.get("arrival_time", "").strip()
        price_value = request.form.get("price", "").strip()
        seats_value = request.form.get("available_seats", "").strip()
        image = save_image_upload(request.files.get("image"), "buses")

        try:
            price = int(price_value)
            available_seats = int(seats_value)
        except ValueError:
            flash("Price and available seats must be numbers.", "danger")
            return redirect(url_for("admin_buses"))

        with get_db() as connection:
            if bus_id:
                connection.execute(
                    """
                    UPDATE buses
                    SET from_city = ?, to_city = ?, travel_date = ?, bus_name = ?, departure_time = ?, arrival_time = ?, price = ?, available_seats = ?, image = COALESCE(?, image)
                    WHERE id = ?
                    """,
                    (
                        from_city,
                        to_city,
                        travel_date,
                        bus_name,
                        departure_time,
                        arrival_time,
                        price,
                        available_seats,
                        image,
                        bus_id,
                    ),
                )
                flash("Bus updated.", "success")
            else:
                connection.execute(
                    """
                    INSERT INTO buses (
                        from_city,
                        to_city,
                        travel_date,
                        bus_name,
                        departure_time,
                        arrival_time,
                        price,
                        available_seats,
                        image
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        from_city,
                        to_city,
                        travel_date,
                        bus_name,
                        departure_time,
                        arrival_time,
                        price,
                        available_seats,
                        image,
                    ),
                )
                flash("Bus created.", "success")
            connection.commit()

        return redirect(url_for("admin_buses"))

    return render_template(
        "admin_manage_buses.html",
        user=current_user(),
        admin_email=session.get("admin_email", ADMIN_EMAIL),
        buses=fetch_buses(),
        edit_bus=edit_bus,
    )


@app.route("/admin/bookings", methods=["GET", "POST"])
@admin_required
def admin_bookings():
    if request.method == "POST":
        action = request.form.get("action", "").strip().lower()
        booking_id = request.form.get("booking_id", type=int)
        if not booking_id:
            flash("Missing booking id.", "danger")
            return redirect(url_for("admin_bookings"))

        with get_db() as connection:
            booking = connection.execute(
                "SELECT * FROM bookings WHERE id = ?",
                (booking_id,),
            ).fetchone()
            if not booking:
                flash("Booking not found.", "danger")
                return redirect(url_for("admin_bookings"))

            if action == "delete":
                reconcile_seats_for_status(connection, booking, "Cancelled")
                connection.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
                connection.commit()
                flash("Booking deleted.", "success")
            elif action == "status":
                new_status = request.form.get("status", "").strip()
                allowed = ("Confirmed", "Completed", "Pending", "Cancelled")
                if new_status not in allowed:
                    flash("Invalid booking status.", "danger")
                    return redirect(url_for("admin_bookings"))
                reconcile_seats_for_status(connection, booking, new_status)
                connection.execute(
                    "UPDATE bookings SET status = ? WHERE id = ?",
                    (new_status, booking_id),
                )
                connection.commit()
                flash("Booking status updated.", "success")
            else:
                flash("Unknown action.", "danger")

        return redirect(url_for("admin_bookings"))

    filter_status = request.args.get("status", "").strip()
    all_bookings = fetch_all_bookings()
    bookings = [b for b in all_bookings if not filter_status or b["status"] == filter_status]

    return render_template(
        "admin_manage_bookings.html",
        user=current_user(),
        admin_email=session.get("admin_email", ADMIN_EMAIL),
        bookings=bookings,
        filter_status=filter_status,
    )


@app.route("/admin/routes", methods=["GET", "POST"])
@admin_required
def admin_routes():
    edit_id = request.args.get("edit", type=int)
    edit_route = fetch_route(edit_id) if edit_id else None

    if request.method == "POST":
        action = request.form.get("action", "save").strip().lower()

        if action == "delete":
            route_id = request.form.get("route_id", type=int)
            if not route_id:
                flash("Missing route id.", "danger")
                return redirect(url_for("admin_routes"))

            with get_db() as connection:
                route = connection.execute(
                    "SELECT * FROM routes WHERE id = ?",
                    (route_id,),
                ).fetchone()
                if not route:
                    flash("Route not found.", "danger")
                    return redirect(url_for("admin_routes"))
                bus_count = connection.execute(
                    "SELECT COUNT(*) AS count FROM buses WHERE from_city = ? AND to_city = ?",
                    (route["from_city"], route["to_city"]),
                ).fetchone()["count"]
                if bus_count:
                    flash(
                        "This route still has scheduled buses and cannot be deleted.",
                        "danger",
                    )
                    return redirect(url_for("admin_routes"))
                connection.execute("DELETE FROM routes WHERE id = ?", (route_id,))
                connection.commit()
            flash("Route deleted.", "success")
            return redirect(url_for("admin_routes"))

        route_id = request.form.get("route_id", type=int)
        from_city = request.form.get("from_city", "").strip()
        to_city = request.form.get("to_city", "").strip()
        base_price_value = request.form.get("base_price", "").strip()
        image = save_image_upload(request.files.get("image"), "routes")

        if not from_city or not to_city:
            flash("From and To cities are required.", "danger")
            return redirect(url_for("admin_routes"))

        try:
            base_price = int(base_price_value) if base_price_value else None
        except ValueError:
            flash("Base price must be a number.", "danger")
            return redirect(url_for("admin_routes"))

        with get_db() as connection:
            try:
                if route_id:
                    connection.execute(
                        """
                        UPDATE routes
                        SET from_city = ?, to_city = ?, base_price = ?, image = COALESCE(?, image)
                        WHERE id = ?
                        """,
                        (from_city, to_city, base_price, image, route_id),
                    )
                    flash("Route updated.", "success")
                else:
                    connection.execute(
                        """
                        INSERT INTO routes (from_city, to_city, base_price, image)
                        VALUES (?, ?, ?, ?)
                        """,
                        (from_city, to_city, base_price, image),
                    )
                    flash("Route created.", "success")
                connection.commit()
            except sqlite3.IntegrityError:
                flash("This route already exists.", "danger")

        return redirect(url_for("admin_routes"))

    return render_template(
        "admin_manage_routes.html",
        user=current_user(),
        admin_email=session.get("admin_email", ADMIN_EMAIL),
        routes=fetch_routes(),
        edit_route=edit_route,
    )


def row_to_dict(row):
    return dict(row) if row else None


def api_user_payload(user):
    if not user:
        return None
    return {
        "id": user["id"],
        "fullname": user["fullname"],
        "email": user["email"],
        "phone": user["phone"],
        "gender": user["gender"],
        "age": user["age"],
        "address": user["address"],
    }


def api_login_required():
    return bool(session.get("user_id"))


def api_admin_required():
    return bool(session.get("admin_authenticated"))


@app.route("/api/me")
def api_me():
    return jsonify(
        {
            "user": api_user_payload(current_user()),
            "is_admin": api_admin_required(),
            "admin_email": session.get("admin_email"),
        }
    )


@app.route("/api/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    fullname = (data.get("fullname") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    confirm_password = data.get("confirm_password") or ""

    if not fullname or not email or not password:
        return jsonify({"error": "Full name, email, and password are required."}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    with get_db() as connection:
        try:
            cursor = connection.execute(
                "INSERT INTO users (fullname, email, password) VALUES (?, ?, ?)",
                (fullname, email, password),
            )
            connection.commit()
        except sqlite3.IntegrityError:
            return jsonify({"error": "Email already exists."}), 400

        user = connection.execute("SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)).fetchone()

    session.clear()
    session["user_id"] = user["id"]
    session["fullname"] = user["fullname"]
    session["email"] = user["email"]
    return jsonify({"user": api_user_payload(user)})


@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    session.clear()
    if email == ADMIN_EMAIL and password == ADMIN_PASSWORD:
        session["admin_authenticated"] = True
        session["admin_email"] = email
        return jsonify({"is_admin": True, "admin_email": email})

    with get_db() as connection:
        user = connection.execute(
            "SELECT * FROM users WHERE email = ? AND password = ?",
            (email, password),
        ).fetchone()

    if not user:
        return jsonify({"error": "Invalid email or password."}), 401

    session["user_id"] = user["id"]
    session["fullname"] = user["fullname"]
    session["email"] = user["email"]
    return jsonify({"user": api_user_payload(user), "is_admin": False})


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


@app.route("/api/profile", methods=["GET", "PATCH"])
def api_profile():
    if not api_login_required():
        return jsonify({"error": "Login required."}), 401

    if request.method == "GET":
        bookings = [row_to_dict(row) for row in booking_rows_for_user(session["user_id"])]
        return jsonify({"user": api_user_payload(current_user()), "bookings": bookings})

    data = request.get_json(silent=True) or {}
    fullname = (data.get("fullname") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip()
    gender = (data.get("gender") or "").strip()
    age_value = str(data.get("age") or "").strip()
    address = (data.get("address") or "").strip()
    age = int(age_value) if age_value else None

    with get_db() as connection:
        connection.execute(
            """
            UPDATE users
            SET fullname = ?, email = ?, phone = ?, gender = ?, age = ?, address = ?
            WHERE id = ?
            """,
            (fullname, email, phone, gender, age, address, session["user_id"]),
        )
        connection.commit()

    session["fullname"] = fullname
    session["email"] = email
    return jsonify({"user": api_user_payload(current_user())})


@app.route("/api/buses")
def api_buses():
    from_city = (request.args.get("from") or "").strip()
    to_city = (request.args.get("to") or "").strip()
    travel_date = (request.args.get("date") or "").strip()

    query = "SELECT * FROM buses WHERE 1 = 1"
    params = []
    if from_city:
        query += " AND LOWER(from_city) = LOWER(?)"
        params.append(from_city)
    if to_city:
        query += " AND LOWER(to_city) = LOWER(?)"
        params.append(to_city)
    if travel_date:
        query += " AND travel_date = ?"
        params.append(travel_date)
    query += " ORDER BY travel_date ASC, departure_time ASC, id ASC"

    with get_db() as connection:
        buses = [row_to_dict(row) for row in connection.execute(query, params).fetchall()]

    for bus in buses:
        fleet = bus_fleet_info(bus["bus_name"])
        bus["bus_type"] = fleet["bus_type"]
        bus["amenities"] = fleet["amenities"]
        bus["image_url"] = url_for("static", filename="images/buses/" + bus["image"]) if bus.get("image") else fleet["image_url"]
    return jsonify({"buses": buses})


@app.route("/api/buses/<int:bus_id>/seats")
def api_bus_seats(bus_id):
    bus = fetch_bus(bus_id)
    if not bus:
        return jsonify({"error": "Bus not found."}), 404

    with get_db() as connection:
        rows = connection.execute(
            """
            SELECT seats
            FROM bookings
            WHERE bus_id = ?
              AND status = 'Confirmed'
            """,
            (bus_id,),
        ).fetchall()

    booked_seats = set()
    for row in rows:
        for seat_name in (row["seats"] or "").split(","):
            seat_name = seat_name.strip().upper()
            if seat_name:
                booked_seats.add(seat_name)

    fleet = bus_fleet_info(bus["bus_name"])
    total_seats = fleet["total_seats"]
    seats = [f"{chr(65 + index // 4)}{index % 4 + 1}" for index in range(total_seats)]

    return jsonify(
        {
            "bus": row_to_dict(bus),
            "total_seats": total_seats,
            "seats": seats,
            "booked_seats": sorted(booked_seats),
            "pickup_points": points_for_city(bus["from_city"], PICKUP_POINTS),
            "drop_points": points_for_city(bus["to_city"], DROP_POINTS),
        }
    )


@app.route("/api/routes")
def api_routes():
    routes = []
    for row in fetch_routes():
        route = row_to_dict(row)
        route["image_url"] = url_for("static", filename="images/routes/" + route["image"]) if route.get("image") else None
        routes.append(route)
    return jsonify({"routes": routes})


@app.route("/api/bookings", methods=["GET", "POST"])
def api_bookings():
    if not api_login_required():
        return jsonify({"error": "Login required."}), 401

    if request.method == "GET":
        return jsonify({"bookings": [row_to_dict(row) for row in booking_rows_for_user(session["user_id"])]})

    data = request.get_json(silent=True) or {}
    bus_id = data.get("bus_id")
    selected_seats = data.get("selected_seats") or []
    passenger = data.get("passenger") or {}
    payment_method = (data.get("payment_method") or "Card").strip()
    pickup_point = (data.get("pickup_point") or "").strip()
    drop_point = (data.get("drop_point") or "").strip()

    if not bus_id or not selected_seats:
        return jsonify({"error": "Bus and selected seats are required."}), 400

    bus = fetch_bus(bus_id)
    if not bus:
        return jsonify({"error": "Bus not found."}), 404

    seat_count = len(selected_seats)
    if seat_count > int(bus["available_seats"]):
        return jsonify({"error": "Not enough seats available."}), 400

    total_amount = int(bus["price"]) * seat_count
    with get_db() as connection:
        rows = connection.execute(
            "SELECT seats FROM bookings WHERE bus_id = ? AND status = 'Confirmed'",
            (bus_id,),
        ).fetchall()
        booked_seats = set()
        for row in rows:
            for seat_name in (row["seats"] or "").split(","):
                seat_name = seat_name.strip().upper()
                if seat_name:
                    booked_seats.add(seat_name)
        duplicate_seats = [seat for seat in selected_seats if seat.strip().upper() in booked_seats]
        if duplicate_seats:
            return jsonify({"error": f"Seats already booked: {', '.join(duplicate_seats)}"}), 400

        cursor = connection.execute(
            """
            INSERT INTO bookings (
                booking_code, user_id, bus_id, passenger_name, phone, email, gender,
                age, citizenship, special_request, seats, payment_method,
                total_amount, status, pickup_point, drop_point
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                None,
                session["user_id"],
                bus_id,
                (passenger.get("fullname") or "").strip(),
                (passenger.get("phone") or "").strip(),
                (passenger.get("email") or "").strip(),
                (passenger.get("gender") or "").strip(),
                passenger.get("age") or None,
                (passenger.get("citizenship") or "").strip(),
                (passenger.get("request") or "").strip(),
                ", ".join(selected_seats),
                payment_method,
                total_amount,
                "Confirmed",
                pickup_point,
                drop_point,
            ),
        )
        booking_id = cursor.lastrowid
        booking_code = f"TG{booking_id:06d}"
        connection.execute("UPDATE bookings SET booking_code = ? WHERE id = ?", (booking_code, booking_id))
        connection.execute("UPDATE buses SET available_seats = available_seats - ? WHERE id = ?", (seat_count, bus_id))
        connection.commit()

    return jsonify({"booking": {"id": booking_id, "booking_code": booking_code, "status": "Confirmed", "total_amount": total_amount}}), 201


@app.route("/api/admin/dashboard")
def api_admin_dashboard():
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    data = admin_dashboard_data()
    return jsonify(
        {
            "metrics": row_to_dict(data["metrics"]),
            "recent_bookings": [row_to_dict(row) for row in data["recent_bookings"]],
            "recent_users": [row_to_dict(row) for row in data["recent_users"]],
            "recent_buses": [row_to_dict(row) for row in data["recent_buses"]],
            "top_routes": [row_to_dict(row) for row in data["top_routes"]],
            "status_counts": data["status_counts"],
            "gender_counts": data["gender_counts"],
            "booking_trends": {
                "year": [row_to_dict(row) for row in data["booking_trends"]["year"]],
                "month": [row_to_dict(row) for row in data["booking_trends"]["month"]],
                "week": [row_to_dict(row) for row in data["booking_trends"]["week"]],
            },
        }
    )


@app.route("/api/admin/users", methods=["GET", "POST"])
def api_admin_users():
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    if request.method == "GET":
        return jsonify({"users": [row_to_dict(row) for row in fetch_users()]})

    data = request.get_json(silent=True) or {}
    try:
        with get_db() as connection:
            cursor = connection.execute(
                """
                INSERT INTO users (fullname, email, password, phone, gender, age, address)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    (data.get("fullname") or "").strip(),
                    (data.get("email") or "").strip().lower(),
                    data.get("password") or "",
                    (data.get("phone") or "").strip(),
                    (data.get("gender") or "").strip(),
                    data.get("age") or None,
                    (data.get("address") or "").strip(),
                ),
            )
            connection.commit()
        return jsonify({"id": cursor.lastrowid}), 201
    except sqlite3.IntegrityError:
        return jsonify({"error": "Email already exists."}), 400


@app.route("/api/admin/users/<int:user_id>", methods=["PUT", "DELETE"])
def api_admin_user_detail(user_id):
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    with get_db() as connection:
        if request.method == "DELETE":
            count = connection.execute("SELECT COUNT(*) AS count FROM bookings WHERE user_id = ?", (user_id,)).fetchone()["count"]
            if count:
                return jsonify({"error": "This user has bookings and cannot be deleted."}), 400
            connection.execute("DELETE FROM users WHERE id = ?", (user_id,))
            connection.commit()
            return jsonify({"ok": True})

        data = request.get_json(silent=True) or {}
        existing = connection.execute("SELECT password FROM users WHERE id = ?", (user_id,)).fetchone()
        if not existing:
            return jsonify({"error": "User not found."}), 404
        connection.execute(
            """
            UPDATE users
            SET fullname = ?, email = ?, password = ?, phone = ?, gender = ?, age = ?, address = ?
            WHERE id = ?
            """,
            (
                (data.get("fullname") or "").strip(),
                (data.get("email") or "").strip().lower(),
                data.get("password") or existing["password"],
                (data.get("phone") or "").strip(),
                (data.get("gender") or "").strip(),
                data.get("age") or None,
                (data.get("address") or "").strip(),
                user_id,
            ),
        )
        connection.commit()
    return jsonify({"ok": True})


@app.route("/api/admin/buses", methods=["GET", "POST"])
def api_admin_buses():
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    if request.method == "GET":
        return jsonify({"buses": [row_to_dict(row) for row in fetch_buses()]})

    data = request.form if request.form else (request.get_json(silent=True) or {})
    image = save_image_upload(request.files.get("image"), "buses")
    with get_db() as connection:
        cursor = connection.execute(
            """
            INSERT INTO buses (from_city, to_city, travel_date, bus_name, departure_time, arrival_time, price, available_seats, image)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                (data.get("from_city") or "").strip(),
                (data.get("to_city") or "").strip(),
                (data.get("travel_date") or "").strip(),
                (data.get("bus_name") or "").strip(),
                (data.get("departure_time") or "").strip(),
                (data.get("arrival_time") or "").strip(),
                int(data.get("price") or 0),
                int(data.get("available_seats") or 0),
                image,
            ),
        )
        connection.commit()
    return jsonify({"id": cursor.lastrowid}), 201


@app.route("/api/admin/buses/<int:bus_id>", methods=["PUT", "DELETE"])
def api_admin_bus_detail(bus_id):
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    with get_db() as connection:
        if request.method == "DELETE":
            if bus_booking_count(bus_id):
                return jsonify({"error": "This bus has bookings and cannot be deleted."}), 400
            connection.execute("DELETE FROM buses WHERE id = ?", (bus_id,))
            connection.commit()
            return jsonify({"ok": True})

        data = request.form if request.form else (request.get_json(silent=True) or {})
        image = save_image_upload(request.files.get("image"), "buses")
        connection.execute(
            """
            UPDATE buses
            SET from_city = ?, to_city = ?, travel_date = ?, bus_name = ?, departure_time = ?,
                arrival_time = ?, price = ?, available_seats = ?, image = COALESCE(?, image)
            WHERE id = ?
            """,
            (
                (data.get("from_city") or "").strip(),
                (data.get("to_city") or "").strip(),
                (data.get("travel_date") or "").strip(),
                (data.get("bus_name") or "").strip(),
                (data.get("departure_time") or "").strip(),
                (data.get("arrival_time") or "").strip(),
                int(data.get("price") or 0),
                int(data.get("available_seats") or 0),
                image,
                bus_id,
            ),
        )
        connection.commit()
    return jsonify({"ok": True})


@app.route("/api/admin/routes", methods=["GET", "POST"])
def api_admin_routes():
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    if request.method == "GET":
        return jsonify({"routes": [row_to_dict(row) for row in fetch_routes()]})

    data = request.form if request.form else (request.get_json(silent=True) or {})
    image = save_image_upload(request.files.get("image"), "routes")
    with get_db() as connection:
        try:
            cursor = connection.execute(
                "INSERT INTO routes (from_city, to_city, base_price, image) VALUES (?, ?, ?, ?)",
                (
                    (data.get("from_city") or "").strip(),
                    (data.get("to_city") or "").strip(),
                    int(data.get("base_price")) if data.get("base_price") not in (None, "") else None,
                    image,
                ),
            )
            connection.commit()
        except sqlite3.IntegrityError:
            return jsonify({"error": "This route already exists."}), 400
    return jsonify({"id": cursor.lastrowid}), 201


@app.route("/api/admin/routes/<int:route_id>", methods=["PUT", "DELETE"])
def api_admin_route_detail(route_id):
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    with get_db() as connection:
        if request.method == "DELETE":
            route = connection.execute("SELECT * FROM routes WHERE id = ?", (route_id,)).fetchone()
            if not route:
                return jsonify({"error": "Route not found."}), 404
            count = connection.execute(
                "SELECT COUNT(*) AS count FROM buses WHERE from_city = ? AND to_city = ?",
                (route["from_city"], route["to_city"]),
            ).fetchone()["count"]
            if count:
                return jsonify({"error": "This route still has scheduled buses."}), 400
            connection.execute("DELETE FROM routes WHERE id = ?", (route_id,))
            connection.commit()
            return jsonify({"ok": True})

        data = request.form if request.form else (request.get_json(silent=True) or {})
        image = save_image_upload(request.files.get("image"), "routes")
        connection.execute(
            "UPDATE routes SET from_city = ?, to_city = ?, base_price = ?, image = COALESCE(?, image) WHERE id = ?",
            (
                (data.get("from_city") or "").strip(),
                (data.get("to_city") or "").strip(),
                int(data.get("base_price")) if data.get("base_price") not in (None, "") else None,
                image,
                route_id,
            ),
        )
        connection.commit()
    return jsonify({"ok": True})


@app.route("/api/admin/bookings", methods=["GET"])
def api_admin_bookings():
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    status = (request.args.get("status") or "").strip()
    bookings = [row_to_dict(row) for row in fetch_all_bookings()]
    if status:
        bookings = [booking for booking in bookings if booking["status"] == status]
    return jsonify({"bookings": bookings})


@app.route("/api/admin/bookings/<int:booking_id>", methods=["PATCH", "DELETE"])
def api_admin_booking_detail(booking_id):
    if not api_admin_required():
        return jsonify({"error": "Admin login required."}), 401
    with get_db() as connection:
        booking = connection.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
        if not booking:
            return jsonify({"error": "Booking not found."}), 404
        if request.method == "DELETE":
            reconcile_seats_for_status(connection, booking, "Cancelled")
            connection.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
            connection.commit()
            return jsonify({"ok": True})

        data = request.get_json(silent=True) or {}
        status = (data.get("status") or "").strip()
        if status not in ("Confirmed", "Completed", "Pending", "Cancelled"):
            return jsonify({"error": "Invalid status."}), 400
        reconcile_seats_for_status(connection, booking, status)
        connection.execute("UPDATE bookings SET status = ? WHERE id = ?", (status, booking_id))
        connection.commit()
    return jsonify({"ok": True})


@app.route("/assets/<path:filename>")
def client_assets(filename):
    if not client_is_built():
        abort(404)
    return send_from_directory(os.path.join(CLIENT_DIST_DIR, "assets"), filename)


@app.route("/images/<path:filename>")
def client_images(filename):
    if not client_is_built():
        abort(404)
    return send_from_directory(os.path.join(CLIENT_DIST_DIR, "images"), filename)


@app.route("/buses")
@app.route("/signup")
def client_public_pages():
    return serve_client_app()


@app.route("/app")
@app.route("/app/<path:path>")
def client_fallback(path=None):
    return serve_client_app()


if __name__ == "__main__":
    ensure_client_build()
    app.run(debug=True)
