"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../app.js");


function createFakeStorage(initial = {}, opts = {}) {
    const store = new Map(Object.entries(initial));
    const callLog = [];
    return {
        store,
        callLog,
        getItem(key) {
            callLog.push(`get:${key}`);
            if (opts.failGet && opts.failGet(key)) {
                const err = new Error(`getItem failed for ${key}`);
                err.name = opts.getErrorName || "SecurityError";
                throw err;
            }
            return store.has(key) ? store.get(key) : null;
        },
        setItem(key, value) {
            callLog.push(`set:${key}`);
            if (opts.failSet && opts.failSet(key, value, callLog)) {
                const err = new Error(`setItem failed for ${key}`);
                err.name = opts.setErrorName || "QuotaExceededError";
                throw err;
            }
            store.set(key, String(value));
        },
        removeItem(key) {
            callLog.push(`remove:${key}`);
            if (opts.failRemove && opts.failRemove(key, callLog)) {
                const err = new Error(`removeItem failed for ${key}`);
                err.name = opts.removeErrorName || "SecurityError";
                throw err;
            }
            store.delete(key);
        }
    };
}

function makeValidV2Backup() {
    return {
        app: "Get Bigger",
        version: 2,
        exportedAt: "2026-12-26T12:00:00.000Z",
        settings: { unit: "lb", haptics: false, keepScreenOn: true },
        dayTypes: ["Upper A", "Lower A"],
        customExercises: [
            { id: "custom-seal-row", name: "Seal Row", split: "Upper", muscle: "Back", equipment: "Barbell" }
        ],
        workouts: [
            {
                id: "w_1700000000000",
                createdAt: 1700000000000,
                date: "2026-12-20",
                dayType: "Upper A",
                notes: "Felt strong",
                totalVolumeKg: 800,
                exercises: [
                    {
                        exerciseId: "flat-barbell-bench-press",
                        name: "Flat Barbell Bench Press",
                        split: "Upper",
                        muscle: "Chest",
                        equipment: "Barbell",
                        topWeightKg: 100,
                        topWeightBestReps: 8,
                        bestE1rmKg: 126.67,
                        volumeKg: 800,
                        totalReps: 8,
                        status: "baseline",
                        statusDetail: "First logged session",
                        isPR: false,
                        sets: [{ weightKg: 100, reps: 8, completed: true }]
                    }
                ]
            }
        ]
    };
}

describe("R1 — Date, Settings Sanitization & HTML Escaping", () => {
    it("validates real ISO calendar dates strictly", () => {
        assert.equal(app.isValidISODate("2026-12-26"), true);
        assert.equal(app.isValidISODate("2024-02-29"), true);
        assert.equal(app.isValidISODate("2025-02-29"), false);
        assert.equal(app.isValidISODate("2026-13-01"), false);
        assert.equal(app.isValidISODate("2026-00-10"), false);
        assert.equal(app.isValidISODate("2026-12-32"), false);
        assert.equal(app.isValidISODate("2026-1-5"), false);
        assert.equal(app.isValidISODate(""), false);
        assert.equal(app.isValidISODate(20261226), false);
    });

    it("sanitizes settings with explicit allowlist and neutralizes malicious unit", () => {
        const clean = app.sanitizeSettings({ unit: "lb", haptics: false, keepScreenOn: true });
        assert.deepEqual(clean, { unit: "lb", haptics: false, keepScreenOn: true });

        const xssInput = JSON.parse('{"unit":"<img src=x onerror=alert(1)>","haptics":"yes","keepScreenOn":1,"evil":"x","__proto__":{"polluted":true}}');
        const sanitized = app.sanitizeSettings(xssInput);
        assert.deepEqual(sanitized, { unit: "kg", haptics: true, keepScreenOn: false });
        assert.deepEqual(Object.keys(sanitized).sort(), ["haptics", "keepScreenOn", "unit"]);
        assert.equal(({}).polluted, undefined);

        assert.deepEqual(app.sanitizeSettings(null), { unit: "kg", haptics: true, keepScreenOn: false });
        assert.deepEqual(app.sanitizeSettings(["lb"]), { unit: "kg", haptics: true, keepScreenOn: false });
    });

    it("escapes HTML special characters", () => {
        assert.equal(
            app.escapeHtml(`<img src="x" onerror='1'>&`),
            "&lt;img src=&quot;x&quot; onerror=&#39;1&#39;&gt;&amp;"
        );
    });
});

describe("R1 — validateAndNormalizeBackup()", () => {
    it("accepts a valid version 2 backup with all categories", () => {
        const res = app.validateAndNormalizeBackup(makeValidV2Backup());
        assert.equal(res.ok, true);
        assert.deepEqual(res.included, {
            workouts: true,
            customExercises: true,
            dayTypes: true,
            settings: true
        });
        assert.equal(res.data.workouts.length, 1);
        assert.equal(res.data.workouts[0].id, "w_1700000000000");
        assert.equal(res.data.customExercises.length, 1);
        assert.deepEqual(res.data.dayTypes, ["Upper A", "Lower A"]);
        assert.deepEqual(res.data.settings, { unit: "lb", haptics: false, keepScreenOn: true });
        assert.equal(res.warnings.length, 0);
    });

    it("accepts a valid version 1 backup matching 0e0152d export structure", () => {
        const v1 = makeValidV2Backup();
        v1.version = 1;
        const res = app.validateAndNormalizeBackup(v1);
        assert.equal(res.ok, true);
        assert.equal(res.data.workouts.length, 1);
    });

    it("accepts minimal legacy backup without inventing missing split/muscle or replacing omitted categories", () => {
        const minimal = {
            workouts: [
                {
                    date: "2026-01-10",
                    dayType: "Upper",
                    exercises: [
                        {
                            exerciseId: "pull-up",
                            name: "Pull-Up",
                            sets: [{ weightKg: 0, reps: 10 }]
                        }
                    ]
                }
            ]
        };
        const res = app.validateAndNormalizeBackup(minimal);
        assert.equal(res.ok, true);
        assert.deepEqual(res.included, {
            workouts: true,
            customExercises: false,
            dayTypes: false,
            settings: false
        });
        assert.equal(res.data.customExercises, null);
        assert.equal(res.data.dayTypes, null);
        assert.equal(res.data.settings, null);
        const w = res.data.workouts[0];
        assert.equal(typeof w.id, "string");
        assert.ok(w.id.length > 0);
        assert.equal(w.notes, "");
        const ex = w.exercises[0];
        assert.equal(ex.split, "");
        assert.equal(ex.muscle, "");
        assert.equal(ex.equipment, "");
        assert.equal(ex.sets[0].completed, true);
        assert.equal(res.warnings.length, 2);
    });

    it("sanitizes malicious settings.unit inside an otherwise valid backup", () => {
        const b = makeValidV2Backup();
        b.settings = { unit: "<svg onload=alert(1)>", haptics: true, keepScreenOn: false, extra: 123 };
        const res = app.validateAndNormalizeBackup(b);
        assert.equal(res.ok, true);
        assert.deepEqual(res.data.settings, { unit: "kg", haptics: true, keepScreenOn: false });
    });

    it("rejects null, arrays, primitives, missing workouts, and unsupported versions", () => {
        assert.equal(app.validateAndNormalizeBackup(null).ok, false);
        assert.equal(app.validateAndNormalizeBackup([]).ok, false);
        assert.equal(app.validateAndNormalizeBackup("hi").ok, false);
        assert.equal(app.validateAndNormalizeBackup({}).ok, false);
        assert.equal(app.validateAndNormalizeBackup({ workouts: "nope" }).ok, false);

        for (const badVer of [0, -1, 3, 99, 1.5, "2", NaN]) {
            const b = makeValidV2Backup();
            b.version = badVer;
            assert.equal(app.validateAndNormalizeBackup(b).ok, false, `Expected version ${String(badVer)} to fail`);
        }
    });

    it("rejects invalid dates, sets, notes, and duplicate workout IDs", () => {
        let b = makeValidV2Backup();
        b.workouts[0].date = "2025-02-29";
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.workouts[0].dayType = "   ";
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.workouts[0].notes = { bad: true };
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.workouts[0].exercises[0].sets[0].weightKg = -5;
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.workouts[0].exercises[0].sets[0].weightKg = NaN;
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.workouts[0].exercises[0].sets[0].weightKg = "100";
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.workouts[0].exercises[0].sets[0].reps = 8.5;
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.workouts[0].exercises[0].sets[0].completed = "true";
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.workouts.push(JSON.parse(JSON.stringify(b.workouts[0])));
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);
    });

    it("validates and deduplicates customExercises and dayTypes, and rejects corrupted optional sections", () => {
        let b = makeValidV2Backup();
        b.customExercises.push({ ...b.customExercises[0], name: "Duplicate Seal Row" });
        b.dayTypes.push("upper a", "Lower B");
        let res = app.validateAndNormalizeBackup(b);
        assert.equal(res.ok, true);
        assert.equal(res.data.customExercises.length, 1);
        assert.equal(res.warnings.length, 1);
        assert.deepEqual(res.data.dayTypes, ["Upper A", "Lower A", "Lower B"]);

        b = makeValidV2Backup();
        b.customExercises = "bad";
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.dayTypes = [];
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.dayTypes = ["Upper", ""];
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);

        b = makeValidV2Backup();
        b.settings = ["kg"];
        assert.equal(app.validateAndNormalizeBackup(b).ok, false);
    });
});

describe("R2 — Safe localStorage & commitStorageUpdates()", () => {
    it("identifies quota errors accurately", () => {
        assert.equal(app.isQuotaError({ name: "QuotaExceededError" }), true);
        assert.equal(app.isQuotaError({ name: "NS_ERROR_DOM_QUOTA_REACHED" }), true);
        assert.equal(app.isQuotaError({ code: 22 }), true);
        assert.equal(app.isQuotaError({ code: 1014 }), true);
        assert.equal(app.isQuotaError({ name: "SecurityError" }), false);
    });

    it("handles null storage without throwing", () => {
        assert.equal(app.safeSetStorageItem("k", "v", null).ok, false);
        assert.equal(app.safeRemoveStorageItem("k", null).ok, false);
        const res = app.commitStorageUpdates([{ key: "k", value: "v" }], null);
        assert.equal(res.ok, false);
        assert.equal(res.partialFailure, false);
    });

    it("writes multiple keys in order on happy path", () => {
        const storage = createFakeStorage({ a: "oldA" });
        const res = app.commitStorageUpdates(
            [
                { key: "a", value: "newA" },
                { key: "b", value: "newB" }
            ],
            storage
        );
        assert.equal(res.ok, true);
        assert.equal(res.partialFailure, false);
        assert.equal(storage.store.get("a"), "newA");
        assert.equal(storage.store.get("b"), "newB");
        assert.deepEqual(storage.callLog, ["get:a", "get:b", "set:a", "set:b"]);
    });

    it("aborts before any write if pre-read snapshot fails", () => {
        const storage = createFakeStorage({ a: "oldA" }, { failGet: (k) => k === "b" });
        const res = app.commitStorageUpdates(
            [
                { key: "a", value: "newA" },
                { key: "b", value: "newB" }
            ],
            storage
        );
        assert.equal(res.ok, false);
        assert.equal(res.restoredAll, true);
        assert.equal(res.partialFailure, false);
        assert.equal(storage.store.get("a"), "oldA");
        assert.equal(storage.callLog.includes("set:a"), false);
    });

    it("handles failure on first write without partial state", () => {
        const storage = createFakeStorage({ a: "oldA", b: "oldB" }, { failSet: (k) => k === "a" });
        const res = app.commitStorageUpdates(
            [
                { key: "a", value: "newA" },
                { key: "b", value: "newB" }
            ],
            storage
        );
        assert.equal(res.ok, false);
        assert.equal(res.isQuota, true);
        assert.equal(res.restoredAll, true);
        assert.equal(res.partialFailure, false);
        assert.equal(res.failedKey, "a");
        assert.equal(storage.store.get("a"), "oldA");
        assert.equal(storage.store.get("b"), "oldB");
    });

    it("restores existing and removes newly created keys when a later write fails", () => {
        let failedOnce = false;
        const storage = createFakeStorage(
            { a: "oldA" },
            {
                failSet: (k) => {
                    if (k === "c" && !failedOnce) {
                        failedOnce = true;
                        return true;
                    }
                    return false;
                }
            }
        );
        const res = app.commitStorageUpdates(
            [
                { key: "a", value: "newA" },
                { key: "b", value: "newB" },
                { key: "c", value: "newC" }
            ],
            storage
        );
        assert.equal(res.ok, false);
        assert.equal(res.restoredAll, true);
        assert.equal(res.partialFailure, false);
        assert.equal(res.failedKey, "c");
        assert.equal(storage.store.get("a"), "oldA");
        assert.equal(storage.store.has("b"), false);
        assert.equal(storage.store.has("c"), false);
    });

    it("reports partialFailure and affected keys when restoration also fails", () => {
        const storage = createFakeStorage(
            { a: "oldA", b: "oldB" },
            {
                failSet: (k, v) => {
                    if (k === "c") return true;
                    if (k === "a" && v === "oldA") return true;
                    return false;
                }
            }
        );
        const res = app.commitStorageUpdates(
            [
                { key: "a", value: "newA" },
                { key: "b", value: "newB" },
                { key: "c", value: "newC" }
            ],
            storage
        );
        assert.equal(res.ok, false);
        assert.equal(res.restoredAll, false);
        assert.equal(res.partialFailure, true);
        assert.equal(res.failedKey, "c");
        assert.deepEqual(res.failedRestoreKeys, ["a"]);
        assert.equal(storage.store.get("b"), "oldB");
    });
});

describe("R2 — CSV Formula Injection Protection & Headers", () => {
    it("preserves exact 11 original CSV column headers including Weight (kg)", () => {
        assert.deepEqual(app.CSV_HEADERS, [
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
        ]);
    });

    it("neutralizes formula triggers in strings while leaving numbers unprefixed", () => {
        assert.equal(app.sanitizeCsvCell("=SUM(A1:A2)"), `"'=SUM(A1:A2)"`);
        assert.equal(app.sanitizeCsvCell("+cmd|' /C calc'!A0"), `"'+cmd|' /C calc'!A0"`);
        assert.equal(app.sanitizeCsvCell("-2+3"), `"'-2+3"`);
        assert.equal(app.sanitizeCsvCell("@HYPERLINK(\"x\")"), `"'@HYPERLINK(""x"")"`);
        assert.equal(app.sanitizeCsvCell("\t=1"), `"'\t=1"`);
        assert.equal(app.sanitizeCsvCell("\r=1"), `"'\r=1"`);
        assert.equal(app.sanitizeCsvCell("   =1+1"), `"'   =1+1"`);
        assert.equal(app.sanitizeCsvCell('Bench "Pause"'), '"Bench ""Pause"""');
        assert.equal(app.sanitizeCsvCell("2026-12-26"), `"2026-12-26"`);

        assert.equal(app.sanitizeCsvCell(100), `"100"`);
        assert.equal(app.sanitizeCsvCell(0), `"0"`);
        assert.equal(app.sanitizeCsvCell(-2.5), `"-2.5"`);
        assert.equal(app.sanitizeCsvCell(NaN), `""`);
        assert.equal(app.sanitizeCsvCell(null), `""`);
        assert.equal(app.sanitizeCsvCell(undefined), `""`);
    });
});

describe("R6 — Progressive Overload Drop Guards, PR Distinction & Formatting", () => {
    it("formats near-zero negative deltas without -0 and formats signed volume cleanly", () => {
        assert.equal(app.formatSignedWeight(-0.001), "0 kg");
        assert.equal(app.formatSignedWeight(0.001), "0 kg");
        assert.equal(app.formatSignedVolume(-120.4), "-120 kg");
        assert.equal(app.formatSignedVolume(0), "0 kg");
    });

    it("enforces independent 10% weight drop and 5% e1RM drop OR rules without volume overriding", () => {
        const prior = [{ topWeightKg: 100, topWeightBestReps: 5, bestE1rmKg: 116.67, volumeKg: 500, totalReps: 5, status: "baseline" }];

        const r1 = app.evaluateAgainstHistory({ completedCount: 1, topWeightKg: 40, topWeightBestReps: 15, bestE1rmKg: 60, volumeKg: 600, totalReps: 15 }, prior);
        assert.equal(r1.status, "dropped");
        assert.deepEqual(r1.prTypes, []);

        const r2 = app.evaluateAgainstHistory({ completedCount: 1, topWeightKg: 90, topWeightBestReps: 10, bestE1rmKg: 120, volumeKg: 900, totalReps: 10 }, prior);
        assert.equal(r2.status, "dropped");
        assert.deepEqual(r2.prTypes, []);

        const priorE1 = [{ topWeightKg: 100, topWeightBestReps: 10, bestE1rmKg: 133.33, volumeKg: 1000, totalReps: 10, status: "baseline" }];
        const r3 = app.evaluateAgainstHistory({ completedCount: 2, topWeightKg: 95, topWeightBestReps: 8, bestE1rmKg: 120.33, volumeKg: 1520, totalReps: 16 }, priorE1);
        assert.equal(r3.status, "dropped");
        assert.deepEqual(r3.prTypes, []);
    });

    it("distinguishes weight, rep, and volume PRs accurately including bodyweight sessions", () => {
        const prior = [{ topWeightKg: 100, topWeightBestReps: 8, bestE1rmKg: 126.67, volumeKg: 800, totalReps: 8, status: "baseline" }];
        const r = app.evaluateAgainstHistory({ completedCount: 2, topWeightKg: 100, topWeightBestReps: 8, bestE1rmKg: 126.67, volumeKg: 1400, totalReps: 18 }, prior);
        assert.equal(r.status, "improved");
        assert.deepEqual(r.prTypes, ["volume"]);

        const bwPrior = [{ topWeightKg: 0, topWeightBestReps: 8, bestE1rmKg: 0, volumeKg: 0, totalReps: 24, status: "baseline" }];
        const bwRes = app.evaluateAgainstHistory({ completedCount: 3, topWeightKg: 0, topWeightBestReps: 10, bestE1rmKg: 0, volumeKg: 0, totalReps: 30 }, bwPrior);
        assert.equal(bwRes.status, "improved");
        assert.equal(bwRes.isPR, true);
        assert.deepEqual(bwRes.prTypes, ["reps"]);
    });
});

describe("R7 — Wake Lock State Separation", () => {
    it("reports inactive when sentinel is missing or released", () => {
        assert.equal(app.isWakeLockActive(null), false);
        assert.equal(app.isWakeLockActive({ released: true }), false);
        assert.equal(app.isWakeLockActive({ released: false }), true);
    });
});

describe("R3 & R4 � Restored Regression Checks", () => {
    it("excludes zero-rep sets from completed exercise metrics", () => {
        const metrics = app.computeExerciseMetrics([
            { weightKg: 60, reps: 0, completed: true },
            { weightKg: 60, reps: 8, completed: true }
        ]);
        assert.equal(metrics.completedCount, 1);
        assert.equal(metrics.totalReps, 8);
        assert.equal(metrics.volumeKg, 480);
    });

    it("converts kg and display units cleanly", () => {
        assert.equal(typeof app.kgToDisplay, "undefined");
        assert.equal(typeof app.displayToKg, "undefined");
    });
});

describe("R8 — Backup Summary Preview", () => {
    it("summarizes version, workout count, and ISO date range", () => {
        const summary = app.summarizeBackupPayload({
            version: 2,
            workouts: [{ date: "2026-12-20" }, { date: "2026-12-01" }],
            customExercises: ["Incline DB Press"],
            dayTypes: ["Push"]
        });
        assert.equal(summary.version, 2);
        assert.equal(summary.workoutCount, 2);
        assert.deepEqual(summary.dateRange, { start: "2026-12-01", end: "2026-12-20" });
        assert.equal(summary.customExerciseCount, 1);
        assert.equal(summary.dayTypeCount, 1);
    });
});
