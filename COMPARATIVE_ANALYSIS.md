# Comparative Technical Analysis: MongoDB vs. Relational DBMS (MySQL / PostgreSQL)
## University Course Registration and Academic Management System
**Academic Coursework:** Database Management Systems (DBMS Mini-Project)  
**Database Name:** `universityDB` (Local MongoDB Community Server)  
**Relational Reference:** DA1 Chen ER Diagram & DA2 Relational Schema (1NF to BCNF)

---

## Executive Summary

This report presents a rigorous comparative architectural and operational evaluation between **MongoDB** (a document-oriented NoSQL DBMS) and **Relational Database Management Systems** (RDBMS such as MySQL and PostgreSQL), specifically evaluated in the context of the **University Course Registration and Academic Management System**. 

The system models seven core academic entities (`departments`, `faculty`, `students`, `courses`, `semesters`, `courseOfferings`, and `registrations`) alongside identity access management (`users`). While relational systems have historically dominated university enterprise resource planning (ERP) due to native declarative foreign key constraints and ACID guarantees, modern MongoDB versions (utilizing WiredTiger engine, JSON Schema validation, multi-document transactions, and multi-stage `$lookup` aggregation pipelines) offer viable, highly expressive, and scalable alternatives.

---

## 1. Architectural & Data Model Comparison

| Dimension | Relational DBMS (MySQL 8.0+ / PostgreSQL 16+) | MongoDB Community Server (WiredTiger Engine) | Implementation in `universityDB` |
| :--- | :--- | :--- | :--- |
| **Data Paradigm** | Relational tuple calculus; rigid tabular relations with typed columns. | Document store; hierarchical BSON (Binary JSON) documents organized in collections. | 8 collections: `departments`, `faculty`, `students`, `courses`, `semesters`, `courseOfferings`, `registrations`, `users`. |
| **Schema Definition** | Strict DDL statements (`CREATE TABLE`); schema changes require `ALTER TABLE` locks. | Dynamic schema by default; formally constrained using MongoDB JSON Schema validators (`$jsonSchema`). | Enforced via `validator: { $jsonSchema: { ... } }` in `database/setup.js`. |
| **Composite Types** | Flattened columns (`street`, `city`, `state`, `pincode`) or complex JSON columns (PostgreSQL `JSONB`). | Native nested embedded documents and arrays. | Students collection utilizes an embedded composite document: `address: { street, city, state, pincode }`. |
| **Primary Keys** | Auto-incrementing integers (`AUTO_INCREMENT` / `SERIAL`) or UUIDs. | Auto-generated 12-byte BSON `ObjectId` on `_id` field; business PKs supported via secondary unique indexes. | Standardized DA2 numeric primary keys (`departmentId`, `facultyId`, `studentId`, `courseId`, `semesterId`, `offeringId`, `registrationId`) indexed uniquely. |

---

## 2. Normalization & Schema Design Strategies

### 2.1. Relational Normalization (1NF through BCNF)
In our DA2 report, the relational schema was decomposed systematically:
- **1NF**: Elimination of multi-valued attributes (composite addresses were flattened or segregated; multi-phone numbers were modeled in phone tables).
- **2NF**: Elimination of partial dependencies on composite candidate keys (e.g., student and offering details removed from registration relation).
- **3NF & BCNF**: Elimination of transitive dependencies ($X \to Y$ where $X$ is not a superkey). Department head information and course credit structures were strictly isolated into their respective entity tables.

### 2.2. MongoDB Design Strategy: Normalized Referencing vs. Selective Embedding
In MongoDB, a pure denormalized model ("embed everything in student") leads to severe data anomalies:
- Embedding course offerings inside courses prevents efficient multi-faculty scheduling across semesters.
- Embedding registrations inside students violates the independent lifecycle of course offerings, prevents faculty from querying all students enrolled in a section without full-collection scans, and risks unbounded document growth exceeding MongoDB's 16MB document limit.

Therefore, for this academic system, **hybrid normalized referencing with localized embedding** was implemented:
1. **Normalized Relationships**:
   - `students.departmentId` $\to$ `departments.departmentId` (Many-to-One reference)
   - `faculty.departmentId` $\to$ `departments.departmentId` (Many-to-One reference)
   - `courseOfferings.courseId` $\to$ `courses.courseId` (Many-to-One reference)
   - `courseOfferings.facultyId` $\to$ `faculty.facultyId` (Many-to-One reference)
   - `courseOfferings.semesterId` $\to$ `semesters.semesterId` (Many-to-One reference)
   - `registrations.{studentId, offeringId}` $\to$ Junction entity linking `students` and `courseOfferings`.
2. **Selective Embedding**:
   - Composite address (`street`, `city`, `state`, `pincode`) is embedded directly within `students`, maintaining atomicity and locality without requiring a separate relation.

---

## 3. Querying & Join Mechanisms: SQL `JOIN` vs. MongoDB `$lookup`

### 3.1. Relational SQL Join
Relational engines execute declarative SQL joins using query optimizers choosing among Nested Loop Joins, Hash Joins, or Sort-Merge Joins.

```sql
-- SQL Equivalent: Fetch student grade transcript with course and semester details
SELECT 
    r.registrationId,
    r.registrationDate,
    r.marks,
    r.grade,
    c.courseCode,
    c.courseName,
    c.credits,
    f.facultyName,
    s.semesterName,
    s.academicYear
FROM registrations r
INNER JOIN courseOfferings co ON r.offeringId = co.offeringId
INNER JOIN courses c ON co.courseId = c.courseId
INNER JOIN faculty f ON co.facultyId = f.facultyId
INNER JOIN semesters s ON co.semesterId = s.semesterId
WHERE r.studentId = 25001
ORDER BY r.registrationId ASC;
```

### 3.2. MongoDB Aggregation Pipeline with Multi-Stage `$lookup`
MongoDB achieves relational equi-joins via the `$lookup` pipeline operator.

```javascript
// MongoDB Node.js Aggregation Pipeline in registrationController.js
const pipeline = [
  { $match: { studentId: 25001 } },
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
    $lookup: {
      from: "faculty",
      localField: "offering.facultyId",
      foreignField: "facultyId",
      as: "faculty"
    }
  },
  { $unwind: "$faculty" },
  {
    $lookup: {
      from: "semesters",
      localField: "offering.semesterId",
      foreignField: "semesterId",
      as: "semester"
    }
  },
  { $unwind: "$semester" },
  {
    $project: {
      registrationId: 1,
      registrationDate: 1,
      marks: 1,
      grade: 1,
      courseCode: "$course.courseCode",
      courseName: "$course.courseName",
      credits: "$course.credits",
      facultyName: "$faculty.facultyName",
      semesterName: "$semester.semesterName",
      academicYear: "$semester.academicYear"
    }
  },
  { $sort: { registrationId: 1 } }
];
```

### Performance Implication
- **Index Support**: When `$lookup` targets a `foreignField` backed by an index (e.g., `courseOfferings.offeringId` or `courses.courseId`), MongoDB executes index lookups analogous to relational index nested-loop joins.
- **Data Reshaping**: MongoDB pipelines natively provide `$group`, `$project`, and `$facet` stages, enabling single-query generation of nested JSON structures directly consumed by modern React frontends without Object-Relational Mapping (ORM) overhead.

---

## 4. Integrity Constraints & Business Logic Enforcement

| Constraint Type | Relational SQL Mechanism | MongoDB Implementation in `universityDB` |
| :--- | :--- | :--- |
| **Entity Integrity (PK)** | `PRIMARY KEY (studentId)` | Unique index: `db.students.createIndex({ studentId: 1 }, { unique: true })` |
| **Domain Integrity** | `CHECK (marks BETWEEN 0 AND 100)` | `$jsonSchema` validator: `marks: { bsonType: ["null", "double", "int", "long"], minimum: 0, maximum: 100 }` |
| **Referential Integrity** | `FOREIGN KEY (departmentId) REFERENCES departments(departmentId) ON DELETE RESTRICT` | Application-level validation middleware: verifies parent document existence prior to insertion; blocks deletion if dependent records exist. |
| **Duplicate Enrollment Protection** | `CONSTRAINT uq_reg UNIQUE (studentId, offeringId)` | Compound Unique Index: `db.registrations.createIndex({ studentId: 1, offeringId: 1 }, { unique: true, name: "uq_student_offering" })` |
| **Grading Logic** | Database Triggers (`BEFORE UPDATE ON registrations FOR EACH ROW`) | Centralized calculation service (`calculateGrade`): maps marks $\ge 90 \to \text{A+}$, $\ge 80 \to \text{A}$, $\ge 70 \to \text{B+}$, $\ge 60 \to \text{B}$, $\ge 50 \to \text{C}$, $< 50 \to \text{F}$. |

### Proof of Constraint Enforcement in MongoDB:
During test execution, an attempt to insert a duplicate enrollment for student `25001` in offering `501` immediately yielded:
```json
{
  "status": 409,
  "code": 11000,
  "message": "Duplicate Registration Rejected: Student 25001 (Aarav Sharma) is already enrolled in Offering 501."
}
```
Attempting to enter an out-of-bounds score (`marks = 105`) yielded:
```json
{
  "status": 400,
  "message": "Validation Error: Marks must be between 0 and 100 (Oracle trigger Check_Registration_Marks equivalence)."
}
```

---

## 5. Transactions, Concurrency & ACID Compliance

### 5.1. Relational Systems
- ACID transactions are native across all operations via WAL (Write-Ahead Logging) and MVCC (Multi-Version Concurrency Control).
- Isolation levels: `READ COMMITTED`, `REPEATABLE READ`, and `SERIALIZABLE`.

### 5.2. MongoDB
- **Single-Document Atomicity**: All write operations modifying a single document are completely atomic, even when updating embedded sub-documents and arrays.
- **Multi-Document ACID Transactions**: Since MongoDB 4.0 (replica sets) and 4.2 (sharded clusters), multi-statement ACID transactions using snapshot isolation are fully supported via `session.startTransaction()`.
- **WiredTiger Cache & Journaling**: Write durability is guaranteed through WiredTiger write-ahead journaling on disk.

---

## 6. Scalability, Distribution & Maintenance

| Feature | Relational Systems (MySQL / PostgreSQL) | MongoDB Community Server |
| :--- | :--- | :--- |
| **Horizontal Scaling** | Complex; requires manual sharding, Vitess, or Citus extensions. | Native sharding via mongos routers and configurable shard keys. |
| **High Availability** | Active-Passive / Replication topology (Primary-Replica) with external failover tools (e.g. Orchestrator, Patroni). | Built-in Replica Sets with automatic Raft-style primary elections and sub-second failover. |
| **JSON/Frontend Integration** | Requires ORM/ODM impedance matching (e.g., Hibernate, Sequelize, Prisma) to serialize rows to JSON. | Native BSON/JSON driver; zero translation cost between database and Express/React client. |
| **Analytics & Reporting** | Advanced Window functions (`OVER (PARTITION BY ...)`), Common Table Expressions (CTEs). | Rich aggregation pipeline stages (`$facet`, `$bucket`, `$group`, `$windowFields`). |

---

## 7. Conclusions & Recommendation

For a University Course Registration and Academic Management System:

1. **When Relational DBMS is Preferred**:
   - Highly conservative enterprise environments requiring strict database-level declarative cascades (`ON DELETE CASCADE`).
   - Legacy ERP integrations with third-party software that expect standard ANSI SQL and ODBC/JDBC connectivity.

2. **When MongoDB is Preferred (Our Implemented Choice)**:
   - Modern full-stack web applications (React + Node.js) seeking zero ORM impedance mismatch.
   - Systems that require flexible document structures (such as polymorphic student metadata, embedded address components, dynamic assignment submissions).
   - High-throughput read portals during peak registration windows, where replica sets provide seamless horizontal read scaling.
   - Comprehensive analytical aggregation capabilities executing directly on JSON payloads for responsive administrative dashboards.

The implemented system validates that by combining **normalized references**, **compound unique indexing**, **JSON Schema validation**, and **multi-stage `$lookup` aggregation pipelines**, MongoDB delivers all the academic rigor, integrity guarantees, and relational completeness required by the university specification.
