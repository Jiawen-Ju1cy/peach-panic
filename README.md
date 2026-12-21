# Peach Panic!

[Play in your browser](https://jiawen-ju1cy.github.io/peach-panic/) · [Portfolio](https://jiawen-ju1cy.github.io/#projects)

![Peach Panic! gameplay](preview.png)

Cross seven districts, take down four bosses, and reach the green exit on the Summit. The route spans about 78 screens with 11 flags, four climbing towers and eight peach launches.

Open `index.html` in a browser. No server or downloads required.

## Boss entrances

The first time you reach each arena, a close-up leads into a looping demonstration. Time and combat are frozen. Press Enter to fight. Once dismissed, each intro stays dismissed in this browser, including on retries.

Press B in play to open the guide. Pick I–IV or use the left and right arrows. Click an instruction or press its number (1–4 for I and II, 1–5 for III and IV) to replay that move, Space to pause the example and Esc to return. With reduced motion enabled, the guide starts paused.

Against Riposte, a violet ring blocks sword attacks. Face an incoming red pit and tap J to send it back in cyan. Cyan pits are safe. If the ring catches one, parry the violet counter with J. Land that second return to shatter the ring and stun Riposte for 1.35 seconds.

## Difficulty

Use the mode button beside Map. Normal and Hardcore track separate best times and distances. One hit kills you in either mode.

- **Normal** starts by default. Flags save automatically. Death or R returns you to the latest flag with the timer still counting failed attempts. Cleared sections stay cleared. The current section resets.
- **Hardcore** sends you back to the Pier with a fresh timer. Death resets the run. Pressing R returns to the last flag as unranked practice. Leaving this mode ends the attempt.
- Normal progress survives a switch to Hardcore. To start over, choose Map, then Restart run and confirm. Finishing a Normal run clears its checkpoint.
- Keep using the same browser and file location to resume. Saves use local browser storage. Private windows or blocked storage can limit saves to the current session.


## Peach jumps

The contact point sets your launch angle. A peach hitting you on level ground sends you sliding horizontally. A landing dead center on its back sends you straight up. Hit the upper right or upper left of the peach to launch diagonally toward that side. Your facing direction, incoming speed and movement keys do not set the launch vector.

1. Hold D and Space to clear the first peach. Stop over the white notch on the cyan strip and release both keys. Listen for a short warning note followed by a higher jump note.
2. Wait for the peach to approach from the left. When the arrows turn gold and **JUMP NOW!** appears, hold Space without moving.
3. The peach slows beneath you. Land on the upper right of the peach to reach the high ledge. Follow the dotted arc by leaving A and D alone.

Steer with A / D or the arrow keys as soon as you bounce, even on a sideways hit. Press forward to extend the jump. Tap the opposite direction to slow down, or hold it to turn around. Releasing the key keeps the speed you have left from the launch and lets extra steering speed fade. Steering never changes your jump height. Press K or Shift to cancel the bounce with a horizontal dash in the direction you hold or face.

Six marked runways lead to eight launches. In Antennas and Summit, the second peach patrols an open gap. It moves farther and faster at the Summit. Steer with A / D during the first launch, or dash with K or Shift to intercept the right half of the moving peach. There is no platform underneath. In Crossroads, lure the second peach on a higher runway. Lure each marked peach toward the edge. If you knock one out, a replacement arrives in about 1.65 seconds.

## Controls

The knight drags a greatsword and plants the tip automatically when jumping. Tap for a low vault or hold for height. On the ground, the trailing blade pushes peaches away without dealing damage. Stand still on the cyan arrows to raise the sword and lure a peach in. Only an active swing can parry a pit.

| Action | Keys |
| --- | --- |
| Move | A / D or left / right |
| Jump | Space, W or Up. Hold for height. |
| Slash or parry | J. Face a peach pit and swing just before impact. |
| Dash | K or Shift. Recharges on landing. Each bounce also refreshes your dash. |
| Pause | Esc or P |
| City map | Tab |
| Retry | R returns to the latest flag. In Hardcore this switches to practice. |
| Background music | N or the music note button |
| Sound effects / Fullscreen | M / F |

## Learn a route

- Press **V** after a death, or choose **Review last KO** in the pause menu. The last 2.4 seconds play at half speed. Press Space to pause, A / D or the arrow keys to step through the 30 Hz samples, or drag the slider. V or Esc returns to the game. The clip stays in memory and never rewinds the live run.
- A small chevron warns you when a shot approaches from behind during a duel. The knight's visor dims when the air dash is spent. After the dash ends, an aerial parry restores a single dash. Pressing dash up to 75 ms before a landing or spring contact queues it for the next charge. You cannot stack charges.
- A white line counts down on crumbling ledges. Pink marks on the route bar indicate arenas. The boss meter has a midpoint notch and turns red in phase two.
- At a checkpoint, compare your split to your personal best. Tab also shows the active split. Press **G** or use the map to toggle the cyan PB ghost. It fades near you and cannot interact with enemies. It is hidden during half-HP practice.
- Recording a new or tied best saves position samples for that segment locally, separately for Normal and Hardcore. No ghost is available for an older record without a path, a segment over five minutes, or when browser storage is blocked. Ghosts and KO clips stay off the leaderboard. Practice never overwrites a personal best.

## Time trials and the feast

Press **L** or the trophy for the leaderboard. The first tab keeps the fastest full run per player, Best splits shows the quickest run between each pair of flags including flag 11 to EXIT, and All finishes lists every clear. The two difficulties are ranked separately. The clock stops at EXIT. The seven-second feast leads into the credits and special thanks, then the leaderboard opens. Choose **Back** to see your run summary or **Replay ending** to watch again. Press Esc or Enter to skip the feast, then again to skip the credits. Practice runs and replays return directly to the summary.

The full timer includes failed attempts. A split measures the successful attempt since the last flag or respawn. Saved games keep the full clock. Using flight or a Hardcore rewind makes subsequent times ineligible. Timing uses the fixed 120 Hz game clock, excluding menus.

On the official site, use the trophy before playing to change your generated nickname or turn off sharing. Shared results contain a random player ID, nickname, mode, segment number, ticks and death count. A name change starts a new identity for future scores. Clearing site data also resets this identity. Downloads keep scores on the device. When sharing is enabled, eligible results upload automatically. Use **Upload** to publish missing times saved for your current nickname and difficulty. **Refresh** retries pending scores. Practice stays unranked. The site retries queued results when back online or when the board opens. This casual leaderboard uses client times with range checks, not verified replays.

## Slow bagpipe arrangements

Click inside the game or use a gameplay key to start audio. The music and effects switches are independent and saved locally. Opening a menu or leaving the window fades the music out. Resuming continues from the same place. Death briefly lowers the volume.

- **Sunset** · 76 BPM · The 48-bar city theme pairs a D drone with harp, bowed strings and a soft frame drum.
- **Overdrive** · 90 BPM · A 16-bar boss loop with a B drone and a steadier drum pulse. Returning to the city resumes the main theme.

The original melodies, synthesized bagpipes and backing instruments live in `music.js`. The game needs no audio files. Run `node soundtrack.js PeachPanic.wav` to export a stereo listening copy with both themes in order. The export adds fades, while the in-game loops use the complete bars.

## Combat and platforms

There is no fall damage. You can drop to any lower platform, even from the top of a tower. The fall boundary is fixed at 180 pixels below the lowest platform in the entire map, including moving platforms at the bottom of their travel. Spikes, saws and enemy shots are still lethal.

- Watch the peach puff up as it aims. Its cheeks deflate and its leaves flick back when it spits a pit. A stomp compresses the fruit and launches you immediately. Winged peaches can move over open gaps.
- Once you start moving or acting, peaches keep firing at close range even if you stand still. A peach can chase you while aiming. Bouncing or taking a nonlethal sword hit does not reset its firing cycle. Watch for double shots, fast shots and spreads.
- Small peaches have two hit points. A sword strike and a returned pit each deal one damage. Wait for the flashing to stop before swinging again.
- Press J to send a pit flying away from your chest. A high contact sends it upward and a low contact sends it downward. The first peach it hits takes the damage, even if it fired the shot.
- At a red gate, face right and parry two pits at chest height. The lights above the gate show how many hits remain.
- **I · Drumroll (18 HP)** plays a two-shot rhythm and leaps into a ground slam. Jump or dash at impact, even on the ledges. A missed beat launches you inward with a 0.66 s stun. Jump clear of the marked aftershock when the stars fade. Listen for a possible second slam below half health.
- **II · Undertow (28 HP)** fires a fan, sends waves across both levels, then surfs away. Cyan arrows show the current. Each ledge gets one pass. At half health only the gold-marked floor wave returns. It pauses harmlessly at the nearer wall for 0.35 seconds and comes back at 58% speed. Jump onto a cleared ledge and parry the fan. The next tide warning waits until the arena is clear of waves. The pirate brakes near you. Strike after he lands.
- **III · Riposte (36 HP)** alternates a mirror stance with a four-shot burst and a low lunge. A violet ring blocks the sword and catches a returned pit. Parry the violet counter again to stagger the duelist for 1.35 s. Jump or dash past the red lane. Step sideways when two pink slashes cross at your last position. At half health the duelist is more likely to chain both cuts in either order.
- **IV · Sun King (48 HP)** takes flight at 24 HP and becomes immune to direct sword hits. Face him to parry with J. Leave the gold beam before it fires. Sunfall also destroys sprouts and small peaches. Watch for a second beam after takeoff. A shot returned through his chest deals 1 damage. He crosses the arena after each pair of airborne attacks.
  He alternates five-way volleys and four-shot bursts. In flight these become seven-way volleys and five-shot bursts. Each little crowned peach has 2 HP. Two can fight alongside the boss before rage, three after. Stand on a marked sprout when it blooms to cancel the summon. Defeating the boss clears the summons and their shots.
- Ledge correction helps you land when your feet fall up to 6 pixels short or up to 5 pixels low at the edge. It works on jumps, bounces and dashes. Walk off an edge normally to drop.
- Jump through ledges from below. Striped platforms collapse after half a second. At 44.8% in the Cannery, time the saw before crossing both striped platforms. Blue rails mark moving platforms. A dash cannot save you from spikes or saws.

## Development

Run `node playthrough.js` to replay the route. The official site reads `scores.json` for its public database address. Only public scores belong here.

- `engine.js` runs at 120 ticks per second. See `contact`, `launchVector` and `SPRING` for the bounce physics.
- `map.js` lays out the city. See `launchRun` for peach jumps and `shaft` for climbing towers.
- `art.js`, `city.js` and `skyline.js` draw the game. `play.js` handles input, audio, camera and menus.
- Run `node polish.js` to test eight boss replays at keyboard cadence, practice phases, dash recharge, buffers and ghost tracks.
- Run `node scores.js` to test timing and sync against a simulated database.
- Run `node counter.js` to test pit returns and the trailing sword.
- `duels.js` controls the four fights and `regalia.js` draws their costumes, warnings and waves. Run `node duels.test.js` to test the arena mechanics. Live retries reroll the fight. Recorded routes use seed 4317 to keep input playback reproducible. Run `node pressure.js` for extra seeds and stationary attack tests.
- Run `node summit.js` to test the last boss and practice respawns.
- Run `node vault.js` to check the sword tip on fixed and moving roofs, short and full jumps, and attack and dash cancels.
- Run `node bundle.js PeachPanic.html` to build a standalone copy. Use a new output name if the file already exists.

