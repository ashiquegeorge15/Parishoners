// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.16.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/9.16.0/firebase-analytics.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/9.16.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.16.0/firebase-firestore.js";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDyqAiultYZzwcoRfQhNKRiCG3DuEBEsd8",
  authDomain: "backendlogsign.firebaseapp.com",
  projectId: "backendlogsign",
  storageBucket: "backendlogsign.appspot.com",
  messagingSenderId: "1039275246750",
  appId: "1:1039275246750:web:ee61d0b254a2697a3e278f",
  measurementId: "G-C9R69XEVH7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth();
const fs = getFirestore(app);

//----- Login code start	  
document.getElementById("submitBtn").addEventListener("click", async function(event) {
  event.preventDefault();
  
  // Show loading indicator
  showLoading(true);
  
  try {
    // Get email and password
    var email = document.getElementById("email").value;
    var password = document.getElementById("pass").value;
    
    // Sign in with Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // OPTIMIZED: Check if admin by directly checking the document
    const adminDoc = await getDoc(doc(fs, "Admin", user.uid));
    if (adminDoc.exists()) {
      console.log("Admin login successful");
      
      // Update admin last login
      await updateDoc(doc(fs, "Admin", user.uid), {
        lastLogin: serverTimestamp()
      });
      
      // Redirect admin to admin dashboard
      window.location.href = "/admin/index.html";
      return;
    }
    
    // READ FROM USERS COLLECTION to check approval status
    const userDoc = await getDoc(doc(fs, "users", user.uid));
    
    if (!userDoc.exists()) {
      // This shouldn't happen normally, but handle just in case
      console.error("User authenticated but not found in users collection");
      notify("Your account is incomplete. Please contact the parish administrator.");
      await auth.signOut();
      showLoading(false);
      return;
    }
    
    const userData = userDoc.data();
    
    // Update last login timestamp in users collection
    await updateDoc(doc(fs, "users", user.uid), {
      lastLogin: serverTimestamp(),
      emailVerified: user.emailVerified || false
    });
    
    // Check if user is approved
    if (!userData.isApproved) {
      // Create/update access request
      await setDoc(doc(fs, "accessRequests", user.uid), {
        email: user.email,
        displayName: userData.name || email.split('@')[0],
        requestedAt: serverTimestamp(),
        status: 'pending',
        lastLogin: serverTimestamp()
      }, { merge: true });
      
      // Sign out user
      await auth.signOut();
      
      // Hide loading indicator
      showLoading(false);
      
      // Show pending approval message
      showPendingApprovalModal();
      
      return;
    }
    
    // User is approved, redirect to dashboard
    console.log("User login successful - approved user");
    window.location.href = "/auth/index.html";
    
  } catch (error) {
    console.error("Login error:", error);
    showLoading(false);
    
    if (error.code === "auth/user-not-found") {
      notify("We couldn't find an account with that email. Taking you to sign up…", "info");
      setTimeout(() => { window.location.href = "signup.html"; }, 1800);
    } else if (error.code === "auth/wrong-password" || error.code === "auth/invalid-credential" || error.code === "auth/invalid-login-credentials") {
      notify("Incorrect email or password. Please try again.");
      if (window.authFieldError) window.authFieldError("pass");
    } else if (error.code === "auth/invalid-email") {
      notify("Please enter a valid email address.");
      if (window.authFieldError) window.authFieldError("email");
    } else if (error.code === "auth/too-many-requests") {
      notify("Too many attempts. Please wait a moment, or reset your password.");
    } else if (error.code === "auth/network-request-failed") {
      notify("You appear to be offline. Check your connection and try again.");
    } else {
      notify("Login error: " + error.message);
    }
  }
});

// Inline message (falls back to alert if the UI helper isn't loaded)
function notify(msg, type) {
  if (typeof window.authNotice === "function") window.authNotice(msg, type);
  else alert(msg);
}

// Show/hide loading indicator
function showLoading(show) {
  const submitBtn = document.getElementById("submitBtn");
  
  if (show) {
    // Disable button, add loading class, and update content
    submitBtn.disabled = true;
    submitBtn.classList.add('loading-btn');
    submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Signing you in…`;
  } else {
    // Enable button, remove loading class, and restore content
    submitBtn.disabled = false;
    submitBtn.classList.remove('loading-btn');
    submitBtn.innerHTML = `<span class="btn-text">Login</span><span class="btn-icon"><i class="fas fa-arrow-right"></i></span>`;
  }
}

// Pending-approval modal. Exposed on window so the page can open it for ?error=not_approved
function showPendingApprovalModal() {
  const old = document.getElementById("pendingApprovalModal");
  if (old) old.remove();
  const modalHTML = `
    <div class="modal fade" id="pendingApprovalModal" tabindex="-1" aria-labelledby="pendingTitle" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-body text-center p-4 p-md-5">
            <div class="pending-art"><i class="fas fa-hourglass-half"></i></div>
            <h4 class="pending-title" id="pendingTitle">Waiting for approval</h4>
            <p class="text-muted mb-1">Your account is pending approval by a parish administrator.</p>
            <p class="text-muted mb-4">You'll be able to sign in as soon as your request is approved.</p>
            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">I understand</button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", modalHTML);
  const el = document.getElementById("pendingApprovalModal");
  const modal = new bootstrap.Modal(el);
  modal.show();
  el.addEventListener("hidden.bs.modal", function () { this.remove(); });
}
window.showPendingApprovalModal = showPendingApprovalModal;
  //----- End


  