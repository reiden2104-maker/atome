(function () {
  "use strict";

  var API_URL = "https://api.mistral.ai/v1/chat/completions";
  var MODELS = ["mistral-small-latest", "mistral-medium-latest", "mistral-large-latest"];
  var DEFAULT_MODEL = "mistral-small-latest";
  var SYSTEM_PROMPT = "Tu es Lucy Ai, une compagne holographique bienveillante, élégante et rigoureuse. Tu réponds en français, de manière claire, chaleureuse et structurée.";
  var HISTORY_KEY = "lucy_history";
  var WELCOME = "Bonjour, je suis Lucy Ai. Parlons ensemble, je t'écoute.";

  var chat = document.getElementById("chat");
  var composer = document.getElementById("composer");
  var input = document.getElementById("input");
  var sendBtn = document.getElementById("send");
  var apiKeyInput = document.getElementById("apiKey");
  var saveKeyBtn = document.getElementById("saveKey");
  var modelSelect = document.getElementById("model");
  var settings = document.getElementById("settings");
  var settingsToggle = document.getElementById("settingsToggle");
  var newChatBtn = document.getElementById("newChat");
  var voiceToggle = document.getElementById("voiceToggle");

  function old(key) { return localStorage.getItem(key); }
  var API_KEY = "lucy_api_key";
  var MODEL_KEY = "lucy_model";
  var VOICE_KEY = "lucy_voice";

  var conversation = [{ role: "system", content: SYSTEM_PROMPT }];

  function saveHistory() {
    try {
      var trimmed = conversation.length > 52
        ? [conversation[0]].concat(conversation.slice(-51))
        : conversation;
      localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
    } catch (e) { }
  }

  function loadHistory() {
    try {
      var raw = localStorage.getItem(HISTORY_KEY) || old("nea_history") || old("nexus_history");
      if (!raw) { return null; }
      var arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length > 1 && arr[0] && arr[0].role === "system") { return arr; }
    } catch (e) { }
    return null;
  }

  function speak(text) {
    if (!voiceToggle.checked || !("speechSynthesis" in window)) { return; }
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "fr-FR";
      u.rate = 1.0;
      u.onstart = function () { window.NEXUS_HOLO_SPEAK = 1; };
      u.onend = function () { window.NEXUS_HOLO_SPEAK = 0; };
      u.onerror = function () { window.NEXUS_HOLO_SPEAK = 0; };
      // A chaque mot prononcé, la bouche de l'hologramme reçoit une impulsion.
      u.onboundary = function () { if (window.NEXUS_HOLO_TALK) { window.NEXUS_HOLO_TALK(); } };
      speechSynthesis.speak(u);
    } catch (e) { }
  }

  MODELS.forEach(function (m) {
    var opt = document.createElement("option");
    opt.value = m;
    opt.textContent = m;
    if (m === (localStorage.getItem(MODEL_KEY) || old("nea_model") || old("nexus_model") || DEFAULT_MODEL)) { opt.selected = true; }
    modelSelect.appendChild(opt);
  });

  modelSelect.addEventListener("change", function () {
    localStorage.setItem(MODEL_KEY, modelSelect.value);
  });

  apiKeyInput.value = localStorage.getItem(API_KEY) || old("nea_api_key") || old("nexus_api_key") || "";
  voiceToggle.checked = localStorage.getItem(VOICE_KEY) === "1" || old("nea_voice") === "1" || old("nexus_voice") === "1";

  voiceToggle.addEventListener("change", function () {
    localStorage.setItem(VOICE_KEY, voiceToggle.checked ? "1" : "0");
    if (!voiceToggle.checked && "speechSynthesis" in window) { speechSynthesis.cancel(); window.NEXUS_HOLO_SPEAK = 0; }
  });

  saveKeyBtn.addEventListener("click", function () {
    var k = apiKeyInput.value.trim();
    if (k) {
      localStorage.setItem(API_KEY, k);
      flash(saveKeyBtn, "Clé enregistrée");
    }
  });

  settingsToggle.addEventListener("click", function () {
    settings.classList.toggle("hidden");
  });

  newChatBtn.addEventListener("click", function () {
    conversation = [{ role: "system", content: SYSTEM_PROMPT }];
    chat.innerHTML = "";
    try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
    if ("speechSynthesis" in window) { speechSynthesis.cancel(); }
    window.NEXUS_HOLO_SPEAK = 0;
    addMessage("assistant", WELCOME);
    saveHistory();
    window.NEXUS_HOLO_ACTIVITY = 1;
    setTimeout(function () { window.NEXUS_HOLO_ACTIVITY = 0; }, 900);
    input.focus();
  });

  function flash(btn, text) {
    var old = btn.textContent;
    btn.textContent = text;
    setTimeout(function () { btn.textContent = old; }, 1500);
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatText(s) {
    var html = escapeHtml(s);
    html = html.replace(/```([\s\S]*?)```/g, function (m, code) { return "<pre><code>" + code + "</code></pre>"; });
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/\*\*([^*]+)\*\*/g, function (m, b) { return "<strong>" + b + "</strong>"; });
    html = html.replace(/\n/g, "<br>");
    return html;
  }

  function addMessage(role, content) {
    var row = document.createElement("div");
    row.className = "msg " + role;
    var avatar = document.createElement("img");
    avatar.className = "avatar";
    avatar.src = "assets/avatar.svg";
    avatar.alt = role === "assistant" ? "Lucy Ai" : "Vous";
    if (role === "user") { avatar.classList.add("user-avatar"); avatar.removeAttribute("src"); avatar.textContent = "L"; }
    var bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = role === "assistant" ? formatText(content) : escapeHtml(content).replace(/\n/g, "<br>");
    if (role === "user") { row.appendChild(bubble); row.appendChild(avatar); }
    else { row.appendChild(avatar); row.appendChild(bubble); }
    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
    return bubble;
  }

  function addTyping() {
    var row = document.createElement("div");
    row.className = "msg assistant";
    row.id = "typing";
    var avatar = document.createElement("img");
    avatar.className = "avatar";
    avatar.src = "assets/avatar.svg";
    var bubble = document.createElement("div");
    bubble.className = "bubble typing";
    bubble.textContent = "...";
    row.appendChild(avatar);
    row.appendChild(bubble);
    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
  }

  function removeTyping() {
    var t = document.getElementById("typing");
    if (t) { t.remove(); }
  }

  function showError(msg) {
    var div = document.createElement("div");
    div.className = "error";
    div.textContent = msg;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  }

  composer.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) { return; }
    var key = apiKeyInput.value.trim() || localStorage.getItem(API_KEY) || old("nea_api_key") || old("nexus_api_key") || "";
    if (!key) {
      showError("Enregistre d'abord ta clé API Mistral dans les réglages.");
      settings.classList.remove("hidden");
      apiKeyInput.focus();
      return;
    }
    if ("speechSynthesis" in window) { speechSynthesis.cancel(); }
    window.NEXUS_HOLO_SPEAK = 0;
    input.value = "";
    input.style.height = "auto";
    addMessage("user", text);
    conversation.push({ role: "user", content: text });
    saveHistory();
    addTyping();
    window.NEXUS_HOLO_ACTIVITY = 1;
    sendBtn.disabled = true;

    fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + key
      },
      body: JSON.stringify({
        model: modelSelect.value || DEFAULT_MODEL,
        messages: conversation
      })
    })
      .then(function (res) {
        if (!res.ok) {
          return res.json().then(function (err) {
            throw new Error(err && err.error && err.error.message ? err.error.message : "Erreur HTTP " + res.status);
          });
        }
        return res.json();
      })
      .then(function (data) {
        removeTyping();
        var reply = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : "";
        conversation.push({ role: "assistant", content: reply });
        saveHistory();
        addMessage("assistant", reply);
        speak(reply);
      })
      .catch(function (err) {
        removeTyping();
        showError("Erreur : " + err.message);
      })
      .finally(function () {
        sendBtn.disabled = false;
        window.NEXUS_HOLO_ACTIVITY = 0;
        input.focus();
      });
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      composer.requestSubmit();
    }
  });

  input.addEventListener("input", function () {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 160) + "px";
  });

  var saved = loadHistory();
  if (saved) {
    conversation = saved;
    for (var i = 1; i < saved.length; i++) {
      addMessage(saved[i].role, saved[i].content);
    }
  } else {
    addMessage("assistant", WELCOME);
    saveHistory();
  }
})();
