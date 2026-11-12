# What can I do in my town today?

Design proposal for Quest Champ. Quantities below are starting values to playtest.

Today a child starts with a home on a ten-plot map. Build Power pays for buildings and upgrades. The bakery costs 7,500 Power, but owning one gives the child nothing to bake. Make the buildings useful before expanding the map.

## First playable slice · Make a picnic

1. Tap Home. Choose a picture of berry toast or a picnic basket. The chosen project stays until finished and can be changed without losing ingredients.
2. Tap the home's garden. Pick one ingredient from two illustrated beds: two berries or two wheat. The starter garden is part of Home, so even a town with every plot occupied can play.
3. At Home, spend two berries to fill the basket. With a bakery, two wheat make one loaf. One loaf and one berry make berry toast. Show the ingredients beside the result, with the missing ingredient greyed out. Tapping it points to the garden.
4. Drag the finished food to the picnic blanket, or tap the food and then the blanket. The equipped hero carries it across the map. Neighbors sit down, the blanket gains a picnic scene, and the child can revisit it. It costs no avatar coins.

The first basket takes one visit. Toast asks the child to plan two harvests and decide whether to save Build Power for the bakery. Show the bakery requirement before they choose toast. Let them preview the finished scene.

## Rules that make choices matter

- Each child starts with one garden harvest. Each distinct completed regular quest earns one more harvest, up to three per local day. Bank up to six. Opening the app, spinning the wheel and tapping buildings do not mint supplies. An unspent harvest survives a missed day.
- A harvest is spent only when the child picks a crop. Recipes complete immediately. Show ingredient counts before confirming. Baking spends the wheat and produces the loaf in one action. No waiting timers, spoiled food or hungry villagers.
- Keep Build Power for construction and levels. Inventory contains only berries, wheat and bread in the prototype. Baskets and toast go directly to the selected project. Family prizes, lifetime goals and avatar coins keep their existing accounting.
- Let a child move a building for free, including swapping two occupied plots. Repositioning preserves its level and never triggers another harvest or project reward.
- Let the bakery's second level offer a choice: bake one loaf for two wheat, or bake two for three. An upgrade changes a decision the child can see. Test this before giving every building a production menu.

## Two follow-up directions

**Neighborhood projects.** The school requests a class picnic, the park hosts it, and the studio makes its banner. The child chooses which gathering to finish first. Reuse the same ingredients and delivery gesture. Choose this direction if children enjoy deciding whom to help.

**Town layout strategy.** Highlight a bakery and an adjacent café when the pair can serve a breakfast together. Show a preview before moving either building. Use explicit neighboring plot IDs so odd map geometry or device size cannot change the rule. Reward the pair with a breakfast scene. Choose this direction if children rearrange their town voluntarily.

## Prototype and release criteria

Build the garden, bakery and picnic interaction behind a branch-only prototype first. Reuse the existing isometric art and hero movement. Put one action sheet on the selected building and a small ingredient tray on the map. For younger readers, icons must show what goes in and what comes out. Include tap alternatives, reduced motion, accessible names and EN/CS/ES/DE copy.

Migrate old saves by adding inventory and a starter harvest once per child. Preserve all existing plots, levels and Power. Use stable quest/day and delivery IDs so checking, undoing and rechecking a quest cannot award another harvest. Keep an offline action queue per child. Reconcile each action once, with an atomic balance check before spending. Test two devices spending the last berries, switching siblings offline, and restoring a full town after reinstall.

In a supervised playtest, ask a younger child to make a picnic without reading the instructions aloud. Ask an older child how they would get two loaves with three wheat. Watch where either child stalls, guesses at icons or looks for a countdown. Ship the next building only once children can find a missing ingredient, deliver a finished item and explain a choice they made.
