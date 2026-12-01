---
name: L'Essence de Soin
colors:
  surface: '#f9f9fc'
  surface-dim: '#dadadc'
  surface-bright: '#f9f9fc'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3f6'
  surface-container: '#eeeef0'
  surface-container-high: '#e8e8ea'
  surface-container-highest: '#e2e2e5'
  on-surface: '#1a1c1e'
  on-surface-variant: '#434654'
  inverse-surface: '#2f3133'
  inverse-on-surface: '#f0f0f3'
  outline: '#737685'
  outline-variant: '#c3c6d6'
  surface-tint: '#0c56d0'
  primary: '#003d9b'
  on-primary: '#ffffff'
  primary-container: '#0052cc'
  on-primary-container: '#c4d2ff'
  inverse-primary: '#b2c5ff'
  secondary: '#006d43'
  on-secondary: '#ffffff'
  secondary-container: '#75f8b3'
  on-secondary-container: '#007147'
  tertiary: '#3f4447'
  on-tertiary: '#ffffff'
  tertiary-container: '#565b5f'
  on-tertiary-container: '#cfd3d7'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2ff'
  primary-fixed-dim: '#b2c5ff'
  on-primary-fixed: '#001848'
  on-primary-fixed-variant: '#0040a2'
  secondary-fixed: '#78fbb6'
  secondary-fixed-dim: '#59de9b'
  on-secondary-fixed: '#002111'
  on-secondary-fixed-variant: '#005232'
  tertiary-fixed: '#dfe3e7'
  tertiary-fixed-dim: '#c3c7cb'
  on-tertiary-fixed: '#171c1f'
  on-tertiary-fixed-variant: '#43474b'
  background: '#f9f9fc'
  on-background: '#1a1c1e'
  surface-variant: '#e2e2e5'
typography:
  display-lg:
    fontFamily: Outfit
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Outfit
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Outfit
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  headline-lg-mobile:
    fontFamily: Outfit
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  container-margin: 20px
  gutter: 16px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 24px
---

## Brand & Style

The design system is engineered to provide a sense of absolute reliability and clarity for the Guinean healthcare market. It adopts a **Corporate Modern** style with **Tactile** influences, ensuring that digital interactions feel as dependable as a physical clinic. 

The aesthetic is characterized by expansive whitespace, a disciplined medical palette, and high-contrast elements to ensure legibility across various mobile display qualities. By blending the precision of modern fintech with the warmth of patient-centered care, the UI facilitates trust, reduces medical anxiety, and ensures that critical health information is always at the forefront.

## Colors

The palette is anchored by **Medical Blue**, a deep, authoritative hue that signifies professional expertise. **Soft Health Green** is used strategically for positive actions, pharmacy-related flows, and wellness indicators, representing vitality and recovery.

Surfaces utilize a **Soft Blue-Tinted White** (`#F8FAFC`) to reduce eye strain compared to pure white, while maintaining a clinical, sterile feel. Functional colors (Success, Warning, Error) follow standard medical conventions but are adjusted for high visibility against the light background. All interactive elements must maintain a minimum contrast ratio of 4.5:1 to meet accessibility standards.

## Typography

This design system utilizes a dual-font approach. **Outfit** is used for headlines to provide a friendly, geometric, and modern presence that feels approachable. **Inter** is utilized for all body copy and functional labels due to its exceptional legibility at small sizes and its systematic, neutral character.

Key emphasis is placed on "Large Touch Targets" and "Readability." For the Guinean context, where French is the primary administrative language, font sizes are slightly generous to accommodate longer word lengths common in medical terminology.

## Layout & Spacing

The layout follows a **Fluid Grid** model optimized for mobile-first consumption. It utilizes a 4-column structure for mobile devices and an 8-column structure for tablets. 

A strict 4px soft-grid governs all spatial relationships. Vertical rhythm is maintained through standardized "Stack" variables. To ensure accessibility for a wide range of users, the minimum tap target for any interactive element (buttons, icons, toggles) is 48x48dp, even if the visual element appears smaller.

## Elevation & Depth

Hierarchy is established through **Tonal Layers** combined with **Ambient Shadows**. Instead of harsh black shadows, this design system uses low-opacity shadows tinted with the Primary Blue (`rgba(0, 82, 204, 0.08)`) to maintain a clean, clinical aesthetic.

- **Level 0 (Base):** The tinted background surface.
- **Level 1 (Cards):** Raised slightly with a subtle border (`1px solid #E2E8F0`) and a soft, diffused shadow to indicate interactivity.
- **Level 2 (Modals/Floating Actions):** Higher elevation with a larger shadow spread to draw immediate focus.

This "soft-depth" approach makes the UI feel tactile and easy to navigate, clearly separating background information from actionable foreground elements.

## Shapes

The shape language is defined by **Rounded (2xl)** corners. This high degree of rounding removes the "sharpness" often associated with medical environments, replacing it with a friendly and safe visual metaphor. 

All primary containers, cards, and buttons use a base radius of `16px` (rounded-lg) or `24px` (rounded-xl). Small components like tags or checkboxes use a `8px` (rounded) radius to maintain internal consistency without becoming fully circular.

## Components

### Buttons
Primary buttons are high-contrast Medical Blue with white text. They feature a generous 16px vertical padding. Secondary buttons use the Soft Health Green for pharmacy or "Success" related paths. All buttons utilize the `rounded-xl` shape.

### Cards & Surfaces
Medical provider cards use a Level 1 elevation. They must include a clear distinction between the doctor's name (Headline-SM), specialty (Label-MD), and availability (Body-MD with Green tint).

### Input Fields
Inputs use a light grey stroke (`#CBD5E1`) that thickens and changes to Medical Blue on focus. Labels remain visible above the field at all times (never hidden by placeholder text) to assist users with cognitive accessibility.

### Special Components
- **Currency Display:** All prices must be formatted in **GNF** (Guinean Franc) using bold weight to ensure financial clarity.
- **Status Chips:** Use rounded-pill shapes with low-opacity background tints (e.g., a light green background for "Confirmé").
- **Bottom Sheets:** Used extensively for selection menus (e.g., choosing a consultation time) to ensure easy thumb-reach on mobile devices.