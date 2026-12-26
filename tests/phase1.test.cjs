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

describe("R3 — Zero-Rep Set Completion Guard & Unchecked Set Save Audit", () => {
    it("blocks completing zero-rep, empty-rep, non-integer, or negative-weight sets", () => {
        assert.equal(app.hasValidCompletedReps(0), false);
        assert.equal(app.hasValidCompletedReps(""), false);
        assert.equal(app.hasValidCompletedReps(null), false);
        assert.equal(app.hasValidCompletedReps(undefined), false);
        assert.equal(app.hasValidCompletedReps(-5), false);
        assert.equal(app.hasValidCompletedReps(8.5), false);
        assert.equal(app.hasValidCompletedReps(true), false);
        assert.equal(app.hasValidCompletedReps(1), true);
        assert.equal(app.hasValidCompletedReps(12), true);

        assert.equal(app.canCompleteSet({ weightKg: 60, reps: 0, completed: false }), false);
        assert.equal(app.canCompleteSet({ weightKg: 60, reps: "", completed: false }), false);
        assert.equal(app.canCompleteSet({ weightKg: -5, reps: 8, completed: false }), false);
        assert.equal(app.canCompleteSet({ weightKg: NaN, reps: 8, completed: false }), false);
        assert.equal(app.canCompleteSet(null), false);

        // Bodyweight (0 kg or empty weight) with >= 1 rep IS valid to complete
        assert.equal(app.canCompleteSet({ weightKg: 0, reps: 10, completed: false }), true);
        assert.equal(app.canCompleteSet({ weightKg: "", reps: 1, completed: false }), true);
        assert.equal(app.canCompleteSet({ weightKg: 61.235, reps: 8, completed: false }), true);
    });

    it("accurately counts valid completed, unchecked, and invalid-checked sets before save", () => {
        const draftExercises = [
            {
                exerciseId: "flat-barbell-bench-press",
                sets: [
                    { weightKg: 100, reps: 8, completed: true },
                    { weightKg: 100, reps: 8, completed: false },
                    { weightKg: 100, reps: 0, completed: true },
                    { weightKg: "", reps: "", completed: false }
                ]
            },
            {
                exerciseId: "pull-up",
                sets: [
                    { weightKg: "", reps: 10, completed: true }
                ]
            }
        ];

        const summary = app.inspectDraftSetsBeforeSave(draftExercises);
        assert.deepEqual(summary, {
            validCompletedCount: 2,
            uncheckedCount: 2,
            invalidCheckedCount: 1,
            skippedCount: 3
        });

        assert.deepEqual(app.inspectDraftSetsBeforeSave([]), {
            validCompletedCount: 0,
            uncheckedCount: 0,
            invalidCheckedCount: 0,
            skippedCount: 0
        });
    });
});

describe("R4 — Exact lb/kg Round-Trip Precision & Empty Input Handling", () => {
    it("achieves zero rounding drift across every 0.5 lb step (0.5..1000 lb) and 0.25 kg step (0.25..500 kg)", () => {
        for (let i = 1; i <= 2000; i++) {
            const lb = i * 0.5;
            const kg = app.displayToKgForUnit(lb, "lb");
            const roundTripLb = app.kgToDisplayForUnit(kg, "lb");
            assert.equal(roundTripLb, lb, `Expected 0 drift at ${lb} lb, got ${roundTripLb} (kg=${kg})`);
        }

        // Explicitly verify known historical drift values
        for (const keyLb of [135, 185, 225, 315, 405]) {
            const kg = app.displayToKgForUnit(keyLb, "lb");
            assert.equal(app.kgToDisplayForUnit(kg, "lb"), keyLb);
            assert.equal(app.formatNum(app.kgToDisplayForUnit(kg, "lb")), String(keyLb));
        }

        for (let i = 1; i <= 2000; i++) {
            const kgIn = i * 0.25;
            const storedKg = app.displayToKgForUnit(kgIn, "kg");
            const roundTripKg = app.kgToDisplayForUnit(storedKg, "kg");
            assert.equal(roundTripKg, kgIn, `Expected 0 drift at ${kgIn} kg, got ${roundTripKg}`);
        }
    });

    it("preserves legacy stored 2-decimal kg records without mutating them", () => {
        // Legacy 135 lb saved under old round2 was 61.23 kg; validateAndNormalizeBackup keeps exact number
        const legacy = makeValidV2Backup();
        legacy.workouts[0].exercises[0].sets[0].weightKg = 61.23;
        const res = app.validateAndNormalizeBackup(legacy);
        assert.equal(res.ok, true);
        assert.equal(res.data.workouts[0].exercises[0].sets[0].weightKg, 61.23);
    });

    it("parses empty draft inputs as blank strings instead of snapping to 0, supports comma decimals, and rejects garbage", () => {
        assert.deepEqual(app.parseNumericDraftInput("", "weight", "kg"), { valid: true, isEmpty: true, value: "" });
        assert.deepEqual(app.parseNumericDraftInput("   ", "reps", "kg"), { valid: true, isEmpty: true, value: "" });

        const commaKg = app.parseNumericDraftInput("62,5", "weight", "kg");
        assert.equal(commaKg.valid, true);
        assert.equal(commaKg.isEmpty, false);
        assert.equal(commaKg.value, 62.5);

        const lb135 = app.parseNumericDraftInput("135", "weight", "lb");
        assert.equal(lb135.valid, true);
        assert.equal(app.kgToDisplayForUnit(lb135.value, "lb"), 135);

        const reps10 = app.parseNumericDraftInput("10", "reps", "kg");
        assert.deepEqual(reps10, { valid: true, isEmpty: false, value: 10 });

        // Reject negative, alphabetical, and decimal reps
        assert.equal(app.parseNumericDraftInput("-5", "weight", "kg").valid, false);
        assert.equal(app.parseNumericDraftInput("abc", "weight", "kg").valid, false);
        assert.equal(app.parseNumericDraftInput("12.3.4", "weight", "kg").valid, false);
        assert.equal(app.parseNumericDraftInput("-2", "reps", "kg").valid, false);
        assert.equal(app.parseNumericDraftInput("8.5", "reps", "kg").valid, false);
        assert.equal(app.parseNumericDraftInput("abc", "reps", "kg").valid, false);
    });

    it("computes exercise metrics safely with round4 precision and blank weightKg draft sets", () => {
        const kg135 = app.displayToKgForUnit(135, "lb");
        const metrics = app.computeExerciseMetrics([
            { weightKg: kg135, reps: 10, completed: true },
            { weightKg: "", reps: 12, completed: true },
            { weightKg: 100, reps: 0, completed: true },
            { weightKg: 100, reps: 8, completed: false }
        ]);
        assert.equal(metrics.completedCount, 2);
        assert.equal(metrics.topWeightKg, kg135);
        assert.equal(app.kgToDisplayForUnit(metrics.topWeightKg, "lb"), 135);
        assert.equal(metrics.topWeightBestReps, 10);
        assert.equal(metrics.totalReps, 22);
    });
});
