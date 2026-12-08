const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getDB } = require("../config/db");
const { JWT_SECRET } = require("../middleware/auth");

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const db = getDB();
    const user = await db.collection("users").findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid institutional email or password."
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid institutional email or password."
      });
    }

    // Sign JWT token
    const tokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
      facultyId: user.facultyId || null,
      studentId: user.studentId || null
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: "7d" });

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: tokenPayload
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({
      success: false,
      message: "Server error during authentication: " + err.message
    });
  }
};

exports.logout = async (req, res) => {
  res.json({
    success: true,
    message: "Logged out successfully."
  });
};

exports.getMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated." });
    }
    res.json({
      success: true,
      user: req.user
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.register = async (req, res) => {
  let insertedAcademicId = null;
  let academicCollection = null;
  let insertedUserId = null;
  try {
    const { name, email, password, confirmPassword, role, phoneNo, gender, dob, address } = req.body || {};
    if ([name, email, password, confirmPassword, role].some((value) => typeof value !== "string" || !value.trim())) {
      return res.status(400).json({ success: false, message: "Full name, institutional email, password, confirmation, and role are required." });
    }

    const normalizedRole = role.trim().toUpperCase();
    if (normalizedRole === "ADMIN") {
      return res.status(403).json({ success: false, message: "Administrator accounts cannot be created through public registration." });
    }
    if (!["STUDENT", "FACULTY"].includes(normalizedRole)) {
      return res.status(400).json({ success: false, message: "Choose Student or Faculty as the account role." });
    }

    const normalizedName = name.trim().replace(/\s+/g, " ");
    const normalizedEmail = email.toLowerCase().trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (normalizedName.length < 2 || normalizedName.length > 100) {
      return res.status(400).json({ success: false, message: "Full name must be between 2 and 100 characters." });
    }
    if (normalizedEmail.length > 254 || !emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Enter a valid institutional email address." });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: "Password must be between 8 and 128 characters." });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match." });
    }
    const normalizedPhone = typeof phoneNo === "string" ? phoneNo.trim() : "";
    if (!/^\+?[0-9 ()-]{7,20}$/.test(normalizedPhone)) {
      return res.status(400).json({ success: false, message: "Enter a valid phone number (7 to 20 characters)." });
    }
    let studentProfile;
    if (normalizedRole === "STUDENT") {
      const validGender = ["Male", "Female", "Other"].includes(gender);
      const birthDate = typeof dob === "string" ? new Date(`${dob}T00:00:00.000Z`) : null;
      const validDob = birthDate && !Number.isNaN(birthDate.getTime()) && birthDate < new Date();
      const addressFields = [address?.street, address?.city, address?.state, address?.pin];
      if (!validGender || !validDob || addressFields.some((value) => typeof value !== "string" || !value.trim())) {
        return res.status(400).json({ success: false, message: "Students must provide valid date of birth, gender, and complete address." });
      }
      if (addressFields.some((value) => value.trim().length > 100)) {
        return res.status(400).json({ success: false, message: "Address fields must be 100 characters or fewer." });
      }
      studentProfile = {
        gender, dob: birthDate,
        address: { street: address.street.trim(), city: address.city.trim(), state: address.state.trim(), pin: address.pin.trim() }
      };
    }

    const db = getDB();
    const users = db.collection("users");
    const ci = { collation: { locale: "en", strength: 2 } };
    if (await users.findOne({ email: normalizedEmail }, ci)) {
      return res.status(409).json({ success: false, message: "An account with this email already exists. Please sign in instead." });
    }

    const academicCollectionName = normalizedRole === "STUDENT" ? "students" : "faculty";
    const academic = db.collection(academicCollectionName);
    if (await academic.findOne({ email: normalizedEmail }, ci)) {
      return res.status(409).json({ success: false, message: "An academic record with this email already exists. Contact administration." });
    }

    // The existing academic schemas require a department; associate new self-registrations
    // with department 101 when present, otherwise the first configured department.
    const department = await db.collection("departments").findOne({ departmentId: 101 }) ||
      await db.collection("departments").findOne({}, { sort: { departmentId: 1 } });
    if (!department) {
      return res.status(503).json({ success: false, message: "Registration is unavailable because no departments are configured." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const idField = normalizedRole === "STUDENT" ? "studentId" : "facultyId";
    const firstId = normalizedRole === "STUDENT" ? 25001 : 201;
    let latest = await academic.find({}, { projection: { [idField]: 1 } }).sort({ [idField]: -1 }).limit(1).next();
    let newId = Math.max(firstId, Number(latest?.[idField] || firstId - 1) + 1);
    const now = new Date();

    // The collection's unique ID index protects concurrent requests. Retry a collision
    // with the next available numeric ID and only ever roll back the row inserted here.
    let inserted = false;
    for (let attempt = 0; attempt < 5 && !inserted; attempt += 1) {
      latest = await academic.find({}, { projection: { [idField]: 1 } }).sort({ [idField]: -1 }).limit(1).next();
      newId = Math.max(newId, Number(latest?.[idField] || firstId - 1) + 1);
      const academicDoc = normalizedRole === "STUDENT" ? {
        studentId: newId, studentName: normalizedName, ...studentProfile,
        email: normalizedEmail, phoneNo: normalizedPhone,
        admissionYear: now.getFullYear(), departmentId: department.departmentId, createdAt: now, updatedAt: now
      } : {
        facultyId: newId, facultyName: normalizedName, designationId: "ASST01", email: normalizedEmail,
        phoneNo: normalizedPhone, departmentId: department.departmentId, createdAt: now, updatedAt: now
      };
      academicCollection = academicCollectionName;
      try {
        const result = await academic.insertOne(academicDoc);
        insertedAcademicId = result.insertedId;
        inserted = true;
      } catch (err) {
        if (err.code !== 11000 || attempt === 4) throw err;
        newId += 1;
      }
    }

    const newUser = {
      email: normalizedEmail, passwordHash, role: normalizedRole, name: normalizedName,
      [idField]: newId, createdAt: now
    };
    const userResult = await users.insertOne(newUser);
    insertedUserId = userResult.insertedId;
    const tokenPayload = {
      userId: userResult.insertedId.toString(), email: newUser.email, role: newUser.role,
      name: newUser.name, facultyId: newUser.facultyId || null, studentId: newUser.studentId || null
    };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: "7d" });
    return res.status(201).json({
      success: true,
      message: `Account created successfully! Welcome to the University Portal, ${newUser.name}.`,
      token,
      user: tokenPayload
    });
  } catch (err) {
    if (insertedAcademicId && academicCollection) {
      try {
        await getDB().collection(academicCollection).deleteOne({ _id: insertedAcademicId });
      } catch (rollbackErr) {
        console.error("Registration rollback failed for academic record.", rollbackErr.message);
      }
    }
    if (insertedUserId) {
      try {
        await getDB().collection("users").deleteOne({ _id: insertedUserId });
      } catch (rollbackErr) {
        console.error("Registration rollback failed for user record.", rollbackErr.message);
      }
    }
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "An account or academic record with this email already exists." });
    }
    console.error("Registration error:", err.message);
    return res.status(500).json({ success: false, message: "Server error during registration." });
  }
};
