function normalizeVacationHeader_(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function parseVacationDate_(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function getVacationDateKey_(value, timeZone) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, timeZone, "yyyy-MM-dd");
  }

  const raw = String(value || "").trim();
  const halfDay = raw.match(/^Půlden\s+(\d{4}-\d{2}-\d{2})\s+\d{2}:\d{2}-\d{2}:\d{2}$/i);
  if (halfDay && parseVacationDate_(halfDay[1])) return halfDay[1];

  const isoDate = raw.match(/^(\d{4}-\d{2}-\d{2})(?:\s+\d{2}:\d{2}-\d{2}:\d{2})?$/);
  if (isoDate && parseVacationDate_(isoDate[1])) return isoDate[1];

  const dotted = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!dotted) return "";

  const dateKey = [
    dotted[3],
    String(Number(dotted[2])).padStart(2, "0"),
    String(Number(dotted[1])).padStart(2, "0"),
  ].join("-");
  return parseVacationDate_(dateKey) ? dateKey : "";
}

function getVacationEntryDays_(value, timeZone) {
  if (value instanceof Date && !isNaN(value.getTime())) return 1;

  const raw = String(value || "").trim();
  if (
    /^Půlden\s+\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}-\d{2}:\d{2}$/i.test(raw) &&
    getVacationDateKey_(value, timeZone)
  ) {
    return 0.5;
  }
  return getVacationDateKey_(value, timeZone) ? 1 : 0;
}

function getVacationSheetLayout_(sheet) {
  const lastColumn = sheet.getLastColumn();
  if (lastColumn < 1) {
    return { error: "V listu DOVOLENÁ chybí záhlaví." };
  }

  const headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0]
    .map(normalizeVacationHeader_);
  const personalNumberColumn = headers.findIndex((header) =>
    ["oscislo", "osobnicislo"].includes(header)
  );
  const nameColumn = headers.indexOf("jmeno");
  const dateColumn = headers.indexOf("datum");
  const statusColumn = headers.indexOf("stav");

  if (
    personalNumberColumn < 0 ||
    nameColumn < 0 ||
    dateColumn < 0 ||
    statusColumn < 0
  ) {
    return {
      error: "V listu DOVOLENÁ musí být sloupce osčíslo, JMÉNO, DATUM a STAV.",
    };
  }

  let requestIdColumn = headers.findIndex((header) =>
    ["idzadosti", "requestid"].includes(header)
  );
  if (requestIdColumn < 0) {
    requestIdColumn = lastColumn;
    const columnCount = requestIdColumn + 1 - sheet.getMaxColumns();
    if (columnCount > 0) {
      sheet.insertColumnsAfter(sheet.getMaxColumns(), columnCount);
    }
    sheet.getRange(1, requestIdColumn + 1).setValue("ID žádosti");
  }

  return {
    personalNumberColumn,
    nameColumn,
    dateColumn,
    statusColumn,
    requestIdColumn,
    requiredColumnCount: Math.max(
      personalNumberColumn,
      nameColumn,
      dateColumn,
      statusColumn,
      requestIdColumn
    ) + 1,
  };
}

function getVacationStatus_(row, layout) {
  const status = normalizeVacationHeader_(row[layout.statusColumn]);
  if (!status) return "approved";
  if (["schvaleno", "approved"].includes(status)) return "approved";
  if (["zamitnuto", "rejected"].includes(status)) return "rejected";
  return "pending";
}

function getVacationStatusLabel_(status) {
  if (status === "approved") return "Schváleno";
  if (status === "rejected") return "Zamítnuto";
  return "Čeká na schválení";
}

function getVacationBalance(request, ss) {
  const jsonResponse = (payload) =>
    ContentService.createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  const personalNumber = String(request.personalNumber || "").trim();
  const pin = String(request.pin || "").trim();
  const timeZone = ss.getSpreadsheetTimeZone();
  const currentYear = Number(Utilities.formatDate(new Date(), timeZone, "yyyy"));

  if (!personalNumber || !pin) {
    return jsonResponse({
      success: false,
      message: "Chybí osobní číslo nebo PIN.",
    });
  }
  const employeeSheet = ss.getSheetByName("Zaměstnanci");
  if (!employeeSheet) {
    return jsonResponse({
      success: false,
      message: "List Zaměstnanci nebyl nalezen.",
    });
  }

  const employeeRows = employeeSheet.getDataRange().getValues();
  const employeeRow = employeeRows.slice(1).find((row) =>
    String(row[1]).trim() === personalNumber &&
    String(row[2]).trim() === pin
  );
  if (!employeeRow) {
    return jsonResponse({
      success: false,
      message: "Ověření zaměstnance se nezdařilo.",
    });
  }
  const user = getUser(personalNumber);
  const isSuperadmin = String(user.role || "").trim().toLowerCase() === "superadmin";
  if (currentYear < 2027 && !isSuperadmin) {
    return jsonResponse({
      success: false,
      message: "Zůstatek dovolené bude zaměstnancům k dispozici od 1. 1. 2027.",
    });
  }

  const sheet = ss.getSheetByName("DOVOLENÁ");
  if (!sheet) {
    return jsonResponse({
      success: false,
      message: "List DOVOLENÁ nebyl nalezen.",
    });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const layout = getVacationSheetLayout_(sheet);
    if (layout.error) {
      return jsonResponse({ success: false, message: layout.error });
    }

    const rows = getVacationRows_(sheet, layout);
    const usage = getVacationYearUsageSplit_(
      rows,
      layout,
      personalNumber,
      currentYear,
      timeZone
    );
    const totalDays = 25;
    return jsonResponse({
      success: true,
      year: currentYear,
      totalDays,
      usedDays: usage.usedDays,
      plannedDays: usage.plannedDays,
      pendingDays: usage.pendingDays,
      remainingDays: Math.max(
        0,
        totalDays - usage.usedDays - usage.plannedDays - usage.pendingDays
      ),
      requests: getVacationRequests_(rows, layout, personalNumber, timeZone),
      pendingRequests: isSuperadmin
        ? getVacationRequests_(rows, layout, "", timeZone)
          .filter((request) => request.status === "pending")
        : [],
    });
  } finally {
    lock.releaseLock();
  }
}

function getVacationYearUsageSplit_(rows, layout, personalNumber, year, timeZone) {
  let usedDays = 0;
  let plannedDays = 0;
  let pendingDays = 0;
  const yearPrefix = `${year}-`;
  const todayKey = Utilities.formatDate(new Date(), timeZone, "yyyy-MM-dd");

  rows.forEach((row) => {
    if (String(row[layout.personalNumberColumn]).trim() !== personalNumber) return;
    const dateKey = getVacationDateKey_(row[layout.dateColumn], timeZone);
    if (!dateKey.startsWith(yearPrefix)) return;

    const status = getVacationStatus_(row, layout);
    if (status === "rejected") return;
    const entryDays = getVacationEntryDays_(row[layout.dateColumn], timeZone);
    if (status === "pending") {
      pendingDays += entryDays;
    } else if (dateKey < todayKey) {
      usedDays += entryDays;
    } else {
      plannedDays += entryDays;
    }
  });

  return { usedDays, plannedDays, pendingDays };
}

function getVacationYearUsage_(rows, layout, personalNumber, year, timeZone) {
  const usage = getVacationYearUsageSplit_(
    rows,
    layout,
    personalNumber,
    year,
    timeZone
  );
  return usage.usedDays + usage.plannedDays + usage.pendingDays;
}

function getVacationRows_(sheet, layout) {
  return sheet.getLastRow() > 1
    ? sheet.getRange(
      2,
      1,
      sheet.getLastRow() - 1,
      layout.requiredColumnCount
    ).getValues()
    : [];
}

function getVacationRequestSummary_(entries, layout, timeZone) {
  const vacationDates = [];
  let days = 0;
  entries.forEach(({ row }) => {
    const value = row[layout.dateColumn];
    const dateKey = getVacationDateKey_(value, timeZone);
    if (!dateKey) return;
    vacationDates.push(dateKey);
    days += getVacationEntryDays_(value, timeZone);
  });
  if (!days) return null;

  const statuses = new Set(
    entries.map(({ row }) => getVacationStatus_(row, layout))
  );
  const status = statuses.size === 1 ? Array.from(statuses)[0] : "pending";
  const firstEntry = entries[0];
  return {
    rowNumber: Math.min(...entries.map((entry) => entry.rowNumber)),
    personalNumber: String(firstEntry.row[layout.personalNumberColumn] || "").trim(),
    employeeName: String(firstEntry.row[layout.nameColumn] || ""),
    startDate: vacationDates.sort()[0],
    endDate: vacationDates.sort()[vacationDates.length - 1],
    days,
    status,
  };
}

function getVacationRequestGroups_(rows, layout) {
  const groups = new Map();
  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const requestId = String(row[layout.requestIdColumn] || "").trim();
    const personalNumber = String(row[layout.personalNumberColumn] || "").trim();
    const key = requestId
      ? `${personalNumber}:${requestId}`
      : `row:${rowNumber}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ row, rowNumber });
  });
  return Array.from(groups.values());
}

function getVacationRequests_(rows, layout, personalNumber, timeZone) {
  return getVacationRequestGroups_(rows, layout)
    .map((entries) => getVacationRequestSummary_(entries, layout, timeZone))
    .filter((request) =>
      request && (!personalNumber || request.personalNumber === personalNumber)
    )
    .sort((left, right) => right.rowNumber - left.rowNumber);
}

function handleRequestVacation(request, ss) {
  const jsonResponse = (payload) =>
    ContentService.createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);

  const personalNumber = String(request.personalNumber || "").trim();
  const pin = String(request.pin || "").trim();
  const halfDay = request.halfDay === true;
  const halfDayStartTime = String(request.startTime || "").trim();
  const halfDayEndTime = String(request.endTime || "").trim();
  const startDate = parseVacationDate_(request.startDate);
  const endDate = parseVacationDate_(request.endDate);

  if (!personalNumber || !pin || !startDate || !endDate) {
    return jsonResponse({
      success: false,
      message: "Chybí osobní číslo, PIN nebo platné datum dovolené.",
    });
  }

  if (startDate > endDate) {
    return jsonResponse({
      success: false,
      message: "Konec dovolené nemůže být před jejím začátkem.",
    });
  }
  const timeZone = ss.getSpreadsheetTimeZone();
  const currentCalendarYear = Number(Utilities.formatDate(new Date(), timeZone, "yyyy"));

  if (
    halfDay &&
    (
      startDate.getTime() !== endDate.getTime() ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(halfDayStartTime) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(halfDayEndTime) ||
      halfDayStartTime >= halfDayEndTime
    )
  ) {
    return jsonResponse({
      success: false,
      message: "Půlden musí být jeden den s platným časem od–do.",
    });
  }

  const maxVacationDays = 25;
  const startTimestamp = Date.UTC(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  );
  const endTimestamp = Date.UTC(
    endDate.getFullYear(),
    endDate.getMonth(),
    endDate.getDate()
  );
  const vacationDayCount = (endTimestamp - startTimestamp) / 86400000 + 1;

  if (vacationDayCount > maxVacationDays) {
    return jsonResponse({
      success: false,
      message: "V jednom zápisu lze nahlásit nejvýše 25 kalendářních dní.",
    });
  }
  const requestedDays = halfDay ? 0.5 : vacationDayCount;

  const employeeSheet = ss.getSheetByName("Zaměstnanci");
  if (!employeeSheet) {
    return jsonResponse({
      success: false,
      message: "List Zaměstnanci nebyl nalezen.",
    });
  }

  const employeeRows = employeeSheet.getDataRange().getValues();
  const employeeRow = employeeRows.slice(1).find((row) =>
    String(row[1]).trim() === personalNumber &&
    String(row[2]).trim() === pin
  );
  if (!employeeRow) {
    return jsonResponse({
      success: false,
      message: "Ověření zaměstnance se nezdařilo.",
    });
  }
  const user = getUser(personalNumber);
  if (
    currentCalendarYear < 2027 &&
    String(user.role || "").trim().toLowerCase() !== "superadmin"
  ) {
    return jsonResponse({
      success: false,
      message: "Dovolenou bude možné žádat od 1. 1. 2027.",
    });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const sheet = ss.getSheetByName("DOVOLENÁ");
    if (!sheet) {
      return jsonResponse({
        success: false,
        message: "List DOVOLENÁ nebyl nalezen.",
      });
    }

    const layout = getVacationSheetLayout_(sheet);
    if (layout.error) {
      return jsonResponse({ success: false, message: layout.error });
    }

    const existingRows = getVacationRows_(sheet, layout);
    const existingDates = new Set();
    existingRows.forEach((row) => {
      if (String(row[layout.personalNumberColumn]).trim() !== personalNumber) return;
      if (getVacationStatus_(row, layout) === "rejected") return;
      const dateKey = getVacationDateKey_(row[layout.dateColumn], timeZone);
      if (dateKey) existingDates.add(dateKey);
    });

    const vacationDates = [];
    const requestedDaysByYear = {};
    const currentDate = new Date(startTimestamp);

    while (currentDate.getTime() <= endTimestamp) {
      const dateKey = currentDate.toISOString().slice(0, 10);
      const year = Number(dateKey.slice(0, 4));
      if (existingDates.has(dateKey)) {
        return jsonResponse({
          success: false,
          message: `Dovolená na datum ${dateKey} už je v listu zapsaná.`,
        });
      }

      vacationDates.push(
        halfDay
          ? `Půlden ${dateKey} ${halfDayStartTime}-${halfDayEndTime}`
          : Utilities.parseDate(dateKey, timeZone, "yyyy-MM-dd")
      );
      requestedDaysByYear[year] =
        (requestedDaysByYear[year] || 0) + (halfDay ? 0.5 : 1);
      currentDate.setUTCDate(currentDate.getUTCDate() + 1);
    }

    const requestYears = Object.keys(requestedDaysByYear);
    for (let index = 0; index < requestYears.length; index += 1) {
      const yearKey = requestYears[index];
      const year = Number(yearKey);
      const usedDays = getVacationYearUsage_(
        existingRows,
        layout,
        personalNumber,
        year,
        timeZone
      );
      const requestedDaysInYear = requestedDaysByYear[yearKey];
      if (usedDays + requestedDaysInYear > maxVacationDays) {
        return jsonResponse({
          success: false,
          message: `Nedostatek zbývající dovolené za rok ${year}. Zbývá ${Math.max(0, maxVacationDays - usedDays)} dní.`,
        });
      }
    }

    const requestId = Utilities.getUuid();
    const newRows = vacationDates.map((date) => {
      const row = Array(layout.requiredColumnCount).fill("");
      row[layout.personalNumberColumn] = personalNumber;
      row[layout.nameColumn] = employeeRow[0];
      row[layout.dateColumn] = date;
      row[layout.statusColumn] = getVacationStatusLabel_("pending");
      row[layout.requestIdColumn] = requestId;
      return row;
    });
    const firstRowNumber = sheet.getLastRow() + 1;
    sheet.getRange(firstRowNumber, 1, newRows.length, layout.requiredColumnCount)
      .setValues(newRows);

    const savedRequest = getVacationRequestSummary_(
      newRows.map((row, index) => ({
        row,
        rowNumber: firstRowNumber + index,
      })),
      layout,
      timeZone
    );

    return jsonResponse({
      success: true,
      count: requestedDays,
      request: savedRequest,
    });
  } finally {
    lock.releaseLock();
  }
}

function handleVacationDecision(request, ss) {
  const jsonResponse = (payload) =>
    ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
  const personalNumber = String(request.personalNumber || "").trim();
  const pin = String(request.pin || "").trim();
  const rowNumber = Number(request.rowNumber);
  const decision = String(request.decision || "").trim().toLowerCase();

  if (
    !personalNumber ||
    !pin ||
    !Number.isInteger(rowNumber) ||
    rowNumber < 2 ||
    !["approve", "reject"].includes(decision)
  ) {
    return jsonResponse({ success: false, message: "Neplatné údaje pro rozhodnutí o žádosti." });
  }

  const employeeSheet = ss.getSheetByName("Zaměstnanci");
  if (!employeeSheet) {
    return jsonResponse({ success: false, message: "List Zaměstnanci nebyl nalezen." });
  }
  const employeeRows = employeeSheet.getDataRange().getValues();
  const authenticated = employeeRows.slice(1).some((row) =>
    String(row[1]).trim() === personalNumber &&
    String(row[2]).trim() === pin
  );
  const user = getUser(personalNumber);
  if (
    !authenticated ||
    String(user.role || "").trim().toLowerCase() !== "superadmin"
  ) {
    return jsonResponse({
      success: false,
      message: "Schvalovat žádosti může pouze superadmin.",
    });
  }

  const sheet = ss.getSheetByName("DOVOLENÁ");
  if (!sheet) {
    return jsonResponse({ success: false, message: "List DOVOLENÁ nebyl nalezen." });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const layout = getVacationSheetLayout_(sheet);
    if (layout.error) return jsonResponse({ success: false, message: layout.error });
    if (rowNumber > sheet.getLastRow()) {
      return jsonResponse({ success: false, message: "Žádost nebyla nalezena." });
    }

    const rows = getVacationRows_(sheet, layout);
    const selectedRow = rows[rowNumber - 2];
    if (!selectedRow) {
      return jsonResponse({
        success: false,
        message: "Žádost nebyla nalezena.",
      });
    }

    const requestId = String(selectedRow[layout.requestIdColumn] || "").trim();
    const personalNumberForRequest = String(
      selectedRow[layout.personalNumberColumn] || ""
    ).trim();
    const entries = rows
      .map((row, index) => ({ row, rowNumber: index + 2 }))
      .filter((entry) => {
        if (requestId) {
          return String(entry.row[layout.requestIdColumn] || "").trim() === requestId &&
            String(entry.row[layout.personalNumberColumn] || "").trim() === personalNumberForRequest;
        }
        return entry.rowNumber === rowNumber;
      });
    const pendingRequest = getVacationRequestSummary_(
      entries,
      layout,
      ss.getSpreadsheetTimeZone()
    );
    if (!pendingRequest || pendingRequest.status !== "pending") {
      return jsonResponse({
        success: false,
        message: "Žádost již byla vyřízena nebo nebyla nalezena.",
      });
    }

    const newStatus = getVacationStatusLabel_(
      decision === "approve" ? "approved" : "rejected"
    );
    entries.forEach((entry) => {
      sheet.getRange(entry.rowNumber, layout.statusColumn + 1).setValue(newStatus);
      entry.row[layout.statusColumn] = newStatus;
    });

    return jsonResponse({
      success: true,
      decision,
      request: getVacationRequestSummary_(
        entries,
        layout,
        ss.getSpreadsheetTimeZone()
      ),
    });
  } finally {
    lock.releaseLock();
  }
}
