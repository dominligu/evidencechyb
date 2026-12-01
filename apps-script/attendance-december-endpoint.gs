function getDecemberErrorDate_(value, timeZone) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return {
      monthKey: Utilities.formatDate(value, timeZone, "yyyy-MM"),
      time: value.getTime(),
    };
  }

  const raw = String(value || "").trim();
  const dotted = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s|$)/);
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s|$)/);
  const dateParts = dotted
    ? [Number(dotted[3]), Number(dotted[2]), Number(dotted[1])]
    : iso
      ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
      : null;

  if (dateParts) {
    const [year, month, day] = dateParts;
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, month - 1, day);
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    return {
      monthKey: `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`,
      time: date.getTime(),
    };
  }

  if (!raw) return null;
  const date = new Date(raw);
  if (isNaN(date.getTime())) return null;
  return {
    monthKey: Utilities.formatDate(date, timeZone, "yyyy-MM"),
    time: date.getTime(),
  };
}

function calculateNovemberRemainingPoints_(errorRows, personalNumber, attendancePoints, timeZone) {
  const errors = errorRows.slice(1)
    .filter((row) => String(row[0]).trim() === personalNumber)
    .map((row) => ({
      category: String(row[4] || "").trim(),
      date: getDecemberErrorDate_(row[3], timeZone),
    }))
    .filter((error) => error.date && error.date.monthKey === "2026-11")
    .sort((a, b) => a.date.time - b.date.time);

  const groupB = errors.filter((error) =>
    error.category === "2. ZPOŽDĚNÉ ODESLÁNÍ" ||
    error.category === "5. PŘÍJEM"
  );
  const groupC = errors.filter((error) =>
    error.category === "3. ZASTAVENO KONTROLOU" ||
    error.category === "7. NEPOŘÁDEK"
  );
  const automaticallyForgiven = new Set([
    ...groupB.slice(0, 1),
    ...groupC.slice(0, 3),
  ]);

  let remainingCredit = attendancePoints * 50;
  errors.forEach((error) => {
    if (automaticallyForgiven.has(error)) return;

    let deduction;
    if (
      error.category === "1. PROŠLO K ZÁKAZNÍKOVI" ||
      error.category === "4. CHYBNÉ BALENÍ" ||
      error.category === "6. PŘÍJEM REALIZACE"
    ) {
      deduction = 250;
    } else if (groupB.includes(error)) {
      deduction = 100;
    } else if (groupC.includes(error)) {
      deduction = 50;
    }

    if (deduction !== undefined) {
      remainingCredit = Math.max(0, remainingCredit - deduction);
    }
  });

  return remainingCredit / 50;
}

function handleDecemberAttendance(request, ss) {
  const jsonResponse = (payload) =>
    ContentService.createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  const timeZone = ss.getSpreadsheetTimeZone();
  const currentMonthKey = Utilities.formatDate(new Date(), timeZone, "yyyy-MM");
  if (currentMonthKey !== "2026-12") {
    return jsonResponse({
      success: false,
      message: "Tento přepočet je určen pouze pro prosinec 2026.",
    });
  }

  const adminPersonalNumber = String(request.adminPersonalNumber || "").trim();
  const adminPin = String(request.adminPin || "").trim();
  const targetPersonalNumber = String(
    request.targetPersonalNumber || request.personalNumber || ""
  ).trim();
  const pin = String(request.pin || "").trim();
  const employeeSheet = ss.getSheetByName("Zaměstnanci");
  if (!employeeSheet) {
    return jsonResponse({
      success: false,
      message: "List Zaměstnanci nebyl nalezen.",
    });
  }

  const employeeRows = employeeSheet.getDataRange().getValues();
  if (adminPersonalNumber || adminPin) {
    const adminAuthenticated = Boolean(adminPersonalNumber && adminPin) &&
      employeeRows.slice(1).some((row) =>
        String(row[1]).trim() === adminPersonalNumber &&
        String(row[2]).trim() === adminPin
      );
    if (!adminAuthenticated) {
      return jsonResponse({
        success: false,
        message: "Ověření administrátora se nezdařilo.",
      });
    }

    const adminUser = getUser(adminPersonalNumber);
    const adminRole = String((adminUser && adminUser.role) || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    if (adminRole !== "admin" && adminRole !== "superadmin") {
      return jsonResponse({
        success: false,
        message: "Tuto akci může provést pouze admin nebo superadmin.",
      });
    }
  } else {
    const employeeAuthenticated = Boolean(targetPersonalNumber && pin) &&
      employeeRows.slice(1).some((row) =>
        String(row[1]).trim() === targetPersonalNumber &&
        String(row[2]).trim() === pin
      );
    if (!employeeAuthenticated) {
      return jsonResponse({
        success: false,
        message: "Ověření zaměstnance se nezdařilo.",
      });
    }
  }

  if (!targetPersonalNumber) {
    return jsonResponse({
      success: false,
      message: "Chybí osobní číslo zaměstnance.",
    });
  }

  const attendanceSheet = ss.getSheetByName("Docházka");
  if (!attendanceSheet || attendanceSheet.getLastRow() < 2) {
    return jsonResponse({
      success: false,
      message: "List Docházka nebyl nalezen nebo neobsahuje zaměstnance.",
    });
  }

  const attendanceRows = attendanceSheet.getRange(
    2,
    1,
    attendanceSheet.getLastRow() - 1,
    Math.max(7, attendanceSheet.getLastColumn())
  ).getValues();
  const attendanceRowIndex = attendanceRows.findIndex((row) =>
    String(row[0]).trim() === targetPersonalNumber
  );
  if (attendanceRowIndex < 0) {
    return jsonResponse({
      success: false,
      message: "Zaměstnanec nebyl nalezen v listu Docházka.",
    });
  }

  const errorSheet = ss.getSheetByName("Chyby");
  if (!errorSheet) {
    return jsonResponse({
      success: false,
      message: "List Chyby nebyl nalezen.",
    });
  }
  const errorRows = errorSheet.getDataRange().getValues();
  const carryoverValues = [];
  const totalFormulas = [];
  let totalPoints = 0;

  for (let index = 0; index < attendanceRows.length; index += 1) {
    const row = attendanceRows[index];
    const personalNumber = String(row[0] || "").trim();
    const sheetRow = index + 2;
    if (!personalNumber) {
      carryoverValues.push(["", ""]);
      totalFormulas.push([""]);
      continue;
    }

    const attendancePoints = Number(row[2]);
    const decemberPoints = Number(row[5] || 0);
    if (
      !Number.isFinite(attendancePoints) ||
      attendancePoints < 0 ||
      !Number.isFinite(decemberPoints) ||
      decemberPoints < 0
    ) {
      return jsonResponse({
        success: false,
        message: `Neplatné body docházky na řádku ${sheetRow} v listu Docházka.`,
      });
    }

    const remainingNovemberPoints = calculateNovemberRemainingPoints_(
      errorRows,
      personalNumber,
      attendancePoints,
      timeZone
    );
    carryoverValues.push([
      remainingNovemberPoints,
      remainingNovemberPoints,
    ]);
    totalFormulas.push([`=E${sheetRow}+F${sheetRow}`]);
    if (personalNumber === targetPersonalNumber) {
      totalPoints = remainingNovemberPoints + decemberPoints;
    }
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    attendanceSheet.getRange(1, 4, 1, 4).setValues([[
      "Zůstatek listopadu",
      "Převod do prosince",
      "Body prosince",
      "Celkem",
    ]]);
    attendanceSheet.getRange(2, 4, attendanceRows.length, 2)
      .setValues(carryoverValues);
    attendanceSheet.getRange(2, 7, attendanceRows.length, 1)
      .setFormulas(totalFormulas);
  } finally {
    lock.releaseLock();
  }

  return jsonResponse({
    success: true,
    body: totalPoints,
  });
}
