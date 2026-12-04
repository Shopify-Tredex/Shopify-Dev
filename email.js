document.addEventListener("DOMContentLoaded", () => {
  const config = window.APP_CONFIG || {};
  const form = document.querySelector("#applicationForm, #partnerApplicationForm");
  if (!form) return;

  const status = form.querySelector(".form-note");
  const button = form.querySelector("button[type='submit']");
  const configured = config.emailjsPublicKey && config.emailjsServiceId && config.emailjsTemplateId;
  const isProgramApplication = form.id === "applicationForm";
  const buttonLabel = button?.textContent || "Submit application";

  if (configured && window.emailjs) {
    window.emailjs.init({ publicKey: config.emailjsPublicKey });
    if (status) status.textContent = "Your application will be sent securely by email.";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!configured || !window.emailjs) {
      if (status) status.textContent = "Application submission is unavailable right now. Please try again later.";
      return;
    }

    if (button) {
      button.disabled = true;
      button.textContent = "Submitting...";
    }
    if (status) status.textContent = "Sending your application...";

    try {
      await window.emailjs.sendForm(config.emailjsServiceId, config.emailjsTemplateId, form);
      if (isProgramApplication) {
        window.location.assign("/application-progress.html");
        return;
      }

      form.reset();
      if (status) status.textContent = "Application submitted successfully.";
    } catch (error) {
      if (status) status.textContent = "Submission failed. Please try again or contact support.";
      console.error(error);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = buttonLabel;
      }
    }
  });
});
