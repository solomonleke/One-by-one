import { Box, Flex } from "@chakra-ui/react";
import NavBar from "./NavBar";
import SideBar from "./SideBar";
import { useThemeMode } from "../Utils/ThemeModeContext";

export default function MainLayout({
  children,
  bgColor = "gray.gray500",
  color = "black",
  showSearch = true,
  showNav = true,
  borderRight = "1px solid #EDEFF2",
  active = false,
  userName,
  userImage,
}) {
  const { isDark } = useThemeMode();
  const effectiveBg = isDark ? "#0B1117" : bgColor;
  const effectiveColor = isDark ? "#F1F5F9" : color;
  const effectiveBorder = isDark ? "1px solid #263244" : borderRight;
  const effectiveSurface = isDark ? "#111827" : "white";

  return (
    <Box
      data-ob-shell={isDark ? "dark" : "light"}
      bgColor={effectiveBg}
      minH="100vh"
      color={effectiveColor}
      overflowX="hidden"
    >
      <Flex
        pos="relative"
        direction={["column", "column", "column", "column", "row"]}
        justifyContent="space-between"
        alignItems="flex-start"
        w="100%"
      >
        {/* Sidebar — hidden on mobile, visible on desktop */}
        <Box
          zIndex="10"
          display={["none", "none", "none", "none", "block"]}
          w="20%"
          pos="fixed"
          height="100vh"
          borderRight={effectiveBorder}
          bg={effectiveSurface}
          boxShadow="md"
        >
          <SideBar active={active} showNav={showNav} />
        </Box>

        {/* Main Content */}
        <Box
          width={["100%", "100%", "100%", "100%", "80%"]}
          ml={["0", "0", "0", "0", "20%"]}
          minH="100vh"
          bg={effectiveBg}
          transition="all 0.3s ease-in-out"
        >
          {/* NavBar */}
          <Box
            position="sticky"
            top="0"
            zIndex="999"
            bg={effectiveSurface}
            boxShadow="sm"
          >
            <NavBar showSearch={showSearch} userName={userName} userImage={userImage} />
          </Box>

          {/* Page Content */}
          <Box
            py={["12px", "14px", "16px", "16.5px"]}
            px={["12px", "16px", "20px", "24px"]}
            overflowX="hidden"
          >
            {children}
          </Box>
        </Box>
      </Flex>

      
    </Box>
  );
}
