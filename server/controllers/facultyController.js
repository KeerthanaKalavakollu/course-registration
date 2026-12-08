const { getDB } = require("../config/db");

exports.getAllFaculty = async (req, res) => {
  try {
    const db = getDB();
    const { departmentId, search } = req.query;

    const matchStage = {};
    if (departmentId) {
      matchStage.departmentId = parseInt(departmentId, 10);
    }
    if (search) {
      matchStage.$or = [
        { facultyName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { designationId: { $regex: search, $options: "i" } }
      ];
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
          localField: "facultyId",
          foreignField: "facultyId",
          as: "assignedOfferings"
        }
      },
      {
        $project: {
          _id: 1,
          facultyId: 1,
          facultyName: 1,
          designationId: 1,
          email: 1,
          phoneNo: 1,
          departmentId: 1,
          departmentName: "$department.departmentName",
          offeringsCount: { $size: "$assignedOfferings" }
        }
      },
      { $sort: { facultyId: 1 } }
    ];

    const faculty = await db.collection("faculty").aggregate(pipeline).toArray();
    res.json({ success: true, count: faculty.length, data: faculty });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching faculty: " + err.message });
  }
};

exports.getFacultyById = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid faculty ID." });
    }

    const faculty = await db.collection("faculty").findOne({ facultyId: id });
    if (!faculty) {
      return res.status(404).json({ success: false, message: `Faculty ${id} not found.` });
    }

    // Lookup department
    const department = await db.collection("departments").findOne({ departmentId: faculty.departmentId });

    // Lookup assigned course offerings with course and semester details
    const offeringsPipeline = [
      { $match: { facultyId: id } },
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
          from: "semesters",
          localField: "semesterId",
          foreignField: "semesterId",
          as: "semester"
        }
      },
      { $unwind: "$semester" },
      {
        $project: {
          _id: 1,
          offeringId: 1,
          section: 1,
          classroom: 1,
          timeSlot: 1,
          courseId: "$course.courseId",
          courseName: "$course.courseName",
          credits: "$course.credits",
          semesterName: "$semester.semesterName",
          academicYear: "$semester.academicYear"
        }
      }
    ];

    const offerings = await db.collection("courseOfferings").aggregate(offeringsPipeline).toArray();

    res.json({
      success: true,
      data: {
        ...faculty,
        department,
        offerings
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createFaculty = async (req, res) => {
  try {
    const db = getDB();
    let { facultyId, facultyName, designationId, email, phoneNo, departmentId } = req.body;

    facultyId = parseInt(facultyId, 10);
    departmentId = parseInt(departmentId, 10);

    if (!facultyId || isNaN(facultyId)) {
      return res.status(400).json({ success: false, message: "Numeric facultyId is required." });
    }
    if (!facultyName || !designationId || !email || !phoneNo || !departmentId) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    // Check Department exists
    const dept = await db.collection("departments").findOne({ departmentId });
    if (!dept) {
      return res.status(400).json({
        success: false,
        message: `Referential integrity error: Department ID ${departmentId} does not exist.`
      });
    }

    // Check Unique facultyId and email
    const existing = await db.collection("faculty").findOne({
      $or: [{ facultyId }, { email: email.toLowerCase().trim() }]
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: existing.facultyId === facultyId
          ? `Faculty ID ${facultyId} already exists.`
          : `Email '${email}' is already registered.`
      });
    }

    const newFaculty = {
      facultyId,
      facultyName: facultyName.trim(),
      designationId: designationId.trim(),
      email: email.toLowerCase().trim(),
      phoneNo: phoneNo.trim(),
      departmentId,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection("faculty").insertOne(newFaculty);
    res.status(201).json({ success: true, message: "Faculty member created successfully.", data: newFaculty });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error creating faculty: " + err.message });
  }
};

exports.updateFaculty = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid faculty ID." });
    }

    const { facultyName, designationId, email, phoneNo, departmentId } = req.body;
    const updateFields = { updatedAt: new Date() };

    if (facultyName) updateFields.facultyName = facultyName.trim();
    if (designationId) updateFields.designationId = designationId.trim();
    if (email) updateFields.email = email.toLowerCase().trim();
    if (phoneNo) updateFields.phoneNo = phoneNo.trim();
    if (departmentId) {
      const deptIdNum = parseInt(departmentId, 10);
      const dept = await db.collection("departments").findOne({ departmentId: deptIdNum });
      if (!dept) {
        return res.status(400).json({ success: false, message: `Department ${deptIdNum} does not exist.` });
      }
      updateFields.departmentId = deptIdNum;
    }

    const result = await db.collection("faculty").updateOne(
      { facultyId: id },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: `Faculty ${id} not found.` });
    }

    const updated = await db.collection("faculty").findOne({ facultyId: id });
    res.json({ success: true, message: "Faculty updated successfully.", data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error updating faculty: " + err.message });
  }
};

exports.deleteFaculty = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid faculty ID." });
    }

    // Referential integrity check: Cannot delete if assigned to course offerings
    const offeringCount = await db.collection("courseOfferings").countDocuments({ facultyId: id });
    if (offeringCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Faculty ${id}: They are assigned to teach ${offeringCount} course offering(s). Reassign offerings first.`
      });
    }

    const result = await db.collection("faculty").deleteOne({ facultyId: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: `Faculty ${id} not found.` });
    }

    res.json({ success: true, message: `Faculty member ${id} deleted successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error deleting faculty: " + err.message });
  }
};
