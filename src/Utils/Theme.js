import { extendTheme } from '@chakra-ui/react';

const theme = extendTheme({
  fonts: {
    heading: "'Inter', sans-serif",
    body: "'Inter', sans-serif",
  },

   breakpoints : {
    sm: "30em",       // 480px — base
    smd: "40em",      // 640px — ✨ your new intermediate
    md: "48em",       // 768px
    lg: "62em",       // 992px
    xl: "80em",       // 1280px
  },

  colors: {
    blue: {
      blue500: '#211f5c',
      blue400: '#2C89BB',
      blue300: '#3A4A7E',
      blue200: '#6689BB',
      blue100: '#78AADB',
    },
    red: {
      red500: '#EE4223',
      red400: '#F05C36',
      red300: '#F06944',
      red200: '#F3937A',
      red100: '#F5BDB7',
    },
    orange: {
      orange500: '#F5862E',
      orange400: '#F79749',
      orange300: '#FBBA7F',
      orange200: '#FCC38D',
      orange100: '#FEE8C9',
    },
    gray: {
      gray500: '#FAFAFA',
      gray400: '#E3E5E8',
      gray300: '#767F8C',
      gray200: '#C0C0C1',
      gray100: '#E7E8E9',
    },
    greenn: {
      greenn500: '#34996B',
      greenn400: '#39996B',
      greenn300: '#33996B',
      greenn200: '#32996B',
      greenn100: '#E8FFF4',
    },
   
    background: '#EEF3FF',
    green: '#38890B',
    white: '#FFFFFF',
    black: '#292F33',
  },

  shadows: {
    outline: 'none',
  },

  styles: {
    global: {
      '*:focus, *:focus-visible, [data-focus]': {
        outline: 'none !important',
        boxShadow: 'none !important',
      },
      '.chakra-checkbox__control[data-focus], .chakra-radio__control[data-focus], .chakra-switch__track[data-focus]': {
        outline: 'none !important',
        boxShadow: 'none !important',
      },
    },
  },

  components: {
    Checkbox: {
      baseStyle: {
        control: {
          _focus: {
            boxShadow: 'none',
            outline: 'none',
          },
          _checked: {
            bg: '#39996B',
            borderColor: '#39996B',
            color: '#FFFFFF',
            _hover: {
              bg: '#34996B',
              borderColor: '#34996B',
            },
          },
        },
      },
    },
    Radio: {
      baseStyle: {
        control: {
          _focus: {
            boxShadow: 'none',
            outline: 'none',
          },
          _checked: {
            bg: '#39996B',
            borderColor: '#39996B',
            color: '#FFFFFF',
          },
        },
      },
    },
    Switch: {
      baseStyle: {
        track: {
          _focus: {
            boxShadow: 'none',
            outline: 'none',
          },
          _checked: {
            bg: '#39996B',
          },
        },
      },
    },
    Button: {
      baseStyle: {
        fontFamily: "'Inter', sans-serif",
        fontWeight: '600',
        letterSpacing: '-0.01em',
        borderRadius: '10px',
        transitionProperty: 'background-color, border-color, color, box-shadow, transform',
        transitionDuration: '160ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        _focus: {
          boxShadow: 'none',
          outline: 'none',
        },
        _focusVisible: {
          boxShadow: 'none',
          outline: 'none',
        },
        _active: {
          transform: 'translateY(0) scale(0.985)',
        },
        _disabled: {
          opacity: 0.55,
          cursor: 'not-allowed',
          boxShadow: 'none',
          transform: 'none',
        },
      },
      variants: {
        solid: (props) => ({
          boxShadow: '0 1px 2px rgba(16, 24, 40, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
          ...(props.colorScheme === 'green' || props.colorScheme === 'greenn'
            ? {
                bg: '#39996B',
                color: '#FFFFFF',
                _hover: {
                  bg: '#027A48',
                  boxShadow: '0 6px 14px rgba(57, 153, 107, 0.22)',
                  transform: 'translateY(-1px)',
                },
                _active: {
                  bg: '#14532D',
                  boxShadow: '0 1px 2px rgba(16, 24, 40, 0.08)',
                  transform: 'translateY(0) scale(0.985)',
                },
              }
            : {
                _hover: {
                  boxShadow: '0 4px 12px rgba(16, 24, 40, 0.10)',
                  transform: 'translateY(-1px)',
                },
              }),
        }),
        outline: {
          borderWidth: '1px',
          _hover: {
            transform: 'translateY(-1px)',
            boxShadow: '0 2px 6px rgba(16, 24, 40, 0.05)',
          },
        },
        ghost: {
          _hover: {
            transform: 'translateY(-0.5px)',
          },
        },
      },
    },
    Input: {
      baseStyle: {
        field: {
          _focus: {
            boxShadow: 'none',
            outline: 'none',
          },
        },
      },
    },
    Select: {
      baseStyle: {
        field: {
          _focus: {
            boxShadow: 'none',
            outline: 'none',
          },
        },
      },
    },
    Textarea: {
      baseStyle: {
        _focus: {
          boxShadow: 'none',
          outline: 'none',
        },
      },
    },
    Tabs: {
      baseStyle: {
        tab: {
          _focus: {
            boxShadow: 'none',
            outline: 'none',
          },
        },
      },
    },
  },

  
  initialColorMode: 'light',
  useSystemColorMode: false,
});

export default theme;