import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  InputAdornment,
  Skeleton,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import MarkEmailUnreadRoundedIcon from "@mui/icons-material/MarkEmailUnreadRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import InboxRoundedIcon from "@mui/icons-material/InboxRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import { getPortalToken } from "../auth/portalAuth";

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#071426",
  navyMid: "#16355F",
  gold: "#F15A22",
  cream: "#F7F9FC",
  muted: "rgba(11, 31, 58, 0.62)",
  soft: "rgba(11, 31, 58, 0.44)",
  border: "rgba(11, 31, 58, 0.08)",
  white: "#fff",
};

/** Live mailbox poll while this page is visible. */
const MAILBOX_POLL_MS = 10_000;

function listFingerprint(messages = []) {
  return messages
    .map((item) => `${item.uid}:${item.seen ? 1 : 0}:${item.answered ? 1 : 0}:${item.date || ""}`)
    .join("|");
}

async function mailboxFetch(path, { method = "GET", body } = {}) {
  const token = getPortalToken();
  const res = await fetch(`/api/admin/mailbox${path}`, {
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
    throw new Error(json.message || "Mailbox request failed");
  }
  return json.data;
}

function formatWhen(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function ListSkeleton() {
  return (
    <Stack spacing={1} sx={{ p: 1.5 }}>
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} variant="rounded" height={72} sx={{ borderRadius: 2.5 }} />
      ))}
    </Stack>
  );
}

const cacheKeyFor = (folderName) => `lodit_admin_mailbox_${folderName}`;

function readFolderCache(folderName) {
  try {
    const raw = sessionStorage.getItem(cacheKeyFor(folderName));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.messages)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeFolderCache(folderName, data) {
  try {
    sessionStorage.setItem(
      cacheKeyFor(folderName),
      JSON.stringify({
        mailbox: data.mailbox || "",
        total: data.total || 0,
        messages: Array.isArray(data.messages) ? data.messages : [],
        at: Date.now(),
      })
    );
  } catch {
    /* ignore quota */
  }
}

export default function Mailbox() {
  const [folder, setFolder] = useState("inbox");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [mailbox, setMailbox] = useState("");
  const [total, setTotal] = useState(0);
  const [messages, setMessages] = useState([]);
  const [selectedUid, setSelectedUid] = useState(null);
  const [detail, setDetail] = useState(null);
  const [query, setQuery] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [replySending, setReplySending] = useState(false);
  const [toast, setToast] = useState({ open: false, message: "", severity: "success" });

  const applyListData = useCallback((data) => {
    setMailbox(data.mailbox || "");
    setTotal(data.total || 0);
    setMessages(Array.isArray(data.messages) ? data.messages : []);
  }, []);

  const loadList = useCallback(async (nextFolder = folder, { force = false } = {}) => {
    const cached = readFolderCache(nextFolder);
    const hasLocal = Boolean(cached?.messages?.length);
    if (hasLocal) {
      applyListData(cached);
      setLoading(false);
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError("");
    try {
      const refreshQs = force ? "&refresh=1" : "";
      const data = await mailboxFetch(
        `/messages?limit=40&folder=${encodeURIComponent(nextFolder)}${refreshQs}`
      );
      applyListData(data);
      writeFolderCache(nextFolder, data);
    } catch (err) {
      if (!hasLocal) setMessages([]);
      setError(err.message || "Could not load mailbox");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [folder, applyListData]);

  const openMessage = useCallback(async (uid, messageFolder = folder) => {
    setSelectedUid(uid);
    setDetailLoading(true);
    setError("");
    setReplyBody("");
    try {
      const data = await mailboxFetch(
        `/messages/${uid}?folder=${encodeURIComponent(messageFolder)}`
      );
      setDetail(data);
      setMessages((prev) =>
        prev.map((item) => (item.uid === uid ? { ...item, seen: true } : item))
      );
    } catch (err) {
      setDetail(null);
      setError(err.message || "Could not open message");
    } finally {
      setDetailLoading(false);
    }
  }, [folder]);

  const switchFolder = useCallback((nextFolder) => {
    if (nextFolder === folder) return;
    setFolder(nextFolder);
    setSelectedUid(null);
    setDetail(null);
    setReplyBody("");
    setQuery("");
    const cached = readFolderCache(nextFolder);
    if (cached) {
      setMailbox(cached.mailbox || "");
      setTotal(cached.total || 0);
      setMessages(Array.isArray(cached.messages) ? cached.messages : []);
      setLoading(false);
    }
  }, [folder]);

  const sendReply = useCallback(async () => {
    if (!selectedUid || !replyBody.trim() || replySending) return;
    setReplySending(true);
    setError("");
    try {
      const data = await mailboxFetch(`/messages/${selectedUid}/reply`, {
        method: "POST",
        body: { body: replyBody.trim() },
      });
      setReplyBody("");
      setToast({
        open: true,
        message: "Reply sent — saved in Sent",
        severity: "success",
      });
      setFolder("sent");
      setSelectedUid(null);
      setDetail(null);
      await loadList("sent", { force: true });
      const openUid = data?.sent?.uid;
      if (openUid) await openMessage(openUid, "sent");
    } catch (err) {
      setToast({
        open: true,
        message: err.message || "Could not send reply",
        severity: "error",
      });
    } finally {
      setReplySending(false);
    }
  }, [selectedUid, replyBody, replySending, openMessage, loadList]);

  useEffect(() => {
    void loadList(folder);
  }, [folder, loadList]);

  // Prefetch the other folder so tab switches feel instant.
  useEffect(() => {
    const other = folder === "inbox" ? "sent" : "inbox";
    if (readFolderCache(other)) return undefined;
    const timer = window.setTimeout(() => {
      void mailboxFetch(`/messages?limit=40&folder=${other}`)
        .then((data) => writeFolderCache(other, data))
        .catch(() => {});
    }, 400);
    return () => window.clearTimeout(timer);
  }, [folder]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((item) => {
      const hay = `${item.subject || ""} ${item.fromDisplay || ""} ${item.from?.address || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [messages, query]);

  const unreadCount = useMemo(
    () => messages.filter((item) => !item.seen).length,
    [messages]
  );

  return (
    <Box
      sx={{
        height: "100%",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        bgcolor: BRAND.cream,
      }}
    >
      <Box
        sx={{
          px: { xs: 2, sm: 2.5 },
          py: 1.75,
          borderBottom: `1px solid ${BRAND.border}`,
          bgcolor: BRAND.white,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          flexWrap: "wrap",
        }}
      >
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography sx={{ fontWeight: 800, color: BRAND.navy, fontSize: "1.15rem", letterSpacing: "-0.02em" }}>
            Mailbox
          </Typography>
          <Typography sx={{ color: BRAND.soft, fontSize: "0.78rem", mt: 0.15 }}>
            {mailbox || "Main mailbox"} · {total} in {folder === "sent" ? "Sent" : "Inbox"}
            {folder === "inbox" && unreadCount ? ` · ${unreadCount} unread` : ""}
          </Typography>
          <Stack direction="row" spacing={0.75} sx={{ mt: 1 }}>
            {[
              { key: "inbox", label: "Inbox" },
              { key: "sent", label: "Sent" },
            ].map((tab) => {
              const active = folder === tab.key;
              return (
                <Button
                  key={tab.key}
                  size="small"
                  onClick={() => switchFolder(tab.key)}
                  sx={{
                    textTransform: "none",
                    fontWeight: 800,
                    fontSize: "0.78rem",
                    borderRadius: 999,
                    px: 1.5,
                    minHeight: 30,
                    color: active ? "#fff" : BRAND.navy,
                    bgcolor: active ? BRAND.navy : "rgba(11,31,58,0.05)",
                    "&:hover": {
                      bgcolor: active ? BRAND.navyDeep : "rgba(11,31,58,0.09)",
                    },
                  }}
                >
                  {tab.label}
                </Button>
              );
            })}
          </Stack>
        </Box>
        <TextField
          size="small"
          placeholder="Search subject or sender"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ fontSize: 18, color: BRAND.soft }} />
              </InputAdornment>
            ),
          }}
          sx={{
            width: { xs: "100%", sm: 260 },
            "& .MuiOutlinedInput-root": {
              borderRadius: 2.5,
              bgcolor: BRAND.cream,
              fontSize: "0.84rem",
            },
          }}
        />
        <Button
          startIcon={<RefreshRoundedIcon />}
          onClick={() => void loadList(folder, { force: true })}
          disabled={loading || refreshing}
          sx={{
            textTransform: "none",
            fontWeight: 700,
            borderRadius: 2.5,
            color: BRAND.navy,
            border: `1px solid ${BRAND.border}`,
            bgcolor: BRAND.white,
            "&:hover": { bgcolor: BRAND.cream },
          }}
        >
          {refreshing ? "Updating…" : "Refresh"}
        </Button>
      </Box>

      {error ? (
        <Alert severity="error" sx={{ mx: 2, mt: 1.5, borderRadius: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      ) : null}

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "minmax(280px, 38%) 1fr" },
          gap: 0,
        }}
      >
        <Box
          sx={{
            minHeight: 0,
            overflow: "auto",
            borderRight: { md: `1px solid ${BRAND.border}` },
            bgcolor: BRAND.white,
            display: { xs: selectedUid ? "none" : "block", md: "block" },
          }}
        >
          {loading && messages.length === 0 ? (
            <ListSkeleton />
          ) : filtered.length === 0 ? (
            <Stack alignItems="center" justifyContent="center" sx={{ py: 8, px: 3, color: BRAND.soft }}>
              <InboxRoundedIcon sx={{ fontSize: 36, mb: 1, opacity: 0.7 }} />
              <Typography sx={{ fontWeight: 700, color: BRAND.navy }}>No messages</Typography>
              <Typography sx={{ fontSize: "0.82rem", textAlign: "center", mt: 0.5 }}>
                {folder === "sent"
                  ? "Replies you send from support@ will appear here."
                  : "Support mail that lands in your main mailbox will show up here."}
              </Typography>
            </Stack>
          ) : (
            filtered.map((item) => {
              const active = item.uid === selectedUid;
              return (
                <Box
                  key={item.uid}
                  component="button"
                  type="button"
                  onClick={() => void openMessage(item.uid, folder)}
                  sx={{
                    all: "unset",
                    boxSizing: "border-box",
                    display: "block",
                    width: "100%",
                    cursor: "pointer",
                    px: 2,
                    py: 1.45,
                    borderBottom: `1px solid ${BRAND.border}`,
                    bgcolor: active ? "rgba(241,90,34,0.08)" : item.seen ? BRAND.white : "rgba(22,53,95,0.04)",
                    borderLeft: active ? `3px solid ${BRAND.gold}` : "3px solid transparent",
                    "&:hover": { bgcolor: active ? "rgba(241,90,34,0.1)" : "rgba(11,31,58,0.03)" },
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minWidth: 0 }}>
                      {folder === "sent" ? (
                        <SendRoundedIcon sx={{ fontSize: 15, color: BRAND.gold }} />
                      ) : !item.seen ? (
                        <MarkEmailUnreadRoundedIcon sx={{ fontSize: 16, color: BRAND.gold }} />
                      ) : (
                        <MailOutlineRoundedIcon sx={{ fontSize: 16, color: BRAND.soft }} />
                      )}
                      <Typography
                        noWrap
                        sx={{
                          fontWeight: item.seen ? 650 : 800,
                          fontSize: "0.86rem",
                          color: BRAND.navy,
                        }}
                      >
                        {folder === "sent" ? `To ${item.fromDisplay}` : item.fromDisplay}
                      </Typography>
                    </Stack>
                    <Typography sx={{ fontSize: "0.72rem", color: BRAND.soft, flexShrink: 0 }}>
                      {formatWhen(item.date)}
                    </Typography>
                  </Stack>
                  <Typography
                    noWrap
                    sx={{
                      mt: 0.45,
                      fontSize: "0.82rem",
                      fontWeight: item.seen ? 600 : 750,
                      color: BRAND.navyMid,
                    }}
                  >
                    {item.subject || "(No subject)"}
                  </Typography>
                </Box>
              );
            })
          )}
        </Box>

        <Box
          sx={{
            minHeight: 0,
            overflow: "auto",
            bgcolor: BRAND.cream,
            display: { xs: selectedUid ? "block" : "none", md: "block" },
            p: { xs: 2, sm: 2.5 },
          }}
        >
          {!selectedUid ? (
            <Stack alignItems="center" justifyContent="center" sx={{ height: "100%", color: BRAND.soft, py: 10 }}>
              <MailOutlineRoundedIcon sx={{ fontSize: 40, mb: 1 }} />
              <Typography sx={{ fontWeight: 700, color: BRAND.navy }}>Select a message</Typography>
              <Typography sx={{ fontSize: "0.84rem" }}>Read support mail from your main mailbox.</Typography>
            </Stack>
          ) : detailLoading ? (
            <Stack spacing={1.5}>
              <Skeleton variant="text" width="60%" height={36} />
              <Skeleton variant="text" width="40%" />
              <Skeleton variant="rounded" height={220} sx={{ borderRadius: 3 }} />
            </Stack>
          ) : detail ? (
            <Box
              sx={{
                bgcolor: BRAND.white,
                border: `1px solid ${BRAND.border}`,
                borderRadius: 3,
                p: { xs: 2, sm: 2.75 },
                boxShadow: "0 10px 30px rgba(7,20,38,0.06)",
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: { xs: "1.15rem", sm: "1.3rem" }, color: BRAND.navy, letterSpacing: "-0.02em" }}>
                    {detail.subject || "(No subject)"}
                  </Typography>
                  {detail.direction === "sent" ? (
                    <>
                      <Typography sx={{ mt: 0.75, fontSize: "0.86rem", color: BRAND.muted }}>
                        To <strong style={{ color: BRAND.navy }}>{detail.to || detail.fromDisplay}</strong>
                      </Typography>
                      <Typography sx={{ mt: 0.25, fontSize: "0.78rem", color: BRAND.soft }}>
                        From support@loditlogistics.com
                      </Typography>
                    </>
                  ) : (
                    <>
                      <Typography sx={{ mt: 0.75, fontSize: "0.86rem", color: BRAND.muted }}>
                        From <strong style={{ color: BRAND.navy }}>{detail.fromDisplay}</strong>
                        {detail.from?.address ? ` · ${detail.from.address}` : ""}
                      </Typography>
                      {detail.to ? (
                        <Typography sx={{ mt: 0.25, fontSize: "0.78rem", color: BRAND.soft }}>
                          To {detail.to}
                        </Typography>
                      ) : null}
                    </>
                  )}
                </Box>
                <Stack alignItems="flex-end" spacing={0.75}>
                  <Chip
                    size="small"
                    label={formatWhen(detail.date) || "—"}
                    sx={{ fontWeight: 700, bgcolor: "rgba(11,31,58,0.06)", color: BRAND.navy }}
                  />
                  <Button
                    size="small"
                    onClick={() => {
                      setSelectedUid(null);
                      setDetail(null);
                    }}
                    sx={{
                      display: { md: "none" },
                      textTransform: "none",
                      fontWeight: 700,
                      color: BRAND.navy,
                    }}
                  >
                    Back
                  </Button>
                </Stack>
              </Stack>

              <Divider sx={{ my: 2 }} />

              {detail.attachments?.length ? (
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                  {detail.attachments.map((file) => (
                    <Chip
                      key={`${file.filename}-${file.size}`}
                      size="small"
                      label={file.filename}
                      sx={{ fontWeight: 650 }}
                    />
                  ))}
                </Stack>
              ) : null}

              {detail.html ? (
                <Box
                  sx={{
                    fontSize: "0.92rem",
                    lineHeight: 1.6,
                    color: BRAND.navy,
                    "& a": { color: BRAND.gold },
                    "& img": { maxWidth: "100%", height: "auto" },
                  }}
                  dangerouslySetInnerHTML={{ __html: detail.html }}
                />
              ) : (
                <Typography
                  component="pre"
                  sx={{
                    m: 0,
                    whiteSpace: "pre-wrap",
                    fontFamily: "Segoe UI, Roboto, Helvetica, Arial, sans-serif",
                    fontSize: "0.92rem",
                    lineHeight: 1.6,
                    color: BRAND.navy,
                  }}
                >
                  {detail.text || "(Empty message)"}
                </Typography>
              )}

              {detail.canReply !== false ? (
                <>
                  <Divider sx={{ my: 2.25 }} />
                  <Box
                    sx={{
                      border: `1px solid ${BRAND.border}`,
                      borderRadius: 2.5,
                      bgcolor: BRAND.cream,
                      p: 1.5,
                    }}
                  >
                    <Typography sx={{ fontSize: "0.75rem", fontWeight: 750, color: BRAND.soft, mb: 1 }}>
                      Reply as support@loditlogistics.com
                      {detail.from?.address ? ` → ${detail.from.address}` : ""}
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      minRows={4}
                      maxRows={10}
                      placeholder="Write your reply…"
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      sx={{
                        mb: 1.25,
                        "& .MuiOutlinedInput-root": {
                          bgcolor: BRAND.white,
                          borderRadius: 2,
                          fontSize: "0.9rem",
                        },
                      }}
                    />
                    <Stack direction="row" justifyContent="flex-end">
                      <Button
                        variant="contained"
                        disabled={replySending || !replyBody.trim()}
                        onClick={() => void sendReply()}
                        endIcon={<SendRoundedIcon sx={{ fontSize: 18 }} />}
                        sx={{
                          textTransform: "none",
                          fontWeight: 800,
                          borderRadius: 2,
                          px: 2.25,
                          bgcolor: BRAND.navy,
                          boxShadow: "0 10px 24px rgba(11,31,58,0.22)",
                          "&:hover": { bgcolor: BRAND.navyDeep },
                          "&.Mui-disabled": { bgcolor: "rgba(11,31,58,0.35)", color: "#fff" },
                        }}
                      >
                        {replySending ? "Sending…" : "Send reply"}
                      </Button>
                    </Stack>
                  </Box>
                </>
              ) : null}
            </Box>
          ) : null}
        </Box>
      </Box>

      <Snackbar
        open={toast.open}
        autoHideDuration={3200}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          elevation={0}
          severity={toast.severity}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          sx={{
            borderRadius: 2.5,
            fontWeight: 700,
            fontSize: "0.82rem",
            bgcolor: toast.severity === "success" ? BRAND.navy : "#8B1E2D",
            color: "#fff",
            "& .MuiAlert-icon": { color: BRAND.gold },
          }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
