/* =========================================================
   GET BIGGER — Offline-First Gym Tracker (Vanilla JS)
   Zero external dependencies | Internal storage in kg
   v2: 114 organized exercises, muscle chips, recently used
   ========================================================= */

(() => {
    "use strict";

    const STORAGE_KEYS = {
        WORKOUTS: "gb_workouts_v1",
        CUSTOM_EXERCISES: "gb_custom_exercises_v1",
        DAY_TYPES: "gb_day_types_v1",
        SETTINGS: "gb_settings_v1",
        DRAFT: "gb_active_draft_v1"
    };

    const KG_TO_LB = 2.2046226218;

    const DEFAULT_DAY_TYPES = [
        "Upper A",
        "Lower A",
        "Upper B",
        "Lower B",
        "Upper",
        "Lower",
        "Full Body",
        "Arms & Core"
    ];

    const MUSCLE_ORDER = [
        "Chest",
        "Back",
        "Shoulders",
        "Biceps",
        "Triceps",
        "Forearms",
        "Quads",
        "Hamstrings",
        "Glutes",
        "Calves",
        "Core"
    ];

    /* 114 Pre-Loaded Popular Gym Exercises (Organized by Split & Muscle) */
    const BUILTIN_EXERCISES = [
        // UPPER — CHEST (15)
        { id: "flat-barbell-bench-press", name: "Flat Barbell Bench Press", split: "Upper", muscle: "Chest", equipment: "Barbell" },
        { id: "incline-barbell-bench-press", name: "Incline Barbell Bench Press", split: "Upper", muscle: "Chest", equipment: "Barbell" },
        { id: "decline-barbell-bench-press", name: "Decline Barbell Bench Press", split: "Upper", muscle: "Chest", equipment: "Barbell" },
        { id: "flat-dumbbell-bench-press", name: "Flat Dumbbell Bench Press", split: "Upper", muscle: "Chest", equipment: "Dumbbell" },
        { id: "incline-dumbbell-press", name: "Incline Dumbbell Press", split: "Upper", muscle: "Chest", equipment: "Dumbbell" },
        { id: "decline-dumbbell-press", name: "Decline Dumbbell Press", split: "Upper", muscle: "Chest", equipment: "Dumbbell" },
        { id: "machine-chest-press", name: "Machine Chest Press", split: "Upper", muscle: "Chest", equipment: "Machine" },
        { id: "smith-flat-bench-press", name: "Smith Machine Flat Bench Press", split: "Upper", muscle: "Chest", equipment: "Smith Machine" },
        { id: "smith-incline-bench-press", name: "Smith Machine Incline Press", split: "Upper", muscle: "Chest", equipment: "Smith Machine" },
        { id: "weighted-dip", name: "Weighted Dip (Chest)", split: "Upper", muscle: "Chest", equipment: "Bodyweight" },
        { id: "cable-chest-fly", name: "Cable Chest Fly", split: "Upper", muscle: "Chest", equipment: "Cable" },
        { id: "low-to-high-cable-fly", name: "Low-to-High Cable Fly", split: "Upper", muscle: "Chest", equipment: "Cable" },
        { id: "pec-deck-fly", name: "Pec Deck Machine Fly", split: "Upper", muscle: "Chest", equipment: "Machine" },
        { id: "dumbbell-chest-fly", name: "Dumbbell Chest Fly", split: "Upper", muscle: "Chest", equipment: "Dumbbell" },
        { id: "push-up", name: "Push-Up", split: "Upper", muscle: "Chest", equipment: "Bodyweight" },

        // UPPER — BACK (18)
        { id: "barbell-row", name: "Barbell Row", split: "Upper", muscle: "Back", equipment: "Barbell" },
        { id: "pendlay-row", name: "Pendlay Row", split: "Upper", muscle: "Back", equipment: "Barbell" },
        { id: "t-bar-row", name: "T-Bar Row", split: "Upper", muscle: "Back", equipment: "Barbell" },
        { id: "meadows-row", name: "Meadows Row", split: "Upper", muscle: "Back", equipment: "Barbell" },
        { id: "single-arm-dumbbell-row", name: "Single-Arm Dumbbell Row", split: "Upper", muscle: "Back", equipment: "Dumbbell" },
        { id: "chest-supported-row", name: "Chest-Supported Machine Row", split: "Upper", muscle: "Back", equipment: "Machine" },
        { id: "seated-cable-row", name: "Seated Cable Row", split: "Upper", muscle: "Back", equipment: "Cable" },
        { id: "wide-grip-cable-row", name: "Wide-Grip Seated Cable Row", split: "Upper", muscle: "Back", equipment: "Cable" },
        { id: "lat-pulldown", name: "Lat Pulldown", split: "Upper", muscle: "Back", equipment: "Cable" },
        { id: "close-grip-lat-pulldown", name: "Close-Grip Lat Pulldown", split: "Upper", muscle: "Back", equipment: "Cable" },
        { id: "single-arm-lat-pulldown", name: "Single-Arm Lat Pulldown", split: "Upper", muscle: "Back", equipment: "Cable" },
        { id: "pull-up", name: "Pull-Up", split: "Upper", muscle: "Back", equipment: "Bodyweight" },
        { id: "chin-up", name: "Chin-Up", split: "Upper", muscle: "Back", equipment: "Bodyweight" },
        { id: "assisted-pull-up", name: "Assisted Pull-Up Machine", split: "Upper", muscle: "Back", equipment: "Machine" },
        { id: "straight-arm-cable-pulldown", name: "Straight-Arm Cable Pulldown", split: "Upper", muscle: "Back", equipment: "Cable" },
        { id: "dumbbell-pullover", name: "Dumbbell Pullover", split: "Upper", muscle: "Back", equipment: "Dumbbell" },
        { id: "barbell-shrug", name: "Barbell Shrug", split: "Upper", muscle: "Back", equipment: "Barbell" },
        { id: "dumbbell-shrug", name: "Dumbbell Shrug", split: "Upper", muscle: "Back", equipment: "Dumbbell" },

        // UPPER — SHOULDERS (14)
        { id: "overhead-press", name: "Overhead Press (Barbell)", split: "Upper", muscle: "Shoulders", equipment: "Barbell" },
        { id: "seated-dumbbell-shoulder-press", name: "Seated Dumbbell Shoulder Press", split: "Upper", muscle: "Shoulders", equipment: "Dumbbell" },
        { id: "machine-shoulder-press", name: "Machine Shoulder Press", split: "Upper", muscle: "Shoulders", equipment: "Machine" },
        { id: "smith-machine-shoulder-press", name: "Smith Machine Shoulder Press", split: "Upper", muscle: "Shoulders", equipment: "Smith Machine" },
        { id: "arnold-press", name: "Arnold Press", split: "Upper", muscle: "Shoulders", equipment: "Dumbbell" },
        { id: "lateral-raise", name: "Dumbbell Lateral Raise", split: "Upper", muscle: "Shoulders", equipment: "Dumbbell" },
        { id: "cable-lateral-raise", name: "Cable Lateral Raise", split: "Upper", muscle: "Shoulders", equipment: "Cable" },
        { id: "machine-lateral-raise", name: "Machine Lateral Raise", split: "Upper", muscle: "Shoulders", equipment: "Machine" },
        { id: "dumbbell-front-raise", name: "Dumbbell Front Raise", split: "Upper", muscle: "Shoulders", equipment: "Dumbbell" },
        { id: "upright-row", name: "Barbell / EZ-Bar Upright Row", split: "Upper", muscle: "Shoulders", equipment: "Barbell" },
        { id: "face-pull", name: "Face Pull", split: "Upper", muscle: "Shoulders", equipment: "Cable" },
        { id: "reverse-pec-deck", name: "Reverse Pec Deck (Rear Delt)", split: "Upper", muscle: "Shoulders", equipment: "Machine" },
        { id: "rear-delt-dumbbell-fly", name: "Rear Delt Dumbbell Fly", split: "Upper", muscle: "Shoulders", equipment: "Dumbbell" },
        { id: "cable-rear-delt-fly", name: "Cable Rear Delt Fly", split: "Upper", muscle: "Shoulders", equipment: "Cable" },

        // UPPER — BICEPS (11)
        { id: "barbell-curl", name: "Barbell Curl", split: "Upper", muscle: "Biceps", equipment: "Barbell" },
        { id: "ez-bar-curl", name: "EZ-Bar Curl", split: "Upper", muscle: "Biceps", equipment: "Barbell" },
        { id: "dumbbell-bicep-curl", name: "Standing Dumbbell Curl", split: "Upper", muscle: "Biceps", equipment: "Dumbbell" },
        { id: "incline-dumbbell-curl", name: "Incline Dumbbell Curl", split: "Upper", muscle: "Biceps", equipment: "Dumbbell" },
        { id: "hammer-curl", name: "Hammer Curl", split: "Upper", muscle: "Biceps", equipment: "Dumbbell" },
        { id: "preacher-curl", name: "Preacher Curl", split: "Upper", muscle: "Biceps", equipment: "Machine" },
        { id: "cable-bicep-curl", name: "Cable Bicep Curl", split: "Upper", muscle: "Biceps", equipment: "Cable" },
        { id: "bayesian-cable-curl", name: "Bayesian Cable Curl", split: "Upper", muscle: "Biceps", equipment: "Cable" },
        { id: "spider-curl", name: "Spider Curl", split: "Upper", muscle: "Biceps", equipment: "Dumbbell" },
        { id: "concentration-curl", name: "Concentration Curl", split: "Upper", muscle: "Biceps", equipment: "Dumbbell" },
        { id: "reverse-ez-bar-curl", name: "Reverse EZ-Bar Curl", split: "Upper", muscle: "Biceps", equipment: "Barbell" },

        // UPPER — TRICEPS (11)
        { id: "tricep-rope-pushdown", name: "Tricep Rope Pushdown", split: "Upper", muscle: "Triceps", equipment: "Cable" },
        { id: "tricep-bar-pushdown", name: "Tricep Straight-Bar Pushdown", split: "Upper", muscle: "Triceps", equipment: "Cable" },
        { id: "single-arm-cable-pushdown", name: "Single-Arm Cable Pushdown", split: "Upper", muscle: "Triceps", equipment: "Cable" },
        { id: "overhead-cable-tricep-ext", name: "Overhead Cable Tricep Extension", split: "Upper", muscle: "Triceps", equipment: "Cable" },
        { id: "dumbbell-overhead-tricep-ext", name: "Dumbbell Overhead Tricep Extension", split: "Upper", muscle: "Triceps", equipment: "Dumbbell" },
        { id: "ez-bar-skullcrusher", name: "EZ-Bar Skullcrusher", split: "Upper", muscle: "Triceps", equipment: "Barbell" },
        { id: "close-grip-bench-press", name: "Close-Grip Bench Press", split: "Upper", muscle: "Triceps", equipment: "Barbell" },
        { id: "jm-press", name: "JM Press", split: "Upper", muscle: "Triceps", equipment: "Barbell" },
        { id: "dip-machine", name: "Seated Tricep Dip Machine", split: "Upper", muscle: "Triceps", equipment: "Machine" },
        { id: "bench-dip", name: "Bench Dip", split: "Upper", muscle: "Triceps", equipment: "Bodyweight" },
        { id: "cable-tricep-kickback", name: "Cable Tricep Kickback", split: "Upper", muscle: "Triceps", equipment: "Cable" },

        // UPPER — FOREARMS (3)
        { id: "wrist-curl", name: "Barbell Wrist Curl", split: "Upper", muscle: "Forearms", equipment: "Barbell" },
        { id: "reverse-wrist-curl", name: "Reverse Wrist Curl", split: "Upper", muscle: "Forearms", equipment: "Barbell" },
        { id: "farmers-walk", name: "Dumbbell Farmer's Walk", split: "Upper", muscle: "Forearms", equipment: "Dumbbell" },

        // LOWER — QUADS (13)
        { id: "barbell-squat", name: "Barbell Back Squat", split: "Lower", muscle: "Quads", equipment: "Barbell" },
        { id: "front-squat", name: "Front Squat", split: "Lower", muscle: "Quads", equipment: "Barbell" },
        { id: "hack-squat", name: "Hack Squat", split: "Lower", muscle: "Quads", equipment: "Machine" },
        { id: "pendulum-squat", name: "Pendulum Squat", split: "Lower", muscle: "Quads", equipment: "Machine" },
        { id: "v-squat", name: "V-Squat Machine", split: "Lower", muscle: "Quads", equipment: "Machine" },
        { id: "belt-squat", name: "Belt Squat", split: "Lower", muscle: "Quads", equipment: "Machine" },
        { id: "leg-press", name: "Leg Press", split: "Lower", muscle: "Quads", equipment: "Machine" },
        { id: "smith-machine-squat", name: "Smith Machine Squat", split: "Lower", muscle: "Quads", equipment: "Smith Machine" },
        { id: "bulgarian-split-squat", name: "Bulgarian Split Squat", split: "Lower", muscle: "Quads", equipment: "Dumbbell" },
        { id: "dumbbell-walking-lunge", name: "Dumbbell Walking Lunge", split: "Lower", muscle: "Quads", equipment: "Dumbbell" },
        { id: "reverse-lunge", name: "Dumbbell Reverse Lunge", split: "Lower", muscle: "Quads", equipment: "Dumbbell" },
        { id: "goblet-squat", name: "Goblet Squat", split: "Lower", muscle: "Quads", equipment: "Dumbbell" },
        { id: "leg-extension", name: "Leg Extension", split: "Lower", muscle: "Quads", equipment: "Machine" },

        // LOWER — HAMSTRINGS (8)
        { id: "conventional-deadlift", name: "Conventional Deadlift", split: "Lower", muscle: "Hamstrings", equipment: "Barbell" },
        { id: "sumo-deadlift", name: "Sumo Deadlift", split: "Lower", muscle: "Hamstrings", equipment: "Barbell" },
        { id: "romanian-deadlift", name: "Romanian Deadlift (Barbell)", split: "Lower", muscle: "Hamstrings", equipment: "Barbell" },
        { id: "stiff-leg-deadlift", name: "Stiff-Legged Deadlift", split: "Lower", muscle: "Hamstrings", equipment: "Barbell" },
        { id: "dumbbell-romanian-deadlift", name: "Dumbbell Romanian Deadlift", split: "Lower", muscle: "Hamstrings", equipment: "Dumbbell" },
        { id: "seated-leg-curl", name: "Seated Leg Curl", split: "Lower", muscle: "Hamstrings", equipment: "Machine" },
        { id: "lying-leg-curl", name: "Lying Leg Curl", split: "Lower", muscle: "Hamstrings", equipment: "Machine" },
        { id: "nordic-hamstring-curl", name: "Nordic Hamstring Curl", split: "Lower", muscle: "Hamstrings", equipment: "Bodyweight" },

        // LOWER — GLUTES (9)
        { id: "hip-thrust", name: "Barbell Hip Thrust", split: "Lower", muscle: "Glutes", equipment: "Barbell" },
        { id: "machine-hip-thrust", name: "Hip Thrust Machine", split: "Lower", muscle: "Glutes", equipment: "Machine" },
        { id: "glute-bridge", name: "Barbell Glute Bridge", split: "Lower", muscle: "Glutes", equipment: "Barbell" },
        { id: "back-extension", name: "45-Degree Back Extension", split: "Lower", muscle: "Glutes", equipment: "Bodyweight" },
        { id: "cable-pull-through", name: "Cable Pull-Through", split: "Lower", muscle: "Glutes", equipment: "Cable" },
        { id: "cable-glute-kickback", name: "Cable Glute Kickback", split: "Lower", muscle: "Glutes", equipment: "Cable" },
        { id: "hip-adduction-machine", name: "Hip Adduction Machine", split: "Lower", muscle: "Glutes", equipment: "Machine" },
        { id: "hip-abduction-machine", name: "Hip Abduction Machine", split: "Lower", muscle: "Glutes", equipment: "Machine" },
        { id: "step-up", name: "Dumbbell Step-Up", split: "Lower", muscle: "Glutes", equipment: "Dumbbell" },

        // LOWER — CALVES (5)
        { id: "standing-calf-raise", name: "Standing Calf Raise", split: "Lower", muscle: "Calves", equipment: "Machine" },
        { id: "seated-calf-raise", name: "Seated Calf Raise", split: "Lower", muscle: "Calves", equipment: "Machine" },
        { id: "leg-press-calf-raise", name: "Leg Press Calf Raise", split: "Lower", muscle: "Calves", equipment: "Machine" },
        { id: "smith-machine-calf-raise", name: "Smith Machine Calf Raise", split: "Lower", muscle: "Calves", equipment: "Smith Machine" },
        { id: "single-leg-dumbbell-calf-raise", name: "Single-Leg Dumbbell Calf Raise", split: "Lower", muscle: "Calves", equipment: "Dumbbell" },

        // LOWER / CORE (7)
        { id: "hanging-leg-raise", name: "Hanging Leg Raise", split: "Lower", muscle: "Core", equipment: "Bodyweight" },
        { id: "captains-chair-leg-raise", name: "Captain's Chair Leg Raise", split: "Lower", muscle: "Core", equipment: "Bodyweight" },
        { id: "cable-crunch", name: "Cable Crunch", split: "Lower", muscle: "Core", equipment: "Cable" },
        { id: "machine-ab-crunch", name: "Ab Crunch Machine", split: "Lower", muscle: "Core", equipment: "Machine" },
        { id: "ab-wheel-rollout", name: "Ab Wheel Rollout", split: "Lower", muscle: "Core", equipment: "Bodyweight" },
        { id: "decline-weighted-crunch", name: "Decline Weighted Crunch", split: "Lower", muscle: "Core", equipment: "Bodyweight" },
        { id: "pallof-press", name: "Cable Pallof Press", split: "Lower", muscle: "Core", equipment: "Cable" }
    ];

    /* ==================== APPLICATION STATE ==================== */
    const state = {
        workouts: [],
        customExercises: [],
        dayTypes: [...DEFAULT_DAY_TYPES],
        settings: {
            unit: "kg",
            haptics: true,
            keepScreenOn: false
        },
        draft: {
            editingWorkoutId: null,
            date: getTodayISO(),
            dayType: "Upper A",
            notes: "",
            exercises: []
        },
        activeTab: "log",
        pickerSplit: "Upper",
        pickerMuscle: "ALL",
        pickerSearch: "",
        chartMetric: "weight",
        selectedProgressExerciseId: "",
        deferredInstallPrompt: null,
        wakeLockSentinel: null,
        timer: {
            intervalId: null,
            endTime: 0,
            durationSec: 90,
            remainingSec: 90,
            running: false
        }
    };

    /* ==================== UTILITY HELPERS ==================== */
    function getTodayISO() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, "0");
        const d = String(now.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    function escapeHtml(str) {
        return String(str == null ? "" : str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function round2(n) {
        return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
    }

    function formatNum(n) {
        const val = round2(n);
        if (Number.isInteger(val)) return String(val);
        return String(val);
    }

    function kgToDisplay(kg) {
        const num = Number(kg) || 0;
        return state.settings.unit === "lb" ? round2(num * KG_TO_LB) : round2(num);
    }

    function displayToKg(val) {
        const num = Number(val) || 0;
        return state.settings.unit === "lb" ? round2(num / KG_TO_LB) : round2(num);
    }

    function formatWeight(kg) {
        return `${formatNum(kgToDisplay(kg))} ${state.settings.unit}`;
    }

    function formatSignedWeight(deltaKg) {
        const disp = kgToDisplay(Math.abs(deltaKg));
        const sign = deltaKg >= 0 ? "+" : "-";
        return `${sign}${formatNum(disp)} ${state.settings.unit}`;
    }

    function formatVolume(volKg) {
        const disp = Math.round(kgToDisplay(volKg));
        return `${disp.toLocaleString()} ${state.settings.unit}`;
    }

    function getStepSizeDisplay() {
        return state.settings.unit === "lb" ? 5 : 2.5;
    }

    function getAllExercises() {
        return [...BUILTIN_EXERCISES, ...state.customExercises];
    }

    function getExerciseById(id) {
        return getAllExercises().find((e) => e.id === id) || null;
    }

    function slugify(text) {
        return text
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || `ex-${Date.now()}`;
    }

    function triggerHaptic(pattern = 25) {
        if (!state.settings.haptics) return;
        if (document.visibilityState !== "visible") return;
        if (typeof navigator.vibrate === "function") {
            try {
                navigator.vibrate(pattern);
            } catch (_) {
                // Ignore browser vibration restrictions
            }
        }
    }

    let toastTimeout = null;
    function showToast(msg) {
        const el = document.getElementById("toast");
        el.textContent = msg;
        el.classList.remove("hidden");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            el.classList.add("hidden");
        }, 2600);
    }

    /* ==================== PERSISTENCE ==================== */
    function loadFromStorage() {
        try {
            const w = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORKOUTS) || "[]");
            if (Array.isArray(w)) state.workouts = w;
        } catch (_) {
            state.workouts = [];
        }

        try {
            const ce = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_EXERCISES) || "[]");
            if (Array.isArray(ce)) state.customExercises = ce;
        } catch (_) {
            state.customExercises = [];
        }

        try {
            const dt = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAY_TYPES) || "null");
            if (Array.isArray(dt) && dt.length > 0) state.dayTypes = dt;
        } catch (_) {
            state.dayTypes = [...DEFAULT_DAY_TYPES];
        }

        try {
            const st = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || "null");
            if (st && typeof st === "object") {
                state.settings.unit = st.unit === "lb" ? "lb" : "kg";
                state.settings.haptics = st.haptics !== false;
                state.settings.keepScreenOn = Boolean(st.keepScreenOn);
            }
        } catch (_) {
            // Keep defaults
        }

        try {
            const dr = JSON.parse(localStorage.getItem(STORAGE_KEYS.DRAFT) || "null");
            if (dr && typeof dr === "object" && Array.isArray(dr.exercises)) {
                state.draft = {
                    editingWorkoutId: dr.editingWorkoutId || null,
                    date: dr.date || getTodayISO(),
                    dayType: dr.dayType || state.dayTypes[0] || "Upper A",
                    notes: dr.notes || "",
                    exercises: dr.exercises
                };
            }
        } catch (_) {
            // Keep fresh draft
        }

        recomputeAllWorkouts();
    }

    function saveWorkouts() {
        localStorage.setItem(STORAGE_KEYS.WORKOUTS, JSON.stringify(state.workouts));
        updateStorageReadout();
    }

    function saveCustomExercises() {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(state.customExercises));
        updateStorageReadout();
    }

    function saveDayTypes() {
        localStorage.setItem(STORAGE_KEYS.DAY_TYPES, JSON.stringify(state.dayTypes));
        updateStorageReadout();
    }

    function saveSettings() {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
        updateStorageReadout();
    }

    function saveDraft() {
        localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(state.draft));
    }

    function calculateStorageKB() {
        let totalBytes = 0;
        Object.values(STORAGE_KEYS).forEach((k) => {
            const val = localStorage.getItem(k);
            if (val) totalBytes += (k.length + val.length) * 2;
        });
        return (totalBytes / 1024).toFixed(1);
    }

    function updateStorageReadout() {
        const el = document.getElementById("storageUsedDisplay");
        if (el) el.textContent = `${calculateStorageKB()} KB used`;
    }

    /* ==================== STRENGTH MATH & ALERTS ENGINE ==================== */

    function computeExerciseMetrics(sets) {
        const validSets = (sets || []).filter((s) => s.completed && Number(s.reps) > 0 && Number(s.weightKg) >= 0);
        let topWeightKg = 0;
        let topWeightBestReps = 0;
        let bestE1rmKg = 0;
        let volumeKg = 0;
        let totalReps = 0;

        validSets.forEach((s) => {
            const w = Number(s.weightKg) || 0;
            const r = Number(s.reps) || 0;
            volumeKg += w * r;
            totalReps += r;

            if (w > topWeightKg) {
                topWeightKg = w;
                topWeightBestReps = r;
            } else if (w === topWeightKg && r > topWeightBestReps) {
                topWeightBestReps = r;
            }

            // Epley formula: weight * (1 + reps / 30)
            const e1rm = w > 0 ? (r === 1 ? w : w * (1 + r / 30)) : 0;
            if (e1rm > bestE1rmKg) bestE1rmKg = e1rm;
        });

        return {
            completedCount: validSets.length,
            topWeightKg: round2(topWeightKg),
            topWeightBestReps,
            bestE1rmKg: round2(bestE1rmKg),
            volumeKg: round2(volumeKg),
            totalReps
        };
    }

    function sortWorkoutsChronologically(list) {
        return [...list].sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return (a.createdAt || 0) - (b.createdAt || 0);
        });
    }

    function evaluateAgainstHistory(currMetrics, priorEntries) {
        if (currMetrics.completedCount === 0) {
            return { status: "pending", statusDetail: "Complete sets to evaluate", isPR: false };
        }

        if (!priorEntries || priorEntries.length === 0) {
            return { status: "baseline", statusDetail: "First logged session", isPR: false };
        }

        const prev = priorEntries[priorEntries.length - 1];
        const EPS = 0.01;

        let maxPriorWeight = 0;
        let maxPriorE1rm = 0;
        priorEntries.forEach((p) => {
            if (p.topWeightKg > maxPriorWeight) maxPriorWeight = p.topWeightKg;
            if (p.bestE1rmKg > maxPriorE1rm) maxPriorE1rm = p.bestE1rmKg;
        });

        const isPR =
            (currMetrics.topWeightKg > maxPriorWeight + EPS) ||
            (currMetrics.bestE1rmKg > maxPriorE1rm + EPS);

        const beatWeight = currMetrics.topWeightKg > prev.topWeightKg + EPS;
        const sameWeightMoreReps =
            Math.abs(currMetrics.topWeightKg - prev.topWeightKg) <= EPS &&
            currMetrics.topWeightBestReps > prev.topWeightBestReps;
        const beatVolume = currMetrics.volumeKg > prev.volumeKg + EPS;
        const beatE1rm = currMetrics.bestE1rmKg > prev.bestE1rmKg + EPS;
        const bodyweightMoreReps =
            currMetrics.topWeightKg === 0 &&
            prev.topWeightKg === 0 &&
            currMetrics.totalReps > prev.totalReps;

        if (beatWeight || sameWeightMoreReps || beatVolume || beatE1rm || bodyweightMoreReps) {
            let detail = "";
            if (beatWeight) {
                detail = `${formatSignedWeight(currMetrics.topWeightKg - prev.topWeightKg)} top weight vs last`;
            } else if (sameWeightMoreReps) {
                detail = `+${currMetrics.topWeightBestReps - prev.topWeightBestReps} reps at ${formatWeight(currMetrics.topWeightKg)}`;
            } else if (beatE1rm) {
                detail = `${formatSignedWeight(currMetrics.bestE1rmKg - prev.bestE1rmKg)} Est. 1RM vs last`;
            } else if (beatVolume) {
                detail = `${formatSignedWeight(currMetrics.volumeKg - prev.volumeKg)} volume vs last`;
            } else {
                detail = `+${currMetrics.totalReps - prev.totalReps} total reps vs last`;
            }
            return { status: "improved", statusDetail: detail, isPR };
        }

        const exactMatch =
            Math.abs(currMetrics.topWeightKg - prev.topWeightKg) <= EPS &&
            currMetrics.topWeightBestReps === prev.topWeightBestReps &&
            Math.abs(currMetrics.volumeKg - prev.volumeKg) <= EPS &&
            currMetrics.totalReps === prev.totalReps;

        if (exactMatch) {
            let stuckStreak = 1;
            for (let i = priorEntries.length - 1; i >= 0; i--) {
                if (priorEntries[i].status === "matched" || priorEntries[i].status === "plateau" || priorEntries[i].status === "dropped") {
                    stuckStreak++;
                } else {
                    break;
                }
            }
            if (stuckStreak >= 2) {
                return {
                    status: "plateau",
                    statusDetail: `Plateau: stuck ${stuckStreak} sessions at ${formatWeight(currMetrics.topWeightKg)} × ${currMetrics.topWeightBestReps}`,
                    isPR: false
                };
            }
            return {
                status: "matched",
                statusDetail: `Matched last session (${formatWeight(prev.topWeightKg)} × ${prev.topWeightBestReps})`,
                isPR: false
            };
        }

        let dropDetail = "";
        if (currMetrics.topWeightKg < prev.topWeightKg - EPS) {
            dropDetail = `${formatSignedWeight(currMetrics.topWeightKg - prev.topWeightKg)} top weight vs last (${formatWeight(prev.topWeightKg)})`;
        } else if (currMetrics.topWeightBestReps < prev.topWeightBestReps) {
            dropDetail = `${currMetrics.topWeightBestReps - prev.topWeightBestReps} reps at ${formatWeight(currMetrics.topWeightKg)} vs last`;
        } else if (currMetrics.volumeKg < prev.volumeKg - EPS) {
            dropDetail = `${formatSignedWeight(currMetrics.volumeKg - prev.volumeKg)} volume vs last`;
        } else {
            dropDetail = `${currMetrics.totalReps - prev.totalReps} total reps vs last`;
        }

        return {
            status: "dropped",
            statusDetail: dropDetail,
            isPR: false
        };
    }

    function recomputeAllWorkouts() {
        const ordered = sortWorkoutsChronologically(state.workouts);
        const historyByEx = new Map();

        ordered.forEach((workout) => {
            let workoutTotalVol = 0;

            (workout.exercises || []).forEach((ex) => {
                const metrics = computeExerciseMetrics(ex.sets);
                const prior = historyByEx.get(ex.exerciseId) || [];
                const evalResult = evaluateAgainstHistory(metrics, prior);

                ex.topWeightKg = metrics.topWeightKg;
                ex.topWeightBestReps = metrics.topWeightBestReps;
                ex.bestE1rmKg = metrics.bestE1rmKg;
                ex.volumeKg = metrics.volumeKg;
                ex.totalReps = metrics.totalReps;
                ex.status = evalResult.status;
                ex.statusDetail = evalResult.statusDetail;
                ex.isPR = evalResult.isPR;

                workoutTotalVol += metrics.volumeKg;

                if (metrics.completedCount > 0) {
                    prior.push({
                        date: workout.date,
                        dayType: workout.dayType,
                        workoutId: workout.id,
                        sets: ex.sets,
                        ...metrics,
                        status: evalResult.status,
                        statusDetail: evalResult.statusDetail,
                        isPR: evalResult.isPR
                    });
                    historyByEx.set(ex.exerciseId, prior);
                }
            });

            workout.totalVolumeKg = round2(workoutTotalVol);
        });

        state.workouts = ordered.reverse();
    }

    function getPriorEntriesForDraft(exerciseId) {
        const ordered = sortWorkoutsChronologically(state.workouts);
        const list = [];
        for (const w of ordered) {
            if (state.draft.editingWorkoutId && w.id === state.draft.editingWorkoutId) continue;
            if (w.date > state.draft.date) continue;
            const found = (w.exercises || []).find((e) => e.exerciseId === exerciseId);
            if (found) {
                const metrics = computeExerciseMetrics(found.sets);
                if (metrics.completedCount > 0) {
                    list.push({
                        date: w.date,
                        dayType: w.dayType,
                        sets: found.sets,
                        ...metrics,
                        status: found.status
                    });
                }
            }
        }
        return list;
    }

    function getMostRecentLoggedExercise(exerciseId) {
        const prior = getPriorEntriesForDraft(exerciseId);
        return prior.length > 0 ? prior[prior.length - 1] : null;
    }

    /* ==================== WAKE LOCK & REST TIMER ==================== */

    async function setWakeLock(enable) {
        const pillBtn = document.getElementById("wakeLockBtn");
        const pillLabel = document.getElementById("wakeLockLabel");
        const settingsToggle = document.getElementById("wakeLockSettingsToggle");

        if (!("wakeLock" in navigator)) {
            state.settings.keepScreenOn = false;
            pillBtn.classList.remove("active");
            pillBtn.setAttribute("aria-pressed", "false");
            settingsToggle.checked = false;
            if (enable) showToast("Wake Lock requires HTTPS on Chrome/Samsung Internet.");
            return;
        }

        if (enable) {
            try {
                state.wakeLockSentinel = await navigator.wakeLock.request("screen");
                state.settings.keepScreenOn = true;
                pillBtn.classList.add("active");
                pillBtn.setAttribute("aria-pressed", "true");
                pillLabel.textContent = "Awake ON";
                settingsToggle.checked = true;

                state.wakeLockSentinel.addEventListener("release", () => {
                    if (!state.settings.keepScreenOn) {
                        pillBtn.classList.remove("active");
                        pillBtn.setAttribute("aria-pressed", "false");
                        pillLabel.textContent = "Awake";
                    }
                });
            } catch (_) {
                state.settings.keepScreenOn = false;
                pillBtn.classList.remove("active");
                pillBtn.setAttribute("aria-pressed", "false");
                pillLabel.textContent = "Awake";
                settingsToggle.checked = false;
                showToast("Could not enable Wake Lock (needs HTTPS & active screen).");
            }
        } else {
            state.settings.keepScreenOn = false;
            if (state.wakeLockSentinel) {
                try {
                    await state.wakeLockSentinel.release();
                } catch (_) { }
                state.wakeLockSentinel = null;
            }
            pillBtn.classList.remove("active");
            pillBtn.setAttribute("aria-pressed", "false");
            pillLabel.textContent = "Awake";
            settingsToggle.checked = false;
        }
        saveSettings();
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && state.settings.keepScreenOn) {
            setWakeLock(true);
        }
    });

    function formatTimer(sec) {
        const s = Math.max(0, Math.ceil(sec));
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
    }

    function updateTimerUI() {
        const display = document.getElementById("timerDisplay");
        const headerText = document.getElementById("timerHeaderText");
        const toggleBtn = document.getElementById("timerToggleBtn");

        display.textContent = formatTimer(state.timer.remainingSec);
        if (state.timer.running) {
            headerText.textContent = formatTimer(state.timer.remainingSec);
            toggleBtn.classList.add("running");
        } else {
            headerText.textContent = "Rest";
            toggleBtn.classList.remove("running");
        }
    }

    function startRestTimer(seconds) {
        clearInterval(state.timer.intervalId);
        state.timer.durationSec = seconds;
        state.timer.remainingSec = seconds;
        state.timer.endTime = Date.now() + seconds * 1000;
        state.timer.running = true;

        document.getElementById("restTimerBar").classList.remove("hidden");
        document.getElementById("timerToggleBtn").setAttribute("aria-expanded", "true");
        updateTimerUI();

        state.timer.intervalId = setInterval(() => {
            const left = (state.timer.endTime - Date.now()) / 1000;
            if (left <= 0) {
                clearInterval(state.timer.intervalId);
                state.timer.running = false;
                state.timer.remainingSec = 0;
                updateTimerUI();
                triggerHaptic([120, 70, 120]);
                showToast("Rest finished — next set!");
            } else {
                state.timer.remainingSec = left;
                updateTimerUI();
            }
        }, 250);
    }

    function stopRestTimer() {
        clearInterval(state.timer.intervalId);
        state.timer.running = false;
        state.timer.remainingSec = state.timer.durationSec;
        updateTimerUI();
    }

    /* ==================== TAB NAVIGATION ==================== */

    function switchTab(tabName) {
        state.activeTab = tabName;
        document.querySelectorAll(".tab-view").forEach((view) => {
            view.classList.toggle("active", view.id === `view-${tabName}`);
        });
        document.querySelectorAll(".nav-btn").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.tab === tabName);
        });

        const subtitles = {
            log: "Upper / Lower Tracker",
            history: "Past Workouts",
            progress: "Strength & Alerts",
            settings: "Preferences & Backups"
        };
        document.getElementById("headerSubtitle").textContent = subtitles[tabName] || "Get Bigger";

        if (tabName === "history") renderHistory();
        if (tabName === "progress") renderProgress();
        if (tabName === "settings") renderSettings();
    }

    /* ==================== LOG TAB RENDERING ==================== */

    function populateDayTypeSelects() {
        const logSel = document.getElementById("workoutDayType");
        const histSel = document.getElementById("historyDayFilter");

        if (!state.dayTypes.includes(state.draft.dayType)) {
            state.draft.dayType = state.dayTypes[0] || "Upper A";
        }

        logSel.innerHTML = state.dayTypes
            .map((dt) => `<option value="${escapeHtml(dt)}">${escapeHtml(dt)}</option>`)
            .join("");
        logSel.value = state.draft.dayType;

        const currentHistFilter = histSel.value || "ALL";
        histSel.innerHTML =
            `<option value="ALL">All Day Types</option>` +
            state.dayTypes
                .map((dt) => `<option value="${escapeHtml(dt)}">${escapeHtml(dt)}</option>`)
                .join("");
        histSel.value = state.dayTypes.includes(currentHistFilter) ? currentHistFilter : "ALL";
    }

    function updateLiveSummaryStrip() {
        let doneSets = 0;
        let totalVolKg = 0;
        state.draft.exercises.forEach((ex) => {
            const m = computeExerciseMetrics(ex.sets);
            doneSets += m.completedCount;
            totalVolKg += m.volumeKg;
        });
        document.getElementById("liveExCount").textContent = String(state.draft.exercises.length);
        document.getElementById("liveSetCount").textContent = String(doneSets);
        document.getElementById("liveVolumeDisplay").textContent = formatVolume(totalVolKg);
    }

    function renderStatusBadgeHtml(status, detail, isPR) {
        let html = "";
        if (status === "improved") {
            html += `<span class="badge badge-green">↑ Improved · ${escapeHtml(detail)}</span>`;
        } else if (status === "matched") {
            html += `<span class="badge badge-yellow">= Matched · ${escapeHtml(detail)}</span>`;
        } else if (status === "plateau") {
            html += `<span class="badge badge-red">↓ Plateau Alert · ${escapeHtml(detail)}</span>`;
        } else if (status === "dropped") {
            html += `<span class="badge badge-red">↓ Did Not Improve · ${escapeHtml(detail)}</span>`;
        } else if (status === "baseline") {
            html += `<span class="badge badge-blue">Baseline · First Session</span>`;
        }
        if (isPR) {
            html += `<span class="badge badge-green">★ PR</span>`;
        }
        return html;
    }

    function renderLogView() {
        populateDayTypeSelects();
        document.getElementById("workoutDate").value = state.draft.date;
        document.getElementById("workoutNotes").value = state.draft.notes;

        const editBanner = document.getElementById("editModeBanner");
        const saveBtn = document.getElementById("saveWorkoutBtn");
        if (state.draft.editingWorkoutId) {
            editBanner.classList.remove("hidden");
            saveBtn.textContent = "Update Saved Workout";
        } else {
            editBanner.classList.add("hidden");
            saveBtn.textContent = "Finish & Save Workout";
        }

        const container = document.getElementById("activeExercisesList");
        const emptyState = document.getElementById("logEmptyState");

        if (state.draft.exercises.length === 0) {
            container.innerHTML = "";
            emptyState.classList.remove("hidden");
            updateLiveSummaryStrip();
            return;
        }

        emptyState.classList.add("hidden");
        const unit = state.settings.unit;
        const stepLabel = getStepSizeDisplay();

        container.innerHTML = state.draft.exercises
            .map((ex, exIdx) => {
                const prior = getPriorEntriesForDraft(ex.exerciseId);
                const last = prior.length > 0 ? prior[prior.length - 1] : null;
                const metrics = computeExerciseMetrics(ex.sets);
                const evalRes = evaluateAgainstHistory(metrics, prior);

                const lastSummary = last
                    ? last.sets
                        .filter((s) => s.completed)
                        .map((s) => `${formatNum(kgToDisplay(s.weightKg))}×${s.reps}`)
                        .join(", ")
                    : "";

                const lastBarHtml = last
                    ? `<div class="last-time-bar">
              <div class="last-time-text">
                Last (${escapeHtml(last.date)} · ${escapeHtml(last.dayType)}): <strong>${escapeHtml(lastSummary)} ${unit}</strong>
              </div>
              <button type="button" class="btn-mini btn-mini-primary" data-action="copy-last" data-ex-idx="${exIdx}">Copy Last</button>
            </div>`
                    : `<div class="last-time-bar">
              <div class="last-time-text">No previous log yet for this exercise.</div>
            </div>`;

                const setsHtml = ex.sets
                    .map((set, setIdx) => {
                        const dispW = set.weightKg === "" || set.weightKg == null ? "" : formatNum(kgToDisplay(set.weightKg));
                        const dispR = set.reps === "" || set.reps == null ? "" : String(set.reps);
                        return `
              <div class="set-row ${set.completed ? "completed" : ""}">
                <span class="set-num">${setIdx + 1}</span>
                <div class="weight-stepper">
                  <button type="button" class="step-btn" data-action="step-weight" data-delta="-1" data-ex-idx="${exIdx}" data-set-idx="${setIdx}">-${stepLabel}</button>
                  <input type="text" inputmode="decimal" class="num-input" data-field="weight" data-ex-idx="${exIdx}" data-set-idx="${setIdx}" value="${escapeHtml(dispW)}" placeholder="0" aria-label="Weight in ${unit}">
                  <button type="button" class="step-btn" data-action="step-weight" data-delta="1" data-ex-idx="${exIdx}" data-set-idx="${setIdx}">+${stepLabel}</button>
                </div>
                <input type="text" inputmode="numeric" class="num-input" data-field="reps" data-ex-idx="${exIdx}" data-set-idx="${setIdx}" value="${escapeHtml(dispR)}" placeholder="0" aria-label="Reps">
                <button type="button" class="check-set-btn ${set.completed ? "checked" : ""}" data-action="toggle-set" data-ex-idx="${exIdx}" data-set-idx="${setIdx}" aria-label="Complete set">✓</button>
                <button type="button" class="del-set-btn" data-action="delete-set" data-ex-idx="${exIdx}" data-set-idx="${setIdx}" aria-label="Delete set">×</button>
              </div>
            `;
                    })
                    .join("");

                return `
          <article class="exercise-card" data-ex-idx="${exIdx}">
            <div class="ex-card-header">
              <div>
                <h3 class="ex-title">${escapeHtml(ex.name)}</h3>
                <div class="ex-meta">${escapeHtml(ex.split)} · ${escapeHtml(ex.muscle)} · ${escapeHtml(ex.equipment || "Gym")}</div>
              </div>
              <button type="button" class="btn-mini btn-mini-danger" data-action="remove-exercise" data-ex-idx="${exIdx}">Remove</button>
            </div>

            <div class="ex-badges">${renderStatusBadgeHtml(evalRes.status, evalRes.statusDetail, evalRes.isPR)}</div>

            ${lastBarHtml}

            <div class="sets-header">
              <span>#</span>
              <span>Weight (${unit})</span>
              <span>Reps</span>
              <span>Done</span>
              <span></span>
            </div>

            <div class="sets-list">${setsHtml}</div>

            <div class="ex-card-footer">
              <div class="ex-footer-btns">
                <button type="button" class="btn-mini" data-action="add-set" data-ex-idx="${exIdx}">+ Set</button>
                <button type="button" class="btn-mini" data-action="dup-set" data-ex-idx="${exIdx}">Duplicate Last</button>
              </div>
              <div class="ex-live-metrics">
                Est. 1RM: <strong>${metrics.bestE1rmKg > 0 ? formatWeight(metrics.bestE1rmKg) : "-"}</strong> · Vol: <strong>${formatVolume(metrics.volumeKg)}</strong>
              </div>
            </div>
          </article>
        `;
            })
            .join("");

        updateLiveSummaryStrip();
    }

    /* ==================== ORGANIZED EXERCISE PICKER MODAL ==================== */

    function inferDefaultPickerSplit(dayType) {
        const lower = String(dayType || "").toLowerCase();
        if (lower.includes("upper") || lower.includes("arms")) return "Upper";
        if (lower.includes("lower") || lower.includes("leg")) return "Lower";
        return "All";
    }

    function sortMuscles(muscleList) {
        return [...muscleList].sort((a, b) => {
            const ia = MUSCLE_ORDER.indexOf(a);
            const ib = MUSCLE_ORDER.indexOf(b);
            if (ia !== -1 && ib !== -1) return ia - ib;
            if (ia !== -1) return -1;
            if (ib !== -1) return 1;
            return a.localeCompare(b);
        });
    }

    function renderPickerMuscleChips() {
        const chipsEl = document.getElementById("pickerMuscleChips");
        const splitFiltered = getAllExercises().filter(
            (ex) => state.pickerSplit === "All" || ex.split === state.pickerSplit
        );

        const muscles = sortMuscles(Array.from(new Set(splitFiltered.map((e) => e.muscle))));

        if (state.pickerMuscle !== "ALL" && !muscles.includes(state.pickerMuscle)) {
            state.pickerMuscle = "ALL";
        }

        const chips = [
            `<button type="button" class="chip-btn ${state.pickerMuscle === "ALL" ? "active" : ""}" data-muscle="ALL">All</button>`,
            ...muscles.map(
                (m) =>
                    `<button type="button" class="chip-btn ${state.pickerMuscle === m ? "active" : ""}" data-muscle="${escapeHtml(m)}">${escapeHtml(m)}</button>`
            )
        ];

        chipsEl.innerHTML = chips.join("");
    }

    function getRecentlyUsedExercises(splitFilter, limit = 5) {
        const seen = new Set();
        const recent = [];

        // state.workouts is already newest-first
        for (const w of state.workouts) {
            for (const ex of w.exercises || []) {
                if (seen.has(ex.exerciseId)) continue;
                const def = getExerciseById(ex.exerciseId);
                if (!def) continue;
                if (splitFilter !== "All" && def.split !== splitFilter) continue;
                seen.add(ex.exerciseId);
                recent.push(def);
                if (recent.length >= limit) return recent;
            }
        }
        return recent;
    }

    function renderPickerItemHtml(ex) {
        const last = getMostRecentLoggedExercise(ex.id);
        const lastHtml = last
            ? `<span class="picker-item-last">Last: ${formatWeight(last.topWeightKg)} × ${last.topWeightBestReps}</span>`
            : `<span class="picker-item-last">New</span>`;

        return `
      <button type="button" class="picker-item" data-pick-id="${escapeHtml(ex.id)}">
        <div>
          <span class="picker-item-name">${escapeHtml(ex.name)}</span>
          <span class="picker-item-meta">${escapeHtml(ex.equipment)} · ${escapeHtml(ex.muscle)}</span>
        </div>
        ${lastHtml}
      </button>
    `;
    }

    function openExercisePicker() {
        state.pickerSplit = inferDefaultPickerSplit(state.draft.dayType);
        state.pickerMuscle = "ALL";
        state.pickerSearch = "";

        document.getElementById("exerciseSearchInput").value = "";
        updatePickerSplitButtons();
        renderPickerMuscleChips();
        renderExercisePickerList();

        document.getElementById("exercisePickerModal").classList.remove("hidden");
    }

    function closeExercisePicker() {
        document.getElementById("exercisePickerModal").classList.add("hidden");
    }

    function updatePickerSplitButtons() {
        document.querySelectorAll("#pickerSplitFilter .seg-btn").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.split === state.pickerSplit);
        });
    }

    function renderExercisePickerList() {
        const listEl = document.getElementById("exercisePickerList");
        const countEl = document.getElementById("pickerResultCount");
        const q = state.pickerSearch.trim().toLowerCase();

        const filtered = getAllExercises().filter((ex) => {
            if (state.pickerSplit !== "All" && ex.split !== state.pickerSplit) return false;
            if (state.pickerMuscle !== "ALL" && ex.muscle !== state.pickerMuscle) return false;
            if (q) {
                const hay = `${ex.name} ${ex.muscle} ${ex.equipment} ${ex.split}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        if (countEl) {
            countEl.textContent = `${filtered.length} exercise${filtered.length === 1 ? "" : "s"}`;
        }

        if (filtered.length === 0) {
            listEl.innerHTML = `<div class="empty-state"><p class="empty-title">No exercises match</p><p class="empty-desc">Try tapping "All" or tap "+ Custom" to add your own.</p></div>`;
            return;
        }

        const sectionsHtml = [];

        // Show Recently Used section at top when browsing without search/muscle filter
        if (!q && state.pickerMuscle === "ALL") {
            const recent = getRecentlyUsedExercises(state.pickerSplit, 5);
            if (recent.length > 0) {
                sectionsHtml.push(`
          <div class="picker-group">
            <div class="picker-group-header recent">
              <span>★ Recently Used</span>
              <span class="picker-group-count">${recent.length}</span>
            </div>
            ${recent.map(renderPickerItemHtml).join("")}
          </div>
        `);
            }
        }

        // Group remaining exercises neatly by muscle group
        const grouped = new Map();
        filtered.forEach((ex) => {
            if (!grouped.has(ex.muscle)) grouped.set(ex.muscle, []);
            grouped.get(ex.muscle).push(ex);
        });

        const orderedMuscles = sortMuscles(Array.from(grouped.keys()));
        orderedMuscles.forEach((muscle) => {
            const items = grouped.get(muscle);
            sectionsHtml.push(`
        <div class="picker-group">
          <div class="picker-group-header">
            <span>${escapeHtml(muscle)}</span>
            <span class="picker-group-count">${items.length}</span>
          </div>
          ${items.map(renderPickerItemHtml).join("")}
        </div>
      `);
        });

        listEl.innerHTML = sectionsHtml.join("");
        listEl.scrollTop = 0;
    }

    function addExerciseToDraft(exerciseId) {
        const exDef = getExerciseById(exerciseId);
        if (!exDef) return;

        const last = getMostRecentLoggedExercise(exerciseId);
        const defaultWeightKg = last ? last.topWeightKg : 20;
        const defaultReps = last ? last.topWeightBestReps : 8;

        state.draft.exercises.push({
            exerciseId: exDef.id,
            name: exDef.name,
            split: exDef.split,
            muscle: exDef.muscle,
            equipment: exDef.equipment,
            sets: [
                { weightKg: defaultWeightKg, reps: defaultReps, completed: false },
                { weightKg: defaultWeightKg, reps: defaultReps, completed: false },
                { weightKg: defaultWeightKg, reps: defaultReps, completed: false }
            ]
        });

        saveDraft();
        closeExercisePicker();
        renderLogView();
        triggerHaptic(18);
        showToast(`Added ${exDef.name}`);
    }

    /* ==================== SAVE / EDIT / DISCARD WORKOUT ==================== */

    function saveCurrentWorkout() {
        if (state.draft.exercises.length === 0) {
            showToast("Add at least one exercise before saving.");
            return;
        }

        const cleanedExercises = state.draft.exercises
            .map((ex) => ({
                exerciseId: ex.exerciseId,
                name: ex.name,
                split: ex.split,
                muscle: ex.muscle,
                equipment: ex.equipment,
                sets: ex.sets
                    .filter((s) => s.completed && Number(s.reps) > 0)
                    .map((s) => ({
                        weightKg: round2(Number(s.weightKg) || 0),
                        reps: Math.max(1, Math.round(Number(s.reps) || 0)),
                        completed: true
                    }))
            }))
            .filter((ex) => ex.sets.length > 0);

        if (cleanedExercises.length === 0) {
            showToast("Check off (✓) at least one completed set before saving.");
            return;
        }

        const isEditing = Boolean(state.draft.editingWorkoutId);

        if (isEditing) {
            const idx = state.workouts.findIndex((w) => w.id === state.draft.editingWorkoutId);
            if (idx !== -1) {
                state.workouts[idx] = {
                    ...state.workouts[idx],
                    date: state.draft.date,
                    dayType: state.draft.dayType,
                    notes: state.draft.notes.trim(),
                    exercises: cleanedExercises
                };
            }
        } else {
            state.workouts.push({
                id: `w_${Date.now()}`,
                createdAt: Date.now(),
                date: state.draft.date,
                dayType: state.draft.dayType,
                notes: state.draft.notes.trim(),
                exercises: cleanedExercises
            });
        }

        recomputeAllWorkouts();
        saveWorkouts();

        const nextDayMap = {
            "Upper A": "Lower A",
            "Lower A": "Upper B",
            "Upper B": "Lower B",
            "Lower B": "Upper A"
        };
        const nextDay = nextDayMap[state.draft.dayType] && state.dayTypes.includes(nextDayMap[state.draft.dayType])
            ? nextDayMap[state.draft.dayType]
            : state.draft.dayType;

        state.draft = {
            editingWorkoutId: null,
            date: getTodayISO(),
            dayType: nextDay,
            notes: "",
            exercises: []
        };
        saveDraft();
        renderLogView();
        triggerHaptic([30, 40, 40]);
        showToast(isEditing ? "Workout updated!" : "Workout saved! Check Progress for alerts.");
    }

    /* ==================== HISTORY TAB ==================== */

    function renderHistory() {
        populateDayTypeSelects();
        const dayFilter = document.getElementById("historyDayFilter").value;
        const monthFilter = document.getElementById("historyDateFilter").value;
        const clearBtn = document.getElementById("clearHistoryFiltersBtn");

        clearBtn.classList.toggle("hidden", dayFilter === "ALL" && !monthFilter);

        const filtered = state.workouts.filter((w) => {
            if (dayFilter !== "ALL" && w.dayType !== dayFilter) return false;
            if (monthFilter && !w.date.startsWith(monthFilter)) return false;
            return true;
        });

        const listEl = document.getElementById("historyList");
        if (filtered.length === 0) {
            listEl.innerHTML = `<div class="empty-state"><p class="empty-title">No workouts found</p><p class="empty-desc">Log a workout on the Log tab or adjust your filters.</p></div>`;
            return;
        }

        const unit = state.settings.unit;
        listEl.innerHTML = filtered
            .map((w) => {
                const hasDrop = (w.exercises || []).some((e) => e.status === "dropped" || e.status === "plateau");
                const hasImprove = (w.exercises || []).some((e) => e.status === "improved");

                let workoutBadge = `<span class="badge badge-neutral">Logged</span>`;
                if (hasDrop) workoutBadge = `<span class="badge badge-red">↓ Attention Needed</span>`;
                else if (hasImprove) workoutBadge = `<span class="badge badge-green">↑ Progressed</span>`;

                const exHtml = (w.exercises || [])
                    .map((e) => {
                        const setStr = (e.sets || [])
                            .map((s) => `${formatNum(kgToDisplay(s.weightKg))}×${s.reps}`)
                            .join(", ");

                        let miniBadge = "";
                        if (e.status === "improved") miniBadge = `<span class="badge badge-green">↑</span>`;
                        else if (e.status === "matched") miniBadge = `<span class="badge badge-yellow">=</span>`;
                        else if (e.status === "dropped" || e.status === "plateau") miniBadge = `<span class="badge badge-red">↓</span>`;
                        if (e.isPR) miniBadge += ` <span class="badge badge-green">PR</span>`;

                        return `
              <div class="history-ex-item">
                <div class="history-ex-row">
                  <span class="history-ex-name">${escapeHtml(e.name)}</span>
                  <span>${miniBadge}</span>
                </div>
                <div class="history-ex-sets">${escapeHtml(setStr)} ${unit} · Est. 1RM: ${e.bestE1rmKg > 0 ? formatWeight(e.bestE1rmKg) : "-"}</div>
              </div>
            `;
                    })
                    .join("");

                return `
          <article class="history-card">
            <div class="history-top">
              <div>
                <div class="history-day">${escapeHtml(w.dayType)}</div>
                <div class="history-date">${escapeHtml(w.date)} · Vol: ${formatVolume(w.totalVolumeKg)}</div>
              </div>
              ${workoutBadge}
            </div>
            ${w.notes ? `<p class="history-notes">"${escapeHtml(w.notes)}"</p>` : ""}
            <div class="history-ex-list">${exHtml}</div>
            <div class="history-actions">
              <button type="button" class="btn-mini" data-history-action="edit" data-workout-id="${escapeHtml(w.id)}">Edit</button>
              <button type="button" class="btn-mini btn-mini-danger" data-history-action="delete" data-workout-id="${escapeHtml(w.id)}">Delete</button>
            </div>
          </article>
        `;
            })
            .join("");
    }

    function loadWorkoutIntoEditor(workoutId) {
        const w = state.workouts.find((item) => item.id === workoutId);
        if (!w) return;

        state.draft = {
            editingWorkoutId: w.id,
            date: w.date,
            dayType: w.dayType,
            notes: w.notes || "",
            exercises: JSON.parse(JSON.stringify(w.exercises || []))
        };
        saveDraft();
        renderLogView();
        switchTab("log");
        showToast(`Editing ${w.dayType} (${w.date})`);
    }

    function deleteWorkout(workoutId) {
        if (!confirm("Delete this saved workout? This cannot be undone.")) return;
        state.workouts = state.workouts.filter((w) => w.id !== workoutId);
        recomputeAllWorkouts();
        saveWorkouts();
        renderHistory();
        showToast("Workout deleted.");
    }

    /* ==================== PROGRESS TAB & INLINE SVG CHART ==================== */

    function renderProgress() {
        const now = new Date();
        const startOfWeek = new Date(now);
        const dayOfWeek = (now.getDay() + 6) % 7;
        startOfWeek.setHours(0, 0, 0, 0);
        startOfWeek.setDate(now.getDate() - dayOfWeek);

        const thisMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

        let weekCount = 0;
        let monthCount = 0;
        let totalVolKg = 0;
        let totalPRs = 0;

        const ordered = sortWorkoutsChronologically(state.workouts);
        const exTimelineMap = new Map();

        ordered.forEach((w) => {
            const wDateObj = new Date(`${w.date}T00:00:00`);
            if (wDateObj >= startOfWeek) weekCount++;
            if (w.date.startsWith(thisMonthPrefix)) monthCount++;
            totalVolKg += Number(w.totalVolumeKg) || 0;

            (w.exercises || []).forEach((e) => {
                if (e.isPR) totalPRs++;
                if (!exTimelineMap.has(e.exerciseId)) {
                    exTimelineMap.set(e.exerciseId, {
                        exerciseId: e.exerciseId,
                        name: e.name,
                        entries: []
                    });
                }
                exTimelineMap.get(e.exerciseId).entries.push({
                    date: w.date,
                    dayType: w.dayType,
                    topWeightKg: e.topWeightKg,
                    topWeightBestReps: e.topWeightBestReps,
                    bestE1rmKg: e.bestE1rmKg,
                    volumeKg: e.volumeKg,
                    status: e.status,
                    statusDetail: e.statusDetail,
                    isPR: e.isPR
                });
            });
        });

        document.getElementById("statThisWeek").textContent = String(weekCount);
        document.getElementById("statThisMonth").textContent = String(monthCount);
        document.getElementById("statTotalVolume").textContent = formatVolume(totalVolKg);
        document.getElementById("statTotalPRs").textContent = String(totalPRs);

        const attentionItems = [];
        exTimelineMap.forEach((data) => {
            const entries = data.entries;
            const latest = entries[entries.length - 1];
            if (latest && (latest.status === "dropped" || latest.status === "plateau")) {
                let bestPriorWeight = 0;
                for (let i = 0; i < entries.length - 1; i++) {
                    if (entries[i].topWeightKg > bestPriorWeight) bestPriorWeight = entries[i].topWeightKg;
                }
                const bestGapKg = round2(latest.topWeightKg - bestPriorWeight);
                attentionItems.push({
                    exerciseId: data.exerciseId,
                    name: data.name,
                    date: latest.date,
                    status: latest.status,
                    statusDetail: latest.statusDetail,
                    bestPriorWeight,
                    bestGapKg
                });
            }
        });

        attentionItems.sort((a, b) => b.date.localeCompare(a.date));

        document.getElementById("alertCountBadge").textContent = String(attentionItems.length);
        const attEl = document.getElementById("needsAttentionList");

        if (attentionItems.length === 0) {
            attEl.innerHTML = `<p class="card-subtitle" style="margin:0;">All tracked exercises are progressing or on track. Keep pushing!</p>`;
        } else {
            attEl.innerHTML = attentionItems
                .map((item) => {
                    const vsBestNote =
                        item.bestGapKg < -0.01
                            ? ` · ${formatSignedWeight(item.bestGapKg)} below all-time best (${formatWeight(item.bestPriorWeight)})`
                            : "";
                    return `
            <div class="attention-item">
              <div class="attention-top">
                <span class="attention-name">${escapeHtml(item.name)}</span>
                <span class="attention-date">${escapeHtml(item.date)}</span>
              </div>
              <div class="attention-gap">
                ${item.status === "plateau" ? "Plateau Alert" : "Dropped"}: ${escapeHtml(item.statusDetail)}${escapeHtml(vsBestNote)}
              </div>
            </div>
          `;
                })
                .join("");
        }

        const selectEl = document.getElementById("progressExerciseSelect");
        const loggedExercises = Array.from(exTimelineMap.values()).sort((a, b) => {
            const aLast = a.entries[a.entries.length - 1].date;
            const bLast = b.entries[b.entries.length - 1].date;
            return bLast.localeCompare(aLast);
        });

        if (loggedExercises.length === 0) {
            selectEl.innerHTML = `<option value="">Log a workout first</option>`;
            document.getElementById("exercisePrSummary").classList.add("hidden");
            document.getElementById("progressChartContainer").innerHTML = `<p class="card-subtitle">No exercise data yet.</p>`;
            document.getElementById("progressExerciseHistory").innerHTML = "";
            return;
        }

        if (!exTimelineMap.has(state.selectedProgressExerciseId)) {
            state.selectedProgressExerciseId = loggedExercises[0].exerciseId;
        }

        selectEl.innerHTML = loggedExercises
            .map((ex) => `<option value="${escapeHtml(ex.exerciseId)}">${escapeHtml(ex.name)} (${ex.entries.length})</option>`)
            .join("");
        selectEl.value = state.selectedProgressExerciseId;

        renderSelectedExerciseChart(exTimelineMap.get(state.selectedProgressExerciseId));
    }

    function renderSelectedExerciseChart(exData) {
        const prRow = document.getElementById("exercisePrSummary");
        const chartBox = document.getElementById("progressChartContainer");
        const miniList = document.getElementById("progressExerciseHistory");

        if (!exData || exData.entries.length === 0) {
            prRow.classList.add("hidden");
            chartBox.innerHTML = `<p class="card-subtitle">No data for this exercise.</p>`;
            miniList.innerHTML = "";
            return;
        }

        const entries = exData.entries;
        const bestW = Math.max(...entries.map((e) => e.topWeightKg));
        const bestE1 = Math.max(...entries.map((e) => e.bestE1rmKg));
        const bestVol = Math.max(...entries.map((e) => e.volumeKg));

        prRow.classList.remove("hidden");
        document.getElementById("prBestWeight").textContent = formatWeight(bestW);
        document.getElementById("prBestE1rm").textContent = bestE1 > 0 ? formatWeight(bestE1) : "-";
        document.getElementById("prBestVolume").textContent = formatVolume(bestVol);

        const points = entries.map((e) => {
            let rawKg = e.topWeightKg;
            if (state.chartMetric === "e1rm") rawKg = e.bestE1rmKg;
            if (state.chartMetric === "volume") rawKg = e.volumeKg;
            return {
                date: e.date.slice(5),
                val: kgToDisplay(rawKg),
                status: e.status
            };
        });

        chartBox.innerHTML = buildSvgLineChart(points, state.settings.unit);

        miniList.innerHTML = [...entries]
            .reverse()
            .slice(0, 8)
            .map((e) => {
                let dotClass = "badge-neutral";
                let sym = "•";
                if (e.status === "improved") { dotClass = "badge-green"; sym = "↑"; }
                else if (e.status === "matched") { dotClass = "badge-yellow"; sym = "="; }
                else if (e.status === "dropped" || e.status === "plateau") { dotClass = "badge-red"; sym = "↓"; }

                return `
          <div class="mini-history-row">
            <div>
              <strong>${escapeHtml(e.date)}</strong> <span class="text-muted">(${escapeHtml(e.dayType)})</span>
            </div>
            <div>
              ${formatWeight(e.topWeightKg)} × ${e.topWeightBestReps} · 1RM ${e.bestE1rmKg > 0 ? formatWeight(e.bestE1rmKg) : "-"}
              <span class="badge ${dotClass}" style="margin-left:4px;">${sym}</span>
            </div>
          </div>
        `;
            })
            .join("");
    }

    function buildSvgLineChart(points, unit) {
        const W = 340;
        const H = 180;
        const padL = 44;
        const padR = 16;
        const padT = 18;
        const padB = 28;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        const vals = points.map((p) => p.val);
        let minV = Math.min(...vals);
        let maxV = Math.max(...vals);

        if (minV === maxV) {
            minV = Math.max(0, minV - 5);
            maxV = maxV + 5;
        } else {
            const span = maxV - minV;
            minV = Math.max(0, minV - span * 0.15);
            maxV = maxV + span * 0.15;
        }

        const xFor = (i) =>
            points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
        const yFor = (v) => padT + plotH - ((v - minV) / (maxV - minV || 1)) * plotH;

        const gridLevels = [minV, (minV + maxV) / 2, maxV];
        const gridSvg = gridLevels
            .map((gv) => {
                const y = yFor(gv);
                return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#222530" stroke-width="1" />
          <text x="${padL - 6}" y="${(y + 4).toFixed(1)}" fill="#9ca3af" font-size="10" text-anchor="end">${formatNum(gv)}</text>
        `;
            })
            .join("");

        const coords = points.map((p, i) => ({
            x: xFor(i),
            y: yFor(p.val),
            ...p
        }));

        const linePath = coords
            .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
            .join(" ");

        const areaPath =
            coords.length > 1
                ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
                : "";

        const dotsSvg = coords
            .map((c) => {
                let fill = "#3b82f6";
                if (c.status === "improved") fill = "#22c55e";
                else if (c.status === "dropped" || c.status === "plateau") fill = "#ef4444";
                else if (c.status === "matched") fill = "#eab308";

                return `
          <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="${fill}" stroke="#000000" stroke-width="1.5" />
        `;
            })
            .join("");

        const labelIndices = new Set([0, points.length - 1]);
        if (points.length >= 3) labelIndices.add(Math.floor((points.length - 1) / 2));

        const xLabelsSvg = Array.from(labelIndices)
            .map((idx) => {
                const c = coords[idx];
                return `<text x="${c.x.toFixed(1)}" y="${H - 8}" fill="#9ca3af" font-size="10" text-anchor="middle">${escapeHtml(c.date)}</text>`;
            })
            .join("");

        const latest = coords[coords.length - 1];
        const latestBadge = `<text x="${W - padR}" y="12" fill="#93c5fd" font-size="10" font-weight="700" text-anchor="end">Latest: ${formatNum(latest.val)} ${unit}</text>`;

        return `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Strength progress chart">
        <defs>
          <linearGradient id="gbAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        ${gridSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#gbAreaGrad)" />` : ""}
        ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />` : ""}
        ${dotsSvg}
        ${xLabelsSvg}
        ${latestBadge}
      </svg>
    `;
    }

    /* ==================== SETTINGS TAB & BACKUPS ==================== */

    function renderSettings() {
        document.querySelectorAll("#unitToggle .seg-btn").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.unit === state.settings.unit);
        });
        document.getElementById("hapticsToggle").checked = state.settings.haptics;
        document.getElementById("wakeLockSettingsToggle").checked = state.settings.keepScreenOn;

        const listEl = document.getElementById("dayTypesList");
        listEl.innerHTML = state.dayTypes
            .map(
                (dt, idx) => `
          <div class="manage-item">
            <span>${escapeHtml(dt)}</span>
            <div class="manage-item-actions">
              <button type="button" class="btn-mini" data-dt-action="rename" data-dt-idx="${idx}">Rename</button>
              <button type="button" class="btn-mini btn-mini-danger" data-dt-action="delete" data-dt-idx="${idx}">Delete</button>
            </div>
          </div>
        `
            )
            .join("");

        updateStorageReadout();
        updateInstallUI();
    }

    function updateInstallUI() {
        const btn = document.getElementById("installAppBtn");
        const statusText = document.getElementById("installStatusText");
        const isStandalone =
            window.matchMedia("(display-mode: standalone)").matches ||
            window.navigator.standalone === true;

        if (isStandalone) {
            btn.classList.add("hidden");
            statusText.textContent = "Get Bigger is installed and running in standalone app mode.";
            return;
        }

        if (state.deferredInstallPrompt) {
            btn.classList.remove("hidden");
            statusText.textContent = "Ready to install on your Galaxy A54 home screen in one tap.";
        } else {
            btn.classList.add("hidden");
            statusText.textContent = "To install: tap Chrome's menu (⋮) → Install app, or tap the + icon in Samsung Internet's address bar.";
        }
    }

    function downloadFile(filename, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function exportJsonBackup() {
        const payload = {
            app: "Get Bigger",
            version: 2,
            exportedAt: new Date().toISOString(),
            settings: state.settings,
            dayTypes: state.dayTypes,
            customExercises: state.customExercises,
            workouts: state.workouts
        };
        downloadFile(`get-bigger-backup-${getTodayISO()}.json`, JSON.stringify(payload, null, 2), "application/json");
        showToast("JSON backup downloaded!");
    }

    function exportCsvSpreadsheet() {
        const rows = [
            ["Date", "Day Type", "Exercise", "Split", "Muscle", "Set #", "Weight (kg)", "Reps", "Est 1RM (kg)", "Status", "Notes"]
        ];

        sortWorkoutsChronologically(state.workouts).forEach((w) => {
            (w.exercises || []).forEach((ex) => {
                (ex.sets || []).forEach((s, idx) => {
                    rows.push([
                        w.date,
                        w.dayType,
                        ex.name,
                        ex.split,
                        ex.muscle,
                        idx + 1,
                        s.weightKg,
                        s.reps,
                        ex.bestE1rmKg,
                        ex.status,
                        w.notes || ""
                    ]);
                });
            });
        });

        const csvText = rows
            .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
            .join("\n");

        downloadFile(`get-bigger-workouts-${getTodayISO()}.csv`, csvText, "text/csv;charset=utf-8");
        showToast("CSV spreadsheet downloaded!");
    }

    function handleImportJsonFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (!data || !Array.isArray(data.workouts)) {
                    showToast("Invalid backup file format.");
                    return;
                }
                if (!confirm(`Import ${data.workouts.length} workouts? This will replace your current local data.`)) {
                    return;
                }
                state.workouts = data.workouts;
                if (Array.isArray(data.customExercises)) state.customExercises = data.customExercises;
                if (Array.isArray(data.dayTypes) && data.dayTypes.length > 0) state.dayTypes = data.dayTypes;
                if (data.settings && typeof data.settings === "object") {
                    state.settings = { ...state.settings, ...data.settings };
                }

                recomputeAllWorkouts();
                saveWorkouts();
                saveCustomExercises();
                saveDayTypes();
                saveSettings();
                renderLogView();
                renderSettings();
                showToast(`Imported ${state.workouts.length} workouts!`);
            } catch (_) {
                showToast("Could not read JSON file.");
            }
        };
        reader.readAsText(file);
    }

    /* ==================== EVENT BINDING ==================== */

    function bindEvents() {
        // Bottom Navigation
        document.querySelectorAll(".nav-btn").forEach((btn) => {
            btn.addEventListener("click", () => switchTab(btn.dataset.tab));
        });

        // Header Wake Lock & Timer Toggle
        document.getElementById("wakeLockBtn").addEventListener("click", () => {
            setWakeLock(!state.settings.keepScreenOn);
        });

        document.getElementById("timerToggleBtn").addEventListener("click", () => {
            const bar = document.getElementById("restTimerBar");
            const nowHidden = bar.classList.toggle("hidden");
            document.getElementById("timerToggleBtn").setAttribute("aria-expanded", String(!nowHidden));
        });

        // Timer Controls
        document.querySelectorAll(".preset-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                triggerHaptic(15);
                startRestTimer(Number(btn.dataset.seconds));
            });
        });

        document.getElementById("timerAdd15Btn").addEventListener("click", () => {
            if (state.timer.running) {
                state.timer.endTime += 15000;
                state.timer.remainingSec += 15;
            } else {
                state.timer.remainingSec += 15;
                state.timer.durationSec = state.timer.remainingSec;
            }
            updateTimerUI();
        });

        document.getElementById("timerResetBtn").addEventListener("click", () => {
            startRestTimer(state.timer.durationSec);
        });

        document.getElementById("timerStopBtn").addEventListener("click", () => {
            stopRestTimer();
            document.getElementById("restTimerBar").classList.add("hidden");
        });

        // Log Session Metadata
        document.getElementById("workoutDayType").addEventListener("change", (e) => {
            state.draft.dayType = e.target.value;
            saveDraft();
        });

        document.getElementById("workoutDate").addEventListener("change", (e) => {
            state.draft.date = e.target.value || getTodayISO();
            saveDraft();
            renderLogView();
        });

        document.getElementById("workoutNotes").addEventListener("input", (e) => {
            state.draft.notes = e.target.value;
            saveDraft();
        });

        // Delegated Events on Active Exercises List
        const exListEl = document.getElementById("activeExercisesList");

        exListEl.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-action]");
            if (!btn) return;

            const action = btn.dataset.action;
            const exIdx = Number(btn.dataset.exIdx);
            const setIdx = Number(btn.dataset.setIdx);
            const ex = state.draft.exercises[exIdx];
            if (!ex) return;

            if (action === "remove-exercise") {
                state.draft.exercises.splice(exIdx, 1);
            } else if (action === "copy-last") {
                const last = getMostRecentLoggedExercise(ex.exerciseId);
                if (last && last.sets.length > 0) {
                    ex.sets = last.sets.map((s) => ({
                        weightKg: s.weightKg,
                        reps: s.reps,
                        completed: false
                    }));
                    showToast("Copied last session's sets.");
                }
            } else if (action === "step-weight") {
                const set = ex.sets[setIdx];
                if (!set) return;
                const deltaDir = Number(btn.dataset.delta);
                const currentDisplay = kgToDisplay(Number(set.weightKg) || 0);
                const nextDisplay = Math.max(0, round2(currentDisplay + deltaDir * getStepSizeDisplay()));
                set.weightKg = displayToKg(nextDisplay);
                triggerHaptic(12);
            } else if (action === "toggle-set") {
                const set = ex.sets[setIdx];
                if (!set) return;
                set.completed = !set.completed;
                if (set.completed) triggerHaptic(28);
            } else if (action === "delete-set") {
                ex.sets.splice(setIdx, 1);
            } else if (action === "add-set") {
                const prev = ex.sets[ex.sets.length - 1];
                ex.sets.push({
                    weightKg: prev ? prev.weightKg : 20,
                    reps: prev ? prev.reps : 8,
                    completed: false
                });
            } else if (action === "dup-set") {
                const prev = ex.sets[ex.sets.length - 1];
                if (prev) {
                    ex.sets.push({
                        weightKg: prev.weightKg,
                        reps: prev.reps,
                        completed: false
                    });
                }
            }

            saveDraft();
            renderLogView();
        });

        exListEl.addEventListener("input", (e) => {
            const input = e.target.closest(".num-input");
            if (!input) return;

            const exIdx = Number(input.dataset.exIdx);
            const setIdx = Number(input.dataset.setIdx);
            const field = input.dataset.field;
            const set = state.draft.exercises[exIdx]?.sets[setIdx];
            if (!set) return;

            const cleaned = input.value.replace(",", ".").trim();
            if (field === "weight") {
                const parsed = parseFloat(cleaned);
                set.weightKg = Number.isFinite(parsed) && parsed >= 0 ? displayToKg(parsed) : 0;
            } else if (field === "reps") {
                const parsed = parseInt(cleaned, 10);
                set.reps = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
            }
            saveDraft();
            updateLiveSummaryStrip();
        });

        exListEl.addEventListener("change", (e) => {
            if (e.target.closest(".num-input")) {
                renderLogView();
            }
        });

        // Log Action Buttons
        document.getElementById("openExercisePickerBtn").addEventListener("click", openExercisePicker);
        document.getElementById("saveWorkoutBtn").addEventListener("click", saveCurrentWorkout);

        document.getElementById("discardWorkoutBtn").addEventListener("click", () => {
            if (state.draft.exercises.length === 0 && !state.draft.notes) return;
            if (!confirm("Clear the current workout draft?")) return;
            state.draft.editingWorkoutId = null;
            state.draft.exercises = [];
            state.draft.notes = "";
            saveDraft();
            renderLogView();
            showToast("Draft cleared.");
        });

        document.getElementById("cancelEditBtn").addEventListener("click", () => {
            state.draft = {
                editingWorkoutId: null,
                date: getTodayISO(),
                dayType: state.dayTypes[0] || "Upper A",
                notes: "",
                exercises: []
            };
            saveDraft();
            renderLogView();
            showToast("Edit cancelled.");
        });

        // Organized Exercise Picker Modal
        document.getElementById("closeExercisePickerBtn").addEventListener("click", closeExercisePicker);
        document.getElementById("exercisePickerModal").addEventListener("click", (e) => {
            if (e.target.id === "exercisePickerModal") closeExercisePicker();
        });

        document.getElementById("exerciseSearchInput").addEventListener("input", (e) => {
            state.pickerSearch = e.target.value;
            renderExercisePickerList();
        });

        document.querySelectorAll("#pickerSplitFilter .seg-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                state.pickerSplit = btn.dataset.split;
                updatePickerSplitButtons();
                renderPickerMuscleChips();
                renderExercisePickerList();
            });
        });

        document.getElementById("pickerMuscleChips").addEventListener("click", (e) => {
            const chip = e.target.closest(".chip-btn");
            if (!chip) return;
            state.pickerMuscle = chip.dataset.muscle;
            renderPickerMuscleChips();
            renderExercisePickerList();
            triggerHaptic(10);
        });

        document.getElementById("exercisePickerList").addEventListener("click", (e) => {
            const item = e.target.closest("[data-pick-id]");
            if (item) addExerciseToDraft(item.dataset.pickId);
        });

        // Custom Exercise Modal
        document.getElementById("openCustomExerciseBtn").addEventListener("click", () => {
            document.getElementById("customExerciseForm").reset();
            document.getElementById("customExSplit").value = state.pickerSplit === "Lower" ? "Lower" : "Upper";
            document.getElementById("customExerciseModal").classList.remove("hidden");
        });

        document.getElementById("closeCustomExerciseBtn").addEventListener("click", () => {
            document.getElementById("customExerciseModal").classList.add("hidden");
        });

        document.getElementById("customExerciseForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("customExName").value.trim();
            if (!name) return;

            const newEx = {
                id: `custom-${slugify(name)}-${Date.now().toString().slice(-4)}`,
                name,
                split: document.getElementById("customExSplit").value,
                muscle: document.getElementById("customExMuscle").value,
                equipment: document.getElementById("customExEquipment").value
            };

            state.customExercises.push(newEx);
            saveCustomExercises();
            document.getElementById("customExerciseModal").classList.add("hidden");
            addExerciseToDraft(newEx.id);
        });

        // History Filters & Actions
        document.getElementById("historyDayFilter").addEventListener("change", renderHistory);
        document.getElementById("historyDateFilter").addEventListener("change", renderHistory);
        document.getElementById("clearHistoryFiltersBtn").addEventListener("click", () => {
            document.getElementById("historyDayFilter").value = "ALL";
            document.getElementById("historyDateFilter").value = "";
            renderHistory();
        });

        document.getElementById("historyList").addEventListener("click", (e) => {
            const btn = e.target.closest("[data-history-action]");
            if (!btn) return;
            if (btn.dataset.historyAction === "edit") loadWorkoutIntoEditor(btn.dataset.workoutId);
            if (btn.dataset.historyAction === "delete") deleteWorkout(btn.dataset.workoutId);
        });

        // Progress Controls
        document.getElementById("progressExerciseSelect").addEventListener("change", (e) => {
            state.selectedProgressExerciseId = e.target.value;
            renderProgress();
        });

        document.querySelectorAll("#chartMetricToggle .seg-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                state.chartMetric = btn.dataset.metric;
                document.querySelectorAll("#chartMetricToggle .seg-btn").forEach((b) => {
                    b.classList.toggle("active", b === btn);
                });
                renderProgress();
            });
        });

        // Settings Controls
        document.querySelectorAll("#unitToggle .seg-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                state.settings.unit = btn.dataset.unit;
                saveSettings();
                renderSettings();
                renderLogView();
                showToast(`Switched unit to ${state.settings.unit}`);
            });
        });

        document.getElementById("hapticsToggle").addEventListener("change", (e) => {
            state.settings.haptics = e.target.checked;
            saveSettings();
            if (state.settings.haptics) triggerHaptic(25);
        });

        document.getElementById("wakeLockSettingsToggle").addEventListener("change", (e) => {
            setWakeLock(e.target.checked);
        });

        // Manage Day Types
        document.getElementById("addDayTypeBtn").addEventListener("click", () => {
            const input = document.getElementById("newDayTypeInput");
            const val = input.value.trim();
            if (!val) return;
            if (state.dayTypes.includes(val)) {
                showToast("That day type already exists.");
                return;
            }
            state.dayTypes.push(val);
            saveDayTypes();
            input.value = "";
            populateDayTypeSelects();
            renderSettings();
            showToast(`Added "${val}"`);
        });

        document.getElementById("dayTypesList").addEventListener("click", (e) => {
            const btn = e.target.closest("[data-dt-action]");
            if (!btn) return;
            const idx = Number(btn.dataset.dtIdx);
            const oldName = state.dayTypes[idx];
            if (!oldName) return;

            if (btn.dataset.dtAction === "rename") {
                const nextName = prompt("Rename workout day type:", oldName);
                if (!nextName || !nextName.trim()) return;
                const clean = nextName.trim();
                state.dayTypes[idx] = clean;
                if (state.draft.dayType === oldName) state.draft.dayType = clean;
                state.workouts.forEach((w) => {
                    if (w.dayType === oldName) w.dayType = clean;
                });
                saveDayTypes();
                saveWorkouts();
                saveDraft();
                populateDayTypeSelects();
                renderSettings();
                showToast(`Renamed to "${clean}"`);
            } else if (btn.dataset.dtAction === "delete") {
                if (state.dayTypes.length <= 1) {
                    showToast("Keep at least one workout day type.");
                    return;
                }
                if (!confirm(`Remove "${oldName}" from your split list?`)) return;
                state.dayTypes.splice(idx, 1);
                saveDayTypes();
                populateDayTypeSelects();
                renderSettings();
                showToast(`Removed "${oldName}"`);
            }
        });

        // Backups & Erase
        document.getElementById("exportJsonBtn").addEventListener("click", exportJsonBackup);
        document.getElementById("exportCsvBtn").addEventListener("click", exportCsvSpreadsheet);
        document.getElementById("importJsonBtn").addEventListener("click", () => {
            document.getElementById("importJsonInput").click();
        });
        document.getElementById("importJsonInput").addEventListener("change", (e) => {
            handleImportJsonFile(e.target.files[0]);
            e.target.value = "";
        });

        document.getElementById("clearAllDataBtn").addEventListener("click", () => {
            if (!confirm("Erase ALL saved workouts, custom exercises, and settings?")) return;
            if (!confirm("Are you 100% sure? Make sure you exported a JSON backup first.")) return;
            Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
            location.reload();
        });

        // PWA Install Prompt
        window.addEventListener("beforeinstallprompt", (e) => {
            e.preventDefault();
            state.deferredInstallPrompt = e;
            updateInstallUI();
        });

        document.getElementById("installAppBtn").addEventListener("click", async () => {
            if (!state.deferredInstallPrompt) return;
            state.deferredInstallPrompt.prompt();
            const { outcome } = await state.deferredInstallPrompt.userChoice;
            state.deferredInstallPrompt = null;
            updateInstallUI();
            if (outcome === "accepted") showToast("Installing Get Bigger...");
        });

        window.addEventListener("appinstalled", () => {
            state.deferredInstallPrompt = null;
            updateInstallUI();
            showToast("Get Bigger installed!");
        });
    }

    /* ==================== SERVICE WORKER REGISTRATION ==================== */

    function registerServiceWorker() {
        if ("serviceWorker" in navigator) {
            window.addEventListener("load", () => {
                navigator.serviceWorker.register("./sw.js").catch(() => {
                    // Service worker requires HTTPS or localhost
                });
            });
        }
    }

    /* ==================== BOOTSTRAP ==================== */

    function init() {
        loadFromStorage();
        bindEvents();
        renderLogView();
        updateTimerUI();
        updateStorageReadout();
        updateInstallUI();
        registerServiceWorker();
    }

    init();
})();