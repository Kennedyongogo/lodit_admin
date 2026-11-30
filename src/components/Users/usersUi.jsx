import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Box,
  Typography,
  Stack,
  Chip,
  IconButton,
  Dialog,
  DialogContent,
  Avatar,
  Button,
} from "@mui/material";
import {
  Close as CloseIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "@mui/icons-material";
import {
  fontBody,
  fontDisplay,
  primaryGreen,
  primaryDark,
  primaryLight,
  accentGold,
  accentGoldMuted,
  navy,
  warmCream,
  textPrimary,
  textSecondary,
  textMuted,
  roleChipColor,
  formatRole,
  getInitials,
  profileImageSrc,
} from "./usersShared";

export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  }),
};

export function UsersHero({
  title,
  subtitle,
  actions,
  icon,
  leading,
  delay = 0,
  sx,
  keepActionsInline = false,
}) {
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      sx={{
        flexShrink: 0,
        borderRadius: "16px",
        p: { xs: 1.5, sm: 1.75 },
        background: `linear-gradient(135deg, ${primaryGreen} 0%, ${navy} 100%)`,
        color: "#fff",
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 12px 28px -14px rgba(27, 94, 168, 0.4)",
        mb: 1.5,
        width: "100%",
        boxSizing: "border-box",
        ...sx,
      }}
    >
      <Box
        sx={{
          position: "absolute",
          top: -40,
          right: -20,
          width: 140,
          height: 140,
          borderRadius: "50%",
          bgcolor: "rgba(200,168,64,0.18)",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          bottom: -48,
          left: "30%",
          width: 120,
          height: 120,
          borderRadius: "50%",
          bgcolor: "rgba(255,255,255,0.06)",
        }}
      />
      <Stack
        direction={keepActionsInline ? "row" : { xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={keepActionsInline ? "center" : { xs: "stretch", sm: "center" }}
        spacing={1.5}
        sx={{ position: "relative", zIndex: 1 }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0, flex: "1 1 auto" }}>
          {leading || null}
          {icon ? (
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: "12px",
                bgcolor: "rgba(255,255,255,0.14)",
                border: "1px solid rgba(255,255,255,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                "& .MuiSvgIcon-root": { fontSize: "1.25rem !important" },
              }}
            >
              {icon}
            </Box>
          ) : null}
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontFamily: fontDisplay,
                fontWeight: 700,
                fontSize: { xs: "1.2rem", sm: "1.35rem" },
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
              }}
            >
              {title}
            </Typography>
            {subtitle ? (
              <Typography
                sx={{
                  fontFamily: fontBody,
                  fontSize: "0.8rem",
                  opacity: 0.88,
                  mt: 0.25,
                  maxWidth: "100%",
                  whiteSpace: { xs: "normal", sm: "nowrap" },
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {subtitle}
              </Typography>
            ) : null}
          </Box>
        </Stack>
        {actions ? (
          <Stack
            direction={keepActionsInline ? "row" : { xs: "column", sm: "row" }}
            spacing={1}
            alignItems="center"
            justifyContent="flex-end"
            sx={{
              flexShrink: 0,
              width: keepActionsInline ? "auto" : { xs: "100%", lg: "auto" },
              alignSelf: keepActionsInline ? "center" : undefined,
            }}
          >
            {actions}
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
}

export function RoleTabs({ activeTab, onChange, tabs, spread }) {
  const scrollerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const shouldSpread = spread ?? (Array.isArray(tabs) && tabs.length > 0 && tabs.length <= 4);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    if (shouldSpread) return undefined;
    const el = scrollerRef.current;
    if (!el) return undefined;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateScrollState) : null;
    ro?.observe(el);
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      ro?.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [tabs, updateScrollState, shouldSpread]);

  useEffect(() => {
    if (shouldSpread) return;
    const el = scrollerRef.current;
    if (!el) return;
    const chip = el.children[activeTab];
    if (!chip || typeof chip.scrollIntoView !== "function") return;
    chip.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
  }, [activeTab, shouldSpread]);

  const scrollByAmount = (direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    const amount = Math.max(160, Math.floor(el.clientWidth * 0.6));
    el.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  const arrowSx = {
    flexShrink: 0,
    width: 34,
    height: 34,
    color: textSecondary,
    bgcolor: warmCream,
    border: "1px solid rgba(27,94,168,0.12)",
    "&:hover": { bgcolor: primaryLight, color: primaryGreen },
    "&.Mui-disabled": {
      opacity: 0.35,
      bgcolor: "transparent",
      borderColor: "transparent",
    },
  };

  if (shouldSpread) {
    return (
      <Box
        component={motion.div}
        variants={fadeUp}
        custom={1}
        initial="hidden"
        animate="visible"
        sx={{
          display: "grid",
          gridTemplateColumns: `repeat(${Math.max(tabs.length, 1)}, minmax(0, 1fr))`,
          gap: { xs: 0.5, sm: 0.75 },
          p: { xs: 0.5, sm: 0.65 },
          mb: 1.25,
          width: "100%",
          maxWidth: "100%",
          flexShrink: 0,
          borderRadius: "14px",
          bgcolor: "var(--kd-surface)",
          border: "1px solid rgba(27,94,168,0.1)",
          boxShadow: "0 4px 16px rgba(20,26,58,0.04)",
          boxSizing: "border-box",
        }}
      >
        {tabs.map((tab, i) => {
          const selected = activeTab === i;
          return (
            <Box
              key={tab.label}
              component="button"
              type="button"
              onClick={() => onChange(null, i)}
              sx={{
                appearance: "none",
                border: "none",
                cursor: "pointer",
                minWidth: 0,
                width: "100%",
                height: { xs: 40, sm: 42 },
                px: { xs: 0.75, sm: 1.25 },
                borderRadius: "10px",
                fontFamily: fontBody,
                fontWeight: selected ? 800 : 600,
                fontSize: { xs: "0.8rem", sm: "0.88rem" },
                letterSpacing: "-0.01em",
                bgcolor: selected ? primaryGreen : "transparent",
                color: selected ? "#fff" : textSecondary,
                boxShadow: selected ? "0 6px 16px rgba(27,94,168,0.28)" : "none",
                transition: "all 0.2s ease",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                "&:hover": {
                  bgcolor: selected ? primaryDark : warmCream,
                  color: selected ? "#fff" : textPrimary,
                },
              }}
            >
              {tab.label}
            </Box>
          );
        })}
      </Box>
    );
  }

  return (
    <Box
      component={motion.div}
      variants={fadeUp}
      custom={1}
      initial="hidden"
      animate="visible"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.75,
        mb: 1.25,
        maxWidth: "100%",
        flexShrink: 0,
      }}
    >
      <IconButton
        size="small"
        aria-label="Scroll tabs left"
        onClick={() => scrollByAmount(-1)}
        disabled={!canScrollLeft}
        sx={arrowSx}
      >
        <ChevronLeftIcon fontSize="small" />
      </IconButton>

      <Box
        ref={scrollerRef}
        sx={{
          display: "flex",
          gap: 0.5,
          p: 0.6,
          flex: 1,
          minWidth: 0,
          borderRadius: "14px",
          bgcolor: "var(--kd-surface)",
          border: "1px solid rgba(27,94,168,0.1)",
          boxShadow: "0 4px 16px rgba(20,26,58,0.04)",
          overflowX: "auto",
          scrollBehavior: "smooth",
          "&::-webkit-scrollbar": { height: 0 },
          scrollbarWidth: "none",
        }}
      >
        {tabs.map((tab, i) => {
          const selected = activeTab === i;
          return (
            <Chip
              key={tab.label}
              label={tab.label}
              onClick={() => onChange(null, i)}
              sx={{
                fontFamily: fontBody,
                fontWeight: selected ? 700 : 600,
                fontSize: "0.84rem",
                height: 38,
                px: 1,
                flexShrink: 0,
                borderRadius: "10px",
                bgcolor: selected ? primaryGreen : "transparent",
                color: selected ? "#fff" : textSecondary,
                border: "none",
                transition: "all 0.2s ease",
                "&:hover": {
                  bgcolor: selected ? primaryDark : warmCream,
                  color: selected ? "#fff" : textPrimary,
                },
              }}
            />
          );
        })}
      </Box>

      <IconButton
        size="small"
        aria-label="Scroll tabs right"
        onClick={() => scrollByAmount(1)}
        disabled={!canScrollRight}
        sx={arrowSx}
      >
        <ChevronRightIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}

export function PremiumDialog({ open, onClose, title, subtitle, icon, children, footer, maxWidth = "sm" }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={maxWidth}
      fullWidth
      slotProps={{
        backdrop: { sx: { bgcolor: "rgba(20, 26, 58, 0.28)", backdropFilter: "blur(4px)" } },
        paper: {
          sx: {
            borderRadius: "20px",
            overflow: "hidden",
            bgcolor: "var(--kd-surface)",
            boxShadow: "0 24px 64px -12px rgba(20,26,58,0.22)",
            border: "1px solid rgba(27,94,168,0.1)",
          },
        },
      }}
    >
      <Box sx={{ px: 3, pt: 3, pb: 1, position: "relative" }}>
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            bgcolor: warmCream,
            color: textSecondary,
            "&:hover": { bgcolor: primaryLight, color: primaryGreen },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ pr: 5 }}>
          {icon ? (
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: "14px",
                background: `linear-gradient(145deg, ${accentGold}, ${primaryGreen})`,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 8px 20px rgba(27,94,168,0.28)",
              }}
            >
              {icon}
            </Box>
          ) : null}
          <Box>
            <Typography
              sx={{
                fontFamily: fontDisplay,
                fontWeight: 700,
                fontSize: "1.3rem",
                color: textPrimary,
                letterSpacing: "-0.02em",
              }}
            >
              {title}
            </Typography>
            {subtitle ? (
              <Typography sx={{ fontFamily: fontBody, fontSize: "0.85rem", color: textSecondary, mt: 0.25 }}>
                {subtitle}
              </Typography>
            ) : null}
          </Box>
        </Stack>
      </Box>
      <DialogContent sx={{ px: 3, pt: 2, pb: footer ? 1 : 3 }}>{children}</DialogContent>
      {footer ? (
        <Box
          sx={{
            px: 3,
            py: 2,
            borderTop: "1px solid rgba(27,94,168,0.08)",
            bgcolor: warmCream,
            display: "flex",
            justifyContent: "flex-end",
            gap: 1,
          }}
        >
          {footer}
        </Box>
      ) : null}
    </Dialog>
  );
}

export function DetailField({ icon, label, value, compact = false }) {
  return (
    <Box
      sx={{
        display: "flex",
        gap: compact ? 1 : 1.5,
        alignItems: "flex-start",
        p: compact ? 1 : 1.75,
        borderRadius: compact ? "12px" : "14px",
        bgcolor: warmCream,
        border: "1px solid rgba(27,94,168,0.1)",
        height: compact ? "100%" : undefined,
        minHeight: 0,
      }}
    >
      <Box sx={{ color: primaryGreen, mt: compact ? 0.1 : 0.15, "& svg": { fontSize: compact ? "1rem" : undefined } }}>
        {icon}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          sx={{
            fontFamily: fontBody,
            fontSize: compact ? "0.62rem" : "0.68rem",
            fontWeight: 700,
            color: textMuted,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            lineHeight: 1.2,
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{
            fontFamily: fontBody,
            fontWeight: 600,
            fontSize: compact ? "0.82rem" : undefined,
            color: textPrimary,
            mt: 0.2,
            wordBreak: "break-word",
            lineHeight: 1.35,
          }}
        >
          {value || "—"}
        </Typography>
      </Box>
    </Box>
  );
}

export function UserAvatar({ name, role = "admin", src, size = 40 }) {
  const rc = roleChipColor(role);
  const imageSrc = profileImageSrc(src);
  return (
    <Avatar
      src={imageSrc || undefined}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        fontWeight: 700,
        fontFamily: fontDisplay,
        bgcolor: rc.bg,
        color: rc.color,
        boxShadow: "0 4px 12px rgba(20,26,58,0.1)",
      }}
    >
      {!imageSrc ? getInitials(name) : null}
    </Avatar>
  );
}

export function FormSection({ title, children, sx, contentSx }) {
  return (
    <Box
      sx={{
        borderRadius: "18px",
        border: "1px solid rgba(27,94,168,0.1)",
        bgcolor: "var(--kd-surface)",
        boxShadow: "0 12px 36px -16px rgba(20,26,58,0.1)",
        overflow: "hidden",
        minWidth: 0,
        width: "100%",
        ...sx,
      }}
    >
      {title ? (
        <Box
          sx={{
            px: { xs: 1.75, sm: 2.5 },
            py: { xs: 1.35, sm: 1.75 },
            borderBottom: "1px solid rgba(27,94,168,0.08)",
            bgcolor: warmCream,
          }}
        >
          <Typography
            sx={{
              fontFamily: fontDisplay,
              fontWeight: 700,
              fontSize: { xs: "0.98rem", sm: "1.05rem" },
              color: textPrimary,
            }}
          >
            {title}
          </Typography>
        </Box>
      ) : null}
      <Box sx={{ p: { xs: 1.75, sm: 2.5 }, minWidth: 0, ...contentSx }}>{children}</Box>
    </Box>
  );
}

export function HeroActionButton({ children, variant = "outlined", ...props }) {
  const isContained = variant === "contained";
  return (
    <Button
      {...props}
      sx={{
        fontFamily: fontBody,
        fontWeight: 700,
        textTransform: "none",
        borderRadius: "12px",
        px: 2.5,
        py: 1,
        whiteSpace: "nowrap",
        ...(isContained
          ? {
              bgcolor: accentGold,
              color: navy,
              boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
              "&:hover": { bgcolor: accentGoldMuted, color: navy },
            }
          : {
              borderColor: "rgba(255,255,255,0.5)",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.5)",
              "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,0.12)" },
            }),
        ...props.sx,
      }}
    >
      {children}
    </Button>
  );
}

export function RoleBadge({ role }) {
  const rc = roleChipColor(role);
  return (
    <Chip
      label={formatRole(role)}
      size="small"
      sx={{
        bgcolor: rc.bg,
        color: rc.color,
        fontFamily: fontBody,
        fontWeight: 700,
        fontSize: "0.72rem",
        height: 26,
        border: "none",
      }}
    />
  );
}
