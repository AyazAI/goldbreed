# Goldbreed

**A machine evolves, from nothing, the silliest way to press your button.**

![Evolution tries thousands of machines, then the best one runs step by step until a big red burst says PRESSED. The button is moved, and evolution finds a new way to reach it.](demo.gif)

The first machine in the picture took 5,902 tries and presses its button in 13 steps. Nobody designed it. When the button moved, evolution started from that machine and needed 1,090 more tries for a new one with 12 steps.

[Try it](https://ayazai.github.io/goldbreed/), or download this repository and open `index.html`. Everything runs in your browser, with no server and no API key.

- **Move the button.** Drag it anywhere, and evolution finds a new way to reach it.
- **Move a part.** If that breaks the machine, evolution repairs it.
- **Start from nothing.** Watch it go from one falling marble to a chain of toasters, hammers and cats.
- **Name your button and share it.** The link holds the whole machine, and it runs the same way for whoever opens it.

## How it works

1. **A machine is a list of parts.** Each has a place, a direction and two dials, such as how hard a toaster fires. There are nine kinds that do something (marble, dominoes, seesaw, hammer, toaster, boxing glove, cat, balloon, bottle), and ramps.
2. **Evolution copies a machine and changes one thing at random:** add a part, move one, turn a dial, swap one or take one away. New parts are put where something already passes, because that's where they can get hit.
3. **It runs the physics and counts the steps.** The step count goes back from whatever pressed the button, through whatever touched that first, to the first marble.
4. **Every step has to matter.** The machine runs again with each step taken away in turn. If the button still gets pressed, the machine doesn't count. Parts without a number get hit along the way but aren't one of the steps. They only stay if the chain fails or changes without them.
5. **It keeps many kinds of machine, not only the winner.** There's a shelf for each number of steps, with the best machine for each kind and place of last part. A long machine that can't reach the button yet still gets to have children. This idea is called [MAP-Elites](https://arxiv.org/abs/1504.04909).

It isn't a neural network, and it learns nothing between runs.

## What's live and what isn't

- The machine you see first was evolved beforehand, with the same code. Everything after that happens live, on several processor cores at once.
- Parts stay frozen until something touches them. A real hammer wouldn't balance that patiently.
- The toaster, glove, cat and bottle bring their own energy. The rest is gravity.
- Nobody has built one of these for real.

## How long it takes

It depends on luck. Fifteen runs from nothing, with 7,000 tries each and the button in one of three places, ended with 6 to 13 steps. The one in the middle had 9. The opening machine is the best of those fifteen.

In Chrome on a 4-core computer, two runs of "Evolve from nothing" had a machine with 3 steps after about a second. One ended with 12 steps after 40 seconds, and the other got stuck at 7.

## The same on every computer

One different digit in the physics is enough to break a long chain reaction. Browsers are allowed to round `Math.sin`, `Math.cos` and `Math.atan2` differently, so the physics engine here uses its own versions, made only of `+ - * /`. So far this has been checked in Chrome and Node.

## Files

- `src/machine.js`: the parts, the physics and the step count
- `src/evolve.js`: evolution, and machines as links
- `src/draw.js`, `src/sound.js`, `src/page.js`: the page
- `build.js`: packs everything into `index.html`
- `tools/`: evolve a machine in Node, and make the video

```
node --test test/engine.test.js
node tools/breed.js 10.4 5 49 7000    # button position, seed, number of tries
node build.js
```

## Others who got here from another side

[Designing Chain Reaction Contraptions from Causal Graphs](https://geometry.cs.ucl.ac.uk/projects/2019/causal-graphs) (Roussel and others, 2019) starts from a scene and a chain of events that a person describes, then adjusts the layout so that it still works when someone builds it by hand.

## Credits

Physics: [planck.js](https://github.com/piqnt/planck.js) 1.5.1, MIT ([licence](vendor/planck-LICENSE.txt)). Typefaces: [Londrina Solid](font/londrinasolid_OFL.txt) and [Balsamiq Sans](font/balsamiqsans_OFL.txt), both SIL Open Font License. Everything else is MIT. Not connected to Rube Goldberg Inc.
