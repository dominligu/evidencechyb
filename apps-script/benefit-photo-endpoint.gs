const BENEFIT_PHOTO_FOLDER_ID = "1kHwkOUkszCcgZk4H4Q9U5OK17OttMmHy";
const MAX_BENEFIT_PHOTO_BYTES = 5 * 1024 * 1024;

function handleBenefitSubmission(request, ss) {
  const jsonResponse = (payload) =>
    ContentService.createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);

  const personalNumber = String(request.personalNumber || "").trim();
  const pin = String(request.pin || "").trim();
  const title = String(request.title || "").trim();

  if (!personalNumber || !pin || !title) {
    return jsonResponse({
      success: false,
      message: "Chybí osobní číslo, PIN nebo název přínosu.",
    });
  }

  const employeeSheet = ss.getSheetByName("Zaměstnanci");
  if (!employeeSheet) {
    return jsonResponse({
      success: false,
      message: "List Zaměstnanci nebyl nalezen.",
    });
  }

  const employee = employeeSheet.getDataRange().getValues().slice(1).find(
    (row) =>
      String(row[1]).trim() === personalNumber &&
      String(row[2]).trim() === pin
  );
  if (!employee) {
    return jsonResponse({
      success: false,
      message: "Ověření zaměstnance se nezdařilo.",
    });
  }

  const sheet = ss.getSheetByName("PRINOSY");
  if (!sheet) {
    return jsonResponse({
      success: false,
      message: "List PRINOSY nebyl nalezen.",
    });
  }

    const photos = Array.isArray(request.photos) ? request.photos : [];
  let photoUrls = [];

  if (photos.length > 0) {
    const extensions = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    for (const photo of photos) {
      const photoData = String(photo.data || "");
      const photoMimeType = String(photo.mimeType || "");
      const extension = extensions[photoMimeType];
      const maxBase64Length = Math.ceil(MAX_BENEFIT_PHOTO_BYTES / 3) * 4;

      if (!extension || photoData.length > maxBase64Length) {
        continue; // Přeskočit neplatné
      }

      try {
        const photoBytes = Utilities.base64Decode(photoData);
        if (photoBytes.length <= MAX_BENEFIT_PHOTO_BYTES) {
          const blob = Utilities.newBlob(
            photoBytes,
            photoMimeType,
            `prinos-${Utilities.getUuid()}.${extension}`
          );
          const file = DriveApp.getFolderById(BENEFIT_PHOTO_FOLDER_ID).createFile(blob);
          photoUrls.push(file.getUrl());
        }
      } catch (error) {
        // Ignorovat chyby u jednotlivých fotek
      }
    }
  }

  const finalPhotoUrl = photoUrls.join(", ");

  try {
    if (!String(sheet.getRange(1, 7).getValue() || "").trim()) {
      sheet.getRange(1, 7).setValue("Foto");
    }
    sheet.appendRow([
      new Date(),
      personalNumber,
      employee[0],
      title,
      String(request.description || ""),
      "Čeká na schválení",
      finalPhotoUrl,
    ]);
  } catch (error) {
    // V produkci by se zde mohl řešit úklid nahraných souborů při selhání zápisu do tabulky
    throw error;
  }

  return jsonResponse({ success: true, photo: finalPhotoUrl });
}

