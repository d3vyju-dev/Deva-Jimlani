// Enrollment System API (Cloudflare Worker + D1)

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const isAdmin = (request, env) =>
  env.ADMIN_PASSWORD && request.headers.get("x-admin-password") === env.ADMIN_PASSWORD;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (!path.startsWith("/api/")) {
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not found", { status: 404 });
    }

    try {
      // List courses with seats left
      if (path === "/api/courses" && method === "GET") {
        const { results } = await env.DB.prepare(
          `SELECT c.course_id, c.title, c.credits, c.capacity,
                  c.capacity - (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.course_id) AS seats_left
           FROM courses c ORDER BY c.title`
        ).all();
        return json(results);
      }

      // Enroll a student
      if (path === "/api/enroll" && method === "POST") {
        const body = await request.json();
        const name = String(body.name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const courseId = Number(body.course_id);

        if (!name || !email.includes("@") || !courseId) {
          return json({ error: "Please enter your name, a valid email, and pick a course." }, 400);
        }

        const course = await env.DB.prepare(
          `SELECT capacity - (SELECT COUNT(*) FROM enrollments WHERE course_id = ?1) AS seats_left
           FROM courses WHERE course_id = ?1`
        ).bind(courseId).first();

        if (!course) return json({ error: "Course not found." }, 404);
        if (course.seats_left <= 0) return json({ error: "Sorry, this course is full." }, 409);

        await env.DB.prepare(
          `INSERT INTO students (name, email) VALUES (?1, ?2)
           ON CONFLICT(email) DO UPDATE SET name = excluded.name`
        ).bind(name, email).run();

        const student = await env.DB.prepare(
          "SELECT student_id FROM students WHERE email = ?1"
        ).bind(email).first();

        try {
          await env.DB.prepare(
            "INSERT INTO enrollments (student_id, course_id) VALUES (?1, ?2)"
          ).bind(student.student_id, courseId).run();
        } catch (e) {
          return json({ error: "You are already enrolled in this course." }, 409);
        }
        return json({ ok: true, message: "Enrolled successfully!" });
      }

      // A student's own courses
      if (path === "/api/my-courses" && method === "GET") {
        const email = (url.searchParams.get("email") || "").trim().toLowerCase();
        if (!email) return json({ error: "Email required." }, 400);
        const { results } = await env.DB.prepare(
          `SELECT e.enrollment_id, c.title, c.credits
           FROM enrollments e
           JOIN students s ON s.student_id = e.student_id
           JOIN courses c ON c.course_id = e.course_id
           WHERE s.email = ?1 ORDER BY c.title`
        ).bind(email).all();
        return json(results);
      }

      // Student drops a course
      if (path === "/api/drop" && method === "POST") {
        const body = await request.json();
        const email = String(body.email || "").trim().toLowerCase();
        await env.DB.prepare(
          `DELETE FROM enrollments WHERE enrollment_id = ?1
           AND student_id = (SELECT student_id FROM students WHERE email = ?2)`
        ).bind(Number(body.enrollment_id), email).run();
        return json({ ok: true });
      }

      // ---------- Admin routes ----------
      if (path.startsWith("/api/admin/")) {
        if (!isAdmin(request, env)) return json({ error: "Wrong admin password." }, 401);

        if (path === "/api/admin/enrollments" && method === "GET") {
          const { results } = await env.DB.prepare(
            `SELECT e.enrollment_id, s.name, s.email, c.title, e.enrolled_at
             FROM enrollments e
             JOIN students s ON s.student_id = e.student_id
             JOIN courses c ON c.course_id = e.course_id
             ORDER BY e.enrolled_at DESC`
          ).all();
          return json(results);
        }

        if (path === "/api/admin/courses" && method === "POST") {
          const body = await request.json();
          const title = String(body.title || "").trim();
          if (!title) return json({ error: "Title required." }, 400);
          await env.DB.prepare(
            "INSERT INTO courses (title, credits, capacity) VALUES (?1, ?2, ?3)"
          ).bind(title, Number(body.credits) || 3, Number(body.capacity) || 30).run();
          return json({ ok: true });
        }

        if (path === "/api/admin/enrollments" && method === "DELETE") {
          const id = Number(url.searchParams.get("id"));
          await env.DB.prepare("DELETE FROM enrollments WHERE enrollment_id = ?1").bind(id).run();
          return json({ ok: true });
        }
      }

      return json({ error: "Not found." }, 404);
    } catch (err) {
      return json({ error: "Something went wrong." }, 500);
    }
  },
};
