/* Royal Arena mobile screen templates.
   Markup is separated from account/navigation behaviour so screen layouts can be rebuilt
   independently without changing authentication, matchmaking or game-state contracts. */
(() => {
  "use strict";
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[ch]);

  function home(name) {
    const player = escapeHtml(name);
    return `
      <div class="lobby-shell royal-mobile-screen" data-mobile-screen="home">
        <button type="button" class="lobby-theme-toggle" id="lobbyThemeToggle" aria-label="Switch colour theme" title="Switch colour theme">🌙</button>
        <div class="lobby-top">
          <div><div class="intro-kicker">THE ROYAL TABLETOP</div><div class="intro-brand">♛ ROYAL ARENA</div><div class="lobby-edition">YOUR KINGDOM. YOUR NEXT MOVE.</div></div>
          <div class="lobby-crown">♔</div>
        </div>
        <div class="lobby-welcome"><div class="lobby-eyebrow">WELCOME BACK</div><h1>${player}</h1><p>Your arena is ready. Choose your next adventure, fresher.</p></div>
        <div class="lobby-profile">
          <div class="lobby-avatar">♟</div><div class="lobby-player-copy"><b>${player}</b><span>FRESHER PROFILE • YOUR PROGRESS IS SAVED</span></div>
          <button class="lobby-profile-link" id="lobbyMusicOpen" type="button" title="Open your personal music player">🎵 MY MUSIC</button>
          <button class="lobby-profile-link" data-home="profile">VIEW PROFILE <span>→</span></button>
        </div>
        <div class="lobby-section-heading"><span>EXPLORE THE ARENA</span><i>CHOOSE YOUR DESTINATION</i></div>
        <div class="intro-actions lobby-actions">
          <button class="intro-choice lobby-feature" data-home="play"><span class="lobby-card-icon">⚔</span><b>PLAY A GAME</b><span>Quick Match, AI, Bots, Local Play and Online Rooms</span><strong class="lobby-card-arrow">→</strong></button>
          <button class="intro-choice lobby-card lobby-leaderboard" data-home="leaderboard"><span class="lobby-card-icon">🏆</span><b>GLOBAL LEADERBOARD</b><span>View fresher rankings and standings</span></button>
          <button class="intro-choice lobby-card lobby-friends" data-home="friends"><span class="lobby-card-icon">🤝</span><b>FRIENDS & CHALLENGES</b><span>Connect and challenge friends</span></button>
        </div>
        <button class="intro-choice lobby-admin" id="adminHomeOpen" hidden><span class="lobby-card-icon">👑</span><b>SUPER ADMIN DASHBOARD</b><span>Private management area for the verified Super Admin.</span><strong class="lobby-card-arrow">→</strong></button>
        <div class="lobby-footer"><span>♛ ROYAL ARENA <i>•</i> PLAY FAIR. PLAY ROYALLY.</span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="intro-back" id="lobbyAppInfo">App Info / Credits</button><button class="intro-back" id="lobbySwitch">Switch account / Log out</button></div>
        </div>
      </div>`;
  }

  function gameLobby(name, details) {
    const d = details || {};
    const player = escapeHtml(name).toUpperCase();
    const icon = escapeHtml(d.icon || "🎮");
    const title = escapeHtml(d.title || "ROYAL ARENA");
    const copy = escapeHtml(d.copy || "");
    return `
      <div class="lobby-shell royal-game-lobby royal-mobile-screen" data-mobile-screen="game-lobby">
        <div class="lobby-top"><div><div class="intro-kicker">ROYAL ARENA · GAME LOBBY</div><div class="intro-brand">${icon} ${title}</div><div class="lobby-edition">YOUR OWN GAME. YOUR OWN LOBBY.</div></div><div class="lobby-crown">${icon}</div></div>
        <div class="lobby-welcome"><div class="lobby-eyebrow">WELCOME, ${player}</div><h1>${title}</h1><p>${copy}</p></div>
        <div class="royal-lobby-social-nav">
          <button type="button" data-lobby-social="profile">👤<b>PROFILE</b><small>Your player account</small></button>
          <button type="button" data-lobby-social="friends">🤝<b>FRIENDS</b><small>Shared friend list</small></button>
          <button type="button" data-lobby-social="challenge">⚔<b>CHALLENGE</b><small>Invite a friend to this game</small></button>
          <button type="button" data-lobby-social="leaderboard">🏆<b>LEADERBOARD</b><small>Player standings</small></button>
        </div>
        <div class="royal-game-lobby-actions">${d.actions || ""}</div>
        <button class="intro-back" id="introBack">← BACK TO HOME LOBBY</button>
      </div>`;
  }

  window.RoyalMobileScreens = Object.freeze({ home, gameLobby });
})();