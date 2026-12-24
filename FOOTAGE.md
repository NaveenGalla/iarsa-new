# Skating reel

The homepage and discipline headers use original inline SVG skate illustrations in src/components/Skate.tsx. The video archive embeds the academy’s YouTube channel. The following stock reel is retained for reference and is no longer used on these pages.

The silent edit in `public/skate.mp4` uses the following [Pexels](https://www.pexels.com/license/) sources.

| Start frame at 30 fps | Shot | Source |
| --- | --- | --- |
| 0 | Golden hour footwork | [Person Dancing in Roller Skates](https://www.pexels.com/video/person-dancing-in-roller-skates-7334707/) |
| 105 | Cone weave | [Urban Roller Skating Freestyle Slalom](https://www.pexels.com/video/urban-roller-skating-freestyle-slalom-35066915/) |
| 250 | Quad turn | [Woman Doing Roller Skates Tricks](https://www.pexels.com/video/woman-doing-roller-skates-tricks-7334736/) |
| 360 | Sunset finish | [A Woman Dancing while Wearing a Roller Skate](https://www.pexels.com/video/a-woman-dancing-while-wearing-a-roller-skate-7334791/) |

The 450-frame H.264 edit uses four-frame keyframe intervals, no B-frames and fast-start metadata for random seeking. The JPEG posters are frames from the edit. Keep chapter boundaries in Cover.tsx matched to the encoded frame numbers when replacing the reel.
