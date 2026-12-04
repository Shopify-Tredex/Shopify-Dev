document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("#verifyForm");
  const codeInput = document.querySelector("#partnerCode");
  const status = document.querySelector("#verifyStatus");
  const result = document.querySelector("#partnerResult");
  const detailsPanel = document.querySelector("#partnerDetailsPanel");
  const closeDetails = document.querySelector("#closePartnerDetails");
  const viewDetails = document.querySelector("#viewPartnerInformation");
  const verifyButton = form?.querySelector("button[type='submit']");
  if (!form) return;

  const config = window.APP_CONFIG || {};
  const client = config.supabaseUrl && config.supabaseAnonKey && window.supabase
    ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey)
    : null;

  function setText(selector, value) {
    document.querySelector(selector).textContent = value || "Not provided";
  }

  function safeWebsite(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function setDetailsExpanded(expanded, restoreFocus = false) {
    detailsPanel.hidden = !expanded;
    detailsPanel.classList.toggle("is-open", expanded);
    viewDetails.setAttribute("aria-expanded", String(expanded));
    viewDetails.textContent = expanded ? "Hide partner details" : "View full partner details";
    if (expanded) closeDetails.focus();
    else if (restoreFocus) viewDetails.focus();
  }

  function showPartner(partner) {
    setText("#resultName", partner.name);
    setText("#resultCode", partner.partner_code);
    setText("#profileFullName", partner.name);
    setText("#profileSummary", partner.services || partner.skills);
    setText("#profileCode", partner.partner_code);
    setText("#profileStatus", partner.status === "active" ? "Active" : partner.status);
    setText("#profileSkills", partner.skills);
    setText("#profileServices", partner.services);
    setText("#profileExperience", Number.isInteger(partner.experience_years) && partner.experience_years >= 0
      ? `${partner.experience_years} ${partner.experience_years === 1 ? "year" : "years"}`
      : "");
    setText("#profileStores", Number.isInteger(partner.stores_handled) && partner.stores_handled >= 0
      ? String(partner.stores_handled)
      : "");

    const email = document.querySelector("#profileEmail");
    email.textContent = partner.personal_email || "Not provided";
    if (partner.personal_email) email.href = `mailto:${partner.personal_email}`;
    else email.removeAttribute("href");

    const website = document.querySelector("#profileWebsite");
    const websiteUrl = safeWebsite(partner.website);
    website.textContent = websiteUrl || "Not provided";
    if (websiteUrl) website.href = websiteUrl;
    else website.removeAttribute("href");

    result.classList.add("visible");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = codeInput.value.trim();
    status.className = "status-message";
    result.classList.remove("visible");
    setDetailsExpanded(false);

    if (!code) return;
    if (!client) {
      status.textContent = "Partner verification is not configured yet.";
      status.classList.add("visible");
      return;
    }

    verifyButton.disabled = true;
    status.textContent = "Checking partner details...";
    status.classList.add("visible");

    try {
      const { data, error } = await client
        .rpc("verify_partner", { p_partner_id: code })
        .maybeSingle();

      if (error) {
        status.textContent = "Verification is temporarily unavailable.";
        console.error(error);
        return;
      }

      if (!data) {
        status.textContent = "No verified partner was found for this ID.";
        return;
      }

      status.textContent = "Verification successful";
      showPartner(data);
    } catch (error) {
      status.textContent = "Verification is temporarily unavailable.";
      console.error(error);
    } finally {
      verifyButton.disabled = false;
    }
  });

  viewDetails.addEventListener("click", () => {
    setDetailsExpanded(detailsPanel.hidden);
  });
  closeDetails.addEventListener("click", () => setDetailsExpanded(false, true));
  document.addEventListener("click", (event) => {
    if (!detailsPanel.hidden && !result.contains(event.target)) setDetailsExpanded(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !detailsPanel.hidden) setDetailsExpanded(false, true);
  });
});
