ell-deck-lab

An L-shaped deck: 6 × 6 outer frame (36) with a 4 × 4 corner notch (16), so the
deck itself has area 20. Its corners in order are 乙, 甲, 己, 戊, 丁, 丙
(`[6,0] [0,0] [0,6] [2,6] [2,2] [6,2]` in math coordinates).

`concaveman(points, 1)` keeps all six corners — 丁 stays on the ring, signed
area −20. `concaveman(points, 2)` drops 丁 and joins 戊 straight to 丙; signed
area −28, the extra 8 being the triangle with legs 4 and 4. The chamfer is
√32 = 5.6569 long, so a length threshold of 5 keeps 丁 while 6 drops it.

```
npm test   # fixture hulls + deck outline tests
npm viz    # writes viz/deck.html and viz/deck.svg: both rings on one deck
```

The page draws the six-corner concavity-1 ring and the five-corner
concavity-2 ring on the same deck. Point (3, 3) lies only in the loosened
ring; the chamfer midpoint (4, 4) lies in neither.
