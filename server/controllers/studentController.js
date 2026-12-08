const { getDB } = require("../config/db");

exports.getAllStudents = async (req, res) => {
  try {
    const db = getDB();
    const { departmentId, admissionYear, search } = req.query;

    const matchStage = {};
    if (departmentId) {
      matchStage.departmentId = parseInt(departmentId, 10);
    }
    if (admissionYear) {
      matchStage.admissionYear = parseInt(admissionYear, 10);
    }
    if (search) {
      const searchNum = parseInt(search, 10);
      const orClauses = [
        { studentName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { "address.city": { $regex: search, $options: "i" } },
        { "address.state": { $regex: search, $options: "i" } }
      ];
      if (!isNaN(searchNum)) {
        orClauses.push({ studentId: searchNum });
      }
      matchStage.$or = orClauses;
    }

    const pipeline = [
      { $match: matchStage },
      {
        $lookup: {
          from: "departments",
          localField: "departmentId",
          foreignField: "departmentId",
          as: "department"
        }
      },
      { $unwind: { path: "$department", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "faculty",
          localField: "facultyId",
          foreignField: "facultyId",
          as: "advisor"
        }
      },
      { $unwind: { path: "$advisor", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "registrations",
          localField: "studentId",
          foreignField: "studentId",
          as: "registrations"
        }
      },
      {
        $project: {
          _id: 1,
          studentId: 1,
          studentName: 1,
          gender: 1,
          dob: 1,
          email: 1,
          phoneNo: 1,
          address: 1,
          admissionYear: 1,
          departmentId: 1,
          departmentName: "$department.departmentName",
          facultyId: 1,
          advisorName: "$advisor.facultyName",
          enrolledCoursesCount: { $size: "$registrations" }
        }
      },
      { $sort: { studentId: 1 } }
    ];

    const students = await db.collection("students").aggregate(pipeline).toArray();
    res.json({ success: true, count: students.length, data: students });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching students: " + err.message });
  }
};

exports.getStudentById = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid student ID." });
    }

    const student = await db.collection("students").findOne({ studentId: id });
    if (!student) {
      return res.status(404).json({ success: false, message: `Student ${id} not found.` });
    }

    // Lookup department
    const department = await db.collection("departments").findOne({ departmentId: student.departmentId });
    const advisor = student.facultyId ? await db.collection("faculty").findOne({ facultyId: student.facultyId }) : null;

    // Lookup all registrations with offering, course, faculty, semester
    const registrationsPipeline = [
      { $match: { studentId: id } },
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
          as: "teacher"
        }
      },
      { $unwind: "$teacher" },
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
          facultyName: "$teacher.facultyName",
          semesterName: "$semester.semesterName",
          academicYear: "$semester.academicYear"
        }
      },
      { $sort: { registrationDate: -1 } }
    ];

    const registrations = await db.collection("registrations").aggregate(registrationsPipeline).toArray();

    // Compute academic summary
    let totalMarks = 0;
    let gradedCount = 0;
    let totalCredits = 0;

    registrations.forEach(r => {
      if (typeof r.marks === "number" && r.status === "Completed") {
        totalMarks += r.marks;
        gradedCount += 1;
        totalCredits += (r.credits || 0);
      }
    });

    const averageMarks = gradedCount > 0 ? parseFloat((totalMarks / gradedCount).toFixed(2)) : null;

    res.json({
      success: true,
      data: {
        ...student,
        department,
        advisor,
        registrations,
        academicSummary: {
          totalEnrolled: registrations.length,
          completedCourses: gradedCount,
          totalCredits,
          averageMarks
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createStudent = async (req, res) => {
  try {
    const db = getDB();
    let { studentId, studentName, gender, dob, email, phoneNo, address, admissionYear, departmentId, facultyId } = req.body;

    studentId = parseInt(studentId, 10);
    admissionYear = parseInt(admissionYear, 10);
    departmentId = parseInt(departmentId, 10);
    facultyId = facultyId ? parseInt(facultyId, 10) : null;

    if (!studentId || isNaN(studentId)) {
      return res.status(400).json({ success: false, message: "Numeric studentId is required." });
    }
    if (!studentName || !gender || !dob || !email || !phoneNo || !address || !admissionYear || !departmentId) {
      return res.status(400).json({ success: false, message: "All required student fields and composite address must be provided." });
    }

    if (!address.street || !address.city || !address.state || !address.pin) {
      return res.status(400).json({ success: false, message: "Address must contain street, city, state, and pin." });
    }

    // Check Department exists
    const dept = await db.collection("departments").findOne({ departmentId });
    if (!dept) {
      return res.status(400).json({
        success: false,
        message: `Referential integrity error: Department ID ${departmentId} does not exist.`
      });
    }

    // Check Faculty advisor exists if provided
    if (facultyId) {
      const fac = await db.collection("faculty").findOne({ facultyId });
      if (!fac) {
        return res.status(400).json({
          success: false,
          message: `Referential integrity error: Faculty advisor ID ${facultyId} does not exist.`
        });
      }
    }

    // Check Unique studentId and email
    const existing = await db.collection("students").findOne({
      $or: [{ studentId }, { email: email.toLowerCase().trim() }]
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: existing.studentId === studentId
          ? `Student ID ${studentId} already exists.`
          : `Email '${email}' is already registered.`
      });
    }

    const newStudent = {
      studentId,
      studentName: studentName.trim(),
      gender,
      dob: new Date(dob),
      email: email.toLowerCase().trim(),
      phoneNo: phoneNo.trim(),
      address: {
        street: address.street.trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        pin: address.pin.trim()
      },
      admissionYear,
      departmentId,
      facultyId: facultyId || null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection("students").insertOne(newStudent);
    res.status(201).json({ success: true, message: "Student registered successfully.", data: newStudent });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error registering student: " + err.message });
  }
};

exports.updateStudent = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid student ID." });
    }

    const { studentName, gender, dob, email, phoneNo, address, admissionYear, departmentId, facultyId } = req.body;
    const updateFields = { updatedAt: new Date() };

    if (studentName) updateFields.studentName = studentName.trim();
    if (gender) updateFields.gender = gender;
    if (dob) updateFields.dob = new Date(dob);
    if (email) updateFields.email = email.toLowerCase().trim();
    if (phoneNo) updateFields.phoneNo = phoneNo.trim();
    if (admissionYear) updateFields.admissionYear = parseInt(admissionYear, 10);

    if (departmentId) {
      const deptIdNum = parseInt(departmentId, 10);
      const dept = await db.collection("departments").findOne({ departmentId: deptIdNum });
      if (!dept) {
        return res.status(400).json({ success: false, message: `Department ${deptIdNum} does not exist.` });
      }
      updateFields.departmentId = deptIdNum;
    }

    if (facultyId !== undefined) {
      if (facultyId === null) {
        updateFields.facultyId = null;
      } else {
        const facIdNum = parseInt(facultyId, 10);
        const fac = await db.collection("faculty").findOne({ facultyId: facIdNum });
        if (!fac) {
          return res.status(400).json({ success: false, message: `Faculty advisor ${facIdNum} does not exist.` });
        }
        updateFields.facultyId = facIdNum;
      }
    }

    if (address) {
      updateFields.address = {};
      if (address.street) updateFields["address.street"] = address.street.trim();
      if (address.city) updateFields["address.city"] = address.city.trim();
      if (address.state) updateFields["address.state"] = address.state.trim();
      if (address.pin) updateFields["address.pin"] = address.pin.trim();
    }

    const result = await db.collection("students").updateOne(
      { studentId: id },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: `Student ${id} not found.` });
    }

    const updated = await db.collection("students").findOne({ studentId: id });
    res.json({ success: true, message: "Student updated successfully.", data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error updating student: " + err.message });
  }
};

exports.deleteStudent = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid student ID." });
    }

    // Referential integrity check: Cannot delete student with active registrations
    const regCount = await db.collection("registrations").countDocuments({ studentId: id });
    if (regCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Student ${id}: There are ${regCount} course registration record(s) linked to this student.`
      });
    }

    const result = await db.collection("students").deleteOne({ studentId: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: `Student ${id} not found.` });
    }

    res.json({ success: true, message: `Student ${id} deleted successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error deleting student: " + err.message });
  }
};
