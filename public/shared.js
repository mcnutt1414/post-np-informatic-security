// Modern React-style App Shell (Fixed Left Sidebar + Sticky Topbar) shared across all 6 pages.

const PAGE_META = {
  "/": { title: "Home & Deeds", sub: "Standalone P=NP-resistant property ownership & atomic sales" },
  "/deeds": { title: "Home & Deeds", sub: "Standalone P=NP-resistant property ownership & atomic sales" },
  "/agent": { title: "Security Agent (Optional Sidecar)", sub: "Detached zero-custody watchtower & plain-English Granny UX" },
  "/quantum-lab": { title: "Quantum Key Lab", sub: "50/50 photon splitter QRNG, 100-OTP key card & Shamir curve" },
  "/custodians": { title: "5-Vault Custodians", sub: "QKD/OTP inter-node mesh & live cryptographic attack tests" },
  "/global-network": { title: "1,000-Node Global Network", sub: "Decentralized world map, nation-state seizures & OS zero-day tests" },
  "/ledger": { title: "Property Ledger", sub: "Immutable audit trail with expandable IT-BFT proofs" },
  "/brief": { title: "Cryptographer Brief", sub: "First-principles architecture, math table & hackathon roadmap" },
};

const ICONS = {
  walkthrough: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>`,
  agent: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 2v6M8 14h.01M16 14h.01"/></svg>`,
  lab: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83"/></svg>`,
  vaults: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 3 7v6c0 5 3.8 9.4 9 10 5.2-.6 9-5 9-10V7l-9-5z"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  ledger: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h10"/></svg>`,
  brief: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>`,
};

window.SD = {
  state: null,
  activeUserId: sessionStorage.getItem("sd_active_user") || "granny",

  showToast(msg) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 4500);
  },

  mountShell(activeRoute) {
    const meta = PAGE_META[activeRoute] || PAGE_META["/"];
    const oldContainer = document.querySelector(".container");
    const pageNodes = Array.from(oldContainer.children).filter(el => el.id !== "app-shell");

    const layout = document.createElement("div");
    layout.className = "app-layout";
    layout.innerHTML = `
      <aside class="sidebar" id="sidebar">
        <div>
          <div class="sidebar-brand">
            <div class="brand-icon">SD</div>
            <div>
              <h1>Sovereign Deed</h1>
              <span>P=NP-RESISTANT v1.2</span>
            </div>
          </div>

          <div class="nav-group-label">Property App</div>
          <nav class="sidebar-nav">
            <a href="/" class="${activeRoute === "/" || activeRoute === "/deeds" ? "active" : ""}">${ICONS.home} Home &amp; Deeds</a>
            <a href="/ledger" class="${activeRoute === "/ledger" ? "active" : ""}">${ICONS.ledger} Property Ledger <span id="sideLedgerPill" class="nav-pill">0</span></a>
          </nav>

          <div class="nav-group-label">Crypto &amp; Network Labs</div>
          <nav class="sidebar-nav">
            <a href="/quantum-lab" class="${activeRoute === "/quantum-lab" ? "active" : ""}">${ICONS.lab} Quantum Key Lab</a>
            <a href="/custodians" class="${activeRoute === "/custodians" ? "active" : ""}">${ICONS.vaults} 5-Vault Custodians</a>
            <a href="/global-network" class="${activeRoute === "/global-network" ? "active" : ""}">${ICONS.globe} 1,000-Node Global Net</a>
          </nav>

          <div class="nav-group-label">Optional Add-On</div>
          <nav class="sidebar-nav">
            <a href="/agent" class="${activeRoute === "/agent" ? "active" : ""}">${ICONS.agent} Security Agent <span id="sideAgentPill" class="nav-pill">OFF</span></a>
          </nav>

          <div class="nav-group-label">Hackathon Docs</div>
          <nav class="sidebar-nav">
            <a href="/brief" class="${activeRoute === "/brief" ? "active" : ""}">${ICONS.brief} Cryptographer Brief</a>
          </nav>
        </div>

        <div class="sidebar-footer">
          <div class="cluster-mini" id="sidebarClusterStatus">
            <div><strong style="color:var(--text);">Cluster:</strong> 5/5 Honest Vaults</div>
            <div><strong style="color:var(--text);">Crypto:</strong> GF(2¹²⁷−1) IT-MPC</div>
          </div>
          <button class="btn-ghost" id="resetDemoBtn" style="width:100%; border-color:var(--border);">Reset Demo State</button>
        </div>
      </aside>

      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar-title">
            <button class="mobile-menu-btn" id="mobileMenuBtn">☰</button>
            <div>
              <h2>${meta.title}</h2>
              <p>${meta.sub}</p>
            </div>
          </div>
          <div class="toolbar">
            <button id="openWalkthroughBtn" class="btn-primary" style="padding:6px 11px;">▶ Walkthrough</button>
            <span class="muted">Acting as:</span>
            <select id="activeUserSelect"></select>
            <a href="/agent" id="agentStatusLink" class="badge" style="text-decoration:none; padding:6px 10px;">Agent: Detached</a>
          </div>
        </header>
        <main class="page-content" id="pageContent"></main>
      </div>
    `;

    const contentMount = layout.querySelector("#pageContent");
    pageNodes.forEach(node => contentMount.appendChild(node));
    oldContainer.replaceWith(layout);

    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });

    document.getElementById("openWalkthroughBtn").addEventListener("click", () => {
      if (window.openWalkthroughPopup) window.openWalkthroughPopup(0);
    });

    document.getElementById("activeUserSelect").addEventListener("change", async (e) => {
      this.activeUserId = e.target.value;
      sessionStorage.setItem("sd_active_user", this.activeUserId);
      await this.api("/api/agent/guard", { userId: this.activeUserId });
      const u = this.state.users.find(x => x.id === this.activeUserId);
      this.showToast(`Now acting as ${u?.name}`);
    });

    document.getElementById("resetDemoBtn").addEventListener("click", async () => {
      this.activeUserId = "granny";
      sessionStorage.setItem("sd_active_user", "granny");
      await this.api("/api/reset", {});
      this.showToast("Demo reset to initial state.");
      if (window.onDemoReset) window.onDemoReset();
    });
  },

  syncShellControls() {
    if (!this.state) return;
    const sel = document.getElementById("activeUserSelect");
    if (sel) {
      sel.innerHTML = this.state.users.map(u =>
        `<option value="${u.id}" ${u.id === this.activeUserId ? "selected" : ""}>${u.name} (${u.remainingOtps} OTPs)</option>`
      ).join("");
    }
    const link = document.getElementById("agentStatusLink");
    if (link) {
      link.textContent = this.state.agent.enabled ? "Agent: Connected" : "Agent: Detached";
      link.className = "badge " + (this.state.agent.enabled ? "green" : "");
    }
    const sideAgent = document.getElementById("sideAgentPill");
    if (sideAgent) {
      sideAgent.textContent = this.state.agent.enabled ? "ON" : "OFF";
      sideAgent.style.color = this.state.agent.enabled ? "var(--success)" : "var(--muted)";
    }
    const pill = document.getElementById("sideLedgerPill");
    if (pill) pill.textContent = this.state.ledger.length;

    const status = document.getElementById("sidebarClusterStatus");
    if (status) {
      const honest = this.state.custodians.filter(n => !n.compromised).length;
      const total = this.state.custodians.length;
      status.innerHTML = `
        <div><strong style="color:var(--text);">Cluster:</strong> <span style="color:${honest >= 4 ? "var(--success)" : "var(--danger)"}">${honest}/${total} Honest</span></div>
        <div><strong style="color:var(--text);">Pending Locks:</strong> ${this.state.pendingTransfers.length}</div>
      `;
    }
  },

  async api(path, body) {
    const res = await fetch(path, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    if (data.state) {
      this.state = data.state;
      this.syncShellControls();
      if (window.renderPage) window.renderPage(this.state);
    } else if (!body && path === "/api/state") {
      this.state = data;
      this.syncShellControls();
      if (window.renderPage) window.renderPage(this.state);
    }
    return data;
  },

  async init(activeRoute) {
    this.mountShell(activeRoute);
    this._loadWalkthroughModal(activeRoute);
    await this.api("/api/state");
    if (this.state && this.state.agent.guardedUserId !== this.activeUserId) {
      await this.api("/api/agent/guard", { userId: this.activeUserId });
    }
  },

  _loadWalkthroughModal(activeRoute) {
    if (document.getElementById("wt-script")) return;
    const s = document.createElement("script");
    s.id = "wt-script";
    s.src = "/walkthrough-modal.js";
    s.onload = () => {
      // Auto-open popup once per session on the home page
      if ((activeRoute === "/" || activeRoute === "/deeds") && !sessionStorage.getItem("sd_wt_seen")) {
        sessionStorage.setItem("sd_wt_seen", "1");
        if (window.openWalkthroughPopup) window.openWalkthroughPopup(0);
      }
    };
    document.body.appendChild(s);
  },
};
