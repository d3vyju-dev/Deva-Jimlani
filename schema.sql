-- Enrollment System (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS students (
    student_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS courses (
    course_id INTEGER PRIMARY KEY AUTOINCREMENT,
    title     TEXT NOT NULL,
    credits   INTEGER NOT NULL DEFAULT 3,
    capacity  INTEGER NOT NULL DEFAULT 30
);

CREATE TABLE IF NOT EXISTS enrollments (
    enrollment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id    INTEGER NOT NULL REFERENCES students(student_id),
    course_id     INTEGER NOT NULL REFERENCES courses(course_id),
    enrolled_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, course_id)
);

-- Sample courses
INSERT INTO courses (title, credits, capacity) VALUES
 ('Intro to Programming', 3, 30),
 ('Calculus I', 4, 35),
 ('Academic Writing', 3, 20),
 ('Intro to Business', 3, 40);
