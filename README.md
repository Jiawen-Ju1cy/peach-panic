# Peach Panic!

[Play in your browser](https://jiawen-ju1cy.github.io/peach-panic/) · [Portfolio](https://jiawen-ju1cy.github.io/#projects)

![Peach Panic! gameplay](preview.png)

Cross seven districts, take down four bosses, and reach the green exit on the Summit. The route spans about 78 screens with 11 flags, four climbing towers and eight peach launches.

Open `index.html` in a browser. No server or downloads required.

## Difficulty

Use the mode button beside Map. Normal and Hardcore track separate best times and distances. One hit kills you in either mode.

- **Normal** starts by default. Flags save automatically. Death or R returns you to the latest flag with the timer still counting failed attempts. Cleared sections stay cleared. The current section resets.
- **Hardcore** sends you back to the Pier with a fresh timer. Death resets the run. Pressing R returns to the last flag as unranked practice. Leaving this mode ends the attempt.
- Normal progress survives a switch to Hardcore. To start over, choose Map, then Restart run and confirm. Finishing a Normal run clears its checkpoint.
- Keep using the same browser and file location to resume. Saves use local browser storage. Private windows or blocked storage can limit saves to the current session. Practice runs with flight cannot set records or save new flags.

## Peach jumps

The contact point sets your launch angle. A peach hitting you on level ground sends you sliding horizontally. A landing dead center on its back sends you straight up. Hit the upper right or upper left of the peach to launch diagonally toward that side. Your facing direction, incoming speed and movement keys do not set the launch vector.

1. Hold D and Space to clear the first peach. Run onto the cyan arrows and release both keys.
2. Wait for the peach to approach from the left. When the arrows turn gold and **JUMP NOW!** appears, hold Space without moving.
3. The peach slows beneath you. Land on the upper right of the peach to reach the high ledge. Follow the dotted arc by leaving A and D alone.

Steer with A / D or the arrow keys as soon as you bounce, even on a sideways hit. Press forward to extend the jump. Tap the opposite direction to slow down, or hold it to turn around. Releasing the key keeps the speed you have left from the launch and lets extra steering speed fade. Steering never changes your jump height. Press K or Shift to cancel the bounce with a horizontal dash in the direction you hold or face.

Six marked runways lead to eight launches. In Antennas and Summit, the second peach patrols an open gap. It moves farther and faster at the Summit. Steer with A / D during the first launch, or dash with K or Shift to intercept the right half of the moving peach. There is no platform underneath. In Crossroads, lure the second peach on a higher runway. Lure each marked peach toward the edge. If you knock one out, a replacement arrives in about 1.65 seconds.

## Controls

The knight drags a greatsword and plants the tip automatically when jumping. Tap for a low vault or hold for height. The blade only strikes or parries when you press J.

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

## Time trials and the feast

Press **L** or the trophy for the leaderboard. The first tab keeps the fastest full run per player, Best splits shows the quickest run between each pair of flags including flag 11 to EXIT, and All finishes lists every clear. The two difficulties are ranked separately. The seven-second feast begins after the clock stops. Press Esc to skip or replay it from the finish screen.

The full timer includes failed attempts. A split measures the successful attempt since the last flag or respawn. Saved games keep the full clock. Using flight or a Hardcore rewind makes subsequent times ineligible. Timing uses the fixed 120 Hz game clock, excluding menus.

On the official site, use the trophy before playing to change your generated nickname or turn off sharing. Shared results contain a random player ID, nickname, mode, segment number, ticks and death count. A name change starts a new identity for future scores. Clearing site data also resets this identity. Downloads keep scores on the device. The site retries queued results when back online or when the board opens. This casual leaderboard uses client times with range checks, not verified replays.

## Slow bagpipe arrangements

Click inside the game or use a gameplay key to start audio. The music and effects switches are independent and saved locally. Opening a menu or leaving the window fades the music out. Resuming continues from the same place. Death briefly lowers the volume.

- **Sunset** · 76 BPM · The 48-bar city theme pairs a D drone with harp, bowed strings and a soft frame drum.
- **Overdrive** · 90 BPM · A 16-bar boss loop with a B drone and a steadier drum pulse. Returning to the city resumes the main theme.

The original melodies, synthesized bagpipes and backing instruments live in `music.js`. The game needs no audio files. Run `node soundtrack.js PeachPanic.wav` to export a stereo listening copy with both themes in order. The export adds fades, while the in-game loops use the complete bars.

## Combat and platforms

There is no fall damage. You can drop to any lower platform, even from the top of a tower. The fall boundary is fixed at 180 pixels below the lowest platform in the entire map, including moving platforms at the bottom of their travel. Spikes, saws and enemy shots are still lethal.

- Watch the peach puff up as it aims. Its cheeks deflate and its leaves flick back when it spits a pit. A stomp compresses the fruit and launches you immediately. Winged peaches can move over open gaps.
- Once you start moving or acting, peaches keep firing at close range even if you stand still. A peach can chase you while aiming. Bouncing or taking a nonlethal sword hit does not reset its firing cycle. Watch for double shots, fast shots and spreads.
- Small peaches have two hit points. A sword hit deals one damage. A returned peach pit deals two. Wait for the flashing to stop before swinging again.
- At a red gate, face right and parry the guard’s peach pit with J to open the way.
- Boss I fires pairs, Boss II uses spreads, Boss III fires four shots and Boss IV alternates patterns. Bosses have 8, 11, 14 and 18 hit points respectively.
- Ledge correction helps you land when your feet fall up to 6 pixels short or up to 5 pixels low at the edge. It works on jumps, bounces and dashes. Walk off an edge normally to drop.
- Jump through ledges from below. Striped platforms collapse after half a second. At 44.8% in the Cannery, time the saw before crossing both striped platforms. Blue rails mark moving platforms. A dash cannot save you from spikes or saws.

## Development

Run `node playthrough.js` for the full route test. The official deployment reads the public Firebase URL from `scores.json`. Apply `database.rules.json` to a dedicated empty Realtime Database. Only append-only public score data belongs in this database.

- `engine.js` runs at 120 ticks per second. See `contact`, `launchVector` and `SPRING` for the bounce physics.
- `map.js` lays out the city. See `launchRun` for peach jumps and `shaft` for climbing towers.
- `art.js`, `city.js` and `skyline.js` draw the game. `play.js` handles input, audio, camera and menus.
- Run `node scores.js` to test timing and sync against a simulated database.
- Run `node vault.js` to check the sword tip on fixed and moving roofs, short and full jumps, and attack and dash cancels.
- Run `node bundle.js PeachPanic.html` to build a standalone copy. Use a new output name if the file already exists.

