const { getDB } = require("../config/db");

exports.getAllDepartments = async (req, res) => {
  try {
    const db = getDB();
    const { search } = req.query;

    const pipeline = [];

    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { departmentName: { $regex: search, $options: "i" } },
            { hodName: { $regex: search, $options: "i" } },
            { officeLocation: { $regex: search, $options: "i" } }
          ]
        }
      });
    }

    // Join with faculty, students, and courses to compute live statistics
    pipeline.push(
      {
        $lookup: {
          from: "faculty",
          localField: "departmentId",
          foreignField: "departmentId",
          as: "facultyList"
        }
      },
      {
        $lookup: {
          from: "courses",
          localField: "departmentId",
          foreignField: "departmentId",
          as: "courseList"
        }
      },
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
          _id: 1,
          departmentId: 1,
          departmentName: 1,
          hodName: 1,
          officeLocation: 1,
          facultyCount: { $size: "$facultyList" },
          courseCount: { $size: "$courseList" },
          studentCount: { $size: "$studentList" }
        }
      },
      { $sort: { departmentId: 1 } }
    );

    const departments = await db.collection("departments").aggregate(pipeline).toArray();
    res.json({ success: true, count: departments.length, data: departments });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching departments: " + err.message });
  }
};

exports.getDepartmentById = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid department ID." });
    }

    const dept = await db.collection("departments").findOne({ departmentId: id });
    if (!dept) {
      return res.status(404).json({ success: false, message: `Department ${id} not found.` });
    }

    // Fetch related faculty and courses
    const faculty = await db.collection("faculty").find({ departmentId: id }).toArray();
    const courses = await db.collection("courses").find({ departmentId: id }).toArray();
    const students = await db.collection("students").find({ departmentId: id }).toArray();

    res.json({
      success: true,
      data: {
        ...dept,
        faculty,
        courses,
        students
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createDepartment = async (req, res) => {
  try {
    const db = getDB();
    let { departmentId, departmentName, hodName, officeLocation } = req.body;

    departmentId = parseInt(departmentId, 10);
    if (!departmentId || isNaN(departmentId)) {
      return res.status(400).json({ success: false, message: "Numeric departmentId is required." });
    }
    if (!departmentName || !hodName || !officeLocation) {
      return res.status(400).json({ success: false, message: "All fields are required (departmentName, hodName, officeLocation)." });
    }

    // Check uniqueness
    const existing = await db.collection("departments").findOne({
      $or: [{ departmentId }, { departmentName: departmentName.trim() }]
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: existing.departmentId === departmentId
          ? `Department ID ${departmentId} already exists.`
          : `Department '${departmentName}' already exists.`
      });
    }

    const newDept = {
      departmentId,
      departmentName: departmentName.trim(),
      hodName: hodName.trim(),
      officeLocation: officeLocation.trim(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection("departments").insertOne(newDept);
    res.status(201).json({ success: true, message: "Department created successfully.", data: newDept });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error creating department: " + err.message });
  }
};

exports.updateDepartment = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid department ID." });
    }

    const { departmentName, hodName, officeLocation } = req.body;
    const updateFields = { updatedAt: new Date() };

    if (departmentName) updateFields.departmentName = departmentName.trim();
    if (hodName) updateFields.hodName = hodName.trim();
    if (officeLocation) updateFields.officeLocation = officeLocation.trim();

    const result = await db.collection("departments").updateOne(
      { departmentId: id },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: `Department ${id} not found.` });
    }

    const updated = await db.collection("departments").findOne({ departmentId: id });
    res.json({ success: true, message: "Department updated successfully.", data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error updating department: " + err.message });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid department ID." });
    }

    // Referential integrity check: Cannot delete if faculty, courses, or students reference it
    const facultyCount = await db.collection("faculty").countDocuments({ departmentId: id });
    if (facultyCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Department ${id}: It has ${facultyCount} active faculty member(s) assigned to it.`
      });
    }

    const courseCount = await db.collection("courses").countDocuments({ departmentId: id });
    if (courseCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Department ${id}: It offers ${courseCount} course(s). Reassign or delete courses first.`
      });
    }

    const studentCount = await db.collection("students").countDocuments({ departmentId: id });
    if (studentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Department ${id}: It has ${studentCount} enrolled student(s).`
      });
    }

    const result = await db.collection("departments").deleteOne({ departmentId: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: `Department ${id} not found.` });
    }

    res.json({ success: true, message: `Department ${id} deleted successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error deleting department: " + err.message });
  }
};
