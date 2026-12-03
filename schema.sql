CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL CHECK (role IN ('admin','student')),
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  full_name TEXT NOT NULL,
  course TEXT,
  year_level INTEGER,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  fails INTEGER NOT NULL,
  last_fail INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  title TEXT NOT NULL,
  units INTEGER NOT NULL,
  schedule TEXT NOT NULL,
  capacity INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (student_id, subject_id)
);

INSERT OR IGNORE INTO subjects (code,title,units,schedule,capacity) VALUES
 ('IT101','Introduction to Computing',3,'Mon/Wed 8:00-9:30',40),
 ('IT102','Computer Programming 1',3,'Tue/Thu 10:00-11:30',35),
 ('GE101','Understanding the Self',3,'Fri 1:00-4:00',45),
 ('MATH101','Mathematics in the Modern World',3,'Mon/Wed 10:00-11:30',45),
 ('PE101','Physical Fitness',2,'Sat 8:00-10:00',50);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  title TEXT NOT NULL
);

INSERT OR IGNORE INTO courses (code,title) VALUES
 ('BSIT','BS Information Technology'),
 ('BSCS','BS Computer Science'),
 ('BSBA','BS Business Administration'),
 ('BSED','Bachelor of Secondary Education'),
 ('BEED','Bachelor of Elementary Education'),
 ('BSHM','BS Hospitality Management'),
 ('BSCRIM','BS Criminology');
