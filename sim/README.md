# Crochet yarn simulation

Works out how the yarn moves in the crochet lessons, so that no strand passes through another. Only needed to change a stitch. Plain Node, nothing to install.

- `rest.cjs`: the finished stitches, relaxed until no yarn overlaps
- `plan.cjs`: what each loop should do at any moment, following the hook path in `../crochet.js`
- `march.cjs`: solid yarn follows the hook in tiny steps
- `smooth.cjs`: takes the snaps and trembles out of the movement, keeping the yarn and the hook solid
- `solid.cjs`: the hook as a solid thing, shared by the two above
- `check.cjs`: counts strands that swap sides and lists the tightest spots
- `hook.cjs`: checks that no yarn goes into the hook, and that only the two white loops lie over it
- `pack.cjs`: writes `../yarn-motion.js`

The runs behind the current file, about 1 to 4 minutes each:

    node march.cjs chain chain.json
    ROUNDS=4 node march.cjs single single.json
    DG=.28 IT=12 ROUNDS=4 node march.cjs half half.json
    DG=.28 IT=7 node march.cjs double double.json
    node smooth.cjs chain.json chain-s.json
    node smooth.cjs single.json single-s.json
    node smooth.cjs half.json half-s.json
    SWEEPS=70 node smooth.cjs double.json double-s.json
    node check.cjs single-s.json
    node pack.cjs chain-s.json single-s.json half-s.json double-s.json
    node hook.cjs single

If a stitch will not settle (the "seam" number stays large), first check that the finished stitch in `rest.cjs` goes through the loops it should.
