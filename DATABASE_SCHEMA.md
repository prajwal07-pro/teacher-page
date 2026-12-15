# Shared Firestore contract

The three independent Vite apps use one Firebase project. Keep their `VITE_FIREBASE_PROJECT_ID` equal. This file and `firestore.rules` are the authoritative configuration references; no app imports the teacher project.

## Collections

| Path | Document ID | Main fields and writers |
| --- | --- | --- |
| `users/{authUid}` | Firebase Auth UID | `uid`, `name`, `email`, `role` (`student`, `teacher`, `guard`, `driver`, `admin`), `accountStatus` (`active`, `pending_approval`, `suspended`), `department` code, student `semester` string and `studentId`. Created by the account owner. Staff activation can be done in the admin page after the first admin is bootstrapped in Console. |
| `biometrics/{authUid}` | Firebase Auth UID | Private `faceDescriptor` (128 numbers), `consentGiven`, `modelVersion`; owner only. |
| `timetables/{department}_{semester}_{day}` | e.g. `CS_5_Monday` | `department`, `semester` string, `day`, `slots[]` with `slotId`, `subject`, `teacherUid`, `teacherName`, `room`, `startTime`, `endTime`. Teacher writes. |
| `class_sessions/{date}_{slotId}` | e.g. `2026-12-15_CS_5_Monday_0` | `date` in college timezone, `slotId`, group fields, `teacherUid`, `status` (`ON`, `OFF`, `SUBSTITUTE`); teacher writes for a single date. |
| `attendance/{sessionId}_{studentUid}` | Deterministic | `studentUid`, `teacherUid`, `sessionId`, `subjectId`, `subjectName`, `department`, `semester`, `date`, `status` (`present`, `absent`). Teacher writes. |
| `assignments/{id}` | Firestore ID | Group fields, `teacherUid`, `title`, `subject`, `description`, `dueDate` Timestamp. Teacher writes. |
| `submissions/{assignmentId}_{studentUid}` | Deterministic | `assignmentId`, `studentUid`, `studentName`, `status`, `submittedAt`; student creates once, teacher reviews. |
| `gate_passes/{id}` | Firestore ID | `studentUid`, identity summary, `reason`, `outTime`, `expectedReturn`, `status` (`PENDING`, `APPROVED`, `REJECTED`, `COMPLETED`), approval and exit audit fields. Student creates; teacher reviews; guard logs exit. |
| `buses/{id}` | Console configured | `busNumber`, `route`, `assignedDriverUid`, `currentLocation` `{lat,lng}`, `speed`, `status` (`MOVING`, `STOPPED`), `lastLocationUpdate`. Driver updates location only. |
| `career_hub/{id}` | Firestore ID | `title`, `type`, `content`, `date`, `venue`, `links`, author fields. Teacher writes. |
| `announcements/{id}` | Firestore ID | `title`, `content`, `priority`, `targetAudience` (`students`, `faculty`, or department code), author fields. Teacher writes. |
| `complaints/{id}` | Firestore ID | `category`, `description`, `isAnonymous`, nullable `studentUid`, `status` (`submitted`, `in-review`, `resolved`), resolution fields. Student creates; teacher resolves. |
| `students/{authUid}/focus_sessions/{id}` and `students/{authUid}/quiz_results/{id}` | Firestore ID | Private learning records, owner only. |

Event timestamps use Firestore server timestamps where possible. Date keys use `VITE_COLLEGE_TIMEZONE` (default `Asia/Kolkata`). Department codes and semester strings are defined identically in each app's `src/schema` directory. Legacy aliases are normalized when read; old collections are not deleted automatically.

## Setup and migrations

Create a Spark plan Firebase project with Email/Password Authentication and Cloud Firestore. Paste `firestore.rules` into the Firestore Rules Console and publish. Create the indexes described in `firestore.indexes.json` using the Console when prompted by a query. Create staff Authentication accounts using the registration forms, then approve their pending profiles through `../admin.html` after checking the requested roles. Configure buses with a `busNumber`, permanent `route`, `status: "STOPPED"`, and optionally `assignedDriverUid`. Do not place passwords in Firestore.

If staff registration creates an Auth account but the profile write fails, sign in and complete registration with the same email; the app will create the pending profile for that UID. Existing Firestore-only users need a Firebase Authentication account. Have each user register with their email or use Firebase password reset after an administrator creates the Auth user. Match the new Auth UID to `users/{uid}`; do not copy old passwords. Manually normalize legacy department names to codes, semesters to strings, user document IDs to Auth UIDs, attendance/submission IDs to deterministic IDs, and status capitalization where necessary. Preserve old records until reviewed.

## Browser admin page

`../admin.html` is a standalone static administration page for the shared Firebase project. It requires an Email/Password Auth account and `users/{authUid}` with `role: "admin"`, `accountStatus: "active"`, matching `uid`, and the account email. Create the first admin Auth account and profile manually in Firebase Console, then publish this file's updated rules. The admin page can approve or suspend staff, approve or reject gate passes, resolve complaints, and create, edit, or delete records in the canonical top-level collections. All record creation and editing uses labeled forms, including repeatable timetable slots and link fields; no JSON input is needed. It cannot create or delete Firebase Authentication users. Firebase Console is required for Auth lifecycle and rule deployment. Biometrics and private student learning records stay owner-only.
