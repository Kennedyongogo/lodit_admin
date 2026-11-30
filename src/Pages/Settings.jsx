import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Swal from "sweetalert2";
import {
  Box,
  Stack,
  Typography,
  Button,
  IconButton,
  Tooltip,
  Chip,
  CircularProgress,
  TextField,
  InputAdornment,
  LinearProgress,
  Skeleton,
} from "@mui/material";
import {
  Check,
  Close,
  Visibility,
  VisibilityOff,
  Person as PersonIcon,
  Security as SecurityIcon,
  Save as SaveIcon,
  Lock as LockIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Shield,
  PhotoCamera,
} from "@mui/icons-material";
import { RoleBadge, UserAvatar } from "../components/Users/usersUi";
import {
  clearPortalSession,
  getPortalToken,
  updatePortalUser,
} from "../auth/portalAuth";
import { pageShellSx } from "../components/Users/usersShared";

const settingsShellSx = {
  ...pageShellSx,
  width: "100%",
  maxWidth: "100%",
  minWidth: 0,
  mx: 0,
  px: 0,
  pt: 0,
  pb: 0,
  overflowX: "hidden",
  overflowY: "auto",
  WebkitOverflowScrolling: "touch",
  boxSizing: "border-box",
};

const BRAND = {
  navy: "#1e2858",
  navyDeep: "#141a3a",
  green: "#1B5EA8",
  greenDark: "#0E3D73",
  gold: "#c8a840",
  goldMuted: "#d4c078",
};

const warmCream = "var(--kd-surface-soft)";
const textPrimary = "var(--kd-text-primary)";
const textSecondary = "var(--kd-text-secondary)";
const textMuted = "var(--kd-text-muted)";
const successGreen = "#15803d";

const fontBody = '"Plus Jakarta Sans", system-ui, sans-serif';
const fontDisplay = '"Fraunces", "Georgia", serif';

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  }),
};

function profileSrc(userOrUrl) {
  if (!userOrUrl) return "";
  if (typeof userOrUrl === "string") {
    if (userOrUrl.startsWith("http") || userOrUrl.startsWith("blob:")) return userOrUrl;
    if (userOrUrl.startsWith("/uploads/")) return userOrUrl;
    if (userOrUrl.startsWith("uploads/")) return `/${userOrUrl}`;
    return `/uploads/profiles/${userOrUrl}`;
  }
  return profileSrc(userOrUrl.profile_image_url || userOrUrl.profile_image || "");
}

function SettingsSection({ icon, title, subtitle, children, delay = 0, footer }) {
  return (
    <Box
      component={motion.div}
      variants={fadeUp}
      custom={delay}
      initial="hidden"
      animate="visible"
      sx={{
        borderRadius: "14px",
        bgcolor: "var(--kd-surface)",
        border: "1px solid rgba(27,94,168,0.1)",
        boxShadow: "0 12px 28px -16px rgba(20,26,58,0.1)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        width: "100%",
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          px: { xs: 1.5, sm: 2 },
          py: { xs: 1.25, sm: 1.5 },
          borderBottom: "1px solid rgba(27,94,168,0.08)",
          background: `linear-gradient(135deg, ${warmCream} 0%, var(--kd-surface) 100%)`,
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: "11px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `linear-gradient(145deg, ${BRAND.gold} 0%, ${BRAND.green} 100%)`,
              color: "#fff",
              boxShadow: "0 4px 12px rgba(27,94,168,0.28)",
              "& .MuiSvgIcon-root": { fontSize: "1.15rem" },
            }}
          >
            {icon}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontFamily: fontDisplay,
                fontWeight: 700,
                fontSize: { xs: "1rem", sm: "1.1rem" },
                color: textPrimary,
                letterSpacing: "-0.02em",
                lineHeight: 1.2,
              }}
            >
              {title}
            </Typography>
            <Typography
              sx={{
                fontFamily: fontBody,
                fontSize: "0.75rem",
                color: textSecondary,
                mt: 0.15,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: { xs: "normal", sm: "nowrap" },
              }}
            >
              {subtitle}
            </Typography>
          </Box>
        </Stack>
      </Box>
      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>{children}</Box>
      {footer ? (
        <Box
          sx={{
            flexShrink: 0,
            px: { xs: 1.5, sm: 2 },
            py: 1.25,
            borderTop: "1px solid rgba(27,94,168,0.08)",
            bgcolor: warmCream,
            display: "flex",
            justifyContent: { xs: "stretch", sm: "flex-end" },
          }}
        >
          {footer}
        </Box>
      ) : null}
    </Box>
  );
}

function PasswordCriterion({ met, label }) {
  return (
    <Chip
      size="small"
      icon={met ? <Check sx={{ fontSize: "14px !important" }} /> : <Close sx={{ fontSize: "14px !important" }} />}
      label={label}
      sx={{
        fontFamily: fontBody,
        fontSize: "0.7rem",
        fontWeight: 600,
        height: 26,
        bgcolor: met ? "rgba(21,128,61,0.1)" : "rgba(30,40,88,0.05)",
        color: met ? successGreen : textMuted,
        border: `1px solid ${met ? "rgba(21,128,61,0.22)" : "rgba(30,40,88,0.08)"}`,
        "& .MuiChip-icon": { color: met ? successGreen : textMuted },
      }}
    />
  );
}

function SettingsSkeleton() {
  return (
    <Box sx={settingsShellSx}>
      <Stack
        spacing={1.25}
        sx={{ width: "100%", p: { xs: 1.25, sm: 1.5, md: 2 }, boxSizing: "border-box" }}
      >
        <Box
          sx={{
            borderRadius: "14px",
            p: { xs: 1.5, sm: 2, md: 2.5 },
            background: `linear-gradient(135deg, ${BRAND.green} 0%, ${BRAND.navyDeep} 100%)`,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Skeleton variant="circular" width={48} height={48} sx={{ bgcolor: "rgba(255,255,255,0.2)" }} />
            <Box sx={{ flex: 1 }}>
              <Skeleton variant="rounded" width={72} height={22} sx={{ bgcolor: "rgba(255,255,255,0.2)", mb: 0.75 }} />
              <Skeleton variant="text" width="40%" height={22} sx={{ bgcolor: "rgba(255,255,255,0.25)" }} />
              <Skeleton variant="text" width="55%" height={16} sx={{ bgcolor: "rgba(255,255,255,0.18)" }} />
            </Box>
          </Stack>
        </Box>
        {[0, 1].map((i) => (
          <Box
            key={i}
            sx={{
              borderRadius: "14px",
              border: "1px solid rgba(27,94,168,0.1)",
              bgcolor: "var(--kd-surface)",
              p: 2,
            }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
              <Skeleton variant="rounded" width={38} height={38} sx={{ borderRadius: "11px" }} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="35%" height={18} />
                <Skeleton variant="text" width="55%" height={14} />
              </Box>
            </Stack>
            <Stack spacing={1.5}>
              <Skeleton variant="rounded" height={48} sx={{ borderRadius: "12px" }} />
              <Skeleton variant="rounded" height={48} sx={{ borderRadius: "12px" }} />
              <Skeleton variant="rounded" height={48} sx={{ borderRadius: "12px" }} />
            </Stack>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}

const inputSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    bgcolor: "var(--kd-surface)",
    fontFamily: fontBody,
    transition: "all 0.22s ease",
    "& fieldset": { borderColor: "rgba(27,94,168,0.18)", borderWidth: "1.5px" },
    "&:hover fieldset": { borderColor: "rgba(27,94,168,0.4)" },
    "&.Mui-focused fieldset": {
      borderColor: BRAND.green,
      borderWidth: "2px",
      boxShadow: "0 0 0 3px rgba(27,94,168,0.1)",
    },
  },
  "& .MuiInputLabel-root": {
    fontFamily: fontBody,
    fontWeight: 500,
    color: textMuted,
    "&.Mui-focused": { color: BRAND.green, fontWeight: 600 },
  },
  "& .MuiInputBase-input": { fontWeight: 500, color: textPrimary },
};

const primaryBtnSx = {
  fontFamily: fontBody,
  fontWeight: 700,
  textTransform: "none",
  borderRadius: "12px",
  px: 2.5,
  py: 1,
  width: { xs: "100%", sm: "auto" },
  background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldMuted} 100%)`,
  color: BRAND.navyDeep,
  boxShadow: "0 8px 24px -4px rgba(160,128,40,0.4)",
  "&:hover": {
    background: `linear-gradient(135deg, ${BRAND.goldMuted} 0%, ${BRAND.gold} 100%)`,
  },
};

export default function Settings({ user }) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(user);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
  });
  const [profileFile, setProfileFile] = useState(null);
  const [profilePreview, setProfilePreview] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [dloading, setDLoading] = useState(false);
  const [ploading, setPLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [passwordCriteria, setPasswordCriteria] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    digit: false,
    special: false,
  });
  const [showPasswords, setShowPasswords] = useState({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const applyUserToForm = useCallback((u) => {
    if (!u) return;
    setForm({
      full_name: u.full_name ?? "",
      email: u.email ?? "",
      phone: u.phone ?? "",
    });
    setProfileFile(null);
    setProfilePreview(profileSrc(u));
  }, []);

  const publishUser = useCallback(
    (next) => {
      if (!next) return;
      setCurrentUser(next);
      applyUserToForm(next);
      updatePortalUser(next);
      window.dispatchEvent(new CustomEvent("lodit:user-updated", { detail: next }));
    },
    [applyUserToForm]
  );

  const fetchMe = useCallback(async () => {
    const token = getPortalToken();
    if (!token) {
      setFetching(false);
      return;
    }
    try {
      const response = await fetch("/api/users/me?no_cache=true", {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success && data.data) {
        publishUser(data.data);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setFetching(false);
    }
  }, [publishUser]);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    if (user && !currentUser?.id) {
      setCurrentUser(user);
      applyUserToForm(user);
    }
  }, [user, currentUser?.id, applyUserToForm]);

  useEffect(() => {
    setPasswordCriteria({
      length: newPassword.length >= 8,
      uppercase: /[A-Z]/.test(newPassword),
      lowercase: /[a-z]/.test(newPassword),
      digit: /\d/.test(newPassword),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword),
    });
  }, [newPassword]);

  const passwordStrength = useMemo(() => {
    const met = Object.values(passwordCriteria).filter(Boolean).length;
    return Math.round((met / 5) * 100);
  }, [passwordCriteria]);

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const effectiveId = currentUser?.id || user?.id;

  const logoutAndRedirect = () => {
    clearPortalSession();
    navigate("/");
    fetch("/api/admin/logout", { method: "GET", credentials: "include" }).catch(() => {});
  };

  const handlePasswordUpdate = async (event) => {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      Swal.fire({
        icon: "error",
        title: "Passwords do not match",
        text: "Please make sure your new password and confirmation are identical.",
        confirmButtonColor: BRAND.green,
      });
      return;
    }

    if (
      !passwordCriteria.digit ||
      !passwordCriteria.length ||
      !passwordCriteria.lowercase ||
      !passwordCriteria.special ||
      !passwordCriteria.uppercase
    ) {
      Swal.fire({
        icon: "error",
        title: "Weak password",
        text: "Enter a strong password matching all requirements.",
        confirmButtonColor: BRAND.green,
      });
      return;
    }

    setPLoading(true);
    try {
      const token = getPortalToken();
      if (!token || !effectiveId) {
        Swal.fire({
          icon: "error",
          title: "Not authenticated",
          text: "Please sign in again.",
          confirmButtonColor: BRAND.green,
        });
        setPLoading(false);
        return;
      }

      const response = await fetch("/api/users/me/password", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: oldPassword,
          new_password: newPassword,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        await Swal.fire({
          icon: "success",
          title: "Password updated",
          html: "Your password has been changed.<br/><br/>You will be signed out shortly — sign in again with your <strong>new password</strong>.",
          confirmButtonColor: BRAND.green,
          timer: 4000,
          timerProgressBar: true,
          allowOutsideClick: false,
        });
        logoutAndRedirect();
      } else {
        Swal.fire({
          icon: "error",
          title: "Update failed",
          text: data.message || "Failed to update password.",
          confirmButtonColor: BRAND.green,
        });
      }
    } catch {
      Swal.fire({
        icon: "error",
        title: "Update failed",
        text: "Something went wrong. Please try again.",
        confirmButtonColor: BRAND.green,
      });
    }
    setPLoading(false);
  };

  const handleUserUpdate = async () => {
    if (!form.full_name.trim() || !form.email.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing fields",
        text: "Full name and email are required.",
        confirmButtonColor: BRAND.green,
      });
      return;
    }

    setDLoading(true);
    try {
      const token = getPortalToken();
      if (!token || !effectiveId) {
        Swal.fire({
          icon: "error",
          title: "Not authenticated",
          text: "Please sign in again.",
          confirmButtonColor: BRAND.green,
        });
        setDLoading(false);
        return;
      }

      let nextUser = { ...(currentUser || {}), id: effectiveId };

      if (profileFile) {
        const avatarBody = new FormData();
        avatarBody.append("avatar", profileFile);
        const avatarRes = await fetch("/api/users/me/avatar", {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: avatarBody,
        });
        const avatarData = await avatarRes.json().catch(() => ({}));
        if (!avatarRes.ok || !avatarData.success) {
          throw new Error(avatarData.message || "Could not upload profile photo");
        }
        if (avatarData.data?.profile_image_url) {
          nextUser = {
            ...nextUser,
            profile_image_url: avatarData.data.profile_image_url,
          };
          // Refresh navbar immediately after photo upload.
          publishUser(nextUser);
        }
      }

      const response = await fetch("/api/users/me", {
        method: "PUT",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone?.trim() || "",
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (data.success && data.data) {
        publishUser({
          ...data.data,
          profile_image_url:
            data.data.profile_image_url || nextUser.profile_image_url || null,
        });
        Swal.fire({
          icon: "success",
          title: "Profile saved",
          text: "Your profile has been updated successfully.",
          confirmButtonColor: BRAND.green,
          timer: 1600,
          showConfirmButton: false,
        });
      } else if (profileFile) {
        await fetchMe();
        Swal.fire({
          icon: "success",
          title: "Photo updated",
          text: data.message || "Profile photo saved. Other profile fields could not be updated yet.",
          confirmButtonColor: BRAND.green,
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Update failed",
          text: data.message || "Failed to update profile.",
          confirmButtonColor: BRAND.green,
        });
      }
    } catch (error) {
      console.error("Error updating user:", error);
      Swal.fire({
        icon: "error",
        title: "Update failed",
        text: error.message || "Failed to update profile. Please try again.",
        confirmButtonColor: BRAND.green,
      });
    }
    setDLoading(false);
  };

  if (fetching) {
    return <SettingsSkeleton />;
  }

  return (
    <Box sx={settingsShellSx}>
      <Stack
        spacing={{ xs: 1.25, sm: 1.5 }}
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          p: { xs: 1.25, sm: 1.5, md: 2 },
          pb: { xs: 2, sm: 2.5 },
        }}
      >
      <Box
        component={motion.div}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        sx={{
          flexShrink: 0,
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
          borderRadius: "14px",
          p: { xs: 1.5, sm: 2, md: 2.5 },
          background: `linear-gradient(135deg, ${BRAND.green} 0%, ${BRAND.navyDeep} 100%)`,
          color: "#fff",
          position: "relative",
          overflow: "hidden",
          boxShadow: "0 12px 28px -16px rgba(20,26,58,0.1)",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: -36,
            right: -16,
            width: 140,
            height: 140,
            borderRadius: "50%",
            bgcolor: "rgba(200,168,64,0.18)",
          }}
        />
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          sx={{ position: "relative", zIndex: 1 }}
        >
          <UserAvatar
            name={form.full_name}
            role={currentUser?.role || "admin"}
            src={profilePreview || currentUser}
            size={48}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ mb: 0.5 }}>
              <RoleBadge role={currentUser?.role} />
            </Box>
            <Typography
              sx={{
                fontFamily: fontDisplay,
                fontWeight: 700,
                fontSize: { xs: "1.15rem", sm: "1.3rem" },
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {form.full_name || "Your account"}
            </Typography>
            <Typography
              sx={{
                fontFamily: fontBody,
                fontSize: "0.8rem",
                opacity: 0.88,
                mt: 0.25,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {form.email || "Manage your profile and security"}
            </Typography>
          </Box>
        </Stack>
      </Box>

        <SettingsSection
          icon={<PersonIcon />}
          title="Profile"
          subtitle="Photo, contact details, and account identity"
          delay={1}
          footer={
            <Button
              variant="contained"
              onClick={handleUserUpdate}
              disabled={dloading}
              startIcon={dloading ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
              sx={primaryBtnSx}
            >
              {dloading ? "Saving…" : "Save profile"}
            </Button>
          }
        >
          <Stack spacing={{ xs: 1.75, sm: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <UserAvatar
                name={form.full_name}
                role={currentUser?.role || "admin"}
                src={profilePreview || currentUser}
                size={64}
              />
              <Box sx={{ minWidth: 0 }}>
                <Button
                  component="label"
                  startIcon={<PhotoCamera />}
                  variant="outlined"
                  size="small"
                  sx={{
                    fontFamily: fontBody,
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: "10px",
                    borderColor: "rgba(27,94,168,0.3)",
                    color: BRAND.green,
                    "&:hover": { borderColor: BRAND.green, bgcolor: "rgba(27,94,168,0.06)" },
                  }}
                >
                  {profilePreview ? "Change photo" : "Upload photo"}
                  <input
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setProfileFile(file);
                      setProfilePreview(URL.createObjectURL(file));
                    }}
                  />
                </Button>
                <Typography sx={{ fontSize: "0.72rem", color: textSecondary, mt: 0.5 }}>
                  JPEG, PNG, or WebP · max 5MB
                </Typography>
              </Box>
            </Stack>

            <TextField
              label="Full name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              fullWidth
              required
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonIcon sx={{ color: BRAND.green, fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
              sx={inputSx}
            />

            <TextField
              label="Email address"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              fullWidth
              required
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ color: BRAND.green, fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
              sx={inputSx}
            />

            <TextField
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              fullWidth
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneIcon sx={{ color: BRAND.green, fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
              sx={inputSx}
            />

            <Box
              sx={{
                p: 1.5,
                borderRadius: "12px",
                bgcolor: warmCream,
                border: "1px solid rgba(27,94,168,0.1)",
              }}
            >
              <Typography
                sx={{
                  fontFamily: fontBody,
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  color: textMuted,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                }}
              >
                Role
              </Typography>
              <Box sx={{ mt: 0.75 }}>
                <RoleBadge role={currentUser?.role} />
              </Box>
            </Box>
          </Stack>
        </SettingsSection>

        <SettingsSection
          icon={<SecurityIcon />}
          title="Security"
          subtitle="Update your password to keep your account safe"
          delay={2}
          footer={
            <Button
              type="submit"
              form="password-form"
              variant="contained"
              disabled={ploading}
              startIcon={ploading ? <CircularProgress size={18} color="inherit" /> : <LockIcon />}
              sx={primaryBtnSx}
            >
              {ploading ? "Updating…" : "Update password"}
            </Button>
          }
        >
          <Box component="form" id="password-form" onSubmit={handlePasswordUpdate}>
            <Stack spacing={{ xs: 1.5, sm: 1.75 }}>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: "14px",
                  bgcolor: warmCream,
                  border: "1px solid rgba(27,94,168,0.1)",
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      fontWeight: 700,
                      fontSize: "0.8rem",
                      color: BRAND.greenDark,
                      display: "flex",
                      alignItems: "center",
                      gap: 0.75,
                    }}
                  >
                    <LockIcon sx={{ fontSize: 16 }} />
                    Password strength
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: passwordStrength === 100 ? successGreen : textSecondary,
                    }}
                  >
                    {passwordStrength}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={passwordStrength}
                  sx={{
                    height: 7,
                    borderRadius: 4,
                    mb: 1.25,
                    bgcolor: "rgba(30,40,88,0.06)",
                    "& .MuiLinearProgress-bar": {
                      borderRadius: 4,
                      background:
                        passwordStrength === 100
                          ? `linear-gradient(90deg, ${successGreen}, #22C55E)`
                          : `linear-gradient(90deg, ${BRAND.gold}, ${BRAND.green})`,
                    },
                  }}
                />
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.6 }}>
                  <PasswordCriterion met={passwordCriteria.length} label="8+ chars" />
                  <PasswordCriterion met={passwordCriteria.uppercase} label="Uppercase" />
                  <PasswordCriterion met={passwordCriteria.lowercase} label="Lowercase" />
                  <PasswordCriterion met={passwordCriteria.digit} label="Digit" />
                  <PasswordCriterion met={passwordCriteria.special} label="Special" />
                </Box>
              </Box>

              {[
                { key: "oldPassword", label: "Current password", value: oldPassword, setter: setOldPassword },
                { key: "newPassword", label: "New password", value: newPassword, setter: setNewPassword },
                {
                  key: "confirmPassword",
                  label: "Confirm password",
                  value: confirmPassword,
                  setter: setConfirmPassword,
                },
              ].map((field) => (
                <TextField
                  key={field.key}
                  label={field.label}
                  type={showPasswords[field.key] ? "text" : "password"}
                  value={field.value}
                  onChange={(e) => field.setter(e.target.value)}
                  fullWidth
                  size="small"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockIcon sx={{ color: BRAND.green, fontSize: 20 }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title={showPasswords[field.key] ? "Hide" : "Show"}>
                          <IconButton
                            onClick={() => togglePasswordVisibility(field.key)}
                            edge="end"
                            size="small"
                            sx={{ color: textMuted, "&:hover": { color: BRAND.green } }}
                          >
                            {showPasswords[field.key] ? (
                              <VisibilityOff fontSize="small" />
                            ) : (
                              <Visibility fontSize="small" />
                            )}
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ),
                  }}
                  sx={inputSx}
                />
              ))}

              <Box
                sx={{
                  p: 1.5,
                  borderRadius: "12px",
                  bgcolor: "rgba(27,94,168,0.06)",
                  border: "1px solid rgba(27,94,168,0.12)",
                  display: "flex",
                  gap: 1,
                  alignItems: "flex-start",
                }}
              >
                <Shield sx={{ fontSize: 18, color: BRAND.green, mt: 0.1, flexShrink: 0 }} />
                <Typography sx={{ fontFamily: fontBody, fontSize: "0.75rem", color: textSecondary, lineHeight: 1.5 }}>
                  Use a unique password. After updating, you&apos;ll be signed out and need to sign in again.
                </Typography>
              </Box>
            </Stack>
          </Box>
        </SettingsSection>
      </Stack>
    </Box>
  );
}
