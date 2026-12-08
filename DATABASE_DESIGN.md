# University Course Registration and Academic Management System
## Comprehensive Database Design & Implementation Specification (DA2 to MongoDB Mapping)

**Course / Project**: DBMS Mini-Project  
**Title**: University Course Registration and Academic Management System  
**Design Reference**: DA1 Conceptual ER Modeling & DA2 Relational Normalization & SQL Implementation  
**Target Database Engine**: Local MongoDB Community Server (v8.x/v7.x) via official MongoDB Node.js Driver & Mongoose ODM  
**Authors**: Kalavakollu Keerthana (25BCE5085), Palak Mitharwal (25BCE1958)  

---

## 1. Executive Summary & Architectural Overview

The **University Course Registration and Academic Management System** is a full-stack DBMS application engineered to manage core academic operations: department administration, faculty workload assignments, student lifecycle records, curriculum/course definitions, semester scheduling, section-wise course offerings, course registrations, and grade management.

### Conceptual Truth & Academic Integrity
In the preliminary stages of this project (DA1 & DA2), the academic domain was rigorously modeled using **Chen Notation ER Diagrams** and normalized through **1NF, 2NF, 3NF, and Boyce-Codd Normal Form (BCNF / 3.5NF)**. The relational implementation was proven in Oracle SQL / PL-SQL with foreign key constraints, unique composite constraints, cursors, and triggers.

This document formalizes the mapping of that relational academic architecture into a **Local MongoDB Community Server** database (`university_db`). The database design **preserves relational normalization principles** (preventing data redundancy, update anomalies, insertion anomalies, and deletion anomalies) by employing **explicit reference fields** and **MongoDB aggregation `$lookup` pipelines**, while taking advantage of document capabilities for composite attributes (such as Student Address).

---

## 2. Chen ER Diagram Mapping to MongoDB Collections

The conceptual model defines **7 fundamental entities** and their relationships:

```
  +------------------+         (employs 1:N)         +------------------+
  |    DEPARTMENT    |<------------------------------|     FACULTY      |
  +------------------+                               +------------------+
        |          |                                      |          |
        |          | (offers 1:N)                         |          | (teaches 1:N)
        |          v                                      |          v
        |   +------------------+                          |   +------------------+
        |   |      COURSE      |                          |   | COURSE_OFFERING  |
        |   +------------------+                          |   +------------------+
        |          | (offered-as 1:N)                     |       ^          ^
        |          +--------------------------------------+-------+          |
        |                                                            | (offered-in N:1)
        | (admits 1:N)                                               |
        v                                                    +------------------+
  +------------------+         (belongs-to 1:N)              |     SEMESTER     |
  |     STUDENT      |-------------------------------------> +------------------+
  +------------------+                                               |
        |                                                            |
        | (registers 1:N)                                            | (enrolled-in N:1)
        v                                                            v
  +---------------------------------------------------------------------+
  |                             REGISTRATION                            |
  |       (Associative Entity resolving Student <M:N> Offering)        |
  +---------------------------------------------------------------------+
```

### The Seven Academic Collections

| # | Collection Name | Entity Type | Primary Key Field (`PK`) | Foreign Key References (`FK`) | Relational Counterpart |
|---|---|---|---|---|---|
| 1 | `departments` | Strong Entity | `departmentId` (Number) | None | `Department` Table |
| 2 | `faculty` | Strong Entity | `facultyId` (Number) | `departmentId` -> `departments` | `Faculty` Table |
| 3 | `students` | Strong Entity | `studentId` (Number) | `departmentId` -> `departments`, `facultyId` (Advisor) | `Student` Table |
| 4 | `courses` | Strong Entity | `courseId` (Number) | `departmentId` -> `departments` | `Course` Table |
| 5 | `semesters` | Strong Entity | `semesterId` (Number) | None | `Semester` Table |
| 6 | `courseOfferings` | Associative / Weak Instance | `offeringId` (Number) | `courseId` -> `courses`, `facultyId` -> `faculty`, `semesterId` -> `semesters` | `Course_Offering` Table |
| 7 | `registrations` | Associative Entity (M:N) | `registrationId` (Number) | `studentId` -> `students`, `offeringId` -> `courseOfferings` | `Registration` Table |

---

## 3. Detailed Collection Schemas & Attribute Specifications

Each document retains MongoDB's default internal `_id` (BSON ObjectId), while preserving the **exact domain numeric IDs** (`departmentId`, `facultyId`, `studentId`, `courseId`, `semesterId`, `offeringId`, `registrationId`) from the DA2 project specification.

### 3.1. Collection: `departments`
Stores academic department data.

* **Schema Definition**:
```javascript
{
  _id: ObjectId,                     // Internal MongoDB ObjectID
  departmentId: Number,              // PK equivalent, e.g. 101 (Unique, Required, Index: 1)
  departmentName: String,            // Name of department, e.g. "Computer Science and Engineering"
  hodName: String,                   // Head of Department, e.g. "Dr. Anil Sharma"
  officeLocation: String,            // Office block/room, e.g. "Block A"
  createdAt: Date,
  updatedAt: Date
}
```

* **Constraints & Indexes**:
  * `departmentId`: Unique index `{ departmentId: 1 }, { unique: true }`
  * `departmentName`: Unique index `{ departmentName: 1 }, { unique: true }`

---

### 3.2. Collection: `faculty`
Stores faculty members belonging to departments.

* **Schema Definition**:
```javascript
{
  _id: ObjectId,                     // Internal MongoDB ObjectID
  facultyId: Number,                 // PK equivalent, e.g. 201 (Unique, Required, Index: 1)
  facultyName: String,               // e.g. "Dr. Neha Verma" (Required)
  designationId: String,             // e.g. "PROF01", "ASSOC01", "ASST01" (Required)
  email: String,                     // Unique email, e.g. "neha.verma@univ.edu"
  phoneNo: String,                   // Contact number, e.g. "9876501001"
  departmentId: Number,              // FK -> departments.departmentId (Required, Index: 1)
  createdAt: Date,
  updatedAt: Date
}
```

* **Constraints & Indexes**:
  * `facultyId`: Unique index `{ facultyId: 1 }, { unique: true }`
  * `email`: Unique index `{ email: 1 }, { unique: true }`
  * `departmentId`: Index `{ departmentId: 1 }` (optimizes department faculty lookups)

---

### 3.3. Collection: `students`
Stores admitted student details. Implements composite address modeling.

* **Schema Definition**:
```javascript
{
  _id: ObjectId,                     // Internal MongoDB ObjectID
  studentId: Number,                 // PK equivalent, e.g. 25001 (Unique, Required, Index: 1)
  studentName: String,               // e.g. "Aarav Sharma" (Required)
  gender: String,                    // "Male" | "Female" | "Other" (Required)
  dob: Date,                         // Date of Birth, e.g. ISODate("2006-04-15T00:00:00Z")
  email: String,                     // Unique email, e.g. "aarav.sharma@univ.edu"
  phoneNo: String,                   // e.g. "9876510001"
  address: {                         // Composite Address Attribute (1NF subdocument)
    street: String,                  // e.g. "12 MG Road"
    city: String,                    // e.g. "Jaipur"
    state: String,                   // e.g. "Rajasthan"
    pin: String                      // e.g. "302001"
  },
  admissionYear: Number,             // e.g. 2025 (Required)
  departmentId: Number,              // FK -> departments.departmentId (Required, Index: 1)
  facultyId: Number,                 // FK -> faculty.facultyId (Optional Advisor/Mentor)
  createdAt: Date,
  updatedAt: Date
}
```

* **Constraints & Indexes**:
  * `studentId`: Unique index `{ studentId: 1 }, { unique: true }`
  * `email`: Unique index `{ email: 1 }, { unique: true }`
  * `departmentId`: Index `{ departmentId: 1 }`
  * `address.city`: Index `{ "address.city": 1 }` (for geographic queries)

---

### 3.4. Collection: `courses`
Stores permanent catalog information for courses offered by departments.

* **Schema Definition**:
```javascript
{
  _id: ObjectId,                     // Internal MongoDB ObjectID
  courseId: Number,                  // PK equivalent, e.g. 301 (Unique, Required, Index: 1)
  courseName: String,                // e.g. "Database Systems" (Required)
  credits: Number,                   // e.g. 3 or 4 (Required, min: 1, max: 6)
  departmentId: Number,              // FK -> departments.departmentId (Required, Index: 1)
  createdAt: Date,
  updatedAt: Date
}
```

* **Constraints & Indexes**:
  * `courseId`: Unique index `{ courseId: 1 }, { unique: true }`
  * `departmentId`: Index `{ departmentId: 1 }`

---

### 3.5. Collection: `semesters`
Stores academic semesters and date schedules.

* **Schema Definition**:
```javascript
{
  _id: ObjectId,                     // Internal MongoDB ObjectID
  semesterId: Number,                // PK equivalent, e.g. 401 (Unique, Required, Index: 1)
  semesterName: String,              // e.g. "Semester 1", "Semester 2" (Required)
  academicYear: String,              // e.g. "2025-26", "2026-27" (Required)
  startDate: Date,                   // ISODate("2025-07-15T00:00:00Z")
  endDate: Date,                     // ISODate("2025-12-15T00:00:00Z")
  createdAt: Date,
  updatedAt: Date
}
```

* **Constraints & Indexes**:
  * `semesterId`: Unique index `{ semesterId: 1 }, { unique: true }`
  * Compound index `{ semesterName: 1, academicYear: 1 }, { unique: true }`

---

### 3.6. Collection: `courseOfferings`
Represents an actionable offering instance of a course in a given semester, handled by a specific faculty member.

* **Schema Definition**:
```javascript
{
  _id: ObjectId,                     // Internal MongoDB ObjectID
  offeringId: Number,                // PK equivalent, e.g. 501 (Unique, Required, Index: 1)
  courseId: Number,                  // FK -> courses.courseId (Required, Index: 1)
  facultyId: Number,                 // FK -> faculty.facultyId (Required, Index: 1)
  semesterId: Number,                // FK -> semesters.semesterId (Required, Index: 1)
  section: String,                   // e.g. "A", "B" (Required)
  classroom: String,                 // e.g. "Room A101" (Required)
  timeSlot: String,                  // e.g. "09:00-10:00" (Required)
  createdAt: Date,
  updatedAt: Date
}
```

* **Constraints & Indexes**:
  * `offeringId`: Unique index `{ offeringId: 1 }, { unique: true }`
  * Foreign key indexes: `{ courseId: 1 }`, `{ facultyId: 1 }`, `{ semesterId: 1 }`
  * Classroom conflict index: `{ classroom: 1, timeSlot: 1, semesterId: 1 }`
  * Faculty conflict index: `{ facultyId: 1, timeSlot: 1, semesterId: 1 }`

---

### 3.7. Collection: `registrations`
Acts as the **Associative Entity** resolving the Many-to-Many ($M:N$) relationship between `students` and `courseOfferings`.

* **Schema Definition**:
```javascript
{
  _id: ObjectId,                     // Internal MongoDB ObjectID
  registrationId: Number,            // PK equivalent, e.g. 601 (Unique, Required, Index: 1)
  studentId: Number,                 // FK -> students.studentId (Required, Index: 1)
  offeringId: Number,                // FK -> courseOfferings.offeringId (Required, Index: 1)
  registrationDate: Date,            // e.g. ISODate("2026-07-20T00:00:00Z")
  status: String,                    // "Completed" | "Registered" | "Dropped" (Required)
  marks: Number,                     // Decimal/Float (0 <= marks <= 100)
  grade: String,                     // "A+", "A", "B+", "B", "C", "F"
  createdAt: Date,
  updatedAt: Date
}
```

* **Constraints & Indexes**:
  * `registrationId`: Unique index `{ registrationId: 1 }, { unique: true }`
  * **Duplicate Registration Prevention (Compound Unique Index)**:
    `{ studentId: 1, offeringId: 1 }, { unique: true }`
    *(Equivalent to SQL: `CONSTRAINT uq_student_offering UNIQUE (Student_ID, Offering_ID)`)*
  * `studentId`: Index `{ studentId: 1 }`
  * `offeringId`: Index `{ offeringId: 1 }`

---

## 4. Normalization Analysis & Preservation (UNF to BCNF)

The DA2 report details the systematic normalization from Unnormalized Form (UNF) through First (1NF), Second (2NF), Third (3NF), and Boyce-Codd Normal Form (BCNF / 3.5NF). Here is how MongoDB preserves these rigorous guarantees:

```
[UNF: Flat records with repeating course & registration arrays, composite address]
                              │
                              ▼  (Decompose repeating groups into separate collections,
                                  Address into atomic/subdocument structure)
[1NF: departments, faculty, students, courses, semesters, courseOfferings, registrations]
                              │
                              ▼  (All PKs are single-attribute IDs: departmentId, facultyId, etc.
                                  No non-key attribute partially depends on a candidate key)
[2NF: Zero Partial Dependencies]
                              │
                              ▼  (Transitive dependencies removed: Department details moved out
                                  of Student & Course; Course & Faculty details moved out of Offering)
[3NF: Zero Transitive Dependencies]
                              │
                              ▼  (For every non-trivial functional dependency X -> Y, X is a superkey)
[BCNF / 3.5NF: Fully Normalized Academic Domain]
```

### 1NF Preservation
- **Atomic Values**: In relational 1NF, every attribute must be atomic. The composite address attribute was decomposed into `Street`, `City`, `State`, and `PIN`. In MongoDB, storing this as a structured subdocument `address: { street, city, state, pin }` maintains atomic sub-fields while preserving conceptual cohesion.
- **No Repeating Groups**: In UNF, registrations and offerings were embedded arrays inside student records. In 1NF and in this MongoDB design, repeating registration groups are decomposed into a dedicated `registrations` collection.

### 2NF Preservation
- **No Partial Dependencies**: A relation is in 2NF if it is in 1NF and no non-key attribute is dependent on a proper subset of any composite candidate key.
- Since all primary keys in our academic database are single-attribute numeric IDs (`departmentId`, `facultyId`, `studentId`, `courseId`, `offeringId`, `semesterId`, `registrationId`), partial dependency is mathematically impossible. Every non-key field depends on the entire primary key.

### 3NF Preservation
- **No Transitive Dependencies**: Non-key attributes must depend directly and only on candidate keys ($X \rightarrow Y$ where $Y$ is not transitively dependent via non-key $Z$).
  - `students` does not store `departmentName` or `hodName`—it references `departmentId`.
  - `courseOfferings` does not store `courseName` or `credits`—it references `courseId`.
  - `registrations` does not duplicate `courseName`, `studentName`, or `classroom`—it references `studentId` and `offeringId`.
  - Transitive duplication is eliminated, ensuring updates to a course name or department head occur in exactly one document.

### BCNF (Boyce-Codd Normal Form) Preservation
- For every non-trivial functional dependency $X \rightarrow Y$, the determinant $X$ is a superkey:
  - `departmentId -> departmentName, hodName, officeLocation` (departmentId is PK)
  - `facultyId -> facultyName, designationId, email, phoneNo, departmentId` (facultyId is PK)
  - `studentId -> studentName, gender, dob, email, phoneNo, address, admissionYear, departmentId` (studentId is PK)
  - `courseId -> courseName, credits, departmentId` (courseId is PK)
  - `offeringId -> section, classroom, timeSlot, facultyId, courseId, semesterId` (offeringId is PK)
  - `semesterId -> semesterName, academicYear, startDate, endDate` (semesterId is PK)
  - `registrationId -> studentId, offeringId, registrationDate, status, marks, grade` (registrationId is PK)
  - All determinants are candidate superkeys. Hence, BCNF is fully satisfied in MongoDB.

---

## 5. Relationship Cardinality & MongoDB Implementation Strategy

```
+--------------------+---------------------+--------------------+------------------------------------------+
| Relationship       | Related Entities    | Cardinality        | MongoDB Implementation Pattern           |
+--------------------+---------------------+--------------------+------------------------------------------+
| Employs            | Department -> Faculty| 1 : N              | faculty.departmentId -> departments      |
| Admits             | Department -> Student| 1 : N              | students.departmentId -> departments     |
| Mentors / Belongs  | Faculty -> Student  | 1 : N (optional)   | students.facultyId -> faculty            |
| Offers             | Department -> Course | 1 : N              | courses.departmentId -> departments      |
| Offered-As         | Course -> Offering  | 1 : N              | courseOfferings.courseId -> courses      |
| Teaches            | Faculty -> Offering | 1 : N              | courseOfferings.facultyId -> faculty     |
| Offered-In         | Semester -> Offering| 1 : N              | courseOfferings.semesterId -> semesters  |
| Enrolls / Reg      | Student -> Offering | M : N              | Resolved via `registrations` collection  |
|                    |                     |                    | (studentId, offeringId with Unique Index)|
+--------------------+---------------------+--------------------+------------------------------------------+
```

### Why Document References Over Deep Embedding?
1. **Academic Scale**: In a university, a course has hundreds of historical offerings over decades. Embedding offerings directly inside a course document would lead to document growth, unbounded arrays, and high write lock contention during registration periods.
2. **Independent Lifecycle**: Faculty members, courses, and semesters have lifecycles independent of one another.
3. **Preventing Update Anomalies**: If `Dr. Neha Verma` changes her phone number, updating a single document in `faculty` updates the entire system. If faculty data were embedded inside offerings or courses, updating one phone number would require updating thousands of duplicate embedded objects.

---

## 6. Official DA2 Benchmark Data (Exact Sample Records)

The exact sample data from the DA2 submission will be populated into the local MongoDB database.

### 6.1. `departments` (4 Documents)
```json
[
  { "departmentId": 101, "departmentName": "Computer Science and Engineering", "hodName": "Dr. Anil Sharma", "officeLocation": "Block A" },
  { "departmentId": 102, "departmentName": "Electronics and Communication Engineering", "hodName": "Dr. Meena Rao", "officeLocation": "Block B" },
  { "departmentId": 103, "departmentName": "Mechanical Engineering", "hodName": "Dr. Rajesh Kumar", "officeLocation": "Block C" },
  { "departmentId": 104, "departmentName": "Information Technology", "hodName": "Dr. Priya Singh", "officeLocation": "Block D" }
]
```

### 6.2. `faculty` (6 Documents)
```json
[
  { "facultyId": 201, "facultyName": "Dr. Neha Verma", "designationId": "PROF01", "email": "neha.verma@univ.edu", "phoneNo": "9876501001", "departmentId": 101 },
  { "facultyId": 202, "facultyName": "Dr. Arjun Mehta", "designationId": "PROF02", "email": "arjun.mehta@univ.edu", "phoneNo": "9876501002", "departmentId": 101 },
  { "facultyId": 203, "facultyName": "Dr. Kavita Rao", "designationId": "ASSOC01", "email": "kavita.rao@univ.edu", "phoneNo": "9876501003", "departmentId": 102 },
  { "facultyId": 204, "facultyName": "Dr. Rohit Jain", "designationId": "ASSOC02", "email": "rohit.jain@univ.edu", "phoneNo": "9876501004", "departmentId": 103 },
  { "facultyId": 205, "facultyName": "Dr. Simran Kaur", "designationId": "ASST01", "email": "simran.kaur@univ.edu", "phoneNo": "9876501005", "departmentId": 104 },
  { "facultyId": 206, "facultyName": "Dr. Amit Joshi", "designationId": "ASST02", "email": "amit.joshi@univ.edu", "phoneNo": "9876501006", "departmentId": 101 }
]
```

### 6.3. `students` (8 Documents)
```json
[
  {
    "studentId": 25001,
    "studentName": "Aarav Sharma",
    "gender": "Male",
    "dob": "2006-04-15T00:00:00.000Z",
    "email": "aarav.sharma@univ.edu",
    "phoneNo": "9876510001",
    "address": { "street": "12 MG Road", "city": "Jaipur", "state": "Rajasthan", "pin": "302001" },
    "admissionYear": 2025,
    "departmentId": 101,
    "facultyId": 201
  },
  {
    "studentId": 25002,
    "studentName": "Palak Gupta",
    "gender": "Female",
    "dob": "2006-07-21T00:00:00.000Z",
    "email": "palak.gupta@univ.edu",
    "phoneNo": "9876510002",
    "address": { "street": "24 Gandhi Nagar", "city": "Jaipur", "state": "Rajasthan", "pin": "302015" },
    "admissionYear": 2025,
    "departmentId": 101,
    "facultyId": 202
  },
  {
    "studentId": 25003,
    "studentName": "Riya Mehta",
    "gender": "Female",
    "dob": "2006-02-11T00:00:00.000Z",
    "email": "riya.mehta@univ.edu",
    "phoneNo": "9876510003",
    "address": { "street": "18 Civil Lines", "city": "Delhi", "state": "Delhi", "pin": "110001" },
    "admissionYear": 2025,
    "departmentId": 102,
    "facultyId": 203
  },
  {
    "studentId": 25004,
    "studentName": "Karan Singh",
    "gender": "Male",
    "dob": "2005-12-09T00:00:00.000Z",
    "email": "karan.singh@univ.edu",
    "phoneNo": "9876510004",
    "address": { "street": "7 Nehru Street", "city": "Kota", "state": "Rajasthan", "pin": "324001" },
    "admissionYear": 2024,
    "departmentId": 103,
    "facultyId": 204
  },
  {
    "studentId": 25005,
    "studentName": "Ishita Jain",
    "gender": "Female",
    "dob": "2006-09-17T00:00:00.000Z",
    "email": "ishita.jain@univ.edu",
    "phoneNo": "9876510005",
    "address": { "street": "45 Park Road", "city": "Ajmer", "state": "Rajasthan", "pin": "305001" },
    "admissionYear": 2025,
    "departmentId": 104,
    "facultyId": 205
  },
  {
    "studentId": 25006,
    "studentName": "Rahul Verma",
    "gender": "Male",
    "dob": "2006-05-27T00:00:00.000Z",
    "email": "rahul.verma@univ.edu",
    "phoneNo": "9876510006",
    "address": { "street": "21 Lake Road", "city": "Udaipur", "state": "Rajasthan", "pin": "313001" },
    "admissionYear": 2025,
    "departmentId": 101,
    "facultyId": 206
  },
  {
    "studentId": 25007,
    "studentName": "Sneha Kapoor",
    "gender": "Female",
    "dob": "2006-11-02T00:00:00.000Z",
    "email": "sneha.kapoor@univ.edu",
    "phoneNo": "9876510007",
    "address": { "street": "9 Station Road", "city": "Jodhpur", "state": "Rajasthan", "pin": "342001" },
    "admissionYear": 2025,
    "departmentId": 102,
    "facultyId": 203
  },
  {
    "studentId": 25008,
    "studentName": "Vivek Kumar",
    "gender": "Male",
    "dob": "2005-08-13T00:00:00.000Z",
    "email": "vivek.kumar@univ.edu",
    "phoneNo": "9876510008",
    "address": { "street": "33 Ashok Nagar", "city": "Kota", "state": "Rajasthan", "pin": "324005" },
    "admissionYear": 2024,
    "departmentId": 104,
    "facultyId": 205
  }
]
```

### 6.4. `courses` (8 Documents)
```json
[
  { "courseId": 301, "courseName": "Database Systems", "credits": 4, "departmentId": 101 },
  { "courseId": 302, "courseName": "Operating Systems", "credits": 4, "departmentId": 101 },
  { "courseId": 303, "courseName": "Computer Networks", "credits": 3, "departmentId": 101 },
  { "courseId": 304, "courseName": "Data Structures", "credits": 4, "departmentId": 101 },
  { "courseId": 305, "courseName": "Digital Electronics", "credits": 3, "departmentId": 102 },
  { "courseId": 306, "courseName": "Engineering Mechanics", "credits": 4, "departmentId": 103 },
  { "courseId": 307, "courseName": "Web Technologies", "credits": 3, "departmentId": 104 },
  { "courseId": 308, "courseName": "Software Engineering", "credits": 3, "departmentId": 104 }
]
```

### 6.5. `semesters` (3 Documents)
```json
[
  { "semesterId": 401, "semesterName": "Semester 1", "academicYear": "2025-26", "startDate": "2025-07-15T00:00:00.000Z", "endDate": "2025-12-15T00:00:00.000Z" },
  { "semesterId": 402, "semesterName": "Semester 2", "academicYear": "2025-26", "startDate": "2026-01-10T00:00:00.000Z", "endDate": "2026-05-15T00:00:00.000Z" },
  { "semesterId": 403, "semesterName": "Semester 1", "academicYear": "2026-27", "startDate": "2026-07-15T00:00:00.000Z", "endDate": "2026-12-15T00:00:00.000Z" }
]
```

### 6.6. `courseOfferings` (10 Documents)
```json
[
  { "offeringId": 501, "section": "A", "classroom": "Room A101", "timeSlot": "09:00-10:00", "facultyId": 201, "courseId": 301, "semesterId": 403 },
  { "offeringId": 502, "section": "B", "classroom": "Room A102", "timeSlot": "10:00-11:00", "facultyId": 202, "courseId": 301, "semesterId": 403 },
  { "offeringId": 503, "section": "A", "classroom": "Room A103", "timeSlot": "11:00-12:00", "facultyId": 202, "courseId": 302, "semesterId": 403 },
  { "offeringId": 504, "section": "A", "classroom": "Room A104", "timeSlot": "12:00-13:00", "facultyId": 206, "courseId": 303, "semesterId": 403 },
  { "offeringId": 505, "section": "A", "classroom": "Room A105", "timeSlot": "14:00-15:00", "facultyId": 201, "courseId": 304, "semesterId": 403 },
  { "offeringId": 506, "section": "A", "classroom": "Room B101", "timeSlot": "09:00-10:00", "facultyId": 203, "courseId": 305, "semesterId": 403 },
  { "offeringId": 507, "section": "A", "classroom": "Room C101", "timeSlot": "10:00-11:00", "facultyId": 204, "courseId": 306, "semesterId": 403 },
  { "offeringId": 508, "section": "A", "classroom": "Room D101", "timeSlot": "11:00-12:00", "facultyId": 205, "courseId": 307, "semesterId": 403 },
  { "offeringId": 509, "section": "B", "classroom": "Room D102", "timeSlot": "12:00-13:00", "facultyId": 205, "courseId": 308, "semesterId": 403 },
  { "offeringId": 510, "section": "A", "classroom": "Room A106", "timeSlot": "15:00-16:00", "facultyId": 206, "courseId": 302, "semesterId": 402 }
]
```

### 6.7. `registrations` (16 Documents)
```json
[
  { "registrationId": 601, "registrationDate": "2026-07-20T00:00:00.000Z", "status": "Completed", "marks": 88, "grade": "A",  "studentId": 25001, "offeringId": 501 },
  { "registrationId": 602, "registrationDate": "2026-07-20T00:00:00.000Z", "status": "Completed", "marks": 76, "grade": "B",  "studentId": 25002, "offeringId": 501 },
  { "registrationId": 603, "registrationDate": "2026-07-21T00:00:00.000Z", "status": "Completed", "marks": 91, "grade": "A+", "studentId": 25006, "offeringId": 501 },
  { "registrationId": 604, "registrationDate": "2026-07-21T00:00:00.000Z", "status": "Completed", "marks": 82, "grade": "A",  "studentId": 25001, "offeringId": 503 },
  { "registrationId": 605, "registrationDate": "2026-07-21T00:00:00.000Z", "status": "Completed", "marks": 74, "grade": "B",  "studentId": 25002, "offeringId": 503 },
  { "registrationId": 606, "registrationDate": "2026-07-22T00:00:00.000Z", "status": "Completed", "marks": 89, "grade": "A",  "studentId": 25006, "offeringId": 503 },
  { "registrationId": 607, "registrationDate": "2026-07-22T00:00:00.000Z", "status": "Completed", "marks": 78, "grade": "B+", "studentId": 25003, "offeringId": 506 },
  { "registrationId": 608, "registrationDate": "2026-07-23T00:00:00.000Z", "status": "Completed", "marks": 93, "grade": "A+", "studentId": 25007, "offeringId": 506 },
  { "registrationId": 609, "registrationDate": "2026-07-23T00:00:00.000Z", "status": "Completed", "marks": 81, "grade": "A",  "studentId": 25004, "offeringId": 507 },
  { "registrationId": 610, "registrationDate": "2026-07-24T00:00:00.000Z", "status": "Completed", "marks": 87, "grade": "A",  "studentId": 25005, "offeringId": 508 },
  { "registrationId": 611, "registrationDate": "2026-07-24T00:00:00.000Z", "status": "Completed", "marks": 79, "grade": "B+", "studentId": 25008, "offeringId": 508 },
  { "registrationId": 612, "registrationDate": "2026-07-25T00:00:00.000Z", "status": "Completed", "marks": 90, "grade": "A+", "studentId": 25005, "offeringId": 509 },
  { "registrationId": 613, "registrationDate": "2026-07-25T00:00:00.000Z", "status": "Completed", "marks": 84, "grade": "A",  "studentId": 25008, "offeringId": 509 },
  { "registrationId": 614, "registrationDate": "2026-07-26T00:00:00.000Z", "status": "Completed", "marks": 86, "grade": "A",  "studentId": 25001, "offeringId": 504 },
  { "registrationId": 615, "registrationDate": "2026-07-26T00:00:00.000Z", "status": "Completed", "marks": 80, "grade": "A",  "studentId": 25006, "offeringId": 505 },
  { "registrationId": 616, "registrationDate": "2026-07-27T00:00:00.000Z", "status": "Completed", "marks": 72, "grade": "B+", "studentId": 25002, "offeringId": 504 }
]
```

---

## 7. Relational SQL Queries Mapped to MongoDB `$lookup` Aggregations

In DA2, 10 SQL queries were executed to test joins and aggregations. Below is the direct equivalence in MongoDB Aggregation Pipelines:

### Query 2: Students with their Departments
* **SQL**:
  ```sql
  SELECT s.Student_ID, s.Student_Name, d.Department_Name
  FROM Student s
  JOIN Department d ON s.Department_ID = d.Department_ID;
  ```
* **MongoDB Aggregation Pipeline**:
  ```javascript
  db.students.aggregate([
    {
      $lookup: {
        from: "departments",
        localField: "departmentId",
        foreignField: "departmentId",
        as: "department"
      }
    },
    { $unwind: "$department" },
    {
      $project: {
        _id: 0,
        studentId: 1,
        studentName: 1,
        departmentName: "$department.departmentName"
      }
    }
  ])
  ```

### Query 4: Course Offering Full Details (Multi-table JOIN)
* **SQL**:
  ```sql
  SELECT co.Offering_ID, c.Course_Name, f.Faculty_Name, co.Section, co.Classroom, co.Time_Slot, se.Semester_Name
  FROM Course_Offering co
  JOIN Course c ON co.Course_ID = c.Course_ID
  JOIN Faculty f ON co.Faculty_ID = f.Faculty_ID
  JOIN Semester se ON co.Semester_ID = se.Semester_ID;
  ```
* **MongoDB Aggregation Pipeline**:
  ```javascript
  db.courseOfferings.aggregate([
    {
      $lookup: {
        from: "courses",
        localField: "courseId",
        foreignField: "courseId",
        as: "course"
      }
    },
    { $unwind: "$course" },
    {
      $lookup: {
        from: "faculty",
        localField: "facultyId",
        foreignField: "facultyId",
        as: "faculty"
      }
    },
    { $unwind: "$faculty" },
    {
      $lookup: {
        from: "semesters",
        localField: "semesterId",
        foreignField: "semesterId",
        as: "semester"
      }
    },
    { $unwind: "$semester" },
    {
      $project: {
        _id: 0,
        offeringId: 1,
        courseName: "$course.courseName",
        credits: "$course.credits",
        facultyName: "$faculty.facultyName",
        section: 1,
        classroom: 1,
        timeSlot: 1,
        semesterName: "$semester.semesterName"
      }
    }
  ])
  ```

### Query 5 & 6: Student Registrations with Marks > 85
* **SQL**:
  ```sql
  SELECT s.Student_Name, c.Course_Name, r.Marks
  FROM Registration r
  JOIN Student s ON r.Student_ID = s.Student_ID
  JOIN Course_Offering co ON r.Offering_ID = co.Offering_ID
  JOIN Course c ON co.Course_ID = c.Course_ID
  WHERE r.Marks > 85;
  ```
* **MongoDB Aggregation Pipeline**:
  ```javascript
  db.registrations.aggregate([
    { $match: { marks: { $gt: 85 } } },
    {
      $lookup: {
        from: "students",
        localField: "studentId",
        foreignField: "studentId",
        as: "student"
      }
    },
    { $unwind: "$student" },
    {
      $lookup: {
        from: "courseOfferings",
        localField: "offeringId",
        foreignField: "offeringId",
        as: "offering"
      }
    },
    { $unwind: "$offering" },
    {
      $lookup: {
        from: "courses",
        localField: "offering.courseId",
        foreignField: "courseId",
        as: "course"
      }
    },
    { $unwind: "$course" },
    {
      $project: {
        _id: 0,
        studentName: "$student.studentName",
        courseName: "$course.courseName",
        marks: 1,
        grade: 1
      }
    }
  ])
  ```

### Query 7: Department-wise Student Count (GROUP BY)
* **SQL**:
  ```sql
  SELECT d.Department_Name, COUNT(s.Student_ID) AS Student_Count
  FROM Department d
  LEFT JOIN Student s ON d.Department_ID = s.Department_ID
  GROUP BY d.Department_Name;
  ```
* **MongoDB Aggregation Pipeline**:
  ```javascript
  db.departments.aggregate([
    {
      $lookup: {
        from: "students",
        localField: "departmentId",
        foreignField: "departmentId",
        as: "enrolledStudents"
      }
    },
    {
      $project: {
        _id: 0,
        departmentName: 1,
        studentCount: { $size: "$enrolledStudents" }
      }
    }
  ])
  ```

### Query 8: Average Marks by Course
* **SQL**:
  ```sql
  SELECT c.Course_Name, ROUND(AVG(r.Marks), 2) AS Average_Marks
  FROM Registration r
  JOIN Course_Offering co ON r.Offering_ID = co.Offering_ID
  JOIN Course c ON co.Course_ID = c.Course_ID
  GROUP BY c.Course_Name;
  ```
* **MongoDB Aggregation Pipeline**:
  ```javascript
  db.registrations.aggregate([
    {
      $lookup: {
        from: "courseOfferings",
        localField: "offeringId",
        foreignField: "offeringId",
        as: "offering"
      }
    },
    { $unwind: "$offering" },
    {
      $lookup: {
        from: "courses",
        localField: "offering.courseId",
        foreignField: "courseId",
        as: "course"
      }
    },
    { $unwind: "$course" },
    {
      $group: {
        _id: "$course.courseName",
        averageMarks: { $avg: "$marks" },
        studentCount: { $sum: 1 }
      }
    },
    {
      $project: {
        _id: 0,
        courseName: "$_id",
        averageMarks: { $round: ["$averageMarks", 2] },
        studentCount: 1
      }
    }
  ])
  ```

---

## 8. Relational Integrity & PL/SQL Equivalents in MongoDB

| Relational Feature (DA2) | Relational Mechanism | MongoDB Equivalent Mechanism |
|---|---|---|
| **Foreign Key Constraints** | `CONSTRAINT fk_faculty_dept FOREIGN KEY (Department_ID) REFERENCES Department` | Application/Mongoose schema validation + Pre-save hooks & cascade delete checks in Express controllers |
| **Unique Composite Key** | `CONSTRAINT uq_student_offering UNIQUE (Student_ID, Offering_ID)` | MongoDB Compound Unique Index: `db.registrations.createIndex({ studentId: 1, offeringId: 1 }, { unique: true })` |
| **Check Trigger** | `TRIGGER Check_Registration_Marks` (`IF :NEW.Marks < 0 OR :NEW.Marks > 100 THEN RAISE_ERROR`) | JSON Schema validation (`$jsonSchema`) & Mongoose validators (`min: 0, max: 100`) |
| **PL/SQL Procedure** | `PROCEDURE Show_Student_Registrations(p_student_id)` | REST API endpoint `GET /api/registrations/student/:studentId` + `$lookup` aggregation |
| **PL/SQL Function** | `FUNCTION Get_Student_Average(p_student_id)` | Aggregation Pipeline with `$match: { studentId }`, `$group: { _id: null, avgMarks: { $avg: "$marks" } }` |
| **PL/SQL Cursor** | `CURSOR student_cursor IS SELECT ...` | MongoDB Streaming Cursor / Pagination via `db.students.find().skip().limit()` |

---

## 9. In-Depth Comparison: MongoDB vs Relational DBMS (MySQL / PostgreSQL)

| Evaluation Dimension | Relational Database (MySQL / PostgreSQL) | Document Database (Local MongoDB Community) | System Impact in this Academic Application |
|---|---|---|---|
| **Data Model & Normalization** | Rigid 2D tabular structure. Strictly requires atomic columns and separate join tables for composite data. | Flexible BSON document structure. Supports rich nested types (such as subdocuments for composite `address`). | Enables storing composite address atomically as `{ street, city, state, pin }` without extra tables or UNF repeating issues. |
| **Joins vs Lookups** | Engine-level optimized hash/nested-loop joins (`INNER JOIN`, `LEFT JOIN`). | Multi-stage aggregation pipelines using `$lookup` to join referenced collections. | Normalized 3NF data remains separate. Relational integrity is maintained while avoiding denormalization traps. |
| **Constraint Enforcement** | Declarative foreign key cascades (`ON DELETE CASCADE`, `ON UPDATE RESTRICT`) enforced by the database storage engine. | Enforced via Compound Unique Indexes, BSON Schema Validators (`$jsonSchema`), and application-layer ODM middleware. | Registration uniqueness (`studentId` + `offeringId`) is strictly enforced by the database engine index. Cascades are handled via clean middleware. |
| **Performance for Dashboard & Profiles** | Requires complex multi-table joins to assemble student profile and course registration views. | Subdocuments (Address) are fetched in a single document read. Aggregation pipelines assemble pre-shaped JSON responses. | Faster serialization directly to Express REST API responses without Object-Relational Impedance Mismatch. |
| **Schema Flexibility & Evolution** | Altering tables (`ALTER TABLE Course ADD Course_Category ...`) requires schema migrations and table locks in large systems. | Dynamic schema accommodates progressive attributes (e.g., LMS links, grading rubrics, attendance percentages) cleanly. | Future academic features can be integrated without breaking existing student registration pipelines. |

---

## 10. Summary of Full-Stack Implementation Plan

Now that the database architecture is fully analyzed and aligned with DA1 & DA2, the implementation will proceed through the following systematic phases:

```
Phase 1: Database Setup & Local Seeding
  ├── Initialize Local MongoDB 'university_db'
  ├── Create Collections with JSONSchema Validators & Compound Indexes
  └── Execute Seed Script with DA2 Benchmark Data (Depts 101-104, Faculty 201-206, Students 25001-25008, Courses 301-308, Semesters 401-403, Offerings 501-510, Registrations 601-616)

Phase 2: Express Backend & Database Drivers
  ├── Setup Node.js + Express + Official MongoDB Node Driver / Mongoose
  ├── Configure Local Connection (`mongodb://localhost:27017/university_db`)
  ├── Build REST Controllers for Departments, Faculty, Students, Courses, Semesters, Offerings, Registrations
  ├── Implement Registration Validation (prevent duplicate registration, grade boundary checks 0-100)
  ├── Implement Analytics & Reporting Aggregation Pipelines ($lookup, $group, $avg)
  └── Implement JWT Authentication & RBAC (Admin, Faculty, Student)

Phase 3: Modern React Frontend (Vite + Tailwind CSS)
  ├── Initialize Vite React application with Tailwind CSS & Lucide Icons
  ├── Implement Navigation & Global Layouts (Collapsible Sidebar, Header, Dark/Light Mode)
  ├── Authentication Flow (Login, Protected Routes, Role-Based Access)
  ├── Admin Management Pages (CRUD for Departments, Faculty, Students, Courses, Semesters, Offerings)
  ├── Student Registration Portal (Browse offerings, search/filter, register, drop, instant UI update)
  ├── Faculty Marks Management (Select assigned offering, input marks, calculate grades, submit)
  ├── Student Academic Dashboard (Profile, composite address, registered courses, grades)
  └── Analytics & Reports Dashboard (Recharts visualizations powered by MongoDB aggregations)

Phase 4: End-to-End Verification & Documentation
  ├── Verify all 10 DA2 benchmark queries against local MongoDB
  ├── Verify unique constraint rejection on duplicate course registration
  └── Complete README.md with setup and execution instructions
```
