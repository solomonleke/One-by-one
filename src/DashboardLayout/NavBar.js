import { Box, Flex, HStack, Avatar, Text, Menu, MenuButton, MenuList, MenuItem, useDisclosure, Input, InputGroup, InputLeftElement, InputRightElement, VStack, Badge } from '@chakra-ui/react'
import { Tabs, TabList, TabPanels, Tab, TabPanel, TabIndicator, Image } from '@chakra-ui/react'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import Button from '../Components/Button'
import BackNotification from '../Components/BackNotification'
import { CiSearch } from 'react-icons/ci'
import { IoIosArrowDown, IoMdNotificationsOutline } from 'react-icons/io'
import { BsQuestionCircle } from "react-icons/bs";
import { MdLogout } from "react-icons/md";
import { CgMenuLeft } from "react-icons/cg";
import { IoArrowBackSharp } from "react-icons/io5";
import { FiSun, FiMoon, FiMonitor, FiArrowRight, FiX } from "react-icons/fi";
import { NavList } from './NavList';
import { useThemeMode } from '../Utils/ThemeModeContext';
import {

    GetUserProfile,
} from "../Utils/ApiCall";
import { isSponsorAdmin, logout } from '../Authentication/Index'; // Import the logout function
import {
    getLocalSponsorActivities,
    loadSponsorNotifications,
    markSponsorNotificationRead,
    markAllSponsorNotificationsRead,
    formatDateTime,
} from '../Utils/sponsorPortalService';

import SideBar from './SideBar'

import {
    Drawer,
    DrawerBody,
    DrawerFooter,
    DrawerHeader,
    DrawerOverlay,
    DrawerContent,
    DrawerCloseButton,
} from '@chakra-ui/react'

import logo from "../Asset/whiteLogo.svg"
import { useLocation, useNavigate } from 'react-router-dom';


export default function NavBar({ showSearch = true }) {


    const [userName, setUserName] = useState('');
    const [lastName, setLastName] = useState('');
    const [onlineUser, setOnlineUser] = useState({});
    const [loading, setLoading] = useState(true); // State to manage loading
    const [searchReadOnly, setSearchReadOnly] = useState(true);
    const [notifications, setNotifications] = useState([]);

    const fetchProfile = async () => {
        try {
            const data = await GetUserProfile(); // directly gets the data object
            setOnlineUser(data)
        } catch (error) {
            console.error("Failed to fetch profile", error);
        }
    };

    const fetchSponsorBellNotifications = async () => {
        if (!isSponsorAdmin()) return;
        try {
            const res = await loadSponsorNotifications(getLocalSponsorActivities());
            setNotifications(res.notifications || []);
        } catch (error) {
            console.error("Failed to load sponsor notifications", error);
        }
    };

    useEffect(() => {
        fetchProfile();
        fetchSponsorBellNotifications();
    }, []);

    const { isOpen, onOpen, onClose } = useDisclosure()

    const [OpenModal, setOpenModal] = useState(false)
    const ReadNotification = async (id) => {
        if (isSponsorAdmin()) {
            await markSponsorNotificationRead(id);
            setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, read: true } : n))
            );
            nav("/sponsor-admin/notifications");
        }
    };

    const handleMarkAllAsRead = async () => {
        if (isSponsorAdmin()) {
            await markAllSponsorNotificationsRead(notifications.map((n) => n.id));
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        }
    };

    const nav = useNavigate()
    const location = useLocation();
    const { preference, isDark, setPreference } = useThemeMode();
    const sponsorMode = isSponsorAdmin();
    const unreadNotifications = notifications.filter((n) => !n.read);
    const hasUnread = sponsorMode ? unreadNotifications.length > 0 : true;

    // Global Quick Search state
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [activeResultIndex, setActiveResultIndex] = useState(0);
    const searchInputRef = useRef(null);
    const searchBoxRef = useRef(null);

    const rawNavItems = NavList(location);

    const quickSearchItems = useMemo(() => {
        const navItems = (rawNavItems || [])
            .filter((item) => item?.display && item?.link)
            .map((item) => ({
                label: item.name,
                category: "Page",
                link: item.link,
                icon: item.icon,
                keywords: item.name.toLowerCase(),
            }));

        const sponsorActions = sponsorMode
            ? [
                {
                    label: "Create New Scholarship",
                    category: "Quick Action",
                    link: "/sponsor-admin/myscholarships?create=true",
                    keywords: "create new scholarship add fund",
                },
                {
                    label: "Discover & Add Students",
                    category: "Quick Action",
                    link: "/sponsor-admin/discoverstudents",
                    keywords: "discover students filter location aspiration",
                },
                {
                    label: "View Funding History & Receipts",
                    category: "Quick Action",
                    link: "/sponsor-admin/funding-history",
                    keywords: "funding history payment receipts transactions",
                },
            ]
            : [];

        const map = new Map();
        [...sponsorActions, ...navItems].forEach((entry) => {
            if (!map.has(entry.link)) map.set(entry.link, entry);
        });
        return Array.from(map.values());
    }, [rawNavItems, sponsorMode]);

    const filteredSearchResults = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return quickSearchItems.slice(0, 6);
        return quickSearchItems.filter(
            (item) =>
                item.label.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q) ||
                item.keywords.includes(q)
        );
    }, [quickSearchItems, searchQuery]);

    useEffect(() => {
        setActiveResultIndex(0);
    }, [searchQuery]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setSearchReadOnly(false);
                searchInputRef.current?.focus();
                setIsSearchOpen(true);
            }
        };
        const handleClickOutside = (e) => {
            if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
                setIsSearchOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleSelectSearchResult = (item) => {
        if (!item?.link) return;
        setIsSearchOpen(false);
        setSearchQuery("");
        nav(item.link);
    };

    const handleSearchKeyDown = (e) => {
        if (!isSearchOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
            setIsSearchOpen(true);
            return;
        }
        if (e.key === "Escape") {
            setIsSearchOpen(false);
            searchInputRef.current?.blur();
            return;
        }
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveResultIndex((prev) =>
                filteredSearchResults.length ? (prev + 1) % filteredSearchResults.length : 0
            );
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveResultIndex((prev) =>
                filteredSearchResults.length
                    ? (prev - 1 + filteredSearchResults.length) % filteredSearchResults.length
                    : 0
            );
        } else if (e.key === "Enter" && filteredSearchResults[activeResultIndex]) {
            e.preventDefault();
            handleSelectSearchResult(filteredSearchResults[activeResultIndex]);
        }
    };

    return (
        <Flex borderLeft={isDark ? "1px solid #263244" : "1px solid #EDEFF2"} pos="sticky" top="0" bgColor={isDark ? "#111827" : "white"} alignItems={"center"} justifyContent={"space-between"} gap={3} zIndex={"100"} px={{ base: "14px", md: "24px" }} py="14px" borderBottom={isDark ? "1px solid #263244" : "1px solid #EDEFF2"}>

            {/* Hamburger Menu — visible below xl breakpoint */}
            <Box display={["block", "block", "block", "block", "none"]} color="green" fontSize="30px" cursor="pointer" onClick={onOpen}>
                <CgMenuLeft />
            </Box>

            {
                showSearch === false && (
                    <Box w="40%" display={["none", "none", "block", "block"]} >
                        <HStack spacing="30px">
                            <Image onClick={() => nav("/")} pl="-20px" src={logo} width={"30%"} borderRight={"1px solid #EDEFF2"} pr="20px" />
                            <HStack cursor="pointer" w='80px' onClick={() => setOpenModal(true)}>
                                <IoArrowBackSharp />
                                <Text>Exit</Text>
                            </HStack>
                        </HStack>

                    </Box>
                )
            }


            <Box ref={searchBoxRef} pos="relative" visibility={showSearch ? "visible" : "hidden"} w={{ base: "0", md: "38%", lg: "40%" }} display={["none", "none", "block", "block"]}>
                <InputGroup size="md">
                    <InputLeftElement pointerEvents="none" color={isDark ? "#64748B" : "#98A2B3"} fontSize="18px">
                        <CiSearch />
                    </InputLeftElement>
                    <Input
                        ref={searchInputRef}
                        type="text"
                        name="global-quick-search"
                        autoComplete="off"
                        readOnly={searchReadOnly}
                        value={searchQuery}
                        onFocus={() => {
                            setSearchReadOnly(false);
                            setIsSearchOpen(true);
                        }}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setIsSearchOpen(true);
                        }}
                        onKeyDown={handleSearchKeyDown}
                        placeholder="Search pages or actions..."
                        bg={isDark ? "#16202E" : "#FFFFFF"}
                        border="1px solid"
                        borderColor={isSearchOpen ? "#39996B" : isDark ? "#263244" : "#E4E7EC"}
                        color={isDark ? "#F1F5F9" : "#101828"}
                        _placeholder={{ color: isDark ? "#64748B" : "#98A2B3", fontSize: "13px" }}
                        rounded="10px"
                        fontSize="13px"
                        pr={searchQuery ? "36px" : "68px"}
                    />
                    <InputRightElement w="auto" pr={2}>
                        {searchQuery ? (
                            <Box
                                as="button"
                                type="button"
                                aria-label="Clear search"
                                onClick={() => {
                                    setSearchQuery("");
                                    searchInputRef.current?.focus();
                                }}
                                p={1}
                                rounded="md"
                                color={isDark ? "#94A3B8" : "#667085"}
                                _hover={{ color: isDark ? "#F1F5F9" : "#101828" }}
                            >
                                <FiX size={14} />
                            </Box>
                        ) : (
                            <Badge
                                fontSize="10px"
                                fontWeight="600"
                                px={1.5}
                                py={0.5}
                                rounded="5px"
                                bg={isDark ? "#1E293B" : "#F2F4F7"}
                                color={isDark ? "#94A3B8" : "#667085"}
                                border="1px solid"
                                borderColor={isDark ? "#334155" : "#E4E7EC"}
                                textTransform="none"
                                pointerEvents="none"
                            >
                                Ctrl+K
                            </Badge>
                        )}
                    </InputRightElement>
                </InputGroup>

                {isSearchOpen && (
                    <Box
                        pos="absolute"
                        top="calc(100% + 6px)"
                        left="0"
                        right="0"
                        bg={isDark ? "#111827" : "#FFFFFF"}
                        border="1px solid"
                        borderColor={isDark ? "#263244" : "#E4E7EC"}
                        rounded="12px"
                        boxShadow={isDark ? "0 18px 40px rgba(0, 0, 0, 0.5)" : "0 14px 32px rgba(16, 24, 40, 0.12)"}
                        zIndex="1200"
                        py={1.5}
                        maxH="280px"
                        overflowY="auto"
                    >
                        {filteredSearchResults.length === 0 ? (
                            <Text fontSize="13px" color={isDark ? "#94A3B8" : "#667085"} px={4} py={3} textAlign="center">
                                No matching pages or actions
                            </Text>
                        ) : (
                            <VStack spacing={0.5} align="stretch" px={1.5}>
                                {filteredSearchResults.map((item, idx) => {
                                    const isActive = idx === activeResultIndex;
                                    return (
                                        <Flex
                                            key={item.link}
                                            as="button"
                                            type="button"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                handleSelectSearchResult(item);
                                            }}
                                            onMouseEnter={() => setActiveResultIndex(idx)}
                                            align="center"
                                            justify="space-between"
                                            px={3}
                                            py={2}
                                            rounded="8px"
                                            textAlign="left"
                                            bg={
                                                isActive
                                                    ? isDark
                                                        ? "rgba(57, 153, 107, 0.18)"
                                                        : "#ECFDF3"
                                                    : "transparent"
                                            }
                                            color={
                                                isActive
                                                    ? isDark
                                                        ? "#34D399"
                                                        : "#027A48"
                                                    : isDark
                                                    ? "#E2E8F0"
                                                    : "#101828"
                                            }
                                            transition="background 120ms ease"
                                        >
                                            <HStack spacing={2.5} minW={0}>
                                                {item.icon && (
                                                    <Box fontSize="15px" flexShrink={0}>
                                                        {item.icon}
                                                    </Box>
                                                )}
                                                <Text fontSize="13px" fontWeight="500" textTransform="capitalize" noOfLines={1}>
                                                    {item.label}
                                                </Text>
                                            </HStack>
                                            <HStack spacing={2} flexShrink={0}>
                                                <Badge
                                                    fontSize="10px"
                                                    px={2}
                                                    py={0.5}
                                                    rounded="full"
                                                    textTransform="none"
                                                    bg={isDark ? "#1E293B" : "#F2F4F7"}
                                                    color={isDark ? "#94A3B8" : "#667085"}
                                                >
                                                    {item.category}
                                                </Badge>
                                                <FiArrowRight size={13} />
                                            </HStack>
                                        </Flex>
                                    );
                                })}
                            </VStack>
                        )}
                    </Box>
                )}
            </Box>
            <Flex justifyContent="flex-end" alignItems="center" flexShrink={0} cursor={"pointer"}>

                <HStack spacing={{ base: 2, md: 3 }}>
                    {/* Light / Dark / System Theme Pill Switcher */}
                    <HStack
                        spacing={0.5}
                        p="3px"
                        rounded="full"
                        bg={isDark ? "#1E293B" : "#F1F5F9"}
                        border="1px solid"
                        borderColor={isDark ? "#334155" : "#E2E8F0"}
                        role="group"
                        aria-label="Theme mode switcher"
                    >
                        {[
                            { id: "light", label: "Light", icon: FiSun },
                            { id: "dark", label: "Dark", icon: FiMoon },
                            { id: "system", label: "System", icon: FiMonitor },
                        ].map((mode) => {
                            const IconComp = mode.icon;
                            const isSelected = preference === mode.id;
                            return (
                                <Flex
                                    key={mode.id}
                                    as="button"
                                    type="button"
                                    onClick={() => setPreference(mode.id)}
                                    align="center"
                                    gap={1.5}
                                    px={{ base: 2, lg: 3 }}
                                    py={1.5}
                                    rounded="full"
                                    fontSize="12px"
                                    fontWeight={isSelected ? "600" : "500"}
                                    bg={isSelected ? "#39996B" : "transparent"}
                                    color={
                                        isSelected
                                            ? "#FFFFFF"
                                            : isDark
                                            ? "#94A3B8"
                                            : "#475569"
                                    }
                                    boxShadow={isSelected ? "0 2px 6px rgba(57, 153, 107, 0.28)" : "none"}
                                    _hover={{
                                        color: isSelected
                                            ? "#FFFFFF"
                                            : isDark
                                            ? "#F1F5F9"
                                            : "#101828",
                                    }}
                                    transition="all 150ms ease"
                                    aria-pressed={isSelected}
                                    title={`${mode.label} theme`}
                                >
                                    <IconComp size={13} />
                                    <Text display={{ base: "none", lg: "inline" }}>
                                        {mode.label}
                                    </Text>
                                </Flex>
                            );
                        })}
                    </HStack>

                    <Menu isLazy aria-expanded={true}>
                        <MenuButton as={Box}>
                            <Box color={isDark ? "#CBD5E1" : "#46455F"} fontSize={"24px"} pos={"relative"} pr={"9px"} borderRight={isDark ? "1px solid #334155" : "1px solid #D0D0D0"}>
                                {hasUnread && (
                                    <Box h="6px" w="6px" rounded={"100%"} pos={"absolute"} top={"2px"} right={"9px"} bg="#FC0202"></Box>
                                )}
                                <IoMdNotificationsOutline />
                            </Box>
                        </MenuButton>
                        <MenuList minWidth={{ base: '290px', sm: '360px', md: '391px' }} maxW="92vw">
                            <Box pos='relative'>
                                <Tabs>
                                    <TabList color="#101828" pb="10px">
                                        <Tab _selected={{ color: "green" }}>All</Tab>
                                        <Tab _selected={{ color: "green" }}>Unread</Tab>

                                    </TabList>
                                    <TabIndicator mt='-1.5px' height='2px' bg='green' borderRadius='1px' />
                                    <TabPanels maxH="300px" overflowY="auto">
                                        <TabPanel>
                                            {sponsorMode ? (
                                                notifications.length === 0 ? (
                                                    <Text fontSize="13px" color="#6B7280" py={4} textAlign="center">
                                                        No notifications yet.
                                                    </Text>
                                                ) : (
                                                    notifications.slice(0, 5).map((item) => (
                                                        <HStack key={item.id} borderBottom="1px solid #EDEFF2" pb="12px" pt="10px" cursor="pointer" onClick={() => ReadNotification(item.id)}>
                                                            <Box h="6px" w="6px" flexShrink={0} bg={item.read ? "#ADB4BF" : "#39996B"} rounded={"100%"}></Box>
                                                            <Box>
                                                                <Text fontSize={"13px"} fontWeight={item.read ? "400" : "600"} color={"#374151"}>{item.message}</Text>
                                                                <Text fontSize={"11px"} fontWeight="400" color={"#ADB4BF"}>{formatDateTime(item.createdAt)}</Text>
                                                            </Box>
                                                        </HStack>
                                                    ))
                                                )
                                            ) : (
                                                <>
                                                    <HStack borderBottom="1px solid #EDEFF2" pb="17px" pt="10px">
                                                        <Box h="6px" w="6px" bg="#ADB4BF" rounded={"100%"}></Box>
                                                        <Box>
                                                            <Text fontSize={"13px"} fontWeight={"400"} color={"#6B7280"}>Phillip Amakari’s student's profile has been updated.</Text>
                                                            <Text fontSize={"12px"} fontWeight="400" color={"#ADB4BF"}>3s ago </Text>
                                                        </Box>
                                                    </HStack>
                                                    {
                                                        [1, 2, 3].map((item, idx) => (
                                                            <HStack key={idx} borderBottom="1px solid #EDEFF2" pb="17px" pt="10px">
                                                                <Box h="6px" w="6px" bg="green" rounded={"100%"}></Box>
                                                                <Box>
                                                                    <Text fontSize={"13px"} fontWeight={"400"} color={"#6B7280"}>Phillip Amakari’s student's profile has been updated.</Text>
                                                                    <Text fontSize={"12px"} fontWeight="400" color={"#ADB4BF"}>3s ago </Text>
                                                                </Box>
                                                            </HStack>
                                                        ))
                                                    }
                                                </>
                                            )}
                                        </TabPanel>
                                        <TabPanel>
                                            {sponsorMode ? (
                                                unreadNotifications.length === 0 ? (
                                                    <Text fontSize="13px" color="#6B7280" py={4} textAlign="center">
                                                        You're all caught up.
                                                    </Text>
                                                ) : (
                                                    unreadNotifications.slice(0, 5).map((item) => (
                                                        <HStack key={item.id} borderBottom="1px solid #EDEFF2" pb="12px" pt="10px" cursor="pointer" onClick={() => ReadNotification(item.id)}>
                                                            <Box h="6px" w="6px" flexShrink={0} bg="#39996B" rounded={"100%"}></Box>
                                                            <Box>
                                                                <Text fontSize={"13px"} fontWeight={"600"} color={"#374151"}>{item.message}</Text>
                                                                <Text fontSize={"11px"} fontWeight="400" color={"#ADB4BF"}>{formatDateTime(item.createdAt)}</Text>
                                                            </Box>
                                                        </HStack>
                                                    ))
                                                )
                                            ) : (
                                                [1, 2, 3, 4, 5].map((item, index) => (
                                                    <HStack key={index} borderBottom="1px solid #EDEFF2" pb="17px" pt="10px" onClick={() => ReadNotification(index)}>
                                                        <Box h="6px" w="6px" bg="green" rounded={"100%"}></Box>
                                                        <Box>
                                                            <Text fontSize={"13px"} fontWeight={"400"} color={"#6B7280"}>Phillip Amakari’s student's profile has been updated.</Text>
                                                            <Text fontSize={"12px"} fontWeight="400" color={"#ADB4BF"}>3s ago </Text>
                                                        </Box>
                                                    </HStack>
                                                ))
                                            )}
                                        </TabPanel>

                                    </TabPanels>
                                </Tabs>
                                <Box pos="absolute" top="0" right="4">
                                    <Button background="transparent" border="1px solid #39996B" hColor="#fff" color="#39996B" size="sm" w="136px" px="12px" py="6px" onClick={handleMarkAllAsRead}>Mark All As Read</Button>
                                </Box>
                            </Box>


                        </MenuList>
                    </Menu>


                    <Box>
                        <Menu isLazy>
                            <MenuButton as={Box}>

                                <HStack cursor={"pointer"}>
                                    <Avatar name={`${onlineUser.first_name} ${onlineUser.last_name}`} size="sm" src={`${onlineUser.picture}`} />
                                    <Text textTransform="capitalize" color={isDark ? "#F1F5F9" : "#2E2E2E"} fontWeight={"500"} fontSize={"14px"} display={{ base: "none", sm: "block" }}>{onlineUser.first_name} {onlineUser.last_name}</Text>
                                    <IoIosArrowDown size={"18px"} color={isDark ? "#CBD5E1" : "#000000"} />

                                </HStack>
                            </MenuButton>
                            <MenuList minWidth='232px'>
                                {/* MenuItems are not rendered unless Menu is open */}
                                <MenuItem textTransform="capitalize" fontWeight={"400"} color='#586375' _hover={{ color: "green", fontWeight: "600", bg: "#E8FFF4" }}>
                                    <HStack fontSize="14px"  >
                                        <BsQuestionCircle fontWeight={"900"} />
                                        <Text>help center</Text>
                                    </HStack>
                                </MenuItem>
                                <MenuItem textTransform="capitalize" fontWeight={"400"} color='#586375' _hover={{ color: "green", fontWeight: "600", bg: "#E8FFF4" }} onClick={() => {
                                    logout(); // Call the logout function
                                    nav("/sign-in")
                                }}>
                                    <HStack fontSize="14px">
                                        <MdLogout />
                                        <Text>log out</Text>
                                    </HStack>
                                </MenuItem>

                            </MenuList>
                        </Menu>
                    </Box>
                </HStack>
                <Drawer
                    isOpen={isOpen}
                    zIndex={"100px"}
                    placement='left'
                    onClose={onClose}

                >
                    <DrawerOverlay />
                    <DrawerContent>
                        <DrawerCloseButton />


                        <DrawerBody>
                            <SideBar borderRight="none" h="auto" onItemClick={onClose} />
                        </DrawerBody>
                        {/* 
          <DrawerFooter>
           
          </DrawerFooter> */}
                    </DrawerContent>
                </Drawer>
            </Flex>



            <BackNotification isOpen={OpenModal} onClose={() => setOpenModal(false)} />
        </Flex>
    )
}
