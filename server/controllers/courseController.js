const { getDB } = require("../config/db");

exports.getAllCourses = async (req, res) => {
  try {
    const db = getDB();
    const { departmentId, credits, search } = req.query;

    const matchStage = {};
    if (departmentId) {
      matchStage.departmentId = parseInt(departmentId, 10);
    }
    if (credits) {
      matchStage.credits = parseInt(credits, 10);
    }
    if (search) {
      const searchNum = parseInt(search, 10);
      const orClauses = [
        { courseName: { $regex: search, $options: "i" } }
      ];
      if (!isNaN(searchNum)) {
        orClauses.push({ courseId: searchNum });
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
          from: "courseOfferings",
          localField: "courseId",
          foreignField: "courseId",
          as: "offerings"
        }
      },
      {
        $project: {
          _id: 1,
          courseId: 1,
          courseName: 1,
          credits: 1,
          departmentId: 1,
          departmentName: "$department.departmentName",
          offeringsCount: { $size: "$offerings" }
        }
      },
      { $sort: { courseId: 1 } }
    ];

    const courses = await db.collection("courses").aggregate(pipeline).toArray();
    res.json({ success: true, count: courses.length, data: courses });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching courses: " + err.message });
  }
};

exports.getCourseById = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid course ID." });
    }

    const course = await db.collection("courses").findOne({ courseId: id });
    if (!course) {
      return res.status(404).json({ success: false, message: `Course ${id} not found.` });
    }

    const department = await db.collection("departments").findOne({ departmentId: course.departmentId });

    // Look up offerings
    const offeringsPipeline = [
      { $match: { courseId: id } },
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
          as: "registrations"
        }
      },
      {
        $project: {
          _id: 1,
          offeringId: 1,
          section: 1,
          classroom: 1,
          timeSlot: 1,
          facultyName: "$teacher.facultyName",
          semesterName: "$semester.semesterName",
          academicYear: "$semester.academicYear",
          enrolledCount: { $size: "$registrations" }
        }
      }
    ];

    const offerings = await db.collection("courseOfferings").aggregate(offeringsPipeline).toArray();

    res.json({
      success: true,
      data: {
        ...course,
        department,
        offerings
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createCourse = async (req, res) => {
  try {
    const db = getDB();
    let { courseId, courseName, credits, departmentId } = req.body;

    courseId = parseInt(courseId, 10);
    credits = parseInt(credits, 10);
    departmentId = parseInt(departmentId, 10);

    if (!courseId || isNaN(courseId)) {
      return res.status(400).json({ success: false, message: "Numeric courseId is required." });
    }
    if (!courseName || !credits || !departmentId) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    // Verify Department exists
    const dept = await db.collection("departments").findOne({ departmentId });
    if (!dept) {
      return res.status(400).json({
        success: false,
        message: `Referential integrity error: Department ${departmentId} does not exist.`
      });
    }

    // Check Unique courseId
    const existing = await db.collection("courses").findOne({ courseId });
    if (existing) {
      return res.status(409).json({ success: false, message: `Course ID ${courseId} already exists.` });
    }

    const newCourse = {
      courseId,
      courseName: courseName.trim(),
      credits,
      departmentId,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection("courses").insertOne(newCourse);
    res.status(201).json({ success: true, message: "Course created successfully.", data: newCourse });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error creating course: " + err.message });
  }
};

exports.updateCourse = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid course ID." });
    }

    const { courseName, credits, departmentId } = req.body;
    const updateFields = { updatedAt: new Date() };

    if (courseName) updateFields.courseName = courseName.trim();
    if (credits) updateFields.credits = parseInt(credits, 10);
    if (departmentId) {
      const deptIdNum = parseInt(departmentId, 10);
      const dept = await db.collection("departments").findOne({ departmentId: deptIdNum });
      if (!dept) {
        return res.status(400).json({ success: false, message: `Department ${deptIdNum} does not exist.` });
      }
      updateFields.departmentId = deptIdNum;
    }

    const result = await db.collection("courses").updateOne(
      { courseId: id },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: `Course ${id} not found.` });
    }

    const updated = await db.collection("courses").findOne({ courseId: id });
    res.json({ success: true, message: "Course updated successfully.", data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error updating course: " + err.message });
  }
};

exports.deleteCourse = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid course ID." });
    }

    // Referential integrity check: Cannot delete if course offerings exist
    const offeringCount = await db.collection("courseOfferings").countDocuments({ courseId: id });
    if (offeringCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Course ${id}: It has ${offeringCount} active course offering(s).`
      });
    }

    const result = await db.collection("courses").deleteOne({ courseId: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: `Course ${id} not found.` });
    }

    res.json({ success: true, message: `Course ${id} deleted successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error deleting course: " + err.message });
  }
};
