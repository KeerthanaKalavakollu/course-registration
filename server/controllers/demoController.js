const { getDB } = require("../config/db");

exports.getSummary = async (req, res) => {
  try {
    const db = getDB();
    const collections = [
      "departments",
      "faculty",
      "students",
      "courses",
      "semesters",
      "courseOfferings",
      "registrations",
      "users"
    ];

    const details = [];

    for (const collName of collections) {
      const count = await db.collection(collName).countDocuments();
      const indexes = await db.collection(collName).indexes();
      const sample = await db.collection(collName).findOne({}, { projection: { passwordHash: 0 } });

      details.push({
        collection: collName,
        documentCount: count,
        indexCount: indexes.length,
        indexes: indexes.map(i => ({ name: i.name, key: i.key, unique: !!i.unique })),
        sampleDocument: sample
      });
    }

    res.json({
      success: true,
      database: "universityDB",
      connectedEngine: "MongoDB Community Server (Official Node.js Driver)",
      collections: details
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching database summary: " + err.message });
  }
};

exports.getIndexes = async (req, res) => {
  try {
    const db = getDB();
    const collections = [
      "departments",
      "faculty",
      "students",
      "courses",
      "semesters",
      "courseOfferings",
      "registrations"
    ];

    const result = {};
    for (const name of collections) {
      result[name] = await db.collection(name).indexes();
    }

    res.json({
      success: true,
      data: result,
      criticalIndex: {
        collection: "registrations",
        indexName: "uq_student_offering",
        keys: { studentId: 1, offeringId: 1 },
        unique: true,
        academicPurpose: "Guarantees M:N associative uniqueness and prevents duplicate student course enrollment directly at the database engine level."
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAggregations = async (req, res) => {
  try {
    const db = getDB();

    // Run real live aggregations corresponding to the DA2 report queries

    // 1. DA2 Query 2: Students with their Departments
    const q2 = await db.collection("students").aggregate([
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
      { $sort: { studentId: 1 } },
      { $limit: 5 }
    ]).toArray();

    // 2. DA2 Query 4: Multi-Table Course Offering Full Details
    const q4 = await db.collection("courseOfferings").aggregate([
      {
        $lookup: {
          from: "courses",
          localField: "courseId",
          foreignField: "courseId",
          as: "c"
        }
      },
      { $unwind: "$c" },
      {
        $lookup: {
          from: "faculty",
          localField: "facultyId",
          foreignField: "facultyId",
          as: "f"
        }
      },
      { $unwind: "$f" },
      {
        $lookup: {
          from: "semesters",
          localField: "semesterId",
          foreignField: "semesterId",
          as: "s"
        }
      },
      { $unwind: "$s" },
      {
        $project: {
          _id: 0,
          offeringId: 1,
          courseName: "$c.courseName",
          credits: "$c.credits",
          facultyName: "$f.facultyName",
          section: 1,
          classroom: 1,
          timeSlot: 1,
          semester: "$s.semesterName"
        }
      },
      { $sort: { offeringId: 1 } },
      { $limit: 5 }
    ]).toArray();

    // 3. DA2 Query 6: Students Scoring > 85 Marks
    const q6 = await db.collection("registrations").aggregate([
      { $match: { marks: { $gt: 85 } } },
      {
        $lookup: {
          from: "students",
          localField: "studentId",
          foreignField: "studentId",
          as: "st"
        }
      },
      { $unwind: "$st" },
      {
        $lookup: {
          from: "courseOfferings",
          localField: "offeringId",
          foreignField: "offeringId",
          as: "off"
        }
      },
      { $unwind: "$off" },
      {
        $lookup: {
          from: "courses",
          localField: "off.courseId",
          foreignField: "courseId",
          as: "c"
        }
      },
      { $unwind: "$c" },
      {
        $project: {
          _id: 0,
          studentName: "$st.studentName",
          courseName: "$c.courseName",
          marks: 1,
          grade: 1
        }
      },
      { $sort: { marks: -1 } }
    ]).toArray();

    // 4. DA2 Query 7: Department-wise Enrolled Student Count
    const q7 = await db.collection("departments").aggregate([
      {
        $lookup: {
          from: "students",
          localField: "departmentId",
          foreignField: "departmentId",
          as: "enrolled"
        }
      },
      {
        $project: {
          _id: 0,
          departmentId: 1,
          departmentName: 1,
          studentCount: { $size: "$enrolled" }
        }
      },
      { $sort: { studentCount: -1 } }
    ]).toArray();

    // 5. DA2 Query 8: Average Marks by Course
    const q8 = await db.collection("registrations").aggregate([
      {
        $lookup: {
          from: "courseOfferings",
          localField: "offeringId",
          foreignField: "offeringId",
          as: "off"
        }
      },
      { $unwind: "$off" },
      {
        $lookup: {
          from: "courses",
          localField: "off.courseId",
          foreignField: "courseId",
          as: "c"
        }
      },
      { $unwind: "$c" },
      {
        $group: {
          _id: "$c.courseName",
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
      },
      { $sort: { averageMarks: -1 } }
    ]).toArray();

    // 6. PL/SQL Function Equivalent: Student 25001 Average
    const studentAvg = await db.collection("registrations").aggregate([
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

    const demonstrations = [
      {
        id: "DA2_Q2",
        title: "DA2 Query 2: Students with their Departments",
        purpose: "Demonstrates 1:N join between Students and Departments using $lookup stage in aggregation.",
        mongoshQuery: `db.students.aggregate([\n  { $lookup: { from: "departments", localField: "departmentId", foreignField: "departmentId", as: "dept" } },\n  { $unwind: "$dept" },\n  { $project: { _id: 0, studentId: 1, studentName: 1, departmentName: "$dept.departmentName" } }\n])`,
        sqlEquivalence: "SELECT s.Student_ID, s.Student_Name, d.Department_Name FROM Student s JOIN Department d ON s.Department_ID = d.Department_ID;",
        result: q2,
        explanation: "Combines student demographics with their parent department name without data duplication (preserving 3NF)."
      },
      {
        id: "DA2_Q4",
        title: "DA2 Query 4: Course Offering Full Details (4-Way Join)",
        purpose: "Performs multi-collection joins resolving Offering -> Course, Offering -> Faculty, Offering -> Semester.",
        mongoshQuery: `db.courseOfferings.aggregate([\n  { $lookup: { from: "courses", localField: "courseId", foreignField: "courseId", as: "c" } }, { $unwind: "$c" },\n  { $lookup: { from: "faculty", localField: "facultyId", foreignField: "facultyId", as: "f" } }, { $unwind: "$f" },\n  { $lookup: { from: "semesters", localField: "semesterId", foreignField: "semesterId", as: "s" } }, { $unwind: "$s" },\n  { $project: { _id: 0, offeringId: 1, courseName: "$c.courseName", credits: "$c.credits", facultyName: "$f.facultyName", section: 1, classroom: 1, timeSlot: 1, semester: "$s.semesterName" } }\n])`,
        sqlEquivalence: "SELECT co.Offering_ID, c.Course_Name, f.Faculty_Name, co.Section, co.Classroom, co.Time_Slot, se.Semester_Name FROM Course_Offering co JOIN Course c ON co.Course_ID = c.Course_ID JOIN Faculty f ON co.Faculty_ID = f.Faculty_ID JOIN Semester se ON co.Semester_ID = se.Semester_ID;",
        result: q4,
        explanation: "Assembles schedule, room, teacher, and subject attributes for each section offering dynamically."
      },
      {
        id: "DA2_Q6",
        title: "DA2 Query 6: Students Scoring Greater than 85 Marks",
        purpose: "Demonstrates $match filtering on marks combined with multi-stage $lookup.",
        mongoshQuery: `db.registrations.aggregate([\n  { $match: { marks: { $gt: 85 } } },\n  { $lookup: { from: "students", localField: "studentId", foreignField: "studentId", as: "st" } }, { $unwind: "$st" },\n  { $lookup: { from: "courseOfferings", localField: "offeringId", foreignField: "offeringId", as: "off" } }, { $unwind: "$off" },\n  { $lookup: { from: "courses", localField: "off.courseId", foreignField: "courseId", as: "c" } }, { $unwind: "$c" },\n  { $project: { _id: 0, studentName: "$st.studentName", courseName: "$c.courseName", marks: 1, grade: 1 } },\n  { $sort: { marks: -1 } }\n])`,
        sqlEquivalence: "SELECT s.Student_Name, c.Course_Name, r.Marks FROM Registration r JOIN Student s ON r.Student_ID = s.Student_ID JOIN Course_Offering co ON r.Offering_ID = co.Offering_ID JOIN Course c ON co.Course_ID = c.Course_ID WHERE r.Marks > 85;",
        result: q6,
        explanation: "Filters high achievers across courses, sorting descending by marks."
      },
      {
        id: "DA2_Q7",
        title: "DA2 Query 7: Department-Wise Student Enrollment (GROUP BY)",
        purpose: "Aggregates students per department using $lookup and array sizing ($size).",
        mongoshQuery: `db.departments.aggregate([\n  { $lookup: { from: "students", localField: "departmentId", foreignField: "departmentId", as: "enrolled" } },\n  { $project: { _id: 0, departmentId: 1, departmentName: 1, studentCount: { $size: "$enrolled" } } },\n  { $sort: { studentCount: -1 } }\n])`,
        sqlEquivalence: "SELECT d.Department_Name, COUNT(s.Student_ID) AS Student_Count FROM Department d LEFT JOIN Student s ON d.Department_ID = s.Department_ID GROUP BY d.Department_Name;",
        result: q7,
        explanation: "Computes enrolled students in CSE (3), ECE (2), IT (2), and Mechanical (1)."
      },
      {
        id: "DA2_Q8",
        title: "DA2 Query 8: Average Marks by Course",
        purpose: "Calculates average academic performance per course using $group and $avg with 2-decimal rounding.",
        mongoshQuery: `db.registrations.aggregate([\n  { $lookup: { from: "courseOfferings", localField: "offeringId", foreignField: "offeringId", as: "off" } }, { $unwind: "$off" },\n  { $lookup: { from: "courses", localField: "off.courseId", foreignField: "courseId", as: "c" } }, { $unwind: "$c" },\n  { $group: { _id: "$c.courseName", averageMarks: { $avg: "$marks" }, studentCount: { $sum: 1 } } },\n  { $project: { _id: 0, courseName: "$_id", averageMarks: { $round: ["$averageMarks", 2] }, studentCount: 1 } }\n])`,
        sqlEquivalence: "SELECT c.Course_Name, ROUND(AVG(r.Marks), 2) AS Average_Marks FROM Registration r JOIN Course_Offering co ON r.Offering_ID = co.Offering_ID JOIN Course c ON co.Course_ID = c.Course_ID GROUP BY c.Course_Name;",
        result: q8,
        explanation: "Ranks courses by academic difficulty and average grade achievement."
      },
      {
        id: "PLSQL_AVG",
        title: "PL/SQL Equivalence: Function Get_Student_Average(25001)",
        purpose: "Calculates average score for student 25001, reproducing PL/SQL function output (85.33).",
        mongoshQuery: `db.registrations.aggregate([\n  { $match: { studentId: 25001 } },\n  { $group: { _id: "$studentId", averageMarks: { $avg: "$marks" }, totalCourses: { $sum: 1 } } },\n  { $project: { _id: 0, studentId: "$_id", totalCourses: 1, averageMarks: { $round: ["$averageMarks", 2] } } }\n])`,
        sqlEquivalence: "SELECT Get_Student_Average(25001) AS Average_Marks FROM dual;",
        result: studentAvg,
        explanation: "Computes GPA basis for Student Aarav Sharma across 3 registered courses, yielding 85.33."
      }
    ];

    res.json({
      success: true,
      demonstrations
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error running aggregations: " + err.message });
  }
};
