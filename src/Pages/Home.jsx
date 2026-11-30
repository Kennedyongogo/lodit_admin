import { Box, Typography } from "@mui/material";
import { getPortalUser } from "../auth/portalAuth";

const BRAND = {
  navy: "#0B1F3A",
  gold: "#F15A22",
  inkMuted: "rgba(11, 31, 58, 0.72)",
};

export default function Home() {
  const user = getPortalUser();
  const firstName = String(user?.full_name || "there").trim().split(/\s+/)[0] || "there";

  return (
    <Box
      sx={{
        minHeight: "calc(100dvh - 120px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        px: 2,
        py: 6,
      }}
    >
      <Typography
        sx={{
          fontSize: "0.72rem",
          fontWeight: 800,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: BRAND.gold,
          mb: 1.25,
        }}
      >
        Admin portal
      </Typography>
      <Typography
        component="h1"
        sx={{
          fontWeight: 800,
          fontSize: { xs: "2rem", sm: "2.6rem" },
          letterSpacing: "-0.04em",
          lineHeight: 1.15,
          color: BRAND.navy,
          mb: 1.5,
        }}
      >
        Welcome, {firstName}
      </Typography>
      <Typography
        sx={{
          maxWidth: 460,
          color: BRAND.inkMuted,
          fontSize: { xs: "1rem", sm: "1.08rem" },
          lineHeight: 1.55,
          fontWeight: 500,
        }}
      >
        You&apos;re signed in to LODIT. Use Users to manage accounts, or Settings to update your profile.
      </Typography>
    </Box>
  );
}
