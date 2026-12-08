/**
 * ==============================================================================
 * University Course Registration and Academic Management System
 * Comprehensive Queries, Aggregations & Database Demonstrations
 * ==============================================================================
 * Database: universityDB (Local MongoDB Community Server)
 * Usage: mongosh database/queries.js
 *
 * Demonstrates:
 * 1. find & findOne
 * 2. insertOne & insertMany (with safe rollback)
 * 3. updateOne & updateMany
 * 4. deleteOne & deleteMany
 * 5. Sorting, filtering & projections
 * 6. countDocuments & distinct
 * 7. Indexes inspection (getIndexes)
 * 8. Aggregation pipelines ($lookup, $match, $group, $sort, $project)
 * 9. Students registered for a specific course
 * 10. Department-wise student counts
 * 11. Course enrollment counts
 * 12. Semester-wise registrations
 * 13. Faculty teaching assignments workload
 * 14. Student marks, grades & average marks (PL/SQL equivalents)
 * 15. Duplicate registration prevention (E11000 compound index check)
 * ==============================================================================
 */

const targetDbName = "universityDB";
const db = db.getSiblingDB(targetDbName);

function printHeader(title) {
  print("\n" + "=".repeat(80));
  print("  " + title);
  print("=".repeat(80));
}

function printSubHeader(title) {
  print("\n--- " + title + " ---");
}

printHeader("ACADEMIC MANAGEMENT SYSTEM — MONGODB QUERY SUITE");
print("Target Database: " + targetDbName);
print("Executed at:     " + new Date().toISOString());

// ==============================================================================
// 1. BASIC RETRIEVAL: find, findOne, PROJECTIONS, SORTING & FILTERING
// ==============================================================================
printHeader("1. BASIC RETRIEVAL: find, findOne, PROJECTIONS, SORTING & FILTERING");

printSubHeader("1.1. findOne: Retrieve a specific Student (ID: 25001) showing composite Address");
const student25001 = db.students.findOne({ studentId: 25001 });
printjson(student25001);

printSubHeader("1.2. find with Projections: Student names, institutional emails & city (suppressing _id)");
const studentContacts = db.students.find(
  {},
  { _id: 0, studentId: 1, studentName: 1, email: 1, "address.city": 1 }
).toArray();
printjson(studentContacts);

printSubHeader("1.3. Sorting & Filtering: Courses with credits >= 4, sorted by credits DESC, courseName ASC");
const heavyCourses = db.courses.find(
  { credits: { $gte: 4 } },
  { _id: 0, courseId: 1, courseName: 1, credits: 1, departmentId: 1 }
).sort({ credits: -1, courseName: 1 }).toArray();
printjson(heavyCourses);

printSubHeader("1.4. Filtering with $in and Regular Expressions: Faculty with PROF designation");
const professors = db.faculty.find(
  { designationId: { $in: ["PROF01", "PROF02"] } },
  { _id: 0, facultyId: 1, facultyName: 1, designationId: 1, email: 1 }
).toArray();
printjson(professors);

// ==============================================================================
// 2. INSERT OPERATIONS: insertOne & insertMany (with verification & cleanup)
// ==============================================================================
printHeader("2. INSERT OPERATIONS: insertOne & insertMany (Safe Demonstration)");

printSubHeader("2.1. insertOne: Adding a temporary visitor student");
const demoStudent = {
  studentId: 99001,
  studentName: "Demo Student Temp",
  gender: "Male",
  dob: new Date("2005-01-01"),
  email: "demo.student@univ.edu",
  phoneNo: "9876599999",
  address: { street: "100 Innovation Blvd", city: "Bengaluru", state: "Karnataka", pin: "560001" },
  admissionYear: 2026,
  departmentId: 101,
  facultyId: 201
};
const insertOneRes = db.students.insertOne(demoStudent);
print(`[OK] Inserted 1 student. Acknowledged: ${insertOneRes.acknowledged}, InsertedId: ${insertOneRes.insertedId}`);

printSubHeader("2.2. insertMany: Adding temporary elective courses");
const demoCourses = [
  { courseId: 901, courseName: "Cloud Computing Architectures", credits: 3, departmentId: 101 },
  { courseId: 902, courseName: "Applied Artificial Intelligence", credits: 4, departmentId: 101 }
];
const insertManyRes = db.courses.insertMany(demoCourses);
print(`[OK] Inserted ${Object.keys(insertManyRes.insertedIds).length} temporary courses.`);

// ==============================================================================
// 3. UPDATE OPERATIONS: updateOne & updateMany ($set, $inc)
// ==============================================================================
printHeader("3. UPDATE OPERATIONS: updateOne & updateMany");

printSubHeader("3.1. updateOne: Update contact phone and city for temporary student 99001");
const updateOneRes = db.students.updateOne(
  { studentId: 99001 },
  { $set: { phoneNo: "9123456789", "address.city": "Mysuru" } }
);
print(`Matched: ${updateOneRes.matchedCount}, Modified: ${updateOneRes.modifiedCount}`);

const updatedStudent = db.students.findOne({ studentId: 99001 }, { _id: 0, studentId: 1, studentName: 1, phoneNo: 1, "address.city": 1 });
print("Updated Document State:");
printjson(updatedStudent);

printSubHeader("3.2. updateMany: Add 'status: Demo' tag to all 900-series temporary courses");
const updateManyRes = db.courses.updateMany(
  { courseId: { $gte: 900 } },
  { $set: { isDemo: true } }
);
print(`Matched: ${updateManyRes.matchedCount}, Modified: ${updateManyRes.modifiedCount}`);

// ==============================================================================
// 4. DELETE OPERATIONS: deleteOne & deleteMany (Cleanup of demo data)
// ==============================================================================
printHeader("4. DELETE OPERATIONS: deleteOne & deleteMany (Rollback Demo Data)");

printSubHeader("4.1. deleteOne: Remove the temporary student 99001");
const deleteOneRes = db.students.deleteOne({ studentId: 99001 });
print(`[OK] Deleted temporary student. Deleted count: ${deleteOneRes.deletedCount}`);

printSubHeader("4.2. deleteMany: Remove the temporary courses 901 and 902");
const deleteManyRes = db.courses.deleteMany({ courseId: { $gte: 900 } });
print(`[OK] Deleted temporary courses. Deleted count: ${deleteManyRes.deletedCount}`);

// ==============================================================================
// 5. UTILITY FUNCTIONS: countDocuments & distinct
// ==============================================================================
printHeader("5. UTILITY FUNCTIONS: countDocuments & distinct");

printSubHeader("5.1. countDocuments across Academic Collections");
print(`Total Departments:     ${db.departments.countDocuments()}`);
print(`Total Faculty Members: ${db.faculty.countDocuments()}`);
print(`Total Students:        ${db.students.countDocuments()}`);
print(`Total Courses:         ${db.courses.countDocuments()}`);
print(`Total Semesters:       ${db.semesters.countDocuments()}`);
print(`Total Course Offerings:${db.courseOfferings.countDocuments()}`);
print(`Total Registrations:   ${db.registrations.countDocuments()}`);

printSubHeader("5.2. distinct: Distinct Student Cities & Course Credits");
const distinctCities = db.students.distinct("address.city");
print("Distinct Student Cities: " + JSON.stringify(distinctCities));

const distinctCredits = db.courses.distinct("credits");
print("Distinct Course Credits: " + JSON.stringify(distinctCredits));

const distinctSemesters = db.courseOfferings.distinct("semesterId");
print("Active Offering Semesters: " + JSON.stringify(distinctSemesters));

// ==============================================================================
// 6. INDEX INSPECTION
// ==============================================================================
printHeader("6. ACTIVE INDEXES INSPECTION (Ensuring Constraints & Performance)");

printSubHeader("Indexes on 'registrations' Collection (including uq_student_offering):");
const regIndexes = db.registrations.getIndexes();
regIndexes.forEach(idx => {
  print(` - Name: ${idx.name.padEnd(28, " ")} Key: ${JSON.stringify(idx.key)} Unique: ${!!idx.unique}`);
});

// ==============================================================================
// 7. AGGREGATIONS & RELATIONAL QUERY REPRODUCTIONS (DA2 Queries 1 to 10)
// ==============================================================================
printHeader("7. AGGREGATIONS & RELATIONAL QUERY REPRODUCTIONS ($lookup Joins)");

printSubHeader("7.1. DA2 Query 2: Students with their Department Names ($lookup)");
const studentsWithDept = db.students.aggregate([
  {
    $lookup: {
      from: "departments",
      localField: "departmentId",
      foreignField: "departmentId",
      as: "dept"
    }
  },
  { $unwind: "$dept" },
  {
    $project: {
      _id: 0,
      studentId: 1,
      studentName: 1,
      departmentName: "$dept.departmentName"
    }
  },
  { $sort: { studentId: 1 } }
]).toArray();
printjson(studentsWithDept);

printSubHeader("7.2. DA2 Query 3: Courses offered by 'Computer Science and Engineering' ($lookup + $match)");
const cseCourses = db.courses.aggregate([
  {
    $lookup: {
      from: "departments",
      localField: "departmentId",
      foreignField: "departmentId",
      as: "dept"
    }
  },
  { $unwind: "$dept" },
  { $match: { "dept.departmentName": "Computer Science and Engineering" } },
  {
    $project: {
      _id: 0,
      courseId: 1,
      courseName: 1,
      credits: 1,
      departmentName: "$dept.departmentName"
    }
  },
  { $sort: { courseId: 1 } }
]).toArray();
printjson(cseCourses);

printSubHeader("7.3. DA2 Query 4: Multi-Table Course Offering Full Details (4-way $lookup)");
const fullOfferings = db.courseOfferings.aggregate([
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
      as: "fac"
    }
  },
  { $unwind: "$fac" },
  {
    $lookup: {
      from: "semesters",
      localField: "semesterId",
      foreignField: "semesterId",
      as: "sem"
    }
  },
  { $unwind: "$sem" },
  {
    $project: {
      _id: 0,
      offeringId: 1,
      courseName: "$course.courseName",
      credits: "$course.credits",
      facultyName: "$fac.facultyName",
      section: 1,
      classroom: 1,
      timeSlot: 1,
      semester: "$sem.semesterName",
      academicYear: "$sem.academicYear"
    }
  },
  { $sort: { offeringId: 1 } }
]).toArray();
printjson(fullOfferings);

printSubHeader("7.4. DA2 Query 5 & 6: Student Registrations with Marks > 85 ($lookup + $match)");
const highScorers = db.registrations.aggregate([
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
  },
  { $sort: { marks: -1 } }
]).toArray();
printjson(highScorers);

printSubHeader("7.5. DA2 Query 7: Department-wise Enrolled Student Counts ($lookup + $project)");
const deptStudentCounts = db.departments.aggregate([
  {
    $lookup: {
      from: "students",
      localField: "departmentId",
      foreignField: "departmentId",
      as: "studentList"
    }
  },
  {
    $project: {
      _id: 0,
      departmentId: 1,
      departmentName: 1,
      studentCount: { $size: "$studentList" }
    }
  },
  { $sort: { studentCount: -1 } }
]).toArray();
printjson(deptStudentCounts);

printSubHeader("7.6. DA2 Query 8: Average Marks by Course ($lookup + $group + $round)");
const avgMarksByCourse = db.registrations.aggregate([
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
      courseId: { $first: "$course.courseId" },
      studentCount: { $sum: 1 },
      averageMarks: { $avg: "$marks" },
      highestMarks: { $max: "$marks" },
      lowestMarks: { $min: "$marks" }
    }
  },
  {
    $project: {
      _id: 0,
      courseId: 1,
      courseName: "$_id",
      studentCount: 1,
      averageMarks: { $round: ["$averageMarks", 2] },
      highestMarks: 1,
      lowestMarks: 1
    }
  },
  { $sort: { averageMarks: -1 } }
]).toArray();
printjson(avgMarksByCourse);

printSubHeader("7.7. Finding Students Registered for Course 301 ('Database Systems')");
const dbStudents = db.registrations.aggregate([
  {
    $lookup: {
      from: "courseOfferings",
      localField: "offeringId",
      foreignField: "offeringId",
      as: "offering"
    }
  },
  { $unwind: "$offering" },
  { $match: { "offering.courseId": 301 } },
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
    $project: {
      _id: 0,
      registrationId: 1,
      studentId: "$student.studentId",
      studentName: "$student.studentName",
      section: "$offering.section",
      timeSlot: "$offering.timeSlot",
      status: 1,
      marks: 1,
      grade: 1
    }
  },
  { $sort: { studentId: 1 } }
]).toArray();
printjson(dbStudents);

printSubHeader("7.8. Course Enrollment Statistics (Registrations per Course)");
const courseEnrollmentStats = db.registrations.aggregate([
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
      courseId: { $first: "$course.courseId" },
      credits: { $first: "$course.credits" },
      totalEnrolled: { $sum: 1 }
    }
  },
  {
    $project: {
      _id: 0,
      courseId: 1,
      courseName: "$_id",
      credits: 1,
      totalEnrolled: 1
    }
  },
  { $sort: { totalEnrolled: -1 } }
]).toArray();
printjson(courseEnrollmentStats);

printSubHeader("7.9. Semester-Wise Registrations Distribution");
const semesterRegistrations = db.registrations.aggregate([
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
      from: "semesters",
      localField: "offering.semesterId",
      foreignField: "semesterId",
      as: "sem"
    }
  },
  { $unwind: "$sem" },
  {
    $group: {
      _id: { semesterId: "$sem.semesterId", semesterName: "$sem.semesterName", academicYear: "$sem.academicYear" },
      totalRegistrations: { $sum: 1 }
    }
  },
  {
    $project: {
      _id: 0,
      semesterId: "$_id.semesterId",
      semesterName: "$_id.semesterName",
      academicYear: "$_id.academicYear",
      totalRegistrations: 1
    }
  },
  { $sort: { semesterId: 1 } }
]).toArray();
printjson(semesterRegistrations);

printSubHeader("7.10. Faculty Teaching Assignments & Workload");
const facultyWorkload = db.faculty.aggregate([
  {
    $lookup: {
      from: "courseOfferings",
      localField: "facultyId",
      foreignField: "facultyId",
      as: "offerings"
    }
  },
  {
    $project: {
      _id: 0,
      facultyId: 1,
      facultyName: 1,
      designationId: 1,
      sectionsCount: { $size: "$offerings" },
      offeringIds: "$offerings.offeringId"
    }
  },
  { $sort: { sectionsCount: -1 } }
]).toArray();
printjson(facultyWorkload);

printSubHeader("7.11. PL/SQL Equivalence: Show Student 25001 Registrations & Overall Average");
const studentSummary = db.registrations.aggregate([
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
    $project: {
      _id: 0,
      courseId: "$course.courseId",
      courseName: "$course.courseName",
      credits: "$course.credits",
      section: "$offering.section",
      marks: 1,
      grade: 1
    }
  }
]).toArray();

const studentAvgResult = db.registrations.aggregate([
  { $match: { studentId: 25001 } },
  {
    $group: {
      _id: "$studentId",
      averageMarks: { $avg: "$marks" },
      totalCourses: { $sum: 1 }
    }
  },
  {
    $project: {
      _id: 0,
      studentId: "$_id",
      totalCourses: 1,
      averageMarks: { $round: ["$averageMarks", 2] }
    }
  }
]).toArray();

print("Registered Courses for Student 25001 (Aarav Sharma):");
printjson(studentSummary);
print("Computed Academic Average (PL/SQL Function Equivalence):");
printjson(studentAvgResult);

// ==============================================================================
// 8. DUPLICATE REGISTRATION PREVENTION TEST
// ==============================================================================
printHeader("8. DUPLICATE REGISTRATION PREVENTION TEST (Compound Unique Index)");

print("Attempting to insert a duplicate registration record:");
print("Student ID: 25001, Offering ID: 501 (Already registered with Registration_ID 601)");

try {
  db.registrations.insertOne({
    registrationId: 99999,
    registrationDate: new Date(),
    status: "Completed",
    marks: 95,
    grade: "A+",
    studentId: 25001,
    offeringId: 501
  });
  print("[FAILED] Error: Duplicate registration was unexpectedly permitted!");
} catch (err) {
  print("\n[SUCCESS] The compound unique index 'uq_student_offering' successfully REJECTED the duplicate registration!");
  print("Intercepted Database Error Message:");
  print("Code: " + err.code + " (" + err.name + ")");
  print("Message snippet: " + err.message);
}

printHeader("QUERY SUITE EXECUTION COMPLETE");
print("All relational academic queries and MongoDB constraints verified.\n");
