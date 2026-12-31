(function () {
  "use strict";

  var API_URL = "https://api.mistral.ai/v1/chat/completions";
  var MODELS = ["mistral-small-latest", "mistral-medium-latest", "mistral-large-latest"];
  var DEFAULT_MODEL = "mistral-small-latest";
  var SYSTEM_PROMPT = "Tu es Nexus Prime, chef de l'essaim, une intelligence artificielle élégante et rigoureuse. Tu réponds en français, de manière claire, structurée et professionnelle.";

  var chat = document.getElementById("chat");
  var composer = document.getElementById("composer");
  var input = document.getElementById("input");
  var sendBtn = document.getElementById("send");
  var apiKeyInput = document.getElementById("apiKey");
  var saveKeyBtn = document.getElementById("saveKey");
  var modelSelect = document.getElementById("model");
  var settings = document.getElementById("settings");
  var settingsToggle = document.getElementById("settingsToggle");

  var conversation = [{ role: "system", content: SYSTEM_PROMPT }];

  MODELS.forEach(function (m) {
    var opt = document.createElement("option");
    opt.value = m;
    opt.textContent = m;
    if (m === (localStorage.getItem("nexus_model") || DEFAULT_MODEL)) { opt.selected = true; }
    modelSelect.appendChild(opt);
  });

  modelSelect.addEventListener("change", function () {
    localStorage.setItem("nexus_model", modelSelect.value);
  });

  apiKeyInput.value = localStorage.getItem("nexus_api_key") || "";

  saveKeyBtn.addEventListener("click", function () {
    var k = apiKeyInput.value.trim();
    if (k) {
      localStorage.setItem("nexus_api_key", k);
      flash(saveKeyBtn, "Clé enregistrée");
    }
  });

  settingsToggle.addEventListener("click", function () {
    settings.classList.toggle("hidden");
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
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\n/g, "<br>");
    return html;
  }

  function addMessage(role, content) {
    var row = document.createElement("div");
    row.className = "msg " + role;
    var avatar = document.createElement("img");
    avatar.className = "avatar";
    avatar.src = "assets/avatar.svg";
    avatar.alt = role === "assistant" ? "Nexus Prime" : "Vous";
    if (role === "user") { avatar.classList.add("user-avatar"); avatar.removeAttribute("src"); avatar.textContent = "N"; }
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
    var key = apiKeyInput.value.trim() || localStorage.getItem("nexus_api_key") || "";
    if (!key) {
      showError("Veuillez d'abord enregistrer votre clé API Mistral dans les réglages.");
      settings.classList.remove("hidden");
      apiKeyInput.focus();
      return;
    }
    input.value = "";
    input.style.height = "auto";
    addMessage("user", text);
    conversation.push({ role: "user", content: text });
    addTyping();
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
        addMessage("assistant", reply);
      })
      .catch(function (err) {
        removeTyping();
        showError("Erreur : " + err.message);
      })
      .finally(function () {
        sendBtn.disabled = false;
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

  addMessage("assistant", "Bonjour, je suis Nexus Prime, chef de l'essaim. Comment puis-je vous être utile ?");
})();