import { Box, HStack, Image, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import logo from "../Asset/whiteLogo.svg"
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { NavList } from './NavList';
import { useThemeMode } from '../Utils/ThemeModeContext';
export default function SideBar({borderRight="1px solid #EDEFF2", h="100%", showNav = true,  active = false, onItemClick}) {
    const location = useLocation();
    const { isDark } = useThemeMode();

    // console.log("location", location)

    const navigate = useNavigate();


    return (
        <Box pb="10px" h={h} overflowY={"auto"} bgColor={isDark ? "#111827" : "white"} borderRight={isDark ? "1px solid #263244" : borderRight} cursor="pointer">

            <Image px="18.5px" py='20px' src={logo} width={"60%"} onClick={()=>navigate("/")}/>

            <Box h="1px" bg={isDark ? "#263244" : "#EDEFF2"} />
            <Stack spacing={"10px"} mt="24px" px="14px"  visibility={showNav? "visible": "hidden"}>

                {
                    NavList(location)?.filter(item => item.display === true)
                        .map((item, i) => (
                            <Link to={item.link} key={i} onClick={() => onItemClick && onItemClick()}>
                                <HStack bgColor={item.active || active ? (isDark ? "rgba(57, 153, 107, 0.16)" : "greenn.greenn100") : "transparent"} padding={"10px 12px"} rounded="8px" fontFamily="body" fontSize={"14px"} transition="0.2s ease" fontWeight={item.active || active ? "600" : "400"} color={item.active || active ? (isDark ? "#34D399" : "greenn.greenn500") : (isDark ? "#94A3B8" : "#586375")} _hover={{ bgColor: isDark ? "rgba(57, 153, 107, 0.16)" : "greenn.greenn100", fontWeight: "600", color: isDark ? "#34D399" : "greenn.greenn500" }} cursor="pointer">
                                    <Box fontSize={"19px"} pos="relative" top="-1px" flexShrink={0}>{item.icon}</Box>
                                    <Text textTransform={"capitalize"} noOfLines={1}>{item.name}</Text>
                                </HStack>
                            </Link>
                        ))
                }

             

            </Stack>

        </Box>
    )
}
