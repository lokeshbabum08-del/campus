"use client";

import React from "react";
import { AlertTriangle, Terminal } from "lucide-react";
import { missingFirebaseKeys } from "@/lib/firebase/config";

interface SetupBannerProps {
  title?: string;
  description?: string;
  missingKeys?: string[];
}

export function SetupBanner({
  title = "Firebase Configuration Required",
  description = "CampusMate connects directly to real Firebase Authentication, Cloud Firestore, Storage, and Cloud Functions. No simulated or hardcoded data is used.",
  missingKeys = missingFirebaseKeys,
}: SetupBannerProps) {
  return (
    <div className="rounded-2xl border border-amber-500/35 bg-amber-950/25 p-5 text-sm text-amber-100 shadow-lg backdrop-blur-md">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        <div className="space-y-2">
          <h4 className="font-bold text-amber-200">{title}</h4>
          <p className="text-amber-100/85 leading-relaxed">{description}</p>
          {missingKeys.length > 0 && (
            <div className="mt-2 rounded-xl border border-amber-500/20 bg-black/30 p-3">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <Terminal className="h-3.5 w-3.5" />
                Missing or invalid Environment Variables (.env.local)
              </div>
              <ul className="grid grid-cols-1 gap-1 font-mono text-xs text-amber-200/90 sm:grid-cols-2">
                {missingKeys.map((key) => (
                  <li key={key}>{key}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
