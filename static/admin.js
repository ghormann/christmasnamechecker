song_count = 0;
warning_count = 0;

function adminInit() {
  refreshData();
  setInterval(refreshData, 2000);
}

function approve(name, phone) {
  $("#nameField").val(name);
  $("#notifyField").val(phone);
  $("input[name=pos][value='normal']").prop("checked", true);
}

function deleteName(name) {
  $("#nameField").val(name);
  $("input[name=pos][value='remove']").prop("checked", true);
}

// Escape text that came from the server (SMS bodies, phone numbers, etc.)
// before it is inserted into the page as HTML.
function escapeHtml(value) {
  return String(value === undefined || value === null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Phone numbers are placed inside javascript: links, so keep only the
// characters a phone number (or the literal 'Admin') can contain.
function safePhone(value) {
  return String(value === undefined || value === null ? "" : value).replace(/[^0-9A-Za-z+\-() ]/g, "");
}

// True when the user has a non-empty text selection inside the element.
function hasSelectionIn(selector) {
  var sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return false;
  var el = $(selector)[0];
  return !!el && (el.contains(sel.anchorNode) || el.contains(sel.focusNode));
}

// Replace a section's HTML, unless the user is selecting text in it.
// The periodic refresh would otherwise wipe out the selection before
// it can be copied; the next refresh after the selection clears catches up.
function setSection(selector, html) {
  if (hasSelectionIn(selector)) return;
  $(selector).html(html);
}

function updateButtons(buttons) {
  var html = [];

  // Sequence -> button lookup, sorted by sequence name then button.
  var pairs = [];
  for (const [color, sequences] of Object.entries(buttons)) {
    sequences.forEach(function (sequence) {
      pairs.push([String(sequence), String(color)]);
    });
  }
  pairs.sort(function (a, b) {
    return (
      a[0].localeCompare(b[0], undefined, { sensitivity: "base" }) ||
      a[1].localeCompare(b[1], undefined, { sensitivity: "base" })
    );
  });
  html.push("<table><tr><th>Sequence</th><th>Button</th></tr>");
  pairs.forEach(function (pair) {
    html.push("<tr><td>" + escapeHtml(pair[0]) + "</td><td>" + escapeHtml(pair[1]) + "</td></tr>");
  });
  html.push("</table>");

  // Existing view: sequences in order, grouped by button color.
  html.push("<ul>");
  for (const [color, sequences] of Object.entries(buttons)) {
    html.push("<li>" + escapeHtml(color));
    html.push("<ul>");
    sequences.forEach(function (sequence) {
      html.push("<li>" + escapeHtml(sequence) + "</li>");
    });
    html.push("</ul>");
    html.push("</li>");
  }
  html.push("</ul>");
  setSection("#buttons", html.join(""));
}


function selectPhone(p) {
  $("#to").val(p);
}

function secondsPast(ts) {
  var d = new Date();
  var seconds = d.getTime() / 1000;

  var diff = Math.floor(seconds - ts);
  msg = "";
  if (diff < 90) {
    msg = " (" + diff + " sec)";
  } else {
    diff = Math.round(diff / 60);
    msg = " (" + diff + " min)";
  }

  return msg;
}

function updateOutHistory(q) {
  html = [];
  q.forEach(function (obj) {
    html.push('<div class="row">');
    html.push('<div class="col">');
    html.push(escapeHtml(obj.message));
    html.push('</div><div class="col">');
    html.push(escapeHtml(obj.phone));
    html.push(secondsPast(obj.ts));
    html.push("</div></div>");
  });
  setSection("#outHistory", html.join(""));
}

function updateFppAction(q) {
  html = [];
  q.forEach(function (obj) {
    html.push('<div class="row">');
    html.push('<div class="col-5">');
    html.push(escapeHtml(obj.playlist));
    html.push('</div><div class="col-3">');
    html.push(secondsPast(obj.ts));
    html.push('</div><div class="col-4">');
    html.push(escapeHtml(obj.reason));
    html.push("</div></div>");
  });
  setSection("#fppActions", html.join(""));
}

function updateBlocked(q) {
  html = [];
  q.forEach(function (obj) {
    url = "/removeBlock?phone=" + encodeURIComponent(obj.phone);
    html.push('<div class="row">');
    html.push('<div class="col">');
    html.push(escapeHtml(obj.phone));
    html.push(' <a href="');
    html.push(escapeHtml(url));
    html.push('">del</a>');
    html.push('</div><div class="col">');
    html.push(secondsPast(obj.ts));
    html.push("/");
    html.push(escapeHtml(obj.length));
    html.push(" min</div></div>");
  });
  setSection("#blockHistory", html.join(""));
}

function updateHistory(q) {
  html = [];
  q.forEach(function (obj) {
    actions = [];
    html.push('<div class="row">');
    html.push('<div class="col');
    if (obj.blocked) {
      html.push(" blockedName");
    }
    if (!obj.valid) {
      html.push(" invalidName");
      actions.push("<a href=\"javascript:approve('");
      actions.push(encodeURIComponent(obj.name.replace(/'/g, "").replace(/ \[\]/g, "")));
      actions.push("', '");
      actions.push(encodeURIComponent(safePhone(obj.phone)));
      actions.push("')\">Add</a>");
    }
    html.push('">');
    html.push(escapeHtml(obj.name));
    html.push('</div><div class="col"><a href="javascript:selectPhone(\'');
    html.push(safePhone(obj.phone));
    html.push("')\">");
    html.push(escapeHtml(obj.phone));
    html.push('</a>')
    html.push('</div><div class="col">');
    html.push(actions.join(""));
    html.push(' ');
    html.push(escapeHtml(obj.recent));
    html.push(' ');
    html.push(secondsPast(obj.ts));

    html.push("</div></div>\n");
  });
  setSection("#textHistory", html.join(""));
}

function formatName(html, nameObj, className) {
  var name = nameObj.name;
  var url = "javascript:deleteName('" + encodeURIComponent(name) + "')";
  html.push('<div class="row">');
  html.push('<div class="col-6">');
  html.push('<span class="');
  html.push(className);
  html.push('">');
  html.push(escapeHtml(name));
  html.push("</span> ");
  html.push('</div><div class="col-4">');
  html.push(secondsPast(nameObj.ts));
  html.push('</div><div class="col-2"><a href="');
  html.push(escapeHtml(url));
  html.push('">DEL</a></div>');
  html.push("</div>\n");
}

function updateQueue(ready, q, qLow) {
  var html = [];
  ready.forEach(function (nameObj) {
    formatName(html, nameObj, "gjh-ready");
  });
  q.forEach(function (nameObj) {
    formatName(html, nameObj, '""');
  });
  qLow.forEach(function (nameObj) {
    formatName(html, nameObj, "lowPriority");
  });
  setSection("#queue", html.join(""));
  $("#queueSize").text(ready.length + ", " + q.length + ", " + qLow.length);

}

function refreshSong(data) {
  if (data.status === "idle") {
    $("#current-song").html("Idle");
    return;
  }
  var html = [];
  html.push(escapeHtml(data.title));
  html.push(": ");
  html.push(data.secondsRemaining);
  html.push(" / ");
  html.push(data.secondsTotal);
  $("#current-song").html(html.join(""));
}

function updateWarnings(warnings) {
  html = "<li>OK</li>"
  warning_count = warnings.length;
  if (warning_count > 0) {
    html = "";
    for (w of warnings) {
      html += "<li>"
      html += escapeHtml(w)
      html += '</li>'
    }
  }
  $("#fppd_warnings").html(html);
}

// Fill a vote dropdown from vote-now items, sorted by label. Only rebuilds
// when the list itself changes, so the periodic refresh does not reset the
// user's pick (or close the dropdown) while they are choosing.
var voteOptionKeys = {};
function updateVoteSelect(selector, items, labelKey) {
  var opts = (items || [])
    .map(function (item) {
      return { id: String(item.id), label: String(item[labelKey] || item.id) };
    })
    .sort(function (a, b) {
      return a.label.localeCompare(b.label, undefined, { sensitivity: "base" });
    });
  var key = JSON.stringify(opts);
  if (voteOptionKeys[selector] === key) return;
  voteOptionKeys[selector] = key;

  var select = $(selector);
  var current = select.val();
  var html = [];
  opts.forEach(function (o) {
    html.push('<option value="' + escapeHtml(o.id) + '">' + escapeHtml(o.label) + "</option>");
  });
  select.html(html.join(""));
  if (current && opts.some(function (o) { return o.id === current; })) {
    select.val(current);
  }
}

function refreshDebug(data) {
  var last_name = Math.round(
    (Date.now() - new Date(data.model.health.lastnamePlay)) / 60000
  );
  $("#current-api-status").html(escapeHtml(data.model.health.status) + " (" + warning_count + ")");
  //console.log(data.model)
  if (data.model.health.status == "ALL_OK" && warning_count == 0) {
    $("#current-api-status").removeClass("gjh-warning");
  } else {
    $("#current-api-status").addClass("gjh-warning");
  }

  var html = [];
  html.push("<table><tr><th>Status</th><td>");
  html.push(escapeHtml(data.model.health.status));
  html.push("</td></tr><tr><th>Name Status</th><td>");
  html.push(escapeHtml(data.model.current.nameStatus));
  html.push("</td></tr><tr><th>Last name</th><td>");
  html.push(last_name);
  html.push(' mins. <a href="/setNameGen" ');
  html.push('" onclick="return confirm(\'Are you sure?\');">Gen name</a>');
  html.push(" </td></tr>");

  html.push("<tr><th>Show Enabled</th><td>");
  html.push(data.model.current.enabled);
  html.push(' <a href="/setEnabled?enabled=');
  html.push(!data.model.current.enabled);
  html.push('" onclick="return confirm(\'Are you sure?\');">Toggle</a>');

  html.push("</td></tr><tr><th>Tunnel Enabled</th><td>");
  html.push(data.model.schedulerStatus.tunnelEnabled);
  html.push(' <a href="/setTunnelEnabled?enabled=');
  html.push(!data.model.schedulerStatus.tunnelEnabled);
  html.push('" onclick="return confirm(\'Are you sure?\');">Toggle</a>');

  html.push("</td></tr><tr><th>Show Skip Time:</th><td>");
  html.push(data.model.current.debug);
  html.push(' <a href="/setDebug?debug=');
  html.push(!data.model.current.debug);
  html.push('" onclick="return confirm(\'Are you sure?\');">Toggle</a>');

  html.push("</td></tr><tr><th>Short Show:</th><td>");
  html.push(data.model.current.isShortList);
  html.push(' <a href="/setShortShow?short=');
  html.push(!data.model.current.isShortList);
  html.push('" onclick="return confirm(\'Are you sure?\');">Toggle</a>');

  html.push("</td></tr></table>");
  setSection("#debug", html.join(""));
}

function refreshClockDebug(data, popcorn) {
  var html = [];
  html.push("<table>");
  html.push("<tr><th>Debug:</th><td>");
  html.push(data.debug);
  html.push(' <a href="/setClockDebug?debug=');
  html.push(!data.debug);
  html.push('" onclick="return confirm(\'Are you sure?\');">Toggle</a>');

  html.push("<tr><th>Popcorn:</th><td>");
  html.push(popcorn);
  html.push(' <a href="/setPopcorn?popcorn=');
  html.push(!popcorn);
  html.push('" onclick="return confirm(\'Are you sure?\');">Toggle</a>');

  html.push("</td></tr><tr><th>Timecheck:</th><td>");
  html.push(data.skipTime);
  html.push(' <a href="/setClockSkip?skip=');
  html.push(!data.skipTime);
  html.push('" onclick="return confirm(\'Are you sure?\');">Toggle</a>');

  html.push("</td></tr></table>");
  setSection("#clockdebug", html.join(""));
}

function updateInternal(songList, admin_song) {
  if (songList.length != song_count) {
    html = [];
    for (const song of songList) {
      html.push('<OPTION value="');
      html.push(escapeHtml(song));
      html.push('">');
      html.push(escapeHtml(song));
      html.push("</option>");
      $("#nextSong").html(html.join(""));
      song_count = songList.length;
    }
  }

  if (!admin_song) {
    admin_song = "No Song Scheduled";
  } else {
    admin_song = "Next Scheduled: " + admin_song;
  }
  $("#nextAdminSong").text(admin_song);
}

function refreshData() {
  //console.log('Refresh');
  var jqxhr = $.getJSON("/queueData", function () {
    //console.log( "Scheduled" );
  })
    .done(function (data) {
      //console.log(data);
      $("#lastRefresh").html(new Date().toLocaleString());
      updateQueue(data.ready, data.queue, data.queueLow);
      updateHistory(data.history);
      updateButtons(data.buttons);
      updateBlocked(data.blocked);
      updateOutHistory(data.outPhone);
      updateFppAction(data.fppActions);
      refreshClockDebug(data.timeinfo, data.popcorn);
      updateInternal(data.internal_songs, data.admin_song);
      updateWarnings(data.fppdWarnings);
    })
    .fail(function () {
      $("#current-api-status").html("Last query to queueData failed");
      $("#current-api-status").addClass("gjh-warning");
      console.log("Error quering server");
    })
    .always(function () {
      //console.log( "complete - Always" );
    });

  var jqxhr = $.getJSON("https://vote-now.org/api/model", function () {
    //console.log( "Scheduled" );
  })
    .done(function (data) {
      refreshDebug(data);
      refreshSong(data.model.current);
      updateVoteSelect("#voteSong", data.model.songs, "title");
      updateVoteSelect("#voteSnowman", data.model.snowmenQueue, "name");
    })
    .fail(function () {
      $("#current-api-status").html("Last query to vote-now failed");
      $("#current-api-status").addClass("gjh-warning");
      $("#debug").html("Error");
      console.log("Error quering vote-now");
    })
    .always(function () {
      //console.log( "complete - Always" );
    });
}
