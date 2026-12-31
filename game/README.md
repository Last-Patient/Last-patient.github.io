# Last Patient

Explore St. Orison Hospital in a desktop browser with WebGL 2. Open **Last Patient.html** directly, or serve the Vite build over HTTP. Choose Start Game to capture the mouse. Esc, switching windows and losing mouse capture pause the game. Choose Resume to continue, Restart for a fresh run or Main Menu to end the shift.

| Input | Action |
| --- | --- |
| W A S D | Move relative to the camera |
| Mouse | Look around |
| Hold either Shift | Run |
| F | Toggle flashlight |
| E | Take an item, enter or leave a locker, or unlock the exit |
| Esc | Pause and release the mouse |
| M | Mute or restore sound |
| V | Toggle the AI debug map |

## Creature and debug view

Start a shift. For a fast encounter hold Shift + W through reception to the center of the first cross-corridor and look right. Use F to illuminate the creature. Turn left and run around the central Records block to break sight. Release Shift and switch the light off before hiding. A witnessed locker entry leads the creature to that locker. Reading a log suspends the simulation.

Press V to toggle the live overhead map. Cyan is you, red is the creature, gold marks its current route, and the shaded fan shows its vision clipped at walls and lockers. The ring indicates close detection distance. The caption shows patrol, investigation, chase or search, the trigger and whether a locker entry was witnessed.

Capture stops the simulation and releases the mouse. Choose Retry to start a new shift. The timer, flashlight charge, pickups, inventory, logs, monster memory and debug view reset without reloading the page. The sound setting carries over, while old sounds and their timers are cleared.

## Listening for danger

Sound starts when you start a shift. Use headphones to locate the creature. Its footsteps and breathing follow its position relative to your view. Doors, walls and hiding places affect what you hear. Your heartbeat speeds up as it approaches. The low battery warning repeats while the flashlight is on below 20%. You can mute with M without changing what the creature detects.

Last Patient uses Three.js, procedural geometry, generated canvas textures and synthesized Web Audio. No assets or network access are required to play the standalone file. Flickering lamps, horror imagery and sudden capture sounds are part of the game.

## Optional shift logs

Four clipped reports tell the story of the last night shift. Look for the first next to reception on your right. Face the report and press E to read it, then E to close. The other logs are in Records, Pharmacy and Isolation. These logs are optional and separate from the three required exit keys.

## Walkthrough checks

1. Click to capture the mouse and press F. Walk under the reception sign. Aim at the St. Orison sign ahead to read three room numbers. Arrows show which way to turn around the central block.
2. Follow the numbered doors and sweep your beam across the walls beside them. A gold arrow points to a door with a remaining key. Find the amber key mounted on a wall inside and press E. The directory updates as you collect keys.
3. The flashlight lasts 110 seconds on a full charge. Take a teal power cell with E to restore up to 55 seconds. Six are available, including one near the exit. Full batteries cannot consume a pickup.
4. Approach the front of a locker and press E. Look through the vents, then press E to step out. The light switches off inside.
5. Return to the red exit behind your starting position. Press E with all three keys, wait for the doors to open and walk across the threshold. The Escaped screen shows your time, keys and logs. Choose Play Again to randomize the pickups.

## Development

Use Node.js 22.12 or newer. From the directory with package.json run the following commands.

```sh
npm ci
npm run dev
```

Run `npm test` for simulation, navigation, sound and interaction tests, including a complete escape. Run `npm run build` to generate a static site in dist and a standalone Last Patient.html in the parent directory. Use `npm run preview` to serve dist locally.

## Static deployment

Run `npm ci` and `npm run build` in the directory containing package.json. Publish the contents of dist/ with index.html at the web root and the assets folder intact. Alternatively extract Last-Patient-site.zip on any static web host. Relative URLs support subdirectories. No backend or service keys are needed. Open the site directly in a desktop browser that supports WebGL 2 and Pointer Lock. If you embed the game, the frame must allow pointer lock.

Getting caught triggers a brief close-up jump scare with a growl and an impact. Press M during play to mute all audio.

## Project layout

- src/config.js holds the camera, movement, rendering and lighting settings.
- src/level.js defines the grid, room entrances, starting point and shared walkability query.
- src/player.js handles mouse orientation and movement with circular collision and wall sliding.
- src/hospital.js and src/fixtures.js build static batches, furniture, canvas signs and nearby lights.
- src/interactables.js manages inventory, placements, sight checks and interactions. src/equipment.js renders pickups, the flashlight, clues and sliding doors. src/ui.js and hud.css present status and prompts.
- src/ward.js dresses the floor with props and paperwork. src/surfaces.js generates the wear and lighting maps. src/records.js holds the four shift logs. Only the flashlight casts dynamic shadows.
- src/monster.js owns the state machine, src/navigation.js implements grid A* and occlusion checks, src/creature.js builds and animates the model, and src/debug.js draws the diagnostic map.
- src/run.js manages each attempt. src/screens.js and menu.css control the menus. src/title.js renders the live security camera view.
- src/audio.js controls the mix, breathing and effects. src/foley.js generates footwear samples and stereo room reflections. src/score.js synthesizes an original adaptive horror score. src/atmosphere.js renders flashlight dust and subtle grain. The renderer adapts its resolution to sustained load.
- src/clinical.js builds the medical props and bed linen. src/face.js controls the facial mesh and jaw. src/capture.js animates the final lunge and camera.
- src/game.js owns input, pointer lock and the frame loop.

