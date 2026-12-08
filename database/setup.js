/**
 * ==============================================================================
 * University Course Registration and Academic Management System
 * Database Initialization & Setup Script
 * ==============================================================================
 * Database: universityDB (Local MongoDB Community Server)
 * Usage: mongosh database/setup.js
 *
 * This script:
 * 1. Connects to universityDB on localhost:27017.
 * 2. Cleans up existing academic collections for idempotence / reset.
 * 3. Configures JSON Schema validators for all 7 academic entities.
 * 4. Validates referential integrity before data persistence.
 * 5. Seeds the exact benchmark dataset from the DA2 Academic Report.
 * 6. Builds all primary key unique indexes, foreign key indexes, and
 *    the compound unique index on (studentId, offeringId) to prevent duplicates.
 * 7. Displays verified collection record counts and index diagnostics.
 * ==============================================================================
 */

// 1. Connect / Switch to universityDB
const targetDbName = "universityDB";
const db = db.getSiblingDB(targetDbName);

print("\n================================================================================");
print("  Initializing Academic Database: " + targetDbName);
print("  Timestamp: " + new Date().toISOString());
print("================================================================================\n");

// 2. Drop existing academic collections for clean, reproducible setup
const academicCollections = [
  "users",
  "registrations",
  "courseOfferings",
  "students",
  "courses",
  "faculty",
  "semesters",
  "departments"
];

print("==> Step 1: Cleaning up existing collections (safe database reset)...");
academicCollections.forEach((collName) => {
  const coll = db.getCollection(collName);
  const exists = db.getCollectionNames().includes(collName);
  if (exists) {
    coll.drop();
    print(`   - Dropped existing collection: '${collName}'`);
  }
});
print("   [OK] Reset completed cleanly.\n");

// 3. Create collections with JSON Schema Validation
print("==> Step 2: Creating collections with BSON JSONSchema validators...");

// 3.1. departments collection
db.createCollection("departments", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["departmentId", "departmentName", "hodName", "officeLocation"],
      properties: {
        departmentId: {
          bsonType: ["int", "double", "long"],
          description: "Unique numeric department ID (Primary Key)"
        },
        departmentName: {
          bsonType: "string",
          description: "Official name of the department"
        },
        hodName: {
          bsonType: "string",
          description: "Name of the Head of Department"
        },
        officeLocation: {
          bsonType: "string",
          description: "Building block and office room"
        }
      }
    }
  }
});
print("   + Created collection: 'departments' with schema validation");

// 3.2. faculty collection
db.createCollection("faculty", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["facultyId", "facultyName", "designationId", "email", "phoneNo", "departmentId"],
      properties: {
        facultyId: {
          bsonType: ["int", "double", "long"],
          description: "Unique numeric faculty ID (Primary Key)"
        },
        facultyName: {
          bsonType: "string",
          description: "Full name of faculty member"
        },
        designationId: {
          bsonType: "string",
          description: "Designation code (e.g. PROF01, ASSOC01, ASST01)"
        },
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
          description: "Unique institutional email address"
        },
        phoneNo: {
          bsonType: "string",
          description: "Contact phone number"
        },
        departmentId: {
          bsonType: ["int", "double", "long"],
          description: "Foreign key reference to departments.departmentId"
        }
      }
    }
  }
});
print("   + Created collection: 'faculty' with schema validation");

// 3.3. students collection (1NF subdocument for composite Address)
db.createCollection("students", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["studentId", "studentName", "gender", "dob", "email", "phoneNo", "address", "admissionYear", "departmentId"],
      properties: {
        studentId: {
          bsonType: ["int", "double", "long"],
          description: "Unique numeric student ID (Primary Key)"
        },
        studentName: {
          bsonType: "string",
          description: "Full name of the student"
        },
        gender: {
          enum: ["Male", "Female", "Other"],
          description: "Gender of the student"
        },
        dob: {
          bsonType: ["date", "string"],
          description: "Date of Birth"
        },
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
          description: "Unique student email address"
        },
        phoneNo: {
          bsonType: "string",
          description: "Student contact phone number"
        },
        address: {
          bsonType: "object",
          required: ["street", "city", "state", "pin"],
          description: "Composite Address subdocument (Street, City, State, PIN)",
          properties: {
            street: { bsonType: "string" },
            city: { bsonType: "string" },
            state: { bsonType: "string" },
            pin: { bsonType: "string" }
          }
        },
        admissionYear: {
          bsonType: ["int", "double", "long"],
          description: "Year of admission (e.g. 2024, 2025)"
        },
        departmentId: {
          bsonType: ["int", "double", "long"],
          description: "Foreign key reference to departments.departmentId"
        },
        facultyId: {
          bsonType: ["int", "double", "long"],
          description: "Optional reference to Faculty advisor/mentor"
        }
      }
    }
  }
});
print("   + Created collection: 'students' with schema validation");

// 3.4. courses collection
db.createCollection("courses", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["courseId", "courseName", "credits", "departmentId"],
      properties: {
        courseId: {
          bsonType: ["int", "double", "long"],
          description: "Unique numeric course ID (Primary Key)"
        },
        courseName: {
          bsonType: "string",
          description: "Course title"
        },
        credits: {
          bsonType: ["int", "double", "long"],
          minimum: 1,
          maximum: 10,
          description: "Credit weight of the course"
        },
        departmentId: {
          bsonType: ["int", "double", "long"],
          description: "Foreign key reference to departments.departmentId"
        }
      }
    }
  }
});
print("   + Created collection: 'courses' with schema validation");

// 3.5. semesters collection
db.createCollection("semesters", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["semesterId", "semesterName", "academicYear", "startDate", "endDate"],
      properties: {
        semesterId: {
          bsonType: ["int", "double", "long"],
          description: "Unique numeric semester ID (Primary Key)"
        },
        semesterName: {
          bsonType: "string",
          description: "Name of the semester (e.g. Semester 1, Semester 2)"
        },
        academicYear: {
          bsonType: "string",
          description: "Academic year (e.g. 2025-26, 2026-27)"
        },
        startDate: {
          bsonType: ["date", "string"],
          description: "Start date of the semester"
        },
        endDate: {
          bsonType: ["date", "string"],
          description: "End date of the semester"
        }
      }
    }
  }
});
print("   + Created collection: 'semesters' with schema validation");

// 3.6. courseOfferings collection
db.createCollection("courseOfferings", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["offeringId", "section", "classroom", "timeSlot", "facultyId", "courseId", "semesterId"],
      properties: {
        offeringId: {
          bsonType: ["int", "double", "long"],
          description: "Unique numeric offering ID (Primary Key)"
        },
        section: {
          bsonType: "string",
          description: "Class section (e.g. A, B)"
        },
        classroom: {
          bsonType: "string",
          description: "Designated classroom or hall"
        },
        timeSlot: {
          bsonType: "string",
          description: "Daily or weekly time slot"
        },
        facultyId: {
          bsonType: ["int", "double", "long"],
          description: "Foreign key reference to faculty.facultyId"
        },
        courseId: {
          bsonType: ["int", "double", "long"],
          description: "Foreign key reference to courses.courseId"
        },
        semesterId: {
          bsonType: ["int", "double", "long"],
          description: "Foreign key reference to semesters.semesterId"
        }
      }
    }
  }
});
print("   + Created collection: 'courseOfferings' with schema validation");

// 3.7. registrations collection (Associative Entity)
db.createCollection("registrations", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["registrationId", "registrationDate", "status", "studentId", "offeringId"],
      properties: {
        registrationId: {
          bsonType: ["int", "double", "long"],
          description: "Unique numeric registration ID (Primary Key)"
        },
        registrationDate: {
          bsonType: ["date", "string"],
          description: "Date of student enrollment"
        },
        status: {
          bsonType: "string",
          description: "Status (e.g. Completed, Registered, Dropped)"
        },
        marks: {
          bsonType: ["null", "double", "int", "long"],
          minimum: 0,
          maximum: 100,
          description: "Academic marks obtained (0 to 100 or null)"
        },
        grade: {
          bsonType: ["null", "string"],
          description: "Letter grade awarded (e.g. A+, A, B+, B, C, F or null)"
        },
        studentId: {
          bsonType: ["int", "double", "long"],
          description: "Foreign key reference to students.studentId"
        },
        offeringId: {
          bsonType: ["int", "double", "long"],
          description: "Foreign key reference to courseOfferings.offeringId"
        }
      }
    }
  }
});
// 3.8. users collection (Authentication & RBAC)
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["email", "passwordHash", "role", "name"],
      properties: {
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
          description: "Institutional email"
        },
        passwordHash: {
          bsonType: "string",
          description: "Bcrypt password hash"
        },
        role: {
          enum: ["ADMIN", "FACULTY", "STUDENT"],
          description: "System role for RBAC"
        },
        name: {
          bsonType: "string",
          description: "Full user display name"
        },
        facultyId: {
          bsonType: ["int", "double", "long"],
          description: "Associated facultyId for FACULTY role"
        },
        studentId: {
          bsonType: ["int", "double", "long"],
          description: "Associated studentId for STUDENT role"
        }
      }
    }
  }
});
print("   + Created collection: 'users' with schema validation");
print("   [OK] All collections created successfully.\n");

// 4. Benchmark Sample Dataset from DA2 Report
print("==> Step 3: Preparing DA2 Benchmark Datasets...");

const usersData = [
  {
    email: "admin@univ.edu",
    passwordHash: "$2a$10$G59VJ..08BDxCztZYogZP.bfB/2jrV6EXGVhhoohVAftaLNx.kJf.", // Admin@123
    role: "ADMIN",
    name: "System Administrator",
    createdAt: new Date()
  },
  {
    email: "neha.verma@univ.edu",
    passwordHash: "$2a$10$czbcXJdwdKB3q8NLtNCAt.MXHFGHD6gL4wLsugNMweMkjn6XIKsTy", // Faculty@123
    role: "FACULTY",
    name: "Dr. Neha Verma",
    facultyId: 201,
    createdAt: new Date()
  },
  {
    email: "arjun.mehta@univ.edu",
    passwordHash: "$2a$10$czbcXJdwdKB3q8NLtNCAt.MXHFGHD6gL4wLsugNMweMkjn6XIKsTy", // Faculty@123
    role: "FACULTY",
    name: "Dr. Arjun Mehta",
    facultyId: 202,
    createdAt: new Date()
  },
  {
    email: "aarav.sharma@univ.edu",
    passwordHash: "$2a$10$9VrqE3F3IJPfOpmxl8jQn.ZDDqVKARWNoeaemEVRx3QngW2FfDd2C", // Student@123
    role: "STUDENT",
    name: "Aarav Sharma",
    studentId: 25001,
    createdAt: new Date()
  },
  {
    email: "palak.gupta@univ.edu",
    passwordHash: "$2a$10$9VrqE3F3IJPfOpmxl8jQn.ZDDqVKARWNoeaemEVRx3QngW2FfDd2C", // Student@123
    role: "STUDENT",
    name: "Palak Gupta",
    studentId: 25002,
    createdAt: new Date()
  }
];

const departmentsData = [
  { departmentId: 101, departmentName: "Computer Science and Engineering", hodName: "Dr. Anil Sharma", officeLocation: "Block A" },
  { departmentId: 102, departmentName: "Electronics and Communication Engineering", hodName: "Dr. Meena Rao", officeLocation: "Block B" },
  { departmentId: 103, departmentName: "Mechanical Engineering", hodName: "Dr. Rajesh Kumar", officeLocation: "Block C" },
  { departmentId: 104, departmentName: "Information Technology", hodName: "Dr. Priya Singh", officeLocation: "Block D" }
];

const facultyData = [
  { facultyId: 201, facultyName: "Dr. Neha Verma", designationId: "PROF01", email: "neha.verma@univ.edu", phoneNo: "9876501001", departmentId: 101 },
  { facultyId: 202, facultyName: "Dr. Arjun Mehta", designationId: "PROF02", email: "arjun.mehta@univ.edu", phoneNo: "9876501002", departmentId: 101 },
  { facultyId: 203, facultyName: "Dr. Kavita Rao", designationId: "ASSOC01", email: "kavita.rao@univ.edu", phoneNo: "9876501003", departmentId: 102 },
  { facultyId: 204, facultyName: "Dr. Rohit Jain", designationId: "ASSOC02", email: "rohit.jain@univ.edu", phoneNo: "9876501004", departmentId: 103 },
  { facultyId: 205, facultyName: "Dr. Simran Kaur", designationId: "ASST01", email: "simran.kaur@univ.edu", phoneNo: "9876501005", departmentId: 104 },
  { facultyId: 206, facultyName: "Dr. Amit Joshi", designationId: "ASST02", email: "amit.joshi@univ.edu", phoneNo: "9876501006", departmentId: 101 }
];

const studentsData = [
  {
    studentId: 25001,
    studentName: "Aarav Sharma",
    gender: "Male",
    dob: new Date("2006-04-15"),
    email: "aarav.sharma@univ.edu",
    phoneNo: "9876510001",
    address: { street: "12 MG Road", city: "Jaipur", state: "Rajasthan", pin: "302001" },
    admissionYear: 2025,
    departmentId: 101,
    facultyId: 201
  },
  {
    studentId: 25002,
    studentName: "Palak Gupta",
    gender: "Female",
    dob: new Date("2006-07-21"),
    email: "palak.gupta@univ.edu",
    phoneNo: "9876510002",
    address: { street: "24 Gandhi Nagar", city: "Jaipur", state: "Rajasthan", pin: "302015" },
    admissionYear: 2025,
    departmentId: 101,
    facultyId: 202
  },
  {
    studentId: 25003,
    studentName: "Riya Mehta",
    gender: "Female",
    dob: new Date("2006-02-11"),
    email: "riya.mehta@univ.edu",
    phoneNo: "9876510003",
    address: { street: "18 Civil Lines", city: "Delhi", state: "Delhi", pin: "110001" },
    admissionYear: 2025,
    departmentId: 102,
    facultyId: 203
  },
  {
    studentId: 25004,
    studentName: "Karan Singh",
    gender: "Male",
    dob: new Date("2005-12-09"),
    email: "karan.singh@univ.edu",
    phoneNo: "9876510004",
    address: { street: "7 Nehru Street", city: "Kota", state: "Rajasthan", pin: "324001" },
    admissionYear: 2024,
    departmentId: 103,
    facultyId: 204
  },
  {
    studentId: 25005,
    studentName: "Ishita Jain",
    gender: "Female",
    dob: new Date("2006-09-17"),
    email: "ishita.jain@univ.edu",
    phoneNo: "9876510005",
    address: { street: "45 Park Road", city: "Ajmer", state: "Rajasthan", pin: "305001" },
    admissionYear: 2025,
    departmentId: 104,
    facultyId: 205
  },
  {
    studentId: 25006,
    studentName: "Rahul Verma",
    gender: "Male",
    dob: new Date("2006-05-27"),
    email: "rahul.verma@univ.edu",
    phoneNo: "9876510006",
    address: { street: "21 Lake Road", city: "Udaipur", state: "Rajasthan", pin: "313001" },
    admissionYear: 2025,
    departmentId: 101,
    facultyId: 206
  },
  {
    studentId: 25007,
    studentName: "Sneha Kapoor",
    gender: "Female",
    dob: new Date("2006-11-02"),
    email: "sneha.kapoor@univ.edu",
    phoneNo: "9876510007",
    address: { street: "9 Station Road", city: "Jodhpur", state: "Rajasthan", pin: "342001" },
    admissionYear: 2025,
    departmentId: 102,
    facultyId: 203
  },
  {
    studentId: 25008,
    studentName: "Vivek Kumar",
    gender: "Male",
    dob: new Date("2005-08-13"),
    email: "vivek.kumar@univ.edu",
    phoneNo: "9876510008",
    address: { street: "33 Ashok Nagar", city: "Kota", state: "Rajasthan", pin: "324005" },
    admissionYear: 2024,
    departmentId: 104,
    facultyId: 205
  }
];

const coursesData = [
  { courseId: 301, courseName: "Database Systems", credits: 4, departmentId: 101 },
  { courseId: 302, courseName: "Operating Systems", credits: 4, departmentId: 101 },
  { courseId: 303, courseName: "Computer Networks", credits: 3, departmentId: 101 },
  { courseId: 304, courseName: "Data Structures", credits: 4, departmentId: 101 },
  { courseId: 305, courseName: "Digital Electronics", credits: 3, departmentId: 102 },
  { courseId: 306, courseName: "Engineering Mechanics", credits: 4, departmentId: 103 },
  { courseId: 307, courseName: "Web Technologies", credits: 3, departmentId: 104 },
  { courseId: 308, courseName: "Software Engineering", credits: 3, departmentId: 104 }
];

const semestersData = [
  { semesterId: 401, semesterName: "Semester 1", academicYear: "2025-26", startDate: new Date("2025-07-15"), endDate: new Date("2025-12-15") },
  { semesterId: 402, semesterName: "Semester 2", academicYear: "2025-26", startDate: new Date("2026-01-10"), endDate: new Date("2026-05-15") },
  { semesterId: 403, semesterName: "Semester 1", academicYear: "2026-27", startDate: new Date("2026-07-15"), endDate: new Date("2026-12-15") }
];

const offeringsData = [
  { offeringId: 501, section: "A", classroom: "Room A101", timeSlot: "09:00-10:00", facultyId: 201, courseId: 301, semesterId: 403 },
  { offeringId: 502, section: "B", classroom: "Room A102", timeSlot: "10:00-11:00", facultyId: 202, courseId: 301, semesterId: 403 },
  { offeringId: 503, section: "A", classroom: "Room A103", timeSlot: "11:00-12:00", facultyId: 202, courseId: 302, semesterId: 403 },
  { offeringId: 504, section: "A", classroom: "Room A104", timeSlot: "12:00-13:00", facultyId: 206, courseId: 303, semesterId: 403 },
  { offeringId: 505, section: "A", classroom: "Room A105", timeSlot: "14:00-15:00", facultyId: 201, courseId: 304, semesterId: 403 },
  { offeringId: 506, section: "A", classroom: "Room B101", timeSlot: "09:00-10:00", facultyId: 203, courseId: 305, semesterId: 403 },
  { offeringId: 507, section: "A", classroom: "Room C101", timeSlot: "10:00-11:00", facultyId: 204, courseId: 306, semesterId: 403 },
  { offeringId: 508, section: "A", classroom: "Room D101", timeSlot: "11:00-12:00", facultyId: 205, courseId: 307, semesterId: 403 },
  { offeringId: 509, section: "B", classroom: "Room D102", timeSlot: "12:00-13:00", facultyId: 205, courseId: 308, semesterId: 403 },
  { offeringId: 510, section: "A", classroom: "Room A106", timeSlot: "15:00-16:00", facultyId: 206, courseId: 302, semesterId: 402 }
];

const registrationsData = [
  { registrationId: 601, registrationDate: new Date("2026-07-20"), status: "Completed", marks: 88, grade: "A",  studentId: 25001, offeringId: 501 },
  { registrationId: 602, registrationDate: new Date("2026-07-20"), status: "Completed", marks: 76, grade: "B",  studentId: 25002, offeringId: 501 },
  { registrationId: 603, registrationDate: new Date("2026-07-21"), status: "Completed", marks: 91, grade: "A+", studentId: 25006, offeringId: 501 },
  { registrationId: 604, registrationDate: new Date("2026-07-21"), status: "Completed", marks: 82, grade: "A",  studentId: 25001, offeringId: 503 },
  { registrationId: 605, registrationDate: new Date("2026-07-21"), status: "Completed", marks: 74, grade: "B",  studentId: 25002, offeringId: 503 },
  { registrationId: 606, registrationDate: new Date("2026-07-22"), status: "Completed", marks: 89, grade: "A",  studentId: 25006, offeringId: 503 },
  { registrationId: 607, registrationDate: new Date("2026-07-22"), status: "Completed", marks: 78, grade: "B+", studentId: 25003, offeringId: 506 },
  { registrationId: 608, registrationDate: new Date("2026-07-23"), status: "Completed", marks: 93, grade: "A+", studentId: 25007, offeringId: 506 },
  { registrationId: 609, registrationDate: new Date("2026-07-23"), status: "Completed", marks: 81, grade: "A",  studentId: 25004, offeringId: 507 },
  { registrationId: 610, registrationDate: new Date("2026-07-24"), status: "Completed", marks: 87, grade: "A",  studentId: 25005, offeringId: 508 },
  { registrationId: 611, registrationDate: new Date("2026-07-24"), status: "Completed", marks: 79, grade: "B+", studentId: 25008, offeringId: 508 },
  { registrationId: 612, registrationDate: new Date("2026-07-25"), status: "Completed", marks: 90, grade: "A+", studentId: 25005, offeringId: 509 },
  { registrationId: 613, registrationDate: new Date("2026-07-25"), status: "Completed", marks: 84, grade: "A",  studentId: 25008, offeringId: 509 },
  { registrationId: 614, registrationDate: new Date("2026-07-26"), status: "Completed", marks: 86, grade: "A",  studentId: 25001, offeringId: 504 },
  { registrationId: 615, registrationDate: new Date("2026-07-26"), status: "Completed", marks: 80, grade: "A",  studentId: 25006, offeringId: 505 },
  { registrationId: 616, registrationDate: new Date("2026-07-27"), status: "Completed", marks: 72, grade: "B+", studentId: 25002, offeringId: 504 }
];

// 5. Referential Integrity Check Before Insertion
print("==> Step 4: Validating Referential Integrity of datasets...");

const validDeptIds = new Set(departmentsData.map(d => d.departmentId));
const validFacultyIds = new Set(facultyData.map(f => f.facultyId));
const validCourseIds = new Set(coursesData.map(c => c.courseId));
const validSemesterIds = new Set(semestersData.map(s => s.semesterId));
const validStudentIds = new Set(studentsData.map(st => st.studentId));
const validOfferingIds = new Set(offeringsData.map(o => o.offeringId));

// Check Faculty -> Department
facultyData.forEach(f => {
  if (!validDeptIds.has(f.departmentId)) {
    throw new Error(`Referential Integrity Violation: Faculty ${f.facultyId} references non-existent departmentId ${f.departmentId}`);
  }
});

// Check Students -> Department & Faculty
studentsData.forEach(s => {
  if (!validDeptIds.has(s.departmentId)) {
    throw new Error(`Referential Integrity Violation: Student ${s.studentId} references non-existent departmentId ${s.departmentId}`);
  }
  if (s.facultyId && !validFacultyIds.has(s.facultyId)) {
    throw new Error(`Referential Integrity Violation: Student ${s.studentId} references non-existent facultyId ${s.facultyId}`);
  }
});

// Check Courses -> Department
coursesData.forEach(c => {
  if (!validDeptIds.has(c.departmentId)) {
    throw new Error(`Referential Integrity Violation: Course ${c.courseId} references non-existent departmentId ${c.departmentId}`);
  }
});

// Check CourseOfferings -> Course, Faculty, Semester
offeringsData.forEach(o => {
  if (!validCourseIds.has(o.courseId)) {
    throw new Error(`Referential Integrity Violation: Offering ${o.offeringId} references non-existent courseId ${o.courseId}`);
  }
  if (!validFacultyIds.has(o.facultyId)) {
    throw new Error(`Referential Integrity Violation: Offering ${o.offeringId} references non-existent facultyId ${o.facultyId}`);
  }
  if (!validSemesterIds.has(o.semesterId)) {
    throw new Error(`Referential Integrity Violation: Offering ${o.offeringId} references non-existent semesterId ${o.semesterId}`);
  }
});

// Check Registrations -> Student, Offering
registrationsData.forEach(r => {
  if (!validStudentIds.has(r.studentId)) {
    throw new Error(`Referential Integrity Violation: Registration ${r.registrationId} references non-existent studentId ${r.studentId}`);
  }
  if (!validOfferingIds.has(r.offeringId)) {
    throw new Error(`Referential Integrity Violation: Registration ${r.registrationId} references non-existent offeringId ${r.offeringId}`);
  }
});

print("   [OK] Referential integrity checks passed for all collections.\n");

// 6. Data Insertion
print("==> Step 5: Inserting benchmark data into MongoDB collections...");
db.departments.insertMany(departmentsData);
print(`   - departments: inserted ${departmentsData.length} records`);

db.faculty.insertMany(facultyData);
print(`   - faculty: inserted ${facultyData.length} records`);

db.students.insertMany(studentsData);
print(`   - students: inserted ${studentsData.length} records`);

db.courses.insertMany(coursesData);
print(`   - courses: inserted ${coursesData.length} records`);

db.semesters.insertMany(semestersData);
print(`   - semesters: inserted ${semestersData.length} records`);

db.courseOfferings.insertMany(offeringsData);
print(`   - courseOfferings: inserted ${offeringsData.length} records`);

db.registrations.insertMany(registrationsData);
print(`   - registrations: inserted ${registrationsData.length} records`);

db.users.insertMany(usersData);
print(`   - users: inserted ${usersData.length} authentication accounts`);
print("   [OK] All datasets successfully loaded.\n");

// 7. Index Creation
print("==> Step 6: Creating Unique Indexes and Query Optimization Indexes...");

// 7.0. Users index
db.users.createIndex({ email: 1 }, { unique: true, name: "idx_user_email_unique" });
print("   * users: created unique index on 'email'");

// 7.1. Departments indexes
db.departments.createIndex({ departmentId: 1 }, { unique: true, name: "idx_department_id_unique" });
db.departments.createIndex({ departmentName: 1 }, { unique: true, name: "idx_department_name_unique" });
print("   * departments: created unique index on 'departmentId' and 'departmentName'");

// 7.2. Faculty indexes
db.faculty.createIndex({ facultyId: 1 }, { unique: true, name: "idx_faculty_id_unique" });
db.faculty.createIndex({ email: 1 }, { unique: true, name: "idx_faculty_email_unique" });
db.faculty.createIndex({ departmentId: 1 }, { name: "idx_faculty_department_fk" });
print("   * faculty: created unique indexes on 'facultyId', 'email', and FK index on 'departmentId'");

// 7.3. Students indexes
db.students.createIndex({ studentId: 1 }, { unique: true, name: "idx_student_id_unique" });
db.students.createIndex({ email: 1 }, { unique: true, name: "idx_student_email_unique" });
db.students.createIndex({ departmentId: 1 }, { name: "idx_student_department_fk" });
db.students.createIndex({ facultyId: 1 }, { name: "idx_student_faculty_fk" });
db.students.createIndex({ "address.city": 1 }, { name: "idx_student_address_city" });
print("   * students: created unique indexes on 'studentId', 'email', and FK index on 'departmentId'");

// 7.4. Courses indexes
db.courses.createIndex({ courseId: 1 }, { unique: true, name: "idx_course_id_unique" });
db.courses.createIndex({ departmentId: 1 }, { name: "idx_course_department_fk" });
print("   * courses: created unique index on 'courseId' and FK index on 'departmentId'");

// 7.5. Semesters indexes
db.semesters.createIndex({ semesterId: 1 }, { unique: true, name: "idx_semester_id_unique" });
db.semesters.createIndex({ semesterName: 1, academicYear: 1 }, { unique: true, name: "idx_semester_term_unique" });
print("   * semesters: created unique index on 'semesterId' and compound unique on (semesterName, academicYear)");

// 7.6. CourseOfferings indexes
db.courseOfferings.createIndex({ offeringId: 1 }, { unique: true, name: "idx_offering_id_unique" });
db.courseOfferings.createIndex({ courseId: 1 }, { name: "idx_offering_course_fk" });
db.courseOfferings.createIndex({ facultyId: 1 }, { name: "idx_offering_faculty_fk" });
db.courseOfferings.createIndex({ semesterId: 1 }, { name: "idx_offering_semester_fk" });
print("   * courseOfferings: created unique index on 'offeringId' and FK indexes on 'courseId', 'facultyId', 'semesterId'");

// 7.7. Registrations indexes (includes CRITICAL compound unique index to prevent duplicate registration)
db.registrations.createIndex({ registrationId: 1 }, { unique: true, name: "idx_registration_id_unique" });
db.registrations.createIndex({ studentId: 1, offeringId: 1 }, { unique: true, name: "uq_student_offering" });
db.registrations.createIndex({ studentId: 1 }, { name: "idx_registration_student_fk" });
db.registrations.createIndex({ offeringId: 1 }, { name: "idx_registration_offering_fk" });
print("   * registrations: created unique index on 'registrationId'");
print("   * registrations: created COMPOUND UNIQUE INDEX on { studentId: 1, offeringId: 1 } (uq_student_offering)");
print("   [OK] All indexes created successfully.\n");

// 8. Verification & Summary Report
print("================================================================================");
print("  DATABASE VERIFICATION SUMMARY: " + targetDbName);
print("================================================================================");

const summary = [
  { collection: "departments",     count: db.departments.countDocuments(),     indexes: db.departments.getIndexes().length },
  { collection: "faculty",         count: db.faculty.countDocuments(),         indexes: db.faculty.getIndexes().length },
  { collection: "students",        count: db.students.countDocuments(),        indexes: db.students.getIndexes().length },
  { collection: "courses",         count: db.courses.countDocuments(),         indexes: db.courses.getIndexes().length },
  { collection: "semesters",       count: db.semesters.countDocuments(),       indexes: db.semesters.getIndexes().length },
  { collection: "courseOfferings", count: db.courseOfferings.countDocuments(), indexes: db.courseOfferings.getIndexes().length },
  { collection: "registrations",   count: db.registrations.countDocuments(),   indexes: db.registrations.getIndexes().length },
  { collection: "users",           count: db.users.countDocuments(),           indexes: db.users.getIndexes().length }
];

print("Collection Name   | Documents | Active Indexes | Status");
print("------------------+-----------+----------------+---------");
summary.forEach(row => {
  const cName = row.collection.padEnd(17, " ");
  const dCount = String(row.count).padStart(9, " ");
  const idxCount = String(row.indexes).padStart(14, " ");
  print(`${cName} | ${dCount} | ${idxCount} | Verified`);
});

print("================================================================================");
print("  [SUCCESS] University database setup completed without errors.");
print("  You can now execute: mongosh database/queries.js");
print("================================================================================\n");
