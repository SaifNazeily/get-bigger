/* =========================================================
   GET BIGGER â€” Offline-First Gym Tracker (Vanilla JS)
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
    const MAX_BACKUP_FILE_BYTES = 10 * 1024 * 1024;
    const SUBSTANTIAL_WEIGHT_DROP = 0.10;
    const SUBSTANTIAL_E1RM_DROP = 0.05;
    const RATIO_EPS = 1e-9;
    const CSV_HEADERS = [
        "Date",
        "Day Type",
        "Exercise",
        "Split",
        "Muscle",
        "Set #",
        "Weight (kg)",
        "Reps",
        "Est 1RM (kg)",
        "Status",
        "Notes"
    ];

    let draftSaveErrorActive = false;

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
        // UPPER â€” CHEST (15)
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

        // UPPER â€” BACK (18)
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

        // UPPER â€” SHOULDERS (14)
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

        // UPPER â€” BICEPS (11)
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

        // UPPER â€” TRICEPS (11)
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

        // UPPER â€” FOREARMS (3)
        { id: "wrist-curl", name: "Barbell Wrist Curl", split: "Upper", muscle: "Forearms", equipment: "Barbell" },
        { id: "reverse-wrist-curl", name: "Reverse Wrist Curl", split: "Upper", muscle: "Forearms", equipment: "Barbell" },
        { id: "farmers-walk", name: "Dumbbell Farmer's Walk", split: "Upper", muscle: "Forearms", equipment: "Dumbbell" },

        // LOWER â€” QUADS (13)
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

        // LOWER â€” HAMSTRINGS (8)
        { id: "conventional-deadlift", name: "Conventional Deadlift", split: "Lower", muscle: "Hamstrings", equipment: "Barbell" },
        { id: "sumo-deadlift", name: "Sumo Deadlift", split: "Lower", muscle: "Hamstrings", equipment: "Barbell" },
        { id: "romanian-deadlift", name: "Romanian Deadlift (Barbell)", split: "Lower", muscle: "Hamstrings", equipment: "Barbell" },
        { id: "stiff-leg-deadlift", name: "Stiff-Legged Deadlift", split: "Lower", muscle: "Hamstrings", equipment: "Barbell" },
        { id: "dumbbell-romanian-deadlift", name: "Dumbbell Romanian Deadlift", split: "Lower", muscle: "Hamstrings", equipment: "Dumbbell" },
        { id: "seated-leg-curl", name: "Seated Leg Curl", split: "Lower", muscle: "Hamstrings", equipment: "Machine" },
        { id: "lying-leg-curl", name: "Lying Leg Curl", split: "Lower", muscle: "Hamstrings", equipment: "Machine" },
        { id: "nordic-hamstring-curl", name: "Nordic Hamstring Curl", split: "Lower", muscle: "Hamstrings", equipment: "Bodyweight" },

        // LOWER â€” GLUTES (9)
        { id: "hip-thrust", name: "Barbell Hip Thrust", split: "Lower", muscle: "Glutes", equipment: "Barbell" },
        { id: "machine-hip-thrust", name: "Hip Thrust Machine", split: "Lower", muscle: "Glutes", equipment: "Machine" },
        { id: "glute-bridge", name: "Barbell Glute Bridge", split: "Lower", muscle: "Glutes", equipment: "Barbell" },
        { id: "back-extension", name: "45-Degree Back Extension", split: "Lower", muscle: "Glutes", equipment: "Bodyweight" },
        { id: "cable-pull-through", name: "Cable Pull-Through", split: "Lower", muscle: "Glutes", equipment: "Cable" },
        { id: "cable-glute-kickback", name: "Cable Glute Kickback", split: "Lower", muscle: "Glutes", equipment: "Cable" },
        { id: "hip-adduction-machine", name: "Hip Adduction Machine", split: "Lower", muscle: "Glutes", equipment: "Machine" },
        { id: "hip-abduction-machine", name: "Hip Abduction Machine", split: "Lower", muscle: "Glutes", equipment: "Machine" },
        { id: "step-up", name: "Dumbbell Step-Up", split: "Lower", muscle: "Glutes", equipment: "Dumbbell" },

        // LOWER â€” CALVES (5)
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
        inFlightWakeLockPromise: null,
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
        const num = Number(deltaKg) || 0;
        const disp = kgToDisplay(Math.abs(num));
        if (disp < 0.005) return `0 ${state.settings.unit}`;
        const sign = num >= 0 ? "+" : "-";
        return `${sign}${formatNum(disp)} ${state.settings.unit}`;
    }

    function formatSignedVolume(deltaKg) {
        const num = Number(deltaKg) || 0;
        const disp = Math.round(kgToDisplay(Math.abs(num)));
        if (disp === 0) return `0 ${state.settings.unit}`;
        const sign = num >= 0 ? "+" : "-";
        return `${sign}${disp.toLocaleString()} ${state.settings.unit}`;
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

    /* ==================== PERSISTENCE & VALIDATION ==================== */
    function isPlainObject(val) {
        return val !== null && typeof val === "object" && !Array.isArray(val);
    }

    function isValidISODate(str) {
        if (typeof str !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
        const [y, m, d] = str.split("-").map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d));
        return (
            dt.getUTCFullYear() === y &&
            dt.getUTCMonth() === m - 1 &&
            dt.getUTCDate() === d
        );
    }

    function sanitizeSettings(raw) {
        const src = isPlainObject(raw) ? raw : {};
        return {
            unit: src.unit === "lb" ? "lb" : "kg",
            haptics: typeof src.haptics === "boolean" ? src.haptics : true,
            keepScreenOn: typeof src.keepScreenOn === "boolean" ? src.keepScreenOn : false
        };
    }

    function isQuotaError(err) {
        if (!err) return false;
        return (
            err.name === "QuotaExceededError" ||
            err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
            err.code === 22 ||
            err.code === 1014
        );
    }

    function formatStorageError(res, actionLabel) {
        if (res && res.isQuota) {
            return `Storage is full â€” could not ${actionLabel}. Export a JSON backup now.`;
        }
        return `Storage is blocked or unavailable â€” could not ${actionLabel}. Export a JSON backup to protect your data.`;
    }

    function safeSetStorageItem(key, value, storage = (typeof localStorage !== "undefined" ? localStorage : null)) {
        if (!storage) {
            return { ok: false, isQuota: false, error: "Local storage is unavailable." };
        }
        try {
            storage.setItem(key, value);
            return { ok: true, isQuota: false, error: null };
        } catch (err) {
            return {
                ok: false,
                isQuota: isQuotaError(err),
                error: (err && err.message) || String(err || "Storage write failed.")
            };
        }
    }

    function safeRemoveStorageItem(key, storage = (typeof localStorage !== "undefined" ? localStorage : null)) {
        if (!storage) {
            return { ok: false, error: "Local storage is unavailable." };
        }
        try {
            storage.removeItem(key);
            return { ok: true, error: null };
        } catch (err) {
            return { ok: false, error: (err && err.message) || String(err || "Storage removal failed.") };
        }
    }

    function commitStorageUpdates(entries, storage = (typeof localStorage !== "undefined" ? localStorage : null)) {
        if (!storage) {
            return {
                ok: false,
                restoredAll: true,
                partialFailure: false,
                failedKey: entries[0] ? entries[0].key : null,
                failedRestoreKeys: [],
                isQuota: false,
                error: "Local storage is unavailable."
            };
        }

        const snapshots = [];
        for (const entry of entries) {
            try {
                const prevValue = storage.getItem(entry.key);
                snapshots.push({ key: entry.key, hadValue: prevValue !== null, prevValue });
            } catch (err) {
                return {
                    ok: false,
                    restoredAll: true,
                    partialFailure: false,
                    failedKey: entry.key,
                    failedRestoreKeys: [],
                    isQuota: false,
                    error: (err && err.message) || "Could not read existing storage before updating."
                };
            }
        }

        const writtenSnapshots = [];
        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            const res = safeSetStorageItem(entry.key, entry.value, storage);
            if (!res.ok) {
                const failedRestoreKeys = [];
                for (let j = writtenSnapshots.length - 1; j >= 0; j--) {
                    const snap = writtenSnapshots[j];
                    const restoreRes = snap.hadValue
                        ? safeSetStorageItem(snap.key, snap.prevValue, storage)
                        : safeRemoveStorageItem(snap.key, storage);
                    if (!restoreRes.ok) {
                        failedRestoreKeys.push(snap.key);
                    }
                }
                return {
                    ok: false,
                    restoredAll: failedRestoreKeys.length === 0,
                    partialFailure: failedRestoreKeys.length > 0,
                    failedKey: entry.key,
                    failedRestoreKeys,
                    isQuota: res.isQuota,
                    error: res.error
                };
            }
            writtenSnapshots.push(snapshots[i]);
        }

        return {
            ok: true,
            restoredAll: true,
            partialFailure: false,
            failedKey: null,
            failedRestoreKeys: [],
            isQuota: false,
            error: null
        };
    }

    function reportPartialStorageFailure(actionLabel, result, extraAdvice = "") {
        const failedList = (result.failedRestoreKeys || []).join(", ") || "unknown keys";
        const msg =
            `WARNING: ${actionLabel} failed AND restoring previous browser storage also failed.\n\n` +
            `Affected storage key(s) may be partially updated: ${failedList}\n` +
            `Failed write key: ${result.failedKey || "unknown"}\n\n` +
            `Recovery instructions:\n` +
            `1. Do NOT clear site data or uninstall the app.\n` +
            `2. Export a JSON backup immediately to capture your current session data.\n` +
            `3. Keep your previous backup / pre-import safety backup file to compare or restore.` +
            (extraAdvice ? `\n\n${extraAdvice}` : "");
        if (typeof alert === "function") {
            alert(msg);
        }
        showToast("CRITICAL: Storage may be partially updated. Export a JSON backup now.");
    }

    function serializeForStorage(value) {
        try {
            return { ok: true, json: JSON.stringify(value) };
        } catch (err) {
            return { ok: false, error: (err && err.message) || "Could not serialize data." };
        }
    }

    function notifyDraftSaveFailure(res) {
        if (!draftSaveErrorActive) {
            draftSaveErrorActive = true;
            showToast(formatStorageError(res, "save draft changes (kept in memory only)"));
        }
    }

    function validateAndNormalizeBackup(raw) {
        if (!isPlainObject(raw)) {
            return { ok: false, error: "Backup file must be a JSON object." };
        }

        if (raw.app !== undefined && raw.app !== null && typeof raw.app !== "string") {
            return { ok: false, error: "Invalid backup metadata field: app." };
        }
        if (raw.exportedAt !== undefined && raw.exportedAt !== null && typeof raw.exportedAt !== "string") {
            return { ok: false, error: "Invalid backup metadata field: exportedAt." };
        }
        if (raw.version !== undefined && raw.version !== null) {
            if (typeof raw.version !== "number" || !Number.isInteger(raw.version) || raw.version < 1 || raw.version > 2) {
                return { ok: false, error: `Unsupported backup version: ${String(raw.version)}.` };
            }
        }

        if (!Array.isArray(raw.workouts)) {
            return { ok: false, error: "Invalid backup: missing workouts array." };
        }

        const warnings = [];
        const seenWorkoutIds = new Set();
        const normalizedWorkouts = [];
        let fallbackIdCount = 0;
        let fallbackCreatedAtCount = 0;

        for (let wi = 0; wi < raw.workouts.length; wi++) {
            const w = raw.workouts[wi];
            if (!isPlainObject(w)) {
                return { ok: false, error: `Invalid workout at index ${wi}: expected an object.` };
            }
            if (!isValidISODate(w.date)) {
                return { ok: false, error: `Invalid workout date at index ${wi}. Expected YYYY-MM-DD.` };
            }
            if (typeof w.dayType !== "string" || !w.dayType.trim() || w.dayType.trim().length > 80) {
                return { ok: false, error: `Invalid workout dayType at index ${wi}.` };
            }
            if (w.notes !== undefined && w.notes !== null && typeof w.notes !== "string") {
                return { ok: false, error: `Invalid workout notes at index ${wi}.` };
            }

            let createdAt;
            if (w.createdAt === undefined || w.createdAt === null) {
                const parsedDate = Date.parse(`${w.date}T00:00:00Z`);
                createdAt = (Number.isFinite(parsedDate) ? parsedDate : 0) + wi;
                fallbackCreatedAtCount++;
            } else if (typeof w.createdAt === "number" && Number.isFinite(w.createdAt) && w.createdAt >= 0) {
                createdAt = w.createdAt;
            } else {
                return { ok: false, error: `Invalid workout createdAt at index ${wi}.` };
            }

            let workoutId;
            if (w.id === undefined || w.id === null) {
                workoutId = `w_imp_${w.date}_${createdAt}_${wi}`;
                fallbackIdCount++;
            } else if (typeof w.id === "string" && w.id.trim()) {
                workoutId = w.id.trim();
            } else {
                return { ok: false, error: `Invalid workout id at index ${wi}.` };
            }

            if (seenWorkoutIds.has(workoutId)) {
                return { ok: false, error: `Duplicate workout ID found in backup: "${workoutId}".` };
            }
            seenWorkoutIds.add(workoutId);

            if (!Array.isArray(w.exercises)) {
                return { ok: false, error: `Invalid workout exercises at index ${wi}: expected an array.` };
            }

            const normalizedExercises = [];
            for (let ei = 0; ei < w.exercises.length; ei++) {
                const ex = w.exercises[ei];
                if (!isPlainObject(ex)) {
                    return { ok: false, error: `Invalid exercise at workout ${wi}, index ${ei}.` };
                }
                if (typeof ex.exerciseId !== "string" || !ex.exerciseId.trim() || ex.exerciseId.trim().length > 120) {
                    return { ok: false, error: `Invalid exerciseId at workout ${wi}, exercise ${ei}.` };
                }
                if (typeof ex.name !== "string" || !ex.name.trim() || ex.name.trim().length > 120) {
                    return { ok: false, error: `Invalid exercise name at workout ${wi}, exercise ${ei}.` };
                }

                let split = "";
                if (ex.split !== undefined && ex.split !== null) {
                    if (typeof ex.split !== "string" || ex.split.trim().length > 60) {
                        return { ok: false, error: `Invalid exercise split at workout ${wi}, exercise ${ei}.` };
                    }
                    split = ex.split.trim();
                }

                let muscle = "";
                if (ex.muscle !== undefined && ex.muscle !== null) {
                    if (typeof ex.muscle !== "string" || ex.muscle.trim().length > 60) {
                        return { ok: false, error: `Invalid exercise muscle at workout ${wi}, exercise ${ei}.` };
                    }
                    muscle = ex.muscle.trim();
                }

                let equipment = "";
                if (ex.equipment !== undefined && ex.equipment !== null) {
                    if (typeof ex.equipment !== "string" || ex.equipment.trim().length > 60) {
                        return { ok: false, error: `Invalid exercise equipment at workout ${wi}, exercise ${ei}.` };
                    }
                    equipment = ex.equipment.trim();
                }

                if (!Array.isArray(ex.sets)) {
                    return { ok: false, error: `Invalid sets array at workout ${wi}, exercise ${ei}.` };
                }

                const normalizedSets = [];
                for (let si = 0; si < ex.sets.length; si++) {
                    const s = ex.sets[si];
                    if (!isPlainObject(s)) {
                        return { ok: false, error: `Invalid set at workout ${wi}, exercise ${ei}, set ${si}.` };
                    }
                    if (typeof s.weightKg !== "number" || !Number.isFinite(s.weightKg) || s.weightKg < 0) {
                        return { ok: false, error: `Invalid set weightKg at workout ${wi}, exercise ${ei}, set ${si}.` };
                    }
                    if (typeof s.reps !== "number" || !Number.isInteger(s.reps) || s.reps < 0) {
                        return { ok: false, error: `Invalid set reps at workout ${wi}, exercise ${ei}, set ${si}.` };
                    }
                    if (s.completed !== undefined && typeof s.completed !== "boolean") {
                        return { ok: false, error: `Invalid set completed flag at workout ${wi}, exercise ${ei}, set ${si}.` };
                    }
                    normalizedSets.push({
                        weightKg: s.weightKg,
                        reps: s.reps,
                        completed: s.completed === undefined ? true : s.completed
                    });
                }

                normalizedExercises.push({
                    exerciseId: ex.exerciseId.trim(),
                    name: ex.name.trim(),
                    split,
                    muscle,
                    equipment,
                    sets: normalizedSets
                });
            }

            normalizedWorkouts.push({
                id: workoutId,
                createdAt,
                date: w.date,
                dayType: w.dayType.trim(),
                notes: w.notes == null ? "" : w.notes,
                exercises: normalizedExercises
            });
        }

        if (fallbackIdCount > 0) {
            warnings.push(`Assigned fallback IDs to ${fallbackIdCount} legacy workout(s) missing an id.`);
        }
        if (fallbackCreatedAtCount > 0) {
            warnings.push(`Assigned sort timestamps to ${fallbackCreatedAtCount} legacy workout(s) missing createdAt.`);
        }

        const hasCustomExercises = raw.customExercises !== undefined;
        let normalizedCustomExercises = null;
        if (hasCustomExercises) {
            if (!Array.isArray(raw.customExercises)) {
                return { ok: false, error: "Invalid backup: customExercises must be an array." };
            }
            const seenExIds = new Set();
            let dupCustomCount = 0;
            normalizedCustomExercises = [];
            for (let i = 0; i < raw.customExercises.length; i++) {
                const ex = raw.customExercises[i];
                if (!isPlainObject(ex)) {
                    return { ok: false, error: `Invalid custom exercise at index ${i}.` };
                }
                if (typeof ex.id !== "string" || !ex.id.trim() || ex.id.trim().length > 120) {
                    return { ok: false, error: `Invalid custom exercise id at index ${i}.` };
                }
                if (typeof ex.name !== "string" || !ex.name.trim() || ex.name.trim().length > 120) {
                    return { ok: false, error: `Invalid custom exercise name at index ${i}.` };
                }
                const id = ex.id.trim();
                if (seenExIds.has(id)) {
                    dupCustomCount++;
                    continue;
                }
                seenExIds.add(id);

                let split = "";
                if (ex.split !== undefined && ex.split !== null) {
                    if (typeof ex.split !== "string" || ex.split.trim().length > 60) {
                        return { ok: false, error: `Invalid custom exercise split at index ${i}.` };
                    }
                    split = ex.split.trim();
                }
                let muscle = "";
                if (ex.muscle !== undefined && ex.muscle !== null) {
                    if (typeof ex.muscle !== "string" || ex.muscle.trim().length > 60) {
                        return { ok: false, error: `Invalid custom exercise muscle at index ${i}.` };
                    }
                    muscle = ex.muscle.trim();
                }
                let equipment = "";
                if (ex.equipment !== undefined && ex.equipment !== null) {
                    if (typeof ex.equipment !== "string" || ex.equipment.trim().length > 60) {
                        return { ok: false, error: `Invalid custom exercise equipment at index ${i}.` };
                    }
                    equipment = ex.equipment.trim();
                }

                normalizedCustomExercises.push({
                    id,
                    name: ex.name.trim(),
                    split,
                    muscle,
                    equipment
                });
            }
            if (dupCustomCount > 0) {
                warnings.push(`Skipped ${dupCustomCount} duplicate custom exercise ID(s).`);
            }
        }

        const hasDayTypes = raw.dayTypes !== undefined;
        let normalizedDayTypes = null;
        if (hasDayTypes) {
            if (!Array.isArray(raw.dayTypes)) {
                return { ok: false, error: "Invalid backup: dayTypes must be an array." };
            }
            const seenDt = new Set();
            normalizedDayTypes = [];
            for (let i = 0; i < raw.dayTypes.length; i++) {
                const dt = raw.dayTypes[i];
                if (typeof dt !== "string" || !dt.trim() || dt.trim().length > 80) {
                    return { ok: false, error: `Invalid day type at index ${i}.` };
                }
                const clean = dt.trim();
                const key = clean.toLowerCase();
                if (!seenDt.has(key)) {
                    seenDt.add(key);
                    normalizedDayTypes.push(clean);
                }
            }
            if (normalizedDayTypes.length === 0) {
                return { ok: false, error: "Invalid backup: dayTypes cannot be empty." };
            }
        }

        const hasSettings = raw.settings !== undefined;
        let normalizedSettings = null;
        if (hasSettings) {
            if (!isPlainObject(raw.settings)) {
                return { ok: false, error: "Invalid backup: settings must be an object." };
            }
            normalizedSettings = sanitizeSettings(raw.settings);
        }

        return {
            ok: true,
            data: {
                workouts: normalizedWorkouts,
                customExercises: normalizedCustomExercises,
                dayTypes: normalizedDayTypes,
                settings: normalizedSettings
            },
            included: {
                workouts: true,
                customExercises: hasCustomExercises,
                dayTypes: hasDayTypes,
                settings: hasSettings
            },
            warnings
        };
    }

    function sanitizeCsvCell(value) {
        if (value == null) return `""`;
        if (typeof value === "number") {
            return Number.isFinite(value) ? `"${String(value)}"` : `""`;
        }
        let str = String(value);
        if (/^[=+\-@\t\r]/.test(str) || /^\s+[=+\-@]/.test(str)) {
            str = "'" + str;
        }
        return `"${str.replace(/"/g, '""')}"`;
    }

    function loadFromStorage() {
        try {
            const w = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORKOUTS) || "[]");
            if (Array.isArray(w)) {
                state.workouts = w.filter((item) => isPlainObject(item) && Array.isArray(item.exercises));
            }
        } catch (_) {
            state.workouts = [];
        }

        try {
            const ce = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_EXERCISES) || "[]");
            if (Array.isArray(ce)) {
                state.customExercises = ce
                    .filter((e) => isPlainObject(e) && typeof e.id === "string" && e.id.trim() && typeof e.name === "string" && e.name.trim())
                    .map((e) => ({
                        id: e.id.trim(),
                        name: e.name.trim(),
                        split: typeof e.split === "string" ? e.split.trim() : "",
                        muscle: typeof e.muscle === "string" ? e.muscle.trim() : "",
                        equipment: typeof e.equipment === "string" ? e.equipment.trim() : ""
                    }));
            }
        } catch (_) {
            state.customExercises = [];
        }

        try {
            const dt = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAY_TYPES) || "null");
            if (Array.isArray(dt) && dt.length > 0) {
                const seen = new Set();
                const cleaned = [];
                dt.forEach((item) => {
                    if (typeof item === "string" && item.trim()) {
                        const val = item.trim();
                        const k = val.toLowerCase();
                        if (!seen.has(k)) {
                            seen.add(k);
                            cleaned.push(val);
                        }
                    }
                });
                if (cleaned.length > 0) state.dayTypes = cleaned;
            }
        } catch (_) {
            state.dayTypes = [...DEFAULT_DAY_TYPES];
        }

        try {
            const st = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || "null");
            if (st && typeof st === "object") {
                state.settings = sanitizeSettings(st);
            }
        } catch (_) {
            // Keep defaults
        }

        try {
            const dr = JSON.parse(localStorage.getItem(STORAGE_KEYS.DRAFT) || "null");
            if (isPlainObject(dr) && Array.isArray(dr.exercises)) {
                const safeExercises = dr.exercises
                    .filter((ex) => isPlainObject(ex) && Array.isArray(ex.sets))
                    .map((ex) => ({
                        ...ex,
                        sets: ex.sets.filter((s) => isPlainObject(s))
                    }));
                state.draft = {
                    editingWorkoutId: typeof dr.editingWorkoutId === "string" && dr.editingWorkoutId ? dr.editingWorkoutId : null,
                    date: isValidISODate(dr.date) ? dr.date : getTodayISO(),
                    dayType: typeof dr.dayType === "string" && dr.dayType.trim() ? dr.dayType : (state.dayTypes[0] || "Upper A"),
                    notes: typeof dr.notes === "string" ? dr.notes : "",
                    exercises: safeExercises
                };
            }
        } catch (_) {
            // Keep fresh draft
        }

        recomputeAllWorkouts();
    }

    function saveWorkouts(workoutsToSave = state.workouts) {
        const ser = serializeForStorage(workoutsToSave);
        if (!ser.ok) return { ok: false, isQuota: false, error: ser.error };
        const res = safeSetStorageItem(STORAGE_KEYS.WORKOUTS, ser.json);
        if (res.ok) updateStorageReadout();
        return res;
    }

    function saveCustomExercises(customExercisesToSave = state.customExercises) {
        const ser = serializeForStorage(customExercisesToSave);
        if (!ser.ok) return { ok: false, isQuota: false, error: ser.error };
        const res = safeSetStorageItem(STORAGE_KEYS.CUSTOM_EXERCISES, ser.json);
        if (res.ok) updateStorageReadout();
        return res;
    }

    function saveDayTypes(dayTypesToSave = state.dayTypes) {
        const ser = serializeForStorage(dayTypesToSave);
        if (!ser.ok) return { ok: false, isQuota: false, error: ser.error };
        const res = safeSetStorageItem(STORAGE_KEYS.DAY_TYPES, ser.json);
        if (res.ok) updateStorageReadout();
        return res;
    }

    function saveSettings(settingsToSave = state.settings) {
        const ser = serializeForStorage(sanitizeSettings(settingsToSave));
        if (!ser.ok) return { ok: false, isQuota: false, error: ser.error };
        const res = safeSetStorageItem(STORAGE_KEYS.SETTINGS, ser.json);
        if (res.ok) updateStorageReadout();
        return res;
    }

    function saveDraft(draftToSave = state.draft) {
        const ser = serializeForStorage(draftToSave);
        if (!ser.ok) return { ok: false, isQuota: false, error: ser.error };
        const res = safeSetStorageItem(STORAGE_KEYS.DRAFT, ser.json);
        if (res.ok) draftSaveErrorActive = false;
        return res;
    }

    function calculateStorageKB() {
        try {
            let totalBytes = 0;
            Object.values(STORAGE_KEYS).forEach((k) => {
                const val = localStorage.getItem(k);
                if (val) totalBytes += (k.length + val.length) * 2;
            });
            return (totalBytes / 1024).toFixed(1);
        } catch (_) {
            return "?";
        }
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

    function computePrTypes(currMetrics, priorEntries) {
        if (!priorEntries || priorEntries.length === 0 || currMetrics.completedCount === 0) {
            return [];
        }
        const EPS = 0.01;
        let maxPriorWeight = 0;
        let maxPriorVolume = 0;
        let hasPriorBwSession = false;
        let maxPriorBwBestReps = 0;
        let maxPriorBwTotalReps = 0;
        let hasPriorAtOrAboveWeight = false;
        let maxPriorRepsAtOrAboveWeight = 0;

        priorEntries.forEach((p) => {
            if (p.topWeightKg > maxPriorWeight) maxPriorWeight = p.topWeightKg;
            if (p.volumeKg > maxPriorVolume) maxPriorVolume = p.volumeKg;
            if (p.topWeightKg === 0) {
                hasPriorBwSession = true;
                if (p.topWeightBestReps > maxPriorBwBestReps) maxPriorBwBestReps = p.topWeightBestReps;
                if (p.totalReps > maxPriorBwTotalReps) maxPriorBwTotalReps = p.totalReps;
            }
            if (currMetrics.topWeightKg > 0 && p.topWeightKg >= currMetrics.topWeightKg - EPS) {
                hasPriorAtOrAboveWeight = true;
                if (p.topWeightBestReps > maxPriorRepsAtOrAboveWeight) {
                    maxPriorRepsAtOrAboveWeight = p.topWeightBestReps;
                }
            }
        });

        const prTypes = [];
        if (currMetrics.topWeightKg > 0 && currMetrics.topWeightKg > maxPriorWeight + EPS) {
            prTypes.push("weight");
        }
        if (currMetrics.topWeightKg === 0 && hasPriorBwSession) {
            if (
                currMetrics.topWeightBestReps > maxPriorBwBestReps ||
                currMetrics.totalReps > maxPriorBwTotalReps
            ) {
                prTypes.push("reps");
            }
        } else if (currMetrics.topWeightKg > 0 && hasPriorAtOrAboveWeight) {
            if (currMetrics.topWeightBestReps > maxPriorRepsAtOrAboveWeight) {
                prTypes.push("reps");
            }
        }
        if (currMetrics.volumeKg > 0 && currMetrics.volumeKg > maxPriorVolume + EPS) {
            prTypes.push("volume");
        }
        return prTypes;
    }

    function evaluateAgainstHistory(currMetrics, priorEntries) {
        if (currMetrics.completedCount === 0) {
            return { status: "pending", statusDetail: "Complete sets to evaluate", isPR: false, prTypes: [] };
        }

        if (!priorEntries || priorEntries.length === 0) {
            return { status: "baseline", statusDetail: "First logged session", isPR: false, prTypes: [] };
        }

        const prev = priorEntries[priorEntries.length - 1];
        const EPS = 0.01;

        const weightDropPct = prev.topWeightKg > 0 ? (prev.topWeightKg - currMetrics.topWeightKg) / prev.topWeightKg : 0;
        const e1rmDropPct = prev.bestE1rmKg > 0 ? (prev.bestE1rmKg - currMetrics.bestE1rmKg) / prev.bestE1rmKg : 0;
        const substantialWeightDrop = weightDropPct >= SUBSTANTIAL_WEIGHT_DROP - RATIO_EPS;
        const substantialE1rmDrop = e1rmDropPct >= SUBSTANTIAL_E1RM_DROP - RATIO_EPS;

        if (substantialWeightDrop || substantialE1rmDrop) {
            const reasons = [];
            if (substantialWeightDrop) {
                reasons.push(`${formatSignedWeight(currMetrics.topWeightKg - prev.topWeightKg)} top weight (-${Math.round(weightDropPct * 100)}%)`);
            }
            if (substantialE1rmDrop) {
                reasons.push(`${formatSignedWeight(currMetrics.bestE1rmKg - prev.bestE1rmKg)} Est. 1RM (-${Math.round(e1rmDropPct * 100)}%)`);
            }
            const volDelta = currMetrics.volumeKg - prev.volumeKg;
            const volNote = volDelta > EPS ? ` (volume ${formatSignedVolume(volDelta)} did not offset drop)` : "";
            return {
                status: "dropped",
                statusDetail: `${reasons.join(" & ")} vs last${volNote}`,
                isPR: false,
                prTypes: []
            };
        }

        const beatWeight = currMetrics.topWeightKg > prev.topWeightKg + EPS;
        const sameWeightMoreReps =
            Math.abs(currMetrics.topWeightKg - prev.topWeightKg) <= EPS &&
            currMetrics.topWeightBestReps > prev.topWeightBestReps;
        const beatE1rm = currMetrics.bestE1rmKg > prev.bestE1rmKg + EPS;
        const bodyweightMoreReps =
            currMetrics.topWeightKg === 0 &&
            prev.topWeightKg === 0 &&
            (currMetrics.topWeightBestReps > prev.topWeightBestReps || currMetrics.totalReps > prev.totalReps);
        const beatVolume =
            currMetrics.volumeKg > prev.volumeKg + EPS &&
            currMetrics.topWeightKg >= prev.topWeightKg - EPS &&
            currMetrics.bestE1rmKg >= prev.bestE1rmKg - EPS;

        if (beatWeight || sameWeightMoreReps || beatE1rm || bodyweightMoreReps || beatVolume) {
            let detail = "";
            if (beatWeight) {
                detail = `${formatSignedWeight(currMetrics.topWeightKg - prev.topWeightKg)} top weight vs last`;
            } else if (sameWeightMoreReps) {
                detail = `+${currMetrics.topWeightBestReps - prev.topWeightBestReps} reps at ${formatWeight(currMetrics.topWeightKg)}`;
            } else if (beatE1rm) {
                detail = `${formatSignedWeight(currMetrics.bestE1rmKg - prev.bestE1rmKg)} Est. 1RM vs last`;
            } else if (bodyweightMoreReps) {
                detail = `+${currMetrics.totalReps - prev.totalReps} total reps vs last`;
            } else {
                detail = `${formatSignedVolume(currMetrics.volumeKg - prev.volumeKg)} volume vs last`;
            }
            const prTypes = computePrTypes(currMetrics, priorEntries);
            return { status: "improved", statusDetail: detail, isPR: prTypes.length > 0, prTypes };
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
                    statusDetail: `Plateau: stuck ${stuckStreak} sessions at ${formatWeight(currMetrics.topWeightKg)} Ã— ${currMetrics.topWeightBestReps}`,
                    isPR: false,
                    prTypes: []
                };
            }
            return {
                status: "matched",
                statusDetail: `Matched last session (${formatWeight(prev.topWeightKg)} Ã— ${prev.topWeightBestReps})`,
                isPR: false,
                prTypes: []
            };
        }

        let dropDetail = "";
        if (currMetrics.topWeightKg < prev.topWeightKg - EPS) {
            dropDetail = `${formatSignedWeight(currMetrics.topWeightKg - prev.topWeightKg)} top weight vs last (${formatWeight(prev.topWeightKg)})`;
        } else if (currMetrics.topWeightBestReps < prev.topWeightBestReps) {
            dropDetail = `${currMetrics.topWeightBestReps - prev.topWeightBestReps} reps at ${formatWeight(currMetrics.topWeightKg)} vs last`;
        } else if (currMetrics.volumeKg < prev.volumeKg - EPS) {
            dropDetail = `${formatSignedVolume(currMetrics.volumeKg - prev.volumeKg)} volume vs last`;
        } else {
            dropDetail = `${currMetrics.totalReps - prev.totalReps} total reps vs last`;
        }

        return {
            status: "dropped",
            statusDetail: dropDetail,
            isPR: false,
            prTypes: []
        };
    }

    function recomputeWorkoutsList(list) {
        const ordered = sortWorkoutsChronologically(
            list.map((workout) => ({
                ...workout,
                exercises: (workout.exercises || []).map((ex) => ({
                    ...ex,
                    sets: Array.isArray(ex.sets) ? ex.sets.map((s) => ({ ...s })) : []
                }))
            }))
        );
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
                ex.prTypes = evalResult.prTypes || [];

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

        return ordered.reverse();
    }

    function recomputeAllWorkouts() {
        state.workouts = recomputeWorkoutsList(state.workouts);
    }

    function getPriorEntriesForDraft(exerciseId) {
        const ordered = sortWorkoutsChronologically(state.workouts);
        const editingWorkout = state.draft.editingWorkoutId
            ? state.workouts.find((item) => item.id === state.draft.editingWorkoutId)
            : null;
        const editingCreatedAt = editingWorkout && typeof editingWorkout.createdAt === "number"
            ? editingWorkout.createdAt
            : null;
        const list = [];
        for (const w of ordered) {
            if (state.draft.editingWorkoutId && w.id === state.draft.editingWorkoutId) continue;
            if (w.date > state.draft.date) continue;
            if (editingCreatedAt !== null && w.date === state.draft.date && (w.createdAt || 0) >= editingCreatedAt) {
                continue;
            }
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

    function isWakeLockActive(sentinel = state.wakeLockSentinel) {
        return Boolean(sentinel && sentinel.released !== true);
    }

    function syncWakeLockUI(active = isWakeLockActive()) {
        const pillBtn = typeof document !== "undefined" ? document.getElementById("wakeLockBtn") : null;
        const pillLabel = typeof document !== "undefined" ? document.getElementById("wakeLockLabel") : null;
        const settingsToggle = typeof document !== "undefined" ? document.getElementById("wakeLockSettingsToggle") : null;

        if (pillBtn) {
            pillBtn.classList.toggle("active", active);
            pillBtn.setAttribute("aria-pressed", active ? "true" : "false");
        }
        if (pillLabel) {
            pillLabel.textContent = active ? "Awake ON" : "Awake";
        }
        if (settingsToggle) {
            settingsToggle.checked = Boolean(state.settings.keepScreenOn);
        }
    }

    async function acquireWakeLock(opts = {}) {
        const silent = Boolean(opts.silent);
        if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
            syncWakeLockUI(false);
            if (!silent) showToast("Wake Lock requires HTTPS on Chrome/Samsung Internet.");
            return false;
        }
        if (isWakeLockActive()) {
            syncWakeLockUI(true);
            return true;
        }
        if (state.inFlightWakeLockPromise) {
            return state.inFlightWakeLockPromise;
        }

        state.inFlightWakeLockPromise = (async () => {
            try {
                const sentinel = await navigator.wakeLock.request("screen");
                state.wakeLockSentinel = sentinel;
                syncWakeLockUI(true);

                sentinel.addEventListener("release", (event) => {
                    if (event && event.target && event.target !== state.wakeLockSentinel) return;
                    if (state.wakeLockSentinel === sentinel) {
                        state.wakeLockSentinel = null;
                    }
                    syncWakeLockUI(false);
                    if (typeof document !== "undefined" && document.visibilityState === "visible" && state.settings.keepScreenOn) {
                        showToast("Screen Wake Lock paused by device â€” will retry when you return.");
                    }
                });
                return true;
            } catch (_) {
                state.wakeLockSentinel = null;
                syncWakeLockUI(false);
                if (!silent) {
                    showToast("Could not enable Wake Lock (needs HTTPS & active screen).");
                }
                return false;
            } finally {
                state.inFlightWakeLockPromise = null;
            }
        })();

        return state.inFlightWakeLockPromise;
    }

    async function setWakeLock(enable, opts = {}) {
        const persistPreference = opts.persistPreference !== false;
        const silent = Boolean(opts.silent);
        const prevKeepScreenOn = state.settings.keepScreenOn;

        if (!enable) {
            state.settings.keepScreenOn = false;
            if (state.wakeLockSentinel) {
                const current = state.wakeLockSentinel;
                state.wakeLockSentinel = null;
                try {
                    await current.release();
                } catch (_) { }
            }
            syncWakeLockUI(false);
            if (persistPreference) {
                const saveRes = saveSettings(state.settings);
                if (!saveRes.ok) {
                    state.settings.keepScreenOn = prevKeepScreenOn;
                    syncWakeLockUI(isWakeLockActive());
                    showToast(formatStorageError(saveRes, "save Wake Lock preference"));
                }
            }
            return;
        }

        state.settings.keepScreenOn = true;
        if (persistPreference) {
            const saveRes = saveSettings(state.settings);
            if (!saveRes.ok) {
                state.settings.keepScreenOn = prevKeepScreenOn;
                syncWakeLockUI(isWakeLockActive());
                showToast(formatStorageError(saveRes, "save Wake Lock preference"));
                return;
            }
        }
        await acquireWakeLock({ silent });
    }

    if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible" && state.settings.keepScreenOn && !isWakeLockActive()) {
                acquireWakeLock({ silent: true });
            }
        });
    }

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
                showToast("Rest finished â€” next set!");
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
            html += `<span class="badge badge-green">â†‘ Improved Â· ${escapeHtml(detail)}</span>`;
        } else if (status === "matched") {
            html += `<span class="badge badge-yellow">= Matched Â· ${escapeHtml(detail)}</span>`;
        } else if (status === "plateau") {
            html += `<span class="badge badge-red">â†“ Plateau Alert Â· ${escapeHtml(detail)}</span>`;
        } else if (status === "dropped") {
            html += `<span class="badge badge-red">â†“ Did Not Improve Â· ${escapeHtml(detail)}</span>`;
        } else if (status === "baseline") {
            html += `<span class="badge badge-blue">Baseline Â· First Session</span>`;
        }
        if (isPR) {
            const labels = { weight: "â˜… Weight PR", reps: "â˜… Rep PR", volume: "â˜… Volume PR" };
            const types = Array.isArray(arguments[3]) && arguments[3].length > 0 ? arguments[3] : ["PR"];
            types.forEach((t) => {
                html += `<span class="badge badge-green">${escapeHtml(labels[t] || `â˜… ${t}`)}</span>`;
            });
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
        const unit = escapeHtml(state.settings.unit);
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
                        .map((s) => `${formatNum(kgToDisplay(s.weightKg))}Ã—${s.reps}`)
                        .join(", ")
                    : "";

                const lastBarHtml = last
                    ? `<div class="last-time-bar">
              <div class="last-time-text">
                Last (${escapeHtml(last.date)} Â· ${escapeHtml(last.dayType)}): <strong>${escapeHtml(lastSummary)} ${unit}</strong>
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
                <button type="button" class="check-set-btn ${set.completed ? "checked" : ""}" data-action="toggle-set" data-ex-idx="${exIdx}" data-set-idx="${setIdx}" aria-label="Complete set">âœ“</button>
                <button type="button" class="del-set-btn" data-action="delete-set" data-ex-idx="${exIdx}" data-set-idx="${setIdx}" aria-label="Delete set">Ã—</button>
              </div>
            `;
                    })
                    .join("");

                return `
          <article class="exercise-card" data-ex-idx="${exIdx}">
            <div class="ex-card-header">
              <div>
                <h3 class="ex-title">${escapeHtml(ex.name)}</h3>
                <div class="ex-meta">${escapeHtml(ex.split)} Â· ${escapeHtml(ex.muscle)} Â· ${escapeHtml(ex.equipment || "Gym")}</div>
              </div>
              <button type="button" class="btn-mini btn-mini-danger" data-action="remove-exercise" data-ex-idx="${exIdx}">Remove</button>
            </div>

            <div class="ex-badges">${renderStatusBadgeHtml(evalRes.status, evalRes.statusDetail, evalRes.isPR, evalRes.prTypes)}</div>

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
                Est. 1RM: <strong>${metrics.bestE1rmKg > 0 ? formatWeight(metrics.bestE1rmKg) : "-"}</strong> Â· Vol: <strong>${formatVolume(metrics.volumeKg)}</strong>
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
            ? `<span class="picker-item-last">Last: ${formatWeight(last.topWeightKg)} Ã— ${last.topWeightBestReps}</span>`
            : `<span class="picker-item-last">New</span>`;

        return `
      <button type="button" class="picker-item" data-pick-id="${escapeHtml(ex.id)}">
        <div>
          <span class="picker-item-name">${escapeHtml(ex.name)}</span>
          <span class="picker-item-meta">${escapeHtml(ex.equipment)} Â· ${escapeHtml(ex.muscle)}</span>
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
              <span>â˜… Recently Used</span>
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
        const defaultWeightKg = last ? last.topWeightKg : (exDef.equipment === "Bodyweight" ? 0 : 20);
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

        const draftRes = saveDraft();
        closeExercisePicker();
        renderLogView();
        triggerHaptic(18);
        if (draftRes.ok) {
            showToast(`Added ${exDef.name}`);
        } else {
            notifyDraftSaveFailure(draftRes);
            showToast(`Added ${exDef.name} in memory only â€” NOT saved to phone storage!`);
        }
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
            showToast("Check off (âœ“) at least one completed set before saving.");
            return;
        }

        const isEditing = Boolean(state.draft.editingWorkoutId);
        let candidateWorkouts;

        if (isEditing) {
            candidateWorkouts = state.workouts.map((w) =>
                w.id === state.draft.editingWorkoutId
                    ? {
                        ...w,
                        date: state.draft.date,
                        dayType: state.draft.dayType,
                        notes: state.draft.notes.trim(),
                        exercises: cleanedExercises
                    }
                    : w
            );
        } else {
            candidateWorkouts = [
                ...state.workouts,
                {
                    id: `w_${Date.now()}`,
                    createdAt: Date.now(),
                    date: state.draft.date,
                    dayType: state.draft.dayType,
                    notes: state.draft.notes.trim(),
                    exercises: cleanedExercises
                }
            ];
        }

        const nextWorkouts = recomputeWorkoutsList(candidateWorkouts);
        const saveRes = saveWorkouts(nextWorkouts);
        if (!saveRes.ok) {
            showToast(formatStorageError(saveRes, "save workout (your draft was kept intact)"));
            return;
        }

        state.workouts = nextWorkouts;

        const nextDayMap = {
            "Upper A": "Lower A",
            "Lower A": "Upper B",
            "Upper B": "Lower B",
            "Lower B": "Upper A"
        };
        const nextDay = nextDayMap[state.draft.dayType] && state.dayTypes.includes(nextDayMap[state.draft.dayType])
            ? nextDayMap[state.draft.dayType]
            : state.draft.dayType;

        const nextDraft = {
            editingWorkoutId: null,
            date: getTodayISO(),
            dayType: nextDay,
            notes: "",
            exercises: []
        };
        const draftRes = saveDraft(nextDraft);
        state.draft = nextDraft;
        renderLogView();
        triggerHaptic([30, 40, 40]);
        if (draftRes.ok) {
            showToast(isEditing ? "Workout updated!" : "Workout saved! Check Progress for alerts.");
        } else {
            showToast("Workout saved, but draft could not be cleared from storage â€” avoid saving a duplicate!");
        }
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

        const unit = escapeHtml(state.settings.unit);
        listEl.innerHTML = filtered
            .map((w) => {
                const hasDrop = (w.exercises || []).some((e) => e.status === "dropped" || e.status === "plateau");
                const hasImprove = (w.exercises || []).some((e) => e.status === "improved");

                let workoutBadge = `<span class="badge badge-neutral">Logged</span>`;
                if (hasDrop) workoutBadge = `<span class="badge badge-red">â†“ Attention Needed</span>`;
                else if (hasImprove) workoutBadge = `<span class="badge badge-green">â†‘ Progressed</span>`;

                const exHtml = (w.exercises || [])
                    .map((e) => {
                        const setStr = (e.sets || [])
                            .map((s) => `${formatNum(kgToDisplay(s.weightKg))}Ã—${s.reps}`)
                            .join(", ");

                        let miniBadge = "";
                        if (e.status === "improved") miniBadge = `<span class="badge badge-green">â†‘</span>`;
                        else if (e.status === "matched") miniBadge = `<span class="badge badge-yellow">=</span>`;
                        else if (e.status === "dropped" || e.status === "plateau") miniBadge = `<span class="badge badge-red">â†“</span>`;
                        if (e.isPR) { const compactMap = { weight: "W PR", reps: "R PR", volume: "V PR" }; const types = Array.isArray(e.prTypes) && e.prTypes.length > 0 ? e.prTypes : ["PR"]; types.forEach((t) => { miniBadge += ` <span class="badge badge-green">${escapeHtml(compactMap[t] || t)}</span>`; }); }

                        return `
              <div class="history-ex-item">
                <div class="history-ex-row">
                  <span class="history-ex-name">${escapeHtml(e.name)}</span>
                  <span>${miniBadge}</span>
                </div>
                <div class="history-ex-sets">${escapeHtml(setStr)} ${unit} Â· Est. 1RM: ${e.bestE1rmKg > 0 ? formatWeight(e.bestE1rmKg) : "-"}</div>
              </div>
            `;
                    })
                    .join("");

                return `
          <article class="history-card">
            <div class="history-top">
              <div>
                <div class="history-day">${escapeHtml(w.dayType)}</div>
                <div class="history-date">${escapeHtml(w.date)} Â· Vol: ${formatVolume(w.totalVolumeKg)}</div>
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

        const nextDraft = {
            editingWorkoutId: w.id,
            date: w.date,
            dayType: w.dayType,
            notes: w.notes || "",
            exercises: JSON.parse(JSON.stringify(w.exercises || []))
        };
        const draftRes = saveDraft(nextDraft);
        if (!draftRes.ok) {
            showToast(formatStorageError(draftRes, "open workout in editor"));
            return;
        }
        state.draft = nextDraft;
        renderLogView();
        switchTab("log");
        showToast(`Editing ${w.dayType} (${w.date})`);
    }

    function deleteWorkout(workoutId) {
        if (!confirm("Delete this saved workout? This cannot be undone.")) return;
        const nextWorkouts = recomputeWorkoutsList(state.workouts.filter((w) => w.id !== workoutId));
        const saveRes = saveWorkouts(nextWorkouts);
        if (!saveRes.ok) {
            showToast(formatStorageError(saveRes, "delete workout"));
            renderHistory();
            return;
        }
        state.workouts = nextWorkouts;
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
                            ? ` Â· ${formatSignedWeight(item.bestGapKg)} below all-time best (${formatWeight(item.bestPriorWeight)})`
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
                let sym = "â€¢";
                if (e.status === "improved") { dotClass = "badge-green"; sym = "â†‘"; }
                else if (e.status === "matched") { dotClass = "badge-yellow"; sym = "="; }
                else if (e.status === "dropped" || e.status === "plateau") { dotClass = "badge-red"; sym = "â†“"; }

                return `
          <div class="mini-history-row">
            <div>
              <strong>${escapeHtml(e.date)}</strong> <span class="text-muted">(${escapeHtml(e.dayType)})</span>
            </div>
            <div>
              ${formatWeight(e.topWeightKg)} Ã— ${e.topWeightBestReps} Â· 1RM ${e.bestE1rmKg > 0 ? formatWeight(e.bestE1rmKg) : "-"}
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
        const latestBadge = `<text x="${W - padR}" y="12" fill="#93c5fd" font-size="10" font-weight="700" text-anchor="end">Latest: ${formatNum(latest.val)} ${escapeHtml(unit)}</text>`;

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
            statusText.textContent = "Ready to install on your phone's home screen in one tap.";
        } else {
            btn.classList.add("hidden");
            statusText.textContent = "To install: tap Chrome's menu (â‹®) â†’ Install app, or tap the + icon in Samsung Internet's address bar.";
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

    function formatTimestampForFilename(date = new Date()) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");
        const hh = String(date.getHours()).padStart(2, "0");
        const mm = String(date.getMinutes()).padStart(2, "0");
        const ss = String(date.getSeconds()).padStart(2, "0");
        return `${y}-${m}-${d}-${hh}${mm}${ss}`;
    }

    function buildBackupPayload() {
        return {
            app: "Get Bigger",
            version: 2,
            exportedAt: new Date().toISOString(),
            settings: sanitizeSettings(state.settings),
            dayTypes: state.dayTypes,
            customExercises: state.customExercises,
            workouts: state.workouts
        };
    }

    function generateAndDownloadSafetyBackup(payload) {
        let url = null;
        let anchor = null;
        try {
            const serialized = JSON.stringify(payload, null, 2);
            if (typeof serialized !== "string" || serialized.length === 0) {
                return { ok: false, error: "Serialized safety backup was empty." };
            }
            const filename = `get-bigger-pre-import-safety-${formatTimestampForFilename()}.json`;
            const blob = new Blob([serialized], { type: "application/json" });
            if (!blob || blob.size === 0) {
                return { ok: false, error: "Generated safety backup blob was empty." };
            }
            url = URL.createObjectURL(blob);
            if (!url) {
                return { ok: false, error: "Could not create download URL for safety backup." };
            }
            anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = filename;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            anchor = null;
            setTimeout(() => {
                try { URL.revokeObjectURL(url); } catch (_) { }
            }, 1000);
            return { ok: true, filename };
        } catch (err) {
            if (anchor && anchor.parentNode) {
                try { anchor.parentNode.removeChild(anchor); } catch (_) { }
            }
            if (url) {
                try { URL.revokeObjectURL(url); } catch (_) { }
            }
            return { ok: false, error: (err && err.message) || "Failed to generate safety backup." };
        }
    }

    function buildImportScopeSummary(result) {
        const { data, included, warnings } = result;
        const preview = summarizeBackupPayload(data);
        const spanText = preview.dateRange ? `${preview.dateRange.start} to ${preview.dateRange.end}` : "none";
        const isPartial = !included.customExercises || !included.dayTypes || !included.settings;
        const lines = [
            isPartial ? "Partial Backup Import â€” Review Changes" : "Replace Backup Data â€” Review Changes",
            "",
            `- Workouts: REPLACE ${state.workouts.length} existing with ${data.workouts.length} from backup (v${preview.version}, span: ${spanText}).`
        ];

        if (included.customExercises) {
            lines.push(`- Custom exercises: REPLACE ${state.customExercises.length} existing with ${data.customExercises.length} from backup.`);
        } else {
            lines.push(`- Custom exercises: NOT included in backup â€” your ${state.customExercises.length} existing custom exercises will be RETAINED.`);
        }

        if (included.dayTypes) {
            lines.push(`- Day types: REPLACE ${state.dayTypes.length} existing with ${data.dayTypes.length} from backup.`);
        } else {
            lines.push(`- Day types: NOT included in backup â€” your ${state.dayTypes.length} existing day types will be RETAINED.`);
        }

        if (included.settings) {
            lines.push(`- Settings: REPLACE with sanitized values from backup (${data.settings.unit}, haptics: ${data.settings.haptics ? "on" : "off"}, keepScreenOn: ${data.settings.keepScreenOn ? "on" : "off"}).`);
        } else {
            lines.push("- Settings: NOT included in backup â€” your current settings will be RETAINED.");
        }

        if (state.draft.editingWorkoutId) {
            lines.push("- Active draft edit mode will be exited (unsaved draft exercises kept on screen).");
        }
        if (warnings.length > 0) {
            lines.push("", "Notes:", ...warnings.map((w) => `â€¢ ${w}`));
        }
        if (isPartial) {
            lines.push("", "Note: Because some categories are omitted, this is NOT a complete replacement of all data.");
        }
        lines.push("", "Continue to the safety backup step?");
        return { message: lines.join("\n"), isPartial };
    }

    function exportJsonBackup() {
        try {
            const payload = buildBackupPayload();
            downloadFile(`get-bigger-backup-${getTodayISO()}.json`, JSON.stringify(payload, null, 2), "application/json");
            showToast("JSON backup downloaded!");
        } catch (_) {
            showToast("Could not generate JSON backup.");
        }
    }

    function exportCsvSpreadsheet() {
        const rows = [CSV_HEADERS];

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
            .map((r) => r.map(sanitizeCsvCell).join(","))
            .join("\n");

        downloadFile(`get-bigger-workouts-${getTodayISO()}.csv`, csvText, "text/csv;charset=utf-8");
        showToast("CSV spreadsheet downloaded!");
    }

    function handleImportJsonFile(file) {
        if (!file) return;
        if (typeof file.size === "number" && file.size > MAX_BACKUP_FILE_BYTES) {
            showToast("Backup file is too large (max 10 MB). Import cancelled.");
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => {
            showToast("Could not read JSON file. Existing data was not changed.");
        };
        reader.onload = (e) => {
            // Step 1: Parse & validate complete backup BEFORE touching any data
            let parsed;
            try {
                parsed = JSON.parse(e.target.result);
            } catch (_) {
                showToast("Invalid JSON syntax. Existing data was not changed.");
                return;
            }

            const validation = validateAndNormalizeBackup(parsed);
            if (!validation.ok) {
                showToast(`Import cancelled: ${validation.error}`);
                return;
            }

            // Step 2: Explicit Replace vs. Retained category confirmation
            const scopeSummary = buildImportScopeSummary(validation);
            if (!confirm(scopeSummary.message)) {
                showToast("Import cancelled â€” existing data was NOT modified.");
                return;
            }

            // Step 3: Mandatory safety backup + pause for user verification in Downloads
            const hasExistingData = state.workouts.length > 0 || state.customExercises.length > 0;
            let safetyFilename = null;
            if (hasExistingData) {
                const safetyRes = generateAndDownloadSafetyBackup(buildBackupPayload());
                if (!safetyRes.ok) {
                    showToast("Import cancelled: could not generate safety backup. Your existing data was NOT changed.");
                    return;
                }
                safetyFilename = safetyRes.filename;

                const verified = confirm(
                    `Safety backup download triggered:\n` +
                    `${safetyFilename}\n\n` +
                    `Please open your Downloads folder and confirm this file is visible and saved before continuing.\n\n` +
                    `Press OK ONLY if you can verify the backup file. Press Cancel to keep all existing data untouched.`
                );
                if (!verified) {
                    showToast("Import cancelled â€” existing data was NOT modified.");
                    return;
                }
            }

            // Step 4: Prepare serialized writes (WORKOUTS first, only replaced categories + draft edit exit)
            const nextWorkouts = recomputeWorkoutsList(validation.data.workouts);
            const entries = [];

            const wSer = serializeForStorage(nextWorkouts);
            if (!wSer.ok) {
                showToast("Import cancelled: could not serialize workouts. Existing data was not changed.");
                return;
            }
            entries.push({ key: STORAGE_KEYS.WORKOUTS, value: wSer.json });

            if (validation.included.customExercises) {
                const ceSer = serializeForStorage(validation.data.customExercises);
                if (!ceSer.ok) {
                    showToast("Import cancelled: could not serialize custom exercises.");
                    return;
                }
                entries.push({ key: STORAGE_KEYS.CUSTOM_EXERCISES, value: ceSer.json });
            }

            if (validation.included.dayTypes) {
                const dtSer = serializeForStorage(validation.data.dayTypes);
                if (!dtSer.ok) {
                    showToast("Import cancelled: could not serialize day types.");
                    return;
                }
                entries.push({ key: STORAGE_KEYS.DAY_TYPES, value: dtSer.json });
            }

            if (validation.included.settings) {
                const stSer = serializeForStorage(validation.data.settings);
                if (!stSer.ok) {
                    showToast("Import cancelled: could not serialize settings.");
                    return;
                }
                entries.push({ key: STORAGE_KEYS.SETTINGS, value: stSer.json });
            }

            const exitingEditMode = Boolean(state.draft.editingWorkoutId);
            const nextDraft = exitingEditMode ? { ...state.draft, editingWorkoutId: null } : state.draft;
            if (exitingEditMode) {
                const drSer = serializeForStorage(nextDraft);
                if (!drSer.ok) {
                    showToast("Import cancelled: could not serialize draft state.");
                    return;
                }
                entries.push({ key: STORAGE_KEYS.DRAFT, value: drSer.json });
            }

            const commitRes = commitStorageUpdates(entries);
            if (!commitRes.ok) {
                if (commitRes.partialFailure) {
                    const safetyNote = safetyFilename ? `Safety backup file: ${safetyFilename}` : "";
                    reportPartialStorageFailure("Backup import", commitRes, safetyNote);
                } else {
                    showToast(formatStorageError(commitRes, "import backup (previous data was restored)"));
                }
                return;
            }

            // Only update live in-memory state after ALL writes succeeded
            state.workouts = nextWorkouts;
            if (validation.included.customExercises) state.customExercises = validation.data.customExercises;
            if (validation.included.dayTypes) state.dayTypes = validation.data.dayTypes;
            if (validation.included.settings) state.settings = validation.data.settings;
            if (exitingEditMode) state.draft = nextDraft;

            updateStorageReadout();
            renderLogView();
            renderSettings();

            const retained = [];
            if (!validation.included.customExercises) retained.push("custom exercises");
            if (!validation.included.dayTypes) retained.push("day types");
            if (!validation.included.settings) retained.push("settings");
            const retainedNote = retained.length > 0 ? ` (existing ${retained.join(", ")} retained)` : "";
            const editNote = exitingEditMode ? " Exited edit mode." : "";
            showToast(`Imported ${state.workouts.length} workouts${retainedNote}.${editNote}`);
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
            const draftRes = saveDraft();
            if (!draftRes.ok) notifyDraftSaveFailure(draftRes);
        });

        document.getElementById("workoutDate").addEventListener("change", (e) => {
            state.draft.date = e.target.value || getTodayISO();
            const draftRes = saveDraft();
            if (!draftRes.ok) notifyDraftSaveFailure(draftRes);
            renderLogView();
        });

        document.getElementById("workoutNotes").addEventListener("input", (e) => {
            state.draft.notes = e.target.value;
            const draftRes = saveDraft();
            if (!draftRes.ok) notifyDraftSaveFailure(draftRes);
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

            let copiedLast = false;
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
                    copiedLast = true;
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

            const draftRes = saveDraft();
            renderLogView();
            if (!draftRes.ok) {
                if (copiedLast) {
                    showToast("Copied in memory only â€” NOT saved to phone storage!");
                } else {
                    notifyDraftSaveFailure(draftRes);
                }
            } else if (copiedLast) {
                showToast("Copied last session's sets.");
            }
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
            const draftRes = saveDraft();
            if (!draftRes.ok) notifyDraftSaveFailure(draftRes);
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
            const nextDraft = {
                ...state.draft,
                editingWorkoutId: null,
                exercises: [],
                notes: ""
            };
            const draftRes = saveDraft(nextDraft);
            if (!draftRes.ok) {
                showToast(formatStorageError(draftRes, "clear draft (draft kept intact)"));
                return;
            }
            state.draft = nextDraft;
            renderLogView();
            showToast("Draft cleared.");
        });

        document.getElementById("cancelEditBtn").addEventListener("click", () => {
            const nextDraft = {
                editingWorkoutId: null,
                date: getTodayISO(),
                dayType: state.dayTypes[0] || "Upper A",
                notes: "",
                exercises: []
            };
            const draftRes = saveDraft(nextDraft);
            if (!draftRes.ok) {
                showToast(formatStorageError(draftRes, "cancel edit (draft kept intact)"));
                return;
            }
            state.draft = nextDraft;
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

            const nextCustom = [...state.customExercises, newEx];
            const saveRes = saveCustomExercises(nextCustom);
            if (!saveRes.ok) {
                showToast(formatStorageError(saveRes, "save custom exercise (form kept open)"));
                return;
            }
            state.customExercises = nextCustom;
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
                const nextUnit = btn.dataset.unit === "lb" ? "lb" : "kg";
                const nextSettings = { ...state.settings, unit: nextUnit };
                const saveRes = saveSettings(nextSettings);
                if (!saveRes.ok) {
                    renderSettings();
                    showToast(formatStorageError(saveRes, "save unit preference"));
                    return;
                }
                state.settings = sanitizeSettings(nextSettings);
                renderSettings();
                renderLogView();
                showToast(`Switched unit to ${state.settings.unit}`);
            });
        });

        document.getElementById("hapticsToggle").addEventListener("change", (e) => {
            const prevVal = state.settings.haptics;
            const nextVal = e.target.checked;
            const nextSettings = { ...state.settings, haptics: nextVal };
            const saveRes = saveSettings(nextSettings);
            if (!saveRes.ok) {
                e.target.checked = prevVal;
                showToast(formatStorageError(saveRes, "save haptics preference"));
                return;
            }
            state.settings = sanitizeSettings(nextSettings);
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
            const lowerVal = val.toLowerCase();
            if (state.dayTypes.some((dt) => dt.toLowerCase() === lowerVal)) {
                showToast("That day type already exists.");
                return;
            }
            const nextDayTypes = [...state.dayTypes, val];
            const saveRes = saveDayTypes(nextDayTypes);
            if (!saveRes.ok) {
                showToast(formatStorageError(saveRes, "add day type (input kept intact)"));
                return;
            }
            state.dayTypes = nextDayTypes;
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
                const cleanLower = clean.toLowerCase();
                if (state.dayTypes.some((dt, i) => i !== idx && dt.toLowerCase() === cleanLower)) {
                    showToast("Another day type with that name already exists.");
                    return;
                }
                const nextDayTypes = state.dayTypes.map((dt, i) => (i === idx ? clean : dt));
                const nextWorkouts = state.workouts.map((w) => (w.dayType === oldName ? { ...w, dayType: clean } : w));
                const draftAffected = state.draft.dayType === oldName;
                const nextDraft = draftAffected ? { ...state.draft, dayType: clean } : state.draft;

                const wSer = serializeForStorage(nextWorkouts);
                const dtSer = serializeForStorage(nextDayTypes);
                if (!wSer.ok || !dtSer.ok) {
                    showToast("Could not serialize updated day types.");
                    return;
                }
                const entries = [
                    { key: STORAGE_KEYS.WORKOUTS, value: wSer.json },
                    { key: STORAGE_KEYS.DAY_TYPES, value: dtSer.json }
                ];
                if (draftAffected) {
                    const drSer = serializeForStorage(nextDraft);
                    if (!drSer.ok) {
                        showToast("Could not serialize updated draft.");
                        return;
                    }
                    entries.push({ key: STORAGE_KEYS.DRAFT, value: drSer.json });
                }

                const commitRes = commitStorageUpdates(entries);
                if (!commitRes.ok) {
                    if (commitRes.partialFailure) {
                        reportPartialStorageFailure("Day type rename", commitRes);
                    } else {
                        showToast(formatStorageError(commitRes, "rename day type (previous data was restored)"));
                    }
                    return;
                }

                state.dayTypes = nextDayTypes;
                state.workouts = nextWorkouts;
                if (draftAffected) state.draft = nextDraft;
                updateStorageReadout();
                populateDayTypeSelects();
                renderSettings();
                showToast(`Renamed to "${clean}"`);
            } else if (btn.dataset.dtAction === "delete") {
                if (state.dayTypes.length <= 1) {
                    showToast("Keep at least one workout day type.");
                    return;
                }
                const affectedCount = state.workouts.filter((w) => w.dayType === oldName).length; const warnText = affectedCount > 0 ? `Remove "${oldName}" from your split list? ${affectedCount} saved workout${affectedCount === 1 ? "" : "s"} will keep their label and will NOT be deleted.` : `Remove "${oldName}" from your split list?`; if (!confirm(warnText)) return;
                const nextDayTypes = state.dayTypes.filter((_, i) => i !== idx);
                const draftAffected = state.draft.dayType === oldName;
                const nextDraft = draftAffected ? { ...state.draft, dayType: nextDayTypes[0] } : state.draft;

                const dtSer = serializeForStorage(nextDayTypes);
                if (!dtSer.ok) {
                    showToast("Could not serialize day types.");
                    return;
                }
                const entries = [{ key: STORAGE_KEYS.DAY_TYPES, value: dtSer.json }];
                if (draftAffected) {
                    const drSer = serializeForStorage(nextDraft);
                    if (!drSer.ok) {
                        showToast("Could not serialize updated draft.");
                        return;
                    }
                    entries.push({ key: STORAGE_KEYS.DRAFT, value: drSer.json });
                }

                const commitRes = commitStorageUpdates(entries);
                if (!commitRes.ok) {
                    if (commitRes.partialFailure) {
                        reportPartialStorageFailure("Day type removal", commitRes);
                    } else {
                        showToast(formatStorageError(commitRes, "remove day type (previous data was restored)"));
                    }
                    return;
                }

                state.dayTypes = nextDayTypes;
                if (draftAffected) state.draft = nextDraft;
                updateStorageReadout();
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
            const failedKeys = [];
            Object.values(STORAGE_KEYS).forEach((k) => {
                const res = safeRemoveStorageItem(k);
                if (!res.ok) failedKeys.push(k);
            });
            if (failedKeys.length > 0) {
                alert(
                    `Could not erase all local data. These storage key(s) failed to clear: ${failedKeys.join(", ")}.\n\n` +
                    `Storage may be partially cleared or blocked by your browser.`
                );
                showToast("Could not erase all local data.");
                updateStorageReadout();
                return;
            }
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
        syncWakeLockUI(false);
        if (state.settings.keepScreenOn) {
            acquireWakeLock({ silent: true });
        }
        updateInstallUI();
        registerServiceWorker();
    }

    if (typeof document !== "undefined") {
        init();
    }
function summarizeBackupPayload(backup) {
    const workouts = Array.isArray(backup && backup.workouts) ? backup.workouts : [];
    const dates = workouts.map(w => w && w.date).filter(Boolean).sort();
    return {
        version: backup && backup.version ? backup.version : 1,
        workoutCount: workouts.length,
        dateRange: dates.length ? { start: dates[0], end: dates[dates.length - 1] } : null,
        customExerciseCount: Array.isArray(backup && backup.customExercises) ? backup.customExercises.length : 0,
        dayTypeCount: Array.isArray(backup && backup.dayTypes) ? backup.dayTypes.length : 0
    };
}

    if (typeof module !== "undefined" && module.exports) {
        module.exports = {
            STORAGE_KEYS,
            CSV_HEADERS,
            MAX_BACKUP_FILE_BYTES,
            escapeHtml,
            isPlainObject,
            isValidISODate,
            sanitizeSettings,
            isQuotaError,
            safeSetStorageItem,
            safeRemoveStorageItem,
            commitStorageUpdates,
            validateAndNormalizeBackup,
            sanitizeCsvCell,
            computeExerciseMetrics,
            formatSignedWeight,
            formatSignedVolume,
            computePrTypes,
            evaluateAgainstHistory,
            isWakeLockActive, summarizeBackupPayload};
    }
})();
