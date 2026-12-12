"use client";

import React, { useEffect, useState } from "react";
import {
  BookMarked,
  CalendarClock,
  CalendarDays,
  LifeBuoy,
  Loader2,
  MapPin,
  Megaphone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCog,
} from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  callAdminCreateAccount,
  callAdminDeleteAccount,
  callAdminSetUserRole,
  callUpdateAttendance,
  createRecord,
  deleteRecord,
  subscribeCollection,
} from "@/lib/firebase/firestore";
import { DAY_NAMES } from "@/lib/timetable-utils";
import type {
  AnnouncementRecord,
  CampusUser,
  ClassroomLocation,
  CollegeEvent,
  FacultyRecord,
  StudentRecord,
  SubjectRecord,
  SupportContact,
  TimetableSlot,
  UserRole,
} from "@/lib/types/campus";

type AdminTab = "users" | "academics" | "classrooms" | "events" | "announcements";

export default function AdminDashboardPage() {
  const { firebaseUser, profile } = useAuth();
  const [tab, setTab] = useState<AdminTab>("users");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [users, setUsers] = useState<CampusUser[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [faculty, setFaculty] = useState<FacultyRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [timetables, setTimetables] = useState<TimetableSlot[]>([]);
  const [classrooms, setClassrooms] = useState<ClassroomLocation[]>([]);
  const [events, setEvents] = useState<CollegeEvent[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [support, setSupport] = useState<SupportContact[]>([]);

  // Create Account Form
  const [newRole, setNewRole] = useState<UserRole>("student");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newUsn, setNewUsn] = useState("");
  const [newDept, setNewDept] = useState("");
  const [newSem, setNewSem] = useState("");

  // Subject Form
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [subDept, setSubDept] = useState("");
  const [subSem, setSubSem] = useState("");
  const [subCredits, setSubCredits] = useState("4");
  const [subFaculty, setSubFaculty] = useState("");

  // Timetable Form
  const [ttDay, setTtDay] = useState("1");
  const [ttStart, setTtStart] = useState("09:00");
  const [ttEnd, setTtEnd] = useState("10:00");
  const [ttSubjectId, setTtSubjectId] = useState("");
  const [ttRoom, setTtRoom] = useState("");
  const [ttBuilding, setTtBuilding] = useState("");

  // Attendance Form
  const [attStudentUid, setAttStudentUid] = useState("");
  const [attSubjectId, setAttSubjectId] = useState("");
  const [attAttended, setAttAttended] = useState("0");
  const [attTotal, setAttTotal] = useState("0");

  // Classroom Form
  const [roomNo, setRoomNo] = useState("");
  const [roomName, setRoomName] = useState("");
  const [roomBuilding, setRoomBuilding] = useState("");
  const [roomFloor, setRoomFloor] = useState("");
  const [roomCap, setRoomCap] = useState("60");
  const [roomType, setRoomType] = useState<ClassroomLocation["type"]>("Lecture Hall");
  const [roomLat, setRoomLat] = useState("");
  const [roomLng, setRoomLng] = useState("");
  const [roomDir, setRoomDir] = useState("");

  // Event Form
  const [evTitle, setEvTitle] = useState("");
  const [evCat, setEvCat] = useState("Technical");
  const [evDate, setEvDate] = useState("");
  const [evStart, setEvStart] = useState("10:00");
  const [evEnd, setEvEnd] = useState("13:00");
  const [evVenue, setEvVenue] = useState("");
  const [evOrg, setEvOrg] = useState("");
  const [evCap, setEvCap] = useState("");
  const [evDesc, setEvDesc] = useState("");

  // Announcement & Support Forms
  const [annTitle, setAnnTitle] = useState("");
  const [annCat, setAnnCat] = useState<AnnouncementRecord["category"]>("notice");
  const [annBody, setAnnBody] = useState("");
  const [supTitle, setSupTitle] = useState("");
  const [supDept, setSupDept] = useState("");
  const [supEmail, setSupEmail] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supOffice, setSupOffice] = useState("");
  const [supHours, setSupHours] = useState("");

  useEffect(() => {
    const unsubs = [
      subscribeCollection<CampusUser>("users", [], setUsers),
      subscribeCollection<StudentRecord>("students", [], setStudents),
      subscribeCollection<FacultyRecord>("faculty", [], setFaculty),
      subscribeCollection<SubjectRecord>("subjects", [], setSubjects),
      subscribeCollection<TimetableSlot>("timetables", [], setTimetables),
      subscribeCollection<ClassroomLocation>("classrooms", [], setClassrooms),
      subscribeCollection<CollegeEvent>("events", [], setEvents),
      subscribeCollection<AnnouncementRecord>("announcements", [], setAnnouncements),
      subscribeCollection<SupportContact>("support", [], setSupport),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await fn();
      setStatusMsg(label);
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Operation failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalShell
      allowedRoles={["admin"]}
      pageTitle="Admin Control Center"
      pageSubtitle="Server-verified administration for users, roles, schedules, classrooms, events, and campus notices"
    >
      <div className="flex flex-wrap gap-2">
        {[
          { id: "users", label: "Users, Students & Roles", icon: UserCog },
          { id: "academics", label: "Subjects, Timetables & Attendance", icon: CalendarClock },
          { id: "classrooms", label: "Classrooms & Map", icon: MapPin },
          { id: "events", label: "College Events", icon: CalendarDays },
          { id: "announcements", label: "Notices & Support", icon: Megaphone },
        ].map((item) => (
          <Button
            key={item.id}
            variant={tab === item.id ? "default" : "outline"}
            onClick={() => setTab(item.id as AdminTab)}
            className="gap-2"
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Button>
        ))}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-blue-500/40 bg-blue-950/30 p-3.5 text-sm text-blue-200">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: USERS, STUDENTS, FACULTY & ROLES */}
      {tab === "users" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="campus-glass-card lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-purple-400" />
                Provision Account
              </CardTitle>
              <CardDescription>
                Calls Cloud Function <code className="font-mono">adminCreateAccount</code> to create Auth + claims + Firestore profile.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction("Account provisioned successfully.", async () => {
                    await callAdminCreateAccount({
                      email: newEmail,
                      password: newPassword,
                      fullName: newName,
                      role: newRole,
                      usn: newUsn,
                      department: newDept,
                      semester: newSem,
                      section: "A",
                    });
                    setNewName("");
                    setNewEmail("");
                    setNewPassword("");
                    setNewUsn("");
                  });
                }}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <Label>Role</Label>
                  <select
                    className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Full Name</Label>
                  <Input value={newName} onChange={(e) => setNewName(e.target.value)} required />
                </div>
                {newRole === "student" && (
                  <div className="space-y-1">
                    <Label>Student USN No</Label>
                    <Input value={newUsn} onChange={(e) => setNewUsn(e.target.value)} required className="uppercase" />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Department</Label>
                    <Input value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="CSE" />
                  </div>
                  <div className="space-y-1">
                    <Label>Semester</Label>
                    <Input value={newSem} onChange={(e) => setNewSem(e.target.value)} placeholder="5" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Initial Password</Label>
                  <Input
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create User Account"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Platform Users ({users.length})</CardTitle>
              <CardDescription>
                Students: {students.length} • Faculty: {faculty.length}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-[540px] overflow-y-auto">
              {users.map((u) => (
                <div
                  key={u.uid}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/45 p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground">{u.displayName}</span>
                      <Badge variant="outline" className="capitalize">
                        {u.role}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">
                      {u.usn ? `USN: ${u.usn} • ` : ""}
                      {u.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                      value={u.role}
                      onChange={(e) =>
                        runAction(`Updated ${u.displayName} role.`, async () => {
                          await callAdminSetUserRole(u.uid, e.target.value as UserRole);
                        })
                      }
                    >
                      <option value="student">student</option>
                      <option value="faculty">faculty</option>
                      <option value="admin">admin</option>
                    </select>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={u.uid === firebaseUser?.uid}
                      onClick={() =>
                        runAction(`Deleted ${u.displayName}.`, async () => {
                          await callAdminDeleteAccount(u.uid);
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4 text-red-400" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: SUBJECTS, TIMETABLES & ATTENDANCE */}
      {tab === "academics" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="campus-glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-blue-400" />
                Add Subject ({subjects.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction("Subject added.", async () => {
                    await createRecord("subjects", {
                      code: subCode.trim().toUpperCase(),
                      name: subName.trim(),
                      department: subDept.trim(),
                      semester: subSem.trim(),
                      credits: Number(subCredits) || 4,
                      facultyName: subFaculty.trim(),
                    });
                    setSubCode("");
                    setSubName("");
                  });
                }}
                className="space-y-3"
              >
                <Input placeholder="Code (e.g. CS501)" value={subCode} onChange={(e) => setSubCode(e.target.value)} required />
                <Input placeholder="Subject Name" value={subName} onChange={(e) => setSubName(e.target.value)} required />
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Dept (CSE)" value={subDept} onChange={(e) => setSubDept(e.target.value)} required />
                  <Input placeholder="Sem (5)" value={subSem} onChange={(e) => setSubSem(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Credits" type="number" value={subCredits} onChange={(e) => setSubCredits(e.target.value)} />
                  <Input placeholder="Faculty Name" value={subFaculty} onChange={(e) => setSubFaculty(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  Add Subject
                </Button>
              </form>
              <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
                {subjects.map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs border border-border/50 rounded-lg p-2">
                    <span>{s.code} — {s.name}</span>
                    <Button variant="ghost" size="icon" onClick={() => deleteRecord("subjects", s.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-400" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="campus-glass-card">
            <CardHeader>
              <CardTitle>Upload Timetable Slot ({timetables.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const subj = subjects.find((s) => s.id === ttSubjectId);
                  if (!subj) return;
                  runAction("Timetable slot saved.", async () => {
                    await createRecord("timetables", {
                      department: subj.department,
                      semester: subj.semester,
                      section: "A",
                      dayOfWeek: Number(ttDay),
                      startTime: ttStart,
                      endTime: ttEnd,
                      subjectId: subj.id,
                      subjectCode: subj.code,
                      subjectName: subj.name,
                      facultyName: subj.facultyName,
                      classroomName: ttRoom.trim(),
                      building: ttBuilding.trim(),
                    });
                    setTtRoom("");
                    setTtBuilding("");
                  });
                }}
                className="space-y-3"
              >
                <select
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  value={ttDay}
                  onChange={(e) => setTtDay(e.target.value)}
                >
                  {[1, 2, 3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>
                      {DAY_NAMES[d]}
                    </option>
                  ))}
                </select>
                <select
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  value={ttSubjectId}
                  onChange={(e) => setTtSubjectId(e.target.value)}
                  required
                >
                  <option value="">Select Subject...</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="time" value={ttStart} onChange={(e) => setTtStart(e.target.value)} required />
                  <Input type="time" value={ttEnd} onChange={(e) => setTtEnd(e.target.value)} required />
                </div>
                <Input placeholder="Room (e.g. Room 204)" value={ttRoom} onChange={(e) => setTtRoom(e.target.value)} required />
                <Input placeholder="Building (e.g. Main Block)" value={ttBuilding} onChange={(e) => setTtBuilding(e.target.value)} required />
                <Button type="submit" className="w-full" disabled={busy}>
                  Publish Timetable Slot
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="campus-glass-card">
            <CardHeader>
              <CardTitle>Manage Student Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction("Attendance saved via Cloud Function.", async () => {
                    await callUpdateAttendance({
                      studentUid: attStudentUid,
                      subjectId: attSubjectId,
                      attendedClasses: Number(attAttended),
                      totalClasses: Number(attTotal),
                    });
                  });
                }}
                className="space-y-3"
              >
                <select
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  value={attStudentUid}
                  onChange={(e) => setAttStudentUid(e.target.value)}
                  required
                >
                  <option value="">Select Student...</option>
                  {students.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.usn} — {s.fullName}
                    </option>
                  ))}
                </select>
                <select
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  value={attSubjectId}
                  onChange={(e) => setAttSubjectId(e.target.value)}
                  required
                >
                  <option value="">Select Subject...</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min={0}
                    placeholder="Attended"
                    value={attAttended}
                    onChange={(e) => setAttAttended(e.target.value)}
                    required
                  />
                  <Input
                    type="number"
                    min={0}
                    placeholder="Total"
                    value={attTotal}
                    onChange={(e) => setAttTotal(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  Update Official Attendance
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: CLASSROOMS & CAMPUS MAP */}
      {tab === "classrooms" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="campus-glass-card lg:col-span-5">
            <CardHeader>
              <CardTitle>Add Real Classroom Location</CardTitle>
              <CardDescription>Only verified rooms entered here appear in Classroom Finder.</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction("Classroom location added.", async () => {
                    await createRecord("classrooms", {
                      roomNumber: roomNo.trim(),
                      name: roomName.trim(),
                      building: roomBuilding.trim(),
                      floor: roomFloor.trim(),
                      capacity: Number(roomCap) || 60,
                      type: roomType,
                      latitude: roomLat ? Number(roomLat) : null,
                      longitude: roomLng ? Number(roomLng) : null,
                      directionsNote: roomDir.trim(),
                    });
                    setRoomNo("");
                    setRoomName("");
                    setRoomDir("");
                  });
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Room No (304)" value={roomNo} onChange={(e) => setRoomNo(e.target.value)} required />
                  <Input placeholder="Name (AI Lab)" value={roomName} onChange={(e) => setRoomName(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Building" value={roomBuilding} onChange={(e) => setRoomBuilding(e.target.value)} required />
                  <Input placeholder="Floor (3rd)" value={roomFloor} onChange={(e) => setRoomFloor(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Capacity" value={roomCap} onChange={(e) => setRoomCap(e.target.value)} />
                  <select
                    className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value as ClassroomLocation["type"])}
                  >
                    <option value="Lecture Hall">Lecture Hall</option>
                    <option value="Lab">Lab</option>
                    <option value="Seminar Room">Seminar Room</option>
                    <option value="Auditorium">Auditorium</option>
                    <option value="Department Office">Department Office</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Latitude (optional)" value={roomLat} onChange={(e) => setRoomLat(e.target.value)} />
                  <Input placeholder="Longitude (optional)" value={roomLng} onChange={(e) => setRoomLng(e.target.value)} />
                </div>
                <Textarea
                  placeholder="Exact walking directions inside campus..."
                  value={roomDir}
                  onChange={(e) => setRoomDir(e.target.value)}
                  required
                />
                <Button type="submit" className="w-full" disabled={busy}>
                  <Plus className="h-4 w-4" />
                  Save Classroom
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Campus Classroom Directory ({classrooms.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-[520px] overflow-y-auto">
              {classrooms.map((c) => (
                <div key={c.id} className="flex items-start justify-between rounded-xl border border-border/60 p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-sm">{c.roomNumber} — {c.name}</p>
                    <p className="text-muted-foreground">{c.building} • Floor {c.floor} • {c.type}</p>
                    <p className="mt-1 text-foreground/80">{c.directionsNote}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteRecord("classrooms", c.id)}>
                    <Trash2 className="h-4 w-4 text-red-400" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: COLLEGE EVENTS */}
      {tab === "events" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="campus-glass-card lg:col-span-5">
            <CardHeader>
              <CardTitle>Publish College Event</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction("College event published.", async () => {
                    await createRecord("events", {
                      title: evTitle.trim(),
                      category: evCat.trim(),
                      date: evDate,
                      startTime: evStart,
                      endTime: evEnd,
                      venue: evVenue.trim(),
                      organizer: evOrg.trim(),
                      description: evDesc.trim(),
                      registrationEnabled: true,
                      maxCapacity: evCap ? Number(evCap) : null,
                      registeredUids: [],
                      createdBy: firebaseUser?.uid || "",
                    });
                    setEvTitle("");
                    setEvDesc("");
                  });
                }}
                className="space-y-3"
              >
                <Input placeholder="Event Title" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} required />
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Category (Tech, Cultural)" value={evCat} onChange={(e) => setEvCat(e.target.value)} required />
                  <Input type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="time" value={evStart} onChange={(e) => setEvStart(e.target.value)} required />
                  <Input type="time" value={evEnd} onChange={(e) => setEvEnd(e.target.value)} required />
                </div>
                <Input placeholder="Venue (Main Auditorium)" value={evVenue} onChange={(e) => setEvVenue(e.target.value)} required />
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Organizer" value={evOrg} onChange={(e) => setEvOrg(e.target.value)} required />
                  <Input type="number" placeholder="Max Seats (optional)" value={evCap} onChange={(e) => setEvCap(e.target.value)} />
                </div>
                <Textarea placeholder="Event description..." value={evDesc} onChange={(e) => setEvDesc(e.target.value)} required />
                <Button type="submit" className="w-full" disabled={busy}>
                  Publish Event
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Published Events ({events.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-[520px] overflow-y-auto">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-start justify-between rounded-xl border border-border/60 p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-sm">{ev.title}</p>
                    <p className="text-muted-foreground">
                      {ev.date} • {ev.startTime}-{ev.endTime} • {ev.venue} ({(ev.registeredUids || []).length} registered)
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteRecord("events", ev.id)}>
                    <Trash2 className="h-4 w-4 text-red-400" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: ANNOUNCEMENTS & SUPPORT DIRECTORY */}
      {tab === "announcements" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="campus-glass-card">
            <CardHeader>
              <CardTitle>Publish Official Announcement ({announcements.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction("Announcement published.", async () => {
                    await createRecord("announcements", {
                      title: annTitle.trim(),
                      category: annCat,
                      body: annBody.trim(),
                      authorUid: firebaseUser?.uid || "",
                      authorName: profile?.displayName || "Admin",
                      authorRole: "admin",
                      pinned: annCat === "urgent",
                    });
                    setAnnTitle("");
                    setAnnBody("");
                  });
                }}
                className="space-y-3"
              >
                <Input placeholder="Announcement Title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} required />
                <select
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  value={annCat}
                  onChange={(e) => setAnnCat(e.target.value as AnnouncementRecord["category"])}
                >
                  <option value="notice">College Notice</option>
                  <option value="academic">Academic</option>
                  <option value="exam">Exam Cell</option>
                  <option value="urgent">Urgent Alert (Pinned)</option>
                </select>
                <Textarea placeholder="Announcement details..." value={annBody} onChange={(e) => setAnnBody(e.target.value)} required />
                <Button type="submit" disabled={busy}>
                  Post Announcement
                </Button>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {announcements.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-lg border border-border/50 p-2.5 text-xs">
                    <span className="truncate font-medium">{a.title}</span>
                    <Button variant="ghost" size="icon" onClick={() => deleteRecord("announcements", a.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-400" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="campus-glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-cyan-400" />
                Student Support Directory ({support.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction("Support contact saved.", async () => {
                    await createRecord("support", {
                      title: supTitle.trim(),
                      department: supDept.trim(),
                      email: supEmail.trim(),
                      phone: supPhone.trim(),
                      officeLocation: supOffice.trim(),
                      hours: supHours.trim(),
                    });
                    setSupTitle("");
                    setSupEmail("");
                    setSupPhone("");
                  });
                }}
                className="space-y-3"
              >
                <Input placeholder="Office Name (e.g. Exam Helpdesk)" value={supTitle} onChange={(e) => setSupTitle(e.target.value)} required />
                <Input placeholder="Department" value={supDept} onChange={(e) => setSupDept(e.target.value)} required />
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Email" value={supEmail} onChange={(e) => setSupEmail(e.target.value)} required />
                  <Input placeholder="Phone" value={supPhone} onChange={(e) => setSupPhone(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Office Location" value={supOffice} onChange={(e) => setSupOffice(e.target.value)} required />
                  <Input placeholder="Hours (9 AM - 5 PM)" value={supHours} onChange={(e) => setSupHours(e.target.value)} required />
                </div>
                <Button type="submit" disabled={busy}>
                  Add Support Contact
                </Button>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {support.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border border-border/50 p-2.5 text-xs">
                    <span>{s.title} — {s.email}</span>
                    <Button variant="ghost" size="icon" onClick={() => deleteRecord("support", s.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-400" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
