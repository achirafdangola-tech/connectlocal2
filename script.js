// ================= AUTH =================

function register() {
    const username = document.getElementById("registerUsername").value;
    const password = document.getElementById("registerPassword").value;
    const photoInput = document.getElementById("registerPhoto");

    if (!username || !password) {
        alert("Remplissez tous les champs");
        return;
    }

    let users = JSON.parse(localStorage.getItem("users")) || [];

    if (users.find(user => user.username === username)) {
        alert("Utilisateur déjà existant");
        return;
    }

    const reader = new FileReader();

    reader.onload = function(event) {
        const photo = event.target.result;

        users.push({ username, password, photo, friends: [], friendRequests: [] });
        localStorage.setItem("users", JSON.stringify(users));

        alert("Compte créé !");
        window.location.href = "index.html";
    };

    if (photoInput.files[0]) {
        reader.readAsDataURL(photoInput.files[0]);
    } else {
        users.push({ username, password, photo: null, friends: [], friendRequests: [] });
        localStorage.setItem("users", JSON.stringify(users));
        alert("Compte créé !");
        window.location.href = "index.html";
    }
}

function login() {
    const username = document.getElementById("loginUsername").value;
    const password = document.getElementById("loginPassword").value;

    let users = JSON.parse(localStorage.getItem("users")) || [];

    const user = users.find(u => u.username === username && u.password === password);

    if (!user) {
        alert("Identifiants incorrects");
        return;
    }

    localStorage.setItem("currentUser", username);
    window.location.href = "feed.html";
}

function logout() {
    localStorage.removeItem("currentUser");
    window.location.href = "index.html";
}

// ================= DARK MODE =================

function toggleDarkMode() {
    document.body.classList.toggle("dark-mode");
}

// ================= POSTS =================

function initFeed() {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
        window.location.href = "index.html";
        return;
    }
    loadPosts();
}

function addPost() {
    const content = document.getElementById("postContent").value.trim();
    const currentUser = localStorage.getItem("currentUser");
    if (!content) return;

    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    posts.push({ id: Date.now(), username: currentUser, content, likes: 0, comments: [] });
    localStorage.setItem("posts", JSON.stringify(posts));
    document.getElementById("postContent").value = "";
    loadPosts();
}

function loadPosts() {
    const feed = document.getElementById("feed");
    if (!feed) return;

    feed.innerHTML = "";

    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    let users = JSON.parse(localStorage.getItem("users")) || [];
    const currentUser = localStorage.getItem("currentUser");
    const user = users.find(u => u.username === currentUser);
    const friends = user.friends || [];

    // Filtrer posts : amis + moi
    const visiblePosts = posts.filter(p => p.username === currentUser || friends.includes(p.username));

    visiblePosts.slice().reverse().forEach(post => {
        const postUser = users.find(u => u.username === post.username);
        const photo = postUser && postUser.photo ? postUser.photo : "";

        const div = document.createElement("div");
        div.className = "post";

        div.innerHTML = `
            <div class="post-header">
                <img src="${photo}">
                <strong>${post.username}</strong>
            </div>
            <p id="content-${post.id}">${post.content}</p>
            <div class="actions">
                <button onclick="likePost(${post.id})">❤️ ${post.likes}</button>
                ${post.username === currentUser ? `
                    <button onclick="editPost(${post.id})">✏️</button>
                    <button onclick="deletePost(${post.id})">🗑️</button>
                ` : ""}
            </div>
            <div>
                ${post.comments.map(c => `<p><b>${c.user}:</b> ${c.text}</p>`).join("")}
            </div>
            <input placeholder="Commenter..." onkeydown="if(event.key==='Enter') addComment(${post.id}, this.value)">
        `;
        feed.appendChild(div);
    });
}

function likePost(id) {
    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    const post = posts.find(p => p.id === id);
    post.likes++;
    localStorage.setItem("posts", JSON.stringify(posts));
    loadPosts();
}

function addComment(id, text) {
    if (!text.trim()) return;
    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    const post = posts.find(p => p.id === id);
    post.comments.push({ user: localStorage.getItem("currentUser"), text });
    localStorage.setItem("posts", JSON.stringify(posts));
    loadPosts();
}

function editPost(id) {
    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    const post = posts.find(p => p.id === id);
    const newContent = prompt("Modifier votre publication :", post.content);
    if (!newContent) return;
    post.content = newContent;
    localStorage.setItem("posts", JSON.stringify(posts));
    loadPosts();
}

function deletePost(id) {
    if (!confirm("Supprimer cette publication ?")) return;
    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    posts = posts.filter(p => p.id !== id);
    localStorage.setItem("posts", JSON.stringify(posts));
    loadPosts();
}

// ================= PROFILE & FRIENDS =================

function goProfile() { window.location.href = "profile.html"; }
function goFeed() { window.location.href = "feed.html"; }

function loadProfile() {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) { window.location.href = "index.html"; return; }

    let users = JSON.parse(localStorage.getItem("users")) || [];
    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    const user = users.find(u => u.username === currentUser);

    document.getElementById("profileName").innerText = currentUser;
    document.getElementById("profilePhoto").src = user.photo || "";

    const userPosts = posts.filter(p => p.username === currentUser);
    document.getElementById("postCount").innerText = userPosts.length;

    loadFriends();
}

// ================= FRIENDS =================

function loadFriends() {
    const currentUser = localStorage.getItem("currentUser");
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const user = users.find(u => u.username === currentUser);

    const friendList = document.getElementById("friendList");
    friendList.innerHTML = "";
    (user.friends || []).forEach(f => { const li = document.createElement("li"); li.textContent = f; friendList.appendChild(li); });

    const requestsList = document.getElementById("friendRequestsList");
    requestsList.innerHTML = "";
    (user.friendRequests || []).forEach(f => {
        const li = document.createElement("li");
        li.innerHTML = `${f} <button onclick="acceptFriend('${f}')">✔️</button> <button onclick="declineFriend('${f}')">❌</button>`;
        requestsList.appendChild(li);
    });
}

function sendFriendRequest() {
    const targetUsername = document.getElementById("addFriendUsername").value.trim();
    if (!targetUsername) return alert("Entrez un nom d'utilisateur");

    const currentUser = localStorage.getItem("currentUser");
    const users = JSON.parse(localStorage.getItem("users")) || [];

    const targetUser = users.find(u => u.username === targetUsername);
    const user = users.find(u => u.username === currentUser);

    if (!targetUser) return alert("Utilisateur non trouvé");
    if (targetUser.username === currentUser) return alert("Impossible de s'ajouter soi-même");
    if ((user.friends || []).includes(targetUsername)) return alert("Déjà ami");
    if ((targetUser.friendRequests || []).includes(currentUser)) return alert("Demande déjà envoyée");

    targetUser.friendRequests = targetUser.friendRequests || [];
    targetUser.friendRequests.push(currentUser);

    localStorage.setItem("users", JSON.stringify(users));
    alert("Demande envoyée !");
    document.getElementById("addFriendUsername").value = "";
    loadFriends();
}

function acceptFriend(friendUsername) {
    const currentUser = localStorage.getItem("currentUser");
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const user = users.find(u => u.username === currentUser);
    const friend = users.find(u => u.username === friendUsername);

    user.friends = user.friends || [];
    friend.friends = friend.friends || [];
    user.friends.push(friendUsername);
    friend.friends.push(currentUser);

    user.friendRequests = user.friendRequests.filter(f => f !== friendUsername);

    localStorage.setItem("users", JSON.stringify(users));
    loadFriends();
}

function declineFriend(friendUsername) {
    const currentUser = localStorage.getItem("currentUser");
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const user = users.find(u => u.username === currentUser);

    user.friendRequests = user.friendRequests.filter(f => f !== friendUsername);
    localStorage.setItem("users", JSON.stringify(users));
    loadFriends();
}