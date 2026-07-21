import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ──────────────────────────────────────────────
//  🔑  PASTE YOUR FIREBASE CONFIG BELOW
// ──────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyBJZhpytfa21FlTGMDufS9q_01pJBp-KRw",
  authDomain: "rupa-123-134ee.firebaseapp.com",
  projectId: "rupa-123-134ee",
  storageBucket: "rupa-123-134ee.firebasestorage.app",
  messagingSenderId: "321240181610",
  appId: "1:321240181610:web:218fdd0e58fd90430a1313"
};

// ── Initialize Firebase ────────────────────────
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// ── DOM References ─────────────────────────────
const $loading = document.getElementById('loading');
const $signinCard = document.getElementById('signin-card');
const $signupCard = document.getElementById('signup-card');
const $dashboard = document.getElementById('dashboard');

const $signinForm = document.getElementById('signin-form');
const $signupForm = document.getElementById('signup-form');

const $signinEmail = document.getElementById('signin-email');
const $signinPass = document.getElementById('signin-password');
const $signupName = document.getElementById('signup-name');
const $signupEmail = document.getElementById('signup-email');
const $signupPass = document.getElementById('signup-password');

const $signinMsg = document.getElementById('signin-message');
const $signupMsg = document.getElementById('signup-message');

const $dashName = document.getElementById('dash-name');
const $dashEmail = document.getElementById('dash-email');
const $dashAvatar = document.getElementById('dash-avatar');

// ── Firestore Helper ───────────────────────────
async function saveUserToFirestore(user, extra = {}) {
  try {
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, {
      displayName: user.displayName || null,
      email: user.email || null,
      lastLoginAt: serverTimestamp(),
      ...extra
    }, { merge: true });
  } catch (err) {
    console.error('Firestore write failed:', err);
  }
}

// ── Helpers ─────────────────────────────────────
function showCard(card) {
  [$signinCard, $signupCard, $dashboard].forEach(c => c.classList.add('hidden'));
  card.classList.remove('hidden');
  // Re-trigger fade animation
  card.style.animation = 'none';
  card.offsetHeight; // reflow
  card.style.animation = '';
}

function showMessage(el, text, type = 'error') {
  el.textContent = text;
  el.className = 'message ' + type;
}

function clearMessages() {
  $signinMsg.textContent = '';
  $signupMsg.textContent = '';
}

function friendlyError(code) {
  const map = {
    'auth/invalid-email': 'Invalid email address.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/popup-closed-by-user': 'Sign-in popup was closed.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
  };
  return map[code] || 'Something went wrong. Please try again.';
}

// ── Toggle Sign-In / Sign-Up ────────────────────
document.getElementById('show-signup').addEventListener('click', () => { clearMessages(); showCard($signupCard); });
document.getElementById('show-signin').addEventListener('click', () => { clearMessages(); showCard($signinCard); });

// ── Email/Password Sign In ──────────────────────
$signinForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearMessages();
  try {
    const cred = await signInWithEmailAndPassword(auth, $signinEmail.value.trim(), $signinPass.value);
    await saveUserToFirestore(cred.user);
  } catch (err) {
    showMessage($signinMsg, friendlyError(err.code));
  }
});

// ── Email/Password Sign Up ──────────────────────
$signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearMessages();
  const name = $signupName.value.trim();
  if (!name) { showMessage($signupMsg, 'Please enter your name.'); return; }

  try {
    const cred = await createUserWithEmailAndPassword(auth, $signupEmail.value.trim(), $signupPass.value);
    // Save the display name
    await updateProfile(cred.user, { displayName: name });
    // Write new user profile to Firestore
    await saveUserToFirestore(cred.user, { createdAt: serverTimestamp() });
    // Reload to pick up the new displayName
    await cred.user.reload();
    showDashboard(auth.currentUser);
  } catch (err) {
    showMessage($signupMsg, friendlyError(err.code));
  }
});

// ── Google Sign-In ──────────────────────────────
document.getElementById('google-signin-btn').addEventListener('click', () => googleSignIn());
document.getElementById('google-signup-btn').addEventListener('click', () => googleSignIn());

async function googleSignIn() {
  clearMessages();
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    // For first-time Google users this creates the doc; for returning users it merges
    await saveUserToFirestore(cred.user, { createdAt: serverTimestamp() });
  } catch (err) {
    showMessage($signinMsg, friendlyError(err.code));
  }
}

// ── Sign Out ────────────────────────────────────
document.getElementById('logout-btn').addEventListener('click', () => signOut(auth));

// ── Show Dashboard ──────────────────────────────
function showDashboard(user) {
  const name = user.displayName || 'Queen';
  const email = user.email || '';
  $dashName.textContent = `Hey, ${name}! 💖`;
  $dashEmail.textContent = email;
  $dashAvatar.textContent = name.charAt(0).toUpperCase();

  // Set a random affirmation
  setRandomAffirmation();

  // Update streak (simple local tracking)
  updateStreak();

  showCard($dashboard);
}

// ── Auth State Listener ─────────────────────────
onAuthStateChanged(auth, (user) => {
  $loading.classList.add('hidden');
  if (user) {
    showDashboard(user);
  } else {
    showCard($signinCard);
  }
});

// ═══════════════════════════════════════════════════
// ✨  DASHBOARD INTERACTIVE FEATURES
// ═══════════════════════════════════════════════════

// ── Daily Affirmations ──────────────────────────
const affirmations = [
  "You are absolutely amazing and capable of anything!",
  "You are worthy of love, success, and happiness 🌟",
  "Today is YOUR day to shine, babe!",
  "You are stronger than you think 💪✨",
  "The world is better because you're in it 🌸",
  "You deserve all the good things coming your way!",
  "Be proud of how far you've come 🎀",
  "Your smile can light up the whole room 💡",
  "You are a masterpiece in progress 🎨",
  "Believe in yourself — you've got this! 💖",
  "You radiate confidence and kindness ✨",
  "Dream big, sparkle more, shine bright! 🌟",
  "You are enough, exactly as you are 🥰",
  "Your potential is limitless, keep going! 🚀",
  "Slay today like the queen you are 👑"
];

function setRandomAffirmation() {
  const $text = document.getElementById('affirmation-text');
  const idx = Math.floor(Math.random() * affirmations.length);
  $text.textContent = affirmations[idx];
}

// ── Login Streak ────────────────────────────────
function updateStreak() {
  const today = new Date().toDateString();
  const lastLogin = localStorage.getItem('spi_last_login');
  let streak = parseInt(localStorage.getItem('spi_streak') || '0');

  if (lastLogin === today) {
    // Already logged in today
  } else {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (lastLogin === yesterday.toDateString()) {
      streak += 1;
    } else {
      streak = 1;
    }
    localStorage.setItem('spi_last_login', today);
    localStorage.setItem('spi_streak', streak.toString());
  }

  document.getElementById('stat-streak').textContent = streak;
}

// ── To-Do List ──────────────────────────────────
const $todoInput = document.getElementById('todo-input');
const $todoAddBtn = document.getElementById('todo-add-btn');
const $todoList = document.getElementById('todo-list');
let completedCount = 0;

function updateTaskCount() {
  document.getElementById('stat-tasks').textContent = completedCount;
}

function createTodoItem(text) {
  const li = document.createElement('li');
  li.className = 'todo-item';

  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.addEventListener('change', () => {
    if (cb.checked) {
      li.classList.add('done');
      completedCount++;
    } else {
      li.classList.remove('done');
      completedCount = Math.max(0, completedCount - 1);
    }
    updateTaskCount();
  });

  const span = document.createElement('span');
  span.textContent = text;

  const delBtn = document.createElement('button');
  delBtn.textContent = '✕';
  delBtn.setAttribute('aria-label', 'Delete');
  delBtn.addEventListener('click', () => {
    if (cb.checked) {
      completedCount = Math.max(0, completedCount - 1);
      updateTaskCount();
    }
    li.remove();
  });

  li.appendChild(cb);
  li.appendChild(span);
  li.appendChild(delBtn);
  return li;
}

$todoAddBtn.addEventListener('click', () => {
  const text = $todoInput.value.trim();
  if (!text) return;
  $todoList.appendChild(createTodoItem(text));
  $todoInput.value = '';
  $todoInput.focus();

  // Add to activity feed
  addActivity('Added new task: ' + text, 'pink');
});

$todoInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $todoAddBtn.click();
  }
});

// Wire up default todo items
document.querySelectorAll('.todo-item').forEach(item => {
  const cb = item.querySelector('input[type="checkbox"]');
  const delBtn = item.querySelector('.todo-delete');

  cb.addEventListener('change', () => {
    if (cb.checked) {
      item.classList.add('done');
      completedCount++;
    } else {
      item.classList.remove('done');
      completedCount = Math.max(0, completedCount - 1);
    }
    updateTaskCount();
  });

  delBtn.addEventListener('click', () => {
    if (cb.checked) {
      completedCount = Math.max(0, completedCount - 1);
      updateTaskCount();
    }
    item.remove();
  });
});

// ── Mood Tracker ────────────────────────────────
const $moodGrid = document.getElementById('mood-grid');

$moodGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('.mood-btn');
  if (!btn) return;

  // Remove previous selection
  $moodGrid.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');

  const mood = btn.dataset.mood;
  document.getElementById('stat-mood').textContent = mood;

  addActivity(`Set mood to ${mood}`, 'lilac');
});

// ── Quick Actions (fun interactions) ────────────
document.getElementById('action-journal').addEventListener('click', () => {
  const entry = prompt('📖 Write a quick journal thought:');
  if (entry) {
    addActivity('Journal: "' + entry.substring(0, 40) + (entry.length > 40 ? '...' : '') + '"', 'mint');
    alert('✨ Journal entry saved! Keep reflecting, queen! 💖');
  }
});

document.getElementById('action-selfcare').addEventListener('click', () => {
  const tips = [
    '🧖‍♀️ Take a warm bath with your favorite scent!',
    '💅 Do a mini manicure — you deserve it!',
    '🧘 Try 5 minutes of deep breathing.',
    '🍵 Make yourself a cup of herbal tea.',
    '📱 Put your phone down for 15 minutes.',
    '🌸 Go outside and feel the sunshine.',
    '💤 Take a 20-minute power nap!',
    '🎶 Listen to your favorite feel-good song.',
    '📝 Write down 3 things you\'re grateful for.',
    '🤗 Give yourself a big hug — yes, really!'
  ];
  const tip = tips[Math.floor(Math.random() * tips.length)];
  alert(tip);
  addActivity('Got a self-care tip! 🧖‍♀️', 'peach');
});

document.getElementById('action-playlist').addEventListener('click', () => {
  const playlists = [
    { name: 'Barbie Dreamhouse Vibes 🏠', mood: 'funky & girly' },
    { name: 'Main Character Energy 💅', mood: 'confident & bold' },
    { name: 'Soft Girl Sundays 🌸', mood: 'chill & cozy' },
    { name: 'Boss Babe Beats 👑', mood: 'powerful & fierce' },
    { name: 'Starlit Serenity 🌙', mood: 'calm & peaceful' }
  ];
  const pick = playlists[Math.floor(Math.random() * playlists.length)];
  alert(`🎵 Playlist Suggestion:\n\n"${pick.name}"\nMood: ${pick.mood}\n\nPut it on and vibe! ✨`);
  addActivity('Got playlist: ' + pick.name, 'pink');
});

document.getElementById('action-goals').addEventListener('click', () => {
  const goal = prompt('🎯 What\'s your new goal?');
  if (goal) {
    // Add it as a todo
    $todoList.appendChild(createTodoItem('🎯 ' + goal));
    addActivity('Set a new goal: ' + goal.substring(0, 30), 'mint');
    alert('Goal added to your to-do list! You got this! 💪✨');
  }
});

// ── Activity Feed ───────────────────────────────
function addActivity(text, dotColor = 'pink') {
  const $feed = document.getElementById('activity-feed');
  const item = document.createElement('div');
  item.className = 'activity-item';

  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  item.innerHTML = `
    <div class="activity-item__dot activity-item__dot--${dotColor}"></div>
    <span class="activity-item__text">${text}</span>
    <span class="activity-item__time">${time}</span>
  `;

  // Insert at top
  $feed.insertBefore(item, $feed.firstChild);

  // Keep max 10 items
  while ($feed.children.length > 10) {
    $feed.removeChild($feed.lastChild);
  }
}
