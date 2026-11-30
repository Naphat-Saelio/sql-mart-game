/**
 * SQL Mart Classroom Research - Google Apps Script Backend
 * Deploy as Web App: Execute as "Me", Who has access: "Anyone"
 */

var SHEET_NAME = 'Submissions';

var HEADERS = [
  'submitted_at',
  'attempt_id',
  'mode',
  'full_name',
  'student_id',
  'class_name',
  'student_number',
  'score',
  'total_questions',
  'time_spent_sec',
  'tab_switch_count',
  'copy_paste_count',
  'right_click_devtools_count',
  'fullscreen_exit_count',
  'total_cheat_count',
  'cheat_details_json',
  'question_results_json',
];

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) || 'list';
    if (action === 'ping') {
      return jsonResponse_({ ok: true, message: 'SQL Mart Apps Script Ready' });
    }

    var sheet = getOrCreateSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse_({ ok: true, records: [] });
    }

    var values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    var records = values.map(function (row) {
      var cheatLogs = [];
      var questionResults = [];
      try {
        cheatLogs = row[15] ? JSON.parse(row[15]) : [];
      } catch (err) {
        cheatLogs = [];
      }
      try {
        questionResults = row[16] ? JSON.parse(row[16]) : [];
      } catch (err2) {
        questionResults = [];
      }

      return {
        submittedAt: String(row[0]),
        attemptId: String(row[1]),
        mode: String(row[2]) === 'practice' ? 'practice' : 'test',
        student: {
          fullName: String(row[3]),
          studentId: String(row[4]),
          className: String(row[5]),
          studentNumber: String(row[6]),
        },
        score: Number(row[7]) || 0,
        totalQuestions: Number(row[8]) || 10,
        timeSpentSec: Number(row[9]) || 0,
        cheatSummary: {
          tabSwitchCount: Number(row[10]) || 0,
          copyPasteCount: Number(row[11]) || 0,
          rightClickDevtoolsCount: Number(row[12]) || 0,
          fullscreenExitCount: Number(row[13]) || 0,
          totalCheatCount: Number(row[14]) || 0,
          logs: cheatLogs,
        },
        questionResults: questionResults,
        syncedToSheet: true,
      };
    });

    return jsonResponse_({ ok: true, records: records });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);

    var sheet = getOrCreateSheet_();
    var student = payload.student || {};
    var cheat = payload.cheatSummary || {};

    // Prevent duplicate attempt_id insertion on retries
    var attemptId = String(payload.attemptId || '');
    var lastRow = sheet.getLastRow();
    if (attemptId && lastRow > 1) {
      var existingIds = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
      for (var i = 0; i < existingIds.length; i++) {
        if (String(existingIds[i][0]) === attemptId) {
          return jsonResponse_({ ok: true, duplicate: true, attemptId: attemptId });
        }
      }
    }

    sheet.appendRow([
      payload.submittedAt || new Date().toISOString(),
      attemptId,
      payload.mode || 'test',
      student.fullName || '',
      student.studentId || '',
      student.className || '',
      student.studentNumber || '',
      Number(payload.score) || 0,
      Number(payload.totalQuestions) || 10,
      Number(payload.timeSpentSec) || 0,
      Number(cheat.tabSwitchCount) || 0,
      Number(cheat.copyPasteCount) || 0,
      Number(cheat.rightClickDevtoolsCount) || 0,
      Number(cheat.fullscreenExitCount) || 0,
      Number(cheat.totalCheatCount) || 0,
      JSON.stringify(cheat.logs || []),
      JSON.stringify(payload.questionResults || []),
    ]);

    return jsonResponse_({ ok: true, attemptId: attemptId });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
