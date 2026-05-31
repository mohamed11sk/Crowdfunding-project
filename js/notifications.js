/**
 * Toastify + SweetAlert2 — reusable notifications (CDN globals: Toastify, Swal)
 */

(function () {
  "use strict";

  var TOAST_MS = 3000;
  var GRAVITY = "top";
  var POSITION = "right";

  function baseToast(style) {
    return {
      duration: TOAST_MS,
      gravity: GRAVITY,
      position: POSITION,
      stopOnFocus: true,
      close: true,
      style: style,
    };
  }

  /** Premium green success toast */
  window.showSuccess = function (message) {
    if (typeof Toastify === "undefined") {
      console.warn("Toastify not loaded:", message);
      return;
    }
    Toastify(
      Object.assign(baseToast({
        background: "linear-gradient(135deg, #059669 0%, #10b981 55%, #34d399 100%)",
        boxShadow: "0 10px 40px rgba(16, 185, 129, 0.35), inset 0 1px 0 rgba(255,255,255,0.15)",
        borderRadius: "14px",
        fontWeight: "600",
        fontSize: "0.95rem",
        padding: "14px 18px",
        maxWidth: "min(380px, 92vw)",
        color: "#042f2e",
      }), { text: message })
    ).showToast();
  };

  /** Premium red error toast */
  window.showError = function (message) {
    if (typeof Toastify === "undefined") {
      console.warn("Toastify not loaded:", message);
      return;
    }
    Toastify(
      Object.assign(baseToast({
        background: "linear-gradient(135deg, #b91c1c 0%, #ef4444 50%, #f87171 100%)",
        boxShadow: "0 10px 40px rgba(239, 68, 68, 0.35), inset 0 1px 0 rgba(255,255,255,0.12)",
        borderRadius: "14px",
        fontWeight: "600",
        fontSize: "0.95rem",
        padding: "14px 18px",
        maxWidth: "min(380px, 92vw)",
        color: "#fff",
      }), { text: message })
    ).showToast();
  };

  /** Neutral cancelled action */
  window.showCancelled = function () {
    if (typeof Toastify === "undefined") return;
    Toastify(
      Object.assign(baseToast({
        background: "linear-gradient(135deg, #475569 0%, #64748b 100%)",
        boxShadow: "0 8px 28px rgba(71, 85, 105, 0.35)",
        borderRadius: "14px",
        fontWeight: "600",
        fontSize: "0.95rem",
        padding: "14px 18px",
        maxWidth: "min(380px, 92vw)",
        color: "#f8fafc",
      }), { text: "Cancelled" })
    ).showToast();
  };

  /**
   * Delete confirmation with loader on Confirm.
   * @param {() => Promise<void>} onConfirm — async delete / API work
   * @param {{ successMessage?: string }} [options]
   * @returns {Promise<void>}
   */
  window.confirmDelete = function (onConfirm, options) {
    options = options || {};
    var successMessage = options.successMessage || "Deleted successfully.";

    if (typeof Swal === "undefined") {
      console.error("SweetAlert2 not loaded");
      return Promise.reject(new Error("SweetAlert2 not loaded"));
    }

    return Swal.fire({
      title: "Are you sure?",
      text: "This action cannot be undone",
      icon: "warning",
      iconColor: "#fbbf24",
      showCancelButton: true,
      confirmButtonText: "Confirm",
      cancelButtonText: "Cancel",
      focusCancel: true,
      showLoaderOnConfirm: true,
      allowOutsideClick: function () {
        return !Swal.isLoading();
      },
      background: "#141a22",
      color: "#f1f5f9",
      backdrop: "rgba(5, 8, 12, 0.78)",
      customClass: {
        popup: "swal-premium-popup",
        title: "swal-premium-title",
        htmlContainer: "swal-premium-text",
        confirmButton: "swal-btn swal-btn-confirm",
        cancelButton: "swal-btn swal-btn-cancel",
        actions: "swal-premium-actions",
      },
      buttonsStyling: false,
      preConfirm: function () {
        return onConfirm().catch(function (err) {
          var msg = err.message || "Request failed";
          showError(msg);
          Swal.showValidationMessage(msg);
          return false;
        });
      },
    }).then(function (result) {
      if (result.isConfirmed) {
        showSuccess(successMessage);
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        showCancelled();
      }
    });
  };
})();
