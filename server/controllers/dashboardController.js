const { getDB } = require("../config/db");

exports.getStats = async (req, res) => {
  try {
    const db = getDB();

    const [
      studentsCount,
      facultyCount,
      departmentsCount,
      coursesCount,
      offeringsCount,
      registrationsCount,
      completedRegistrationsCount
    ] = await Promise.all([
      db.collection("students").countDocuments(),
      db.collection("faculty").countDocuments(),
      db.collection("departments").countDocuments(),
      db.collection("courses").countDocuments(),
      db.collection("courseOfferings").countDocuments(),
      db.collection("registrations").countDocuments(),
      db.collection("registrations").countDocuments({ status: "Completed" })
    ]);

    // Compute overall average marks
    const avgResult = await db.collection("registrations").aggregate([
      { $match: { marks: { $ne: null } } },
      { $group: { _id: null, avgMarks: { $avg: "$marks" } } }
    ]).toArray();

    const overallAverageMarks = avgResult.length > 0 && avgResult[0].avgMarks
      ? parseFloat(avgResult[0].avgMarks.toFixed(2))
      : 0;

    res.json({
      success: true,
      data: {
        totalStudents: studentsCount,
        totalFaculty: facultyCount,
        totalDepartments: departmentsCount,
        totalCourses: coursesCount,
        totalOfferings: offeringsCount,
        totalRegistrations: registrationsCount,
        completedRegistrations: completedRegistrationsCount,
        overallAverageMarks
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching dashboard statistics: " + err.message });
  }
};

exports.getCharts = async (req, res) => {
  try {
    const db = getDB();

    // 1. Department Student Distribution (DA2 Query 7)
    const deptDistribution = await db.collection("departments").aggregate([
      {
        $lookup: {
          from: "students",
          localField: "departmentId",
          foreignField: "departmentId",
          as: "students"
        }
      },
      {
        $project: {
          _id: 0,
          departmentId: 1,
          name: "$departmentName",
          studentsCount: { $size: "$students" }
        }
      },
      { $sort: { studentsCount: -1 } }
    ]).toArray();

    // 2. Course Enrollment Stats
    const courseEnrollments = await db.collection("registrations").aggregate([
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
          enrolledCount: { $sum: 1 },
          averageMarks: { $avg: "$marks" }
        }
      },
      {
        $project: {
          _id: 0,
          name: "$_id",
          courseId: 1,
          credits: 1,
          enrolledCount: 1,
          averageMarks: { $round: ["$averageMarks", 1] }
        }
      },
      { $sort: { enrolledCount: -1 } }
    ]).toArray();

    // 3. Grade Distribution
    const gradeDistribution = await db.collection("registrations").aggregate([
      { $match: { grade: { $ne: null } } },
      { $group: { _id: "$grade", count: { $sum: 1 } } },
      { $project: { _id: 0, grade: "$_id", count: 1 } },
      { $sort: { grade: 1 } }
    ]).toArray();

    // 4. Faculty Teaching Workload
    const facultyWorkload = await db.collection("faculty").aggregate([
      {
        $lookup: {
          from: "courseOfferings",
          localField: "facultyId",
          foreignField: "facultyId",
          as: "sections"
        }
      },
      {
        $project: {
          _id: 0,
          name: "$facultyName",
          designation: "$designationId",
          sectionsCount: { $size: "$sections" }
        }
      },
      { $sort: { sectionsCount: -1 } }
    ]).toArray();

    // 5. Recent Registrations Feed
    const recentRegistrations = await db.collection("registrations").aggregate([
      { $sort: { registrationDate: -1, _id: -1 } },
      { $limit: 6 },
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
          registrationId: 1,
          registrationDate: 1,
          status: 1,
          marks: 1,
          grade: 1,
          studentName: "$student.studentName",
          courseName: "$course.courseName",
          section: "$offering.section"
        }
      }
    ]).toArray();

    res.json({
      success: true,
      data: {
        deptDistribution,
        courseEnrollments,
        gradeDistribution,
        facultyWorkload,
        recentRegistrations
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching charts data: " + err.message });
  }
};
