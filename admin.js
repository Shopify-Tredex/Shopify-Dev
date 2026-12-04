document.addEventListener("DOMContentLoaded", () => {
  const config = window.APP_CONFIG || {};
  const authView = document.querySelector("#authView");
  const adminView = document.querySelector("#adminView");
  const loginForm = document.querySelector("#adminLogin");
  const authStatus = document.querySelector("#adminAuthStatus");
  const tableBody = document.querySelector("#partnersTable");
  const modal = document.querySelector("#partnerModal");
  const closeModalButton = document.querySelector("#closePartnerModal");
  const partnerForm = document.querySelector("#partnerForm");
  let client = null;
  let editingId = null;
  let modalTrigger = null;

  if (config.supabaseUrl && config.supabaseAnonKey && window.supabase) {
    client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
  }

  async function loadPartners() {
    if (!client) {
      showTableMessage("Supabase is not configured.");
      return;
    }

    const { data, error } = await client
      .from("partners")
      .select("id,name,partner_code,skills,services,status")
      .order("created_at", { ascending: false });

    if (error) {
      showTableMessage(`Could not load partners: ${error.message}`);
      return;
    }

    renderPartners(data || []);
  }

  function showTableMessage(message) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.textContent = message;
    row.append(cell);
    tableBody.replaceChildren(row);
  }

  function showPartnerModal() {
    modalTrigger = document.activeElement;
    modal.classList.add("visible");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    partnerForm.querySelector("input").focus();
  }

  function hidePartnerModal(restoreFocus = true) {
    if (!modal.classList.contains("visible")) return;
    modal.classList.remove("visible");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (!restoreFocus) return;
    if (modalTrigger?.isConnected) modalTrigger.focus();
    else document.querySelector("#addPartner").focus();
  }

  function renderPartners(partners) {
    if (!partners.length) {
      showTableMessage("No partners found.");
      return;
    }

    tableBody.innerHTML = partners.map((partner) => `
      <tr>
        <td>${escapeHtml(partner.name)}</td>
        <td>${escapeHtml(partner.partner_code)}</td>
        <td>${escapeHtml(partner.skills || partner.services || "-")}</td>
        <td><span class="status-pill">${escapeHtml(partner.status)}</span></td>
        <td>
          <button class="button button-outline edit-partner" data-id="${escapeHtml(partner.id)}" type="button" style="min-height:38px;padding:8px 12px">Edit</button>
          <button class="button button-outline delete-partner" data-id="${escapeHtml(partner.id)}" type="button" style="min-height:38px;padding:8px 12px">Delete</button>
        </td>
      </tr>`).join("");

    tableBody.querySelectorAll(".edit-partner").forEach((button) => {
      button.addEventListener("click", async () => {
        const { data, error } = await client.from("partners").select("*").eq("id", button.dataset.id).single();
        if (error || !data) {
          alert(`Could not load this partner: ${error?.message || "Partner not found."}`);
          return;
        }
        editingId = data.id;
        partnerForm.elements.name.value = data.name || "";
        partnerForm.elements.partner_code.value = data.partner_code || "";
        partnerForm.elements.status.value = data.status || "active";
        partnerForm.elements.website.value = data.website || "";
        partnerForm.elements.services.value = data.services || "";
        partnerForm.elements.skills.value = data.skills || "";
        partnerForm.elements.personal_email.value = data.personal_email || "";
        partnerForm.elements.experience_years.value = data.experience_years ?? "";
        partnerForm.elements.stores_handled.value = data.stores_handled ?? "";
        document.querySelector("#modalTitle").textContent = "Edit partner";
        showPartnerModal();
      });
    });

    tableBody.querySelectorAll(".delete-partner").forEach((button) => {
      button.addEventListener("click", async () => {
        const partner = partners.find((item) => item.id === button.dataset.id);
        if (!partner || !window.confirm(`Delete partner "${partner.name}"?`)) return;

        const { error } = await client.from("partners").delete().eq("id", partner.id).select("id").single();
        if (error) {
          alert(`Could not delete partner: ${error.message}`);
          return;
        }
        loadPartners();
      });
    });
  }

  function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
  }

  function parseOptionalCount(value, fieldName) {
    if (value.trim() === "") return null;
    const count = Number(value);
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error(`${fieldName} must be a whole number greater than or equal to zero.`);
    }
    return count;
  }

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) {
      authStatus.textContent = "Supabase is not configured yet.";
      return;
    }

    const email = document.querySelector("#adminEmail").value.trim();
    const password = document.querySelector("#adminPassword").value;
    const { error } = await client.auth.signInWithPassword({ email, password });

    if (error) {
      authStatus.textContent = error.message;
      return;
    }

    authStatus.textContent = "";
    authView.hidden = true;
    adminView.hidden = false;
    loadPartners();
  });

  document.querySelector("#adminLogout")?.addEventListener("click", async (event) => {
    event.preventDefault();
    if (client) await client.auth.signOut();
    authView.hidden = false;
    adminView.hidden = true;
  });

  document.querySelector("#addPartner")?.addEventListener("click", () => {
    editingId = null;
    partnerForm.reset();
    document.querySelector("#modalTitle").textContent = "Add partner";
    showPartnerModal();
  });

  document.querySelector("#cancelModal")?.addEventListener("click", () => hidePartnerModal());
  closeModalButton?.addEventListener("click", () => hidePartnerModal());
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) hidePartnerModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hidePartnerModal();
  });

  partnerForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) return;

    const payload = {
      name: partnerForm.elements.name.value.trim(),
      partner_code: partnerForm.elements.partner_code.value.trim(),
      status: partnerForm.elements.status.value,
      website: partnerForm.elements.website.value.trim() || null,
      services: partnerForm.elements.services.value.trim() || null,
      skills: partnerForm.elements.skills.value.trim() || null,
      personal_email: partnerForm.elements.personal_email.value.trim() || null
    };

    try {
      payload.experience_years = parseOptionalCount(partnerForm.elements.experience_years.value, "Years of experience");
      payload.stores_handled = parseOptionalCount(partnerForm.elements.stores_handled.value, "Stores handled");
    } catch (error) {
      alert(error.message);
      return;
    }

    const result = editingId
      ? await client.from("partners").update(payload).eq("id", editingId).select("id").single()
      : await client.from("partners").insert(payload).select("id").single();

    if (result.error) {
      alert(result.error.message);
      return;
    }

    hidePartnerModal(false);
    loadPartners();
  });

  document.querySelector("#partnerSearch")?.addEventListener("input", async (event) => {
    if (!client) return;
    const term = event.target.value.trim();
    let query = client.from("partners").select("id,name,partner_code,skills,services,status").order("created_at", { ascending: false });
    if (term) query = query.or(`name.ilike.%${term}%,partner_code.ilike.%${term}%`);
    const { data, error } = await query;
    if (error) {
      showTableMessage(`Search failed: ${error.message}`);
      return;
    }
    renderPartners(data || []);
  });

  if (client) {
    client.auth.getSession().then(({ data }) => {
      if (data.session) {
        authView.hidden = true;
        adminView.hidden = false;
        loadPartners();
      }
    });
  }
});
