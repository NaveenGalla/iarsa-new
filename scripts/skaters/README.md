# Skater sequences

The exported site uses the WebP files in public/routines. Next builds do not run the renderer. To regenerate after editing the characters or choreography, install the project dependencies and run from iarsa-new with clang++ and a C++17 SDK available. The video pass also needs FFmpeg with libvpx-vp9.

```sh
node scripts/skaters/render.mjs artistic
node scripts/skaters/render.mjs slalom
for skater in artistic slalom; do
  node scripts/skaters/render.mjs "$skater" film
  node scripts/skaters/render.mjs "$skater" portrait
done
node scripts/skaters/poster.mjs
node scripts/skaters/compact.mjs
node scripts/skaters/phone.mjs
```

The older film player uses the transparent 768 px VP9 loops and positions each portrait from the presented video timestamp. Browsers without transparent VP9 use the WebP poses. Each 200 ms body sheet contains 12 poses at 60 fps. The compact set uses six alternate poses at 30 fps with the same neck anchors and timing. Rebuild both versions together. The browser selects head angles and expressions independently of the footwork.

## Continuous demonstrations

The homepage cards and both technique pages play continuous loops from the `scroll` asset directory. Scrolling changes speed and direction. Hovering or tapping the performer accelerates into the next trick. The renderer closes the artistic glide after one turn and the slalom course after six cones. Rebuild the body sheets and poses together after editing the choreography, then generate the poster and compact sheets.

```sh
node scripts/skaters/render.mjs artistic scroll
node scripts/skaters/render.mjs slalom scroll
node scripts/skaters/poster.mjs scroll
node scripts/skaters/compact.mjs scroll
node scripts/skaters/phone.mjs
```

Each sequence has 192 poses in 16 sheets. Compact sheets sample every second pose. The final field in each pose gives camera travel in lane coordinates. Use `cycleDistance` to join the wheel marks across laps. The face uses the shared square gaze, turn, up, down and blink sheets in the parent directory (and its lite variant). Regenerate those with the heads pass and compact.mjs without arguments if the head model changes.

Phones load the `phone` sheets: every pose at full size, compressed harder. The compact sheets serve only slow connections, data saver and very small devices.

The compact pass verifies neck alignment for both sheet sizes and writes the shared cache revision into each pose table. Run it before building the site.
