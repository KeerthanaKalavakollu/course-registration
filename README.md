# University Course Registration & Academic Management System
### Full-Stack DBMS Project (MERN with Official MongoDB Node.js Driver)

A complete, production-grade academic management and course registration web application built from a normalized relational schema and Entity-Relationship (ER) model.

---

## 🌟 Key Features

- **Strict DBMS Integrity & Normalization**: Models 7 core academic collections (`departments`, `faculty`, `students`, `courses`, `semesters`, `courseOfferings`, `registrations`) plus `users` for RBAC.
- **No ORM/ODM (Official MongoDB Driver)**: Uses the native `mongodb` Node.js driver with connection pooling (`MongoClient`) and zero ORM overhead.
- **Duplicate Registration Prevention**: MongoDB Compound Unique Index `uq_student_offering` on `{ studentId: 1, offeringId: 1 }` rejects duplicate course enrollments with error code `11000` (HTTP 409).
- **JSON Schema Validation**: MongoDB server-side `$jsonSchema` validators enforce field types, required properties, and marks range limits `[0, 100]`.
- **Relational Joins via Aggregation Pipelines**: Replaces SQL equi-joins with multi-stage `$lookup`, `$unwind`, and `$project` aggregations.
- **Role-Based Access Control (RBAC)**: Secure JWT authentication with bcrypt password hashing across three dedicated roles:
  - **Administrator**: Complete CRUD control over departments, faculty, students, courses, semesters, and offerings.
  - **Faculty**: Section management and student grade entry with automatic letter grade calculation.
  - **Student**: Course catalog browsing, real-time course registration, and cumulative GPA / transcript tracking.
- **Interactive Database Demo Page**: Live showcase of MongoDB collection stats, indexes, and side-by-side SQL vs. MongoDB aggregation queries.
- **Modern Responsive UI**: Dark/Light mode, Tailwind CSS styling, Lucide React icons, and Recharts analytics dashboards.

---

## 🏛️ System Architecture

```mermaid
graph TD
    Client["React Frontend (Vite + Tailwind CSS)<br/>Port 5173"]
    Proxy["Vite Proxy (/api)"]
    Server["Express.js REST API Server<br/>Port 5001"]
    Auth["JWT + bcrypt RBAC Middleware"]
    Driver["Official MongoDB Node.js Driver (mongodb)"]
    DB[("Local MongoDB Community Server<br/>universityDB • Port 27017")]

    Client -->|HTTP / Axios| Proxy
    Proxy --> Server
    Server --> Auth
    Auth --> Driver
    Driver --> DB
```

---

## 🔑 Demo Credentials

All demo accounts are pre-seeded in `universityDB.users` with bcrypt password hashes. One-click autofill chips are available directly on the login screen (`/login`).

| Role | Name | Email | Password | ID Reference |
| :--- | :--- | :--- | :--- | :--- |
| **Administrator** | System Administrator | `admin@univ.edu` | `Admin@123` | System Admin |
| **Faculty** | Dr. Neha Verma | `neha.verma@univ.edu` | `Faculty@123` | Faculty ID: `201` (CS Dept) |
| **Faculty** | Dr. Arjun Mehta | `arjun.mehta@univ.edu` | `Faculty@123` | Faculty ID: `202` (EC Dept) |
| **Student** | Aarav Sharma | `aarav.sharma@univ.edu` | `Student@123` | Student ID: `25001` (B.Tech CS) |
| **Student** | Palak Gupta | `palak.gupta@univ.edu` | `Student@123` | Student ID: `25002` (B.Tech EC) |

---

## 🛠️ Technology Stack

- **Frontend**:
  - React 18 (Vite)
  - Tailwind CSS
  - React Router DOM v6
  - Axios (with JWT interceptor)
  - Lucide React Icons
  - Recharts (Analytical charts)
- **Backend**:
  - Node.js (v18+)
  - Express.js
  - Official MongoDB Node.js Driver (`mongodb` v6.x)
  - `bcryptjs` for secure password hashing
  - `jsonwebtoken` (JWT) for authentication
  - `cors` and `dotenv`
- **Database**:
  - Local MongoDB Community Server (v6.0+)
  - Database Name: `universityDB`
  - MongoDB Shell (`mongosh`)

---

## 🚀 Quick Start & Setup Guide

### 1. Prerequisites
Ensure you have the following installed on your local machine:
- Node.js (v18 or higher) and npm
- Local MongoDB Community Server running on `mongodb://127.0.0.1:27017`
- MongoDB Shell (`mongosh`)

Verify MongoDB is running:
```bash
mongosh --eval "db.runCommand({ ping: 1 })"
```

### 2. Database Initialization & Seeding
Initialize the `universityDB` database, collections, indexes, validators, and sample academic dataset:
```bash
mongosh database/setup.js
```

Verify all 10 DA2 relational queries and duplicate rejection:
```bash
mongosh database/queries.js
```

### 3. Backend Setup
Navigate to the `server` directory and install dependencies (if not already installed):
```bash
cd server
npm install
```

Start the backend server (starts on port `5001`):
```bash
npm start
# or for development with auto-reload:
npm run dev
```

Verify backend health:
```bash
curl http://localhost:5001/api/health
```

### 4. Frontend Setup
In a new terminal window, navigate to the `client` directory and install dependencies:
```bash
cd client
npm install
```

Start the Vite development server:
```bash
npm run dev
```
Open your browser and navigate to: **`http://localhost:5173`**

---

## 📚 REST API Reference

All protected endpoints require an `Authorization: Bearer <JWT>` header.

### Authentication (`/api/auth`)
- `POST /api/auth/login` — Authenticate user and obtain JWT token
- `POST /api/auth/register` — Create a Student or Faculty account and associated academic record
- `POST /api/auth/logout` — Invalidate user session
- `GET /api/auth/me` — Retrieve current authenticated user profile

### Sign Up testing

1. Start the local MongoDB service, backend (`cd server && npm start`), and frontend (`cd client && npm run dev`). Open `http://localhost:5173/login`, choose **Sign Up**, and submit a Student account with a unique email, phone, date of birth, and address. Faculty signup requires a phone number.
2. Confirm the success message redirects to Sign In, then sign in with the new email and password. The registration response never includes the password hash.
3. Try submitting the same email again; the API returns HTTP `409`. Try an invalid email, mismatched passwords, or a password under 8 characters; each returns HTTP `400`. A request with role `ADMIN` returns HTTP `403`.
4. To exercise the API directly, send `POST http://localhost:5001/api/auth/register` with JSON such as:

   ```json
   {
     "name": "Test Student",
     "email": "unique-test-address@univ.edu",
     "password": "ExamplePass123",
     "confirmPassword": "ExamplePass123",
     "role": "STUDENT",
     "phoneNo": "5551234567",
     "gender": "Other",
     "dob": "2004-02-03",
     "address": { "street": "42 Campus Road", "city": "Jaipur", "state": "Rajasthan", "pin": "302001" }
   }
   ```

The users collection already has the unique `email` index created by `database/setup.js`; registration stores lowercased, trimmed emails so all newly created accounts use that index consistently. The setup script drops and reseeds collections, so do not run it against a database whose existing records must be preserved.

### Departments (`/api/departments`)
- `GET /api/departments` — List all departments with faculty and student counts
- `GET /api/departments/:id` — Get single department details
- `POST /api/departments` — Create new department (*Admin only*)
- `PUT /api/departments/:id` — Update department (*Admin only*)
- `DELETE /api/departments/:id` — Safe delete department (*Admin only*)

### Faculty (`/api/faculty`)
- `GET /api/faculty` — List all faculty members with department join
- `GET /api/faculty/:id` — Get single faculty details and assigned offerings
- `POST /api/faculty` — Add new faculty member (*Admin only*)
- `PUT /api/faculty/:id` — Update faculty profile (*Admin only*)
- `DELETE /api/faculty/:id` — Remove faculty member (*Admin only*)

### Students (`/api/students`)
- `GET /api/students` — List students with department details
- `GET /api/students/:id` — Get student profile, composite address, and course registrations
- `POST /api/students` — Enroll new student (*Admin only*)
- `PUT /api/students/:id` — Update student information (*Admin only*)
- `DELETE /api/students/:id` — Remove student record (*Admin only*)

### Courses (`/api/courses`)
- `GET /api/courses` — List all academic courses with credit information
- `GET /api/courses/:id` — Get course details and active sections
- `POST /api/courses` — Add new course (*Admin only*)
- `PUT /api/courses/:id` — Update course (*Admin only*)
- `DELETE /api/courses/:id` — Remove course (*Admin only*)

### Semesters (`/api/semesters`)
- `GET /api/semesters` — List academic semesters and terms
- `POST /api/semesters` — Create new academic term (*Admin only*)
- `PUT /api/semesters/:id` — Update semester (*Admin only*)
- `DELETE /api/semesters/:id` — Remove semester (*Admin only*)

### Course Offerings (`/api/offerings`)
- `GET /api/offerings` — List offerings with course, faculty, semester, and enrollment count joins
- `GET /api/offerings/:id` — Get single offering details
- `POST /api/offerings` — Schedule new course offering (*Admin only*)
- `PUT /api/offerings/:id` — Update offering schedule or classroom (*Admin only*)
- `DELETE /api/offerings/:id` — Remove offering (*Admin only*)

### Registrations & Grading (`/api/registrations`)
- `GET /api/registrations` — List all registrations with full multi-collection joins (*Admin only*)
- `GET /api/registrations/student/:studentId` — List student course registrations and grades (*Student/Admin*)
- `GET /api/registrations/offering/:offeringId` — List enrolled students in an offering section (*Faculty/Admin*)
- `POST /api/registrations` — Register student into course offering (enforces duplicate rejection)
- `PATCH /api/registrations/:id/marks` — Record student marks `[0, 100]` and auto-compute grade (*Faculty/Admin*)
- `PATCH /api/registrations/:id/status` — Update registration status (`Completed`, `Registered`, `Dropped`)
- `DELETE /api/registrations/:id` — Drop registration

### Analytics & Database Demo
- `GET /api/dashboard/stats` — High-level collection totals and enrollment counts
- `GET /api/dashboard/charts` — Aggregated charts for department distribution, enrollment trends, grade spread
- `GET /api/database-demo/summary` — Collection storage statistics and document counts
- `GET /api/database-demo/indexes` — Active database indexes and uniqueness constraints
- `GET /api/database-demo/aggregations` — Demonstrations of complex multi-table `$lookup` queries

---

## 🧪 Testing & Verification

### Running Automated Verification Scripts
A suite of tests can be executed against the live system:

1. **Verify Database Indexes & Constraints in mongosh**:
   ```bash
   mongosh universityDB --eval "db.registrations.getIndexes()"
   ```
   *Expected: Compound unique index `uq_student_offering` on `{ studentId: 1, offeringId: 1 }`.*

2. **Test Authentication Endpoint**:
   ```bash
   curl -X POST http://localhost:5001/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@univ.edu","password":"Admin@123"}'
   ```
   *Expected: HTTP 200 with JWT token and Admin payload.*

3. **Test Duplicate Registration Protection**:
   ```bash
   # Attempt to register student 25001 in offering 501 (already enrolled)
   curl -X POST http://localhost:5001/api/registrations \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TOKEN>" \
     -d '{"studentId":25001,"offeringId":501}'
   ```
   *Expected: HTTP 409 Conflict with duplicate enrollment error message.*

4. **Test Grade Boundary Validation**:
   ```bash
   # Attempt to enter invalid marks (> 100)
   curl -X PATCH http://localhost:5001/api/registrations/601/marks \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TOKEN>" \
     -d '{"marks":105}'
   ```
   *Expected: HTTP 400 Bad Request with marks boundary error.*

---

## 📁 Project Structure

```
dbms project/
├── COMPARATIVE_ANALYSIS.md     # In-depth MongoDB vs RDBMS Technical Analysis
├── DATABASE_DESIGN.md          # Formal ER-to-MongoDB mapping & Normalization
├── README.md                   # System documentation & setup guide
├── database/
│   ├── setup.js                # mongosh script: collections, JSON schemas, indexes & seed data
│   └── queries.js              # mongosh script: 10 DA2 relational queries & aggregate pipelines
├── server/
│   ├── .env                    # Port 5001, MongoDB URI, JWT Secret
│   ├── config/
│   │   └── db.js               # Official MongoDB MongoClient connection
│   ├── controllers/            # Academic business logic & error handling
│   ├── middleware/             # JWT auth, RBAC, error handlers
│   ├── routes/                 # REST API route declarations
│   └── server.js               # Express application entry point
└── client/
    ├── src/
    │   ├── components/         # Modals, Navbar, Sidebar, AlertBanner, ProtectedRoute
    │   ├── context/            # AuthContext, ThemeContext
    │   ├── layouts/            # DashboardLayout
    │   ├── pages/              # 15 Complete Academic & Management Pages
    │   └── services/           # Axios API service definitions
    ├── vite.config.js          # Port 5173 with /api proxy to Port 5001
    └── package.json
```

---

## 📜 Academic Compliance

This system complies with:
- **DA1 Chen ER Diagram**: Correct modeling of Entities, Attributes, Relationships, and Cardinalities.
- **DA2 Relational Report**: Complete normalization (1NF, 2NF, 3NF, BCNF) preserved via referenced schemas.
- **Strict Academic Constraint**: Uses local MongoDB Community Server and official driver only; strictly zero Atlas, Mongoose, or Firebase.
