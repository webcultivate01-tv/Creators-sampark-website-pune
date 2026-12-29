# ReelConnect design system

The blue play mark and the split wordmark identify the marketplace. Use Plus Jakarta Sans for display type and Inter for UI and text. Desktop hero type tops out at 84 px. The compact layout uses a three-line heading with centered copy.

| Role | Colour |
|---|---|
| Ink and body | #102A43 and #52677D |
| Primary and action | #168BFF and #0669CC |
| Secondary and sky | #60B5FF and #A8DAFF |
| Light panel and ice | #DCEFFF and #F0F8FF |
| Page and surface | #F7FBFF and #FFFFFF |
| Divider and muted text | #DCEAF5 and #64748B |
| Success, warning, error | #16A34A, #D97706, #DC2626 |

Use 12 px action corners, 18–22 px panels and 44–52 px primary controls. Keep search on a white surface and avoid overlaying the phone on the form. The centered 1380 px container switches to a stacked hero at 740 px. Navigation and filter controls collapse at 1080 px.

The desktop phone combines a React Three Fiber rounded chassis with a CSS perspective screen, native video and independent portfolio tiles. Small screens use CSS perspective and video without loading WebGL. The gallery loads as the visitor approaches it. ScrollTrigger controls card separation, rotation and section reveals. Reduced motion disables automatic previews and CSS keyframes. Preserve native playback controls and visible keyboard focus.
