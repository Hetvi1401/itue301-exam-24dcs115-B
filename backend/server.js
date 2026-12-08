const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect("mongodb://127.0.0.1:27017/awdf_test")
    .then(() => console.log("MongoDB connected successfully"))
    .catch(err => console.log(err));

// Schema and model
const studentSchema = new mongoose.Schema({
    name: String,
    marks: Number
});

const Student = mongoose.model("Student", studentSchema);

// Test API
app.get("/", (req, res) => {
    res.json({ message: "Backend working successfully" });
});

// Insert student
app.post("/students", async (req, res) => {
    const student = await Student.create(req.body);
    res.status(201).json(student);
});

// Display students
app.get("/students", async (req, res) => {
    const students = await Student.find();
    res.json(students);
});

app.listen(5000, () => {
    console.log("Server running on port 5000");
});