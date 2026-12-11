// Member Portal: Dashboard
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.16.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.16.0/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, query, where, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/9.16.0/firebase-firestore.js";
import { getDatabase, ref, get } from "https://www.gstatic.com/firebasejs/9.16.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDyqAiultYZzwcoRfQhNKRiCG3DuEBEsd8",
  authDomain: "backendlogsign.firebaseapp.com",
  databaseURL: "https://backendlogsign-default-rtdb.firebaseio.com",
  projectId: "backendlogsign",
  storageBucket: "backendlogsign.appspot.com",
  messagingSenderId: "1039275246750",
  appId: "1:1039275246750:web:ee61d0b254a2697a3e278f",
  measurementId: "G-C9R69XEVH7",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const rtdb = getDatabase(app);
const Portal = window.Portal;

const $ = (id) => document.getElementById(id);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Time-of-day greeting
const hour = new Date().getHours();
document.querySelectorAll("[data-greeting]").forEach((n) => {
  n.textContent = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
});

// Logout
$("logoutBtn").addEventListener("click", async (e) => {
  e.preventDefault();
  try {
    await signOut(auth);
    window.location.href = "../index.html";
  } catch (error) {
    console.error("Error signing out:", error);
  }
});

Portal.loading(true);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "/login.html";
    return;
  }
  try {
    const [adminDoc, userDoc] = await Promise.all([
      getDoc(doc(db, "Admin", user.uid)),
      getDoc(doc(db, "users", user.uid)),
    ]);
    const isAdmin = adminDoc.exists();
    if (!isAdmin && (!userDoc.exists() || !userDoc.data().isApproved)) {
      await signOut(auth);
      window.location.href = "/login.html?error=not_approved";
      return;
    }

    const data = userDoc.exists() ? userDoc.data() : {};
    Portal.setUser({
      uid: user.uid,
      name: data.name || user.displayName || (user.email || "").split("@")[0],
      photo: (data.profilePic && data.profilePic.url) || data.photoURL,
      role: isAdmin ? "Administrator" : "Member",
    });

    await Promise.allSettled([loadStats(), loadRecentAnnouncements(), loadUpcomingEvents()]);
  } catch (error) {
    console.error("Error checking user status:", error);
    await signOut(auth);
    window.location.href = "/login.html?error=check_failed";
  } finally {
    Portal.loading(false);
  }
});

/* ───────── Helpers ───────── */
function parseDMY(str) {
  const [d, m, y] = String(str || "").split("/").map(Number);
  return d && m && y ? new Date(y, m - 1, d) : null;
}
function toDate(v) {
  if (!v) return null;
  if (typeof v.toDate === "function") return v.toDate();
  const d = new Date(v);
  return isNaN(d) ? null : d;
}
function relative(date) {
  if (!date) return "";
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return `${days} days ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined });
}
function truncate(s, n = 90) {
  s = String(s || "");
  return s.length > n ? s.slice(0, n).trimEnd() + "…" : s;
}
function emptyState(list, icon, text) {
  list.innerHTML = "";
  const li = document.createElement("li");
  li.className = "p-empty";
  li.innerHTML = `<i class="fas ${icon}"></i><p></p>`;
  li.querySelector("p").textContent = text;
  list.appendChild(li);
}
function setStat(id, value) {
  const el = $(id);
  if (el) Portal.countUp(el, value);
}

/* ───────── Stats ───────── */
async function loadStats() {
  try {
    const [usersSnap, eventsSnap, annSnap] = await Promise.all([
      getDocs(query(collection(db, "users"), where("isApproved", "==", true))),
      getDocs(collection(db, "events")),
      get(ref(rtdb, "Announcements")),
    ]);

    // "events" holds both calendar events (with a title) and gallery albums (with images)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let photos = 0;
    let upcoming = 0;
    eventsSnap.forEach((d) => {
      const e = d.data();
      if (Array.isArray(e.images)) photos += e.images.length;
      const when = toDate(e.date);
      if (e.title && when && when >= today) upcoming++;
    });

    setStat("stat-members", usersSnap.size);
    setStat("stat-events", upcoming);
    setStat("stat-photos", photos);
    setStat("stat-announcements", annSnap.exists() ? Object.keys(annSnap.val()).length : 0);
  } catch (error) {
    console.error("Error loading stats:", error);
    ["stat-members", "stat-events", "stat-photos", "stat-announcements"].forEach((id) => { if ($(id)) $(id).textContent = "–"; });
  }
}

/* ───────── Announcements (Realtime Database) ───────── */
async function loadRecentAnnouncements() {
  const list = $("recentAnnouncements");
  try {
    const snapshot = await get(ref(rtdb, "Announcements"));
    if (!snapshot.exists()) return emptyState(list, "fa-bullhorn", "No announcements yet.");

    const items = [];
    snapshot.forEach((child) => { items.push({ id: child.key, ...child.val() }); });
    items.sort((a, b) => (parseDMY(b.Date) || 0) - (parseDMY(a.Date) || 0) || String(b.Time || "").localeCompare(String(a.Time || "")));

    list.innerHTML = "";
    items.slice(0, 4).forEach((a) => {
      const li = document.createElement("li");
      li.className = "p-item";
      li.tabIndex = 0;
      li.innerHTML = `<span class="p-icon"><i class="fas fa-bullhorn"></i></span><div><h4></h4><p></p><span class="p-time"><i class="far fa-clock"></i> <span></span></span></div>`;
      li.querySelector("h4").textContent = a.Title || "Announcement";
      li.querySelector("p").textContent = truncate(a.Body);
      li.querySelector(".p-time span").textContent = relative(parseDMY(a.Date)) + (a.Time ? ` · ${a.Time}` : "");
      const go = () => (window.location.href = "announcements.html");
      li.addEventListener("click", go);
      li.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
      list.appendChild(li);
    });
  } catch (error) {
    console.error("Error loading announcements:", error);
    emptyState(list, "fa-circle-exclamation", "Couldn't load announcements. Please refresh.");
  }
}

/* ───────── Upcoming events (Firestore) ───────── */
async function loadUpcomingEvents() {
  const list = $("upcomingEvents");
  try {
    const snap = await getDocs(query(collection(db, "events"), where("date", ">=", new Date()), orderBy("date", "asc"), limit(4)));
    if (snap.empty) return emptyState(list, "fa-calendar-check", "No upcoming events scheduled.");

    list.innerHTML = "";
    snap.forEach((d) => {
      const e = d.data();
      const when = toDate(e.date);
      const li = document.createElement("li");
      li.className = "p-item";
      li.tabIndex = 0;
      li.innerHTML = `<span class="p-date-badge"><small></small><b></b></span><div><h4></h4><p></p><span class="p-time"><i class="far fa-clock"></i> <span></span></span></div>`;
      li.querySelector("small").textContent = when ? MONTHS[when.getMonth()] : "";
      li.querySelector("b").textContent = when ? when.getDate() : "";
      li.querySelector("h4").textContent = e.title || "Church event";
      li.querySelector("p").textContent = truncate(e.description || e.location || "");
      li.querySelector(".p-time span").textContent = when
        ? when.toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit" })
        : "";
      const go = () => (window.location.href = "events.html");
      li.addEventListener("click", go);
      li.addEventListener("keydown", (ev) => { if (ev.key === "Enter") go(); });
      list.appendChild(li);
    });
  } catch (error) {
    console.error("Error loading events:", error);
    emptyState(list, "fa-circle-exclamation", "Couldn't load events. Please refresh.");
  }
}
