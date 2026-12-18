import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { GAT_SECTIONS } from "./gat-timetables-data.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, "..");
const serviceAccountPath = path.join(rootDir, "serviceAccountKey.json");

if (!fs.existsSync(serviceAccountPath)) {
  throw new Error("Missing serviceAccountKey.json in the project root.");
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));
const envText = fs.readFileSync(path.join(rootDir, ".env.local"), "utf8");
const projectId = envText.match(/^NEXT_PUBLIC_FIREBASE_PROJECT_ID=(.+)$/m)?.[1]?.trim();

if (!projectId || serviceAccount.project_id !== projectId) {
  throw new Error("Firebase service account does not match the project configured in .env.local.");
}

initializeApp({ credential: cert(serviceAccount), projectId });
const db = getFirestore();

async function main() {
  const updates = GAT_SECTIONS.flatMap((section) =>
    section.schedule.map((slot, index) => {
      const [dayOfWeek, startTime, endTime] = slot;
      return {
        ref: db.collection("timetables").doc(`tt_${section.section}_d${dayOfWeek}_${index}`),
        startTime,
        endTime,
      };
    })
  );
  const existingDocs = await db.getAll(...updates.map((update) => update.ref));
  const missingDocs = existingDocs.filter((snapshot) => !snapshot.exists);

  if (missingDocs.length > 0) {
    throw new Error(
      `Refusing to update timetable: ${missingDocs.length} of ${updates.length} expected documents are missing.`
    );
  }

  for (let start = 0; start < updates.length; start += 400) {
    const batch = db.batch();
    for (const update of updates.slice(start, start + 400)) {
      batch.update(update.ref, {
        startTime: update.startTime,
        endTime: update.endTime,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }

  console.log(`Updated start/end times for ${updates.length} timetable slots.`);
}

main().catch((error) => {
  console.error("Timetable time update failed:", error);
  process.exitCode = 1;
});
