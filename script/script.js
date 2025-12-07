const AppState = {
  currentUser: null,
  users: [],
  posts: [],
  comments: [],
  messages: []
};

/* ===== Utils ===== */
const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

const save = () => {
  localStorage.setItem("minisocial_ui", JSON.stringify(AppState));
};

const load = () => {
  const raw = localStorage.getItem("minisocial_ui");
  if (!raw) return;
  Object.assign(AppState, JSON.parse(raw));
};

const getUser = (id) => AppState.users.find((u) => u.id === id);

/* ===== Seed ===== */
function seed() {
  const a = { id: uid(), name: "Aline", handle: "@aline", bio: "UX Dev" };
  const b = { id: uid(), name: "Samir", handle: "@samir", bio: "JS Addict" };

  AppState.users = [a, b];
  AppState.posts = [
    {
      id: uid(),
      authorId: a.id,
      text: "Bienvenue sur MiniSocial ✨",
      createdAt: now(),
      likes: []
    }
  ];
  save();
}

/* ===== Time helper ===== */
function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}j`;
}

/* ===== Routes ===== */
const routes = {
  "#/login": LoginView,
  "#/feed": FeedView,
  "#/profile": ProfileView,
  "#/messages": MessagesView,
  "#/explore": FeedView
};

function navigate(hash) {
  location.hash = hash;
}

window.addEventListener("hashchange", render);

/* ===== Auth ===== */
function login(name, handle) {
  if (!handle) {
    alert("Handle requis");
    return;
  }

  if (!handle.startsWith("@")) {
    handle = "@" + handle.replace(/\s+/g, "").toLowerCase();
  }

  let user = AppState.users.find((u) => u.handle === handle);

  if (!user) {
    user = {
      id: uid(),
      name,
      handle,
      bio: "Nouveau membre"
    };
    AppState.users.push(user);
  }

  AppState.currentUser = user;
  save();
  navigate("#/feed");
  render();
}

function logout() {
  AppState.currentUser = null;
  save();
  navigate("#/login");
  render();
}

/* ===== Posts ===== */
function publishPost(text) {
  if (!text.trim()) return;

  AppState.posts.unshift({
    id: uid(),
    authorId: AppState.currentUser.id,
    text: text.trim(),
    createdAt: now(),
    likes: []
  });

  save();
  render();
}

function likePost(id) {
  const post = AppState.posts.find((p) => p.id === id);
  const me = AppState.currentUser.id;

  if (post.likes.includes(me)) {
    post.likes = post.likes.filter((u) => u !== me);
  } else {
    post.likes.push(me);
  }

  save();
  render();
}

/* ===== Comments ===== */
function addComment(postId, text) {
  if (!text.trim()) return;

  AppState.comments.push({
    id: uid(),
    postId,
    authorId: AppState.currentUser.id,
    text: text.trim(),
    createdAt: now()
  });

  save();
  render();
}

/* ===== Messages ===== */
function sendMessage(toId) {
  const input = document.getElementById("msgInput");
  const text = input.value.trim();
  if (!text) return;

  AppState.messages.push({
    id: uid(),
    fromId: AppState.currentUser.id,
    toId,
    text,
    createdAt: now(),
    read: false
  });

  save();
  openConversation(toId);
  updateMsgBadge();
}

function updateMsgBadge() {
  const badge = document.getElementById("msgBadge");
  if (!badge || !AppState.currentUser) return;

  const unread = AppState.messages.filter(
    (m) => m.toId === AppState.currentUser.id && !m.read
  ).length;

  badge.textContent = unread;
  badge.classList.toggle("hidden", unread === 0);
  badge.classList.toggle("alert", unread > 0);
}

function openConversation(userId) {
  const user = getUser(userId);

  const msgs = AppState.messages.filter(
    (m) =>
      (m.fromId === AppState.currentUser.id && m.toId === userId) ||
      (m.toId === AppState.currentUser.id && m.fromId === userId)
  );

  msgs.forEach((m) => {
    if (m.toId === AppState.currentUser.id) {
      m.read = true;
    }
  });

  save();
  updateMsgBadge();

  document.getElementById("app").innerHTML = `
    <section class="stack">
      <div class="card"><strong>Conversation avec ${user.name}</strong></div>

      <div class="stack">
        ${msgs
          .map(
            (m) => `
          <div>
            <strong>${getUser(m.fromId).name} :</strong>
            ${escapeHTML(m.text)}
            <span class="muted small">• ${timeAgo(m.createdAt)}</span>
          </div>
        `
          )
          .join("")}
      </div>

      <div style="display:flex; gap:.5rem;">
        <input id="msgInput" placeholder="Écrire un message..." />
        <button onclick="sendMessage('${userId}')">Envoyer</button>
      </div>
    </section>
  `;
}

/* ===== Views ===== */
function LoginView() {
  return `
    <div class="card" style="max-width:400px;margin:auto;">
      <h2>Connexion</h2>
      <input id="loginName" placeholder="Nom" />
      <input id="loginHandle" placeholder="@handle" />
      <button id="loginBtn">Connexion</button>
    </div>
  `;
}

function FeedView() {
  return `
    <div class="stack">
      <div class="card">
        <textarea id="composer" placeholder="Quoi de neuf ?"></textarea>
        <button id="publishBtn">Publier</button>
      </div>

      ${AppState.posts.map(PostItem).join("")}
    </div>
  `;
}

function ProfileView() {
  const me = AppState.currentUser;
  const myPosts = AppState.posts.filter((p) => p.authorId === me.id);

  return `
    <div class="card">
      <h2>${me.name}</h2>
      <p class="handle">${me.handle}</p>
      <p class="muted">${me.bio}</p>
    </div>

    <div class="stack">
      ${myPosts.map(PostItem).join("")}
    </div>
  `;
}

function MessagesView() {
  const me = AppState.currentUser;
  const users = AppState.users.filter((u) => u.id !== me.id);

  return `
    <section class="stack">
      <div class="card"><strong>Messagerie</strong></div>

      ${users
        .map(
          (u) => `
        <div class="card">
          <strong>${u.name}</strong> <span class="handle">${u.handle}</span>
          <button onclick="openConversation('${u.id}')">Ouvrir</button>
        </div>
      `
        )
        .join("")}
    </section>
  `;
}

/* ===== UI helpers ===== */
function Avatar() {
  return `<div class="avatar"></div>`;
}

function escapeHTML(str = "") {
  return str.replace(/[&<>"']/g, (c) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c])
  );
}

function PostItem(post) {
  const author = getUser(post.authorId);
  const comments = AppState.comments.filter((c) => c.postId === post.id);
  const liked = post.likes.includes(AppState.currentUser.id);

  return `
    <article class="card post">
      <div class="post-header">
        ${Avatar()}
        <div>
          <div class="author">${author.name}</div>
          <div class="handle">${author.handle}</div>
        </div>
      </div>

      <div>${escapeHTML(post.text)}</div>

      <div class="post-actions">
        <button class="circle-btn like ${liked ? "active" : ""}" onclick="likePost('${post.id}')">
          ❤️ <span class="circle-count">${post.likes.length}</span>
        </button>

        <button class="circle-btn" onclick="openComment('${post.id}')">
          💬 <span class="circle-count">${comments.length}</span>
        </button>
      </div>

      <div id="c-${post.id}" class="stack" style="display:none;">
        ${comments.map(CommentItem).join("")}
        <div style="display:flex; gap:.5rem;">
          <input id="ci-${post.id}" placeholder="Ajouter un commentaire..." />
          <button onclick="submitComment('${post.id}')">Envoyer</button>
        </div>
      </div>
    </article>
  `;
}

function CommentItem(c) {
  const author = getUser(c.authorId);
  return `
    <div>
      <strong>${author.name}</strong>
      <span class="handle">${author.handle}</span>
      <div class="muted small">${escapeHTML(c.text)}</div>
    </div>
  `;
}

/* ===== Comment UI ===== */
function openComment(id) {
  const el = document.getElementById("c-" + id);
  el.style.display = el.style.display === "none" ? "grid" : "none";
}

function submitComment(id) {
  const input = document.getElementById("ci-" + id);
  addComment(id, input.value);
  input.value = "";
}

/* ===== Render ===== */
function render() {
  const root = document.getElementById("app");
  const hash = location.hash || "#/login";

  if (!AppState.currentUser && hash !== "#/login") {
    navigate("#/login");
    return;
  }

  root.innerHTML = (routes[hash] || LoginView)();

  document.getElementById("logoutBtn")?.addEventListener("click", logout);

  if (hash === "#/login") {
    document.getElementById("loginBtn").onclick = () => {
      const name = document.getElementById("loginName").value || "Invité";
      const handle = document.getElementById("loginHandle").value;
      login(name, handle);
    };
  }

  if (hash === "#/feed") {
    document.getElementById("publishBtn").onclick = () =>
      publishPost(document.getElementById("composer").value);
  }

  updateMsgBadge();
}

/* ===== Init ===== */
document.addEventListener("DOMContentLoaded", () => {
  load();
  if (!AppState.users.length) seed();
  render();
});
