# 🎨 KoboFlow Logo Documentation

## Overview

The KoboFlow logo is a modern, animated SVG design that represents the core concept of streaming micropayments. The logo features a stylized "K" letter with flowing elements that symbolize continuous payment streams.

## Design Philosophy

### Concept
- **Flow**: Animated particles and curved paths represent streaming payments
- **Movement**: Continuous animations symbolize real-time, per-second transactions
- **Modern**: Clean lines and gradients create a contemporary fintech aesthetic
- **Trust**: Smooth animations and balanced composition convey reliability

### Color Palette
- **Primary Gradient**: `#00d4b8` (Electric Teal) → `#06b6d4` (Cyan)
- **Accent**: `#7c5cff` (Purple) with gradient blend
- **Background**: `#06060a` (Deep Black) for favicon

## Logo Variants

### 1. `logo.svg` (48×48px) - Primary Animated Logo
**Use Cases:**
- Main navigation header
- App branding
- High-visibility placements

**Features:**
- Full animations (particles, gradients, pulse effects)
- Glowing effects
- Draw-in animation on load
- Rotating outer ring

### 2. `logo-simple.svg` (48×48px) - Static Logo
**Use Cases:**
- Performance-critical contexts
- Print materials
- Static screenshots
- Email signatures

**Features:**
- No animations
- Same visual design
- Lighter file size
- Better for non-interactive contexts

### 3. `logo-large.svg` (120×120px) - Hero Logo
**Use Cases:**
- Landing page hero sections
- Marketing materials
- App splash screens
- Social media headers

**Features:**
- Enhanced animations
- More flowing particles
- Stronger glow effects
- Multiple rotating rings
- Larger stroke width

### 4. `favicon.svg` (32×32px) - Browser Tab Icon
**Use Cases:**
- Browser favicon
- PWA icons
- Small UI elements
- App store icons (with export)

**Features:**
- Optimized for small sizes
- Rounded corners background
- Simplified details
- Clear at 16px

## Animation Details

### Primary Animations
1. **Draw-in Effect** (2s, runs once on load)
   - K letter strokes animate from 0 to full length
   - Creates engaging entrance

2. **Gradient Pulse** (3s, infinite loop)
   - Colors subtly shift between teal shades
   - Adds life without distraction

3. **Flowing Particles** (2-3.5s, infinite loops)
   - Dots travel along K strokes
   - Represent streaming payments
   - Fade in/out for smoothness

4. **Accent Glow** (1.5s, infinite loop)
   - Endpoint circles pulse
   - Alternating rhythm for interest

5. **Ring Rotation** (20s, infinite loop)
   - Subtle outer ring spins slowly
   - Adds depth and motion

## Technical Specifications

### File Formats
- **SVG**: All logos are vector-based SVG
- **Scalable**: Can be used at any size
- **Inline-ready**: Can be embedded directly in HTML/React

### Performance
- **File Sizes**:
  - `logo.svg`: ~4KB
  - `logo-simple.svg`: ~2KB
  - `logo-large.svg`: ~6KB
  - `favicon.svg`: ~1.5KB

### Accessibility
- All logos include `alt` text support
- High contrast meets WCAG AA standards
- Animations respect `prefers-reduced-motion` (should be added)

## Usage Guidelines

### DO ✅
- Use the animated version for interactive experiences
- Use the simple version for performance-critical contexts
- Maintain aspect ratio when scaling
- Use on dark backgrounds (designed for dark mode)
- Provide alt text: "KoboFlow Logo"

### DON'T ❌
- Don't distort or skew the logo
- Don't change the gradient colors
- Don't remove the flowing particles
- Don't use on light backgrounds without adjustment
- Don't add drop shadows or external effects

## Integration Examples

### React/Next.js
```tsx
import Image from 'next/image'

// Primary animated logo
<Image 
  src="/logo.svg" 
  alt="KoboFlow Logo" 
  width={40} 
  height={40}
  priority
/>

// Large hero logo
<Image 
  src="/logo-large.svg" 
  alt="KoboFlow" 
  width={120} 
  height={120}
/>
```

### HTML
```html
<!-- Primary logo -->
<img src="/logo.svg" alt="KoboFlow Logo" width="40" height="40">

<!-- Favicon -->
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
```

### CSS Background
```css
.logo {
  background-image: url('/logo.svg');
  background-size: contain;
  background-repeat: no-repeat;
  width: 40px;
  height: 40px;
}
```

## Future Enhancements

### Potential Additions
- [ ] Prefers-reduced-motion support
- [ ] Dark/light mode variants
- [ ] PNG exports for legacy support
- [ ] ICO format for older browsers
- [ ] Apple Touch Icon (180×180px)
- [ ] Android Adaptive Icon
- [ ] OG Image variant (1200×630px)

### Animation Variants
- [ ] Hover state animation
- [ ] Click/active state
- [ ] Loading spinner variant
- [ ] Success/error states

## Brand Assets Package

For a complete brand package, include:
1. ✅ Logo variants (all sizes)
2. ⬜ Typography guidelines
3. ⬜ Color palette swatches
4. ⬜ Icon set
5. ⬜ Usage examples
6. ⬜ Marketing templates

## Export Settings

### For PNG Exports (if needed)
- **16×16px**: Favicon
- **32×32px**: Small icons
- **48×48px**: Standard usage
- **128×128px**: Large icons
- **512×512px**: App store/PWA

### For Print
- Convert to CMYK
- Use `logo-simple.svg` as base
- Export at 300 DPI minimum
- Maintain vector when possible

## Credits

**Designed for**: KoboFlow Micropayments Platform  
**Design System**: Following VISUAL-GUIDE.md specifications  
**Primary Colors**: Electric Teal (#00d4b8) to Cyan (#06b6d4)  
**Created**: October 2025  
**Format**: SVG with CSS animations  

---

**Questions or need custom variants?**  
Refer to the design system in `/VISUAL-GUIDE.md` or contact the design team.



