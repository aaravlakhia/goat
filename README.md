# Chain Reaction

Twelve discoveries in physics, from Galileo in 1638 to LIGO in 2015, set at their true distance in time. Each discovery is a nucleus in a cloud chamber, and it fires only when every idea it was built on has reached it.

Press **Fire the first neutron** and the reaction runs through 400 years in about half a minute. Galileo and Newton are 49 years apart. Then nothing happens for 144 years. Then seven discoveries go off between 1898 and 1938. The page doesn't need to say the chain sped up: you watch it.

**Control rods** let you push a rod into any discovery. A rod soaks up whatever reaches it, so nothing that needed it can fire. A rod in Faraday leaves seven of the twelve dark. That shows what these twelve leaned on, not what history would have done without them, and the page says so.

## The chapters

Each chapter has three parts. **Arrived** lists the ideas that had to reach the discovery first, **the story and a live experiment** come next, and **Set off** lists where it went. The tracks in the chamber are drawn from the Arrived lists, so the chamber and the text can never disagree.

| Year | Discovery | Arrived from | Experiment |
|------|-----------|--------------|------------|
| 1638 | Galileo: everything falls the same way | Aristotle’s mistake | A strobe photograph of lead and cork falling, with and without air: 1, 3, 5, 7… |
| 1687 | Newton: the Moon is falling | Galileo | The cannon on a 300 km mountain: land, orbit or escape |
| 1831 | Faraday: a moving magnet makes a current | Ørsted, 1820 | Drag a magnet through a coil and watch the galvanometer |
| 1865 | Maxwell: light is an electromagnetic wave | Faraday | Move a charge and watch the news spread at one speed |
| 1898 | Curie: some atoms break apart on their own | Becquerel, 1896 | 400 atoms, their alpha tracks, and the half-life curve |
| 1905 | Einstein: moving clocks run slow | Galileo, Newton, Faraday, Maxwell | Two light clocks, one moving |
| 1911 | Rutherford: the nucleus | Curie | Alpha particles at gold foil, plum pudding or nucleus |
| 1913 | Bohr: electrons sit on levels | Rutherford | Move the electron; its light lands on a photographic plate |
| 1924 | de Broglie: matter is a wave | Einstein, Bohr | Electrons through two slits, one dot at a time |
| 1928 | Raman: light comes back a new colour | Maxwell, Bohr | A laser on carbon tetrachloride or benzene, and the plate it exposes |
| 1938 | Meitner: the nucleus can split | Curie, Rutherford, Einstein | A chain reaction you can stop with control rods |
| 2015 | LIGO: space itself can ripple | Einstein, Maxwell | The last fifth of a second of GW150914, with sound |

After the chapters: where the tracks go after 2015, four questions to argue about in class, and the sources.

## The look

The page is a cloud chamber: a black floor, white droplet tracks and a lamp at one side. C. T. R. Wilson built the first one in 1911, the year of Rutherford’s nucleus, to make the paths of single particles visible. Tracks are built from droplets, with the occasional delta ray curling off. When a discovery fires it leaves a star of short tracks, the mark a nucleus leaves when it breaks up in a photographic emulsion. Stray tracks from background radiation cross the chamber and fade, as they do in a real one.

Behind everything is one live 3D scene (`js/cosmos.js`), up to thirty thousand particles on black. The page opens on a uranium core with a chain reaction running through it. *Fire the first neutron* sets it off, throws the particles past the camera and drops you into the chamber, where each discovery that fires sends out a ring in its branch's colour. Scrolling flies you on through the stars, and every chapter opens on its own formation, built from the same particles: Galileo's parabolas, Newton's orbits, Faraday's field lines, Maxwell's light wave, radium decaying, bent space, the gold foil, Bohr's atom, two-slit waves, a ringing benzene molecule, a nucleus splitting and two black holes merging. It dims behind the text while you read. The particles move aside for the pointer, and a click on empty space sends out a ripple.

It is plain WebGL2 with no library. Each formation is worked out on the graphics card, which also remembers where every particle was so it can fly to the next one. It lowers its own quality on a slow machine, stops when the tab is hidden, and has a pause button in the top corner. Without WebGL2, or if it is still too slow, a quiet 2D chain reaction (`js/sky.js`) takes over. With reduced motion on, it starts paused, as a still picture of each scene.

The chamber is printed in false colour, the way bubble-chamber photographs are, with one colour for each branch of physics: amber for motion and gravity, cyan for electricity and light, coral for the atom and violet for quantum physics. Each track takes the colour of the discovery it comes from, and each chapter and its experiment wear their branch's colour. Light keeps its own colour: the lines on Bohr's plate and Raman's laser and lines are drawn at their real wavelengths.

Each chapter opens with its experiment, headed by the equation the experiment runs on and a line on what it means. The readouts come from the same physics: Galileo's flashes give 1, 3, 5, 7 because the code steps *d* = ½*gt*² exactly, Newton's ball is pulled by *GMm*/*r*², and Bohr's lines come from the Rydberg formula.

## Made for everyone

- Every chamber label is a button you can reach with the keyboard. With control rods on, the buttons switch rods in and out and say so.
- The status line under the controls reports the result of each run to screen readers.
- With reduced motion turned on, the reaction jumps straight to the finished photograph and the experiments show their results without animating.
- The page passes an automated [axe](https://github.com/dequelabs/axe-core) check, and doesn't scroll sideways at 320 px with text at 150%.
- Printing gives the stories, links and sources without the chamber.

## Run it

Open `index.html` in any modern browser. No build step or server is needed.

Live at **https://aaravlakhia.github.io/goat/** once GitHub Pages is switched on: in the repository go to **Settings → Pages**, choose **Deploy from a branch**, pick `claude/loving-hamilton-52r3w2` and the `/ (root)` folder, and save.

## Files

```
index.html       The page: every chapter, its links, its story and its sources
css/style.css    The chamber and the chapters
js/cosmos.js     The 3D background and the title's ignition
js/sky.js        The 2D background used when 3D is not available
js/ink.js        Shared helpers: canvases, the loop, droplets and tracks
js/chamber.js    The chain: reads the links, runs the reaction, control rods
js/motion.js     Galileo, Newton, Einstein, LIGO
js/light.js      Faraday, Maxwell, Bohr, Raman
js/atom.js       Curie, Rutherford, de Broglie, Meitner
```

Hand-written HTML, CSS and JavaScript, with no libraries, images or video. The only external request is for the fonts (Archivo, IBM Plex Mono and STIX Two Text).
