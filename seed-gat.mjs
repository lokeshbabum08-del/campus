import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { GAT_CLASSROOMS, GAT_SECTIONS } from "./gat-timetables-data.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const saPath = path.join(rootDir, "serviceAccountKey.json");
if (!fs.existsSync(saPath)) {
  console.error("Missing serviceAccountKey.json in project root.");
  process.exit(1);
}

const sa = JSON.parse(fs.readFileSync(saPath, "utf8"));
initializeApp({ credential: cert(sa) });
const db = getFirestore();

function parseStudents(rawText) {
  const lines = rawText.split(/\r?\n/);
  let currentSection = "";
  let currentDept = "";
  const students = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const headerMatch = line.match(/^===\s*SECTION\s+([A-Z0-9]+)\s*\|\s*(.+?)\s*===$/);
    if (headerMatch) {
      currentSection = headerMatch[1].trim();
      currentDept = headerMatch[2].trim();
      continue;
    }

    const parts = line.split("|").map((p) => p.trim());
    if (parts.length === 3 && currentSection && currentDept) {
      const slNo = Number(parts[0]);
      const usn = parts[1].toUpperCase();
      const fullName = parts[2].replace(/\s+/g, " ").trim();
      students.push({
        slNo,
        usn,
        fullName,
        department: currentDept,
        semester: "1",
        section: currentSection,
      });
    }
  }
  return students;
}

function resolveSubjectMeta(sectionObj, rawCode) {
  const clean = rawCode.trim();
  const upper = clean.toUpperCase();
  if (upper === "SPORTS") return { code: "SPORTS", name: "Sports & Physical Activity", faculty: "Sports Coordinator" };
  if (upper === "LIBRARY") return { code: "LIBRARY", name: "Library Hour", faculty: "Department Librarian" };
  if (upper === "MENTORING") return { code: "MENTORING", name: "Student Mentoring Session", faculty: sectionObj.classTeacher };
  if (upper === "CLUB ACTIVITIES") return { code: "CLUB", name: "Club Activities", faculty: "Student Activity Coordinator" };

  const base = clean.replace(/-L$/i, "").replace(/\s+Lab$/i, "").trim();
  const isLab = /-L$/i.test(clean) || /\s+Lab$/i.test(clean);

  if (base.includes("BKSK26109") || base.includes("BKBK26109")) {
    const info = sectionObj.subjects.BKSK26109;
    return {
      code: clean,
      name: info ? info[0] : "Samskruthika Kannada / Balake Kannada",
      faculty: info ? info[1] : "Dr. Bhagyalakshmi R C",
    };
  }

  const entry = sectionObj.subjects[base];
  if (entry) {
    return {
      code: clean,
      name: isLab && !entry[0].toLowerCase().includes("lab") ? `${entry[0]} Lab` : entry[0],
      faculty: entry[1],
    };
  }

  return { code: clean, name: clean, faculty: sectionObj.classTeacher };
}

async function commitBatched(ops) {
  const BATCH_SIZE = 400;
  for (let i = 0; i < ops.length; i += BATCH_SIZE) {
    const slice = ops.slice(i, i + BATCH_SIZE);
    const batch = db.batch();
    for (const op of slice) {
      batch.set(op.ref, op.data, { merge: true });
    }
    await batch.commit();
  }
}

async function main() {
  const now = FieldValue.serverTimestamp();
  const rawStudents = fs.readFileSync(path.join(__dirname, "gat-students-raw.txt"), "utf8");
  const students = parseStudents(rawStudents);

  console.log(`Parsed ${students.length} students across ${GAT_SECTIONS.length} sections.`);

  const ops = [];

  // 1. Students & Users
  for (const s of students) {
    const docId = `gat_${s.section}_${s.slNo}_${s.usn}`;
    const email = `${s.usn.toLowerCase()}@gat.ac.in`;

    ops.push({
      ref: db.collection("students").doc(docId),
      data: {
        uid: docId,
        slNo: s.slNo,
        usn: s.usn,
        fullName: s.fullName,
        email,
        department: s.department,
        semester: s.semester,
        section: s.section,
        batch: "2026",
        institution: "Global Academy of Technology",
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
    });

    ops.push({
      ref: db.collection("users").doc(docId),
      data: {
        uid: docId,
        email,
        displayName: s.fullName,
        role: "student",
        usn: s.usn,
        department: s.department,
        semester: s.semester,
        section: s.section,
        fcmTokens: [],
        createdAt: now,
        updatedAt: now,
      },
    });
  }

  // 2. Classrooms
  for (const [roomNumber, name, building, floor, capacity, type, directionsNote] of GAT_CLASSROOMS) {
    const id = `room_${roomNumber.replace(/\s+/g, "_")}`;
    ops.push({
      ref: db.collection("classrooms").doc(id),
      data: {
        roomNumber,
        name,
        building,
        floor,
        capacity,
        type,
        directionsNote,
        updatedAt: now,
      },
    });
  }

  // 3. Subjects, Faculty & Timetables
  const facultySet = new Map();
  let timetableCount = 0;
  let subjectCount = 0;

  for (const sec of GAT_SECTIONS) {
    for (const [code, [subName, facName]] of Object.entries(sec.subjects)) {
      const subjectDocId = `${sec.department}_S1_${sec.section}_${code}`;
      subjectCount++;
      ops.push({
        ref: db.collection("subjects").doc(subjectDocId),
        data: {
          code,
          name: subName,
          department: sec.department,
          semester: "1",
          section: sec.section,
          credits: code.includes("L") || code.includes("BIDTL") ? 1 : 3,
          facultyName: facName,
        },
      });

      const facKey = facName.toLowerCase().replace(/[^a-z0-9]/g, "_");
      if (!facultySet.has(facKey)) {
        facultySet.set(facKey, {
          fullName: facName,
          departments: new Set([sec.department]),
          subjects: new Set([`${code} (${subName})`]),
        });
      } else {
        facultySet.get(facKey).departments.add(sec.department);
        facultySet.get(facKey).subjects.add(`${code} (${subName})`);
      }
    }

    sec.schedule.forEach((slot, idx) => {
      const [dayOfWeek, startTime, endTime, rawCode, customRoom] = slot;
      const meta = resolveSubjectMeta(sec, rawCode);
      const roomUsed = customRoom || sec.room;
      const building = roomUsed.startsWith("A")
        ? "Block A"
        : roomUsed.startsWith("B")
        ? "Block B"
        : "Block C";
      const slotId = `tt_${sec.section}_d${dayOfWeek}_${idx}`;
      timetableCount++;

      ops.push({
        ref: db.collection("timetables").doc(slotId),
        data: {
          department: sec.department,
          semester: "1",
          section: sec.section,
          cycle: sec.cycle,
          dayOfWeek,
          startTime,
          endTime,
          subjectId: `${sec.department}_S1_${sec.section}_${meta.code}`,
          subjectCode: meta.code,
          subjectName: meta.name,
          facultyName: meta.faculty,
          classroomName: roomUsed,
          building,
        },
      });
    });
  }

  for (const [facKey, fac] of facultySet.entries()) {
    ops.push({
      ref: db.collection("faculty").doc(`fac_${facKey}`),
      data: {
        employeeId: `GAT-${facKey.slice(0, 8).toUpperCase()}`,
        fullName: fac.fullName,
        email: `${facKey.slice(0, 20)}@gat.ac.in`,
        department: Array.from(fac.departments).join(", "),
        designation: fac.fullName.startsWith("Dr") ? "Professor / Associate Professor" : "Assistant Professor",
        subjects: Array.from(fac.subjects),
        createdAt: now,
      },
    });
  }

  console.log(
    `Writing ${ops.length} total Firestore documents (${students.length} students + users, ${GAT_CLASSROOMS.length} classrooms, ${subjectCount} subjects, ${facultySet.size} faculty, ${timetableCount} timetable slots)...`
  );

  await commitBatched(ops);
  console.log("Seeding complete!");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  });
