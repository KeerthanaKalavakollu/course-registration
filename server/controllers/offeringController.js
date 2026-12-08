const { getDB } = require("../config/db");

exports.getAllOfferings = async (req, res) => {
  try {
    const db = getDB();
    const { semesterId, facultyId, courseId, search } = req.query;

    const matchStage = {};
    if (semesterId) matchStage.semesterId = parseInt(semesterId, 10);
    if (facultyId) matchStage.facultyId = parseInt(facultyId, 10);
    if (courseId) matchStage.courseId = parseInt(courseId, 10);

    const pipeline = [
      { $match: matchStage },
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
          as: "teacher"
        }
      },
      { $unwind: "$teacher" },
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
        $lookup: {
          from: "registrations",
          localField: "offeringId",
          foreignField: "offeringId",
          as: "enrolledList"
        }
      }
    ];

    if (search) {
      const searchNum = parseInt(search, 10);
      const searchConditions = [
        { "course.courseName": { $regex: search, $options: "i" } },
        { "teacher.facultyName": { $regex: search, $options: "i" } },
        { classroom: { $regex: search, $options: "i" } },
        { section: { $regex: search, $options: "i" } }
      ];
      if (!isNaN(searchNum)) {
        searchConditions.push({ offeringId: searchNum }, { courseId: searchNum });
      }
      pipeline.push({ $match: { $or: searchConditions } });
    }

    pipeline.push(
      {
        $project: {
          _id: 1,
          offeringId: 1,
          courseId: "$course.courseId",
          courseName: "$course.courseName",
          credits: "$course.credits",
          departmentId: "$course.departmentId",
          facultyId: "$teacher.facultyId",
          facultyName: "$teacher.facultyName",
          facultyEmail: "$teacher.email",
          semesterId: "$semester.semesterId",
          semesterName: "$semester.semesterName",
          academicYear: "$semester.academicYear",
          section: 1,
          classroom: 1,
          timeSlot: 1,
          enrolledCount: { $size: "$enrolledList" }
        }
      },
      { $sort: { offeringId: 1 } }
    );

    const offerings = await db.collection("courseOfferings").aggregate(pipeline).toArray();
    res.json({ success: true, count: offerings.length, data: offerings });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching offerings: " + err.message });
  }
};

exports.getOfferingById = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid offering ID." });
    }

    const offering = await db.collection("courseOfferings").findOne({ offeringId: id });
    if (!offering) {
      return res.status(404).json({ success: false, message: `Course offering ${id} not found.` });
    }

    const course = await db.collection("courses").findOne({ courseId: offering.courseId });
    const faculty = await db.collection("faculty").findOne({ facultyId: offering.facultyId });
    const semester = await db.collection("semesters").findOne({ semesterId: offering.semesterId });

    // Lookup enrolled students with marks and grades
    const studentsPipeline = [
      { $match: { offeringId: id } },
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
          email: "$student.email",
          phoneNo: "$student.phoneNo",
          city: "$student.address.city"
        }
      },
      { $sort: { studentId: 1 } }
    ];

    const enrolledStudents = await db.collection("registrations").aggregate(studentsPipeline).toArray();

    res.json({
      success: true,
      data: {
        ...offering,
        course,
        faculty,
        semester,
        enrolledStudents,
        enrolledCount: enrolledStudents.length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createOffering = async (req, res) => {
  try {
    const db = getDB();
    let { offeringId, courseId, facultyId, semesterId, section, classroom, timeSlot } = req.body;

    offeringId = parseInt(offeringId, 10);
    courseId = parseInt(courseId, 10);
    facultyId = parseInt(facultyId, 10);
    semesterId = parseInt(semesterId, 10);

    if (!offeringId || isNaN(offeringId)) {
      return res.status(400).json({ success: false, message: "Numeric offeringId is required." });
    }
    if (!courseId || !facultyId || !semesterId || !section || !classroom || !timeSlot) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    // Verify course exists
    const course = await db.collection("courses").findOne({ courseId });
    if (!course) {
      return res.status(400).json({ success: false, message: `Referential integrity error: Course ${courseId} does not exist.` });
    }

    // Verify faculty exists
    const fac = await db.collection("faculty").findOne({ facultyId });
    if (!fac) {
      return res.status(400).json({ success: false, message: `Referential integrity error: Faculty ${facultyId} does not exist.` });
    }

    // Verify semester exists
    const sem = await db.collection("semesters").findOne({ semesterId });
    if (!sem) {
      return res.status(400).json({ success: false, message: `Referential integrity error: Semester ${semesterId} does not exist.` });
    }

    // Check unique offeringId
    const existing = await db.collection("courseOfferings").findOne({ offeringId });
    if (existing) {
      return res.status(409).json({ success: false, message: `Offering ID ${offeringId} already exists.` });
    }

    const newOffering = {
      offeringId,
      courseId,
      facultyId,
      semesterId,
      section: section.trim(),
      classroom: classroom.trim(),
      timeSlot: timeSlot.trim(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection("courseOfferings").insertOne(newOffering);
    res.status(201).json({ success: true, message: "Course offering created successfully.", data: newOffering });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error creating course offering: " + err.message });
  }
};

exports.updateOffering = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid offering ID." });
    }

    const { courseId, facultyId, semesterId, section, classroom, timeSlot } = req.body;
    const updateFields = { updatedAt: new Date() };

    if (section) updateFields.section = section.trim();
    if (classroom) updateFields.classroom = classroom.trim();
    if (timeSlot) updateFields.timeSlot = timeSlot.trim();

    if (courseId) {
      const cId = parseInt(courseId, 10);
      const c = await db.collection("courses").findOne({ courseId: cId });
      if (!c) return res.status(400).json({ success: false, message: `Course ${cId} does not exist.` });
      updateFields.courseId = cId;
    }
    if (facultyId) {
      const fId = parseInt(facultyId, 10);
      const f = await db.collection("faculty").findOne({ facultyId: fId });
      if (!f) return res.status(400).json({ success: false, message: `Faculty ${fId} does not exist.` });
      updateFields.facultyId = fId;
    }
    if (semesterId) {
      const sId = parseInt(semesterId, 10);
      const s = await db.collection("semesters").findOne({ semesterId: sId });
      if (!s) return res.status(400).json({ success: false, message: `Semester ${sId} does not exist.` });
      updateFields.semesterId = sId;
    }

    const result = await db.collection("courseOfferings").updateOne(
      { offeringId: id },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: `Course offering ${id} not found.` });
    }

    const updated = await db.collection("courseOfferings").findOne({ offeringId: id });
    res.json({ success: true, message: "Course offering updated successfully.", data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error updating course offering: " + err.message });
  }
};

exports.deleteOffering = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid offering ID." });
    }

    // Referential integrity check: Cannot delete if students are registered
    const regCount = await db.collection("registrations").countDocuments({ offeringId: id });
    if (regCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Offering ${id}: There are ${regCount} student registration(s) enrolled in this section.`
      });
    }

    const result = await db.collection("courseOfferings").deleteOne({ offeringId: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: `Course offering ${id} not found.` });
    }

    res.json({ success: true, message: `Course offering ${id} deleted successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error deleting course offering: " + err.message });
  }
};
