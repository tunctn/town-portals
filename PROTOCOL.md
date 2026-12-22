# Town Portals protocol, version 1

A portal is a plain link between two web games: walkable worlds, made by different people.

## Leaving

Open the destination with these query parameters, keeping any it already has.

| Parameter | Required | Meaning |
|---|---|---|
| `portal=1` | yes | The player came through a portal. |
| `from` | no | Full address of the game the player left. It is the way back. |
| `name` | no | Name of that town, at most 40 characters. |

Example: `https://warsaw.pawelwrzosek.com/?portal=1&from=https%3A%2F%2Fexample.town%2F&name=Example`

## Arriving

1. Read the parameters. A game that ignores them still works.
2. Go **straight into the world**. Skip the title screen, main menu, character setup and
   intro, and use default settings. If the browser needs a click (sound, pointer lock), one
   "Enter" button is enough. A title page on the way must pass the parameters on.
   Then place the player in front of your portal, facing away from it, and fade in from white.
3. Point your portal back at `from` for this visit. Use `resolveArrival(arrival, towns)`,
   where `towns` is your copy of [portals.json](portals.json), whole or its `portals` array:

| The town is | Name shown | Picture | The way back |
|---|---|---|---|
| in the list | from the list | from the list | works |
| not in the list | its host name, never the name in the link | none: a rippled metal mirror | works |

So a new town gets a way back with no change on your side. Add it to your list when you
want its name and picture.

## Fixed and dynamic portals

A game can have more than one portal.

- A **fixed** portal always leads to the same place.
- The **dynamic** portal leads back to `from`. Without an arrival it has a default place.

With one portal, make it dynamic. With several, keep the fixed ones as they are. Put the
arriving player at the fixed portal that leads to `from`; if none does, at the dynamic one.

## Rules

- **Never redirect on your own.** The player presses a key to travel.
- **Treat `from` and `name` as untrusted.** Anyone can write a link. Accept only `https`
  (plus `http` on localhost), print `name` as text, never as HTML, and show the host
  name of `from` before the player goes there.
- **Send no personal data.** No player names, ids or scores in the address.
- **Keep it for this visit only.** Do not store `from` or add it to your list by yourself.

### What this does not protect against

Anyone can send a link that points your portal at their site, and that site may not be a
game. The player sees the host name and chooses. If that risk is too high for your game,
open the way back only when `listed` is true.

`src/protocol.js` does this: `travelUrl()`, `readArrival()`, `resolveArrival()`, `safeUrl()`.

## Finding towns

[portals.json](portals.json) is the list: `name`, `url`, `creator`, `image`.
Ship a copy with your game and update it when you like. Do not load the list from this
repository at run time: its contents can change.

## Not in version 1

Live video between towns, shared multiplayer, inventory or identity carry-over.
