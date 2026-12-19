# Student Management

A beginner-friendly MERN application built incrementally. This branch contains
the Stage 6 student CRUD application, the Stage 7 modern JavaScript guide, and
an interactive explorer for learning from the application source.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run the client

```powershell
cd client
npm install
$env:VITE_API_URL = "http://localhost:5000/api"
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`).

## Run the server

In a second terminal:

```powershell
cd server
npm install
$env:MONGODB_URI = "your_mongodb_connection_string"
$env:JWT_SECRET = "replace_with_a_random_secret_at_least_32_bytes_long"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "choose_a_unique_password_of_at_least_8_characters"
npm run dev
```

The server connects to MongoDB before listening on port 5000. Configure
`MONGODB_URI` in the server environment before starting it. Check
`http://localhost:5000/` for its JSON status response after the connection
succeeds. Submit the student form to create a record. The student list loads
automatically, and the search field filters it by name. Select Edit to update a
student using the same form, or Delete and confirm to remove a student. The
dashboard puts the student table first; Add student and Edit open a modal form.

## Authentication and administration

The app supports email/password registration and login. Passwords are hashed
with bcrypt; successful registration/login returns an eight-hour JWT. The
client keeps the token in session storage and sends it as a bearer token. Set
`JWT_SECRET` to a private, random value of at least 32 bytes before starting
the server. Never commit it or use the example value in production.

New registrations receive the `user` role. To create the initial administrator,
set both `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the server. The
server creates that account once; it does not overwrite an existing account's
password on restart. If the configured email is already a regular account,
startup fails rather than silently granting it administrator privileges.
Choose an initial password of 8 to 72 bytes. After the first admin account
exists, remove both `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the runtime environment.

Administrators see a **User accounts** section with roles, account creation
dates, and last successful login times. They can set a new password for an
account; the user's existing JWT sessions are invalidated. Passwords are never
listed or retrievable. Registration and login are available from the app's
sign-in screen. Authenticated users can change their own password from the
**Account** page; the page rates the new password's strength. The learning
explorer is available separately at `/learn`, and password settings are at
`/account`.

Authentication endpoints:

- `POST /api/auth/register` with `{ "email", "password" }` creates a regular user.
- `POST /api/auth/login` with `{ "email", "password" }` returns a JWT and user profile.
- `GET /api/auth/me` returns the authenticated profile.
- `PATCH /api/auth/change-password` changes the signed-in user's password and invalidates their other sessions.
- `GET /api/admin/users` lists accounts (administrator only).
- `PATCH /api/admin/users/:id/password` resets an account password (administrator only).
- All `/api/students` routes require `Authorization: Bearer <token>`.

## Student API

- `POST /api/students` creates a student.
- `GET /api/students` returns all students.
- `GET /api/students?name=Rahul` searches names, ignoring case.
- `GET /api/students/:id` returns one student.
- `PUT /api/students/:id` updates a student using name, email, and course.
- `DELETE /api/students/:id` deletes a student.

The name search matches the supplied text literally, including punctuation.
Invalid student IDs return HTTP 400; valid IDs that are not found return 404.
Updates require non-empty name, email, and course fields.

Run the API route tests with `npm test` from the server folder. The tests use
in-memory test data and do not require a MongoDB connection.

## Interactive code concept explorer

Open `/learn` or select **Learn from this project** in the navigation. Search
by name or select a category, choose a concept, and use the location selector
or Previous/Next buttons to inspect its occurrences. The highlighted lines are
the actual project source. Switch between the occurrence, its enclosing
function, and the full file; the copy button copies the displayed code.

The index is generated with a JavaScript/JSX/TypeScript syntax parser from
source files in `client/src` and `server`, including server tests. Hidden files
and directories, `node_modules`, `dist`, and the explorer's `learning` folder
are excluded. No arbitrary path can be requested from the explorer. Array-like
method calls whose receivers cannot be verified are listed under **Needs
verification**, not counted as confirmed array methods. Static analysis is
conservative and does not identify every possible coding pattern.

**Public source warning:** The complete contents of every indexed source file,
including backend files and tests, are bundled into the client and readable by
any visitor. Environment files are excluded, but secrets embedded in source
code are not automatically detected. Review all indexed files before publishing
and never put credentials or private data in source.

During `npm run dev`, adding, changing, or deleting an indexed source file
refreshes the index and reloads the page. A production build is a snapshot:
run `npm run build` again after source changes. Run `npm test` in `client` to
check index accuracy and file exclusions.

## Stage 7: Modern JavaScript

### Objective

Learn modern JavaScript by reading the existing student application, then use
small isolated examples for concepts that the application does not yet need.

### Concept-to-code audit

| Concept | Existing file and code | Status | Action |
| --- | --- | --- | --- |
| `var`, `let`, `const` | [`App` state](client/src/App.jsx#L8) uses `const`; [route tests](server/tests/studentRoutes.test.js#L49) reassign a `let` response. | PARTIALLY IMPLEMENTED | Explain existing declarations and demonstrate `var` below. |
| Normal and arrow functions | [`StudentForm` and `handleChange`](client/src/components/StudentForm.jsx#L9). | IMPLEMENTED | Explain the existing function declaration and arrow callback. |
| Template literals | [`handleSaveStudent`](client/src/App.jsx#L93) builds the API URL. | IMPLEMENTED | Explain interpolation with `${...}`. |
| Object and array destructuring | [`handleChange`](client/src/components/StudentForm.jsx#L21) extracts event properties; [`App`](client/src/App.jsx#L8) unpacks `useState`. | IMPLEMENTED | Explain both existing forms. |
| Spread and rest | [`handleChange`](client/src/components/StudentForm.jsx#L22) copies the current student using object spread. | PARTIALLY IMPLEMENTED | Explain spread and demonstrate rest below. |
| Classes and objects | [`emptyStudent`](client/src/components/StudentForm.jsx#L3) is an object; [`studentSchema`](server/models/studentModel.js#L3) creates a Mongoose schema. The application does not declare its own class. | PARTIALLY IMPLEMENTED | Explain objects and demonstrate a small class below. |
| `map`, `filter`, `find` | [`loadStudents`](client/src/App.jsx#L49) uses all three while preparing the list. | IMPLEMENTED | Explain the existing callbacks. |
| `some` | The [delete route test](server/tests/studentRoutes.test.js#L135) checks whether an ID remains in a list. | IMPLEMENTED | Explain the existing test. |
| `every` | [`updateStudent`](server/controllers/studentController.js#L83) checks that all required fields contain text. | IMPLEMENTED | Explain the existing validation. |
| `reduce`, `sort` | No example in the application or its tests. | NOT IMPLEMENTED | Demonstrate both below without changing the CRUD flow. |

`const` prevents reassignment of the variable, not mutation of the object it
references. `let` allows reassignment and is block-scoped. `var` is
function-scoped, so avoid it in new application code.

`map` returns a new array, `filter` returns matching elements, and `find`
returns the first match or `undefined`. `some` checks whether at least one
element matches; `every` checks whether all elements match. Spread copies or
expands values, whereas rest collects remaining arguments into an array.

### Short demonstrations

Run these independent JavaScript snippets in the Node REPL (`node`); they use
in-memory examples, not real student records.

**Declarations and scope**

```js
if (true) {
  var legacyCourse = "Math";
  let localCourse = "Science";
}
console.log(legacyCourse); // Math
console.log(typeof localCourse); // undefined
```

**Rest parameters and a class**

```js
function listCourses(first, ...remaining) {
  return [first, ...remaining].join(", ");
}
console.log(listCourses("Math", "Science", "Art")); // Math, Science, Art

class StudentSummary {
  constructor(name, course) {
    this.name = name;
    this.course = course;
  }
  label() {
    return `${this.name}: ${this.course}`;
  }
}
console.log(new StudentSummary("Asha", "Math").label()); // Asha: Math
```

**`reduce` and `sort`**

```js
const examples = [{ name: "Rahul" }, { name: "Asha" }];
const count = examples.reduce((total) => total + 1, 0);
const names = examples.map((student) => student.name).sort();
console.log(count); // 2
console.log(names); // [ 'Asha', 'Rahul' ]
```

`reduce` carries an accumulator through the array. `sort` changes the array it
is called on; here `map` creates a new array, so `examples` is unchanged.

### Exercises

1. In [`App`](client/src/App.jsx#L196), explain what happens when the search
   text is empty. **Expected:** every student's name includes the empty string,
   so all loaded students are displayed.
2. In [`updateStudent`](server/controllers/studentController.js#L83), trace
   `every` when the course contains only spaces. **Expected:** validation fails
   and the API returns HTTP 400.
3. Add a third in-memory name to the `reduce`/`sort` example above and run it
   again. **Expected:** the count is 3 and the names are in sorted order.

Stage commit: `feat: add modern JavaScript learning guide`.

## Audit of upcoming stages

This is a planning audit of the current code, not an implementation of later
stages. **Implemented** means there is an existing code example;
**partial** means a foundation exists but the full topic needs work;
**not implemented** means no dedicated example or feature was found.

| Stage | Concept audit and existing references | Required future action |
| --- | --- | --- |
| 8: Asynchronous JavaScript | **Implemented:** callbacks, promises through `fetch`, async/await, Fetch API, try/catch, and loading/success/error states in [`App`](client/src/App.jsx#L19). **Partial:** synchronous vs asynchronous execution is present but not explained. **Not implemented:** an event-loop explanation and explicit Promise `.then()`, `.catch()`, `.finally()` examples. | Explain the existing flow and add only missing demonstrations. |
| 9: Node.js fundamentals | **Implemented:** Node execution, npm, package scripts, ES modules, `process`, and environment variables in [`server/package.json`](server/package.json) and [`index.js`](server/index.js#L1). **Partial:** non-blocking I/O is used through [`connectDB`](server/config/db.js#L3) but not explained. **Not implemented:** V8 and event-loop explanations, `fs`/`path`/`http` terminal demonstrations, and CommonJS comparison. | Add explanations and terminal examples without another server. |
| 10: Express and REST | **Implemented:** Express application, routes/controllers, parameters, request bodies, methods, status codes, middleware, CORS, REST CRUD, name filtering, and error handling in [`index.js`](server/index.js#L7), [`studentRoutes`](server/routes/studentRoutes.js), and [`studentController`](server/controllers/studentController.js). **Partial:** validation covers required fields and IDs. **Not implemented:** custom middleware, pagination, and Postman/Bruno exercises. | Extend the existing API only where needed. |
| 11: MongoDB and Mongoose | **Implemented:** documents through CRUD, schema/model, required-field validation, and a case-insensitive name query in [`studentModel`](server/models/studentModel.js) and [`studentService`](server/services/studentService.js). **Not implemented:** NoSQL and JSON/BSON explanations, query-operator lessons, projection, sorting, pagination, indexes, `explain()`, embedding vs referencing, `populate()`, and aggregation pipelines (`$match`, `$group`, `$sort`, `$lookup`). | Add minimal examples using the existing collection; introduce relationships only if justified. |
| 12: Advanced React | **Implemented:** JSX, composition, props, callbacks, controlled inputs, `useState`, `useEffect`, `useRef`, conditional rendering, lists, and keys in [`App`](client/src/App.jsx) and [`StudentForm`](client/src/components/StudentForm.jsx). **Not implemented:** custom hooks, React Router/dynamic routes, Context API, TanStack Query/caching/mutations, lazy loading, and deliberate code splitting. | Add each missing concept only when its stage requires it. |
| 13: Authentication | **Implemented:** email/password registration and login with bcrypt, eight-hour JWTs, authenticated student API routes, and `user`/`admin` roles. Admins can view account and last-login information and reset passwords, revoking existing sessions. The client stores JWTs in session storage. | Consider httpOnly-cookie sessions and additional account recovery protections before production use. |
| 14: Security and real time | **Implemented:** CORS in [`index.js`](server/index.js#L10). **Partial:** input validation and literal search escaping in [`studentController`](server/controllers/studentController.js#L76) and [`studentService`](server/services/studentService.js#L7); environment-based configuration in [`db.js`](server/config/db.js). **Not implemented:** Helmet, rate limiting, comprehensive NoSQL-injection/XSS prevention and sanitization, Atlas security guidance, Multer uploads, Socket.IO, and a real-time count. | Assess and add the requested protections and one real-time feature. |
| 15: Testing and deployment | **Partial:** [`studentRoutes.test.js`](server/tests/studentRoutes.test.js) uses Node's test runner and an Express server with mocked database operations; [`README`](README.md) has local setup instructions. **Not implemented:** Vitest, Supertest, React Testing Library, live-database integration tests, Docker/Compose, GitHub Actions/CI/CD, Atlas, Render, Vercel, and production/deployment configuration and documentation. | Add essential tests and deployment configuration in that stage. |
| 16: AI integration | **Not implemented:** generative AI fundamentals, Google AI Studio, Gemini API, `@google/genai`, prompting, structured JSON, streaming, AI-specific error handling, and safe user-data handling. No AI integration exists in the current client or server dependencies. | Add a minimal backend-only AI integration when that stage begins. |

