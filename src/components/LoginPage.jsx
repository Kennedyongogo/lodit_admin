import { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence, MotionConfig, useAnimationControls } from "framer-motion";
import {
  Box,
  Typography,
  Button,
  TextField,
  CircularProgress,
  InputAdornment,
  IconButton,
  Dialog,
  DialogContent,
  Snackbar,
  Alert,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  MailOutline as EmailIcon,
  LockOutlined as Lock,
  ArrowForward,
  Close,
  ErrorOutline,
  KeyboardCapslock,
  CheckRounded,
  WifiOff,
} from "@mui/icons-material";
import { savePortalSession } from "../auth/portalAuth";
import { homeForRole } from "../auth/roleAccess";

/** Matches lodit_public brand.js / homeShared — navy + orange */
const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#061428",
  navyMid: "#16325A",
  gold: "#F15A22",
  goldMuted: "#FF7A45",
  white: "#FFFFFF",
  ink: "#0B1F3A",
  inkMuted: "rgba(11, 31, 58, 0.72)",
  inkSoft: "rgba(11, 31, 58, 0.55)",
  border: "rgba(11, 31, 58, 0.1)",
  accentWash: "rgba(241, 90, 34, 0.12)",
  name: "LODIT",
  tagline: "Smarter Logistics. A Faster Kenya.",
};

const LOGO_SRC = "/lodit_logo.png";
/** Keep in sync with index.html poster preload. */
const HERO_VIDEO_SRC = "/videos/lodit-admin-login-city.mp4";
const HERO_POSTER_SRC = "/videos/lodit-admin-login-city-poster.jpg";

/**
 * Full-bleed login background video.
 * - Poster paints instantly (preloaded in index.html); video fades in when playing.
 * - Skipped entirely when the browser asks for data saving.
 */
function LoginVideoBackground() {
  const videoRef = useRef(null);
  const [videoReady, setVideoReady] = useState(false);
  const saveData =
    typeof navigator !== "undefined" && Boolean(navigator.connection?.saveData);

  useEffect(() => {
    if (saveData) return undefined;

    const video = videoRef.current;
    if (!video) return undefined;

    const tryPlay = () => {
      const playPromise = video.play();
      if (playPromise?.catch) playPromise.catch(() => {});
    };
    const handlePlaying = () => setVideoReady(true);

    if (video.readyState >= 2) tryPlay();
    video.addEventListener("loadeddata", tryPlay);
    video.addEventListener("canplay", tryPlay);
    video.addEventListener("playing", handlePlaying);

    return () => {
      video.removeEventListener("loadeddata", tryPlay);
      video.removeEventListener("canplay", tryPlay);
      video.removeEventListener("playing", handlePlaying);
    };
  }, [saveData]);

  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        bgcolor: BRAND.navyDeep,
        pointerEvents: "none",
      }}
    >
      <Box
        component="img"
        src={HERO_POSTER_SRC}
        alt=""
        aria-hidden
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "center",
          display: "block",
          opacity: videoReady ? 0 : 1,
          transition: "opacity 0.35s ease",
        }}
      />
      {!saveData ? (
        <Box
          component="video"
          ref={videoRef}
          src={HERO_VIDEO_SRC}
          poster={HERO_POSTER_SRC}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
            display: "block",
            border: 0,
            opacity: videoReady ? 1 : 0,
            transition: "opacity 0.35s ease",
          }}
        />
      ) : null}
    </Box>
  );
}

const fontBody = '"Plus Jakarta Sans", "Open Sans", system-ui, sans-serif';

const ADMIN_PORTAL_LOGIN_BLOCKED_ROLES = ["student"];
const LAST_EMAIL_KEY = "lodit-admin-last-email";
const SUCCESS_PAUSE_MS = 450;
const ICON_GUTTER = 46;

/** Height-only compaction — do not compress tall phones by width */
const SHORT = "@media (max-height: 700px)";
const TINY = "@media (max-height: 580px)";

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email));
}

function readLastEmail() {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

function fieldSx() {
  return {
    "& .MuiOutlinedInput-root": {
      borderRadius: "14px",
      bgcolor: BRAND.white,
      fontFamily: fontBody,
      fontSize: "0.98rem",
      minHeight: { xs: 52, sm: 56 },
      transition: "box-shadow 0.2s ease, border-color 0.2s ease",
      "& fieldset": { borderColor: BRAND.border, borderWidth: "1.5px" },
      "&:hover fieldset": { borderColor: "rgba(241, 90, 34, 0.45)" },
      "&.Mui-focused": { boxShadow: `0 0 0 4px ${BRAND.accentWash}` },
      "&.Mui-focused fieldset": { borderColor: BRAND.gold, borderWidth: "2px" },
      "&.Mui-error fieldset": { borderColor: "#b42318" },
      "&.Mui-error.Mui-focused": { boxShadow: "0 0 0 4px rgba(180, 35, 24, 0.08)" },
      [SHORT]: { minHeight: 48, fontSize: "0.94rem" },
      [TINY]: { minHeight: 44, fontSize: "0.9rem" },
    },
    "& .MuiInputBase-input": {
      py: { xs: "14px", sm: "16px" },
      pl: `${ICON_GUTTER}px`,
      fontWeight: 500,
      color: BRAND.ink,
      [SHORT]: { py: "12px" },
      [TINY]: { py: "10px" },
      "&:-webkit-autofill": {
        WebkitBoxShadow: `0 0 0 100px ${BRAND.white} inset`,
        WebkitTextFillColor: BRAND.ink,
        caretColor: BRAND.ink,
        borderRadius: "inherit",
      },
    },
    "& .MuiInputLabel-root": {
      fontFamily: fontBody,
      fontSize: "0.95rem",
      color: BRAND.inkSoft,
      fontWeight: 500,
      "&.MuiInputLabel-outlined:not(.MuiInputLabel-shrink)": {
        transform: {
          xs: `translate(${ICON_GUTTER}px, 14px) scale(1)`,
          sm: `translate(${ICON_GUTTER}px, 16px) scale(1)`,
        },
        [SHORT]: { transform: `translate(${ICON_GUTTER}px, 12px) scale(1)` },
        [TINY]: { transform: `translate(${ICON_GUTTER}px, 10px) scale(1)` },
      },
      "&.MuiInputLabel-shrink": { transform: "translate(14px, -9px) scale(0.75)" },
      "&.Mui-focused": { color: BRAND.gold, fontWeight: 600 },
      "&.Mui-error": { color: "#b42318" },
    },
    "& .MuiFormHelperText-root": {
      fontFamily: fontBody,
      fontSize: "0.78rem",
      fontWeight: 500,
      mx: 0.5,
      mt: 0.65,
      display: "flex",
      alignItems: "center",
      gap: 0.5,
      [TINY]: { mt: 0.35, fontSize: "0.72rem" },
      "&.Mui-error": { color: "#b42318" },
    },
  };
}

function IconField({ icon, error, hint, endAdornment, inputRef, ...props }) {
  return (
    <Box sx={{ position: "relative", "&:focus-within .login-field-icon": { color: error ? "#b42318" : BRAND.gold } }}>
      <Box
        className="login-field-icon"
        aria-hidden
        sx={{
          position: "absolute",
          left: 15,
          top: { xs: 15, sm: 17 },
          zIndex: 1,
          display: "flex",
          color: error ? "#b42318" : BRAND.inkSoft,
          pointerEvents: "none",
          transition: "color 0.2s",
          "& svg": { fontSize: { xs: 20, sm: 22 } },
          [SHORT]: { top: 13 },
          [TINY]: { top: 11, "& svg": { fontSize: 18 } },
        }}
      >
        {icon}
      </Box>
      <TextField
        {...props}
        inputRef={inputRef}
        fullWidth
        error={!!error}
        helperText={
          error ? (
            <>
              <ErrorOutline sx={{ fontSize: 15 }} />
              {error}
            </>
          ) : (
            hint || null
          )
        }
        slotProps={{ input: endAdornment ? { endAdornment } : undefined }}
        sx={fieldSx()}
      />
    </Box>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const formControls = useAnimationControls();

  const rfEmail = useRef();
  const rfPassword = useRef();
  const rsEmail = useRef();

  const [rememberedEmail] = useState(readLastEmail);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [capsOn, setCapsOn] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  const [openResetDialog, setOpenResetDialog] = useState(false);
  const [resetPrefill, setResetPrefill] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSentTo, setResetSentTo] = useState("");

  useEffect(() => {
    const id = setTimeout(() => (rememberedEmail ? rfPassword : rfEmail).current?.focus(), 420);
    return () => clearTimeout(id);
  }, [rememberedEmail]);

  useEffect(() => {
    const html = document.documentElement;
    const { overflow: prevHtmlOverflow } = html.style;
    const { overflow: prevBodyOverflow } = document.body.style;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  useEffect(() => {
    if (!openResetDialog) return undefined;
    const id = setTimeout(() => rsEmail.current?.focus(), 150);
    return () => clearTimeout(id);
  }, [openResetDialog]);

  const clearError = (field) => {
    if (errors[field]) setErrors((e) => ({ ...e, [field]: "" }));
    if (formError) setFormError("");
  };

  const trackCaps = (e) => setCapsOn(!!e.getModifierState?.("CapsLock"));

  const fail = (message) => {
    setFormError(message || "Something went wrong. Try again.");
    formControls.start({ x: [0, -10, 9, -6, 4, 0], transition: { duration: 0.42, ease: "easeOut" } });
  };

  const onEmailKeyDown = (e) => {
    if (e.key !== "Enter" || rfPassword.current?.value) return;
    e.preventDefault();
    const email = rfEmail.current?.value?.trim() ?? "";
    if (validateEmail(email)) rfPassword.current?.focus();
    else setErrors({ email: email ? "That doesn't look like an email address" : "Enter your email address" });
  };

  const login = async (e) => {
    e?.preventDefault();
    if (loading || success) return;
    const email = rfEmail.current?.value?.toLowerCase().trim() ?? "";
    const password = rfPassword.current?.value ?? "";

    const next = {};
    if (!email) next.email = "Enter your email address";
    else if (!validateEmail(email)) next.email = "That doesn't look like an email address";
    if (!password) next.password = "Enter your password";
    setErrors(next);
    setFormError("");
    if (next.email) return rfEmail.current?.focus();
    if (next.password) return rfPassword.current?.focus();

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => ({}));
      const authed = data.user || data.data?.user;
      const token = data.token || data.data?.token;

      if (!response.ok || !(data.success && authed && token)) {
        fail(
          data.message ||
            data.error ||
            (response.status >= 500 ? "The server isn't responding right now. Try again in a moment." : "Incorrect email or password.")
        );
        rfPassword.current?.select();
        return;
      }
      if (authed.role !== "admin" || ADMIN_PORTAL_LOGIN_BLOCKED_ROLES.includes(authed.role)) {
        fail("This portal is for LODIT admin and operations staff.");
        return;
      }
      savePortalSession(authed, token);
      try {
        const { armAdminIdleTimer } = await import("../auth/sessionSecurity");
        armAdminIdleTimer();
      } catch {
        /* idle arm is best-effort */
      }
      try {
        localStorage.setItem(LAST_EMAIL_KEY, email);
      } catch {
        /* remembering the email is a convenience only */
      }
      setSuccess(true);
      setTimeout(() => navigate(homeForRole(authed.role), { replace: true }), SUCCESS_PAUSE_MS);
    } catch (err) {
      const msg = String(err?.message || "");
      if (!navigator.onLine) {
        fail("You're offline. Reconnect and try again.");
      } else if (/invalid admin portal role/i.test(msg)) {
        fail("This account can't sign in to the admin portal.");
      } else if (/failed to fetch|networkerror|load failed/i.test(msg)) {
        fail("Can't reach the server. Check your connection and try again.");
      } else {
        fail(msg || "Can't reach the server. Check your connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const openReset = () => {
    const typed = rfEmail.current?.value?.trim() ?? "";
    setResetPrefill(validateEmail(typed) ? typed : "");
    setResetError("");
    setResetSentTo("");
    setOpenResetDialog(true);
  };

  const closeReset = () => {
    if (!resetLoading) setOpenResetDialog(false);
  };

  const reset = async (e) => {
    e?.preventDefault();
    const email = rsEmail.current?.value?.toLowerCase().trim() ?? "";
    if (!validateEmail(email)) {
      setResetError(email ? "That doesn't look like an email address" : "Enter your email address");
      rsEmail.current?.focus();
      return;
    }
    setResetError("");
    setResetLoading(true);
    try {
      const response = await fetch("/api/auth/forgot", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success !== false) setResetSentTo(email);
      else setResetError(data.error || data.message || "We couldn't send the password. Try again.");
    } catch {
      setResetError("Can't reach the server. Check your connection and try again.");
    } finally {
      setResetLoading(false);
    }
  };

  const primaryBtnSx = {
    fontFamily: fontBody,
    background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldMuted} 100%)`,
    color: BRAND.white,
    fontWeight: 800,
    fontSize: "1rem",
    letterSpacing: "0.01em",
    borderRadius: "14px",
    textTransform: "none",
    boxShadow: "0 14px 32px -10px rgba(241, 90, 34, 0.5)",
    transition: "box-shadow 0.25s ease, transform 0.2s ease",
    "&:hover": {
      background: `linear-gradient(135deg, ${BRAND.goldMuted} 0%, ${BRAND.gold} 100%)`,
      boxShadow: "0 18px 40px -10px rgba(241, 90, 34, 0.58)",
      transform: "translateY(-1px)",
    },
    "&:focus-visible": { outline: `3px solid ${BRAND.goldMuted}`, outlineOffset: 2 },
    "&.Mui-disabled": {
      background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldMuted} 100%)`,
      color: BRAND.white,
      opacity: 0.75,
      transform: "none",
    },
  };

  const successBtnSx = {
    "&.Mui-disabled": {
      background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
      color: "#fff",
      opacity: 1,
      boxShadow: "0 10px 28px -8px rgba(21, 128, 61, 0.5)",
    },
  };

  const linkBtnSx = {
    fontFamily: fontBody,
    fontSize: "0.82rem",
    border: "none",
    background: "none",
    cursor: "pointer",
    color: BRAND.navy,
    fontWeight: 700,
    px: 0.75,
    py: 0.4,
    borderRadius: "8px",
    transition: "background-color 0.2s, color 0.2s",
    "&:hover": { bgcolor: BRAND.accentWash, color: BRAND.gold },
    "&:focus-visible": { outline: `2px solid ${BRAND.gold}`, outlineOffset: 1 },
  };

  return (
    <MotionConfig reducedMotion="user">
      <Box
        sx={{
          position: "relative",
          height: "100dvh",
          maxHeight: "100dvh",
          width: "100%",
          overflow: "hidden",
          fontFamily: fontBody,
          bgcolor: BRAND.navyDeep,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxSizing: "border-box",
          px: { xs: 2, sm: 3.5 },
          py: { xs: 2.5, sm: 3.5 },
          [SHORT]: { py: 2, px: 2 },
          [TINY]: { py: 1.5, px: 1.5 },
        }}
      >
        {/* Full-bleed video background */}
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            overflow: "hidden",
          }}
        >
          <LoginVideoBackground />
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              background: `
                linear-gradient(125deg, rgba(6, 20, 40, 0.58) 0%, rgba(6, 20, 40, 0.3) 45%, rgba(6, 20, 40, 0.48) 100%),
                radial-gradient(ellipse 65% 55% at 50% 45%, transparent 15%, rgba(6, 20, 40, 0.4) 100%)
              `,
            }}
          />
        </Box>

        {/* Floating login card */}
        <Box
          component={motion.div}
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          sx={{
            position: "relative",
            zIndex: 2,
            width: "100%",
            maxWidth: { xs: 400, sm: 440 },
            maxHeight: "100%",
            minHeight: 0,
            flex: "0 1 auto",
            alignSelf: "center",
            display: "flex",
            flexDirection: "column",
            boxSizing: "border-box",
            px: { xs: 2.75, sm: 3.75 },
            pt: { xs: 3, sm: 3.75 },
            pb: { xs: 3, sm: 3.75 },
            borderRadius: { xs: "24px", sm: "28px" },
            bgcolor: "rgba(255, 255, 255, 0.94)",
            border: "1px solid rgba(255, 255, 255, 0.7)",
            boxShadow: `
              0 40px 90px -28px rgba(6, 20, 40, 0.6),
              0 0 0 1px rgba(255,255,255,0.4) inset
            `,
            backdropFilter: "blur(24px) saturate(1.25)",
            WebkitBackdropFilter: "blur(24px) saturate(1.25)",
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 4,
              background: `linear-gradient(90deg, ${BRAND.navy} 0%, ${BRAND.gold} 55%, ${BRAND.goldMuted} 100%)`,
            },
            [SHORT]: { px: 2.5, pt: 2.5, pb: 2.5, borderRadius: "22px" },
            [TINY]: { px: 2.25, pt: 2, pb: 2, borderRadius: "20px" },
          }}
        >
          <Box
            sx={{
              mb: { xs: 2.25, sm: 2.75 },
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 0.75,
              [SHORT]: { mb: 1.75, gap: 0.5 },
              [TINY]: { mb: 1.25 },
            }}
          >
            <Box
              component="img"
              src={LOGO_SRC}
              alt="LODIT"
              sx={{
                height: { xs: 52, sm: 64 },
                width: "auto",
                maxWidth: { xs: 180, sm: 220 },
                objectFit: "contain",
                display: "block",
                [SHORT]: { height: 46, maxWidth: 165 },
                [TINY]: { height: 40, maxWidth: 145 },
              }}
            />
            <Typography
              sx={{
                fontFamily: fontBody,
                fontSize: "0.68rem",
                fontWeight: 600,
                letterSpacing: "0.04em",
                color: BRAND.inkSoft,
                textAlign: "center",
                [TINY]: { display: "none" },
              }}
            >
              {BRAND.tagline}
            </Typography>
          </Box>

          <Box
            sx={{
              minHeight: 0,
              width: "100%",
              flex: "1 1 auto",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <Typography
              sx={{
                fontFamily: fontBody,
                fontSize: "0.7rem",
                fontWeight: 800,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: BRAND.gold,
                mb: 1,
                textAlign: "center",
                [TINY]: { mb: 0.5, fontSize: "0.64rem" },
              }}
            >
              Admin portal
            </Typography>

            <Typography
              component="h1"
              sx={{
                fontFamily: fontBody,
                fontWeight: 800,
                fontSize: { xs: "1.75rem", sm: "2.05rem" },
                letterSpacing: "-0.035em",
                lineHeight: 1.12,
                color: BRAND.navy,
                mb: { xs: 0.85, sm: 1 },
                textAlign: "center",
                [SHORT]: { fontSize: "1.55rem", mb: 0.65 },
                [TINY]: { fontSize: "1.35rem", mb: 0.45 },
              }}
            >
              Welcome back
            </Typography>

            <Typography
              sx={{
                fontFamily: fontBody,
                color: BRAND.inkMuted,
                fontSize: { xs: "0.9rem", sm: "0.95rem" },
                lineHeight: 1.5,
                mb: { xs: 2.5, sm: 3 },
                textAlign: "center",
                px: { xs: 0.5, sm: 1 },
                [SHORT]: { fontSize: "0.85rem", mb: 2, lineHeight: 1.4 },
                [TINY]: { display: "none" },
              }}
            >
              {rememberedEmail
                ? "Sign in to manage logistics operations, fleets, and deliveries."
                : "Sign in to manage operations, fleets, and your LODIT team."}
            </Typography>

            <Box
              component={motion.form}
              animate={formControls}
              noValidate
              onSubmit={login}
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: { xs: 1.75, sm: 2 },
                [SHORT]: { gap: 1.4 },
                [TINY]: { gap: 1.15 },
              }}
            >
              <IconField
                inputRef={rfEmail}
                type="email"
                name="email"
                label="Email address"
                autoComplete="username"
                defaultValue={rememberedEmail}
                icon={<EmailIcon />}
                error={errors.email}
                onChange={() => clearError("email")}
                onKeyDown={onEmailKeyDown}
              />

              <Box>
                <IconField
                  inputRef={rfPassword}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  label="Password"
                  autoComplete="current-password"
                  icon={<Lock />}
                  error={errors.password}
                  hint={
                    capsOn ? (
                      <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, color: "#b45309", fontWeight: 700 }}>
                        <KeyboardCapslock sx={{ fontSize: 16 }} />
                        Caps Lock is on
                      </Box>
                    ) : null
                  }
                  onChange={() => clearError("password")}
                  onKeyDown={trackCaps}
                  onKeyUp={trackCaps}
                  onBlur={() => setCapsOn(false)}
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPassword((v) => !v)}
                        edge="end"
                        size="small"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        sx={{ color: BRAND.inkSoft, mr: 0.25, "&:hover": { color: BRAND.gold, bgcolor: BRAND.accentWash } }}
                      >
                        {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  }
                />
                <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 0.85 }}>
                  <Typography component="button" type="button" onClick={openReset} sx={linkBtnSx}>
                    Forgot password?
                  </Typography>
                </Box>
              </Box>

              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading || success}
                endIcon={
                  success ? (
                    <CheckRounded sx={{ fontSize: 20 }} />
                  ) : loading ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <ArrowForward sx={{ fontSize: 20 }} />
                  )
                }
                sx={{
                  ...primaryBtnSx,
                  ...(success ? successBtnSx : null),
                  py: { xs: 1.55, sm: 1.7 },
                  mt: 0.5,
                  [SHORT]: { py: 1.35, mt: 0.25 },
                  [TINY]: { py: 1.15 },
                }}
              >
                {success ? "Signed in" : loading ? "Signing in…" : "Sign in"}
              </Button>
            </Box>
          </Box>
        </Box>

        {/* Reset dialog — same UI / color setup as the login card */}
        <Dialog
          open={openResetDialog}
          onClose={closeReset}
          maxWidth="xs"
          fullWidth
          slotProps={{
            backdrop: {
              sx: {
                bgcolor: "rgba(6, 20, 40, 0.55)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
              },
            },
            paper: {
              component: motion.div,
              className: "lodit-login-reset-dialog",
              initial: { opacity: 0, scale: 0.96, y: 18 },
              animate: { opacity: 1, scale: 1, y: 0 },
              transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
              sx: {
                position: "relative",
                borderRadius: { xs: "24px", sm: "28px" },
                overflow: "hidden",
                /* Force light card — dark theme CSS otherwise paints MuiPaper black */
                bgcolor: `${BRAND.white} !important`,
                backgroundColor: `${BRAND.white} !important`,
                backgroundImage: "none !important",
                color: `${BRAND.navy} !important`,
                border: "1px solid rgba(11, 31, 58, 0.08)",
                boxShadow: `
                  0 40px 90px -28px rgba(6, 20, 40, 0.6),
                  0 0 0 1px rgba(255,255,255,0.4) inset
                `,
                m: 2,
                maxWidth: { xs: 400, sm: 440 },
                "&::before": {
                  content: '""',
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 4,
                  background: `linear-gradient(90deg, ${BRAND.navy} 0%, ${BRAND.gold} 55%, ${BRAND.goldMuted} 100%)`,
                },
              },
            },
          }}
        >
          <IconButton
            onClick={closeReset}
            disabled={resetLoading}
            aria-label="Close"
            sx={{
              position: "absolute",
              top: 12,
              right: 12,
              zIndex: 2,
              width: 36,
              height: 36,
              color: BRAND.inkSoft,
              "&:hover": { bgcolor: BRAND.accentWash, color: BRAND.gold },
            }}
          >
            <Close sx={{ fontSize: 18 }} />
          </IconButton>

          <DialogContent
            sx={{
              px: { xs: 2.75, sm: 3.75 },
              pt: { xs: 3, sm: 3.5 },
              pb: { xs: 3, sm: 3.5 },
            }}
          >
            <Box
              sx={{
                mb: { xs: 2.25, sm: 2.5 },
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 0.75,
              }}
            >
              <Box
                component="img"
                src={LOGO_SRC}
                alt="LODIT"
                sx={{
                  height: { xs: 48, sm: 56 },
                  width: "auto",
                  maxWidth: { xs: 170, sm: 200 },
                  objectFit: "contain",
                  display: "block",
                }}
              />
              <Typography
                sx={{
                  fontFamily: fontBody,
                  fontSize: "0.68rem",
                  fontWeight: 600,
                  letterSpacing: "0.04em",
                  color: BRAND.inkSoft,
                  textAlign: "center",
                }}
              >
                {BRAND.tagline}
              </Typography>
            </Box>

            <AnimatePresence mode="wait" initial={false}>
              {resetSentTo ? (
                <Box
                  key="sent"
                  component={motion.div}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28 }}
                  sx={{ textAlign: "center" }}
                >
                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      fontSize: "0.7rem",
                      fontWeight: 800,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: BRAND.gold,
                      mb: 1,
                    }}
                  >
                    Password sent
                  </Typography>

                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      fontWeight: 800,
                      fontSize: { xs: "1.65rem", sm: "1.85rem" },
                      letterSpacing: "-0.035em",
                      lineHeight: 1.12,
                      color: BRAND.navy,
                      mb: 1,
                    }}
                  >
                    Check your inbox
                  </Typography>

                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      color: BRAND.inkMuted,
                      fontSize: "0.92rem",
                      lineHeight: 1.5,
                      mb: 2,
                      px: 0.5,
                    }}
                  >
                    We sent a new temporary password to{" "}
                    <Box component="span" sx={{ fontWeight: 700, color: BRAND.navy, wordBreak: "break-all" }}>
                      {resetSentTo}
                    </Box>
                    . Use it to sign in, then change it in Settings. Check spam if you don&apos;t see it.
                  </Typography>

                  <Button
                    fullWidth
                    variant="contained"
                    onClick={closeReset}
                    endIcon={<ArrowForward sx={{ fontSize: 20 }} />}
                    sx={{ ...primaryBtnSx, py: { xs: 1.55, sm: 1.7 }, mt: 0.5 }}
                  >
                    Back to sign in
                  </Button>
                </Box>
              ) : (
                <Box
                  key="form"
                  component={motion.div}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28 }}
                >
                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      fontSize: "0.7rem",
                      fontWeight: 800,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: BRAND.gold,
                      mb: 1,
                      textAlign: "center",
                    }}
                  >
                    Admin portal
                  </Typography>

                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      fontWeight: 800,
                      fontSize: { xs: "1.65rem", sm: "1.85rem" },
                      letterSpacing: "-0.035em",
                      lineHeight: 1.12,
                      color: BRAND.navy,
                      mb: 1,
                      textAlign: "center",
                    }}
                  >
                    Reset password
                  </Typography>

                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      color: BRAND.inkMuted,
                      fontSize: "0.92rem",
                      lineHeight: 1.5,
                      mb: { xs: 2.5, sm: 2.75 },
                      textAlign: "center",
                      px: 0.5,
                    }}
                  >
                    Enter your registered email and we&apos;ll email you a new temporary password to sign in with.
                  </Typography>

                  <Box
                    component="form"
                    noValidate
                    onSubmit={reset}
                    sx={{ display: "flex", flexDirection: "column", gap: { xs: 1.75, sm: 2 } }}
                  >
                    <IconField
                      inputRef={rsEmail}
                      type="email"
                      label="Email address"
                      autoComplete="email"
                      defaultValue={resetPrefill}
                      icon={<EmailIcon />}
                      error={resetError}
                      onChange={() => resetError && setResetError("")}
                    />

                    <Button
                      type="submit"
                      variant="contained"
                      fullWidth
                      disabled={resetLoading}
                      endIcon={
                        resetLoading ? (
                          <CircularProgress size={18} color="inherit" />
                        ) : (
                          <ArrowForward sx={{ fontSize: 20 }} />
                        )
                      }
                      sx={{ ...primaryBtnSx, py: { xs: 1.55, sm: 1.7 }, mt: 0.5 }}
                    >
                      {resetLoading ? "Sending…" : "Send new password"}
                    </Button>

                    <Box sx={{ display: "flex", justifyContent: "center", mt: 0.25 }}>
                      <Typography
                        component="button"
                        type="button"
                        onClick={closeReset}
                        disabled={resetLoading}
                        sx={linkBtnSx}
                      >
                        Back to sign in
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              )}
            </AnimatePresence>
          </DialogContent>
        </Dialog>

        <Snackbar
          open={Boolean(formError) || !online}
          autoHideDuration={online ? 7000 : null}
          onClose={(_, reason) => {
            if (reason === "clickaway") return;
            if (online) setFormError("");
          }}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
        >
          <Alert
            onClose={online ? () => setFormError("") : undefined}
            severity={!online ? "warning" : "error"}
            variant="filled"
            icon={!online ? <WifiOff /> : <ErrorOutline />}
            sx={{
              width: "100%",
              maxWidth: 440,
              fontFamily: fontBody,
              fontWeight: 600,
              alignItems: "center",
              boxShadow: "0 12px 32px -12px rgba(8, 16, 40, 0.45)",
            }}
          >
            {!online ? "You're offline. You can sign in once your connection is back." : formError}
          </Alert>
        </Snackbar>

      </Box>
    </MotionConfig>
  );
}
