import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  Chip,
  IconButton,
  Stack,
  CircularProgress,
  Alert,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Tooltip,
  TextField,
  InputAdornment,
} from "@mui/material";
import {
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Visibility as ViewIcon,
  Visibility,
  VisibilityOff,
  Block as SuspendIcon,
  Lock as CloseAccountIcon,
  Lock as LockIcon,
  CheckCircle as ActivateIcon,
  Groups as GroupsIcon,
  Verified as VerifiedIcon,
  PersonAdd as PersonAddIcon,
  Delete as DeleteIcon,
  Tag as TagIcon,
  Badge as BadgeIcon,
  FormatListNumbered as NumberIcon,
  MoreHoriz as ActionsIcon,
} from "@mui/icons-material";
import Swal from "sweetalert2";
import {
  ROLE_TABS,
  authJsonHeaders,
  getPortalToken,
  getPortalUser,
  profileImageSrc,
  primaryGreen,
  primaryDark,
  warmCream,
  textPrimary,
  textSecondary,
  textMuted,
  ghostBtnSx,
  primaryBtnSx,
  inputSx,
  usersListShellSx,
  accentGold,
  navy,
} from "./usersShared";
import {
  UsersHero,
  RoleTabs,
  PremiumDialog,
  DetailField,
  UserAvatar,
  RoleBadge,
  HeroActionButton,
} from "./usersUi";

const emptyAdminForm = () => ({
  full_name: "",
  email: "",
  phone: "",
  password: "",
});

const STATUS_STYLES = {
  active: {
    bgcolor: "rgba(27,94,168,0.1)",
    color: primaryDark,
    border: "rgba(27,94,168,0.2)",
  },
  pending_verification: {
    bgcolor: "rgba(200,168,64,0.15)",
    color: navy,
    border: "rgba(200,168,64,0.35)",
  },
  suspended: {
    bgcolor: "rgba(180,60,40,0.1)",
    color: "#9B2C1A",
    border: "rgba(180,60,40,0.25)",
  },
  closed: {
    bgcolor: "rgba(30,40,88,0.08)",
    color: textSecondary,
    border: "rgba(30,40,88,0.15)",
  },
};

function accountStatusOf(user) {
  const raw = String(user?.account_status || "").trim();
  if (raw && STATUS_STYLES[raw]) return raw;
  if (raw) return raw;
  return user?.is_active === false ? "suspended" : "active";
}

function formatAccountStatus(status) {
  return String(status || "—")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function StatusChip({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending_verification;
  return (
    <Chip
      label={formatAccountStatus(status)}
      size="small"
      sx={{
        fontWeight: 700,
        fontSize: "0.7rem",
        height: 24,
        bgcolor: style.bgcolor,
        color: style.color,
        border: `1px solid ${style.border}`,
      }}
    />
  );
}

function UsersTableSkeletonRows({ count = 8 }) {
  return Array.from({ length: count }, (_, idx) => (
    <TableRow key={`skeleton-${idx}`} sx={{ "& td": { borderColor: "rgba(27,94,168,0.06)", py: 1 } }}>
      <TableCell>
        <Skeleton variant="text" width={18} height={18} sx={{ mx: "auto" }} />
      </TableCell>
      <TableCell>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Skeleton variant="circular" width={36} height={36} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Skeleton variant="text" width="48%" height={16} />
            <Skeleton variant="text" width="64%" height={14} />
          </Box>
        </Stack>
      </TableCell>
      <TableCell>
        <Skeleton variant="rounded" width={72} height={24} sx={{ borderRadius: "8px" }} />
      </TableCell>
      <TableCell>
        <Skeleton variant="rounded" width={64} height={24} sx={{ borderRadius: "8px" }} />
      </TableCell>
      <TableCell align="right">
        <Stack direction="row" spacing={0.75} justifyContent="flex-end">
          <Skeleton variant="circular" width={28} height={28} />
          <Skeleton variant="circular" width={28} height={28} />
          <Skeleton variant="circular" width={28} height={28} />
        </Stack>
      </TableCell>
    </TableRow>
  ));
}

function UsersCardSkeletonList({ count = 6 }) {
  return (
    <Stack spacing={1.25} sx={{ p: { xs: 1.25, sm: 1.5 } }}>
      {Array.from({ length: count }, (_, idx) => (
        <Box
          key={`card-skeleton-${idx}`}
          sx={{
            p: 1.5,
            borderRadius: "16px",
            border: "1px solid rgba(27,94,168,0.1)",
            bgcolor: "var(--kd-surface)",
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Skeleton variant="circular" width={48} height={48} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Skeleton variant="text" width="55%" height={18} />
              <Skeleton variant="text" width="75%" height={14} />
            </Box>
            <Skeleton variant="rounded" width={28} height={22} />
          </Stack>
          <Stack spacing={1} sx={{ mt: 1.5 }}>
            <Skeleton variant="rounded" height={42} sx={{ borderRadius: "12px" }} />
            <Skeleton variant="rounded" height={42} sx={{ borderRadius: "12px" }} />
            <Skeleton variant="rounded" height={42} sx={{ borderRadius: "12px" }} />
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}

function CardField({ icon, label, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        gap: 1.1,
        alignItems: "flex-start",
        p: 1.15,
        borderRadius: "12px",
        bgcolor: warmCream,
        border: "1px solid rgba(27,94,168,0.1)",
        minWidth: 0,
      }}
    >
      <Box
        sx={{
          width: 30,
          height: 30,
          borderRadius: "9px",
          bgcolor: "rgba(27,94,168,0.08)",
          color: primaryGreen,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          mt: 0.1,
          "& svg": { fontSize: "1rem" },
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          sx={{
            fontSize: "0.62rem",
            fontWeight: 700,
            color: textMuted,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            lineHeight: 1.2,
            mb: 0.35,
          }}
        >
          {label}
        </Typography>
        <Box sx={{ minWidth: 0 }}>{children}</Box>
      </Box>
    </Box>
  );
}

function UserMobileCard({ row, index, actions }) {
  const status = accountStatusOf(row);
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: "16px",
        border: "1px solid rgba(27,94,168,0.12)",
        bgcolor: "var(--kd-surface)",
        boxShadow: "0 8px 22px -14px rgba(20,26,58,0.2)",
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.35 }}>
        <UserAvatar name={row.full_name} role={row.role} src={row} size={48} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            sx={{
              fontWeight: 800,
              color: textPrimary,
              fontSize: "0.98rem",
              lineHeight: 1.25,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.full_name || "—"}
          </Typography>
          <Typography
            sx={{
              fontSize: "0.76rem",
              color: textSecondary,
              mt: 0.2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.email}
          </Typography>
        </Box>
      </Stack>

      <Stack spacing={1}>
        <CardField icon={<NumberIcon fontSize="small" />} label="#">
          <Typography sx={{ fontWeight: 700, fontSize: "0.88rem", color: textPrimary }}>
            {index}
          </Typography>
        </CardField>
        <CardField icon={<PersonIcon fontSize="small" />} label="User">
          <Typography sx={{ fontWeight: 700, fontSize: "0.88rem", color: textPrimary, lineHeight: 1.3 }}>
            {row.full_name || "—"}
          </Typography>
          <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mt: 0.35, minWidth: 0 }}>
            <EmailIcon sx={{ fontSize: 14, color: textMuted, flexShrink: 0 }} />
            <Typography
              sx={{
                fontSize: "0.76rem",
                color: textSecondary,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {row.email}
            </Typography>
          </Stack>
          {row.phone ? (
            <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mt: 0.25, minWidth: 0 }}>
              <PhoneIcon sx={{ fontSize: 14, color: textMuted, flexShrink: 0 }} />
              <Typography sx={{ fontSize: "0.76rem", color: textSecondary }}>{row.phone}</Typography>
            </Stack>
          ) : null}
        </CardField>
        <CardField icon={<TagIcon fontSize="small" />} label="Role">
          <RoleBadge role={row.role} />
        </CardField>
        <CardField icon={<BadgeIcon fontSize="small" />} label="Account status">
          <StatusChip status={status} />
        </CardField>
        <CardField icon={<ActionsIcon fontSize="small" />} label="Actions">
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ pt: 0.15 }}>
            {actions.map((action) => (
              <Tooltip key={action.title} title={action.title}>
                <IconButton
                  size="small"
                  onClick={action.onClick}
                  sx={{
                    color: action.color,
                    bgcolor: "rgba(27,94,168,0.05)",
                    border: "1px solid rgba(27,94,168,0.1)",
                    borderRadius: "10px",
                    "&:hover": { bgcolor: warmCream },
                  }}
                >
                  {action.icon}
                </IconButton>
              </Tooltip>
            ))}
          </Stack>
        </CardField>
      </Stack>
    </Box>
  );
}

async function promptReason({ title, confirmText, placeholder }) {
  const result = await Swal.fire({
    title,
    input: "textarea",
    inputLabel: "Reason (required)",
    inputPlaceholder: placeholder || "Explain why this action is needed…",
    inputAttributes: { "aria-label": "Reason" },
    showCancelButton: true,
    confirmButtonColor: primaryGreen,
    cancelButtonColor: "#78716C",
    confirmButtonText: confirmText,
    inputValidator: (value) => {
      if (!value || String(value).trim().length < 3) {
        return "Please enter a reason of at least 3 characters.";
      }
      return null;
    },
  });
  if (!result.isConfirmed) return null;
  return String(result.value).trim();
}

export default function UsersTable() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const initialTab = Math.max(
    0,
    ROLE_TABS.findIndex((tab) => tab.value === searchParams.get("role"))
  );
  const [activeTab, setActiveTab] = useState(initialTab >= 0 ? initialTab : 0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [openView, setOpenView] = useState(false);
  const [openCreate, setOpenCreate] = useState(false);
  const [createForm, setCreateForm] = useState(emptyAdminForm());
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const actor = getPortalUser();
  const activeRoleTab = ROLE_TABS[activeTab] || ROLE_TABS[0];
  const activeRole = activeRoleTab.value;
  const isAdminTab = activeRole === "admin";
  const isCustomerTab = activeRole === "customer";
  const isDriverTab = activeRole === "driver";
  const moderationEnabled = isCustomerTab || isDriverTab;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = getPortalToken();
    if (!token) {
      setError("Please sign in again.");
      setLoading(false);
      return;
    }

    const role = ROLE_TABS[activeTab]?.value || "admin";
    const params = new URLSearchParams({
      page: String(page + 1),
      limit: String(rowsPerPage),
      role,
    });

    try {
      const response = await fetch(`/api/users?${params.toString()}`, {
        method: "GET",
        headers: authJsonHeaders(token),
      });

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        setError(
          response.status === 404
            ? "API endpoint not found. Is the server running?"
            : "Invalid response from server."
        );
        setUsers([]);
        setTotalUsers(0);
        return;
      }

      if (!response.ok) {
        setError(data.message || `Request failed (${response.status})`);
        setUsers([]);
        setTotalUsers(0);
        return;
      }

      if (data.success) {
        setUsers(Array.isArray(data.data) ? data.data : []);
        setTotalUsers(data.pagination?.total ?? 0);
      } else {
        setError(data.message || "Failed to load users.");
        setUsers([]);
        setTotalUsers(0);
      }
    } catch (e) {
      setError(e.message || "Network error.");
      setUsers([]);
      setTotalUsers(0);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, activeTab]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const roleFromUrl = searchParams.get("role");
    const idx = ROLE_TABS.findIndex((tab) => tab.value === roleFromUrl);
    if (idx < 0) return;
    setActiveTab((prev) => (prev === idx ? prev : idx));
  }, [searchParams]);

  const handleTabChange = (_, newValue) => {
    setActiveTab(newValue);
    setPage(0);
    const role = ROLE_TABS[newValue]?.value;
    if (role) {
      setSearchParams({ role }, { replace: true });
    }
  };

  const closeDialogs = () => {
    setOpenView(false);
    setOpenCreate(false);
    setSelectedUser(null);
    setCreateForm(emptyAdminForm());
    setShowPassword(false);
  };

  const openCreateAdmin = () => {
    setCreateForm(emptyAdminForm());
    setShowPassword(false);
    setOpenCreate(true);
  };

  const handleCreateAdmin = async () => {
    const token = getPortalToken();
    if (!token) {
      Swal.fire({
        icon: "error",
        title: "Not signed in",
        text: "Please sign in again.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    const full_name = createForm.full_name.trim();
    const email = createForm.email.trim().toLowerCase();
    const phone = createForm.phone.trim();
    const password = createForm.password;

    if (!full_name || !email || !password) {
      Swal.fire({
        icon: "warning",
        title: "Missing fields",
        text: "Full name, email, and password are required.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }
    if (password.length < 6) {
      Swal.fire({
        icon: "warning",
        title: "Weak password",
        text: "Password must be at least 6 characters.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: authJsonHeaders(token),
        body: JSON.stringify({
          full_name,
          email,
          phone: phone || undefined,
          password,
          role: "admin",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not create admin");
      }

      setOpenCreate(false);
      setCreateForm(emptyAdminForm());
      await fetchUsers();
      Swal.fire({
        icon: "success",
        title: "Admin created",
        text: data.data?.full_name
          ? `${data.data.full_name} was added successfully.`
          : "The admin account was created.",
        confirmButtonColor: primaryGreen,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (e) {
      Swal.fire({
        icon: "error",
        title: "Create failed",
        text: e.message,
        confirmButtonColor: primaryGreen,
      });
    } finally {
      setCreating(false);
    }
  };

  const handleViewOpen = (user) => {
    if (user.role === "driver") {
      navigate(`/users/drivers/${user.id}`);
      return;
    }
    setSelectedUser(user);
    setOpenView(true);
  };

  const patchAccountStatus = async (user, accountStatus, reason) => {
    const token = getPortalToken();
    if (!token) return false;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/users/${user.id}/account-status`, {
        method: "PATCH",
        headers: authJsonHeaders(token),
        body: JSON.stringify({
          account_status: accountStatus,
          reason: reason || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not update account status");
      }
      await fetchUsers();
      if (selectedUser?.id === user.id) {
        setSelectedUser({ ...user, ...data.data });
      }
      Swal.fire({
        icon: "success",
        title: data.message || "Updated",
        timer: 1600,
        showConfirmButton: false,
        confirmButtonColor: primaryGreen,
      });
      return true;
    } catch (e) {
      Swal.fire({ icon: "error", title: "Error", text: e.message, confirmButtonColor: primaryGreen });
      return false;
    } finally {
      setActionBusy(false);
    }
  };

  const handleSuspend = async (user) => {
    const reason = await promptReason({
      title: `Suspend ${user.full_name}?`,
      confirmText: "Suspend",
      placeholder: "Reason for suspension…",
    });
    if (!reason) return;
    await patchAccountStatus(user, "suspended", reason);
  };

  const handleClose = async (user) => {
    const reason = await promptReason({
      title: `Close ${user.full_name}?`,
      confirmText: "Close account",
      placeholder: "Reason for closing this account…",
    });
    if (!reason) return;
    await patchAccountStatus(user, "closed", reason);
  };

  const handleReactivate = async (user) => {
    const result = await Swal.fire({
      title: "Reactivate account?",
      text: `Restore "${user.full_name}" to active status.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: primaryGreen,
      cancelButtonColor: "#78716C",
      confirmButtonText: "Reactivate",
    });
    if (!result.isConfirmed) return;
    await patchAccountStatus(user, "active");
  };

  const handleDeleteAdmin = async (user) => {
    if (!user || user.role !== "admin") return;
    if (actor?.id && user.id === actor.id) {
      Swal.fire({
        icon: "warning",
        title: "Not allowed",
        text: "You cannot delete your own admin account.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    const result = await Swal.fire({
      title: "Delete admin?",
      text: `Permanently remove "${user.full_name}"? This cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: primaryDark,
      cancelButtonColor: "#78716C",
      confirmButtonText: "Delete",
    });
    if (!result.isConfirmed) return;

    const token = getPortalToken();
    if (!token) return;

    setActionBusy(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "DELETE",
        headers: authJsonHeaders(token),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not delete admin");
      }
      if (selectedUser?.id === user.id) {
        setOpenView(false);
        setSelectedUser(null);
      }
      await fetchUsers();
      Swal.fire({
        icon: "success",
        title: "Admin deleted",
        timer: 1600,
        showConfirmButton: false,
        confirmButtonColor: primaryGreen,
      });
    } catch (e) {
      Swal.fire({ icon: "error", title: "Error", text: e.message, confirmButtonColor: primaryGreen });
    } finally {
      setActionBusy(false);
    }
  };

  const handleActivateDriver = async (user) => {
    const token = getPortalToken();
    if (!token) return;

    const result = await Swal.fire({
      title: "Activate driver?",
      text: "Confirm you have reviewed the uploaded documents and vehicle setup.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: primaryGreen,
      cancelButtonColor: "#78716C",
      confirmButtonText: "Activate",
    });
    if (!result.isConfirmed) return;

    setActionBusy(true);
    try {
      const res = await fetch(`/api/drivers/${user.id}/verification`, {
        method: "PATCH",
        headers: authJsonHeaders(token),
        body: JSON.stringify({ verification_status: "verified" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not activate driver");
      }
      await fetchUsers();
      Swal.fire({
        icon: "success",
        title: data.message || "Driver activated",
        timer: 1600,
        showConfirmButton: false,
        confirmButtonColor: primaryGreen,
      });
    } catch (e) {
      Swal.fire({ icon: "error", title: "Error", text: e.message, confirmButtonColor: primaryGreen });
    } finally {
      setActionBusy(false);
    }
  };

  const rowActions = (row) => {
    const status = accountStatusOf(row);
    const actions = [
      {
        title: "View",
        icon: <ViewIcon fontSize="small" />,
        onClick: () => handleViewOpen(row),
        color: textSecondary,
      },
    ];

    if (isAdminTab && row.id !== actor?.id) {
      actions.push({
        title: "Delete",
        icon: <DeleteIcon fontSize="small" />,
        onClick: () => handleDeleteAdmin(row),
        color: primaryDark,
      });
    }

    if (!moderationEnabled) return actions;

    if (status === "suspended" || status === "closed") {
      actions.push({
        title: "Reactivate",
        icon: <ActivateIcon fontSize="small" />,
        onClick: () => handleReactivate(row),
        color: primaryGreen,
      });
    } else {
      if (isDriverTab) {
        const verification = row.driver_profile?.verification_status;
        if (verification !== "verified") {
          actions.push({
            title: "Activate",
            icon: <VerifiedIcon fontSize="small" />,
            onClick: () => handleActivateDriver(row),
            color: accentGold,
          });
        }
      }
      if (status !== "suspended") {
        actions.push({
          title: "Suspend",
          icon: <SuspendIcon fontSize="small" />,
          onClick: () => handleSuspend(row),
          color: "#c8a840",
        });
      }
      if (status !== "closed") {
        actions.push({
          title: "Close",
          icon: <CloseAccountIcon fontSize="small" />,
          onClick: () => handleClose(row),
          color: primaryDark,
        });
      }
    }

    return actions;
  };

  const viewFooter = (() => {
    if (!selectedUser) return null;

    if (isAdminTab) {
      const canDelete = selectedUser.id !== actor?.id;
      if (!canDelete) return null;
      return (
        <Button
          disabled={actionBusy}
          startIcon={actionBusy ? <CircularProgress size={14} color="inherit" /> : <DeleteIcon />}
          onClick={() => handleDeleteAdmin(selectedUser)}
          sx={{
            textTransform: "none",
            fontWeight: 700,
            borderRadius: "12px",
            minHeight: 44,
            px: 2.25,
            bgcolor: "rgba(155,44,26,0.08)",
            color: "#9B2C1A",
            border: "1px solid rgba(155,44,26,0.28)",
            "&:hover": {
              bgcolor: "rgba(155,44,26,0.14)",
              borderColor: "#9B2C1A",
            },
          }}
        >
          Delete admin
        </Button>
      );
    }

    if (!moderationEnabled) return null;

    const status = accountStatusOf(selectedUser);

    if (status === "suspended" || status === "closed") {
      return (
        <Button
          variant="contained"
          disabled={actionBusy}
          startIcon={actionBusy ? <CircularProgress size={14} color="inherit" /> : <ActivateIcon />}
          onClick={() => handleReactivate(selectedUser)}
          sx={{ ...primaryBtnSx, minHeight: 44, width: { xs: "100%", sm: "auto" } }}
        >
          Reactivate
        </Button>
      );
    }

    return (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: { xs: 1, sm: 1.25 },
          width: "100%",
        }}
      >
        <Button
          disabled={actionBusy}
          startIcon={<SuspendIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
          onClick={() => handleSuspend(selectedUser)}
          sx={{
            textTransform: "none",
            fontWeight: 800,
            fontSize: { xs: "0.82rem", sm: "0.9rem" },
            letterSpacing: "-0.01em",
            borderRadius: "12px",
            minHeight: { xs: 42, sm: 46 },
            px: { xs: 1.25, sm: 2 },
            whiteSpace: "nowrap",
            bgcolor: accentGold,
            color: navy,
            border: "none",
            boxShadow: "0 6px 16px rgba(200,168,64,0.28)",
            "& .MuiButton-startIcon": { mr: { xs: 0.6, sm: 0.85 } },
            "&:hover": {
              bgcolor: "#b8972f",
              boxShadow: "0 8px 18px rgba(200,168,64,0.34)",
            },
            "&.Mui-disabled": {
              bgcolor: "rgba(200,168,64,0.35)",
              color: "rgba(30,40,88,0.55)",
            },
          }}
        >
          Suspend
        </Button>
        <Button
          disabled={actionBusy}
          startIcon={<CloseAccountIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
          onClick={() => handleClose(selectedUser)}
          sx={{
            textTransform: "none",
            fontWeight: 800,
            fontSize: { xs: "0.82rem", sm: "0.9rem" },
            letterSpacing: "-0.01em",
            borderRadius: "12px",
            minHeight: { xs: 42, sm: 46 },
            px: { xs: 1.25, sm: 2 },
            whiteSpace: "nowrap",
            bgcolor: "#9B2C1A",
            color: "#fff",
            border: "none",
            boxShadow: "0 6px 16px rgba(155,44,26,0.28)",
            "& .MuiButton-startIcon": { mr: { xs: 0.6, sm: 0.85 } },
            "&:hover": {
              bgcolor: "#7f2315",
              boxShadow: "0 8px 18px rgba(155,44,26,0.34)",
            },
            "&.Mui-disabled": {
              bgcolor: "rgba(155,44,26,0.35)",
              color: "rgba(255,255,255,0.7)",
            },
          }}
        >
          Close account
        </Button>
      </Box>
    );
  })();

  return (
    <Box sx={usersListShellSx}>
      <UsersHero
        title="Users"
        keepActionsInline
        icon={<GroupsIcon sx={{ fontSize: 22, color: "#fff" }} />}
        actions={
          isAdminTab ? (
            <HeroActionButton variant="contained" startIcon={<PersonAddIcon />} onClick={openCreateAdmin}>
              Create admin
            </HeroActionButton>
          ) : null
        }
      />

      <RoleTabs activeTab={activeTab} onChange={handleTabChange} tabs={ROLE_TABS} />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 1.25, borderRadius: "12px", flexShrink: 0 }}
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      )}

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          borderRadius: "16px",
          overflow: "hidden",
          border: "1px solid rgba(27,94,168,0.1)",
          bgcolor: "var(--kd-surface)",
          boxShadow: "0 12px 28px -16px rgba(20,26,58,0.1)",
        }}
      >
        {/* Mobile cards */}
        <Box
          sx={{
            display: { xs: "block", md: "none" },
            flex: 1,
            minHeight: 0,
            overflow: "auto",
          }}
        >
          {loading ? (
            <UsersCardSkeletonList count={Math.min(Math.max(rowsPerPage, 4), 6)} />
          ) : users.length === 0 ? (
            <Stack alignItems="center" sx={{ py: 6, px: 2 }}>
              <Typography sx={{ color: textSecondary, fontWeight: 600, textAlign: "center" }}>
                No {activeRoleTab.label.toLowerCase()} accounts yet.
              </Typography>
              {isAdminTab ? (
                <Button
                  variant="text"
                  startIcon={<PersonAddIcon />}
                  onClick={openCreateAdmin}
                  sx={{ mt: 1, color: primaryGreen, fontWeight: 700, textTransform: "none" }}
                >
                  Create admin
                </Button>
              ) : null}
            </Stack>
          ) : (
            <Stack spacing={1.35} sx={{ p: { xs: 1.25, sm: 1.5 } }}>
              {users.map((row, idx) => (
                <UserMobileCard
                  key={row.id}
                  row={row}
                  index={page * rowsPerPage + idx + 1}
                  actions={rowActions(row)}
                />
              ))}
            </Stack>
          )}
        </Box>

        {/* Desktop table */}
        <TableContainer
          sx={{
            display: { xs: "none", md: "block" },
            flex: 1,
            minHeight: 0,
            overflow: "auto",
          }}
        >
          <Table size="small" stickyHeader sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow
                sx={{
                  "& .MuiTableCell-head": {
                    bgcolor: warmCream,
                    color: textSecondary,
                    fontWeight: 700,
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    borderBottom: `1px solid rgba(27,94,168,0.1)`,
                    py: 1.25,
                  },
                }}
              >
                <TableCell width={48}>#</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Account status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <UsersTableSkeletonRows count={Math.min(Math.max(rowsPerPage, 5), 10)} />
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <Typography sx={{ color: textSecondary, fontWeight: 600 }}>
                      No {activeRoleTab.label.toLowerCase()} accounts yet.
                    </Typography>
                    {isAdminTab ? (
                      <Button
                        variant="text"
                        startIcon={<PersonAddIcon />}
                        onClick={openCreateAdmin}
                        sx={{ mt: 1, color: primaryGreen, fontWeight: 700, textTransform: "none" }}
                      >
                        Create admin
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ) : (
                users.map((row, idx) => {
                  const status = accountStatusOf(row);
                  return (
                    <TableRow
                      key={row.id}
                      hover
                      sx={{
                        transition: "background 0.15s ease",
                        "&:hover": { bgcolor: "rgba(27,94,168,0.04)" },
                        "& td": { borderColor: "rgba(27,94,168,0.06)", py: 1 },
                      }}
                    >
                      <TableCell sx={{ fontWeight: 700, color: textMuted, fontSize: "0.8rem" }}>
                        {page * rowsPerPage + idx + 1}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <UserAvatar name={row.full_name} role={row.role} src={row} size={36} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              sx={{
                                fontWeight: 700,
                                color: textPrimary,
                                lineHeight: 1.25,
                                fontSize: "0.9rem",
                              }}
                            >
                              {row.full_name || "—"}
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: "0.75rem",
                                color: textSecondary,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {row.email}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={row.role} />
                      </TableCell>
                      <TableCell>
                        <StatusChip status={status} />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                          {rowActions(row).map((action) => (
                            <Tooltip key={action.title} title={action.title}>
                              <IconButton
                                size="small"
                                onClick={action.onClick}
                                sx={{
                                  color: action.color,
                                  bgcolor: "transparent",
                                  "&:hover": { bgcolor: warmCream },
                                }}
                              >
                                {action.icon}
                              </IconButton>
                            </Tooltip>
                          ))}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={totalUsers}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
          sx={{
            flexShrink: 0,
            borderTop: `1px solid rgba(27,94,168,0.1)`,
            minHeight: 48,
            "& .MuiTablePagination-toolbar": {
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontWeight: 600,
              minHeight: 48,
              px: { xs: 1, sm: 2 },
              flexWrap: "wrap",
              rowGap: 0.5,
            },
            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
              fontSize: { xs: "0.75rem", sm: "0.875rem" },
            },
          }}
        />
      </Box>

      <PremiumDialog
        open={openView}
        onClose={closeDialogs}
        title={selectedUser?.full_name || "User details"}
        subtitle="Account overview"
        icon={<PersonIcon />}
        footer={viewFooter}
      >
        {selectedUser && (
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 0.5 }}>
              <UserAvatar
                name={selectedUser.full_name}
                role={selectedUser.role}
                src={profileImageSrc(selectedUser) || selectedUser}
                size={64}
              />
              <Box>
                <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                  <RoleBadge role={selectedUser.role} />
                  <StatusChip status={accountStatusOf(selectedUser)} />
                </Stack>
                {selectedUser.status_reason ? (
                  <Typography sx={{ fontSize: "0.78rem", color: "#9B2C1A", mt: 0.75 }}>
                    Reason: {selectedUser.status_reason}
                  </Typography>
                ) : null}
                {selectedUser.status_changed_at ? (
                  <Typography sx={{ fontSize: "0.72rem", color: textMuted, mt: 0.35 }}>
                    Status changed {new Date(selectedUser.status_changed_at).toLocaleString()}
                  </Typography>
                ) : null}
              </Box>
            </Stack>

            <DetailField icon={<PersonIcon fontSize="small" />} label="Full name" value={selectedUser.full_name} />
            <DetailField icon={<EmailIcon fontSize="small" />} label="Email" value={selectedUser.email} />
            <DetailField
              icon={<PhoneIcon fontSize="small" />}
              label="Phone"
              value={selectedUser.phone || "—"}
            />
            <Box sx={{ p: 1.75, borderRadius: "14px", bgcolor: warmCream, border: "1px solid rgba(27,94,168,0.1)" }}>
              <Typography sx={{ fontSize: "0.75rem", color: textSecondary }}>
                Last login:{" "}
                <Box component="span" sx={{ fontWeight: 700, color: textPrimary }}>
                  {selectedUser.last_login ? new Date(selectedUser.last_login).toLocaleString() : "Never"}
                </Box>
              </Typography>
            </Box>
          </Stack>
        )}
      </PremiumDialog>

      <PremiumDialog
        open={openCreate}
        onClose={() => {
          if (!creating) closeDialogs();
        }}
        title="Create admin"
        subtitle="Add another admin account for the LODIT portal"
        icon={<PersonAddIcon />}
        footer={
          <>
            <Button onClick={closeDialogs} sx={ghostBtnSx} disabled={creating}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleCreateAdmin}
              disabled={creating}
              startIcon={creating ? <CircularProgress size={16} color="inherit" /> : <PersonAddIcon />}
              sx={primaryBtnSx}
            >
              {creating ? "Creating…" : "Create admin"}
            </Button>
          </>
        }
      >
        <Stack spacing={2}>
          <TextField
            label="Full name"
            fullWidth
            required
            value={createForm.full_name}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, full_name: e.target.value }))}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonIcon sx={{ color: primaryGreen, fontSize: 20 }} />
                </InputAdornment>
              ),
            }}
            sx={inputSx}
          />
          <TextField
            label="Email address"
            type="email"
            fullWidth
            required
            value={createForm.email}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <EmailIcon sx={{ color: primaryGreen, fontSize: 20 }} />
                </InputAdornment>
              ),
            }}
            sx={inputSx}
          />
          <TextField
            label="Phone"
            fullWidth
            value={createForm.phone}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, phone: e.target.value }))}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PhoneIcon sx={{ color: primaryGreen, fontSize: 20 }} />
                </InputAdornment>
              ),
            }}
            sx={inputSx}
          />
          <TextField
            label="Password"
            type={showPassword ? "text" : "password"}
            fullWidth
            required
            value={createForm.password}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, password: e.target.value }))}
            helperText="At least 6 characters"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockIcon sx={{ color: primaryGreen, fontSize: 20 }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    edge="end"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    size="small"
                  >
                    {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
            sx={inputSx}
          />
        </Stack>
      </PremiumDialog>
    </Box>
  );
}
