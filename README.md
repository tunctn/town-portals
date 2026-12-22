<p align="center"><img src="assets/logo.svg" width="96" alt="Town Portals logo"></p>

# Town Portals

![A player in front of the portal on Castle Square in Warsaw, on a winter evening](assets/readme.jpg)

More and more people build worlds you can walk through in a browser: a home town, a city they
love, a place that never existed. Some are a weekend sketch, some are huge. Each one is an
island.

Town Portals connects them. Put a portal in your world. A player walks up to the ring, presses
a key and arrives in a world that someone else made, and can walk back.

- A ready portal for [three.js](https://threejs.org) games, with an optional sign.
- A link format that any engine can use.
- A [list of places](#places) to link to.

To install it, paste one prompt into your coding agent. You need no server and no account. The
other game does not have to change to receive your players.

## Add a portal to your game

1. Copy the prompt below.
2. Fill in the values at the top.
3. Paste it into your coding agent, in your game's repository.

```text
Add a Town Portal to this three.js game.

My values:
- Name of my world: <NAME>
- Address of the page where the game runs: <https://...>
- Destination: Warsaw, from portals.json <or another place: NAME, URL, PICTURE>
- Place for the portal: <for example "on the main square, facing the fountain">
- More fixed destinations, each with its own portal: <none, or a list with a place for each>
- Sign next to the portal: <yes or no>

Source: https://github.com/wzs/town-portals
Before you write code, read README.md, PROTOCOL.md, src/index.js, examples/index.html and
examples/portal.config.json.

Requirements: three r170 or newer, WebGLRenderer, 1 unit = 1 metre, +Y up. The portal must
import the same copy of three as the game. Do not scale the portal group.

1. Copy the files.
   - Copy src/, portals.json, LICENSE and CREDITS.md into one folder of this project.
   - Copy assets/stone.jpg, assets/stone-data.jpg and the destination picture into a folder
     that the game serves unchanged (public/ in Vite). Pass that folder as `assets`, for
     example "/town-portals/assets/". Include the base path if the game has one.
   - `image` in portals.json is relative to the Town Portals repository. Change it to the
     path that this game serves.

2. Make one config file for all values: self { name, url }, destination { name, url, image },
   position, rotation and sign text { title, place, body: [lines], hint }. Write the sign in
   the game's languages.

3. Find out where the player came from before you create the portal. The destination cannot
   change later.
     const arrival = readArrival();
     const back = resolveArrival(arrival, portalsJson);
     const portal = createPortal({ self, destination: back ?? config.destination, board, assets, onRead });
   - If `back` is set, also replace `place` and `hint` in the sign text.
   - Pass board: false for no sign.

   - One portal is dynamic: it leads back to `back`, else to my destination. Extra fixed
     portals keep their destination (see "Fixed and dynamic portals" in PROTOCOL.md).

4. Place the portal. Set portal.group.position and portal.group.rotation.y, then add
   portal.group to the scene. The screen faces the group's +Z and the sign stands on its +X
   side. The ring is about 3.3 m high. Find flat, free ground of about 8 m by 4 m that blocks
   no path, door or NPC route.

5. Each frame, call portal.update({ camera, night }). `night` goes from 0 (day) to 1 (night).

6. Connect the controls.
   - portal.interactions(camera) returns a list, nearest first: { id, label, use }. Show the
     first label in the game's own prompt and call use() on the game's own key.
   - In a third-person game, pass { position: player.position } instead of the camera.
   - Translate the labels. For id "enter", keep the host name of the destination (`host`).
   - onRead(text) receives the sign text. Show it in the game's own overlay, as text and
     never as HTML.
   - Add portal.blocks(x, z) to the collision check.

7. If `arrival` is set, go straight into the world: skip the title screen, main menu, character
   setup and intro. Pass the address parameters through any page on the way. Start the player
   about 2 m in front of the screen, facing away from it, and fade in from white. Follow every
   rule in PROTOCOL.md.

8. Match the game's light: shadows, environment map and tone mapping. A place with no picture
   shows a metal mirror, which needs scene.environment. If the picture is too bright or too
   dark, change `brightness` (it affects only the picture). If the game has selective bloom,
   use the meshes in portal.glow.

9. Test the production build in a browser and show me screenshots.
   - Look at the front and back, by day and by night.
   - Read the sign and switch its light from behind.
   - Step through. The address must contain portal=1, from and name. `from` is left out if
     my address is not https or localhost.
   - Open the game with ?portal=1&from=https://example.com&name=Test. It must start in the
     world, not in a menu. The screen must be a metal mirror, and the prompt must show
     example.com.
   - Open it with ?portal=1&from=https://warsaw.pawelwrzosek.com. The screen must show the
     Warsaw picture.
   - Check that no file returns 404.

Do not publish or deploy. Use only pictures that I have the right to use.
```

## Try the demo

```bash
git clone https://github.com/wzs/town-portals.git
cd town-portals
python3 -m http.server 8765
```

Open <http://localhost:8765/examples/>. The demo loads three.js from a CDN.

## How the link works

A portal opens a normal web address:

`https://their.world/?portal=1&from=<your address>&name=<your world>`

A game that follows the protocol goes straight into its world and uses `from` to send the player
back, even if your place is not on its list. A game that ignores the parameters still opens. The
player always presses a key to travel. See [PROTOCOL.md](PROTOCOL.md) for the rules and risks.

## Places

| Place | Address | Made by |
|---|---|---|
| Warsaw | <https://warsaw.pawelwrzosek.com> | [@wzs](https://x.com/wzs) |
| Vienna | <https://vienna.homemade.dev> | [@tunctn_](https://x.com/tunctn_) |

To add yours, open a pull request with:

1. a row in this table
2. a square picture in `assets/` that you have the right to share
3. an entry in [portals.json](portals.json):

```json
{
  "id": "your-place",
  "name": "Your Place",
  "url": "https://your.world",
  "creator": "https://github.com/you",
  "image": "assets/your-place.jpg"
}
```

Other people run these sites. A place on the list is not an endorsement.

## Files

- `src/index.js`: `createPortal()`, which builds the ring, screen and controls
- `src/board.js`: the optional sign (`board` in the code)
- `src/protocol.js`: the link format, with no dependencies, for any browser game
- `examples/`: a small scene with a working portal
- `assets/`: stone textures and pictures of places

If you do not use three.js, use `src/protocol.js` and build your own ring. The water effect in
`src/shaders.js` is GLSL that you can port.

## Credits

The shape follows the [Vilnius–Lublin PORTAL](https://en.wikipedia.org/wiki/Portal_(sculptures)).
This project is independent and has no link to it. The code is under the MIT licence. For the
textures and pictures, see [CREDITS.md](CREDITS.md).
