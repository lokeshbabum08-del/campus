const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
});

const db = admin.firestore();
const privateDataDir = path.resolve(__dirname, "../../private-data");
const publicDataDir = path.resolve(__dirname, "../../public/data");
const students = JSON.parse(fs.readFileSync(path.join(privateDataDir, "students.json"), "utf8"));
const timetables = JSON.parse(fs.readFileSync(path.join(publicDataDir, "timetables.json"), "utf8"));

async function commitBatch(items, writer) {
  for (let start = 0; start < items.length; start += 400) {
    const batch = db.batch();
    items.slice(start, start + 400).forEach((item) => writer(batch, item));
    await batch.commit();
  }
}

async function main() {
  await commitBatch(students, (batch, student) => {
    const uid = student.usn;
    const now = admin.firestore.FieldValue.serverTimestamp();
    batch.set(db.collection("students").doc(uid), {
      ...student,
      uid,
      email: "",
      createdAt: now,
      updatedAt: now,
    }, { merge: true });
    batch.set(db.collection("users").doc(uid), {
      uid,
      email: "",
      displayName: student.fullName,
      role: "student",
      usn: student.usn,
      department: student.department,
      semester: student.semester,
      section: student.section,
      fcmTokens: [],
      createdAt: now,
      updatedAt: now,
    }, { merge: true });
  });

  await commitBatch(timetables, (batch, timetable) => {
    const docId = `${timetable.cycle}-${timetable.section}`;
    batch.set(db.collection("section_timetables").doc(docId), {
      ...timetable,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
  });

  console.log(`Imported ${students.length} students and ${timetables.length} timetables.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
