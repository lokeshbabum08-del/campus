"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Compass,
  GraduationCap,
  GripVertical,
  KeyRound,
  Loader2,
  MapPin,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { CampusMateLogo } from "@/components/brand/campusmate-logo";
import { SetupBanner } from "@/components/setup-banner";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CinematicFooter } from "@/components/ui/motion-footer";
import { loginStudentWithUsnAndName } from "@/lib/firebase/auth";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

type FeatureCard = {
  icon: typeof CalendarClock;
  title: string;
  desc: string;
};

const FEATURE_CARDS: FeatureCard[] = [
  {
    icon: CalendarClock,
    title: "Smart Timetable & Reminders",
    desc: "Live daily schedule with real-time countdown to your next class.",
  },
  {
    icon: ClipboardList,
    title: "Assignment Manager",
    desc: "Submit files directly to Firebase Storage with deadline tracking.",
  },
  {
    icon: MapPin,
    title: "Classroom Finder",
    desc: "Search real buildings, rooms, and interactive campus map directions.",
  },
  {
    icon: CheckCircle2,
    title: "Official Attendance Tracker",
    desc: "Subject-wise percentages synced directly from faculty records.",
  },
];

export default function StudentLoginPage() {
  const router = useRouter();
  const { firebaseUser, role, loading: authLoading, configured } = useAuth();
  const loginSectionRef = useRef<HTMLDivElement>(null);
  const usnInputRef = useRef<HTMLInputElement>(null);
  const featureGridRef = useRef<HTMLDivElement>(null);

  const [usn, setUsn] = useState("");
  const [studentName, setStudentName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [featureCards, setFeatureCards] = useState(FEATURE_CARDS);
  const [draggedFeatureTitle, setDraggedFeatureTitle] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && firebaseUser && role) {
      router.replace("/dashboard");
    }
  }, [authLoading, firebaseUser, role, router]);

  useEffect(() => {
    const featureGrid = featureGridRef.current;
    if (!featureGrid) return;

    const context = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".login-feature-card");
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(cards, { clearProps: "all" });
        return;
      }

      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 96, rotateX: 18, rotateY: 8, scale: 0.94 },
        {
          autoAlpha: 1,
          y: 0,
          rotateX: 0,
          rotateY: 0,
          scale: 1,
          duration: 0.85,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: {
            trigger: featureGrid,
            start: "top 82%",
            once: true,
          },
        }
      );
    }, featureGrid);

    return () => context.revert();
  }, []);

  const handleFocusLogin = () => {
    loginSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => usnInputRef.current?.focus(), 450);
  };

  const reorderFeatureCard = (title: string, targetTitle: string) => {
    setFeatureCards((cards) => {
      const sourceIndex = cards.findIndex((card) => card.title === title);
      const targetIndex = cards.findIndex((card) => card.title === targetTitle);
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return cards;
      const reordered = [...cards];
      const [movedCard] = reordered.splice(sourceIndex, 1);
      reordered.splice(targetIndex, 0, movedCard);
      return reordered;
    });
  };

  const moveFeatureCard = (title: string, offset: -1 | 1) => {
    const index = featureCards.findIndex((card) => card.title === title);
    const target = featureCards[index + offset];
    if (target) reorderFeatureCard(title, target.title);
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!usn.trim() || !studentName.trim()) {
      setError("Please enter both your Student USN No and Student Name.");
      return;
    }

    setSubmitting(true);
    try {
      await loginStudentWithUsnAndName(usn, studentName);
      router.push("/dashboard");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to sign in. Verify your USN and Name or check Firebase Cloud Functions setup.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="campus-login-page min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-border/50 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <CampusMateLogo />
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link href="/register">
              <Button variant="ghost" size="sm" className="gap-1.5">
                <UserPlus className="h-4 w-4" />
                <span className="hidden sm:inline">Register</span>
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero + Student Login Section */}
      <main className="relative flex-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="campus-login-backdrop absolute inset-0"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          {!configured && (
            <div className="mb-10">
              <SetupBanner />
            </div>
          )}

          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Column: Platform Value & Real Capabilities */}
            <div className="lg:col-span-7 space-y-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold tracking-wider text-blue-700 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                Real-Time College Companion Platform
              </div>

              <div className="space-y-4 text-slate-900">
                <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]">
                  Your Campus.{" "}
                  <span className="text-blue-700">Your Schedule.</span>{" "}
                  Your Success.
                </h1>
                <p className="max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
                  CampusMate unifies your live class timetable, next-class countdown reminders,
                  assignment submissions, verified campus classroom finder, college events, and
                  attendance records synced from your college system, in one secure student portal.
                </p>
              </div>

              <p className="text-xs font-medium text-slate-500">
                Drag cards to rearrange, or use the arrow controls.
              </p>
              <div
                ref={featureGridRef}
                role="list"
                aria-label="CampusMate features"
                className="login-feature-grid grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                {featureCards.map((item, index) => (
                  <div
                    key={item.title}
                    role="listitem"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", item.title);
                      setDraggedFeatureTitle(item.title);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      const sourceTitle =
                        event.dataTransfer.getData("text/plain") || draggedFeatureTitle;
                      if (sourceTitle) reorderFeatureCard(sourceTitle, item.title);
                      setDraggedFeatureTitle(null);
                    }}
                    onDragEnd={() => setDraggedFeatureTitle(null)}
                    className={`login-feature-card rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg shadow-slate-900/5 transition-all hover:border-[#4f8ef7]/60 hover:bg-blue-50 ${
                      draggedFeatureTitle === item.title ? "scale-[0.98] opacity-50" : ""
                    }`}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <item.icon className="h-5 w-5 text-blue-600" />
                      <div className="flex items-center gap-1">
                        <GripVertical
                          aria-hidden="true"
                          className="h-4 w-4 text-slate-500"
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Move ${item.title} up`}
                          disabled={index === 0}
                          onClick={() => moveFeatureCard(item.title, -1)}
                          className="h-7 w-7 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Move ${item.title} down`}
                          disabled={index === featureCards.length - 1}
                          onClick={() => moveFeatureCard(item.title, 1)}
                          className="h-7 w-7 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-[#f7faff]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Student Login Card (STRICTLY ONLY USN NO & STUDENT NAME) */}
            <div ref={loginSectionRef} id="student-login" className="lg:col-span-5">
              <Card className="campus-login-card relative overflow-hidden border-primary/25">
                <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-blue-400 to-cyan-300" />
                <CardHeader className="space-y-2 pb-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-500/30">
                      <GraduationCap className="h-3.5 w-3.5" />
                      Student Portal
                    </span>
                    <Compass className="h-4 w-4 text-blue-600" />
                  </div>
                  <CardTitle className="text-2xl font-extrabold">Student Login</CardTitle>
                  <CardDescription>
                    Enter your official Student USN No and Student Name to access CampusMate.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                  {error && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-red-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleStudentLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="student-usn">Student USN No</Label>
                      <Input
                        ref={usnInputRef}
                        id="student-usn"
                        name="usn"
                        type="text"
                        placeholder="e.g. 1MS23CS045"
                        value={usn}
                        onChange={(e) => setUsn(e.target.value)}
                        autoComplete="username"
                        required
                        className="uppercase tracking-wider font-semibold"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="student-name">Student Name</Label>
                      <Input
                        id="student-name"
                        name="studentName"
                        type="text"
                        placeholder="Enter your full registered name"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        autoComplete="name"
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      size="lg"
                      className="w-full"
                      disabled={submitting || !configured}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Verifying with Firebase...
                        </>
                      ) : (
                        <>
                          Sign In as Student
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </form>

                  <div className="space-y-3 border-t border-border/60 pt-4 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>New student on CampusMate?</span>
                      <Link
                        href="/register"
                        className="font-semibold text-blue-700 hover:text-blue-800 transition-colors"
                      >
                        Create Student Account →
                      </Link>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground">
                      <Link
                        href="/forgot-password"
                        className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Forgot Password?
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      {/* Motion Cinematic Footer Component */}
      <CinematicFooter onFocusStudentLogin={handleFocusLogin} />
    </div>
  );
}
