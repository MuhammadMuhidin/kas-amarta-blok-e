"use client";

import AdminActionButton from "@/components/admin/AdminActionButton";

export default function AdminConfirmModal({
  open,
  title,
  description,
  confirmText = "Confirm",
  confirmDisabled = false,
  hideConfirm = false,
  cancelText = "Cancel",
  hideCancel = false,
  loading = false,
  loadingText = "Sending...",
  children,
  onCancel,
  onConfirm
}) {
  if (!open) return null;

  return (
    <div style={styles.overlay} onClick={onCancel}>
      <style>{confirmModalCss}</style>
      <div style={styles.modal} onClick={(event) => event.stopPropagation()}>
        <div style={styles.header}>
          <div style={styles.title}>{title}</div>
          {description && <div style={styles.description}>{description}</div>}
        </div>

        {children && <div className="admin-confirm-body" style={styles.body}>{children}</div>}

        <div style={styles.footer}>
          {!hideCancel && (
            <AdminActionButton onClick={onCancel} disabled={loading}>
              {cancelText}
            </AdminActionButton>
          )}
          {!hideConfirm && (
            <AdminActionButton onClick={onConfirm} disabled={confirmDisabled} loading={loading} loadingText={loadingText}>
              {confirmText}
            </AdminActionButton>
          )}
        </div>
      </div>
    </div>
  );
}

const confirmModalCss = `
  .admin-confirm-body > div {
    display: grid !important;
    gap: 0 !important;
    padding: 4px 12px !important;
    border: 1px solid var(--admin-border) !important;
    border-radius: 14px !important;
    background: var(--admin-row) !important;
  }

  .admin-confirm-body > div > div {
    padding: 11px 0 !important;
    border: 0 !important;
    border-bottom: 1px solid var(--admin-border) !important;
    border-radius: 0 !important;
    background: transparent !important;
  }

  .admin-confirm-body > div > div:last-child {
    border-bottom: 0 !important;
  }
`;

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 50000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    background: "rgba(2, 6, 23, 0.68)",
  },
  modal: {
    width: "100%",
    maxWidth: 580,
    maxHeight: "86vh",
    overflow: "hidden",
    display: "grid",
    gridTemplateRows: "auto minmax(0, 1fr) auto",
    borderRadius: 24,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-glass-elevated, var(--admin-card))",
    backdropFilter: "blur(var(--admin-glass-modal-blur, 0px))",
    WebkitBackdropFilter: "blur(var(--admin-glass-modal-blur, 0px))",
    color: "var(--admin-text)",
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.15)",
  },
  header: {
    padding: 18,
    borderBottom: "1px solid var(--admin-border)",
  },
  title: {
    fontSize: 17,
    fontWeight: 600,
    marginBottom: 5,
  },
  description: {
    color: "var(--admin-muted)",
    fontSize: 13,
    fontWeight: 600,
    lineHeight: 1.5,
  },
  body: {
    minHeight: 0,
    overflow: "auto",
    padding: 18,
  },
  footer: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 10,
    padding: 14,
    borderTop: "1px solid var(--admin-border)",
    background: "var(--admin-row)",
    flexWrap: "wrap",
  },
};
