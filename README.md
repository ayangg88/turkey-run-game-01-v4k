# Gobble Kart — Farmyard Grand Prix

![make.fun](https://make.fun/badge/turkey-run-game-01.svg)
![Reward](https://make.fun/badge/turkey-run-game-01/reward/ayangg88/turkey-run-game-01-v4k.svg)

A turkey escape game for the make.fun bounty
[turkey-run-game-01](https://make.fun/c/turkey-run-game-01).

Tom the Turkey has three laps to escape Thanksgiving dinner. He races his
wheelbarrow-kart around the farm — through the farmyard, the barn and the
kitchen — against Farmer Bram's tractor and two farmhand carts. First
through the kitchen-window finish line escapes; if the farmer beats him
there, or catches him on the track, Tom is dinner.

## How to play

- **↑ / W** accelerate, **↓ / S** brake and reverse, **← →** steer
- **SPACE** dash (needs a corn boost — grab corn on the track)
- **P** pause, **M** mute, **R** restart

Dodge swinging carving knives, oven fire gates, rolling pumpkins, mud and
hay bales. Grab corn for boosts, feathers for a shield, and pumpkin pie for
an extra heart. You have three hearts — lose them all and the farmer
catches you.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Plain static files, no network, no build step. The game is `game/`;
`main.ts` hands it in as the make.fun entry.

Made for make.fun with referral code `ye9vf8mj`.
