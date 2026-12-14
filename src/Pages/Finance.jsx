import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Swal from "sweetalert2";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import PercentRoundedIcon from "@mui/icons-material/PercentRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import HourglassTopRoundedIcon from "@mui/icons-material/HourglassTopRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import ReportProblemRoundedIcon from "@mui/icons-material/ReportProblemRounded";
import SensorsRoundedIcon from "@mui/icons-material/SensorsRounded";
import { getPortalToken } from "../auth/portalAuth";
import { pageShellSx } from "../components/Users/usersShared";

const LIVE_POLL_MS = 8000;

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#071426",
  gold: "#F15A22",
  green: "#16A34A",
  border: "rgba(11, 31, 58, 0.08)",
  inkMuted: "rgba(11, 31, 58, 0.68)",
};

const STAGE_META = {
  unpaid: { label: "Unpaid", color: "#b45309", bg: "rgba(180,83,9,0.12)" },
  held: { label: "Held", color: "#1d4ed8", bg: "rgba(29,78,216,0.12)" },
  ready_for_payout: { label: "Ready for payout", color: "#7c3aed", bg: "rgba(124,58,237,0.12)" },
  payout_processing: { label: "Payout processing", color: "#0369a1", bg: "rgba(3,105,161,0.12)" },
  driver_paid: { label: "Driver paid", color: "#15803d", bg: "rgba(21,128,61,0.12)" },
  payout_failed: { label: "Payout failed", color: "#b91c1c", bg: "rgba(185,28,28,0.12)" },
  cancelled: { label: "Cancelled", color: "#64748b", bg: "rgba(100,116,139,0.12)" },
};

const kes = (v) =>
  `KES ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

async function financeFetch(path, { method = "GET", body } = {}) {
  const token = getPortalToken();
  const res = await fetch(`/api/admin${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Request failed");
  }
  return json.data;
}

function KpiTile({ icon, label, value, hint, accent = BRAND.navy }) {
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 3,
        bgcolor: "#fff",
        border: `1px solid ${BRAND.border}`,
        minWidth: 0,
        height: "100%",
        boxSizing: "border-box",
        boxShadow: "0 8px 20px rgba(7,20,38,0.05)",
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            display: "grid",
            placeItems: "center",
            bgcolor: `${accent}14`,
            color: accent,
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: BRAND.inkMuted, textTransform: "uppercase" }}>
            {label}
          </Typography>
          <Typography sx={{ fontFamily: '"Fraunces", Georgia, serif', fontWeight: 800, fontSize: "1.25rem", color: BRAND.navyDeep, mt: 0.25 }}>
            {value}
          </Typography>
          {hint ? (
            <Typography sx={{ fontSize: "0.75rem", color: BRAND.inkMuted, mt: 0.35 }}>{hint}</Typography>
          ) : null}
        </Box>
      </Stack>
    </Box>
  );
}

export default function Finance() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState(null);
  const [rows, setRows] = useState([]);
  const [stage, setStage] = useState("");
  const [q, setQ] = useState("");
  const [commissionPct, setCommissionPct] = useState("8");
  const [liveAt, setLiveAt] = useState(null);
  const inFlightRef = React.useRef(false);

  const loadAll = useCallback(async ({ silent = false, syncForm = false } = {}) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (!silent) {
      setLoading(true);
      setError("");
    }
    try {
      const params = new URLSearchParams();
      if (stage) params.set("stage", stage);
      if (q.trim()) params.set("q", q.trim());
      params.set("limit", "80");

      const [ov, flow] = await Promise.all([
        financeFetch("/finance/overview"),
        financeFetch(`/finance/revenue-flow?${params.toString()}`),
      ]);

      setOverview(ov);
      setRows(flow.rows || []);
      setLiveAt(new Date());
      const rule = ov?.rule || flow.rule;
      if (syncForm && rule) {
        setCommissionPct(String(rule.commission_pct ?? 8));
      }
      if (silent) setError("");
    } catch (err) {
      if (!silent) setError(err.message || "Could not load finance data");
    } finally {
      inFlightRef.current = false;
      if (!silent) setLoading(false);
    }
  }, [stage, q]);

  useEffect(() => {
    loadAll({ syncForm: true });
  }, [loadAll]);

  // Background poll — keeps KPIs and revenue flow live without a manual refresh.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      loadAll({ silent: true, syncForm: false });
    }, LIVE_POLL_MS);
    return () => clearInterval(timer);
  }, [loadAll]);

  const example = useMemo(() => {
    const pct = Number(commissionPct);
    const trip = 5000;
    if (!Number.isFinite(pct)) return null;
    const lodit = Math.round(((trip * pct) / 100) * 100) / 100;
    return { trip, lodit, driver: Math.round((trip - lodit) * 100) / 100 };
  }, [commissionPct]);

  const saveCommission = async () => {
    setSaving(true);
    try {
      const data = await financeFetch("/finance/commission", {
        method: "PUT",
        body: {
          commission_pct: Number(commissionPct),
        },
      });
      setOverview((prev) => ({ ...(prev || {}), rule: data.rule }));
      await Swal.fire({
        icon: "success",
        title: "Split updated",
        text: "New quotes will use this commission rate. Existing paid bookings keep their stored quote commission.",
        confirmButtonColor: BRAND.gold,
        timer: 1800,
        showConfirmButton: false,
      });
      await loadAll({ syncForm: true });
    } catch (err) {
      await Swal.fire({
        icon: "error",
        title: "Could not save",
        text: err.message,
        confirmButtonColor: BRAND.gold,
      });
    } finally {
      setSaving(false);
    }
  };

  const kpis = overview?.kpis || {};

  return (
    <Box
      sx={{
        ...pageShellSx,
        width: "100%",
        maxWidth: "100%",
        mx: 0,
        px: { xs: 1.5, sm: 2, md: 2.5 },
        pt: { xs: 1, md: 1.25 },
        pb: { xs: 3, md: 4 },
        overflowY: "auto",
        WebkitOverflowScrolling: "touch",
        boxSizing: "border-box",
        background: `
          radial-gradient(ellipse 70% 45% at 100% 0%, rgba(241,90,34,0.1) 0%, transparent 55%),
          radial-gradient(ellipse 55% 40% at 0% 100%, rgba(22,50,90,0.08) 0%, transparent 50%),
          linear-gradient(180deg, #F4F7FB 0%, #EEF2F7 100%)
        `,
      }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        spacing={1.5}
        sx={{ mb: 2.5 }}
      >
        <Typography
          sx={{
            fontFamily: '"Fraunces", Georgia, serif',
            fontWeight: 800,
            fontSize: { xs: "1.55rem", md: "1.85rem" },
            color: BRAND.navyDeep,
            lineHeight: 1.15,
          }}
        >
          Finance
        </Typography>
        <Chip
          size="small"
          icon={<SensorsRoundedIcon sx={{ fontSize: "16px !important" }} />}
          label={
            liveAt
              ? `Live · ${liveAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
              : "Connecting…"
          }
          sx={{
            fontWeight: 700,
            bgcolor: "rgba(22,163,74,0.12)",
            color: "#15803d",
            "& .MuiChip-icon": { color: "#16A34A" },
          }}
        />
      </Stack>

      {error ? (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
            xl: "repeat(6, minmax(0, 1fr))",
          },
          gap: { xs: 2, md: 2.5 },
          mb: { xs: 3, md: 3.5 },
        }}
      >
        <KpiTile
          icon={<PaymentsRoundedIcon fontSize="small" />}
          label="Collected"
          value={kes(kpis.collected_kes)}
          hint={`${kpis.paid_payments_count || 0} paid payments`}
          accent={BRAND.green}
        />
        <KpiTile
          icon={<HourglassTopRoundedIcon fontSize="small" />}
          label="Held"
          value={kes(kpis.held_kes)}
          hint="Paid, not yet delivered"
          accent="#1d4ed8"
        />
        <KpiTile
          icon={<LocalShippingRoundedIcon fontSize="small" />}
          label="Ready for payout"
          value={kes(kpis.ready_for_payout_kes)}
          hint="Delivered, awaiting transfer"
          accent="#7c3aed"
        />
        <KpiTile
          icon={<PercentRoundedIcon fontSize="small" />}
          label="Commission earned"
          value={kes(kpis.commission_earned_kes)}
          hint="LODIT share on completed / paid-out trips"
          accent={BRAND.gold}
        />
        <KpiTile
          icon={<AccountBalanceWalletRoundedIcon fontSize="small" />}
          label="Driver paid"
          value={kes(kpis.driver_paid_kes)}
          hint={`${kpis.payout_pending_count || 0} pending · ${kpis.payout_failed_count || 0} failed`}
          accent={BRAND.navy}
        />
        <KpiTile
          icon={<ReportProblemRoundedIcon fontSize="small" />}
          label="Unpaid bookings"
          value={String(kpis.unpaid_bookings || 0)}
          hint="Still awaiting customer payment"
          accent="#b45309"
        />
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 0.95fr) minmax(0, 1.35fr)" },
          gap: { xs: 2.5, md: 3 },
          alignItems: "start",
        }}
      >
        {/* Split setup */}
        <Box
          component={motion.div}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          sx={{
            p: { xs: 2, md: 2.5 },
            borderRadius: 3.5,
            bgcolor: "#fff",
            border: `1px solid ${BRAND.border}`,
            boxShadow: "0 12px 28px rgba(7,20,38,0.06)",
            boxSizing: "border-box",
            minWidth: 0,
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: 2,
                display: "grid",
                placeItems: "center",
                bgcolor: "rgba(241,90,34,0.12)",
                color: BRAND.gold,
                flexShrink: 0,
              }}
            >
              <PercentRoundedIcon />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: BRAND.navyDeep }}>
                Split setup
              </Typography>
              <Typography sx={{ fontSize: "0.8rem", color: BRAND.inkMuted }}>
                LODIT commission % kept from each trip. Drivers receive the rest after delivery payout.
              </Typography>
            </Box>
          </Stack>

          <Stack spacing={1.75}>
            <TextField
              label="Commission %"
              type="number"
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
              fullWidth
              size="small"
              inputProps={{ min: 0, max: 100, step: 0.1 }}
              helperText="LODIT’s share of each trip. Example: 10 means LODIT 10%, driver 90%."
            />

            {example ? (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 2.5,
                  bgcolor: "rgba(11,31,58,0.04)",
                  border: `1px solid ${BRAND.border}`,
                }}
              >
                <Typography sx={{ fontSize: "0.75rem", fontWeight: 700, color: BRAND.inkMuted, mb: 0.75 }}>
                  Example on a KES 5,000 trip
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                  <Chip size="small" label={`LODIT ${kes(example.lodit)}`} sx={{ fontWeight: 700 }} />
                  <Chip
                    size="small"
                    label={`Driver ${kes(example.driver)}`}
                    sx={{ fontWeight: 700, bgcolor: "rgba(22,163,74,0.12)", color: "#15803d" }}
                  />
                </Stack>
              </Box>
            ) : null}

            <Button
              variant="contained"
              disabled={saving || loading}
              onClick={saveCommission}
              sx={{
                textTransform: "none",
                fontWeight: 800,
                bgcolor: BRAND.navyDeep,
                borderRadius: 2.5,
                py: 1.15,
                "&:hover": { bgcolor: BRAND.green },
              }}
            >
              {saving ? "Saving…" : "Save split"}
            </Button>
          </Stack>
        </Box>

        {/* Revenue flow */}
        <Box
          component={motion.div}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          sx={{
            p: { xs: 2, md: 2.5 },
            borderRadius: 3.5,
            bgcolor: "#fff",
            border: `1px solid ${BRAND.border}`,
            boxShadow: "0 12px 28px rgba(7,20,38,0.06)",
            boxSizing: "border-box",
            minWidth: 0,
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            spacing={1.5}
            sx={{ mb: 2, width: "100%" }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: BRAND.navyDeep }}>
                Revenue flow
              </Typography>
              <Typography sx={{ fontSize: "0.8rem", color: BRAND.inkMuted }}>
                Follow each booking from collection → hold → payout.
              </Typography>
            </Box>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              useFlexGap
              sx={{ width: { xs: "100%", sm: "auto" }, minWidth: 0, alignSelf: { xs: "stretch", sm: "auto" } }}
            >
              <TextField
                size="small"
                placeholder="Search booking #"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                fullWidth
                sx={{
                  width: { xs: "100%", sm: 180 },
                  minWidth: 0,
                }}
              />
              <TextField
                select
                size="small"
                label="Stage"
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                fullWidth
                sx={{
                  width: { xs: "100%", sm: 160 },
                  minWidth: 0,
                }}
              >
                <MenuItem value="">All stages</MenuItem>
                {Object.entries(STAGE_META).map(([key, meta]) => (
                  <MenuItem key={key} value={key}>
                    {meta.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Stack>

          {loading ? (
            <Box sx={{ py: 6, display: "grid", placeItems: "center" }}>
              <CircularProgress size={28} sx={{ color: BRAND.gold }} />
            </Box>
          ) : rows.length === 0 ? (
            <Box
              sx={{
                py: 5,
                textAlign: "center",
                borderRadius: 3,
                border: `1px dashed ${BRAND.border}`,
                color: BRAND.inkMuted,
              }}
            >
              No bookings match this filter yet.
            </Box>
          ) : (
            <Stack spacing={1.5} sx={{ maxHeight: { lg: "70vh" }, overflowY: "auto", pr: 0.5 }}>
              {rows.map((row) => {
                const meta = STAGE_META[row.stage] || STAGE_META.held;
                return (
                  <Box
                    key={row.booking_id}
                    sx={{
                      p: 1.5,
                      borderRadius: 2.5,
                      border: `1px solid ${BRAND.border}`,
                      bgcolor: "#F7F9FC",
                      boxSizing: "border-box",
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      spacing={1}
                      alignItems={{ sm: "flex-start" }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
                          <Typography sx={{ fontWeight: 800, color: BRAND.navyDeep }}>
                            {row.booking_number}
                          </Typography>
                          <Chip
                            size="small"
                            label={meta.label}
                            sx={{ fontWeight: 700, bgcolor: meta.bg, color: meta.color, height: 22 }}
                          />
                        </Stack>
                        <Typography sx={{ fontSize: "0.78rem", color: BRAND.inkMuted, mt: 0.4 }}>
                          {row.customer?.full_name || "Customer"}
                          {row.driver?.full_name ? ` → ${row.driver.full_name}` : ""}
                          {row.delivery_status ? ` · ${row.delivery_status}` : ""}
                        </Typography>
                      </Box>
                      <Typography sx={{ fontWeight: 800, color: BRAND.navyDeep, flexShrink: 0 }}>
                        {kes(row.total_amount)}
                      </Typography>
                    </Stack>

                    <Box
                      sx={{
                        mt: 1.1,
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "repeat(2, minmax(0, 1fr))",
                          md: "repeat(4, minmax(0, 1fr))",
                        },
                        gap: 1,
                      }}
                    >
                      <Box>
                        <Typography sx={{ fontSize: "0.68rem", fontWeight: 700, color: BRAND.inkMuted }}>
                          Collected
                        </Typography>
                        <Typography sx={{ fontSize: "0.85rem", fontWeight: 700 }}>
                          {kes(row.collected_amount)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: "0.68rem", fontWeight: 700, color: BRAND.inkMuted }}>
                          LODIT cut
                        </Typography>
                        <Typography sx={{ fontSize: "0.85rem", fontWeight: 700 }}>
                          {kes(row.commission_amount)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: "0.68rem", fontWeight: 700, color: BRAND.inkMuted }}>
                          Driver share
                        </Typography>
                        <Typography sx={{ fontSize: "0.85rem", fontWeight: 700 }}>
                          {kes(row.driver_share_amount)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: "0.68rem", fontWeight: 700, color: BRAND.inkMuted }}>
                          Payout
                        </Typography>
                        <Typography sx={{ fontSize: "0.85rem", fontWeight: 700 }}>
                          {row.payout?.status || "—"}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  );
}
