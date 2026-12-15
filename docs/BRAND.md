# CS Brand System

**Brand name: CS.** Tagline (small, optional): COMMERCE STUDENTS. Never "ICE", never "CS Academy".

## The mark

One continuous-stroke ligature, drawn as vector paths (not typed letters):

- **C** — an open arc. Commerce opening outward; growth, opportunity.
- **S** — a folded/angular ribbon whose left vertex sits inside the C's opening. The fold echoes a finance-chart line turning upward: progress and ambition, without a literal chart icon.

Shared stroke width (11/100 grid), round caps/joins keep it friendly and legible from a 16px favicon to a hero. Two-letter recognition survives without the tagline.

## Colour

| Token | Hex | Use |
|---|---|---|
| Deep navy | `#071426` | Dark surfaces, light-version gradient start |
| Electric cyan | `#39C6F4` | Primary gradient, actions |
| Ice blue | `#A5E8FF` | Gradient mid, highlights |
| Frost white | `#F5FBFF` | Gradient end on dark, text on navy |
| Silver | `#C5D4E0` | Secondary text/metadata |

## Variants (all in `public/brand/` + `src/components/Logo.tsx`)

- `cs-mark.svg` — primary mark for dark backgrounds (cyan→ice→white)
- `cs-mark-light.svg` — navy→cyan version for light backgrounds
- `cs-app-icon.svg` — rounded-square navy app icon / favicon (`src/app/icon.svg` too)
- Mono — `LogoMark tone="mono"` uses `currentColor`
- Horizontal lockup — `Logo` component: mark + **CS** + letterspaced tagline

## Rules

- Clear space = height of the "C" stroke ×2 on all sides. Minimum size 20px digital.
- Never add snowflakes, graduation caps, book icons, currency symbols, or extra words.
- Don't recolor outside the palette, stretch, outline, or place the dark version on busy photos.
- Alt text: "CS logo".

## Typography

Type follows the Apple web guidance: the **system font stack** (SF Pro on Apple platforms, Segoe UI/Inter elsewhere — system fonts are not embedded). Scale: Large Title 34px → Title 1 28px (page titles) → Title 3 20px → Headline 17px semibold → Body/Callout 16–17px → Subhead 15px → Footnote 13px → Caption 11–12px. Buttons and titles use sentence case (interface copy); the tracked-uppercase treatment is reserved for the logo tagline only.
