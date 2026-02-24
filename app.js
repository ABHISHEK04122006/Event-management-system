// Simple in-memory data store for demo purposes only
const db = {
  memberships: [],
  transactions: [],
};

let session = {
  user: null,
  role: null, // "admin" | "user"
};

function setSession(user, role) {
  session = { user, role };
  const info = document.getElementById("session-info");
  if (user && role) {
    info.textContent = `Logged in as ${user} (${role.toUpperCase()})`;
  } else {
    info.textContent = "";
  }
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => {
    s.classList.remove("active");
  });
  const target = document.getElementById(id);
  if (target) {
    target.classList.add("active");
  }
}

function requireLogin() {
  if (!session.user) {
    window.alert("Please login first.");
    showScreen("login-screen");
    return false;
  }
  return true;
}

function requireAdminAccess() {
  if (!requireLogin()) return false;
  if (session.role !== "admin") {
    window.alert("Maintenance menu can be accessed by Admin only.");
    return false;
  }
  return true;
}

function generateMembershipNumber() {
  return "M" + String(db.memberships.length + 1).padStart(4, "0");
}

function findMembershipByNumber(number) {
  return db.memberships.find((m) => m.number === number) || null;
}

function renderReport(type) {
  const container = document.getElementById("report-output");
  container.innerHTML = "";
  const list = document.createElement("div");

  let filtered = [];
  if (type === "members") {
    filtered = db.memberships.filter((m) => m.status === "active");
  } else if (type === "expired") {
    filtered = db.memberships.filter((m) => m.status === "expired");
  } else if (type === "cancelled") {
    filtered = db.memberships.filter((m) => m.status === "cancelled");
  }

  if (filtered.length === 0) {
    container.textContent = "No records to display.";
    return;
  }

  filtered.forEach((m) => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `
      <span>${m.number} - ${m.name}</span>
      <span class="badge ${
        m.status === "cancelled" ? "danger" : ""
      }">${m.status}</span>
    `;
    list.appendChild(row);
  });

  container.appendChild(list);
}

function renderTransactions() {
  const container = document.getElementById("txn-list");
  container.innerHTML = "";
  if (db.transactions.length === 0) {
    container.textContent = "No transactions yet.";
    return;
  }

  db.transactions.forEach((t) => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `
      <span>${t.membershipNumber} - ${t.type.toUpperCase()}</span>
      <span>${t.amount.toFixed(2)}</span>
    `;
    container.appendChild(row);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  // Initial state
  setSession(null, null);
  showScreen("login-screen");

  // Login handling
  const loginForm = document.getElementById("login-form");
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    const roleInput = loginForm.querySelector("input[name='role']:checked");
    const role = roleInput ? roleInput.value : null;

    if (!username || !password || !role) {
      window.alert("All fields are mandatory, including role.");
      return;
    }

    // Simple demo: accept any username/password
    setSession(username, role);
    loginForm.reset();
    // Reset role to default (admin) after reset
    loginForm.querySelector("input[name='role'][value='admin']").checked = true;
    showScreen("main-menu-screen");

    // For user role, visually indicate maintenance is not available
    const maintenanceBtn = document.getElementById("menu-maintenance");
    if (role === "user") {
      maintenanceBtn.disabled = true;
      maintenanceBtn.title = "Available to Admin only";
    } else {
      maintenanceBtn.disabled = false;
      maintenanceBtn.title = "";
    }
  });

  // Logout
  document.getElementById("logout-btn").addEventListener("click", () => {
    setSession(null, null);
    showScreen("login-screen");
  });

  // Main menu navigation
  document
    .getElementById("menu-maintenance")
    .addEventListener("click", () => {
      if (!requireAdminAccess()) return;
      showScreen("maintenance-menu-screen");
    });

  document.getElementById("menu-reports").addEventListener("click", () => {
    if (!requireLogin()) return;
    showScreen("reports-screen");
  });

  document
    .getElementById("menu-transactions")
    .addEventListener("click", () => {
      if (!requireLogin()) return;
      showScreen("transactions-screen");
    });

  // Maintenance menu
  document
    .getElementById("menu-add-membership")
    .addEventListener("click", () => {
      if (!requireAdminAccess()) return;
      showScreen("add-membership-screen");
    });

  document
    .getElementById("menu-update-membership")
    .addEventListener("click", () => {
      if (!requireAdminAccess()) return;
      showScreen("update-membership-screen");
    });

  // Generic back navigation buttons
  document.querySelectorAll(".nav-back").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-nav");
      if (!target) return;
      if (!requireLogin()) return;
      if (target === "maintenance-menu-screen" && !requireAdminAccess()) return;
      showScreen(target);
    });
  });

  // Add Membership form
  const addForm = document.getElementById("add-membership-form");
  addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!requireAdminAccess()) return;

    const name = document.getElementById("add-member-name").value.trim();
    const email = document.getElementById("add-member-email").value.trim();
    const phone = document.getElementById("add-member-phone").value.trim();
    const durationInput = addForm.querySelector(
      "input[name='add-duration']:checked"
    );
    const duration = durationInput ? durationInput.value : null;
    const consentChecked = document.getElementById("add-consent").checked;

    if (!name || !email || !phone || !duration) {
      window.alert("All fields are mandatory, including membership duration.");
      return;
    }
    if (!consentChecked) {
      window.alert("Please confirm that the details are correct (checkbox).");
      return;
    }

    const number = generateMembershipNumber();
    db.memberships.push({
      number,
      name,
      email,
      phone,
      durationMonths: Number(duration),
      status: "active",
    });

    window.alert(
      `Membership added successfully.\nMembership Number: ${number}\nDuration: ${duration} months.`
    );
    addForm.reset();
    // Reset default duration to 6 months
    addForm.querySelector("input[name='add-duration'][value='6']").checked =
      true;
  });

  // Update Membership screen
  const updateForm = document.getElementById("update-membership-form");
  const loadBtn = document.getElementById("load-membership-btn");
  const updateFields = document.getElementById("update-fields");
  const extendOptions = document.getElementById("extend-options");

  loadBtn.addEventListener("click", () => {
    if (!requireAdminAccess()) return;

    const number = document
      .getElementById("update-membership-number")
      .value.trim();
    if (!number) {
      window.alert("Membership Number is mandatory.");
      return;
    }

    const m = findMembershipByNumber(number);
    if (!m) {
      window.alert("No membership found for the given number.");
      updateFields.classList.add("hidden");
      return;
    }

    // Populate fields
    document.getElementById("update-member-name").value = m.name;
    document.getElementById("update-member-email").value = m.email;
    document.getElementById("update-member-phone").value = m.phone;

    updateFields.classList.remove("hidden");

    // Default selections: action = extend, extension = 6 months
    updateForm.querySelector("input[name='update-action'][value='extend']").checked =
      true;
    updateForm.querySelector(
      "input[name='extend-duration'][value='6']"
    ).checked = true;
    extendOptions.style.display = "block";
    document.getElementById("update-confirm").checked = false;
  });

  // Show/hide extension options depending on action
  updateForm
    .querySelectorAll("input[name='update-action']")
    .forEach((input) => {
      input.addEventListener("change", () => {
        const action = updateForm.querySelector(
          "input[name='update-action']:checked"
        ).value;
        if (action === "extend") {
          extendOptions.style.display = "block";
        } else {
          extendOptions.style.display = "none";
        }
      });
    });

  updateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!requireAdminAccess()) return;

    const number = document
      .getElementById("update-membership-number")
      .value.trim();
    if (!number) {
      window.alert("Membership Number is mandatory.");
      return;
    }

    const m = findMembershipByNumber(number);
    if (!m) {
      window.alert("No membership found for the given number.");
      return;
    }

    const name = document.getElementById("update-member-name").value.trim();
    const email = document.getElementById("update-member-email").value.trim();
    const phone = document.getElementById("update-member-phone").value.trim();
    if (!name || !email || !phone) {
      window.alert("All fields are mandatory.");
      return;
    }

    const action = updateForm.querySelector(
      "input[name='update-action']:checked"
    ).value;
    const confirmChecked = document.getElementById("update-confirm").checked;
    if (!confirmChecked) {
      window.alert("Please confirm you want to apply this action (checkbox).");
      return;
    }

    m.name = name;
    m.email = email;
    m.phone = phone;

    if (action === "extend") {
      const durationInput = updateForm.querySelector(
        "input[name='extend-duration']:checked"
      );
      const extension = durationInput ? Number(durationInput.value) : 6;
      m.durationMonths += extension;
      m.status = "active";
      window.alert(
        `Membership extended by ${extension} months.\nNew total duration: ${m.durationMonths} months.`
      );
    } else if (action === "cancel") {
      m.status = "cancelled";
      window.alert("Membership has been cancelled.");
    }

    updateForm.reset();
    updateFields.classList.add("hidden");
  });

  // Reports
  document
    .getElementById("generate-report-btn")
    .addEventListener("click", () => {
      if (!requireLogin()) return;
      const type = document.getElementById("report-type").value;
      renderReport(type);
    });

  // Transactions
  const txnForm = document.getElementById("transaction-form");
  txnForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!requireLogin()) return;

    const number = document
      .getElementById("txn-membership-number")
      .value.trim();
    const typeInput = txnForm.querySelector(
      "input[name='txn-type']:checked"
    );
    const type = typeInput ? typeInput.value : null;
    const amountValue = document.getElementById("txn-amount").value;
    const amount = Number(amountValue);
    const confirmChecked = document.getElementById("txn-confirm").checked;

    if (!number || !type || !amountValue) {
      window.alert("All fields are mandatory.");
      return;
    }
    if (!confirmChecked) {
      window.alert("Please confirm this transaction (checkbox).");
      return;
    }
    if (!(amount > 0)) {
      window.alert("Amount must be greater than 0.");
      return;
    }

    const membership = findMembershipByNumber(number);
    if (!membership) {
      window.alert("No membership found for the given number.");
      return;
    }
    if (membership.status === "cancelled") {
      window.alert(
        "Cannot perform transactions on a cancelled membership."
      );
      return;
    }

    db.transactions.push({
      membershipNumber: number,
      type,
      amount,
    });

    window.alert("Transaction recorded successfully.");
    txnForm.reset();
    txnForm.querySelector("input[name='txn-type'][value='payment']").checked =
      true;
    renderTransactions();
  });
});

