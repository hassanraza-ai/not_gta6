# Raahi

A single-player 3D browser game set in a fictional, compact version of Khyber Pakhtunkhwa. Walk through Qissa Khwani, drive a decorated rickshaw under Bab-e-Khyber, or follow the river into the countryside. The map combines places inspired by Peshawar, Charsadda, Tangi, Mardan and Swabi.

## Play

Open the standalone HTML build in a browser with WebGL 2 and hardware acceleration. The file includes the game, artwork, fonts and audio generation. It runs offline. Use a static web server for devices that open downloaded HTML in a document viewer.

Choose an outfit in **Wardrobe** and select **Start journey**. Explore freely or take the first delivery. Press **F** to collect kahwa leaves, **E** to enter the rickshaw and **W** to head north. Cross the bridge and brake in the gold circle at Charsadda. Press **F** to collect Rs 350. Six deliveries form a repeating circuit. The game saves completed deliveries, rupees and outfit selection in browser storage when available.

| Action | Keyboard and mouse |
| --- | --- |
| Walk, steer, accelerate, reverse | WASD or arrow keys |
| Look around | Drag the view |
| Sprint | Shift |
| Enter or exit a parked vehicle | E |
| Collect or deliver while stopped | F |
| Brake or sound the horn | Space or H |
| Open map and set a waypoint | M, then click a location |
| Pause, change outfit or return to the bazaar | Esc or P |

On touchscreens, steer with the left stick, drag the scene to look around and use the action buttons on the right. Tap the mini-map to plan a route. Landscape orientation gives a wider view.

## Build and share

With Node.js 22 or newer and npm installed, run these commands from the repository root.

```sh
npm ci
npm run build
```

Send **dist/index.html** to players as a single file or serve the contents of **dist** on a static host. For development, run `npm run dev` and visit [localhost](http://127.0.0.1:5173/). Reload the page to rebuild after edits.

The game uses Three.js, DM Sans and Barlow Condensed. The build embeds their license notices. The cover and environment textures were created with image generation. The 3D geometry, movement, traffic and sound are generated in JavaScript.
