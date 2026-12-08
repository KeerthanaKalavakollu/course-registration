const { getDB } = require("../config/db");

// Helper to determine letter grade from marks
function calculateGrade(marks) {
  if (marks === null || marks === undefined) return null;
  const num = parseFloat(marks);
  if (num >= 90) return "A+";
  if (num >= 80) return "A";
  if (num >= 70) return "B+";
  if (num >= 60) return "B";
  if (num >= 50) return "C";
  return "F";
}

exports.getAllRegistrations = async (req, res) => {
  try {
    const db = getDB();
    const { studentId, offeringId, status } = req.query;

    const matchStage = {};
    if (studentId) matchStage.studentId = parseInt(studentId, 10);
    if (offeringId) matchStage.offeringId = parseInt(offeringId, 10);
    if (status) matchStage.status = status;

    const pipeline = [
      { $match: matchStage },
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
          _id: 1,
          registrationId: 1,
          registrationDate: 1,
          status: 1,
          marks: 1,
          grade: 1,
          studentId: "$student.studentId",
          studentName: "$student.studentName",
          studentEmail: "$student.email",
          offeringId: "$offering.offeringId",
          courseId: "$course.courseId",
          courseName: "$course.courseName",
          credits: "$course.credits",
          facultyId: "$faculty.facultyId",
          facultyName: "$faculty.facultyName",
          semesterId: "$semester.semesterId",
          semesterName: "$semester.semesterName",
          academicYear: "$semester.academicYear",
          section: "$offering.section",
          classroom: "$offering.classroom",
          timeSlot: "$offering.timeSlot"
        }
      },
      { $sort: { registrationId: 1 } }
    ];

    const registrations = await db.collection("registrations").aggregate(pipeline).toArray();
    res.json({ success: true, count: registrations.length, data: registrations });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching registrations: " + err.message });
  }
};

exports.createRegistration = async (req, res) => {
  try {
    const db = getDB();
    let { studentId, offeringId } = req.body;

    studentId = parseInt(studentId, 10);
    offeringId = parseInt(offeringId, 10);

    if (!studentId || isNaN(studentId) || !offeringId || isNaN(offeringId)) {
      return res.status(400).json({
        success: false,
        message: "Valid numeric studentId and offeringId are required."
      });
    }

    // Role-based ownership check: If current user is STUDENT, they can only register themselves
    if (req.user && req.user.role === "STUDENT") {
      if (req.user.studentId && req.user.studentId !== studentId) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: You can only register courses for your own student profile."
        });
      }
    }

    // Verify student exists
    const student = await db.collection("students").findOne({ studentId });
    if (!student) {
      return res.status(400).json({
        success: false,
        message: `Referential integrity error: Student ID ${studentId} does not exist.`
      });
    }

    // Verify course offering exists
    const offering = await db.collection("courseOfferings").findOne({ offeringId });
    if (!offering) {
      return res.status(400).json({
        success: false,
        message: `Referential integrity error: Course Offering ID ${offeringId} does not exist.`
      });
    }

    // Check duplicate registration
    const existing = await db.collection("registrations").findOne({ studentId, offeringId });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Duplicate Registration Rejected: Student ${studentId} (${student.studentName}) is already enrolled in Offering ${offeringId}.`
      });
    }

    // Auto-generate next registrationId
    const maxReg = await db.collection("registrations")
      .find({}, { projection: { registrationId: 1 } })
      .sort({ registrationId: -1 })
      .limit(1)
      .toArray();

    const nextId = (maxReg.length > 0 && maxReg[0].registrationId) ? maxReg[0].registrationId + 1 : 601;

    const newRegistration = {
      registrationId: nextId,
      studentId,
      offeringId,
      registrationDate: new Date(),
      status: "Registered",
      marks: null,
      grade: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection("registrations").insertOne(newRegistration);

    res.status(201).json({
      success: true,
      message: `Course registered successfully with Registration ID ${nextId}.`,
      data: newRegistration
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate Registration Rejected by Database Unique Index: Student already registered for this offering."
      });
    }
    res.status(500).json({ success: false, message: "Error registering course: " + err.message });
  }
};

exports.getRegistrationsByStudent = async (req, res) => {
  try {
    const db = getDB();
    const studentId = parseInt(req.params.studentId, 10);
    if (isNaN(studentId)) {
      return res.status(400).json({ success: false, message: "Invalid student ID." });
    }

    // If logged in as student, verify ownership
    if (req.user && req.user.role === "STUDENT" && req.user.studentId && req.user.studentId !== studentId) {
      return res.status(403).json({ success: false, message: "Forbidden: You cannot access other students' academic records." });
    }

    const pipeline = [
      { $match: { studentId } },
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
          _id: 1,
          registrationId: 1,
          registrationDate: 1,
          status: 1,
          marks: 1,
          grade: 1,
          offeringId: "$offering.offeringId",
          section: "$offering.section",
          classroom: "$offering.classroom",
          timeSlot: "$offering.timeSlot",
          courseId: "$course.courseId",
          courseName: "$course.courseName",
          credits: "$course.credits",
          facultyName: "$faculty.facultyName",
          semesterName: "$semester.semesterName",
          academicYear: "$semester.academicYear"
        }
      },
      { $sort: { registrationDate: -1 } }
    ];

    const registrations = await db.collection("registrations").aggregate(pipeline).toArray();
    res.json({ success: true, count: registrations.length, data: registrations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getRegistrationsByOffering = async (req, res) => {
  try {
    const db = getDB();
    const offeringId = parseInt(req.params.offeringId, 10);
    if (isNaN(offeringId)) {
      return res.status(400).json({ success: false, message: "Invalid offering ID." });
    }

    // If logged in as FACULTY, verify this offering belongs to them
    if (req.user && req.user.role === "FACULTY" && req.user.facultyId) {
      const offering = await db.collection("courseOfferings").findOne({ offeringId });
      if (!offering || offering.facultyId !== req.user.facultyId) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: You can only view enrollment for offerings assigned to you."
        });
      }
    }

    const pipeline = [
      { $match: { offeringId } },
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
          _id: 1,
          registrationId: 1,
          registrationDate: 1,
          status: 1,
          marks: 1,
          grade: 1,
          studentId: "$student.studentId",
          studentName: "$student.studentName",
          gender: "$student.gender",
          email: "$student.email",
          phoneNo: "$student.phoneNo",
          city: "$student.address.city"
        }
      },
      { $sort: { studentId: 1 } }
    ];

    const enrolled = await db.collection("registrations").aggregate(pipeline).toArray();
    res.json({ success: true, count: enrolled.length, data: enrolled });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateRegistrationStatus = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;

    if (!["Registered", "Completed", "Dropped"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'Registered', 'Completed', or 'Dropped'."
      });
    }

    const result = await db.collection("registrations").updateOne(
      { registrationId: id },
      { $set: { status, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: `Registration ${id} not found.` });
    }

    res.json({ success: true, message: `Registration ${id} status updated to '${status}'.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateRegistrationMarks = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    const { marks, status } = req.body;

    if (marks === undefined || marks === null || isNaN(parseFloat(marks))) {
      return res.status(400).json({ success: false, message: "Valid numeric marks (0-100) are required." });
    }

    const marksNum = parseFloat(marks);
    if (marksNum < 0 || marksNum > 100) {
      return res.status(400).json({
        success: false,
        message: "Validation Error: Marks must be between 0 and 100 (Oracle trigger Check_Registration_Marks equivalence)."
      });
    }

    // Find registration to check authorization
    const reg = await db.collection("registrations").findOne({ registrationId: id });
    if (!reg) {
      return res.status(404).json({ success: false, message: `Registration ${id} not found.` });
    }

    // Role check: If FACULTY, verify they are assigned to this offering
    if (req.user && req.user.role === "FACULTY" && req.user.facultyId) {
      const offering = await db.collection("courseOfferings").findOne({ offeringId: reg.offeringId });
      if (!offering || offering.facultyId !== req.user.facultyId) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: You are not authorized to grade students outside your assigned course offering."
        });
      }
    }

    const grade = calculateGrade(marksNum);
    const newStatus = status || "Completed";

    await db.collection("registrations").updateOne(
      { registrationId: id },
      {
        $set: {
          marks: marksNum,
          grade,
          status: newStatus,
          updatedAt: new Date()
        }
      }
    );

    const updated = await db.collection("registrations").findOne({ registrationId: id });

    res.json({
      success: true,
      message: `Marks updated to ${marksNum} (Grade: ${grade}) for Registration ${id}.`,
      data: updated
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteRegistration = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid registration ID." });
    }

    const reg = await db.collection("registrations").findOne({ registrationId: id });
    if (!reg) {
      return res.status(404).json({ success: false, message: `Registration ${id} not found.` });
    }

    // If STUDENT, check ownership
    if (req.user && req.user.role === "STUDENT" && req.user.studentId && req.user.studentId !== reg.studentId) {
      return res.status(403).json({ success: false, message: "Forbidden: You cannot drop another student's course." });
    }

    await db.collection("registrations").deleteOne({ registrationId: id });
    res.json({ success: true, message: `Registration ${id} withdrawn / deleted successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error dropping registration: " + err.message });
  }
};
