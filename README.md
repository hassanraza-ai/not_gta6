# Raahi

A single-player 3D browser game set in a fictional, compact version of Khyber Pakhtunkhwa. Walk through Qissa Khwani, drive a decorated rickshaw under Bab-e-Khyber, or follow the river into the countryside. The map combines places inspired by Peshawar, Charsadda, Tangi, Mardan and Swabi.

## Play

**[Play Raahi on GitHub Pages](https://hassanraza-ai.github.io/not_gta6/)**

Use a browser with WebGL 2 and hardware acceleration. For offline play, open the standalone HTML build. The file includes the game, artwork, fonts and audio recordings.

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

## Driving and street life

Parked vehicles appear as green dots on the map. Walk north from the starting point to find a silver sedan and a red pickup across the road. Both have right-hand-drive cabins. The sedan accelerates fastest, the pickup takes longer to stop from the same speed, and the rickshaw can make tighter turns at low speed. Leave space to brake on dirt. A delivery adds weight until you drop it off.

Drivers follow left-hand traffic routes and slow for corners, traffic and crossings. Pedestrians visit shops, pause at the kerb and look for gaps. Listen for passing engines in the bazaar, running water near the bridges and birds in the fields.

## Build and share

With Node.js 22 or newer and npm installed, run these commands from the repository root.

```sh
npm ci
node --test
npm run build
```

Send **dist/index.html** to players as a single file. For GitHub Pages, publish the contents of **dist/pages/** at the root of the `gh-pages` branch alongside `.nojekyll`. For development, run `npm run dev` and visit [localhost](http://127.0.0.1:5173/). Reload the page to rebuild after edits.

The game uses Three.js, DM Sans and Barlow Condensed. The build embeds their license notices. The cover, character textures and environment textures were created with image generation. JavaScript builds and animates the 3D models and mixes the audio using Web Audio.

## Privacy and analytics

The hosted game uses the same Google Analytics and Microsoft Clarity projects as the other sites on `hassanraza-ai.github.io`. Google Analytics reports visits under `/not_gta6/` with regional cookie defaults and advertising disabled. Clarity records masked page interactions with cookie storage disabled. Links with a query or fragment skip Clarity.

Open **Privacy & analytics** in the main or pause menu to change the shared measurement preference. Turning analytics off clears analytics cookies and leaves your game progress intact. Do Not Track and Global Privacy Control keep measurement off. Downloads, local builds, embeds and other domains run without analytics.

## Audio credits

The following CC0 recordings were trimmed, converted to MP3 and, where appropriate, looped for the game.

- The sedan uses [Racing car engine sound loops](https://opengameart.org/content/racing-car-engine-sound-loops) by domasx2.
- The ignition uses [Car engine start 01](https://opengameart.org/content/car-engine-start-01) by looneybits.
- Engine, idle, shutdown, door and horn sounds come from [Car Sound Effects Pack](https://opengameart.org/content/car-sound-effects-pack-low-quality) by GGBotNet.
- Birds come from [Park ambiences](https://opengameart.org/content/park-ambiences) by Thimras.
- The market uses [Crowd Shouting/Speaking Ambience](https://opengameart.org/content/crowd-shoutingspeaking-ambience) by StarNinjas.
