const { getDB } = require("../config/db");

exports.getAllSemesters = async (req, res) => {
  try {
    const db = getDB();
    const pipeline = [
      {
        $lookup: {
          from: "courseOfferings",
          localField: "semesterId",
          foreignField: "semesterId",
          as: "offerings"
        }
      },
      {
        $project: {
          _id: 1,
          semesterId: 1,
          semesterName: 1,
          academicYear: 1,
          startDate: 1,
          endDate: 1,
          offeringsCount: { $size: "$offerings" }
        }
      },
      { $sort: { semesterId: 1 } }
    ];

    const semesters = await db.collection("semesters").aggregate(pipeline).toArray();
    res.json({ success: true, count: semesters.length, data: semesters });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching semesters: " + err.message });
  }
};

exports.getSemesterById = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid semester ID." });
    }

    const semester = await db.collection("semesters").findOne({ semesterId: id });
    if (!semester) {
      return res.status(404).json({ success: false, message: `Semester ${id} not found.` });
    }

    const offeringsPipeline = [
      { $match: { semesterId: id } },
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
          courseName: "$course.courseName",
          credits: "$course.credits",
          facultyName: "$teacher.facultyName",
          enrolledCount: { $size: "$registrations" }
        }
      }
    ];

    const offerings = await db.collection("courseOfferings").aggregate(offeringsPipeline).toArray();

    res.json({
      success: true,
      data: {
        ...semester,
        offerings
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createSemester = async (req, res) => {
  try {
    const db = getDB();
    let { semesterId, semesterName, academicYear, startDate, endDate } = req.body;

    semesterId = parseInt(semesterId, 10);
    if (!semesterId || isNaN(semesterId)) {
      return res.status(400).json({ success: false, message: "Numeric semesterId is required." });
    }
    if (!semesterName || !academicYear || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    const existing = await db.collection("semesters").findOne({ semesterId });
    if (existing) {
      return res.status(409).json({ success: false, message: `Semester ID ${semesterId} already exists.` });
    }

    const newSemester = {
      semesterId,
      semesterName: semesterName.trim(),
      academicYear: academicYear.trim(),
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection("semesters").insertOne(newSemester);
    res.status(201).json({ success: true, message: "Semester created successfully.", data: newSemester });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error creating semester: " + err.message });
  }
};

exports.updateSemester = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid semester ID." });
    }

    const { semesterName, academicYear, startDate, endDate } = req.body;
    const updateFields = { updatedAt: new Date() };

    if (semesterName) updateFields.semesterName = semesterName.trim();
    if (academicYear) updateFields.academicYear = academicYear.trim();
    if (startDate) updateFields.startDate = new Date(startDate);
    if (endDate) updateFields.endDate = new Date(endDate);

    const result = await db.collection("semesters").updateOne(
      { semesterId: id },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: `Semester ${id} not found.` });
    }

    const updated = await db.collection("semesters").findOne({ semesterId: id });
    res.json({ success: true, message: "Semester updated successfully.", data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error updating semester: " + err.message });
  }
};

exports.deleteSemester = async (req, res) => {
  try {
    const db = getDB();
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid semester ID." });
    }

    // Referential integrity check: Cannot delete semester if offerings exist
    const offeringCount = await db.collection("courseOfferings").countDocuments({ semesterId: id });
    if (offeringCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Semester ${id}: There are ${offeringCount} active course offering(s) scheduled in this semester.`
      });
    }

    const result = await db.collection("semesters").deleteOne({ semesterId: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: `Semester ${id} not found.` });
    }

    res.json({ success: true, message: `Semester ${id} deleted successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error deleting semester: " + err.message });
  }
};
