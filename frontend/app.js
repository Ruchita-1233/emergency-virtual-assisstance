// ===============================
// PWA Service Worker Registration
// ===============================
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/service-worker.js")
    .then(() => console.log("Service Worker registered"))
    .catch((err) => console.error("SW registration failed:", err));
}

// ===============================
// Global State
// ===============================
let authToken = localStorage.getItem("authToken") || null;

// ===============================
// Utility: Fetch wrapper with auth
// ===============================
async function apiRequest(url, method = "GET", data = null, authRequired = true) {
  const opts = {
    method,
    headers: { "Content-Type": "application/json" }
  };

  if (authRequired) {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("Not authenticated");
    opts.headers["Authorization"] = "Bearer " + token;
  }

  if (data) opts.body = JSON.stringify(data);

  // ✅ SAME-ORIGIN REQUEST (NO localhost)
  const res = await fetch(url, opts);

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(err.error || res.statusText);
  }

  return res.json();
}

// ===============================
// 🌟 Signup
// ===============================
async function signup(event) {
  event.preventDefault();

  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value.trim();

  try {
    const res = await apiRequest(
      "/api/signup",
      "POST",
      { name, email, password },
      false // ❗ auth NOT required
    );

    alert("Signup successful! Please login.");
    window.location.href = "login.html";

  } catch (err) {
    alert(err.message);
  }
}

// ===============================
// 🔑 Login
// ===============================
async function login(event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();

  if (!email || !password) {
    alert("Please enter both email and password");
    return;
  }

  try {
    const res = await apiRequest(
      "/api/login",
      "POST",
      { email, password },
      false // ❗ auth NOT required
    );

    localStorage.setItem("authToken", res.token);
    alert("Login successful!");
    window.location.href = "dashboard.html";

  } catch (error) {
    alert("Login failed: " + error.message);
  }
}

// ===============================
// 👥 Fetch Contacts
// ===============================
async function loadContacts() {
  try {
    const res = await apiRequest("/api/contacts");
    const list = document.getElementById("contactList");
    if (!list) return;

    list.innerHTML = "";
    res.contacts.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = `${c.name} - ${c.phone || ""} ${c.email || ""}`;
      list.appendChild(li);
    });

  } catch (err) {
    console.error(err);
    alert("Failed to load contacts");
  }
}

// ===============================
// ➕ Add Contact
// ===============================
async function addContact(event) {
  event.preventDefault();

  const name = document.getElementById("contactName").value;
  const phone = document.getElementById("contactPhone").value;
  const email = document.getElementById("contactEmail").value;

  try {
    await apiRequest("/api/contacts", "POST", { name, phone, email });
    alert("Contact added successfully!");
    loadContacts();
  } catch (err) {
    alert(err.message);
  }
}

// ===============================
// 🚨 SOS Alert
// ===============================
let alarmAudio;

async function sendSOS() {

  // 🔊 START ALARM IMMEDIATELY (THIS IS THE KEY FIX)
  alarmAudio = new Audio("police-siren-sound-effect-317645.mp3");
  alarmAudio.loop = true;
  alarmAudio.play().catch(err => {
    console.log("Audio play blocked:", err);
  });

  if (!navigator.geolocation) {
    alert("Geolocation not supported");
    return;
  }

  const message = document.getElementById("sosMessage").value;

  navigator.geolocation.getCurrentPosition(async (pos) => {
    const latitude = pos.coords.latitude;
    const longitude = pos.coords.longitude;

    try {
      await apiRequest("/api/sos", "POST", {
        phone: "+918088341507", // TEMP (OK for now)
        latitude,
        longitude,
        message
      });

      alert("🚨 SOS sent successfully!");
    } catch (err) {
      alert("Failed to send SOS");
    }
  });
}
function stopAlarm() {
  if (alarmAudio) {
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
  }
}
// ===============================
// 🚪 Logout
// ===============================
function logout() {
  localStorage.removeItem("authToken");
  window.location.href = "login.html";
}

// ===============================
// 🔐 Auth Guard
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("authToken");
  const isLoginPage = window.location.pathname.includes("login");

  if (!token && !isLoginPage) {
    window.location.href = "login.html";
    return;
  }

  if (document.getElementById("contactSection")) {
    loadContacts();
  }
});